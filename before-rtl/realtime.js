/* کلاب‌وب — لایهٔ realtime (PubNub)
   subscribe سهگانه مطابق مرجع h1/MASTER-DOC: user.{uid} + channel.{cid} + channel_user.{cid}.{uid}
   — origin clubhouse.pubnub.com با فالبک ps.pndsn.com.
   صداقت: کلیدها از مراجع (sub-c-a4abea84… / pub-c-6878d382…)؛ publish/subscribe کانالها با Access Manager
   ACL-قفل است (پراب زندهٔ ۱۴۰۵/۰۹/۲۸: auth_token و session_id هر دو 403). تا وقتی گرانت PAM در دسترس نباشد
   subscribe واقعاً 403 میگیرد → این لایه شفاف فالبک به polling فعلی میدهد و وضعیت را صادقانه گزارش میکند،
   نه اینکه «زنده» جعلی نشان دهد.
   گرانت آینده: Realtime.setAuth(pamToken) قبل از connect — هیچ کد دیگری نباید تغییر کند. */
(function () {
  "use strict";
  const SUB_KEY = "sub-c-a4abea84-9ca3-11ea-8e71-f2b83ac9263d";
  const PUB_KEY = "pub-c-6878d382-5ae6-4494-9099-f930f938868b"; /* برای publish: تا گرانت PAM، فقط مصرف */
  const ORIGINS = ["clubhouse.pubnub.com", "ps.pndsn.com"];
  const SDK_URLS = [
    "https://cdn.jsdelivr.net/npm/pubnub@7/dist/web/pubnub.min.js",
    "https://unpkg.com/pubnub@7/dist/web/pubnub.min.js",
    "https://cdn.jsdelivr.net/npm/pubnub@4.29.11/dist/pubnub.min.js"
  ];
  const BACKOFF = [2, 5, 10, 30, 60]; /* ثانیه — سقف ۶۰ */

  const st = {
    state: "init",            /* init | connecting | live | denied | down | fallback */
    pn: null, uid: "", token: "", deviceId: "",
    room: null,               /* {code, channelId} */
    handlers: {},             /* {message:[fn], notification:[fn], reaction:[fn], room_event:[fn], state:[fn]} */
    backoffIdx: 0, retryTimer: null, diagShown: false, stateDot: null,
    stats: { connectAttempts: 0, lastError: null, connectedAt: null, received: 0 }
  };

  function emit(ev, data) { (st.handlers[ev] || []).slice().forEach(fn => { try { fn(data); } catch (e) { /* هندلر UI نباید لایه را بیندازد */ } }); }
  function setState(s, info) {
    if (st.state === s && !info) return;
    st.state = s;
    if (info) st.stats.lastError = info;
    emit("state", { state: s, info: info || null });
    drawDot();
  }
  function diag(msg) {
    if (typeof diagDraw === "function") { try { diagDraw("RT: " + msg); } catch (e) {} }
  }
  function faState() {
    return { live: "لحظهای متصل", connecting: "در حال اتصال لحظهای…", denied: "لحظهای رد شد — polling",
      down: "لحظهای قطع — polling", fallback: "polling (لحظهای در دسترس نیست)", init: "…" }[st.state] || st.state;
  }

  /* ── دات وضعیت اتصال صادقانه — داخل هدر اتاق و نوار بالا؛ سبز فقط برای «live» واقعی ── */
  function drawDot() {
    let el = document.getElementById("rt-state");
    if (!el) { el = document.createElement("div"); el.id = "rt-state"; el.style.cssText = "position:fixed;left:max(10px,calc(50% - 230px));z-index:80;pointer-events:none"; document.body.appendChild(el); }
    /* هماهنگ با هدر بازطراحی شده: پیل زیر نوار هدر، همسو با خوشهٔ آیکنها */
    el.style.top = "calc(env(safe-area-inset-top,0px) + 60px)";
    st.stateDot = el;
    const live = st.state === "live";
    el.className = "rt-state" + (live ? " live" : (st.state === "connecting" ? " wait" : " off")) + (el.classList.contains("rt-hidden") ? " rt-hidden" : "");
    el.title = "اتصال لحظهای: " + faState();
    /* پیل فقط در تغییر وضعیت نشان داده میشود و بعد محو میشود — redraw همان state تایمر را restart نمیکند */
    if (st.state !== st._pillState) {
      clearTimeout(st._pillHide);
      el.classList.remove("rt-hidden");
      st._pillState = st.state;
      st._pillHide = setTimeout(() => el.classList.add("rt-hidden"), live ? 2000 : 4000);
    }
    if (!el.classList.contains("rt-hidden")) el.textContent = live ? "لحظهای" : "در حال استعلام";
  }

  function lazyLoadSdk(i) {
    i = i || 0;
    return new Promise((res, rej) => {
      if (window.PubNub) return res();
      if (i >= SDK_URLS.length) return rej(new Error("SDK CDN در دسترس نبود"));
      const s = document.createElement("script");
      s.src = SDK_URLS[i];
      s.onload = () => window.PubNub ? res() : lazyLoadSdk(i + 1).then(res, rej);
      s.onerror = () => lazyLoadSdk(i + 1).then(res, rej);
      document.head.appendChild(s);
    });
  }

  function channels() {
    const list = [];
    if (st.uid) list.push("user." + st.uid);
    if (st.room && st.room.code) {
      list.push("channel." + st.room.code);
      list.push("channel_user." + st.room.code + "." + st.uid);
    }
    return list;
  }

  function decode(m) {
    /* decode مطابق مرجع lessons-for-agent2: text_message → چت؛ join/leave/hand_raised/channel_update/
       invite_speaker/uninvite_speaker/mute_speaker → رفرش اتاق؛ channel_reaction/emoji → واکنش؛
       رویداد روی user.{uid} → اعلان/بج؛ نامعلوم = لاگ کامل یکبار، هرگز crash. */
    const p = m || {}, d = (p.actualChannel || p.channel || "");
    const a = p.message || p.payload || p.data || {};
    const type = String(a.type || a.event || "").toLowerCase();
    const ev = { raw: a, channel: d, type: type };
    if (d.indexOf("channel.") === 0 && type === "text_message") ev.kind = "message";
    else if (type.indexOf("reaction") >= 0 || type === "emoji_reaction" || a.emoji) ev.kind = "reaction";
    else if (["join_channel", "leave_channel", "hand_raised", "channel_update", "invite_speaker", "uninvite_speaker", "mute_speaker", "channel_ended"].indexOf(type) >= 0) ev.kind = "room_event";
    else if (d.indexOf("user.") === 0) ev.kind = "notification";
    else ev.kind = null;
    return ev;
  }

  function connect() {
    if (!window.PubNub || !st.uid) return;
    if (st.pn) { try { st.pn.removeAllListeners(); st.pn.unsubscribeAll(); } catch (e) {} st.pn = null; }
    st.stats.connectAttempts++;
    setState("connecting");
    let pn;
    try {
      pn = new window.PubNub({
        subscribeKey: SUB_KEY, publishKey: PUB_KEY,
        authKey: st.token || undefined,
        uuid: st.deviceId || "clubweb",
        origin: ORIGINS[0],
        restore: true, heartbeatInterval: 30
      });
    } catch (e) { return fail("ساخت کلاینت PubNub ناموفق: " + e.message); }
    st.pn = pn;
    const chs = channels();
    diag("connect try " + chs.join(","));
    pn.addListener({
      status: (s) => {
        const cat = s && s.category || "";
        if (cat === "PNConnectedCategory" || cat === "PNReconnectedCategory") {
          st.stats.connectedAt = Date.now(); st.backoffIdx = 0;
          setState("live"); diag("connected " + cat);
        } else if (cat === "PNAccessDeniedCategory" || (s && s.error && /access|denied|403/i.test(String((s.errorData || {}).message || "")))) {
          fail("دسترسی Access Manager رد شد (PAM) — کانالها قفلاند");
        } else if (s && s.error) {
          setState("down", cat);
          scheduleRetry("خطای اتصال " + cat);
        }
      },
      message: (m) => {
        const ev = decode(m);
        st.stats.received++;
        if (!ev.kind) { /* رویداد نامعلوم: لاگ کامل payload یکبار — طبق مرجع */ console.log("[RT unknown]", JSON.stringify(m).slice(0, 600)); return; }
        emit(ev.kind, ev);
      }
    });
    pn.subscribe({ channels: chs, withHeartbeat: true });
  }

  function fail(reason) {
    st.stats.lastError = reason;
    setState("denied", reason);
    diag("subscribe شکست خورد: " + reason + " → فالبک polling");
    /* پیام فقط روی پیل وضعیت (title) — توست مزاحم برای کاربر عادی نیست؛
       فالبک polling رفتار عادی اپ است و نیاز به اعلام ندارد */
    emit("fallback");
  }

  function scheduleRetry(why) {
    if (st.retryTimer) return;
    const wait = BACKOFF[Math.min(st.backoffIdx, BACKOFF.length - 1)] * 1000;
    st.backoffIdx++;
    setState("down", why);
    diag("تلاش دوباره لحظهای در " + (wait / 1000) + "ث (" + why + ")");
    st.retryTimer = setTimeout(() => { st.retryTimer = null; connect(); }, wait);
  }

  const Realtime = {
    init(opts) {
      st.uid = String(opts.uid || ""); st.token = opts.token || ""; st.deviceId = opts.deviceId || "";
      if (!st.uid) { setState("fallback", "بدون uid"); return; }
      setState("connecting");
      lazyLoadSdk().then(connect).catch(e => fail(e.message));
    },
    /* توکن PAM وقتی از API گرانت بیاید فقط همینجا ست میشود */
    setAuth(t) { st.token = t || ""; if (st.pn) { try { st.pn.setAuthKey(t); } catch (e) {} scheduleRetry("تازهسازی توکن"); } },
    joinRoom(code, channelId) { st.room = { code: String(code), channelId: channelId || null }; if (st.pn && st.state === "live") { try { st.pn.subscribe({ channels: ["channel." + code, "channel_user." + code + "." + st.uid], withHeartbeat: true }); } catch (e) { scheduleRetry("joinRoom"); } } else if (st.pn) { try { st.pn.subscribe({ channels: ["channel." + code, "channel_user." + code + "." + st.uid], withHeartbeat: true }); } catch (e) {} } },
    leaveRoom() {
      if (!st.room || !st.pn) { st.room = null; return; }
      const code = st.room.code;
      try { st.pn.unsubscribe({ channels: ["channel." + code, "channel_user." + code + "." + st.uid] }); } catch (e) {}
      st.room = null;
    },
    on(ev, fn) { (st.handlers[ev] = st.handlers[ev] || []).push(fn); return () => { st.handlers[ev] = (st.handlers[ev] || []).filter(f => f !== fn); }; },
    isLive() { return st.state === "live"; },
    state() { return st.state; },
    faState,
    stats() { return Object.assign({}, st.stats); },
    /* هوک تست سرِ خود (QA هدلس) — دادهٔ واقعی نمیآورد؛ فقط مسیر رویداد → UI را میسنجد */
    debugInject(kind, payload) {
      const ev = Object.assign({ kind: kind, channel: "channel." + (st.room && st.room.code || "x"), type: kind === "message" ? "text_message" : kind }, payload || {});
      emit(ev.kind, ev);
    }
  };

  window.Realtime = Realtime;
  /* دات وضعیت را بعد از هر رندر دوباره نقاشی کن (رندرها DOM را عوض میکنند) */
  document.addEventListener("click", () => setTimeout(drawDot, 300), true);
  setInterval(drawDot, 1500);
})();
