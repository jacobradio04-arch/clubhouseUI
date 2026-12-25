/* کلاب‌وب — کلاینت وب کلابهاوس
   ماژولها: لاگین، خانه (فید)، فعالیت، کاوش/جستجو، اتاق کامل (چت/واکنش/دست/مدیریت صحنه/نظرسنجی)،
   پروفایل کامل (فید/ویو/هاوسها/نظرسنجی/پخش مجدد/ویو/نشانها/تنظیمات)، اعلانها */
let CH_THEME = localStorage.getItem("ch_theme") || (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"); /* دارکمود خودکار با prefers-color-scheme — انتخاب صریح کاربر در ch_theme مقدم است */

/* ── لود تنبل چانکهای سنگین (app-room / app-profile) — retry + فالبک صادقانه + prefetch پس از لمس ── */
const CH_BUST = 1798500023;
window.__chunkDone = {};
function __chunkLoad(file) {
  if (window.__chunkDone[file]) return Promise.resolve();
  window.__chunkQ = window.__chunkQ || {};
  if (window.__chunkQ[file]) return window.__chunkQ[file];
  window.__chunkQ[file] = new Promise((res, rej) => {
    const tryOnce = (att) => {
      const s = document.createElement("script");
      s.src = file + "?v=" + CH_BUST;
      s.onload = () => { window.__chunkDone[file] = true; res(); };
      s.onerror = () => {
        s.remove();
        if (att < 2) setTimeout(() => tryOnce(att + 1), 800);
        else { delete window.__chunkQ[file]; toast("بارگذاری بخش صفحه ناموفق بود — دوباره تلاش کن"); rej(new Error("chunk " + file)); }
      };
      document.head.appendChild(s);
    };
    tryOnce(1);
  });
  return window.__chunkQ[file];
}
window.__loadRoomMod = () => (window.RoomMod ? Promise.resolve() : __chunkLoad("roommod.js").catch((e) => { toast("ابزار مدیریت بارگذاری نشد"); throw e; }));
window.__loadHA = () => (window.HA ? Promise.resolve() : __chunkLoad("house-admin.js").catch((e) => { toast("پنل مدیریت هاوس بارگذاری نشد"); throw e; }));
(function __chunkShims() {
  const MAP = {
    "app-room.js": ['roomScreen', 'drawRoom', 'roomInviteSheet', 'roomReactionSheet', 'roomInfoSheet', 'updateRoomStat', 'spawnFloatReaction', 'trackIncomingReactions', 'roomEnterFx', 'loadReactions', 'refreshRoom', 'refreshRoomInner', 'drawUsers', 'stopLiveComments', 'startLiveComments', 'capNote', 'lcRoleOf', 'loadLiveComments', 'renderLiveComments', 'chatSheet', 'showAudioUnlockBtn', 'loadMessages', 'loadMessagesInner', '_loadMessagesInnerImpl', 'loadPoll', 'loadHands', 'modSheet', 'userSheet', 'setRoomAudioMuted', 'setPerUserAudioMuted', 'userAudioMuted', 'applyTrackMute', 'hookRemoteAudio', 'reattachExistingRemoteAudio', 'joinAudio', 'safeRejoin', 'audioDiag'],
    "app-profile.js": ['othersProfileScreen', 'mutualListScreen', 'profileScreen', 'profileListsScreen', 'fmtDur', 'houseReplaysScreen', 'replayersSheet', 'replayShare', 'replayCard', 'joinReplay', 'leaveReplayAll', 'openReplayPlayer', 'setSubShell', 'setRowHtml', 'settingsScreen', 'accountSection', 'privacyScreen', 'langScreen', 'aboutScreen', 'accountSettings', 'peopleListScreen', 'clubScreen']
  };
  for (const [file, names] of Object.entries(MAP)) {
    names.forEach((n) => {
      window[n] = function (...a) {
        return __chunkLoad(file).then(() => {
          const f = window[n];
          if (typeof f !== "function") throw new Error("chunk fn missing " + n);
          return f.apply(null, a);
        });
      };
    });
  }
})();
/* prefetch صفحهٔ هدف با تاخیر ۳۰۰ms بعد از لمس — فقط واکشی فایل، نه اجرا */
let __pf = false;
function __chunkPrefetch() {
  if (__pf) return; __pf = true;
  ["app-room.js", "app-profile.js", "roommod.js", "house-admin.js"].forEach((f) => {
    const l = document.createElement("link");
    l.rel = "prefetch"; l.as = "script"; l.href = f + "?v=" + CH_BUST;
    document.head.appendChild(l);
  });
}
["pointerdown", "touchstart"].forEach((ev) => document.addEventListener(ev, () => setTimeout(__chunkPrefetch, 300), { once: true, passive: true }));
document.documentElement.dataset.theme = CH_THEME;
function setTheme(t) { CH_THEME = t; document.documentElement.dataset.theme = t; localStorage.setItem("ch_theme", t); }
/* ── پالت برنامه (A آبی / B سبز / C بنفش) — توکنها در style.css؛ انتخاب در تنظیمات ← زبان و ظاهر ── */
let CH_PALETTE = localStorage.getItem("ch_palette") || "a";
if (!["a", "b", "c"].includes(CH_PALETTE)) CH_PALETTE = "a";
document.documentElement.dataset.palette = CH_PALETTE;
function setPalette(p) {
  CH_PALETTE = ["a", "b", "c"].includes(p) ? p : "a";
  document.documentElement.dataset.palette = CH_PALETTE;
  localStorage.setItem("ch_palette", CH_PALETTE);
}
/* سوییچر پالت با پیشنمایش رنگ — تزریق به صفحهٔ «زبان و ظاهر» تنظیمات (بدون دستکاری فایل چانک پروفایل) */
(function __paletteSwitcher() {
  const PAL_META = [
    { k: "a", name: "آبی (پیشفرض)", c1: "#007AFF", c2: "#1E6FE0" },
    { k: "b", name: "سبز تازه", c1: "#0ABF7E", c2: "#12C98C" },
    { k: "c", name: "بنفش گراد", c1: "#6B4EFF", c2: "#A855F7" },
  ];
  const inject = () => {
    const themeRow = document.getElementById("th-light");
    if (!themeRow || !themeRow.isConnected || document.getElementById("pal-group")) return;
    const group = themeRow.closest(".set-group");
    if (!group) return;
    const wrap = document.createElement("div");
    wrap.className = "set-group"; wrap.id = "pal-group";
    wrap.innerHTML = `<div class="set-gh">پالت رنگ برنامه</div><div class="set-card">` +
      PAL_META.map(m => `<div class="set-row pal-row" role="button" tabindex="0" data-p="${m.k}">
        <span class="pal-prev" style="background:${m.c2}"><span style="background:${m.c1}"></span></span>
        <div class="set-txt"><div class="set-t">${m.name}</div></div>
        ${CH_PALETTE === m.k ? '<span class="set-check"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg></span>' : ""}
      </div>`).join("") + `</div>
      <div class="note" style="padding:0 4px">پالت فوراً روی کل برنامه اعمال میشود — حالت تیرهٔ هر پالت هم با سوییچ پوستهٔ بالا عوض میشود</div>`;
    group.parentNode.insertBefore(wrap, group.nextSibling);
    wrap.querySelectorAll(".pal-row").forEach(r => {
      r.onclick = () => { setPalette(r.dataset.p); const t = document.getElementById("pal-group"); if (t) t.remove(); inject(); };
      r.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); r.onclick(); } };
    });
  };
  new MutationObserver(() => { try { inject(); } catch (e) {} }).observe(document.getElementById("app") || document.body, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", inject);
})();
document.title = "کلاب‌وب";
const S = {
  token: localStorage.getItem("ch_token") || "",
  uid: localStorage.getItem("ch_uid") || "",
  deviceId: localStorage.getItem("ch_did") || crypto.randomUUID().toUpperCase(),
  me: null, users: [], speaking: new Set(),
  agora: null, roomCode: null,
};
localStorage.setItem("ch_did", S.deviceId);
const app = document.getElementById("app");
let toastTimer = null;
function skeletonCards(n) {
  let h = loadHint();
  for (let i = 0; i < (n || 5); i++) h += `<div class="card skel"><div class="skel-line w40"></div><div class="skel-line w80"></div><div class="skel-line w60"></div></div>`;
  return h;
}
/* ── شفافسازی حالت بارگذاری (مشترک): نشانی «بارگذاری…» + گارد سقف ۱۰ ثانیه ──
   اسکلت بیپایان ممنوع: اگر fetch بعد از ۱۰ ثانیه جواب نداد، اسکلت با پیام
   «موقتاً در دسترس نیست» + دکمهٔ تلاش دوباره جایگزین میشود. همهٔ صفحات/مودالها از همین
   سه تابع استفاده میکنند — هیچ جا تایمر یا پیام محلی تکراری نوشته نمیشود. */
const LOAD_TIMEOUT_MS = 10000;
function loadHint() {
  return `<div class="load-hint" role="status" aria-live="polite"><span class="load-dot"></span>بارگذاری…</div>`;
}
function showLoadUnavailable(box, retryFn) {
  if (!box || !box.isConnected) return;
  box.innerHTML = `<div class="load-fail" role="alert"><div class="lf-t">موقتاً در دسترس نیست — تلاش دوباره</div><button class="mini load-retry">تلاش دوباره</button></div>`;
  const b = box.querySelector(".load-retry");
  if (b) b.onclick = () => { box.innerHTML = loadHint() + skeletonCards(3); loadGuard(box, retryFn, retryFn); };
}
function loadGuard(box, fetchFn, retryFn) {
  let done = false;
  const timer = setTimeout(() => {
    if (done) return;
    const pending = box && box.querySelector(".skel, .skel-line, .load-hint");
    if (pending) showLoadUnavailable(box, retryFn);
  }, LOAD_TIMEOUT_MS);
  return Promise.resolve().then(fetchFn).finally(() => { done = true; clearTimeout(timer); });
}
function iosModal(title, msg, buttons) {
  return new Promise(resolve => {
    const bg = document.createElement("div"); bg.className = "modal-bg";
    const m = document.createElement("div"); m.className = "modal";
    m.innerHTML = `<div class="m-title">${esc(title)}</div><div class="s" style="text-align:center">${esc(msg || "")}</div><div class="m-actions"></div>`;
    const acts = m.querySelector(".m-actions");
    const close = val => { if (m.dataset.done) return; m.dataset.done = "1"; bg.classList.add("out"); m.classList.add("out"); setTimeout(() => { bg.remove(); m.remove(); }, 220); resolve(val); };
    (buttons || ["تایید"]).forEach((bo, i) => {
      const isObj = bo && typeof bo === "object";
      const label = isObj ? bo.t : bo;
      const b = document.createElement("button"); b.className = "btn" + (i ? " gray" : ""); b.textContent = label;
      if (isObj && bo.k === "red") { b.style.background = "var(--red)"; b.style.color = "#fff"; }
      if (isObj && bo.k === "gray") b.classList.add("gray");
      b.onclick = () => { close(label); if (isObj && bo.f) bo.f(); };
      acts.appendChild(b);
    });
    document.body.appendChild(bg); document.body.appendChild(m);
    bg.onclick = () => close(null);
  });
}
/* پیام فارسی صادقانه و کوتاه بهجای خطای خام سرور (۴۰۰/۵۰۲/متن انگلیسی) — در api() و toast() مرکزی */
function friendlyApiErr(status, em) {
  const s = String(em || "").trim();
  const raw = /^\d{3}$/.test(s) || /internal server error|bad gateway|service unavailable|gateway time-?out|timed?\s?out|timeout|<!doctype|<html[\s>]/i.test(s);
  if (s && !raw) return null; /* پیام واقعی و قابلنمایش سرور است — دست نمیخورد */
  const map = {
    400: "درخواست پذیرفته نشد — چند لحظه بعد دوباره امتحان کن",
    401: "نشست منقضی شد — دوباره وارد شو",
    403: "سرور اجازهٔ این کار را نداد",
    404: "این بخش در سرور در دسترس نیست",
    429: "سرور موقتاً محدود کرده — چند دقیقه دیگر دوباره امتحان کن",
    500: "سرور موقتاً خطا داد — چند لحظه بعد دوباره امتحان کن",
    502: "ارتباط با سرور قطع شد — چند لحظه بعد دوباره امتحان کن",
    503: "سرور شلوغ است — چند لحظه بعد دوباره امتحان کن",
    504: "پاسخ سرور دیر رسید — چند لحظه بعد دوباره امتحان کن"
  };
  if (!status) { /* از toast: خطای خامی که مسیرش مشخص نیست */
    if (/^502$/.test(s) || /bad gateway/i.test(s)) return map[502];
    if (/^400$/.test(s)) return map[400];
    if (/^\d{3}$/.test(s)) return "سرور پاسخ درست نداد (" + toFaDigits(s) + ") — چند لحظه بعد دوباره امتحان کن";
    if (/internal server error/i.test(s)) return map[500];
    if (/<!doctype|<html[\s>]/i.test(s)) return map[502];
    return null;
  }
  return map[status] || ("سرور پاسخ درست نداد (" + toFaDigits(status) + ") — چند لحظه بعد دوباره امتحان کن");
}
/* ترجمهٔ پیامهای انگلیسی شناختهشدهٔ سرور به فارسی کوتاه (فقط پیامهای واقعاً دیدهشده — صفر ساختگی) */
function faSrvErr(em) {
  const s = String(em || "");
  if (/only wave at people/i.test(s)) return "ویو فقط به کسانی فرستاده میشود که تو را دنبال میکنند";
  if (/could not raise hands|not allowed it in this room/i.test(s)) return "مدیران اتاق دستبلندی را بستهاند";
  if (/invalid operation/i.test(s)) return "این عملیات از سمت سرور پذیرفته نشد";
  if (/query is required/i.test(s)) return "عبارت جستجو خالی بود";
  return null;
}
/* متنهای جایگزین انگلیسی سرور برای گفتگوی خالی → حالت خالی فارسی صادقانه */
function faPlaceholder(s) {
  const t = String(s || "");
  if (/there is not enough (context|content)[.!]* maybe you should say something\?*/i.test(t)) return "هنوز پیامی نیست — اولین پیام را بفرست";
  return t;
}
function toast(msg) {
  if (typeof msg === "string") msg = friendlyApiErr(0, msg) || msg;
  if (typeof msg === "string" && msg.includes("high usage")) msg = "سرور کلابهاوس این ویژگی را موقتاً محدود کرده — چند دقیقه دیگر دوباره امتحان کن";
  /* خطای صوتی Agora هرگز خام انگلیسی به کاربر نمیرسد (لینک خراب /r/کد نامعتبر هم به همین مسیر میرسید) */
  if (typeof msg === "string" && /AgoraRTC|CAN_NOT_GET_GATEWAY|GATEWAY_SERVER|NOT_SUPPORTED|joinChannel/i.test(msg))
    msg = "صدای اتاق وصل نشد — اتصال اینترنت را چک کن و دوباره وارد اتاق شو";
  /* آخرین گارد: پیام انگلیسی خام سرور هرگز به کاربر نمیرسد */
  if (typeof msg === "string" && /^[A-Za-z0-9 ._"':()\[\]-]+$/.test(msg) && /required|invalid|not allowed|does not exist|permission|failed|error/i.test(msg))
    msg = "درخواست از سمت سرور پذیرفته نشد — چند لحظه بعد دوباره امتحان کن";
  document.querySelectorAll(".toast").forEach(e => { e.classList.add("hide"); setTimeout(() => e.remove(), 240); });
  const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add("show"));
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.classList.add("hide"); setTimeout(() => t.remove(), 240); }, 3500);
}
/* ── لایهٔ ضدبمباران (ضد 429) ── */
/* throttle سراسری: حداکثر ۶ درخواست همزمان؛ بقیه در صف تا آزاد شدن اسلات */
const _thr = { max: 6, active: 0, queue: [] };
function throttledFetch(url, opt) {
  const launch = () => {
    _thr.active++;
    return fetch(url, opt).finally(() => {
      _thr.active--;
      const nx = _thr.queue.shift();
      if (nx) nx();
    });
  };
  if (_thr.active < _thr.max) return launch();
  return new Promise(res => _thr.queue.push(() => res(launch())));
}
/* کش پروفایل: Map با TTL ۹۰ ثانیه و single-flight — درخواستهای همزمان به یک user_id
   همه از یک promise استفاده میکنند؛ رندرکنندههای لیست/گرید از این کش میخوانند. */
const _profCache = new Map();   // user_id → { t, v }
const _profFlight = new Map();  // user_id → Promise
const PROF_TTL = 90000;
function getProfileCached(uid, force) {
  const key = String(uid);
  if (!force) {
    const e = _profCache.get(key);
    if (e && Date.now() - e.t < PROF_TTL) return Promise.resolve(e.v);
  }
  if (_profFlight.has(key)) return _profFlight.get(key);
  const pr = api("get_profile", { user_id: Number(key), _nocache: true }).then(v => {
    /* کش منفی ممنوع: پاسخ ۴۲۹/شبکه/خطا (success:false) کش نمیشود — کاربر بعد از رفع محدودیت
       تا ۹۰ ثانیه حالت خطا/خالی نمیبیند */
    if (v && v.success !== false) _profCache.set(key, { t: Date.now(), v });
    _profFlight.delete(key);
    return v;
  }).catch(e => { _profFlight.delete(key); throw e; });
  _profFlight.set(key, pr);
  return pr;
}
function profCacheInvalidate(uid) { if (uid == null) _profCache.clear(); else _profCache.delete(String(uid)); }
/* ── ضدطوفان search: فراخوانیهای پسزمینهٔ صفحهٔ اصلی از این لایه میگذرند ──
   کش حافظهای کوچک (TTL ۱۸۰s) + single-flight (query در جریان دوباره نزن) +
   حداقل فاصلهٔ ۳ ثانیهای بین فراخوانیهای واقعی upstream — جلوگیری از 429. */
const _sCache = new Map();   // key → { t, v }
const _sFlight = new Map();  // key → Promise
const SEARCH_TTL = 180000;
let _sLast = 0;
function searchBg(body, opts = {}) {
  const key = JSON.stringify([body.query, body.limit_to_object_types, body.page_size || null]);
  const hit = _sCache.get(key);
  if (hit && Date.now() - hit.t < SEARCH_TTL) return Promise.resolve(hit.v);
  if (_sFlight.has(key)) return _sFlight.get(key);
  const now = Date.now();
  const wait = Math.max(0, _sLast + 3000 - now);
  _sLast = now + wait; /* اسلات همین حالا رزرو میشود — ۱۰ فراخوانی همزمان همه پشت هم صف میشوند، نه همزمان شلیک */
  const pr = new Promise(res => setTimeout(res, wait))
    .then(() => { return api("search", body, Object.assign({ quiet: true }, opts)); })
    .then(v => { if (v && v.success !== false) _sCache.set(key, { t: Date.now(), v }); _sFlight.delete(key); return v; })
    .catch(e => { _sFlight.delete(key); throw e; });
  _sFlight.set(key, pr);
  return pr;
}
/* خطای شبکه هیچجا بیصدا خورده نمیشود: همیشه آبجکت صادقانهٔ success:false برمیگردد؛
   quiet فقط توست سراسری را میخواباند (فراخوانیهای پسزمینه) — پیام در آبجکت محفوظ است. */
const MUTATE_BUST = new Set(["follow", "unfollow", "accept_follow", "follow_club", "unfollow_club", "join_social_club", "leave_social_club", "join_social_club_waitlist", "leave_social_club_waitlist", "update_name", "update_bio", "update_username", "update_instagram_username", "update_twitter_username", "update_profile", "update_photo", "add_user_topic", "remove_user_topic", "update_user_topic", "submit_channel_user_poll_vote", "join_channel", "leave_channel", "accept_wave", "update_notifications", "update_language_preferences", "update_conversation_request_mode", "accept_dm_conversation_request"]);
const netFail = (e, quiet) => {
  const m = "خطای شبکه — اتصال را چک کن" + (e && e.message ? " (" + e.message + ")" : "");
  if (!quiet) toast(m);
  return { success: false, error_message: m, _net_fail: true };
};
/* ── SmartPoll: polling هوشمند — فقط وقتی صفحه جلوی کاربر است؛ بکآف تطبیقی
   ۳s در اتاق فعال، ۱۵s در خانه، ۶۰s وقتی idle؛ توقف کامل در تب پسزمینه (visibilitychange)
   و ادامهٔ خودکار بعد از برگشت. هدر وضعیت polling (Realtime دات) دستنخورده میماند. ── */
const SmartPoll = {
  _lastAct: Date.now(),
  _last: {},        /* کلید تایمر → آخرین زمان شلیک واقعی */
  _stats: { fired: 0, skippedHidden: 0, skippedGap: 0 },
  _visWired: false,
  init() {
    if (this._visWired) return;
    this._visWired = true;
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) { this._lastAct = Date.now(); this._last = {}; diagDraw("polling بعد از برگشت به تب ادامه یافت"); }
    }, { passive: true });
    ["pointerdown", "keydown", "touchstart", "wheel"].forEach(ev =>
      document.addEventListener(ev, () => { this._lastAct = Date.now(); }, { passive: true }));
  },
  touch() { this._lastAct = Date.now(); },
  mode() {
    if (document.hidden) return "hidden";
    if (S.roomCode) return "room";
    if (Date.now() - this._lastAct > 120000) return "idle";
    return "home";
  },
  faMode() { return { room: "اتاق فعال", home: "خانه", idle: "بی‌کاری", hidden: "تب پسزمینه" }[this.mode()] || ""; },
  /* آیا این تیک مجاز به شلیک درخواست است؟ base = دورهٔ پایهٔ تایمر (اتاق فعال) */
  due(key, base) {
    const m = this.mode();
    if (m === "hidden") { this._stats.skippedHidden++; return false; }
    const gap = m === "room" ? base : (m === "home" ? Math.max(base, 15000) : Math.max(base, 60000));
    const now = Date.now();
    if (now - (this._last[key] || 0) < gap) { this._stats.skippedGap++; return false; }
    this._last[key] = now; this._stats.fired++;
    return true;
  },
  stats() { return Object.assign({ mode: this.mode() }, this._stats); }
};
/* تیک gating مشترک تایمرهای polling — هر سایت با کلید و دورهٔ پایهٔ خودش */
function pollDue(key, base) {
  try { SmartPoll.init(); return SmartPoll.due(key, base); } catch (e) { return !document.hidden; }
}
window.SmartPoll = SmartPoll; /* مشاهدهپذیری/QA هدلس: stats() و mode() */
window.__qaApi = (ep, body) => api(ep, body, { quiet: true }); /* هوک QA هدلس صف retry — برای کاربر استفاده نمیشود */
/* ── صف retry خودکار برای کنشهای mutating وقتی upstream ۵۰۳/۴۲۹ میدهد — تا ۲ بار، توست فارسی ── */
const RETRY_MUTATES = new Set(["follow", "unfollow", "accept_follow", "rsvp_social_club_event", "send_channel_message"]);
const _retrySleep = ms => new Promise(r => setTimeout(r, ms));
const _retryFlight = new Map(); /* کلید mutation → promise در جریان — دوبار همزمان صف نمیشود */
async function api(ep, body = null, opts = {}) {
  /* لایهٔ ضدبمباران: endpointهای GET-فقط به GET با همان querystring تبدیل میشوند؛
     get_profile از کش (TTL ۹۰ ثانیه، single-flight) میگذرد؛ همهٔ درخواستها از throttle
     سراسری (حداکثر ۶ همزمان با صف) میگذرند؛ ۴۲۹ فقط پیام صادقانه — بدون retry خودکار. */
  const QUIET_404 = new Set(["get_following", "get_club", "get_language_preferences", "me", "get_channel_messages", "validate_phone_number"]);
  const GET_ONLY = new Set(["get_recent_channels_speakers", "get_language_preferences", "get_chats", "get_handraise_queue", "get_channel_replayers", "get_replays", "get_initiated_waves", "get_saved_replays", "get_received_waves", "get_channel_messages", "get_followers", "get_following"]);
  /* گارد واحد شناسهٔ کانال: اگر جایی کل رکورد channel بهجای کد رشتهای پاس شده،
     کد واقعی از درون آن بیرون کشیده میشود — ریشهٔ باگ «Not a valid string.» / [object Object] */
  if (body && body.channel != null && typeof body.channel === "object") {
    const inner = body.channel.channel || body.channel.channel_id || body.channel.code || null;
    body = Object.assign({}, body, { channel: (typeof inner === "string" && inner) ? inner : "" });
  }
  if (body && body.social_club_id != null && typeof body.social_club_id === "object")
    body = Object.assign({}, body, { social_club_id: body.social_club_id.social_club_id || body.social_club_id.club_id || "" });
  let isGet = ep.includes("?") || body === null;
  const epName = ep.split("?")[0];
  /* گارد سراسری search: هر فراخوانی بدون limit_to_object_types خطای 400 سرور میگیرد —
     اینجا در یک نقطهٔ چوک سربرگذاری میشود؛ نوعهای مجاز سرور از enum هِدلاس (SearchItemType.java). */
  if (epName === "search") {
    const OK_TYPES = ["UserProfile", "LiveChannel", "Replay", "Event", "SocialClub", "SegmentTranscription"];
    body = body || {};
    if (!Array.isArray(body.limit_to_object_types) || !body.limit_to_object_types.length)
      body.limit_to_object_types = OK_TYPES.slice();
  }
  /* endpointهای mutating که بعد از موفقیت کش پروفایل را باطل میکنند */
  // کش پروفایل: همهٔ get_profile ها (با user_id) از getProfileCached میگذرند
  if (epName === "get_profile" && body && body.user_id != null && !body._nocache) {
    return getProfileCached(body.user_id);
  }
  // endpointهای GET-فقط: اگر با بدنهٔ JSON صدا زده شدهاند، بدنه را به querystring بفرست
  let qep = ep;
  if (!isGet && GET_ONLY.has(epName)) {
    const qs = new URLSearchParams();
    Object.entries(body || {}).forEach(([k, v]) => { if (v != null && typeof v !== "object") qs.set(k, String(v)); });
    qep = epName + (qs.toString() ? "?" + qs.toString() : "");
    isGet = true;
  }
  const opt = isGet
    ? { method: "GET", headers: { "X-CH-Token": S.token, "X-CH-UID": S.uid || "<0>", "X-CH-DeviceId": S.deviceId } }
    : { method: "POST", headers: { "Content-Type": "application/json", "X-CH-Token": S.token, "X-CH-UID": S.uid || "<0>", "X-CH-DeviceId": S.deviceId }, body: JSON.stringify(body) };
  let r;
  try { r = await throttledFetch("/api/" + qep, opt); }
  catch (e) {
    /* خطای شبکه روی mutation هم صف retry میگذرد (همان سیاست ۵۰۳/۴۲۹) */
    if (RETRY_MUTATES.has(epName) && (opts._rn || 0) < 2) return _retryMutate(ep, body, opts, epName, qep, isGet);
    return netFail(e, opts.quiet);
  }
  /* ── صف retry mutatingها: upstream ۵۰۳/۴۲۹ → خودکار تا ۲ بار با توست فارسی، بدون توست خطای خام ── */
  if ((r.status === 503 || r.status === 429) && RETRY_MUTATES.has(epName) && (opts._rn || 0) < 2) {
    const ra = parseInt(r.headers && (r.headers.get("Retry-After") || ""), 10);
    return _retryMutate(ep, body, Object.assign({}, opts, { _lastRa: isFinite(ra) ? ra : "" }), epName, qep, isGet);
  }
  let j = {}; try { j = await r.json(); } catch (e) { j = { success: false, error_message: friendlyApiErr(r.status, "") || ("پاسخ سرور معتبر نبود (خطای " + toFaDigits(r.status) + ") — چند لحظه بعد دوباره امتحان کن") }; }
  if (r.status >= 400) {
    /* خطای خام سرور (۴۰۰/۵۰۲/متن انگلیسی HTML و…) هرگز به UI نمیرسد — پیام فارسی صادقانه و کوتاه */
    const fr = friendlyApiErr(r.status, j.error_message || "");
    if (fr) j = Object.assign({}, j, { success: false, error_message: fr });
  }
  if (r.status === 404 && QUIET_404.has(epName)) return { success: false, error_message: "", _noendpoint: true };
  if (r.status === 429 && !opts.quiet) {
    /* ۴۲۹: کلید محدودیت توکن/user_id/شماره است نه DID — فقط پیام صادقانه؛ retry خودکار ندارد.
       هدرهای rate-limit سرور از پراکسی گذر کردهاند و اگر Retry-After بود در پیام میآید. */
    const ra = parseInt(r.headers && (r.headers.get("Retry-After") || ""), 10);
    const msg = "سرور کلابهاوس این اکانت را موقتاً محدود کرده (۴۲۹)" + (ra ? " — تا " + toFaDigits(ra) + " ثانیه دیگر دوباره امتحان کن" : " — چند دقیقه دیگر دوباره امتحان کن");
    toast(msg);
    return { success: false, error_message: msg, _rate_limited: true, retry_after: isFinite(ra) ? ra : null };
  }
  if (r.status === 401) {
    /* نشست هرگز بیدرنگ پاک نمیشود: اول یک پراب تأییدی me/ میزنیم — اگر جواب داد یعنی ۴۰۱ گذرا/خطای
       موقت upstream بود (و مخصوصاً اگر پراکسی ۵۰۳ را جایی به ۴۰۱ بدل کرده باشد)، توکن باید بماند.
       فقط وقتی سرور صریحاً گفت توکن نامعتبر است پاک میکنیم تا کاربر ایرانی برای ورود دوباره به SMS نیاز پیدا نکند. */
    const probe = await throttledFetch("/api/me", { method: "POST", headers: { "Content-Type": "application/json", "X-CH-Token": S.token, "X-CH-UID": S.uid || "<0>", "X-CH-DeviceId": S.deviceId }, body: JSON.stringify({ return_following_ids: false }), _quiet401: true }).catch(() => null);
    const srvMsg = (j.error_message || "").toLowerCase();
    const clearlyInvalid = srvMsg.includes("invalid token") || srvMsg.includes("unauthorized") || srvMsg.includes("expired");
    if (probe && probe.status === 200 && !clearlyInvalid) {
      j = { success: false, error_message: "یک درخواست موقتاً رد شد ولی نشست سالم است — دوباره امتحان کن", _transient_401: true };
      return j;
    }
    if (!clearlyInvalid && probe && probe.status !== 401) {
      /* پراب هم ۴۰۱ نداد (۵۰۳/شبکه) → صادقانه بگو سرور مشکل دارد؛ توکن نپاک */
      j = { success: false, error_message: "سرور کلابهاوس فعلاً در دسترس نیست (۴۰۱ گذرا) — نشستت محفوظ است، چند لحظه بعد دوباره امتحان کن", _transient_401: true };
      return j;
    }
    localStorage.removeItem("ch_token"); S.token = null;
    j = { success: false, error_message: "نشست واقعاً منقضی شده — دوباره وارد شو (ورود با رمز یا توکن، بدون نیاز به کد پیامکی)" };
    if (!location.hash.includes("relogin")) { location.hash = "relogin"; loginScreen("نشست منقضی شده — دوباره وارد شو (ورود با رمز یا توکن، بدون نیاز به کد پیامکی)"); }
    return j;
  }
  /* ── state واحد فالو: cache محلی (localStorage) + فلگ واقعی سرور؛ هر follow/unfollow موفق اینجا ثبت و همهٔ نشانهای + فوراً پاک میشوند ── */
  if (epName === "follow" && body && body.user_id != null && j && j.success !== false) { followStore.mark(body.user_id, true); refreshFollowMarks(); }
  if (epName === "unfollow" && body && body.user_id != null && j && j.success !== false) { followStore.mark(body.user_id, false); refreshFollowMarks(); }
  /* ریسینک debounced وضعیت فالو با سرور بعد از هر کنش موفق */
  if ((epName === "follow" || epName === "unfollow") && body && body.user_id != null && j && j.success !== false) followStore.syncFromServer();
  /* ابطال کش محلی بعد از هر عمل mutating موفق — دکمهٔ کهنه از کش پروفایل هیچجا برنمیگردد */
  if (j && j.success !== false && MUTATE_BUST.has(epName)) profCacheInvalidate(null);
  if (j && j.success === false && j.error_message && !opts.quiet) toast(j.error_message);
  return j;
}
/* صف retry مشترک mutationها — dedupe همزمان، توست فارسی، انتظار Retry-After یا بکآف کوتاه */
async function _retryMutate(ep, body, opts, epName, qep, isGet) {
  const fkey = epName + "|" + (opts._rn || 0) + "|" + JSON.stringify(body || {}); /* _rn در کلید — مرحلهٔ بعدی صف نباید قفل مرحلهٔ خودش را ببیند */
  if (_retryFlight.has(fkey)) return _retryFlight.get(fkey);
  const pr = (async () => {
    const n = (opts._rn || 0) + 1;
    toast("دوباره تلاش شد… (" + toFaDigits(n) + " از ۲)");
    const ra = parseInt(opts._lastRa || "", 10);
    await _retrySleep(ra > 0 && ra <= 10 ? ra * 1000 : 1500 * n);
    return api(ep, body, Object.assign({}, opts, { _rn: n, _lastRa: opts._lastRa }));
  })().finally(() => _retryFlight.delete(fkey));
  _retryFlight.set(fkey, pr);
  return pr;
}
/* ── فالواستور سینکشده با سرور: source of truth واقعی، لیست following_ids از me{return_following_ids:true}.
   cache محلی فقط برای رندر فوری؛ بعد از هر follow/unfollow ریسینک debounced وضعیت را با سرور میسنجد ── */
const followStore = {
  set: (() => { try { return new Set(JSON.parse(localStorage.getItem("ch_followed") || "[]")); } catch { return new Set(); } })(),
  synced: false,
  _syncT: 0,
  _syncP: null,
  has(id) { return this.set.has(String(id)); },
  mark(id, on) { const k = String(id); if (on) this.set.add(k); else this.set.delete(k); try { localStorage.setItem("ch_followed", JSON.stringify([...this.set])); } catch {} },
  persist() { try { localStorage.setItem("ch_followed", JSON.stringify([...this.set])); } catch {} },
  /* sync از سرور (debounce ۳ ثانیهای تا طوفان درخواست نشود)؛ force فقط در بوت */
  syncFromServer(force) {
    const now = Date.now();
    if (!force) {
      if (this._syncP) return this._syncP;
      if (now - this._syncT < 3000) { this._syncP = setTimeout(() => { this._syncP = null; this.syncFromServer(true); }, 3000); return this._syncP; }
    }
    this._syncT = now;
    const p = api("me", { return_following_ids: true }, { quiet: true }).then(r => {
      this._syncP = null;
      if (r && Array.isArray(r.following_ids)) {
        const fresh = new Set(r.following_ids.map(String));
        const changed = fresh.size !== this.set.size || [...fresh].some(x => !this.set.has(x));
        if (changed) { this.set = fresh; this.persist(); refreshFollowMarks(); }
        this.synced = true;
      }
    }).catch(() => { this._syncP = null; });
    if (force) return p;
    this._syncP = p;
    return p;
  },
};
/* آیا کاربر دنبالشده؟ فلگ واقعی سرور اولویت دارد؛ اگر نبود cache محلی */
const isFollowedUser = (u) => {
  if (!u) return false;
  if (typeof u.is_followed === "boolean") return u.is_followed;
  if (u.follow_status) return u.follow_status === "following";
  return u.user_id != null && followStore.has(u.user_id);
};
/* همگنسازی همهٔ نشانهای فالو روی صفحه با وضعیت واقعی سرور:
   + صحنه حذف، دکمههای یکنواخت fb-follow به حالت دنبالشده/دنبال برمیگردند */
const refreshFollowMarks = () => {
  document.querySelectorAll(".u-follow[data-fuid]").forEach(b => { if (followStore.has(b.dataset.fuid)) b.remove(); });
  document.querySelectorAll(".fb-follow[data-fuid]").forEach(b => {
    const on = followStore.has(b.dataset.fuid);
    b.dataset.followed = on ? "1" : "0";
    b.textContent = on ? "دنبالشده" : (b.dataset.back === "1" ? "فالو بک" : "دنبال");
    const bb = b.parentElement && b.parentElement.querySelector(`.fb-back[data-fuid="${b.dataset.fuid}"]`);
    if (bb) bb.textContent = on ? "متقابل" : "فالو بک";
  });
};
/* ── دکمهٔ فالو یکنواخت با وضعیت واقعی سرور — تنها مسیر رندر دکمهٔ فالو کاربر:
   دنبالشده = قابل آنفالو؛ اگر او هم ما را دنبال کرده باشد بج «فالو بک/متقابل» ── */
const followBtnHtml = (u, cls) => {
  if (u == null || u.user_id == null) return "";
  const on = isFollowedUser(u);
  const back = u.follows_me === true;
  const badge = back ? `<span class="pill fb-back" data-fuid="${u.user_id}">${on ? "متقابل" : "فالو بک"}</span>` : "";
  const label = on ? "دنبالشده" : (back ? "فالو بک" : "دنبال");
  return `${badge}<button class="mini fb-follow ${cls || ""}" data-fuid="${u.user_id}" data-followed="${on ? "1" : "0"}" data-back="${back ? "1" : "0"}">${label}</button>`;
};
/* یک هندلر سراسری (capture) برای همهٔ دکمههای fb-follow — follow/unfollow با endpoint واقعی؛
   بعد از پاسخ موفق: store محلی + ریسینک سرور + همگنسازی همهٔ دکمههای همان کاربر در صفحه */
document.addEventListener("click", async (ev) => {
  const b = ev.target.closest(".fb-follow");
  if (!b || b.disabled) return;
  ev.stopPropagation();
  const id = Number(b.dataset.fuid);
  const willFollow = b.dataset.followed !== "1";
  const r = await api(willFollow ? "follow" : "unfollow", { user_id: id }).catch(e => ({ success: false, error_message: (e && e.message) || "ناموفق" }));
  if (r && r.success !== false && !r._rate_limited) {
    followStore.mark(id, willFollow);
    refreshFollowMarks();
    followStore.syncFromServer();
    toast(willFollow ? "دنبال شد" : "از دنبال کردن برداشته شد");
  } else  if (r && r.error_message && !r._rate_limited) toast(r.error_message);
}, true);
/* درج دکمهٔ فالو (که ممکن است بج متقابل هم داشته باشد) بهدرستی در یک ظرف */
const appendFollowBtn = (parent, u, cls) => {
  const html = followBtnHtml(u, cls);
  if (!html) return null;
  const d = document.createElement("div"); d.style.display = "contents"; d.innerHTML = html;
  const nodes = [...d.children]; nodes.forEach(n => parent.appendChild(n));
  return nodes[0] || null;
};
const $ = html => { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; };
/* ── ممیزی سراسری «پرش صفحه» (کارفرما: پرشها جاهای دیگر هم دیده میشود) — الگوی واحد ──
   ۱) rowNav: هر هندلر ردیف کلیکخور با این گارد پیچیده میشود؛ اگر تپ روی یک کنترل واقعی
   (دکمهٔ فالو/حذف/ذخیره، چیپ، لینک، اینپوت) بود هندلرِ ردیف اجرا نمیشود و فقط خودِ کنترل عمل میکند.
   ۲) navToProfile/navBackFn: ناوبری ردیف → پروفایل حافظهٔ back دارد؛ بازگشت به همان لیست و همان جای اسکرول میرود.
   ۳) withScroll: هر رندر مجددِ لیست بعد از mutation اسکرول را نگه میدارد. */
const ROW_CTL_SEL = ".btn, .mini, button, .fb-follow, .fb-back, .chip, .snap-chip, a, input, select, textarea, [data-f], [data-p], .opt, .seg-b, .join-btn";
const rowNav = (fn) => (ev) => { try { if (ev && ev.target && ev.target.closest && ev.target.closest(ROW_CTL_SEL)) return; } catch (e) {} return fn(ev); };
let _navBack = null;
let _navKeepBack = false;
const navToProfile = (uid, backFn) => { if (typeof backFn === "function") { _navBack = backFn; _navKeepBack = true; } return profileScreen(uid); };
const navBackFn = (fallback) => () => {
  const f = _navBack; _navBack = null; _navKeepBack = false;
  const pg0 = document.querySelector(".page"); const st0 = pg0 ? pg0.scrollTop : 0;
  let went = false;
  if (typeof f === "function") { try { f(); went = true; } catch (e) {} }
  if (!went) (fallback || homeScreen)();
  /* اسکرول لیست پس از بازگشت تا عمق قبلی برمیگردد (محتوا async میآید؛ تا ۲ ثانیه تلاش میشود) */
  let tries = 0;
  const t = setInterval(() => { tries++; const pg = document.querySelector(".page");
    if (pg && pg.scrollHeight - pg.clientHeight >= st0 && st0 > 0) { pg.scrollTop = st0; clearInterval(t); }
    else if (tries > 25) clearInterval(t); }, 80);
};
const withScroll = (box, fn) => { const el = typeof box === "string" ? document.querySelector(box) : box; const t = el ? el.scrollTop : 0; const r = fn(); if (el) requestAnimationFrame(() => { try { el.scrollTop = t; } catch (e) {} }); return r; };
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
/* ── لینکهای عمومی کلاب‌وب — همهٔ share/دعوت/کپی در UI فقط با همین قالب (مأموریت کارفرما) ──
   اتاق: /r/<کد کانال> · هاوس: /h/<social_club_id> · پروفایل: /u/<user_id> — مسیرهای عمومی بدون login در server.py */
const CLUBWEB_BASE = "https://clubweb.cv";
const roomLink = code => CLUBWEB_BASE + "/r/" + encodeURIComponent(code);
const houseLink = id => CLUBWEB_BASE + "/h/" + encodeURIComponent(id);
const userLink = id => CLUBWEB_BASE + "/u/" + encodeURIComponent(id);
/* مصرف لینک عمومی پس از ورود: سرور مسیرهای /r /h /u را به صفحهٔ وباپ میفرستد و کلید ch_deeplink میگذارد؛
   اتاق = join بعد از login (roomScreen)، هاوس = clubScreen، پروفایل = profileScreen */
async function consumeDeeplink() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem("ch_deeplink") || "null"); } catch (e) { d = null; }
  if (!d || !d.type || !d.id || (Date.now() - (d.t || 0) > 10 * 60 * 1000)) { try { localStorage.removeItem("ch_deeplink"); } catch (e) {} return false; }
  try { localStorage.removeItem("ch_deeplink"); } catch (e) {}
  if (!/^[A-Za-z0-9_-]{3,64}$/.test(String(d.id))) return false;
  if (d.type === "r") {
    /* probe واقعی get_channel قبل از ورود — لینک /r/کدخراب دیگر اتاق توخالی + توست خام Agora نمیدهد */
    toast("باز کردن اتاق از لینک");
    const g = await api("get_channel", { channel: String(d.id) }).catch(() => null);
    if (!g || g.success === false || (g.error_message || "").includes("Invalid")) {
      toast("این اتاق در دسترس نیست — کد لینک معتبر نیست یا اتاق بسته شده");
      return false;
    }
    roomScreen(String(d.id));
  }
  else if (d.type === "h") { toast("باز کردن هاوس از لینک"); clubScreen(String(d.id)); }
  else if (d.type === "u") { toast("باز کردن پروفایل از لینک"); profileScreen(Number(d.id) || String(d.id)); }
  else return false;
  return true;
}
/* ── پارس لینکهای دعوت کلابهاوس (مأموریت کارفرما): فرمها
   clubhouse.com/i/<نام-اتاق>/<کد> ، clubhouse.com/room/<کد> ، ?channel=کد ، لینک خودمان /r/کد ، و کد خام ۸حرفی ── */
const parseChLink = (txt) => {
  if (!txt) return null;
  let t;
  try { t = decodeURIComponent(String(txt).trim()); } catch (e) { t = String(txt).trim(); }
  let m = t.match(/clubhouse\.com\/i\/[^\/?#]+\/([A-Za-z0-9]{4,32})/i);
  if (m) return { code: m[1] };
  m = t.match(/clubhouse\.com\/room\/([A-Za-z0-9]{4,32})/i);
  if (m) return { code: m[1] };
  m = t.match(/[?&]channel=([A-Za-z0-9]{4,32})/i);
  if (m) return { code: m[1] };
  m = t.match(/clubweb\.cv\/r\/([A-Za-z0-9]{4,32})/i);
  if (m) return { code: m[1] };
  /* لینک پروفایل رسمی: clubhouse.com/@username و clubhouse.com/u/<username> — و لینک خودمان /u/<شناسهٔ عددی> */
  m = t.match(/clubhouse\.com\/@([A-Za-z0-9._-]{1,40})/i);
  if (m) return { user: m[1] };
  m = t.match(/clubhouse\.com\/u\/([A-Za-z0-9._-]{1,40})/i);
  if (m) return { user: m[1] };
  m = t.match(/clubweb\.cv\/u\/(\d{2,20})/i);
  if (m) return { uid: m[1] };
  if (/^[A-Za-z0-9]{8}$/.test(t)) return { code: t };
  return null;
};
/* resolve واقعی: اول get_channel مستقیم؛ اگر نشد جستجوی اتاق زنده؛ سپس ورود به صفحهٔ اتاق همان کانال.
   منقضی/پیدا نشد = پیام فارسی صادقانه (اتاقهای کلابهاوس بعد از پایان جلسه بسته میشوند) */
async function resolveChLink(txt) {
  const p = parseChLink(txt);
  if (!p) return false;
  /* لینک پروفایل: شناسهٔ عددی مستقیم؛ یوزرنیم → get_profile {username} (مسیر زندهٔ تأییدشده)، فالبک جستجوی UserProfile */
  if (p.user || p.uid) {
    if (p.uid && /^\d+$/.test(p.uid)) { profileScreen(Number(p.uid)); return true; }
    const un = p.user;
    toast("باز کردن پروفایل از لینک کلابهاوس…");
    let pr = await api("get_profile", { username: un }).catch(() => null);
    let up = pr && pr.user_profile;
    if (!up || !up.user_id) {
      try {
        const s = await api("search", { query: un, limit_to_object_types: ["UserProfile"] }).catch(() => null);
        const hits = (s && s.items || []).map(it => it && (it.user || it.user_profile)).filter(Boolean);
        const hit = hits.find(u => String(u.username || "").toLowerCase() === un.toLowerCase());
        if (hit) up = hit;
      } catch (e) {}
    }
    if (up && up.user_id) { profileScreen(Number(up.user_id) || up.user_id); return true; }
    toast("کاربری با یوزرنیم «" + un + "» پیدا نشد — یوزرنیم شاید تغییر کرده یا پروفایل محافظتشده است");
    return false;
  }
  const code = p.code;
  toast("باز کردن اتاق از لینک کلابهاوس…");
  const g = await api("get_channel", { channel: code }).catch(() => null);
  if (g && g.success !== false && !(g.error_message || "").includes("Invalid")) {
    roomScreen(code);
    return true;
  }
  try {
    const s = await api("search", { query: code, limit_to_object_types: ["LiveChannel"] }).catch(() => null);
    const chs = (s && (s.channels || s.live_channels)) || [];
    const hit = chs.find(c => c && String(c.channel || "").toLowerCase() === code.toLowerCase());
    if (hit) { roomScreen(hit.channel); return true; }
  } catch (e) {}
  toast("این اتاق دیگر در دسترس نیست — اتاقهای کلابهاوس بعد از پایان جلسه بسته میشوند");
  return false;
}
function avatarHtml(u, size) {
  const ph = u.photo_url || u.photoUrl || "";
  const nm = u.name || u.username || "?";
  const ring = S.speaking.has(String(u.user_id)) ? " speaking" : "";
  return `<div class="avatar${ring}" style="${size ? `width:${Math.round(size * 1.25)}px;height:${Math.round(size * 1.25)}px;font-size:${Math.round(size * 1.25 / 2.6)}px` : ""}"><span class="av-fbk">${esc(nm[0] || "?")}</span>${ph ? `<img src="${esc(ph)}" loading="lazy" onerror="this.remove()">` : ""}</div>`;
}
/* پرسش درونبرنامهای بهجای prompt() خام — مودال iOS با ورودی */
function uiAsk(label, cb, opt) {
  opt = opt || {};
  const bg = document.createElement("div"); bg.className = "modal-bg";
  const m = document.createElement("div"); m.className = "modal";
  m.innerHTML = `<div class="m-title">${esc(label)}</div><input class="ask-in" ${opt.num ? 'inputmode="numeric"' : ""} style="width:100%;margin-top:8px"><div class="m-actions"><button class="btn gray">انصراف</button><button class="btn">ثبت</button></div>`;
  const close = () => { bg.classList.add("out"); m.classList.add("out"); setTimeout(() => { bg.remove(); m.remove(); }, 220); };
  bg.onclick = close;
  const [bno, bok] = m.querySelectorAll(".m-actions .btn");
  bno.onclick = close;
  bok.onclick = () => {
    const raw = m.querySelector(".ask-in").value.trim();
    if (!raw) return toast("مقدار را وارد کن");
    close();
    if (opt.num) { const n = Number(toEnDigits(raw)); cb(isNaN(n) ? null : n); } else cb(raw);
  };
  document.body.appendChild(bg); document.body.appendChild(m);
  setTimeout(() => { try { m.querySelector(".ask-in").focus(); } catch (e) {} }, 80);
}
/* ── عضویت در هاوس: follow_club روی سرور ۴۰۴ قطعی است — مسیر واقعی join_social_club با مودال تأیید iOS ── */
async function joinHouseConfirm(cid, name, btnEl) {
  if (!cid) return toast("شناسهٔ هاوس در پاسخ نبود");
  const doJoin = async () => {
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = "در حال عضویت…"; }
    const r = await api("join_social_club", { social_club_id: cid }).catch(er => ({ success: false, error_message: String(er) }));
    if (r && r.success !== false) {
      if (btnEl) { btnEl.textContent = "عضو هستی"; btnEl.disabled = true; btnEl.style.opacity = ".55"; }
      toast("به هاوس پیوست شد: " + (name || ""));
    } else {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = "عضویت"; }
      toast("عضویت انجام نشد — " + ((r && r.error_message) || "ناموفق"));
    }
  };
  iosModal("عضویت در هاوس", "وارد «" + (name || "این هاوس") + "» میشوی؟", [
    { t: "عضویت", f: doJoin },
    { t: "انصراف", k: "gray" },
  ]);
}
let topLinkFn = null;
const ic_invite_fallback = `<svg viewBox="0 0 24 24"><circle cx="10" cy="8.5" r="3.4"/><path d="M3.8 19.5c1-3.4 3.6-5 6.2-5s5.2 1.6 6.2 5"/><path d="M18.5 6.5v6M15.5 9.5h6"/></svg>`;
const ic_bell_fallback = `<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/></svg>`;
const ic_gear_fallback = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.56-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.09a1.7 1.7 0 0 0 1-1.56V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.09a1.7 1.7 0 0 0 1.56 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.56 1z"/></svg>`;
/* آیکنهای هموزن جایگزین ایموجیهای تزئینی — فقط ظاهر؛ مقادیر ارسالی به سرور دستنخورده میمانند */
const CW = window.CWI || {};
const ic_invite = CW.invite || ic_invite_fallback, ic_bell = CW.bell || ic_bell_fallback, ic_gear = CW.gear || ic_gear_fallback;
const ic_play = `<svg class="ic-s" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>`;
const ic_pause = `<svg class="ic-s" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`;
const ic_heart = `<svg class="ic-s" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3.1A4.6 4.6 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>`;
/* آواتار هدر با حلقهٔ وضعیت ظریف — wrapper حامل حلقه و فالبک آیکن؛ img روی فالبک مینشیند */
const topAvHtml = () => {
  if (!(S.me && S.me.photo_url)) return "";
  const ph = (window.CWI && CWI.person) || "";
  return `<span class="top-av-wrap"><span class="top-av-ph">${ph}</span><img class="top-av" id="top-av" src="${esc(S.me.photo_url)}" alt="" onerror="this.style.display='none'"></span>`;
};
function topbar(title, linkText, linkFn, actions) {
  topLinkFn = linkFn || null;
  const meAv = topAvHtml();
  const acts = actions ? `<div class="top-acts">${actions}</div>` : "";
  return `<div class="topbar"><span class="top-title" style="flex:1">${esc(title)}</span>${acts}${linkText ? `<a id="toplink">${esc(linkText)}</a>` : ""}${meAv}</div>`;
}
/* آواتار هدر بعد از me() دیر برسد هم درج/سیمکشی شود — رندر اولیه پیش از پاسخ سرور بدون آواتار میماند */
/* ناوبری درختی عمومی — زیرصفحهٔ درختی با بازگشت و همان زبان بصری تنظیمات (سبک و فونت مشترک) */
function subShell(title, backFn, bodyHtml) {
  render(topbar(title, "بازگشت", backFn || (() => homeScreen())) + `<div class="page sub-page">${bodyHtml}</div>`);
}
function updateTopAvatar() {
  const tb = document.querySelector(".topbar");
  if (!tb || !S.me || !S.me.photo_url) return;
  let av = document.getElementById("top-av");
  if (!av) { tb.insertAdjacentHTML("beforeend", topAvHtml()); av = document.getElementById("top-av"); }
  if (av && !av.dataset.wired) { av.dataset.wired = "1"; av.onclick = () => { if (S.uid) avatarMenu(); }; }
}
/* خروج کامل از اتاق در هر مسیری: خروج سرور + تخلیهٔ صدا + صفر کردن حالت + حذف داک و قرص و پیل — هیچ نشانی از اتاق روی صفحات دیگر نمیماند */
function leaveRoomAll(silent) {
  const code = S.roomCode;
  if (code) api("leave_channel", { channel: code }).catch(e => netFail(e, true));
  S.roomCode = ""; S.roomTopic = "";
  try { localStorage.removeItem("ch_room"); localStorage.removeItem("ch_room_t"); } catch (e) {}
  if (S.roomTimer) clearInterval(S.roomTimer);
  if (S.pingTimer) { clearInterval(S.pingTimer); S.pingTimer = null; }
  if (S.agora) { try { S.agora.leave(); } catch (e) {} S.agora = null; }
  teardownRoomAudio();
  const pill = document.getElementById("room-pill"); if (pill) pill.remove();
  const mp = document.getElementById("mini-player"); if (mp) mp.remove();
  if (code && !silent) toast("از اتاق خارج شدی");
}
function render(html) {
  /* پشتهٔ ناوبری: هر رندرِ معمولی حافظهٔ back را پاک میکند؛ فقط مسیر navToProfile آن را نگه میدارد */
  if (!_navKeepBack) _navBack = null; else _navKeepBack = false;
  const wasRoom = !!document.getElementById("speakers");
  const entering = !!S._enteringRoom; S._enteringRoom = false;
  document.querySelectorAll(".room-dock").forEach(e => e.remove());
  document.body.classList.remove("room-wide");
  setTimeout(() => updateMiniPlayer(), 50);
  app.innerHTML = html;
  /* قانون کارفرما: بازگشت ≠ خروج — تا دکمهٔ خروج زده نشده کاربر داخل اتاق فرض میشود:
     صدا (آگورا) و پینگ اتاق همهصفحهای ادامه دارند، پیل/mini-player وضعیت را نشان میدهند.
     فقط حلقههای مخصوص صفحهٔ اتاق (رفرش اتاق/کامنتها) با ترک صفحه بسته میشوند
     و در ورود مجدد از drawRoom از نو ساخته میشوند — خروج واقعی فقط در ب-خروج/پیل. */
  if (wasRoom && !document.getElementById("speakers") && !entering && S.roomCode) {
    if (S.roomTimer) { clearInterval(S.roomTimer); S.roomTimer = null; }
    stopLiveComments();
  }
  else if (!S.roomCode) { const p = document.getElementById("room-pill"); if (p) p.remove(); }
  const t = document.getElementById("toplink"); if (t) t.onclick = () => { if (topLinkFn) topLinkFn(); };
  const av = document.getElementById("top-av"); if (av) av.onclick = () => { if (S.uid) avatarMenu(); };
  updateTopAvatar();
}
/* ── منوی آواتار هدر — شیت iOS با آیتمهای همه دارای مقصد واقعی ── */
function avatarMenu() {
  document.querySelectorAll(".av-sheet, .av-sheet-bg").forEach(e => e.remove());
  const sh = document.createElement("div"); sh.className = "sheet av-sheet";
  const CW2 = window.CWI || {};
  const item = (id, label, sub, ico, cls) => `<button class="av-row ${cls || ""}" id="${id}"><span class="av-ic">${CW2[ico] || ""}</span><span class="av-l">${label}</span>${sub ? `<span class="av-s">${sub}</span>` : ""}<span class="av-chev">${CW2.chev || "‹"}</span></button>`;
  const grp = (t) => `<div class="av-grp">${t}</div>`;
  const me = S.me || {};
  const avBig = (window.CWI && CWI.person) || "";
  const av = me.photo_url ? `<span class="av-big-wrap">${avBig !== "" ? `<span class="av-big-ph">${avBig}</span>` : ""}<img class="av-big" src="${esc(me.photo_url)}" alt="" onerror="this.style.display='none'"></span>` : `<span class="av-big av-big-ph">${avBig}</span>`;
  sh.innerHTML = `<div class="sheet-handle"></div>
    <div class="av-head">${av}<div class="av-hmeta"><div class="av-hname">${esc(me.name || "من")}</div><div class="av-huser">${esc(me.username ? "@" + me.username : "کلاب‌وب")}</div></div></div>
    ${grp("حساب")}
    <div class="av-card">
    ${item("am-prof", "پروفایل من", "", "person")}
    ${item("am-edit", "ویرایش پروفایل", "", "pencil")}
    ${item("am-status", "وضعیت", "وضعیت اتصال سرور", "signal")}
    </div>
    ${grp("فعالیت")}
    <div class="av-card">
    ${item("am-invite", "دعوت دوستان", "", "invite")}
    ${item("am-acts", "فعالیتها", "", "clock")}
    ${item("am-friends", "دوستان", "", "people")}
    ${item("am-clubs", "هاوسهای من", "", "house")}
    </div>
    ${grp("سیستم")}
    <div class="av-card">
    ${item("am-settings", "تنظیمات", "", "gear")}
    ${item("am-diag", "گزارش عیب‌یابی", "", "diag")}
    ${item("am-logout", "خروج از حساب", "", "logout", "danger")}
    </div>`;
  const bgel = document.createElement("div"); bgel.className = "sheet-bg av-sheet-bg";
  document.body.appendChild(bgel); document.body.appendChild(sh);
  const close = () => { sh.classList.remove("show"); setTimeout(() => { sh.remove(); bgel.remove(); }, 200); };
  bgel.onclick = close;
  requestAnimationFrame(() => sh.classList.add("show"));
  const go = (fn) => { close(); setTimeout(fn, 120); };
  const bindId = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = () => go(fn); };
  bindId("am-prof", () => profileScreen(Number(S.uid)));
  bindId("am-edit", () => accountSettings());
  bindId("am-invite", () => inviteFriendsModal());
  bindId("am-acts", () => activitiesScreen());
  bindId("am-friends", () => friendsScreen());
  bindId("am-clubs", () => myClubsScreen());
  bindId("am-settings", () => settingsScreen());
  bindId("am-diag", () => diagScreen());
  bindId("am-status", async () => {
    const st = await fetch("/diag").then(r => r.ok).catch(() => false);
    iosModal("وضعیت", st ? "سرور کلاب‌وب در دسترس است و پاسخ میدهد." : "سرور کلاب‌وب در دسترس نیست — اتصال اینترنت را بررسی کن.", [{ t: "باشه", k: "gray" }]);
  });
  bindId("am-logout", () => iosModal("خروج از حساب", "از حساب کلاب‌وب خارج می‌شوید؟ برای ورود دوباره به کد پیامکی نیاز دارید.", [
    { t: "خروج", k: "red", f: () => {
      localStorage.removeItem("ch_token"); localStorage.removeItem("ch_uid"); localStorage.removeItem("ch_room"); localStorage.removeItem("ch_room_t");
      S.token = null; S.uid = null;
      toast("از حساب خارج شدید"); loginScreen();
    } },
    { t: "انصراف", k: "gray" }
  ]));
}
function tabs(active) {
  const iconsFill = {
    "explore": `<svg viewBox="0 0 24 24" class="fill"><path d="M12 2.6a9.4 9.4 0 1 0 0 18.8 9.4 9.4 0 0 0 0-18.8zm4.3 5.1-2.5 5.7a1.2 1.2 0 0 1-.6.6l-5.7 2.5a.55.55 0 0 1-.72-.72l2.5-5.7c.14-.28.36-.5.63-.6l5.7-2.5a.55.55 0 0 1 .72.72z"/></svg>`,
    "friends": `<svg viewBox="0 0 24 24" class="fill"><path d="M9.5 4.4a4.1 4.1 0 1 1 0 8.2 4.1 4.1 0 0 1 0-8.2zm9.9 1.6a.9.9 0 0 1 .9.9v1.5h1.5a.9.9 0 1 1 0 1.8h-1.5V11.7a.9.9 0 1 1-1.8 0v-1.5h-1.5a.9.9 0 1 1 0-1.8h1.5V6.9a.9.9 0 0 1 .9-.9zM2.6 20c1-3.8 3.9-5.6 6.9-5.6s5.9 1.8 6.9 5.6a1 1 0 0 1-1 1.3H3.6a1 1 0 0 1-1-1.3z"/></svg>`,
    "chats": `<svg viewBox="0 0 24 24" class="fill"><path d="M12.2 3.6a8.9 8.9 0 0 1 0 17.8c-1.5 0-2.9-.3-4.1-.9l-4.5 1.2a.7.7 0 0 1-.86-.88l1.3-4.2a8.9 8.9 0 0 1 8.16-13z"/></svg>`
  };
  const t = (key, label) => `<button class="tab ${active === key ? "on" : ""}" id="t-${key}" aria-label="${label}"><span class="tab-ic">${active === key && iconsFill[key] ? iconsFill[key] : icons[key]}</span>${key === "chats" ? `<span class="badge" id="chat-badge" style="display:none"></span>` : ""}</button>`;
  return `<div class="tabbar">
    ${t("home", "خانه")}${t("explore", "جستجو")}${t("friends", "دوستان")}${t("chats", "چتها")}
</div>`;
}
const icons = {"home": "<svg viewBox=\"0 0 24 24\" class=\"fill\"><path d=\"M4 10.5 12 3.5l8 7V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z\"/></svg>", "explore": "<svg viewBox=\"0 0 24 24\"><circle cx=\"11\" cy=\"11\" r=\"7.2\"/><path d=\"m21 21-4.2-4.2\"/></svg>", "friends": "<svg viewBox=\"0 0 24 24\"><circle cx=\"9.5\" cy=\"8.5\" r=\"3.6\"/><path d=\"M3.2 20c1.1-3.6 3.9-5.2 6.3-5.2s5.2 1.6 6.3 5.2\"/><path d=\"M18.5 5.5v6M15.5 8.5h6\"/></svg>", "chats": "<svg viewBox=\"0 0 24 24\"><path d=\"M21 12.2a8.2 8.2 0 0 1-8.2 8.2H3.8l2.1-3.1a8.2 8.2 0 1 1 15.1-5.1z\"/><path d=\"M8 10.4h8M8 13.6h5\"/></svg>", "diag": "<svg viewBox=\"0 0 24 24\"><path d=\"M4 4h16v12H9l-5 4z\"/></svg>", "act": "<svg viewBox=\"0 0 24 24\"><path d=\"M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8\"/><path d=\"M10.3 21a2 2 0 0 0 3.4 0\"/></svg>", "profile": "<svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21c1-4 4.5-6 8-6s7 2 8 6\"/></svg>"};
function wireTabs(active) {
  const go = { "t-home": homeScreen, "t-act": activitiesScreen, "t-explore": exploreScreen, "t-chats": chatsScreen, "t-friends": friendsScreen, "t-prof": profileScreen, "t-diag": diagScreen };
  for (const id in go) { const el = document.getElementById(id); if (el) el.onclick = () => go[id](); }
}

/* بج نخواندهٔ تب چت: از has_new_segments گفتگوها + تعداد درخواستهای باز — دیتای واقعی سرور */
function updateChatBadge(chats, reqs) {
  const b = document.getElementById("chat-badge");
  if (!b) return;
  const n = (chats || []).filter(c => c.has_new_segments).length + (reqs || []).length;
  b.style.display = n ? "flex" : "none";
  b.textContent = n > 9 ? "۹+" : toFaDigits(n);
}
function toEnDigits(x) { return String(x).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0)); }
function toFaDigits(x) { return String(x).replace(/[0-9]/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]); }
/* ── ترجمهٔ معنایی رشتههای انگلیسی سرور به فارسی روان (نه واژهبهواژه):
   زیرعنوان فید دیسکاوری («100+ rooms / week») و متن دکمهها؛ بجای room=اتاق و week=هفته ── */
function faUI(s) {
  const t = String(s || "").trim();
  let m;
  if ((m = t.match(/^(\d+)\+\s*rooms\s*\/\s*week$/i))) return "بیش از " + toFaDigits(m[1]) + " اتاق در هفته";
  if ((m = t.match(/^(\d+)\s*-\s*(\d+)\s*rooms\s*\/\s*week$/i))) return toFaDigits(m[1]) + " تا " + toFaDigits(m[2]) + " اتاق در هفته";
  if ((m = t.match(/^(\d+)\s*rooms\s*\/\s*week$/i))) return toFaDigits(m[1]) + " اتاق در هفته";
  if ((m = t.match(/^(\d+)\+\s*rooms$/i))) return "بیش از " + toFaDigits(m[1]) + " اتاق";
  if (/^join house$/i.test(t)) return "پیوستن به هاوس";
  if (/^view house$/i.test(t)) return "مشاهدهٔ هاوس";
  if (/^leave house$/i.test(t)) return "ترک هاوس";
  return t;
}
function toPhone(cc, num) {
  cc = toEnDigits(cc).replace(/[^0-9]/g, "").replace(/^0+/, "");
  num = toEnDigits(num).replace(/[^0-9]/g, "").replace(/^0+/, "");
  return "+" + cc + num;
}

/* ── بستر auth: کامپوننتهای قابل استفادهٔ مجدد (OTP، خطا، ارسال مجدد) — سند: /workspace/auth-architecture.md ── */
const AUTH_API = (p, body) => fetch("/auth/" + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(r => r.json()).catch(() => ({ success: false, error_message: "ارتباط با سرور برقرار نشد — چند لحظه بعد دوباره امتحان کن" }));
function authHero(icon, t, s, step, steps) {
  let dots = "";
  for (let i = 0; i < (steps || 2); i++) dots += `<i class="${i < step ? "on" : ""}"></i>`;
  return `<div class="auth-hero"><div class="ah-ic">${icon}</div><div class="ah-t">${esc(t)}</div><div class="ah-s">${esc(s)}</div><div class="auth-steps">${dots}</div></div>`;
}
function authError(id, msg) {
  const el = document.getElementById(id);
  if (!el) return;
  if (msg) { el.innerText = msg; el.classList.add("show"); } else el.classList.remove("show");
}
/* ورودیهای تکرقمی کد — n رقم، سبک اپ iOS: پرش خودکار، بکاسپیس، چسباندن، کاملشدن=onDone */
function otpBoxesHTML(prefix, n) {
  let h = `<div class="otp-wrap" id="${prefix}-wrap">`;
  for (let i = 0; i < (n || 6); i++) h += `<input class="otp-box" id="${prefix}-${i}" inputmode="numeric" maxlength="1" autocomplete="one-time-code" aria-label="رقم ${toFaDigits(i + 1)}">`;
  return h + `</div>`;
}
function wireOtp(prefix, opts) {
  const n = (opts && opts.n) || 6, boxes = [];
  for (let i = 0; i < n; i++) boxes.push(document.getElementById(prefix + "-" + i));
  const code = () => boxes.map(b => toEnDigits(b.value)).join("");
  const done = () => { if (code().length === n && opts && opts.onDone) opts.onDone(code()); };
  boxes.forEach((b, i) => {
    b.addEventListener("input", () => {
      b.value = toEnDigits(b.value).replace(/[^0-9]/g, "").slice(-1);
      b.classList.toggle("filled", !!b.value);
      authError((opts && opts.errId) || "", "");
      if (b.value && i < n - 1) boxes[i + 1].focus();
      done();
    });
    b.addEventListener("keydown", e => {
      if (e.key === "Backspace" && !b.value && i > 0) boxes[i - 1].focus();
      if (e.key === "Enter") done();
    });
    b.addEventListener("paste", e => {
      e.preventDefault();
      const digits = toEnDigits((e.clipboardData || window.clipboardData).getData("text")).replace(/[^0-9]/g, "").slice(0, n);
      digits.split("").forEach((d, j) => { if (boxes[j]) { boxes[j].value = d; boxes[j].classList.add("filled"); } });
      if (digits.length) (boxes[Math.min(digits.length, n - 1)]).focus();
      done();
    });
  });
  setTimeout(() => boxes[0] && boxes[0].focus(), 250);
  return { boxes, code, bad: () => boxes.forEach(b => { b.classList.add("bad"); setTimeout(() => b.classList.remove("bad"), 700); }), clear: () => boxes.forEach(b => { b.value = ""; b.classList.remove("filled"); }) };
}
/* دکمهٔ ارسال مجدد با شمارش معکوس ارقام فارسی — مستقل از نوع اعتبار */
function wireResend(btnId, seconds, fn) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  let left = seconds;
  btn.disabled = true;
  const tick = () => {
    if (left <= 0) { btn.disabled = false; btn.innerText = "ارسال مجدد کد"; return; }
    btn.innerText = "ارسال مجدد تا " + toFaDigits(left) + " ثانیه دیگر";
    left--; setTimeout(tick, 1000);
  };
  tick();
  btn.onclick = () => { if (!btn.disabled) fn(); };
}
const ic_auth_mail = `<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3.5 7 8.5 6 8.5-6"/></svg>`;
const ic_auth_check = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9"/></svg>`;

/* ── ورود با ایمیل: دو مرحله — ایمیل، کد ۶ رقمی، سپس پیوند به ورود موجود ── */
function emailAuthScreen(email, msg) {
  const EMAIL_RE = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/;
  render(`${topbar("ورود با ایمیل", "بازگشت", () => loginScreen())}
    <div class="page">
      <div id="ea-stage1">
        ${authHero(ic_auth_mail, "با ایمیل وارد شو", "کد تأیید ۶ رقمی به ایمیلت میفرستیم — تا ۱۰ دقیقه معتبر است", 1, 2)}
        <div class="card">
          <div class="auth-field"><input id="ea-email" type="email" inputmode="email" dir="ltr" placeholder="name@example.com" autocomplete="email" style="text-align:left"></div>
          <div class="auth-err" id="ea-err"></div>
          <button class="btn" id="ea-go">ارسال کد تأیید</button>
          <div class="auth-hint">ایمیلت فقط در همین مرورگر میماند و سرور کلابهاوس آن را نمیبیند</div>
        </div>
      </div>
      <div id="ea-stage2" style="display:none">
        ${authHero(ic_auth_mail, "کد را وارد کن", "کد ۶ رقمی را که برایت فرستادیم وارد کن", 2, 2)}
        <div class="card">
          <div class="auth-code-sent"><span class="dot"></span><span>کد به <span class="em" id="ea-em"></span> فرستاده شد</span></div>
          ${otpBoxesHTML("ea", 6)}
          <div class="auth-err" id="ea-err2"></div>
          <button class="btn" id="ea-verify">تأیید و ادامه</button>
          <button class="auth-resend" id="ea-resend">ارسال مجدد کد</button>
          <button class="auth-resend" id="ea-back" style="color:var(--sec)">تغییر ایمیل</button>
          <div class="auth-hint" id="ea-hint"></div>
        </div>
      </div>
      <div id="ea-stage3" style="display:none">
        <div class="card auth-done">
          <div class="ah-ic" style="background:var(--fill);color:var(--green);margin:0 auto">${ic_auth_check}</div>
          <div class="ad-t">ایمیل تأیید شد</div>
          <div class="ad-s">اکنون به صفحهٔ ورود اصلی برمیگردی — آنجا با شماره و رمز، یا توکن وارد شو</div>
        </div>
        <button class="btn" id="ea-tologin">رفتن به صفحهٔ ورود</button>
      </div>
    </div>`);
  if (msg) authError("ea-err", msg);
  const emailEl = document.getElementById("ea-email");
  if (email) emailEl.value = email;
  const go = async () => {
    const em = toEnDigits(emailEl.value.trim());
    if (!EMAIL_RE.test(em)) {
      emailEl.classList.add("bad"); authError("ea-err", "ایمیل معتبر نیست — شکل درست مثل name@example.com است");
      setTimeout(() => emailEl.classList.remove("bad"), 700);
      return;
    }
    authError("ea-err", "");
    const g = document.getElementById("ea-go");
    g.disabled = true; g.innerText = "در حال ارسال…";
    const r = await AUTH_API("request-code", { email: em });
    g.disabled = false; g.innerText = "ارسال کد تأیید";
    if (!r.success) return authError("ea-err", r.error_message || "ارسال کد ناموفق بود — دوباره امتحان کن");
    showStage2(em, r.test_mode);
  };
  const showStage2 = (em, testMode) => {
    document.getElementById("ea-stage1").style.display = "none";
    document.getElementById("ea-stage2").style.display = "";
    document.getElementById("ea-em").innerText = em;
    const hint = document.getElementById("ea-hint");
    hint.innerText = testMode ? "حالا تست است — کد در لاگ سرور ثبت شده و ایمیل واقعی نرفته" : "ایمیل واقعی فرستاده شد — پوشهٔ ورودی یا هرزنامه را هم ببین";
    wireResend("ea-resend", 60, () => resend(em));
    otp = wireOtp("ea", { n: 6, errId: "ea-err2", onDone: () => verify(em) });
  };
  const verify = async (em) => {
    const code = otp.code();
    if (code.length < 6) { otp.bad(); return authError("ea-err2", "کد ۶ رقمی را کامل وارد کن"); }
    authError("ea-err2", "");
    const v = document.getElementById("ea-verify");
    v.disabled = true; v.innerText = "در حال بررسی…";
    const r = await AUTH_API("verify", { email: em, code });
    v.disabled = false; v.innerText = "تأیید و ادامه";
    if (!r.success) { otp.bad(); otp.clear(); setTimeout(() => otp.boxes[0] && otp.boxes[0].focus(), 750); return authError("ea-err2", r.error_message || "کد پذیرفته نشد"); }
    otp.boxes.forEach(b => b.classList.add("ok"));
    try { localStorage.setItem("ch_email_verified", em); } catch (e) {}
    setTimeout(() => {
      document.getElementById("ea-stage2").style.display = "none";
      document.getElementById("ea-stage3").style.display = "";
      document.getElementById("ea-tologin").onclick = () => loginScreen("ایمیل تأیید شد — اکنون وارد شو (شماره و رمز، یا توکن)");
    }, 550);
  };
  const resend = async (em) => {
    const r = await AUTH_API("request-code", { email: em });
    if (!r.success) return authError("ea-err2", r.error_message || "ارسال مجدد ناموفق بود");
    document.getElementById("ea-hint").innerText = r.test_mode ? "کد تازه در لاگ سرور است" : "کد تازه فرستاده شد — پوشهٔ ورودی را ببین";
    otp.clear(); authError("ea-err2", "");
    wireResend("ea-resend", 60, () => resend(em));
  };
  let otp = null;
  document.getElementById("ea-go").onclick = go;
  emailEl.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
  document.getElementById("ea-verify").onclick = () => { if (otp) verify(toEnDigits(document.getElementById("ea-email").value.trim())); };
  document.getElementById("ea-back").onclick = () => emailAuthScreen();
}

/* ── لاگین ── */
function loginScreen(msg) {
  const ccSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.5 9h17M3.5 15h17M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18"/></svg>`;
  const markSvg = `<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8.6 8.6a4.8 4.8 0 0 0 0 6.8"/><path d="M15.4 5.4a9.2 9.2 0 0 1 0 13.2"/><circle cx="4.5" cy="12" r="1.7" fill="currentColor" stroke="none"/></svg>`;
  render(`<div class="lg">
    <div class="lg-hero">
      <div class="lg-logo" aria-hidden="true">${markSvg}</div>
      <div class="lg-name">کلاب‌وب</div>
      <div class="lg-tag">اتاقهای گفتگوی زنده — ساده، امن، فارسی</div>
    </div>
    ${msg ? `<div class="lg-msg">${esc(msg)}</div>` : ""}
    <div class="lg-card">
      <div class="lg-seg" role="tablist">
        <button type="button" class="lg-seg-btn on" id="lg-t-pass" role="tab" aria-selected="true">ورود با رمز</button>
        <button type="button" class="lg-seg-btn" id="lg-t-otp" role="tab" aria-selected="false">کد پیامکی</button>
      </div>
      <div id="lg-pane"></div>
    </div>
    <div class="lg-alt">
      <button type="button" class="lg-link" id="f-email">ورود با ایمیل</button>
      <span class="lg-sepdot" aria-hidden="true">·</span>
      <button type="button" class="lg-link" id="f-manual">ورود با توکن</button>
      <span class="lg-sepdot" aria-hidden="true">·</span>
      <button type="button" class="lg-link" id="f-diag">عیبی‌گیری سرور</button>
    </div>
    <div class="lg-foot">توکن نشست فقط در همین مرورگر ذخیره می‌شود</div>
  </div>`);
  const pane = document.getElementById("lg-pane");
  const tPass = document.getElementById("lg-t-pass");
  const tOtp = document.getElementById("lg-t-otp");
  const phoneRow = () => `
      <div class="lg-row">
        <div class="lg-cc" title="کد کشور بدون صفر و پلاس">${ccSvg}<input id="f-cc" inputmode="numeric" value="98" aria-label="کد کشور"></div>
        <input id="f-num" inputmode="numeric" autocomplete="tel" placeholder="شمارهٔ موبایل بدون صفر اول" title="شماره بدون صفر اول">
      </div>`;
  const onPass = async () => {
    const numEl = document.getElementById("f-num");
    const u = toPhone(document.getElementById("f-cc").value, numEl.value);
    const p = document.getElementById("f-pass").value;
    if (u === "+" || !p) return toast("کد کشور، شماره و رمز را درست وارد کن");
    toast("در حال ورود…");
    const body = { password: p, phone_number: u };
    if (numEl.value.includes("@")) { body.email = toEnDigits(numEl.value.trim()); delete body.phone_number; }
    const r = await api("complete_password_auth", body);
    const tok = r.auth_token || r.access_token || r.token;
    const up = r.user_profile || {};
    if (tok) {
      S.token = tok; localStorage.setItem("ch_token", tok);
      S.uid = String(up.user_id || r.user_id || ""); localStorage.setItem("ch_uid", S.uid);
      S.me = up; homeScreen(); setTimeout(() => { consumeDeeplink(); }, 900);
    } else {
      const em = r.error_message || "";
      const msg = em.includes("high usage")
        ? "سرور کلاب‌هاوس گفت: این اکانت زیاد تلاش کرده — چند دقیقه صبر کن و دوباره بزن (خطای ۴۲۹)"
        : "ورود ناموفق: " + (faSrvErr(em) || friendlyApiErr(0, em) || (em || "چند لحظه بعد دوباره امتحان کن"));
      loginScreen(msg);
    }
  };
  const onOtp = async () => {
    const u = toPhone(document.getElementById("f-cc").value, document.getElementById("f-num").value);
    if (u === "+") return toast("کد کشور و شماره را درست وارد کن");
    toast("در حال ارسال کد…");
    const r = await api("start_phone_number_auth", { phone_number: u, phoneNumber: u });
    if (r.success === false) return toast("ارسال کد ناموفق: " + (faSrvErr(r.error_message) || friendlyApiErr(0, r.error_message || "") || "چند دقیقه بعد دوباره امتحان کن"));
    otpStep2(u);
  };
  const drawPass = () => {
    pane.innerHTML = phoneRow() + `
      <input id="f-pass" type="password" autocomplete="current-password" placeholder="رمز">
      <button class="lg-go" id="f-go">ورود به کلاب‌وب</button>
      <div class="lg-hint">شمارهٔ تلفن یا ایمیل را میتوانی در فیلد شماره وارد کنی</div>`;
    document.getElementById("f-go").onclick = onPass;
  };
  const drawOtp = () => {
    pane.innerHTML = phoneRow() + `
      <button class="lg-go" id="f-otp">دریافت کد پیامکی</button>
      <div class="lg-hint">اگر پیامک نرسید، پس از ارسال کد گزینهٔ تماس صوتی پیشنهاد می‌شود</div>`;
    document.getElementById("f-otp").onclick = onOtp;
  };
  const setTab = (which) => {
    tPass.classList.toggle("on", which === "pass");
    tOtp.classList.toggle("on", which === "otp");
    tPass.setAttribute("aria-selected", which === "pass" ? "true" : "false");
    tOtp.setAttribute("aria-selected", which === "otp" ? "true" : "false");
    which === "pass" ? drawPass() : drawOtp();
  };
  tPass.onclick = () => setTab("pass");
  tOtp.onclick = () => setTab("otp");
  drawPass();
  document.getElementById("f-manual").onclick = () => {
    render(`${topbar("ورود دستی")}<div class="page">
      <input id="m-tok" placeholder="توکن "><input id="m-uid" placeholder="شناسهٔ کاربر ">
      <button class="btn" id="m-go">ورود</button></div>`);
    document.getElementById("m-go").onclick = () => {
      S.token = document.getElementById("m-tok").value.trim();
      S.uid = document.getElementById("m-uid").value.trim();
      localStorage.setItem("ch_token", S.token); localStorage.setItem("ch_uid", S.uid);
      homeScreen();
    };
  };
  document.getElementById("f-email").onclick = () => emailAuthScreen();
  document.getElementById("f-diag").onclick = diagScreen;
}

/* ── خانه: فید ── */
async function skeletonHome() { const b = document.getElementById("feed"); if (!b) return; b.innerHTML = loadHint() + `<div class="skel-card skel"></div><div class="skel-card skel"></div><div class="skel-card skel"></div><div class="skel-grid skel"><div class="skel skel-av"></div><div class="skel skel-av"></div><div class="skel skel-av"></div><div class="skel skel-av"></div></div>`; }
async function homeScreen() {
  S.feedTopic = S.feedTopic || "";
  rtBoot();
  S.feedCursor = null; S._pillsDrawn = false;
  skeletonHome();
  render(topbar("کلاب‌وب", null, null, `<button class="top-ic" id="tb-inv" aria-label="دعوت">${ic_invite}</button><button class="top-ic" id="tb-gear" aria-label="تنظیمات">${ic_gear}</button><button class="top-ic" id="tb-bell" aria-label="اعلانها">${ic_bell}</button>`) + `<div class="page home-page">
    <div id="hero-cta"></div>
    <div class="pills" id="pills"></div>
    <div id="disc-banner"></div>
    <div class="sec-h" id="live-car-h" style="display:none"><span>اتاقهای زندهٔ هاوسها</span><button class="sec-link" id="ln-live">همه را ببین<span class="set-chev">‹</span></button><span id="live-car-cnt"></span></div>
    <div id="live-carousel" class="snap-row"></div>
    <div id="rcs-row"></div>
    <div id="waves-strip"></div>
    <div id="sched-strip"></div>
    <div id="hero-slideshow"></div>
    <div class="sec-h"><span>سرشناسان و پیشنهاد فالو</span><button class="sec-link" id="ln-follow">همه را ببین<span class="set-chev">‹</span></button></div><div id="pinned-creators"></div>
    <div id="foryou-widget"></div>
        <div id="feed"></div>
    <div class="sentinel" id="sentinel"></div>
    <div class="sec-h"><span>جستجوی اتاقهای زنده</span></div>
    <div style="display:flex;gap:6px"><input id="room-q" placeholder="جستجوی اتاق زنده (نام یا موضوع)"><button class="btn" id="room-q-go">جستجو</button></div>
    <div id="room-q-out"></div>
    <div class="sec-h"><span>هاوسهای محبوب</span><button class="sec-link" id="ln-houses">همه را ببین<span class="set-chev">‹</span></button></div><div class="row" id="disc-houses"></div>
    <div class="sec-h"><span>جستجوی کاربر</span></div>
    <div style="display:flex;gap:6px"><input id="user-q" placeholder="نام یا یوزرنیم (با @ هم میشود)"><button class="btn" id="user-q-go">جستجو</button></div>
    <div id="user-q-out"></div>
    <div class="sec-h"><span>جستجوی هاوس</span></div>
    <div style="display:flex;gap:6px"><input id="club-q" placeholder="نام هاوس"><button class="btn" id="club-q-go">جستجو</button></div>
    <div id="club-q-out"></div>
    <button class="host-fab" id="host-btn"><span class="fab-plus">+</span> میزبانی اتاق</button>
    <div class="page-gap"></div>
  </div>` + tabs("home"));
  wireTabs();
  /* اسلایدشو هیرو — آرایه در hero-slides.js (window.HERO_SLIDES)؛ خالی = رندر نمیشود */
  if (window.renderHeroSlides) window.renderHeroSlides("hero-slideshow");
  const wireLn = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  wireLn("ln-live", () => liveRoomsAll());
  wireLn("ln-follow", () => topCreatorsAll());
  wireLn("ln-houses", () => homeHousesAll());
  wireLn("ln-sched", () => homeSchedAll());
  /* ثبت اتاقهای زندهٔ واقعی (سرچ پینشده + فید + مخصوص تو) — فقط کانالهای واقعی، بدون عدد ساختهشده */
  window._liveRoomRegistry = window._liveRoomRegistry || new Map();
  window._updateLiveCount = () => {
    const n = window._liveRoomRegistry.size;
    const el = document.getElementById("hg-s"); if (!el) return;
    if (n > 0) { el.style.display = ""; el.textContent = toFaDigits(n) + " اتاق زنده همین حالا"; }
    else el.style.display = "none";
  };
  (async () => {
    try {
      const heroBox = document.getElementById("hero-cta");
      if (!heroBox || !heroBox.isConnected) return;
      const h = new Date().getHours();
      const greet = h < 12 ? "صبح بخیر" : (h < 17 ? "ظهر بخیر" : (h < 21 ? "عصر بخیر" : "شب بخیر"));
      heroBox.innerHTML = `<div class="hero-cta"><div class="hg-txt"><div class="hg-t" id="hg-t">${greet}</div><div class="hg-s" id="hg-s" style="display:none"></div></div><button class="hg-btn" id="hg-go">ورود به اتاقهای زنده</button></div>`;
      document.getElementById("hg-go").onclick = () => {
        const car = document.getElementById("live-carousel");
        const t = (car && car.children.length) ? car : document.getElementById("live-car-h") && car;
        if (t) t.scrollIntoView({ block: "center" });
      };
      if (S.me && S.me.name) {
        const t = document.getElementById("hg-t"); if (t) t.textContent = greet + "، " + S.me.name;
      } else {
        const r = await api("me", {}).catch(e => netFail(e, true));
        const u = r && (r.user_profile || r.me || r);
        if (u && u.name && heroBox.isConnected) { S.me = S.me || u; const t = document.getElementById("hg-t"); if (t) t.textContent = greet + "، " + u.name; updateTopAvatar(); }
      }
      window._updateLiveCount();
    } catch (e) {}
  })();
  /* ── ویجت بنر دیسکاوری گرادیانی (ویجت ۱ سند) — دیتا فقط از get_discovery_feed:
     items[].social_club_collection.items[] با social_club_id/name/subtitle/photo_url.
     خالی یا خطا = ردیف حذف، نه بنر قلابی. کلکسیون اول مبنای بنر است. ── */
  (async () => {
    const box = document.getElementById("disc-banner");
    if (!box || !box.isConnected) return;
    const df = await api("get_discovery_feed", {}, { quiet: true }).catch(e => netFail(e, true));
    const cols = ((df && df.items) || []).map(it => it.social_club_collection || {}).filter(c => (c.items || []).length);
    const col = cols[0], c = col && col.items[0];
    if (!box.isConnected) return;
    if (!c || !c.social_club_id) return; /* خالی صادقانه: هیچ بنری رندر نمیشود */
    const roomCount = (col.items || []).length;
    const sub = faUI(c.subtitle || "");
    const el = $(`<button class="disc-banner" type="button">
      ${c.photo_url ? `<img class="db-img" src="${esc(c.photo_url)}" alt="">` : ""}
      <span class="db-badge">دیسکاوری</span>
      <div class="db-t">${esc((c.name || "هاوس").length > 24 ? (c.name || "هاوس").slice(0, 24) + "…" : c.name || "هاوس")}</div>
      <div class="db-s">${esc(sub.length > 34 ? sub.slice(0, 34) + "…" : sub)}${roomCount > 1 ? " · " + toFaDigits(roomCount) + " اتاق در این مجموعه" : ""}</div>
      <span class="db-chev">مشاهدهٔ هاوس ‹</span>
    </button>`);
    el.onclick = rowNav(() => clubScreen(String(c.social_club_id)));
    box.innerHTML = "";
    box.appendChild(el);
  })();
  /* ── ویجت ردیف افقی اتاقهای زندهٔ واقعی با بج LIVE (ویجت ۳ سند) —
     منبع: get_recent_channels_speakers (GET؛ شکل زندهٔ ثبتشده: {users[], count} —
     users = گویندگان اتاقهای در جریان، count = تعداد واقعی). body زیر ~۵۰۰ بایت کش نمیشود.
     خالی = بخش رندر نمیشود؛ بج و عدد فقط با count واقعی — نه عدد ساختهشده. ── */
  (async () => {
    const box = document.getElementById("rcs-row");
    if (!box || !box.isConnected) return;
    const j = await api("get_recent_channels_speakers?page_size=30", null).catch(e => netFail(e, true));
    if (!box.isConnected) return;
    const spks = ((j && (j.users || j.speakers)) || []).filter(u => u && u.user_id);
    if (!spks.length) return; /* گویندهای در جریان نیست: ردیف حذف — نه بج قلابی */
    const cnt = (typeof (j || {}).count === "number" && j.count > 0) ? j.count : spks.length;
    box.innerHTML = `<div class="sec-h"><span>اتاقهای زندهٔ همین حالا</span><button class="sec-link" id="ln-rcs">همه را ببین<span class="set-chev">‹</span></button></div><div class="snap-row snap-sm"></div>`;
    const row = box.querySelector(".snap-row");
    const ln = document.getElementById("ln-rcs"); if (ln) ln.onclick = () => homeLiveAll();
    spks.slice(0, 12).forEach(u => {
      const el = $(`<div class="lr-card" role="button" tabindex="0">
        <div class="lr-img">${u.photo_url ? `<img src="${esc(u.photo_url)}" alt="">` : ""}<div class="lr-ov"></div><span class="live-badge"><span class="live-dot"></span>زنده</span></div>
        <div class="lr-body"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username ? "@" + u.username : "گویندهٔ اتاق زنده")} · ${toFaDigits(cnt)} گوینده در اتاقهای زنده</div></div>
      </div>`);
      el.onclick = () => othersProfileScreen(Number(u.user_id));
      row.appendChild(el);
    });
  })();
  /* ویوهای دریافتی واقعی: get_received_waves (پراب زنده 200 {waves:[]}) — بخش فقط وقتی ویو هست رندر میشود */
  (async () => {
    const w = await api("get_received_waves", {}).catch(e => netFail(e, true));
    const waves = (w && w.waves) || [];
    if (!waves.length) return;
    const strip = document.getElementById("waves-strip");
    if (!strip || !strip.isConnected) return;
    strip.innerHTML = `<div class="sec-h"><span>ویوهای دریافتی (${toFaDigits(waves.length)})</span></div>`;
    waves.slice(0, 6).forEach(wv => {
      const u = wv.user_profile || wv.from_user_profile || {};
      const el = $(`<div class="card" style="display:flex;gap:10px;align-items:center">${avatarHtml(u, 40)}<div class="rc-body"><div class="t">${esc(u.name || "")}</div><div class="s">میخواهد با تو حرف بزند</div></div><button class="mini">پذیرفتن</button></div>`);
      el.querySelector("button").onclick = async () => {
        const r = await api("accept_wave", { from_user_profile_id: Number(u.user_id || wv.from_user_profile_id || 0), wave_id: wv.wave_id, source: 19 }).catch(e => netFail(e, true));
        if (r.error_message == null) { toast("ویو پذیرفته شد"); el.remove(); if (!strip.querySelector(".card")) strip.innerHTML = ""; }
        else toast(faSrvErr(r.error_message) || "پذیرفتن ویو انجام نشد");
      };
      strip.appendChild(el);
    });
  })();
  /* ── ویجت اتاقهای زمانبندیشده — پراب زندهٔ ۱۴۰۵/۱۲/۱۸ و ۱۴۰۵/۱۲/۲۸:
   get_events/get_events_for_user/get_all_events/get_upcoming_events روی گِیت 404 دوطرفه‌اند (DEAD).
   تنها endpoint زندهٔ رویداد: get_social_club_events POST {social_club_id} → 200 {success,events:[…]}
   شکل زندهٔ ثبتشده (tests/sched-events-live.json): success + events[]؛ آیتم با
   event_id|event_hashid، name|title، time_start_epoch|time_start و در برخی پاسخها social_club|club آبجکتی.
   یادآوری سروری: rsvp_social_club_event {event_id} — زنده (رویداد نامعتبر → 400 "invalid event id").
   ویجت دقیقاً ۵ اتاق (تا سقف ۵ موجود) با کارت کامل رندر میکند و عدد واقعی را صادقانه نشان میدهد. */
  (async () => {
    const box = document.getElementById("sched-strip");
    if (!box || !box.isConnected) return;
    const H = `<div class="sec-h"><span>اتاقهای زمانبندیشده</span></div>`;
    box.innerHTML = H + `<div class="skel-wrap"><div class="skel-note">بارگذاری رویدادها…</div><div class="card skel"><div class="skel-line w60"></div><div class="skel-line w40"></div></div></div>`;
    const skelCap = setTimeout(() => {
      const sw = box.querySelector(".skel-wrap");
      if (sw) box.innerHTML = H + `<div class="note">رویدادها دیرتر از انتظار بارگذاری میشوند — چند لحظه بعد همین بخش خودش بهروز میشود</div>`;
    }, 9000);
    /* هاوسهای عضو: خودِ سرور (get_user_social_clubs) + هاوسهای سنجاقشده — dedupe با social_club_id */
    const houses = [];
    const seenH = new Set();
    const addHouse = (id, name) => { id = String(id || ""); if (!id || seenH.has(id)) return; seenH.add(id); houses.push({ id, name: (name || "هاوس") }); };
    try {
      const r = await api("get_user_social_clubs", { user_profile_id: S.uid }, { quiet: true });
      (r && r.social_clubs || []).forEach(c => addHouse(c.social_club_id, c.name));
    } catch {}
    (typeof PIN_HOUSES !== "undefined" ? PIN_HOUSES : []).forEach(h => addHouse(h.id, h.name));
    const filterEv = (e) => e && (e.name || e.title) && (e.time_start_epoch || e.time_start);
    const seenE = new Set();
    let evs = [], liveEmpty = true, transientErr = "";
    const results = await Promise.all(houses.slice(0, 8).map(h =>
      api("get_social_club_events", { social_club_id: h.id, page_size: 30 }, { quiet: true }).then(r => ({ h, r })).catch(e => ({ h, e }))
    ));
    results.forEach(({ h, r, e }) => {
      if (e) { transientErr = transientErr || String(e); liveEmpty = false; return; }
      if (!r || r.success === false) { transientErr = transientErr || (r && r.error_message) || ""; liveEmpty = false; return; }
      /* پارسر دو-شکلی: events | items | results — آیتم name|title و time_start_epoch|time_start */
      const arr = r.events || r.items || r.results || [];
      arr.forEach(ev => {
        if (!filterEv(ev)) return;
        const key = String(ev.event_id || ev.event_hashid || (ev.name || ev.title || "") + ev.time_start_epoch);
        if (seenE.has(key)) return;
        seenE.add(key);
        const hObj = ev.social_club && ev.social_club.name ? ev.social_club : (ev.club && ev.club.name ? ev.club : null);
        evs.push(Object.assign({ _house: hObj ? hObj.name : h.name, _house_id: hObj ? (hObj.social_club_id || h.id) : h.id }, ev));
      });
      if (arr.length) liveEmpty = false;
    });
    clearTimeout(skelCap);
    evs.sort((a, b) => Number(a.time_start_epoch || a.time_start || 0) - Number(b.time_start_epoch || b.time_start || 0));
    if (!box.isConnected) return;
    if (!evs.length && transientErr) { box.innerHTML = H + `<div class="note">رویدادها بارگذاری نشد — ${esc(faSrvErr(transientErr) || "چند لحظه بعد دوباره امتحان کن")}</div>`; return; }
    if (!evs.length) {
      const msg = liveEmpty
        ? "سرور فهرست رویدادهای زمانبندیشده را ارائه نمیدهد — بهمحض فعال شدن همینجا نمایش داده میشود"
        : "هنوز رویداد زمانبندیشدهای در هاوسهایت ثبت نشده";
      box.innerHTML = H + `<div class="note">${msg}</div>`;
      return;
    }
    /* یادآوری سروری: rsvp_social_club_event {event_id} — پراب زندهٔ شکل بدنه (400 invalid event id یعنی مسیر زنده است) */
    const rsvpStore = {
      ids: (() => { try { return new Set(JSON.parse(localStorage.getItem("ch_rsvp_ids") || "[]")); } catch { return new Set(); } })(),
      has(id) { return this.ids.has(String(id)); },
      mark(id) { this.ids.add(String(id)); try { localStorage.setItem("ch_rsvp_ids", JSON.stringify([...this.ids])); } catch {} },
    };
    const faCountdown = (sec) => Jalali.until(Date.now() / 1000 + sec);
    const MAX = 5, shown = evs.slice(0, MAX);
    const headCount = evs.length > MAX
      ? `اتاقهای زمانبندیشده — ${toFaDigits(MAX)} از ${toFaDigits(evs.length)}`
      : `اتاقهای زمانبندیشده — ${toFaDigits(evs.length)} اتاق`;
    box.innerHTML = `<div class="sec-h"><span>${headCount}</span><button class="sec-link" id="ln-sched">همه را ببین<span class="set-chev">‹</span></button></div><div class="ev-row"></div>`;
    const lnSched = document.getElementById("ln-sched"); if (lnSched) lnSched.onclick = () => homeSchedAll();
    const list = box.querySelector(".ev-row");
    if (!list) return;
    shown.forEach(e => {
      const ts = Number(e.time_start_epoch || e.time_start || 0);
      const dt = ts ? new Date(ts * 1000) : null;
      const eid = String(e.event_id || e.event_hashid || "");
      const el = $(`<div class="card ev-card">
        <div class="ev-main">
          <div class="ev-title">${esc(e.name || e.title || "رویداد")}</div>
          <div class="ev-sub"><span class="ev-house-dot"></span>${esc(e._house ? "هاوس " + e._house : "")}${ts ? `<span class="ev-date">${Jalali.long(ts)}</span>` : ""}</div>
        </div>
        <div class="ev-side">
          <button class="mini ev-rem" aria-label="یادآوری رویداد">${rsvpStore.has(eid) ? "یادآوری شد" : "یادآوری"}</button>
        </div>
      </div>`);
      const btn = el.querySelector(".ev-rem");
      btn.onclick = async () => {
        btn.disabled = true; btn.textContent = "در حال ثبت…";
        let ok = false, err = "";
        if (eid) {
          try {
            const r = await api("rsvp_social_club_event", { event_id: eid, social_club_id: e._house_id || undefined });
            ok = !r || r.success !== false;
            if (!ok) err = faSrvErr(r && r.error_message) || "";
          } catch (ex) { err = faSrvErr(String(ex)) || ""; }
        }
        if (ok) { rsvpStore.mark(eid); btn.textContent = "یادآوری شد"; toast("یادآوری ثبت شد: " + (e.name || e.title || "")); }
        else { btn.disabled = false; btn.textContent = "یادآوری"; toast(err || "ثبت یادآوری انجام نشد — چند لحظه بعد دوباره امتحان کن"); }
      };
      list.appendChild(el);
    });
    const chips = [...list.querySelectorAll(".cd-chip")];
    const tick = () => {
      let alive = false;
      chips.forEach(c => {
        if (!c || !c.isConnected) return;
        alive = true;
        c.textContent = faCountdown(Number(c.dataset.ts) - Math.floor(Date.now() / 1000));
      });
      if (alive) setTimeout(tick, 15000);
    };
    tick();
  })();
  const PIN_HOUSES = [
    { id: "1802835180627554934", name: "SKEPTIC", members: 96712, photo: "https://d14u0p1qkech25.cloudfront.net/social_club_1802835180627554934_34c95ad8-87a6-4759-b7d2-cb27ea893acf" },
    { id: "1560030224", name: "Jacob Media جیکوب مدیا", members: 6742, photo: "https://d14u0p1qkech25.cloudfront.net/social_club_1560030224_e939d5fc-ffc6-46ed-96b3-4ba521656d4f" },
    { id: "6544646247699490277", name: "Jacob Radio رادیو جیکوب", members: 32614, photo: "https://d14u0p1qkech25.cloudfront.net/social_club_6544646247699490277_fd5082c2-ef14-47d2-8784-728af593edac" }
  ];
  const PIN_CREATORS = [
    { uid: "2054031946", name: "Skeptic Tyson", username: "@clubskeptic", followers: 19789, house: "SKEPTIC", photo: "https://d14u0p1qkech25.cloudfront.net/2054031946_6319e84b-0835-4872-bc1c-1370535797cf" },
    { uid: "563650291", name: "جیکوب المستشار", username: "@jacobred", followers: 4006, house: "Jacob Media", photo: "https://d14u0p1qkech25.cloudfront.net/563650291_adf41201-f76d-4547-8ccd-e30c5d0e0b41" },
    { uid: "42683222", name: "Harry Potter", username: "@harrypotterplus", followers: 11586, house: "Jacob Radio", photo: "https://d14u0p1qkech25.cloudfront.net/42683222_cc859db7-03ec-4fc5-a458-db96e0d08452" }
  ];
  (function drawPinned() {
    /* سه هاوس ثابت: اولِ ردیف «هاوسهای محبوب» — بعد از آن، هاوسهای سرور append میشوند */
    const ph = document.getElementById("disc-houses");
    if (ph && !ph.dataset.pinned) {
      ph.dataset.pinned = "1";
      PIN_HOUSES.slice().reverse().forEach(h => {
        const el = $(`<div class="house" style="cursor:pointer"><div class="sq">${h.photo ? `<img src="${esc(h.photo)}">` : esc(h.name[0])}</div><div class="n">${esc(h.name)}</div><div class="s">${toFaDigits(h.members)} عضو</div></div>`);
        el.onclick = rowNav(() => clubScreen(h.id));
        ph.prepend(el);
      });
    }
    /* سرشناسان: سه سازندهٔ ثابت میمانند (اول)، بعد گسترش واقعی از سرور:
       لیدر/مدیر/بنیانگذار سه هاوس (فلگهای واقعی get_social_club_members) +
       سازندگان «هاوسهای محبوب» فید کشف (فراتر از سه هاوس) + سخنرانان اتاقهای زندهٔ جهانی (سرچ LiveChannel).
       پراب صفحه‌بندی: سرور page/page_size/cursor را در این endpoint نادیده میگیرد و همیشه
       همان اولین صفحهٔ واقعی را میدهد — پس صفحهٔ جعلی ساخته نمیشود و همین صفحهٔ واقعی مبناست.
       dedupe با user_id؛ رتبه با follower_count واقعی از get_profile (کش ۹۰s، single-flight). */
    const pc = document.getElementById("pinned-creators"); if (!pc) return;
    const wire = (u, role, followers) => {
      const fline = (followers != null ? " · " + toFaDigits(followers) + " دنبالکننده" : "");
      const el = $(`<div class="card creator-card dyn" data-uid="${esc(String(u.user_id || u.uid || ""))}" style="cursor:pointer"><div class="cav">${u.photo_url ? `<img src="${esc(u.photo_url)}">` : esc((u.name || "?")[0])}</div><div class="cbody"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username ? "@" + u.username : "")} · ${esc(role)}${fline}</div></div><span class="mini">مشاهده</span></div>`);
      el.onclick = rowNav(() => profileScreen(Number(u.user_id || u.uid)));
      pc.appendChild(el);
    };
    PIN_CREATORS.forEach(u => wire({ user_id: u.uid, name: u.name, username: (u.username || "").replace("@", ""), photo_url: u.photo }, "سازندهٔ " + u.house, u.followers));
    window._homeRefreshNotables = async () => {
      try {
        /* کارتهای پویای قبلی حذف — سه سازندهٔ ثابت میمانند */
        Array.from(pc.querySelectorAll(".creator-card.dyn")).forEach(e => e.remove());
        Array.from(pc.querySelectorAll(".tc-allbtn")).forEach(e => e.remove());
        /* سه سازندهٔ ثابت همیشه میمانند — بازچینش اگر حذف شدهاند (کلاس dyn دارند و در پاکسازی قبلی رفته بودند) */
        if (!pc.querySelector(`.creator-card[data-uid="${PIN_CREATORS[0].uid}"]`))
          PIN_CREATORS.forEach(u => wire({ user_id: u.uid, name: u.name, username: (u.username || "").replace("@", ""), photo_url: u.photo }, "سازندهٔ " + u.house, u.followers));
        /* دکمهٔ «همه را ببین» — صفحهٔ مخصوص سرشناسان و پیشنهاد فالو (topCreatorsAll)؛ بلافاصله بعد از کارتهای ثابت میآید تا با کندی سرور هم دیده شود */
        const tcaBtn = document.createElement("button");
        tcaBtn.className = "btn gray tc-allbtn"; tcaBtn.style.cssText = "width:100%;margin:10px 0 4px";
        tcaBtn.textContent = "همه را ببین";
        tcaBtn.onclick = () => topCreatorsAll();
        pc.appendChild(tcaBtn);
        /* سقف اسکلتون: اگر ۲۰ ثانیه بعد هنوز اسکلتون است و کارتی نیامده، یادداشت صادقانه + تلاش دوباره */
        setTimeout(() => {
          const pcx = document.getElementById("pinned-creators");
          if (!pcx || !pcx.isConnected) return;
          if (pcx.querySelector(".card.skel") && !pcx.querySelector(".creator-card")) {
            pcx.innerHTML = `<div class="note">بارگذاری سرشناسان از سرور طول کشید</div>`;
            const rb = document.createElement("button"); rb.className = "btn gray"; rb.style.cssText = "width:100%;margin:8px 0"; rb.textContent = "تلاش دوباره"; rb.onclick = () => window._homeRefreshNotables && window._homeRefreshNotables(); pcx.appendChild(rb);
          }
        }, 20000);
        /* اسکلتون برای بخش پویا (بعد از سه سازندهٔ ثابت) */
        Array.from(pc.querySelectorAll(".card.skel")).forEach(e => e.remove());
        for (let i = 0; i < 3; i++) pc.insertAdjacentHTML("beforeend", `<div class="card skel"><div class="skel-line w40"></div><div class="skel-line w80"></div><div class="skel-line w60"></div></div>`);
        const seen = new Set(PIN_CREATORS.map(u => String(u.uid)));
        const cands = [];  /* {u, role} — رتبهبندی بعداً با follower_count واقعی */
        const add = (u, role) => {
          const uid2 = String(u.user_id || "");
          if (!uid2 || seen.has(uid2) || Number(uid2) === Number(S.uid)) return;
          seen.add(uid2); cands.push({ u, role });
        };
        /* ۱+۲ موازی: لیست عضویت، اعضای هاوسها، فید کشف — همه همزمان شلیک میشوند */
        window._scmDenied = window._scmDenied || new Set();
        const withT = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r({ success: false, _timeout: true }), ms))]);
        const [df, membersByHouse] = await Promise.all([
          withT(api("get_discovery_feed", {}, { quiet: true }).catch(e => netFail(e, true)), 12000),
          (async () => {
            let houses = [];
            try {
              const mc = await withT(api("get_user_social_clubs", { user_profile_id: S.uid }, { quiet: true }), 10000);
              houses = ((mc && mc.social_clubs) || []).map(c => String(c.social_club_id));
            } catch {}
            return Promise.all(PIN_HOUSES.filter(h => houses.includes(String(h.id)) && !window._scmDenied.has(String(h.id))).map(h =>
              withT(api("get_social_club_members", { social_club_id: h.id, admins_only: false, page_size: 100 }, { quiet: true }).catch(e => netFail(e, true)), 12000)
                .then(m => ({ h, m }))
            ));
          })()
        ]);
        for (const { h, m } of membersByHouse) {
          if (m && m.success === false) { window._scmDenied.add(String(h.id)); continue; }
          ((m && m.users) || []).forEach(u => {
            const role = u.is_founder ? "بنیانگذار " + h.name : (u.is_leader ? "لیدر " + h.name : (u.is_admin ? "مدیر " + h.name : ""));
            if (role) add(u, role);
          });
        }
        /* ۲) سازندگان هاوسهای محبوب فید کشف — فراتر از سه هاوس */
        ((df && df.items) || []).forEach(it => {
          const col = it.social_club_collection || {};
          (col.items || []).forEach(c => {
            if (c.creator_profile_id && String(c.social_club_id || "") !== String(c.creator_profile_id)) {
              add({ user_id: String(c.creator_profile_id), name: "", photo_url: c.photo_url }, "سازندهٔ " + (c.name || "هاوس محبوب"));
            }
          });
        });
        /* ۳) سخنرانان اتاقهای زندهٔ جهانی (سرچ LiveChannel) */
        for (const q of ["زنده", "talk"]) {
          const r = await searchBg({ query: q, limit_to_object_types: ["LiveChannel"], page_size: 50 }).catch(e => netFail(e, true));
          (r.items || []).forEach(it => {
            const ch = it.channel || {};
            (ch.users || []).forEach(sp => add(sp, "سخنران اتاق زنده"));
          });
        }
        /* رتبه با follower_count واقعی — سقف پروفایلlookup برای جلوگیری از بمباران
           بهبود لود: کارتها فوراً با نام/نقش رندر میشوند؛ فالوورها بهمرور درجا پر میشوند — اسکلتون معطل نمیماند */
        const TOP = 7 - PIN_CREATORS.length; /* درخواست کارفرما: جمع بخش اصلی حداکثر ۷ کارت — بقیه در صفحهٔ مخصوص topCreatorsAll */
        const ranked = cands.slice(0, TOP).map(c => ({ ...c, followers: null }));
        const rankedOk = ranked.filter(c => c.u.name || c.u.photo_url);
        Array.from(pc.querySelectorAll(".card.skel")).forEach(e => e.remove());
        rankedOk.forEach(c => wire(c.u, c.role, null));
        if (!rankedOk.length && !pc.querySelector(".creator-card")) pc.innerHTML = `<div class="note">فعلا سرشناس تازهای در دسترس نیست</div>`;
        if (pc.scrollLeft !== undefined) pc.scrollLeft = 0;
        /* پرکردن فالوور در پسزمینه + جایگذاری نام/عکس واقعی پروفایل — بدون رندر مجدد */
        (async () => {
          await Promise.all(ranked.map(async c => {
            try { const p = await getProfileCached(c.u.user_id); const up = p.user_profile || {};
              if (up.name && !c.u.name) c.u.name = up.name;
              if (up.username && !c.u.username) c.u.username = up.username;
              if (up.photo_url && !c.u.photo_url) c.u.photo_url = up.photo_url;
              c.followers = (typeof up.num_followers === "number") ? up.num_followers : null;
              const card = Array.from(pc.querySelectorAll(".creator-card.dyn")).find(el => el.dataset.uid === String(c.u.user_id));
              if (card) {
                const img = card.querySelector(".cav img"); const cav = card.querySelector(".cav");
                if (c.u.photo_url && img) { if (img.src !== c.u.photo_url) img.src = c.u.photo_url; }
                else if (c.u.photo_url && cav && !cav.querySelector("img")) cav.innerHTML = `<img src="${esc(c.u.photo_url)}">`;
                const sEl = card.querySelector(".cbody .s");
                if (sEl) sEl.textContent = `${c.u.username ? "@" + c.u.username : ""} · ${c.role}${c.followers != null ? " · " + toFaDigits(c.followers) + " دنبالکننده" : ""}`;
                const tEl = card.querySelector(".cbody .t"); if (tEl && c.u.name) tEl.textContent = c.u.name;
              }
            } catch (e) { /* پروفایل نیامد: بدون فالوور نمایش داده میشود — عدد جعلی ساخته نمیشود */ }
          }));
        })();
      } catch (e) { Array.from(pc.querySelectorAll(".card.skel")).forEach(el => el.remove()); }
    };
    window._homeRefreshNotables();
  })();
  /* اتاقهای زندهٔ سه هاوس ثابت — در بالای فید (بدون بخش جدا) */
  (async () => {
    try {
      const seen = new Set(); const rooms = [];
      if (window._pinnedRoomsCache && Date.now() - window._pinnedRoomsCache.t < 180000) {
        rooms.push(...window._pinnedRoomsCache.rooms);
      } else {
        for (const q of ["skeptic", "jacob radio", "jacob media"]) {
          const r = await searchBg({ query: q, limit_to_object_types: ["LiveChannel"], page_size: 50 }).catch(e => netFail(e, true));
          (r.items || []).forEach(it => {
            const ch = it.channel || {};
            const cl = ch.club || {};
            const cn = cl.name || "";
            if (!cn || !/skeptic|jacob/i.test(cn)) return;
            if (seen.has(ch.channel)) return;
            seen.add(ch.channel);
            rooms.push(ch);
          });
        }
        /* فالبک عمومی: اتاقهای زندهٔ واقعی سرچ LiveChannel فراتر از سه هاوس پینشده —
           خانه نباید «۰ اتاق» بگوید وقتی اتاقهای زندهٔ جهانی وجود دارد؛ dedupe با کد کانال */
        for (const q of ["talk", "زنده", "club", "music", "news"]) {
          if (rooms.length >= 14) break;
          const r = await searchBg({ query: q, limit_to_object_types: ["LiveChannel"], page_size: 50 }).catch(e => netFail(e, true));
          (r.items || []).forEach(it => {
            const ch = (it && (it.channel || it.live_channel)) || {};
            const k = String(ch.channel || ch.channel_id || "");
            if (!k || seen.has(k) || !/^[A-Za-z0-9]{5,32}$/.test(k)) return;
            seen.add(k);
            rooms.push(ch);
          });
        }
      }
      window._pinnedRoomsCache = { t: Date.now(), rooms };
      if (rooms.length) {
        const reg = window._liveRoomRegistry || new Map();
        rooms.forEach(ch => reg.set(ch.channel, ch));
        if (window._updateLiveCount) window._updateLiveCount();
        const car = document.getElementById("live-carousel");
        if (car && car.isConnected) {
/* قانون ۷تایی بخش خانه: فقط ۷ کارت در بخش اصلی؛ همهٔ اتاقها به صفحهٔ مخصوص liveRoomsAll میروند */
          rooms.slice(0, 7).reverse().forEach(ch => {
            const photo = (ch.club || {}).photo_url || "";
            const sp = (ch.users || [])[0] || {};
            const el = $(`<div class="card snap-card live-card" style="cursor:pointer"><div class="lc-img">${photo ? `<img src="${esc(photo)}">` : ""}<div class="lc-ov"></div><span class="live-badge"><span class="live-dot"></span>زنده</span></div><div class="lc-body"><div class="t lc-topic">${esc(ch.topic || "بدون تاپیک")}</div><div class="s">${esc((ch.club || {}).name || "")}${sp.name ? " · " + esc(sp.name) : ""} · ${toFaDigits(ch.num_all ?? 0)} شنونده</div><button class="join-btn">ورود<span class="arr">←</span></button></div></div>`);
            el.onclick = rowNav(() => roomScreen(ch.channel, ch.topic || ""));
            const jb = el.querySelector(".join-btn"); if (jb) jb.onclick = (ev) => { ev.stopPropagation(); roomScreen(ch.channel, ch.topic || ""); };
            car.appendChild(el);
          });
          const hd = document.getElementById("live-car-h");
          if (hd) { hd.style.display = ""; const c = document.getElementById("live-car-cnt"); if (c) c.textContent = toFaDigits(rooms.length) + " اتاق"; }
        }
      } /* اتاقی نبود: فید عادی میماند — چیزی نمایش داده نمیشود */
    } catch (e) {}
  })();
  /* ── ویجت «مخصوص تو»: فقط فالوها و عضویتهای واقعی — خالی = کلاً مخفی (قانون ۱۱) ── */
  (async () => {
    let box = document.getElementById("foryou-widget");
    try {
      if (!box || !box.isConnected) return;
      box.innerHTML = `<div class="sec-h"><span>مخصوص تو</span></div><div class="snap-row snap-sm"><div class="card skel snap-card" style="height:96px"></div><div class="card skel snap-card" style="height:96px"></div></div>`;
      const rooms = []; const seen = new Set();
      const pushRoom = (ch, why) => {
        if (!ch || !ch.channel || seen.has(ch.channel)) return;
        seen.add(ch.channel); rooms.push({ ch, why });
      };
      /* اتاقهای زندهٔ گراف فالو — همان فید شخصیسازیشدهٔ get_feed_v3 */
      const f = await api("get_feed_v3", { next_cursor: "", insert_fresh_content: true, topic_key: S.feedTopic || "for_you" }, { quiet: true }).catch(e => netFail(e, true));
      ((f && f.items) || []).forEach(it => {
        const ch = it.channel || {};
        if (it.replay || ch.is_replay || (ch.channel && !ch.users && ch.duration_ms)) return;
        pushRoom(ch, "از فالوها");
      });
      /* هاوسهای عضو واقعی + سرچ زندهٔ هر هاوس — موازی: فید اول فوراً رندر میشود، سرچها در پسزمینه اضافه میکنند */
      const clubs = await api("get_user_social_clubs", { user_id: Number(S.uid) }, { quiet: true }).catch(e => netFail(e, true));
      const myClubs = ((clubs.clubs || clubs.social_clubs || [])).filter(c => c && c.name).slice(0, 5);
      /* رندر تدریجی: اتاقهای فید همان لحظه نمایش — منتظر سرچها نمیماند */
      box = document.getElementById("foryou-widget");
      const renderRooms = () => {
        const bx = document.getElementById("foryou-widget");
        if (!bx || !bx.isConnected) return;
        if (!rooms.length) { return; }
        const reg = window._liveRoomRegistry || new Map();
        rooms.forEach(({ ch }) => reg.set(ch.channel, ch));
        if (window._updateLiveCount) window._updateLiveCount();
        bx.innerHTML = `<div class="sec-h"><span>مخصوص تو</span></div>`;
        const row = document.createElement("div"); row.className = "snap-row snap-sm"; bx.appendChild(row);
        rooms.slice(0, 12).forEach(({ ch, why }) => {
          const sp = (ch.users || [])[0] || {};
          const el = $(`<div class="card card-room snap-card" style="cursor:pointer"><span class="why-pill">${esc(why)}</span><div class="t">${esc(ch.topic || "بدون تاپیک")}</div><div class="s">${esc(sp.name || "")} · ${toFaDigits(ch.num_all ?? 0)} شنونده</div><button class="join-btn">ورود<span class="arr">←</span></button></div>`);
          el.onclick = rowNav(() => roomScreen(ch.channel, ch.topic || ""));
          const jb = el.querySelector(".join-btn"); if (jb) jb.onclick = (ev) => { ev.stopPropagation(); roomScreen(ch.channel, ch.topic || ""); };
          row.appendChild(el);
        });
      };
      renderRooms(); /* فید فوراً رندر — هدفت همین بود */
      await Promise.all(myClubs.map(async cl => {
        const r = await searchBg({ query: cl.name, limit_to_object_types: ["LiveChannel"], page_size: 30 }).catch(e => netFail(e, true));
        (r.items || []).forEach(it => {
          const ch = it.channel || {};
          if (((ch.club || {}).name || "") === cl.name) pushRoom(ch, "عضو " + cl.name);
        });
      }));
      box = document.getElementById("foryou-widget");
      if (!box || !box.isConnected) return;
      if (!rooms.length) { box.innerHTML = ""; return; }
      renderRooms();
    } catch (e) { box = document.getElementById("foryou-widget"); if (box) box.innerHTML = ""; }
  })();
  const tbInv = document.getElementById("tb-inv");
  if (tbInv) tbInv.onclick = () => {
    navigator.clipboard && navigator.clipboard.writeText(userLink(S.uid));
    toast("لینک پروفایلت کپی شد — برای دعوت دوستان بفرست");
  };
  const tbBell = document.getElementById("tb-bell");
  if (tbBell) tbBell.onclick = () => notifModal();
  notifRefreshBadge();
  if (!S._ntBadgeTimer) S._ntBadgeTimer = setInterval(() => {
    if (document.querySelector(".nt-modal")) return;
    if (window.Realtime && Realtime.isLive()) return; /* بج لحظهای از کانال user.{uid} میآید */
    if (!pollDue("ntb", 60000)) return; /* هوشمند: توقف در تب پسزمینه، ۶۰s وقتی idle */
    notifRefreshBadge();
  }, 60000);
  const tbGear = document.getElementById("tb-gear");
  if (tbGear) tbGear.onclick = () => settingsScreen();
  const roomCard = (ch, host, sps) => {
    const club = ch.club || ch.social_club || (ch.club_user_ids ? null : null);
    const clubName = club && club.name;
    const clubAv = club && (club.photo_url || club.avatar_url);
    const n = sps || [];
    const extra = (ch.num_all ?? n.length) - n.length;
    const el = $(`<div class="card card-room">
      <div class="room-head">
        ${clubName ? `<span class="club-line">${clubAv ? `<img src="${esc(clubAv)}">` : ""}${esc(clubName)}</span>` : ""}
        <button class="join-btn">ورود<span class="arr">←</span></button>
      </div>
      <div class="topic">${esc(ch.topic || "اتاق بدون تیتر")}</div>
      <div class="sub">${esc(host.name || "")} · ${toFaDigits(ch.num_all ?? "?")} نفر</div>
      <div class="avs cluster">${n.slice(0, 6).map(u => avatarHtml(u, 44)).join("")}${extra > 0 ? `<div class="more">+${toFaDigits(extra)}</div>` : ""}</div>
    </div>`);
    el.querySelector(".join-btn").onclick = () => roomScreen(ch.channel);
    el.querySelector(".topic").onclick = () => roomScreen(ch.channel);
    return el;
  };
  const drawFeed = (f, append) => {
    const box = document.getElementById("feed");
    if (!append) box.innerHTML = "";
    const items = f.items || [];
    if (!items.length && !S.feedCursor)
      box.insertAdjacentHTML("beforeend", `<div class="card"><div class="t">سالن خالی است</div><div class="s">اتاقهای کسانی که دنبال میکنی اینجا میآید — در جستجو چند نفر را دنبال کن</div></div>`);
    items.forEach(it => {
      /* ریپلی در فید (وقتی سرور اتاق تمامشده را با is_replay/duration_ms بفرستد) — کارت ریپلی با نشان مدت */
      if (it.replay || (it.channel && (it.channel.is_replay || (!it.channel.users && it.channel.duration_ms)))) {
        const rc = replayCard(it.replay || it);
        if (rc && typeof rc.appendChild === "function") box.appendChild(rc);
        return;
      }
      const ch = it.channel || {};
      if (!ch.channel) return;
      const host = ch.host_user_profile || it.creator_user_profile || {};
      const sps = (ch.users || []).slice(0, 5);
      const reg = window._liveRoomRegistry; if (reg) reg.set(ch.channel, ch);
      box.appendChild(roomCard(ch, host, sps));
      if (window._updateLiveCount) window._updateLiveCount();
    });
    if (f.available_topics) S._topics = f.available_topics;
    S.feedCursor = f.next_cursor || null;
    const sen = document.getElementById("sentinel");
    sen.innerHTML = f.next_cursor ? "در حال بارگذاری…" : (items.length ? "پایان فید" : "");
    if (f.next_cursor) armInfinite();
  };
  const armInfinite = () => {
    const sen = document.getElementById("sentinel");
    S._io = S._io || new IntersectionObserver((es) => {
      es.forEach(e => { if (e.isIntersecting && S.feedCursor && !S._loading) { S._loading = true; loadMore(); } });
    });
    S._io.observe(sen);
  };
  const loadMore = async () => {
    if (!S.feedCursor || S._loading) return;
    S._loading = true;
    const f = await api("get_feed_v3", { next_cursor: S.feedCursor, insert_fresh_content: false, topic_key: S.feedTopic || "" });
    drawFeed(f, true);
    S._loading = false;
  };
  const f = await loadGuard(document.getElementById("feed"), () => api("get_feed_v3", { next_cursor: "", insert_fresh_content: true, topic_key: S.feedTopic || "for_you" }), () => homeScreen()).catch(e => netFail(e, true));
  drawFeed(f, false);
  /* رفرش بخشی: فقط فید با اسکلت — کل صفحه هرگز دوباره رندر نمیشود */
  window._homeRefreshFeed = async () => {
    try {
      const box = document.getElementById("feed"); if (!box) return;
      box.innerHTML = skeletonCards(4);
      S.feedCursor = null; S._loading = false;
      const nf = await loadGuard(box, () => api("get_feed_v3", { next_cursor: "", insert_fresh_content: true, topic_key: S.feedTopic || "for_you" }), () => window._homeRefreshFeed()).catch(e => netFail(e, true));
      drawFeed(nf, false);
    } catch (e) {}
  };
  S._topics = f.available_topics || [];
  const pillsBox = document.getElementById("pills");
  /* نگاشت فارسی معنایی تاپیکهای فید — ۲۰+ تاپیک رایج سرور (حروف اولیه کوچک/بزرگ با lowercase خنثی میشود) */
  const fa = { "": "برای تو", "for_you": "برای تو", "entertainment": "سرگرمی", "politics": "سیاست", "faith": "ایمان",
    "art": "هنر", "arts": "هنر", "books": "کتاب", "business": "کسبوکار", "comedy": "کمدی", "crypto": "رمزارز",
    "culture": "فرهنگ", "design": "طراحی", "education": "آموزش", "family": "خانواده", "fashion": "مد و استایل",
    "food": "غذا", "gaming": "بازی", "health": "سلامت", "history": "تاریخ", "languages": "زبانها", "life": "سبک زندگی",
    "lifestyle": "سبک زندگی", "marketing": "بازاریابی", "movies": "سینما", "music": "موسیقی", "news": "اخبار",
    "photography": "عکاسی", "podcasts": "پادکست", "science": "دانش", "sports": "ورزش", "startups": "استارتاپ",
    "tech": "فناوری", "technology": "فناوری", "travel": "سفر", "wellness": "تندرستی", "writing": "نویسندگی",
    "dating": "دوستی", "motivation": "انگیزه", "sports_talk": "گفتوگوی ورزشی", "world_news": "اخبار جهانی" };
  const seenTopicLbl = new Set();
  ["", "entertainment", "politics", "faith", ...(S._topics || [])].forEach(k => {
    /* گارد PAGEERROR «k.replace is not a function»: تاپیکهای سرور همیشه رشته نیستند */
    const kk = typeof k === "string" ? k : "";
    const key = kk.toLowerCase();
    /* تاپیک ناشناختهٔ انگلیسی خام نشان داده نمیشود؛ برچسب فارسیِ عمومی و بدون تکرار */
    const label = kk === "" ? "برای تو" : (fa[kk] || fa[key] || (/^[A-Za-z0-9_ -]+$/.test(kk) ? "موضوعات دیگر" : esc(kk)));
    if (kk !== "" && seenTopicLbl.has(label)) return;
    seenTopicLbl.add(label);
    const b = $(`<button class="pill-t ${kk === (S.feedTopic || "") ? "on" : ""}">${kk === "" ? "برای تو" : label}</button>`);
    b.onclick = () => { S.feedTopic = kk; homeScreen(); };
    pillsBox.appendChild(b);
  });
  // هاوسهای محبوب
  const drawHouse = (c) => {
    const hBox = document.getElementById("disc-houses"); if (!hBox || !c) return;
    const el = $(`<div class="house" style="cursor:pointer"><div class="sq">${c.photo_url ? `<img src="${esc(c.photo_url)}">` : esc((c.name || "?")[0])}</div><div class="n">${esc(c.name || "")}</div></div>`);
    el.onclick = rowNav(() => clubScreen(String(c.social_club_id || c.club_id || c.slug || c.name)));
    hBox.appendChild(el);
  };
  const collectHouses = (r) => {
    (r.items || []).forEach(it => {
      ((it.social_club_collection || {}).items || []).forEach(drawHouse);
      if (it.club && it.club.name) drawHouse(it.club);
      if (it.social_club && it.social_club.name) drawHouse(it.social_club);
    });
  };
  api("get_discovery_feed", {}).then(async r => {
    collectHouses(r);
    const hBox = document.getElementById("disc-houses");
    if (hBox && !hBox.children.length) {
      const r2 = await api("get_discovery_feed", { page_size: 20, page: 2 });
      collectHouses(r2);
    }
    const sec = hBox && hBox.closest ? hBox.previousElementSibling : null;
    if (hBox && !hBox.children.length && sec && sec.className === "sec-h") sec.style.display = "none";
  });
  /* ── جستجوی اتاقهای زنده و کاربر (بدون نیاز به فالو) ── */
  const roomQOut = document.getElementById("room-q-out");
  const roomCardMini = (ch) => {
    const el = $(`<div class="card" style="cursor:pointer"><div class="t">${esc(ch.topic || "اتاق بدون تیتر")}</div><div class="s">${esc((ch.host_user_profile || {}).name || "")} · ${toFaDigits(ch.num_all ?? (ch.users || []).length)} نفر</div><button class="mini">ورود</button></div>`);
    el.querySelector(".mini").onclick = () => roomScreen(ch.channel);
    el.onclick = rowNav(() => roomScreen(ch.channel));
    return el;
  };
  const rcsCache = api("get_recent_channels_speakers?page_size=30", null).catch(e => netFail(e, true));
  const runRoomSearch = async () => {
    const q = toEnDigits(document.getElementById("room-q").value.trim());
    if (!q) return toast("چیزی برای جستجو بنویس");
    /* لینک دعوت کلابهاوس چسبانده شده؟ مستقیم همان اتاق باز شود (مأموریت کارفرما) */
    if (parseChLink(q)) return resolveChLink(q);
    roomQOut.innerHTML = `<div class="note">در حال جستجوی اتاق…</div>`;
    const j = await rcsCache;
    let chs = (j.channels || j.recent_channels || []).filter(c => c && c.channel && ((c.topic || "") + " " + ((c.host_user_profile || {}).name || "")).toLowerCase().includes(q.toLowerCase()));
    if (!chs.length) {
      const r = await searchBg({ query: q, limit_to_object_types: ["LiveChannel"] }, { quiet: false }).catch(e => netFail(e, true));
      chs = r.channels || r.live_channels || [];
    }
    roomQOut.innerHTML = "";
    if (chs.length) chs.slice(0, 10).forEach(ch => roomQOut.appendChild(roomCardMini(ch)));
    else roomQOut.innerHTML = `<div class="note">اتاق زندهای با این نام پیدا نشد — عبارت دیگری را امتحان کن</div>`;
  };
  document.getElementById("room-q-go").onclick = runRoomSearch;
  document.getElementById("room-q").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); runRoomSearch(); } });
  const userQOut = document.getElementById("user-q-out");
  const runUserSearch = async () => {
    let q = document.getElementById("user-q").value.trim();
    if (!q) return toast("نام یا یوزرنیم را بنویس");
    /* لینک اتاق کلابهاوس اینجا هم پذیرفته میشود */
    if (parseChLink(q)) return resolveChLink(q);
    if (q.startsWith("@")) q = q.slice(1).trim();
    userQOut.innerHTML = skeletonCards(3);
    const HIGH_USAGE = "سرور کلابهاوس این ویژگی را موقتاً محدود کرده (مصرف بالای این اکانت) — چند دقیقه دیگر دوباره";
    const searchOnce = () => searchBg({ query: q, limit_to_object_types: ["UserProfile"] }, { quiet: false }).catch(e => netFail(e, true));
    let r = await searchOnce();
    if ((r.error_message || "").includes("high usage")) {
      for (let i = 20; i >= 5; i -= 5) {
        userQOut.innerHTML = `<div class="note">${HIGH_USAGE} — تلاش دوباره تا ${toFaDigits(i)} ثانیه…</div>`;
        await new Promise(z => setTimeout(z, 5000));
        r = await searchOnce();
        if (!(r.error_message || "").includes("high usage")) break;
      }
      if ((r.error_message || "").includes("high usage")) { userQOut.innerHTML = `<div class="note">${HIGH_USAGE}</div>`; return; }
    }
    if (r.success === false && r.error_message) toast("خطای جستجو: " + r.error_message);
    const users = r.users || [];
    userQOut.innerHTML = "";
    if (!users.length) { userQOut.innerHTML = `<div class="note">کاربری با این اسم پیدا نشد</div>`; return; }
    users.slice(0, 10).forEach(u => {
      const el = $(`<div class="row-cell clickable">${avatarHtml(u, 40)}<div class="rc-body"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username || "")} · ${toFaDigits(u.num_followers ?? u.follower_count ?? 0)} دنبالکننده</div></div>${followBtnHtml(u)}</div>`);
      el.onclick = () => othersProfileScreen(Number(u.user_id));
      userQOut.appendChild(el);
    });
  };
  document.getElementById("user-q-go").onclick = runUserSearch;
  document.getElementById("user-q").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); runUserSearch(); } });
  const clubQOut = document.getElementById("club-q-out");
  const runClubSearch = async () => {
    const q = document.getElementById("club-q").value.trim();
    if (!q) return toast("نام هاوس را بنویس");
    clubQOut.innerHTML = `<div class="note">در حال جستجوی هاوس…</div>`;
    const r = await api("search", { query: q, limit_to_object_types: ["SocialClub"] }).catch(e => netFail(e, true));
    /* پاسخ search کلید items[] با entity خود آیتم دارد — social_club فقط از همینجا میآید؛ اشکال قدیمی r.social_clubs هم پذیرفته میشود */
    let clubs = ((r && r.items) || []).map(it => (it && (it.social_club || it.club)) || {}).filter(c => c && (c.name || c.social_club_id || c.club_id));
    if (!clubs.length) clubs = r.social_clubs || r.clubs || [];
    if (!clubs.length) {
      const r2 = await api("search_clubs", { query: q, page_size: 25 }).catch(e => netFail(e, true));
      clubs = r2.clubs || r2.social_clubs || [];
    }
    clubQOut.innerHTML = "";
    if (!clubs.length) { clubQOut.innerHTML = `<div class="note">هاوسی با این نام پیدا نشد</div>`; return; }
    clubs.slice(0, 10).forEach(c => {
      const cid = c.club_id || c.social_club_id;
      const el = $(`<div class="row-cell clickable">${c.photo_url ? `<img class="rc-av" src="${esc(c.photo_url)}">` : `<div class="rc-av-fbk">${esc((c.name || "?")[0])}</div>`}<div class="rc-body"><div class="t">${esc(c.name || "")}</div><div class="s">${toFaDigits(c.num_members ?? c.num_followers ?? 0)} عضو</div></div><button class="mini" data-f>عضویت</button></div>`);
      el.onclick = rowNav(() => clubScreen(String(c.social_club_id || c.club_id || c.slug || c.name)));
      el.querySelector("[data-f]").onclick = (e) => { e.stopPropagation(); joinHouseConfirm(cid, c.name, e.target); };
      clubQOut.appendChild(el);
    });
  };
  document.getElementById("club-q-go").onclick = runClubSearch;
  document.getElementById("club-q").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); runClubSearch(); } });
  document.getElementById("host-btn").onclick = createRoomSheet;
  /* ── پیشنهاد گراف: ۱۰ کاربر مرتبط + ۷ هاوسِ فالوورها + جهانی اگر خالی ── */
  const followBtnRow = (u) => { const s = document.createElement("span"); appendFollowBtn(s, u); return s; };
  (async () => {
    try {
      userQOut.innerHTML = skeletonCards(4);
      const fol = { following: [] }; /* get_following روی سرور ۴۰۴ است */
      const mine = fol.following || fol.users || [];
      const mineSet = new Set(mine.map(u => String(u.user_id)));
      if (mine.length) {
        /* گراف: فالوورهای افرادی که من دنبال کردم — نزدیکترین حلقه */
        const seen = new Set(mineSet); const picks = [];
        for (const f of mine.slice(0, 6)) {
          if (picks.length >= 10) break;
          const fr = await api("get_followers", { user_id: Number(f.user_id), page_size: 20, page: 1 }).catch(e => netFail(e, true));
          (fr.followers || fr.users || []).forEach(u => {
            const k = String(u.user_id);
            if (k && k !== String(S.uid) && !seen.has(k) && picks.length < 10) { seen.add(k); picks.push({ ...u, _via: f.name }); }
          });
        }
        if (picks.length) {
          userQOut.innerHTML = `<div class="note">نزدیکترین کاربران به شبکهٔ تو — از فالوورهای افرادی که دنبال میکنی</div>`;
          picks.forEach(u => {
            const el = $(`<div class="card" style="display:flex;gap:10px;align-items:center">${avatarHtml(u, 40)}<div style="flex:1;cursor:pointer"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username || "")} · از طریق ${esc(u._via || "")}</div></div></div>`);
            el.onclick = rowNav(() => profileScreen(u.user_id));
            el.appendChild(followBtnRow(u));
            userQOut.appendChild(el);
          });
        } else userQOut.innerHTML = `<div class="note">حلقهٔ گراف فعلا نتیجه نداشت — با جستجو شروع کن</div>`;
      } else {
        /* جهانی: افراد شاخص زنده — دو منبع واقعی: get_recent_channels_speakers + گویندههای
           اتاقهای زندهٔ سرچ LiveChannel (بخش خانه نباید خالی بماند وقتی دهها گویندهٔ زنده هست) */
        const jr = await api("get_recent_channels_speakers?page_size=30", null).catch(e => netFail(e, true));
        let sugg = ((jr && jr.users) || []).slice();
        try {
          await _lsaLiveSet();
          const lu = (window._lsaLive && window._lsaLive.users) || new Map();
          const have = new Set(sugg.map(u => String(u.user_id)));
          lu.forEach((u, k) => { if (!have.has(k)) { have.add(k); sugg.push(u); } });
        } catch (e) {}
        /* اگر خالی آمد یکبار با bypass کش دوباره بخوان (کش خالی لحظهای upstream نباید بماند) */
        if (!sugg.length) {
          await new Promise(res => setTimeout(res, 1200));
          const jr2 = await api("get_recent_channels_speakers?page_size=30&_nc=" + Date.now(), null).catch(() => null);
          sugg = ((jr2 && jr2.users) || []).slice();
          try {
            const lu2 = (window._lsaLive && window._lsaLive.users) || new Map();
            const have2 = new Set(sugg.map(u => String(u.user_id)));
            lu2.forEach((u, k) => { if (!have2.has(k)) { have2.add(k); sugg.push(u); } });
          } catch (e) {}
        }
        /* ۷ گویندهٔ زندهٔ جهانی + دکمهٔ «همه را ببین» → صفحهٔ اختصاصی liveSpeakersAll */
        userQOut.innerHTML = `<div class="note">این افراد جهانی الان زندهاند — از همینجا شروع کن:</div>`;
        if (sugg.length) {
          sugg.slice(0, 7).forEach(u => { const el = $(`<div class="card" style="display:flex;gap:10px;align-items:center">${avatarHtml(u, 40)}<div style="flex:1;cursor:pointer"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username || "")}</div></div></div>`); el.onclick = () => profileScreen(u.user_id); el.appendChild(followBtnRow(u)); userQOut.appendChild(el); });
          const allBtn = $(`<button class="btn gray" style="width:100%;margin-top:8px">همه را ببین</button>`);
          allBtn.onclick = () => liveSpeakersAll();
          userQOut.appendChild(allBtn);
        } else userQOut.innerHTML += `<div class="note">فعلا گویندهای آنلاین نبود — با جستجوی بالا شروع کن</div>`;
        /* اتاقهای جهانی زنده */
        const jchs = (jr.channels || jr.recent_channels || []).filter(c => c && (c.channel || c.topic));
        if (jchs.length) {
          clubQOut.innerHTML = `<div class="note">اتاقهای جهانی زندهٔ همین حالا:</div>`;
          jchs.slice(0, 7).forEach(ch => {
            const el = $(`<div class="card" style="cursor:pointer"><div class="t">${esc(ch.topic || "اتاق")}</div><div class="s">${toFaDigits(ch.num_all ?? 0)} نفر · ${esc((ch.host_user_profile || {}).name || "")}</div></div>`);
            el.onclick = rowNav(() => roomScreen(ch.channel));
            clubQOut.appendChild(el);
          });
        }
      }
    } catch (e) { userQOut.innerHTML = `<div class="note">پیشنهادها بارگذاری نشد — ${esc(String(e).slice(0, 60))}</div>`; }
  })();
  (async () => {
    try {
      clubQOut.innerHTML = skeletonCards(3);
      const fol = { following: [] }; /* get_following روی سرور ۴۰۴ است */
      const mine = fol.following || fol.users || [];
      if (mine.length) {
        /* هاوسهایی که فالوورهای من دارند */
        const seen = new Set(); const picks = [];
        for (const f of mine.slice(0, 5)) {
          if (picks.length >= 7) break;
          const cl = await api("get_user_social_clubs", { user_id: Number(f.user_id) }).catch(e => netFail(e, true));
          (cl.clubs || cl.social_clubs || []).forEach(c => {
            const k = String(c.social_club_id || c.club_id);
            if (k && !seen.has(k) && picks.length < 7) { seen.add(k); picks.push(c); }
          });
        }
        if (picks.length) {
          clubQOut.innerHTML = `<div class="note">هاوسهایی که شبکهٔ تو دنبال میکند:</div>`;
          picks.forEach(c => {
            const cid = c.social_club_id || c.club_id;
            const el = $(`<div class="row-cell clickable">${c.photo_url ? `<img class="rc-av" src="${esc(c.photo_url)}">` : `<div class="rc-av-fbk">${esc((c.name || "?")[0])}</div>`}<div class="rc-body"><div class="t">${esc(c.name || "")}</div><div class="s">${toFaDigits(c.num_members ?? 0)} عضو</div></div><button class="mini" data-f>عضویت</button></div>`);
            el.onclick = rowNav(() => clubScreen(String(cid)));
            el.querySelector("[data-f]").onclick = (e) => { e.stopPropagation(); joinHouseConfirm(cid, c.name, e.target); };
            clubQOut.appendChild(el);
          });
        } else {
          /* فالبک جهانی: سرچ هاوسهای پرمخاطب */
          const qs = ["Public Club", "Music", "ایران"]; const seen2 = new Set(); const picks2 = [];
          for (const q of qs) { if (picks2.length >= 7) break; const rr = await searchBg({ query: q, limit_to_object_types: ["SocialClub"] }).catch(e => netFail(e, true)); (rr.items || []).forEach(it => { const sc = it.social_club || {}; const k = String(sc.social_club_id); if (k && !seen2.has(k) && picks2.length < 7) { seen2.add(k); picks2.push(sc); } }); }
          clubQOut.innerHTML = `<div class="note">هاوسهای جهانی پرطرفدار:</div>`;
          renderPopularHouseQ(clubQOut, picks2, "هاوسهای جهانی پرطرفدار");
        }
      } else {
        /* جهانی: هاوسهای پرطرفدار */
        const qs = ["Public Club", "Music", "ایران", "Podcast"]; const seen2 = new Set(); const picks2 = [];
        for (const q of qs) { if (picks2.length >= 7) break; const rr = await searchBg({ query: q, limit_to_object_types: ["SocialClub"] }).catch(e => netFail(e, true)); (rr.items || []).forEach(it => { const sc = it.social_club || {}; const k = String(sc.social_club_id); if (k && !seen2.has(k) && picks2.length < 7) { seen2.add(k); picks2.push(sc); } }); }
        clubQOut.innerHTML = `<div class="note">هاوسهای پرطرفدار جهانی:</div>`;
        renderPopularHouseQ(clubQOut, picks2, "هاوسهای پرطرفدار جهانی");
      }
    } catch (e) { clubQOut.innerHTML = `<div class="note">هاوسهای پیشنهادی بارگذاری نشد — ${esc(String(e).slice(0, 60))}</div>`; }
  })();
}
/* ── بخش ۷تایی «هاوسهای پرطرفدار جهانی» در جستجوی هاوس + دکمهٔ همه → صفحهٔ popularHousesAll ── */
function renderPopularHouseQ(outEl, picks2, noteTxt) {
  outEl.innerHTML = "";
  const note = document.createElement("div"); note.className = "note"; note.textContent = noteTxt + " — ۷ مورد نخست:";
  outEl.appendChild(note);
  picks2.slice(0, 7).forEach(c => {
    const el = $(`<div class="row-cell clickable">${c.photo_url ? `<img class="rc-av" src="${esc(c.photo_url)}" onerror="this.remove()">` : `<div class="rc-av-fbk">${esc((c.name || "?")[0])}</div>`}<div class="rc-body"><div class="t">${esc(c.name || "")}</div><div class="s">${toFaDigits(c.num_members ?? 0)} عضو${c.subtitle ? " · " + esc(c.subtitle) : ""}</div></div><span class="set-chev">‹</span></div>`);
    el.onclick = rowNav(() => clubScreen(String(c.social_club_id || c.slug || c.club_id || c.name)));
    outEl.appendChild(el);
  });
  const allBtn = document.createElement("button"); allBtn.className = "btn gray"; allBtn.style.cssText = "margin:8px 0 4px";
  allBtn.textContent = "همهٔ هاوسهای پرطرفدار جهانی ←";
  allBtn.onclick = () => popularHousesAll();
  outEl.appendChild(allBtn);
}
/* ── صفحهٔ مخصوص «هاوسهای پرطرفدار جهانی» (popularHousesAll) — سرچ درونصفحهای searchBg SocialClub،
   فیلترها، مرتبسازی واقعی num_members، اسکرول بیپایان صفحات ۲۰تایی get_user_social_clubs، بج زنده از
   اتاقهای زندهٔ جهانی، عضویتآگاه، حالت خالی صادقانه ── */
async function popularHousesAll() {
  S._pha = { q: "", filter: "all", page: 1, list: [], done: false, loading: false, searchMode: false };
  render(topbar("هاوسهای پرطرفدار جهانی", "بازگشت", homeScreen) + `<div class="page sub-page snap-flat" id="pha-page">
    <div class="set-group"><div class="set-card" style="margin:0 0 4px"><input id="pha-q" placeholder="جستجوی هاوس در کل جهانی…" style="border:none;box-shadow:none;background:transparent;width:100%;font:inherit;color:inherit;outline:none"></div></div>
    <div class="set-group" id="pha-chips"><div class="set-card" style="display:flex;gap:8px;flex-wrap:wrap;padding:10px">
      <button class="snap-chip on" data-f="all" aria-pressed="true">همه</button>
      <button class="snap-chip" data-f="top" aria-pressed="false">پرعضوترین</button>
      <button class="snap-chip" data-f="new" aria-pressed="false" id="pha-chip-new" style="display:none">تازهترین</button>
    </div></div>
    <div class="set-group"><div class="set-gh" id="pha-count">در حال بارگذاری…</div><div class="set-card" id="pha-list"><div class="set-row static"><div class="set-txt"><div class="set-s">بارگذاری…</div></div></div></div></div>
    <div id="pha-sentinel" style="height:34px"></div>
  </div>` + tabs("explore"));
  const box = document.getElementById("pha-list");
  const cnt = document.getElementById("pha-count");
  /* مجموعهٔ اتاقهای زندهٔ جهانی → بج «زنده» */
  let liveClubs = new Set();
  try {
    const jr = await api("get_recent_channels_speakers?page_size=30", null, { quiet: true }).catch(() => null);
    ((jr && jr.channels) || jr && jr.recent_channels || []).forEach(ch => {
      const c = ch.club || {};
      if (c.social_club_id) liveClubs.add(String(c.social_club_id));
      if (c.name) liveClubs.add("n:" + c.name);
    });
  } catch {}
  /* عضویت واقعی خودم */
  let myHouses = new Set();
  try {
    const mc = await api("get_user_social_clubs", { user_profile_id: S.uid }, { quiet: true });
    ((mc && mc.social_clubs) || []).forEach(c => myHouses.add(String(c.social_club_id)));
  } catch {}
  const isLive = c => c && (liveClubs.has(String(c.social_club_id)) || liveClubs.has("n:" + (c.name || "")));
  const toTs = c => { const t = c.time_created || c.created_at || null; if (!t) return null; const d = Date.parse(t); return isNaN(d) ? null : d; };
  const sortList = (xs, f) => {
    if (f === "top") return xs.slice().sort((a, b) => (b.num_members ?? 0) - (a.num_members ?? 0));
    if (f === "new") return xs.slice().sort((a, b) => (toTs(b) || 0) - (toTs(a) || 0));
    return xs.slice().sort((a, b) => (b.num_members ?? 0) - (a.num_members ?? 0)); /* پیشفرض: پرعضوترین */
  };
  const renderRow = (c) => {
    const rid = String(c.social_club_id || c.club_id || "");
    const isMember = rid && myHouses.has(rid);
    const av = c.photo_url ? `<img class="set-av" src="${esc(c.photo_url)}" alt="" onerror="this.remove()">` : `<span class="set-av" style="background:var(--fill);color:var(--label);display:flex;align-items:center;justify-content:center;font-weight:700">${esc((c.name || "?")[0])}</span>`;
    const row = $(`<div class="set-row" role="button" tabindex="0">${av}<div class="set-txt"><div class="set-t">${esc(c.name || "")}${isLive(c) ? '<span class="live-dot" title="زنده"></span><span style="color:var(--red);font-size:11px;font-weight:800">زنده</span>' : ""}</div><div class="set-s">${toFaDigits(c.num_members ?? 0)} عضو${c.subtitle ? " · " + esc(c.subtitle) : ""}</div></div><button class="mini" data-p>مشاهده</button>${isMember ? '<button class="mini" disabled style="opacity:.55">عضو هستی</button>' : '<button class="mini" data-hf>عضویت</button>'}</div>`);
    row.onclick = rowNav(() => clubScreen(String(rid || c.slug || c.name)));
    row.querySelector("[data-p]").onclick = (e) => { e.stopPropagation(); clubScreen(String(rid || c.slug || c.name)); };
    const hf = row.querySelector("[data-hf]");
    if (hf) hf.onclick = (e) => {
      e.stopPropagation();
      joinHouseConfirm(c.social_club_id || c.club_id, c.name, hf);
    };
    return row;
  };
  const drawList = (xs, noteOverride) => {
    box.innerHTML = "";
    if (noteOverride) { box.innerHTML = `<div class="set-row static"><div class="set-txt"><div class="set-s">${esc(noteOverride)}</div></div></div>`; return; }
    if (!xs.length) { box.innerHTML = `<div class="set-row static"><div class="set-txt"><div class="set-s">هاوسی با این نام پیدا نشد — عبارت دیگری امتحان کن</div></div></div>`; return; }
    xs.forEach(c => box.appendChild(renderRow(c)));
  };
  const updCount = () => {
    const n = S._pha.searchMode ? (S._pha.searchN ?? 0) : S._pha.list.length;
    if (S._pha.searchMode) cnt.textContent = `نتایج جستجو — ${toFaDigits(n)} مورد`;
    else cnt.textContent = `همهٔ هاوسها — ${toFaDigits(n)} مورد` + (S._pha.done ? "" : " (بیشتر با اسکرول)");
  };
  /* جستجوی درونصفحهای (searchBg SocialClub) */
  const qi = document.getElementById("pha-q");
  let _phaT = null;
  qi.oninput = () => {
    clearTimeout(_phaT);
    _phaT = setTimeout(async () => {
      const q = qi.value.trim();
      S._pha.q = q;
      if (q.length < 2) { S._pha.searchMode = false; drawList(sortList(S._pha.list, S._pha.filter)); updCount(); return; }
      S._pha.searchMode = true;
      S._pha.searchN = null;
      cnt.textContent = "در حال جستجو…";
      const rr = await searchBg({ query: q, limit_to_object_types: ["SocialClub"], page_size: 50 }).catch(e => netFail(e, true));
      const xs = ((rr && rr.items) || []).map(it => it.social_club || {}).filter(c => c && (c.name || c.social_club_id));
      if (rr && rr.success === false && !xs.length) drawList([], rr.error_message || "جستجو ناموفق بود");
      else drawList(sortList(xs, S._pha.filter));
      S._pha.searchN = xs.length;
      updCount();
    }, 500);
  };
  /* فیلترها */
  document.getElementById("pha-chips").querySelectorAll(".snap-chip").forEach(b => {
    b.onclick = () => {
      document.getElementById("pha-chips").querySelectorAll(".snap-chip").forEach(x => { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); });
      b.classList.add("on"); b.setAttribute("aria-pressed", "true");
      S._pha.filter = b.dataset.f;
      drawList(sortList(S._pha.list, S._pha.filter));
      updCount();
    };
  });
  /* اسکرول بیپایان صفحات ۲۰تایی واقعی (get_user_social_clubs) — بذر منبع از همان فالبک سرچِ
     بخش خانه (searchBg SocialClub) تا صفحه برای اکانت بیعضویت هم «هاوسهای پرطرفدار جهانی» را
     واقعی نشان دهد؛ عضویتها فقط فلگ «عضو هستی» را تزریق میکنند */
  const seedFromSearch = async () => {
    const st = S._pha;
    if (st.list.length) return;
    const seen = new Set(st.list.map(c => String(c.social_club_id || c.club_id)));
    for (const q of ["Public Club", "Music", "ایران", "Podcast"]) {
      if (st.list.length >= 14) break;
      const rr = await searchBg({ query: q, limit_to_object_types: ["SocialClub"], page_size: 50 }).catch(e => netFail(e, true));
      ((rr && rr.items) || []).forEach(it => {
        const sc = it.social_club || {};
        const k = String(sc.social_club_id || sc.club_id);
        if (k && !seen.has(k) && sc.name) { seen.add(k); st.list.push(sc); }
      });
    }
    if (st.list.length) { drawList(sortList(st.list, st.filter)); updCount(); }
  };
  const loadMore = async () => {
    const st = S._pha;
    if (st.done || st.loading || st.searchMode) return;
    st.loading = true;
    await seedFromSearch();
    const r = await api("get_user_social_clubs", { page_size: 20, page: st.page, return_members: false }, { quiet: true }).catch(e => netFail(e, true));
    const cs = ((r && (r.social_clubs || r.clubs)) || []).filter(c => c && (c.name || c.social_club_id));
    const seen = new Set(st.list.map(c => String(c.social_club_id || c.club_id)));
    cs.forEach(c => { const k = String(c.social_club_id || c.club_id); if (k && !seen.has(k)) { seen.add(k); st.list.push(c); } });
    if (cs.length < 20 || (r && r.success === false)) st.done = true;
    else st.page += 1;
    st.loading = false;
    /* چیپ «تازهترین» فقط وقتی دیتا اجازه دهد (فیلد زمان واقعی) */
    if (st.list.some(c => toTs(c) != null)) document.getElementById("pha-chip-new").style.display = "";
    drawList(sortList(st.list, st.filter));
    updCount();
    if (st.done && !st.list.length) { box.innerHTML = `<div class="set-row static"><div class="set-txt"><div class="set-s">فعلاً هاوسی برای نمایش نیست — سرور فهرست جهانی را ارائه نمیدهد یا خالی است</div></div></div>`; }
  };
  S._phaIO = S._phaIO || new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) loadMore(); }));
  S._phaIO.disconnect();
  S._phaIO.observe(document.getElementById("pha-sentinel"));
  await loadMore();
}
/* ── صفحهٔ اختصاصی «گویندههای زندهٔ جهانی» — اسکرول بیپایان با صفحات ۲۰تایی واقعی از سرور
   (page_size + page هر دو زندهٔ تأییدشده)، شمارندهٔ کل از count، سرچ درونصفحهای (فیلتر کلاینت + سرچ LiveChannel
   برای مجموعهٔ «دارای اتاق زنده»)، مرتبسازی، فیلتر وضعیت، حالت خالی صادقانه و اسکلتون سقفدار ── */
const _LSA_PAGE = 20;
const _LSA_SKEL_CAP_MS = 9000;
function _lsaLiveSet() {
  /* مجموعهٔ user_id گویندههای اتاقهای زندهٔ همین حالا + خود رکوردها (برای ادغام در بخش خانه و lsa) — فقط از سرچ LiveChannel واقعی (throttle داخلی searchBg) */
  return (async () => {
    const now = Date.now();
    if (window._lsaLive && now - window._lsaLive.t < 120000) return window._lsaLive.set;
    const set = new Set();
    const users = new Map(); /* user_id → رکورد کاربر — منبع دوم واقعی گویندههای زنده */
    for (const q of ["talk", "زنده"]) {
      const r = await searchBg({ query: q, limit_to_object_types: ["LiveChannel"], page_size: 50 }).catch(() => null);
      ((r && r.items) || []).forEach(it => {
        const ch = it.channel || {};
        (ch.users || []).forEach(sp => { if (sp && sp.user_id) { set.add(String(sp.user_id)); users.set(String(sp.user_id), sp); } });
        const h = (ch.host_user_profile || {}).user_id;
        if (h) { set.add(String(h)); users.set(String(h), ch.host_user_profile); }
      });
    }
    window._lsaLive = { t: now, set, users };
    return set;
  })();
}
async function liveSpeakersAll() {
  render(topbar("گویندههای زندهٔ جهانی", "بازگشت", () => homeScreen()) +
    `<div class="page sub-page" id="lsa-page">
      <div class="set-card" style="padding:10px 12px">
        <input id="lsa-q" type="search" placeholder="جستجوی گوینده (نام یا یوزرنیم)" style="width:100%">
        <div id="lsa-chips" style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"></div>
      </div>
      <div class="note" id="lsa-count" style="margin:6px 2px">بارگذاری…</div>
      <div id="lsa-list"></div>
      <div id="lsa-more"></div>
      <div id="lsa-skel"></div>
    </div>`);
  const st = window._lsaState = { users: [], count: 0, page: 1, done: false, busy: false, q: "", filter: "all", sort: "srv", failed: false };
  const list = document.getElementById("lsa-list");
  const skelBox = document.getElementById("lsa-skel");
  const moreBox = document.getElementById("lsa-more");
  const countEl = document.getElementById("lsa-count");
  let skelTimer = null;
  const skelShow = () => {
    skelBox.innerHTML = `<div class="note">بارگذاری…</div>` + skeletonCards(3);
    skelTimer = setTimeout(() => { skelTimer = null; if (st.busy) { skelBox.innerHTML = `<div class="note">دریافت از سرور طول کشیده — چند لحظه دیگر یا دکمهٔ «نمایش بیشتر»</div>`; st.busy = false; } }, _LSA_SKEL_CAP_MS);
  };
  const skelHide = () => { if (skelTimer) { clearTimeout(skelTimer); skelTimer = null; } skelBox.innerHTML = ""; };
  /* فیلتر وضعیت + مرتبسازی */
  const chips = document.getElementById("lsa-chips");
  const drawChips = () => {
    chips.innerHTML = "";
    const mk = (k, t) => { const c = $(`<button class="snap-chip${st.filter === k ? " on" : ""}">${t}</button>`); c.onclick = () => { st.filter = k; drawChips(); drawAll(); }; return c; };
    chips.appendChild(mk("all", "همه"));
    const liveN = window._lsaLive ? window._lsaLive.set.size : 0;
    chips.appendChild(mk("live", "دارای اتاق زنده"));
    const sel = $(`<select class="snap-chip sel" style="max-width:190px"><option value="srv"${st.sort === "srv" ? " selected" : ""}>ترتیب سرور</option><option value="name"${st.sort === "name" ? " selected" : ""}>بر اساس نام</option><option value="followers"${st.sort === "followers" ? " selected" : ""}>بیشترین شنونده/دنبالکننده</option></select>`);
    sel.onchange = () => { st.sort = sel.value; drawAll(); };
    chips.appendChild(sel);
    if (liveN) chips.insertAdjacentHTML("beforeend", `<span class="note" style="margin:0">${toFaDigits(liveN)} گویندهٔ دارای اتاق زندهٔ شناساییشده</span>`);
  };
  const visibleUsers = () => {
    let us = st.users;
    if (st.filter === "live") {
      const live = (window._lsaLive && window._lsaLive.set) || new Set();
      us = us.filter(u => live.has(String(u.user_id)));
    }
    if (st.q) {
      const q = st.q.toLowerCase();
      us = us.filter(u => ((u.name || "") + " " + (u.username || "") + " " + (u.bio || "")).toLowerCase().includes(q));
    }
    if (st.sort === "name") us = us.slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "fa"));
    if (st.sort === "followers") us = us.slice().sort((a, b) => (b.num_followers || 0) - (a.num_followers || 0));
    return us;
  };
  const drawCount = () => {
    const us = visibleUsers();
    /* قرارداد شمارنده: «مجموع» = طول ردیفهای همان منبع رندرشده — نه عدد جدا از منبع دیگر */
    const base = `مجموع ${toFaDigits(st.users.length)} گویندهٔ زندهٔ جهانی`;
    countEl.textContent = st.q || st.filter === "live"
      ? `${base} — نمایش ${toFaDigits(us.length)} نتیجه${st.q ? " برای «" + st.q + "»" : ""}`
      : base;
  };
  const cardOf = (u) => {
    const live = (window._lsaLive && window._lsaLive.set && window._lsaLive.set.has(String(u.user_id)));
    const el = $(`<div class="set-row lsa-row">
      <span class="lsa-av${live ? " live" : ""}">${avatarHtml(u, 34)}</span>
      <div style="flex:1;min-width:0">
        <div class="set-t">${esc(u.name || u.username || "بدون نام")}${live ? ` <span class="lsa-badge">زنده</span>` : ""}</div>
        <div class="set-s">${esc(u.username ? "@" + u.username : "")}${typeof u.num_followers === "number" ? " · " + toFaDigits(u.num_followers) + " دنبالکننده" : ""}</div>
      </div>
      <span class="fb-slot"></span>
      <button class="mini" data-p>پروفایل</button>
    </div>`);
    appendFollowBtn(el.querySelector(".fb-slot"), u);
    el.querySelector("[data-p]").onclick = (e) => { e.stopPropagation(); profileScreen(u.user_id); };
    el.onclick = rowNav(() => profileScreen(u.user_id));
    return el;
  };
  const drawAll = () => {
    list.innerHTML = "";
    const us = visibleUsers();
    if (!us.length) {
      list.innerHTML = st.failed
        ? `<div class="note">فهرست گویندهها از سرور بارگذاری نشد — با دکمهٔ «نمایش بیشتر» دوباره تلاش کن</div>`
        : st.q ? `<div class="note">نتیجهای برای «${esc(st.q)}» در گویندههای بارگذاریشده پیدا نشد</div>`
        : st.filter === "live" ? `<div class="note">در همین لحظه اتاق زندهای برای این گویندهها پیدا نشد — سرور فهرست اتاقهای زنده را از جستجوی عمومی نمیدهد و ممکن است موقتا خالی باشد</div>`
        : `<div class="note">فعلا گویندهای آنلاین یافت نشد — سرور همین حالا فهرست گویندهها را نفرستاد؛ چند لحظه بعد دوباره تلاش میشود</div>`;
    } else us.forEach(u => list.appendChild(cardOf(u)));
    drawCount();
    drawChips();
  };
  async function loadPage(first) {
    if (st.busy || st.done) return;
    st.busy = true;
    if (first) skelShow(); else moreBox.innerHTML = `<div class="note">بارگذاری صفحهٔ بعد…</div>`;
    const r = await api(`get_recent_channels_speakers?page_size=${_LSA_PAGE}&page=${st.page}`, null).catch(e => netFail(e, true));
    skelHide(); moreBox.innerHTML = "";
    st.busy = false;
    if (!r || r.success === false || !Array.isArray(r.users)) {
      st.failed = true;
      if (first) list.innerHTML = `<div class="note">فهرست گویندهها از سرور بارگذاری نشد — دوباره تلاش کن</div>`;
      else toast(r && r.error_message ? "دریافت صفحهٔ بعد ناموفق بود — دوباره تلاش کن" : "دریافت صفحهٔ بعد ناموفق بود");
      moreBox.innerHTML = `<button class="btn gray" id="lsa-retry">نمایش بیشتر</button>`;
      document.getElementById("lsa-retry").onclick = () => loadPage(false);
      drawCount();
      return;
    }
    st.failed = false;
    st.count = typeof r.count === "number" ? r.count : st.count;
    const seen = new Set(st.users.map(u => String(u.user_id)));
    let added = 0;
    (r.users || []).forEach(u => { const k = String(u.user_id); if (k && !seen.has(k)) { seen.add(k); st.users.push(u); added++; } });
    if (!added) st.done = true;
    else st.page++;
    drawAll();
    if (!st.done) {
      moreBox.innerHTML = `<button class="btn gray" id="lsa-morebtn" style="width:100%">نمایش بیشتر (صفحهٔ بعد از سرور)</button>`;
      document.getElementById("lsa-morebtn").onclick = () => loadPage(false);
    } else if (st.count && st.users.length >= st.count) {
      moreBox.innerHTML = `<div class="note">همهٔ ${toFaDigits(st.count)} گوینده نمایش داده شد</div>`;
    }
    /* اسکرول بیپایان: نزدیک ته فهرست، صفحهٔ بعد خودکار میآید (گارد صفحهٔ فعلی) */
    const pg = document.getElementById("lsa-page");
    pg.onscroll = () => {
      if (st.done || st.busy) return;
      if (pg.scrollTop + pg.clientHeight >= pg.scrollHeight - 260) loadPage(false);
    };
  }
  /* سرچ درونصفحهای — debounce ۴۰۰ms؛ فیلتر کلاینت روی بارگذاریشدهها */
  const qIn = document.getElementById("lsa-q");
  let qT = null;
  qIn.oninput = () => { clearTimeout(qT); qT = setTimeout(() => { st.q = qIn.value.trim(); drawAll(); }, 400); };
  /* مجموعهٔ زندهها در پسزمینه (سرچ LiveChannel، throttle داخل searchBg) — گویندههای استخراجشده
     از اتاقهای زندهٔ واقعی به لیست اصلی ادغام میشوند (dedupe با user_id) تا شمارنده و فیلتر «زنده»
     روی همان منبع ردیفهای رندرشده بنشیند، نه دو عدد ناهمخوان */
  _lsaLiveSet().then(() => {
    try {
      const lu = (window._lsaLive && window._lsaLive.users) || new Map();
      const have = new Set(st.users.map(u => String(u.user_id)));
      let addedN = 0;
      lu.forEach((u, k) => { if (!have.has(k)) { have.add(k); st.users.push(u); addedN++; } });
      if (addedN) st.count = Math.max(st.count, st.users.length);
    } catch (e) {}
    drawAll();
  }).catch(() => { drawChips(); });
  await loadPage(true);
}
/* ── صفحهٔ مخصوص «اتاقهای زنده» (liveRoomsAll) — قرارداد صفحات اختصاصی (الگوی liveSpeakersAll/
   popularHousesAll) با مالکیت مستقل: سرچ درونصفحهای (تاپیک/گوینده — فیلتر کلاینت + سرچ LiveChannel
   با throttle داخلی searchBg)، فیلترها (همه / دارای هاوس / بیشترین شنونده)، مرتبسازی واقعی بر num_all،
   اسکرول بیپایان صفحات ۲۰تایی از استخر واقعی سرور، شمارندهٔ کل فارسی، کارت استاندارد (کاور/آواتار با بج
   زنده، تاپیک، هاوس مبدأ، شنوندهٔ فارسی، گویندهٔ اول، دکمهٔ ورود → roomScreen موجود)، حالت خالی صادقانه
   و اسکلتون سقفدار. منبع داده: search LiveChannel (تنها مسیر واقعی فهرست اتاقهای زنده) + کانالهای
   get_recent_channels_speakers وقتی سرور آنها را میفرستد — هیچ اتاق ساختهشده نمایش داده نمیشود. ── */
const _LRA_PAGE = 20;
const _LRA_SKEL_CAP_MS = 9000;
function _lraRoomKey(ch) { return String((ch && (ch.channel || ch.channel_id)) || ""); }
function _lraRoomCard(ch) {
  const code = _lraRoomKey(ch);
  if (!code || !/^[A-Za-z0-9]{5,32}$/.test(code)) return null;
  const club = ch.club || {};
  const sp = (ch.users || [])[0] || {};
  const photo = club.photo_url || "";
  const n = typeof ch.num_all === "number" ? ch.num_all : (ch.users || []).length;
  const el = $(`<div class="card snap-card live-card lr-card" style="cursor:pointer">
    <div class="lc-img">${photo ? `<img src="${esc(photo)}" alt="" onerror="this.remove()">` : ""}<div class="lc-ov"></div><span class="live-badge"><span class="live-dot"></span>زنده</span></div>
    <div class="lc-body">
      <div class="t lc-topic">${esc(ch.topic || "بدون تاپیک")}</div>
      <div class="s lr-origin">${club.name ? "هاوس: " + esc(club.name) : "بدون هاوس مبدأ"}</div>
      <div class="s lr-meta">${sp.name ? "گویندهٔ اول: " + esc(sp.name) : "گویندهای همین حالا معرفی نشده"} · ${toFaDigits(n)} شنونده</div>
      <button class="join-btn">ورود<span class="arr">←</span></button>
    </div></div>`);
  el.onclick = rowNav(() => roomScreen(code, ch.topic || ""));
  const jb = el.querySelector(".join-btn");
  if (jb) jb.onclick = (ev) => { ev.stopPropagation(); roomScreen(code, ch.topic || ""); };
  return el;
}
async function liveRoomsAll() {
  render(topbar("اتاقهای زنده", "بازگشت", () => homeScreen()) +
    `<div class="page sub-page" id="lra-page">
      <div class="set-card" style="padding:10px 12px">
        <input id="lra-q" type="search" placeholder="جستجوی اتاق (تاپیک یا نام گوینده)" style="width:100%">
        <div id="lra-chips" style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;align-items:center"></div>
      </div>
      <div class="note" id="lra-count" style="margin:6px 2px">در حال بارگذاری…</div>
      <div id="lra-list"></div>
      <div id="lra-sentinel" style="height:34px"></div>
      <div id="lra-skel"></div>
    </div>` + tabs("home"));
  wireTabs();
  const st = window._lraState = { pool: [], page: 1, done: false, busy: false, q: "", filter: "all", failed: false, searchN: null };
  const list = document.getElementById("lra-list");
  const skelBox = document.getElementById("lra-skel");
  const countEl = document.getElementById("lra-count");
  let skelTimer = null;
  const skelShow = () => {
    skelBox.innerHTML = `<div class="note">در حال بارگذاری…</div>` + skeletonCards(3);
    skelTimer = setTimeout(() => { skelTimer = null; if (st.busy) { skelBox.innerHTML = `<div class="note">دریافت از سرور طول کشید — چند لحظه دیگر با اسکرول دوباره تلاش میشود</div>`; st.busy = false; } }, _LRA_SKEL_CAP_MS);
  };
  const skelHide = () => { if (skelTimer) { clearTimeout(skelTimer); skelTimer = null; } skelBox.innerHTML = ""; };
  const matches = (ch) => {
    if (st.filter === "house" && !(ch.club && ch.club.name)) return false;
    if (!st.q) return true;
    const q = st.q.toLowerCase();
    const sps = (ch.users || []).map(u => (u.name || "") + " " + (u.username || "")).join(" ");
    return (((ch.topic || "") + " " + ((ch.club || {}).name || "") + " " + sps).toLowerCase().includes(q));
  };
  const visible = () => st.pool.filter(matches).sort((a, b) =>
    (typeof b.num_all === "number" ? b.num_all : 0) - (typeof a.num_all === "number" ? a.num_all : 0));
  const drawCount = () => {
    const vs = visible();
    /* قرارداد: شمارش بلوک یافتشده — نه ادعای جمع جهانی «همین حالا» (منبع صفحهصفحهای سرچ است) */
    if (st.q) countEl.textContent = `نتایج جستجو برای «${st.q}» — ${toFaDigits(vs.length)} اتاق از ${toFaDigits(st.searchN != null ? st.searchN : st.pool.length)} اتاق یافتشده`;
    else if (st.filter !== "all") countEl.textContent = `${toFaDigits(vs.length)} اتاق در فیلتر «${st.filter === "house" ? "دارای هاوس" : "بیشترین شنونده"}» از ${toFaDigits(st.pool.length)} اتاق یافتشده`;
    else countEl.textContent = `${toFaDigits(st.pool.length)} اتاق در این بلوک یافتشده` + (st.done ? "" : " — با اسکرول، بیشتر میآید");
  };
  const drawAll = () => {
    list.innerHTML = "";
    const vs = visible();
    const shown = vs.slice(0, st.page * _LRA_PAGE);
    if (!shown.length) {
      list.innerHTML = st.failed
        ? `<div class="note">فهرست اتاقهای زنده از سرور بارگذاری نشد — با اسکرول پایین دوباره تلاش میشود</div>`
        : st.q ? `<div class="note">اتاقی با این تاپیک یا گوینده پیدا نشد — عبارت دیگری امتحان کن</div>`
        : st.filter === "house" ? `<div class="note">در همین لحظه اتاق زندهٔ دارای هاوس مبدأ پیدا نشد — اتاقهای بدون هاوس یا موقتاً خالی سرور در فیلتر «همه» دیده میشوند</div>`
        : `<div class="note">در همین لحظه اتاق زندهای باز نبود — سرور فهرست کامل اتاقهای زنده را از جستجوی عمومی نمیدهد؛ چند لحظه بعد با اسکرول دوباره تلاش میشود</div>`;
    } else shown.forEach(ch => { const c = _lraRoomCard(ch); if (c) list.appendChild(c); });
    drawCount();
    /* اگر صفحه هنوز اسکرول نمیخورد و استخر کامل نشده، دور بعدی خودکار میآید (اسکرول بیپایان واقعی) */
    if (!st.done && !st.busy && list.scrollHeight <= pg.clientHeight && !st.q) loadMore(false);
  };
  /* استخر واقعی سرور: سرچ LiveChannel روی پرتکرارترین کوئریها (searchBg خودش throttle و کش دارد)
     + کانالهای get_recent_channels_speakers وقتی سرور آنها را میفرستد — dedupe با کد کانال */
  async function loadMore(first) {
    if (st.done || st.busy) return;
    st.busy = true;
    if (first) skelShow();
    const seen = new Set(st.pool.map(_lraRoomKey));
    let added = 0; let failed = 0;
    const queries = ["talk", "زنده", "club", "podcast", "music", "news", "fa", "room"];
    const q = queries[(st._qi || 0) % queries.length];
    try {
      const r = await searchBg({ query: q, limit_to_object_types: ["LiveChannel"], page_size: 50 });
      const items = (r && r.items) || [];
      if (r && r.success === false && !items.length) failed++;
      items.forEach(it => {
        const ch = (it && (it.channel || it.live_channel)) || {};
        const k = _lraRoomKey(ch);
        if (!k || seen.has(k)) return;
        seen.add(k); st.pool.push(ch); added++;
      });
    } catch { failed++; }
    /* کانالهای get_recent_channels_speakers (وقتی سرور آنها را میفرستد) */
    try {
      const jr = await api("get_recent_channels_speakers?page_size=50", null, { quiet: true });
      ((jr && (jr.channels || jr.recent_channels)) || []).forEach(ch => {
        const k = _lraRoomKey(ch);
        if (!k || seen.has(k)) return;
        seen.add(k); st.pool.push(ch); added++;
      });
    } catch {}
    /* فید get_feed_v3 (مسیر واقعی اتاقهای زندهٔ شبکهٔ فالو) — اتاقهایی که سرچ LiveChannel عمومی پیدا نمیکند */
    try {
      const fd = await api("get_feed_v3", { next_cursor: "", insert_fresh_content: true, topic_key: "" }, { quiet: true });
      const fitems = ((fd && fd.items) || fd && fd.channels || []) || [];
      fitems.forEach(it => {
        const c = (it && (it.channel || it.live_channel)) || {};
        if (!c || (!c.topic && !c.channel_id && !c.channel)) return;
        const k = _lraRoomKey(c);
        if (!k || seen.has(k)) return;
        seen.add(k); st.pool.push(c); added++;
      });
    } catch {}
    skelHide();
    st.busy = false;
    if (first && failed && !st.pool.length) st.failed = true;
    if (!added && !first) { st.done = true; }
    st._qi = (st._qi || 0) + 1;
    drawAll();
    if (st.done && st.pool.length) {
      const snt = document.getElementById("lra-sentinel");
      if (snt) snt.innerHTML = `<div class="note">همهٔ اتاقهای زندهٔ یافتشده نمایش داده شد — سرور فهرست کامل را از جستجوی عمومی نمیدهد</div>`;
    }
    if (first && !st.pool.length && !st.failed) {
      /* یک دور دیگر با کوئری بعدی پیش از اعلام حالت خالی */
      setTimeout(() => { if (window._lraState === st && !st.pool.length && !st.done) loadMore(false); }, 3500);
    }
  }
  /* اسکرول بیپایان روی صفحهٔ خود صفحه (مثل liveSpeakersAll) */
  const pg = document.getElementById("lra-page");
  pg.onscroll = () => {
    if (st.done || st.busy) return;
    if (pg.scrollTop + pg.clientHeight >= pg.scrollHeight - 260) {
      const vs = visible().length;
      if (vs <= st.page * _LRA_PAGE) loadMore(false); else st.page++;
      drawAll();
    }
  };
  /* سرچ درونصفحهای — debounce ۵۰۰ms؛ فیلتر کلاینت روی استخر + سرچ LiveChannel با throttle */
  const qIn = document.getElementById("lra-q");
  let qT = null;
  qIn.oninput = () => {
    clearTimeout(qT);
    qT = setTimeout(async () => {
      const q = qIn.value.trim();
      st.q = q;
      if (q.length < 2) { st.searchN = null; drawAll(); return; }
      countEl.textContent = "در حال جستجو…";
      const rr = await searchBg({ query: q, limit_to_object_types: ["LiveChannel"], page_size: 50 }).catch(() => null);
      const items = (rr && rr.items) || [];
      const seen = new Set(st.pool.map(_lraRoomKey));
      items.forEach(it => {
        const ch = (it && (it.channel || it.live_channel)) || {};
        const k = _lraRoomKey(ch);
        if (!k || seen.has(k)) return;
        seen.add(k); st.pool.push(ch);
      });
      st.searchN = items.length;
      st.failed = false;
      drawAll();
    }, 500);
  };
  /* فیلترها */
  const chips = document.getElementById("lra-chips");
  const drawChips = () => {
    chips.innerHTML = "";
    const mk = (k, t) => {
      const c = $(`<button class="snap-chip${st.filter === k ? " on" : ""}" aria-pressed="${st.filter === k}">${t}</button>`);
      c.onclick = () => { st.filter = k; drawChips(); drawAll(); };
      return c;
    };
    chips.appendChild(mk("all", "همه"));
    chips.appendChild(mk("house", "دارای هاوس"));
    chips.appendChild(mk("top", "بیشترین شنونده"));
    const hN = st.pool.filter(ch => ch.club && ch.club.name).length;
    if (hN) chips.insertAdjacentHTML("beforeend", `<span class="note" style="margin:0">${toFaDigits(hN)} اتاق دارای هاوس مبدأ</span>`);
  };
  drawChips();
  drawAll();
  skelShow();
  await loadMore(true);
}
async function createRoomSheet() {
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet";
  sh.innerHTML = `<div class="opt" style="pointer-events:none"><input id="cr-topic" placeholder="موضوع اتاق"></div>
    <div class="opt" id="cr-open">اتاق عمومی بساز</div><div class="opt" id="cr-priv">اتاق خصوصی</div>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  S._chatOpen = true;
  bg.onclick = () => { bg.remove(); sh.remove(); };
  const doCreate = async (priv) => {
    const topic = document.getElementById("cr-topic").value.trim() || "اتاق کلاب‌وب";
    const r = await api("create_channel", { topic, privacy_level: priv === "p" ? "private" : "public" });
    toast(r.success ? "اتاق ساخته شد" : (r.error_message || "ساخته نشد")); bg.click();
    if (r.channel) roomScreen(r.channel);
  };
  document.getElementById("cr-open").onclick = () => doCreate(false);
  document.getElementById("cr-priv").onclick = () => doCreate(true);
}
async function activitiesScreen() {
  render(topbar("فعالیت", "بازگشت", homeScreen) + `<div class="page sub-page">
    <div class="seg seg-page" id="act-seg" role="tablist">
      <button class="seg-b on" data-c="all">همه</button>
      <button class="seg-b" data-c="follow">دنبالها</button>
      <button class="seg-b" data-c="wave">ویوها</button>
      <button class="seg-b" data-c="mention">اشارهها</button>
    </div>
    <div class="set-card" id="act-box"><div id="page-loading" style="padding:0">${skeletonCards(5)}</div></div></div>` + tabs("act"));
  wireTabs();
  const seg = document.getElementById("act-seg");
  let acts = [];
  const drawRows = (xs) => {
    const page = document.getElementById("act-box");
    if (!page) return;
    page.innerHTML = "";
    const faActType = t => ({ follow: "دنبال کرد", follow_club: "هاوس را دنبال کرد", join_channel: "به اتاق پیوست", add_speaker: "روی صحنه رفت", channel_start: "اتاق تازه افتاد", invite: "دعوت کرد", chat_message: "پیام فرستاد", social_club_join: "به هاوس پیوست", wave: "ویو فرستاد", emoji_reaction: "واکنش گذاشت" }[t] || "فعالیت");
    if (!xs.length) { page.innerHTML = `<div class="note">فعالیتی در این دسته نیست — وقتی کاری در کلابهاوس بکنی اینجا میآید</div>`; return; }
    page.innerHTML = "";
    const card = document.createElement("div");
    card.className = "set-card";
    page.appendChild(card);
    xs.forEach(x => {
      const tl = faActType(x.type || "");
      const row = $(`<div class="set-row"><div class="set-txt"><div class="set-t">${esc(tl)}${tl ? " · " : ""}${esc((x.user_profile || {}).name || x.message || "")}</div><div class="set-s">${esc(String(x.time_created || ""))}</div></div></div>`);
      row.classList.add("static");
      card.appendChild(row);
    });
  };
  const a = await loadGuard(null, () => api("get_activities", {}), () => activitiesScreen()).catch(e => netFail(e, true));
  acts = a.activities || [];
  drawRows(acts);
  if (acts.length) {
    const page = document.querySelector(".page");
    const more = document.createElement("button");
    more.className = "btn gray";
    more.textContent = "فعالیت بیشتر ";
    more.onclick = async () => {
      const r = await api("expand_activities", { page: (S._actPage = (S._actPage || 1) + 1) }).catch(e => netFail(e, true));
      const xs = r.activities || [];
      if (xs.length) { acts = acts.concat(xs); drawRows(curCat()); }
      else toast("فعالیتی بیشتر نبود" + (r.success === false ? " — " + (r.error_message || "") : ""));
      more.textContent = "صفحهٔ " + toFaDigits(S._actPage + 1);
    };
    page.appendChild(more);
  }
  const curCat = () => seg.querySelector(".seg-b.on")?.dataset.c || "all";
  seg.querySelectorAll(".seg-b").forEach(b => {
    b.onclick = () => {
      seg.querySelectorAll(".seg-b").forEach(x => x.classList.remove("on"));
      b.classList.add("on");
      const c = b.dataset.c;
      drawRows(c === "all" ? acts : acts.filter(x => notifCat(x) === c));
    };
  });
}

/* ── اعلانها (ماژول ۰۲) — مودال شیشهای فنری iOS + بج نخوانده + لینک عمیق ── */
/* ترجمهٔ نمایشی الگوهای سادهٔ انگلیسی سرور — دیتا دستنخورده میماند */
function notifTitleFa(raw) {
  let t = String(raw || "فعالیت").trim();
  const bold = m => `<b>${esc(m)}</b>`;
  let m;
  if (/^\*\*friend requests\*\*/i.test(t)) return "درخواستهای دوستی";
  if ((m = t.match(/^\*\*(.+?)\*\* added you\.$/))) return `${bold(m[1])} شما را دنبال کرد`;
  if ((m = t.match(/^\*\*(.+?)\*\* added you back! say hi in a VM\?$/))) return `${bold(m[1])} دوباره شما را فالو کرد — با یک پیام صوتی سلام کن`;
  if ((m = t.match(/^\*\*(.+?)\*\* liked what you posted in "([^"]+)"$/))) return `${bold(m[1])} پست شما در «${esc(m[2])}» را پسندید`;
  if ((m = t.match(/^you were added to \*\*(.+?)\*\*\.$/))) return `به ${bold(m[1])} اضافه شدید`;
  if ((m = t.match(/^\*\*(.+?)\*\* (liked|commented|mentioned|joined|invited)(.*)$/))) {
    const act = { liked: "پسندید", commented: "نظر داد", mentioned: "به شما اشاره کرد", joined: "پیوست", invited: "شما را دعوت کرد" }[m[2]] || m[2];
    return `${bold(m[1])} ${act}${esc(m[3] || "")}`;
  }
  /* الگوی ناشناختهٔ انگلیسی خام به کاربر نمیرسد — اعلان صادقانهٔ فارسی */
  if (/^[A-Za-z0-9 .,!?'\"()-]+$/.test(t)) return "اعلان جدید — متن این اعلان هنوز فارسی نشده";
  return esc(t.replace(/\*\*(.+?)\*\*/g, (s, n) => "\u0001" + n + "\u0002"))
    .replace(/\u0001(.+?)\u0002/g, (s, n) => `<b>${n}</b>`);
}
function notifRelTime(x) {
  const ts = x.timestamp || x.time_created;
  if (!ts) return "";
  const d = new Date(ts); const diff = (Date.now() - d.getTime()) / 1000;
  if (!isFinite(diff)) return "";
  if (diff < 60) return "همین حالا";
  if (diff < 3600) return toFaDigits(Math.floor(diff / 60)) + " دقیقه پیش";
  if (diff < 86400) return toFaDigits(Math.floor(diff / 3600)) + " ساعت پیش";
  if (diff < 2592000) return toFaDigits(Math.floor(diff / 86400)) + " روز پیش";
  return Jalali.dmy(d);
}
/* لینک عمیق: کلیک روی اعلان به مقصدش (پروفایل/دوستان/هاوس/اتاق) */
function notifDeepLink(el, target) {
  el.style.cursor = "pointer";
  el.onclick = ev => {
    if (ev.target.closest("button")) return;
    const m = String(target || "").match(/^clubhouse:\/\/([^/]+)\/?(.*)$/);
    if (!m) return;
    if (m[1] === "user") return profileScreen(Number(m[2]) || m[2]);
    if (m[1] === "friend_requests") return friendsScreen();
    if (m[1] === "social_club") return clubScreen(m[2]);
    if (m[1] === "channel") return roomScreen(m[2]);
    if (m[1] === "replay") return toast("پخش مجدد — از بخش ریپلیها باز کن");
    toast("مقصد این اعلان هنوز در کلاب‌وب باز نمیشود");
  };
}
/* آواتار اعلان: شکل واقعی get_activities — در details[0].avatar.thumbnails است نه ریشهٔ x.avatar؛
   دو شکل تو در تو (درخواست دوستی: details[0].details[0].avatar) هم پوشش داده میشود؛ نبودش = آیکن هموزن */
function notifAv(x) {
  const urlOf = a => ((((a || {}).thumbnails || [])[0] || {}).url) || "";
  const d0 = (x.details || [])[0] || {};
  const url = urlOf(x.avatar) || urlOf(d0.avatar) || urlOf(((d0.details || [])[0] || {}).avatar);
  return url ? `<img class="nt-av" src="${esc(url)}" alt="" loading="lazy">` :
    `<span class="nt-av nt-glyph"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/></svg></span>`;
}
function notifUnreadCount(acts) { return (acts || []).filter(a => a.is_unread).length; }
function notifSetBadge(n) {
  const bell = document.getElementById("tb-bell");
  if (!bell) return;
  let b = bell.querySelector(".bell-badge");
  if (n > 0) {
    if (!b) { b = document.createElement("span"); b.className = "bell-badge"; bell.appendChild(b); }
    b.textContent = toFaDigits(n); bell.classList.add("has-badge");
  } else { if (b) b.remove(); bell.classList.remove("has-badge"); }
}
/* ── اتصال لایهٔ realtime (static/realtime.js) — subscribe سهگانهٔ PubNub؛ شکست → فالبک صادقانه به polling ── */
function rtBoot() {
  if (!window.Realtime || !S.token || !S.uid) return;
  if (!S._rtWired) {
    S._rtWired = true;
    Realtime.on("message", () => {
      if (document.getElementById("lc-feed")) loadLiveComments();
      if (document.getElementById("msgs")) loadMessages();
      diagDraw("RT: پیام لحظهای رسید");
    });
    Realtime.on("room_event", () => { if (S.roomCode) refreshRoom(); });
    Realtime.on("reaction", (ev) => {
      const e = ev && ev.raw && (ev.raw.emoji || (ev.raw.message || {}).emoji);
      if (e) spawnFloatReaction(e);
    });
    Realtime.on("notification", () => {
      notifSetBadge((notifUnreadCount(S._notifs) || 0) + 1);
      diagDraw("RT: اعلان لحظهای رسید — بج بدون polling بهروز شد");
    });
    Realtime.on("fallback", () => diagDraw("RT: subscribe لحظهای رد شد — فالبک به polling"));
  }
  if (Realtime.state() === "init") Realtime.init({ token: S.token, uid: S.uid, deviceId: S.deviceId });
}
async function notifRefreshBadge() {
  if (!S.token || notifRefreshBadge._busy) return 0; /* گارد busy — بج ۶۰ ثانیهای همپوشانی ندارد */
  notifRefreshBadge._busy = true;
  try {
    const r = await api("get_activities", {}).catch(e => netFail(e, true));
    if (!r || r.success === false) return -1;
    S._notifs = r.activities || [];
    const n = notifUnreadCount(S._notifs);
    notifSetBadge(n);
    return n;
  } finally { notifRefreshBadge._busy = false; }
}
/* رندر مشترک یک ردیف اعلان — مودال و صفحه هر دو از همین استفاده میکنند */
/* حافظهٔ پردازششدهٔ درخواستهای فالو — بعد از پذیرش/نادیدهگرفتن، کارت در رفرشهای بعدی
   بهجای دکمهها وضعیت نهایی میگیرد (سرور ممکن است درخواست بررسیشده را دوباره بفرستد) */
function frDoneSet() { try { const v = JSON.parse(localStorage.getItem("ch_fr_done") || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
function frDoneState(uid) { const f = frDoneSet().find(x => x && x.uid === String(uid)); return f ? f.state : null; }
function frMarkDone(uid, state) {
  const s = frDoneSet().filter(x => x && x.uid !== String(uid));
  s.push({ uid: String(uid), state, t: Date.now() });
  try { localStorage.setItem("ch_fr_done", JSON.stringify(s.slice(-200))); } catch (e) {}
}
function notifRow(x) {
  const el = $("<div class='card nt-card" + (x.is_unread ? " unread" : "") + "'>");
  el.innerHTML = `<div class="nt-line">${notifAv(x)}<div class="nt-body">
      <div class="t">${notifTitleFa(x.title || (x.details || [])[0] && x.details[0].title || "")}</div>
      <div class="s">${notifRelTime(x)}</div></div>${x.is_unread ? '<span class="nt-dot"></span>' : ""}</div>`;
  const target = (x.action || {}).target || (((x.details || [])[0] || {}).avatar || {}).action && x.details[0].avatar.action.target;
  notifDeepLink(el, target);
  /* قانون ۱۱: کنشهای پذیرش/رد فقط برای درخواست دنبال کردن «در انتظار» — نه روی همهٔ ردیفها.
     کارت «added you back» (فالو متقابل بعد از پذیرش) و «added you.» (فالو انجامشده) هرگز
     دکمهٔ پذیرش نمیگیرند — این دقیقاً ریشهٔ باگ «کارت بعد از پذیرش/رد میماند» بود:
     سرور بعد از accept همان کاربر را با الگوی added you back میفرستد و پارسر قدیمی
     آن را درخواست در انتظار میخواند. */
  const frTitle = String(x.title || "");
  const isMutualDone = /added you back/i.test(frTitle);
  const isPendingReq = !isMutualDone &&
    (/friend request|requested to follow/i.test(frTitle) || frTitle.includes("درخواست دوستی") ||
     ((x.logging_context || {}).type === 11 && (x.details || []).length && !/added you/i.test(frTitle)));
  if (isPendingReq) {
    const who = (((x.details || [])[0] || {}).details || [])[0] || {};
    const uid = who.user_id || ((who.avatar || {}).action || {}).target && who.avatar.action.target.split("/").pop();
    if (uid) {
      /* حافظهٔ پردازششده: بعد از پذیرش/نادیدهگرفتن، حتی اگر سرور همان درخواست را دوباره بفرستد،
         کارت بدون دکمه و با وضعیت «بررسی شد» رندر میشود (رفرش نمیدانست کاربر قبلاً تصمیم گرفته) */
      const doneState = frDoneState(uid);
      if (doneState) {
        const st = document.createElement("div");
        st.className = "fr-done";
        st.className = (st.className ? st.className + " " : "") + "rc-note";
        st.textContent = doneState === "accepted" ? "پذیرفته شد" : "نادیده گرفته شد";
        el.appendChild(st);
      } else {
        const row = document.createElement("div");
        row.style.cssText = "display:flex;gap:6px;margin-top:8px;flex-wrap:wrap";
        const b = (label, fn) => { const btn = document.createElement("button"); btn.className = "mini"; btn.textContent = label; btn.onclick = ev => { ev.stopPropagation(); fn(btn); }; row.appendChild(btn); };
        const settle = (uid, state, label) => {
          frMarkDone(uid, state);
          /* حذف از کش محلی اعلانها + نوسازی بج — کارت فوراً از لیست میرود */
          S._notifs = (S._notifs || []).filter(a => {
            const w = (((a.details || [])[0] || {}).details || [])[0] || {};
            const au = w.user_id || ((((w.avatar || {}).action || {}).target || "").split("/").pop());
            return String(au) !== String(uid);
          });
          notifRefreshBadge();
          toast(label);
        };
        b("پذیرفتن", async () => {
          const r = await api("accept_follow", { user_id: Number(uid) }).catch(e => ({ success: false, error_message: e && e.message || "ناموفق" }));
          if (r.success !== false) { el.remove(); settle(uid, "accepted", "دنبالکننده پذیرفته شد"); }
          else toast(r.error_message || "ناموفق");
        });
        /* رد کردن: endpoint واقعی ignore_follow (reject_follow روی این سرور 404 است — ثبت نشده) */
        b("نادیده گرفتن", async () => {
          const r = await api("ignore_follow", { user_id: Number(uid) }).catch(e => ({ success: false, error_message: e && e.message || "ناموفق" }));
          if (r.success !== false) { el.remove(); settle(uid, "ignored", "نادیده گرفته شد"); }
          else toast(r.error_message || "ناموفق");
        });
        el.appendChild(row);
      }
    }
  }
  return el;
}
/* دستهبندی اعلان برای تبها — فقط روی متن واقعی سرور، بدون حدس */
function notifCat(x) {
  const t = String(x.title || "") + " " + String(((x.details || [])[0] || {}).title || "");
  if (/friend request|added you|follow/i.test(t)) return "follow";
  if (/waved|wave/i.test(t)) return "wave";
  if (/mentioned|اشاره/i.test(t)) return "mention";
  return "all";
}
/* بارگذاری/نوسازی بخشی لیست اعلانها — بدون رندر کل صفحه؛ cat = تب فعال */
async function notifLoadList(box, showSkeleton, cat) {
  if (showSkeleton) box.innerHTML = skeletonCards(4);
  const r = await loadGuard(showSkeleton ? box : null, () => api("get_activities", {}), () => { if (box.isConnected) { box.innerHTML = skeletonCards(4); notifLoadList(box, false, cat); } }).catch(e => netFail(e, true));
  if (!box.isConnected) return;
  const acts = (r.activities || []);
  S._notifs = acts;
  notifSetBadge(notifUnreadCount(acts));
  if (r.success === false) { box.innerHTML = `<div class="note">اعلانها خوانده نشد — ${esc(r.error_message || "")}</div>`; return; }
  const shown = (!cat || cat === "all") ? acts : acts.filter(a => notifCat(a) === cat);
  box.innerHTML = "";
  if (!acts.length) { box.innerHTML = `<div class="note">هنوز اعلانی ندارید — وقتی کسی شما را دنبال کند یا پستتان را پسنداید اینجا میآید</div>`; return; }
  if (!shown.length) {
    const lbl = { follow: "فالو", wave: "موج", mention: "منشن" }[cat] || "";
    box.innerHTML = `<div class="note">در تب «${lbl}» فعلاً اعلانی نیست — همهٔ اعلانها در تب «همه» میآید</div>`;
    return;
  }
  shown.forEach(x => box.appendChild(notifRow(x)));
}
/* مودال شیشهای iOS با انیمیشن فنری — بستهشدن با کشیدن به پایین یا ضربهٔ بیرون */
function notifModal() {
  if (document.getElementById("nt-modal")) return;
  const bg = document.createElement("div"); bg.className = "sheet-bg nt-bg"; bg.id = "nt-modal-bg";
  const m = document.createElement("div"); m.className = "sheet nt-modal"; m.id = "nt-modal";
  m.innerHTML = `
    <div class="nt-grip" id="nt-grip"><span class="nt-grip-bar"></span></div>
    <div class="nt-head"><span class="nt-title">اعلانها</span>
      <button class="mini" id="nt-mark">خوانده شد</button>
      <button class="mini gray" id="nt-refresh">نوسازی</button></div>
    <div class="nt-tabs" id="nt-tabs">
      <button class="nt-tab on" data-c="all">همه</button>
      <button class="nt-tab" data-c="follow">فالو</button>
      <button class="nt-tab" data-c="wave">موج</button>
      <button class="nt-tab" data-c="mention">منشن</button>
    </div>
    <div class="nt-list" id="nt-list">${skeletonCards(4)}</div>`;
  const close = () => {
    if (m.dataset.done) return; m.dataset.done = "1";
    m.style.transition = "transform .26s cubic-bezier(.4,0,1,1), opacity .26s";
    m.style.transform = "translateY(105%)"; m.style.opacity = "0";
    bg.style.opacity = "0";
    setTimeout(() => { m.remove(); bg.remove(); }, 270);
    notifRefreshBadge();
  };
  bg.onclick = close;
  /* کشیدن به پایین برای بستن (روی دستگیره و سربرگ) */
  let sy = 0, dy = 0, dragging = false;
  const dragStart = ev => { dragging = true; sy = (ev.touches ? ev.touches[0].clientY : ev.clientY); dy = 0; m.style.transition = "none"; };
  const dragMove = ev => {
    if (!dragging) return;
    dy = Math.max(0, (ev.touches ? ev.touches[0].clientY : ev.clientY) - sy);
    m.style.transform = `translateY(${dy}px)`;
    m.style.opacity = String(1 - dy / 700);
  };
  const dragEnd = () => {
    if (!dragging) return; dragging = false;
    m.style.transition = "transform .3s cubic-bezier(.34,1.2,.64,1), opacity .3s";
    if (dy > 110) close(); else { m.style.transform = ""; m.style.opacity = ""; }
  };
  const grip = m.querySelector("#nt-grip");
  ["pointerdown", "touchstart"].forEach(e => grip.addEventListener(e, dragStart, { passive: true }));
  grip.addEventListener("pointermove", dragMove, { passive: true });
  grip.addEventListener("pointerup", dragEnd, { passive: true });
  grip.addEventListener("touchmove", dragMove, { passive: true });
  grip.addEventListener("touchend", dragEnd, { passive: true });
  document.body.appendChild(bg); document.body.appendChild(m);
  m.querySelector("#nt-mark").onclick = async () => {
    const r = await api("update_notifications", {});
    if (r.success !== false) { toast("همهٔ اعلانها خواندهشده علامت خوردند"); notifLoadList(m.querySelector("#nt-list"), false, m.querySelector("#nt-tabs .nt-tab.on").dataset.c); }
    else toast(r.error_message || "ناموفق");
  };
  m.querySelector("#nt-refresh").onclick = () => notifLoadList(m.querySelector("#nt-list"), true, m.querySelector("#nt-tabs .nt-tab.on").dataset.c);
  /* تبها: همه/فالو/موج/منشن — فیلتر روی همان یک fetch، بدون درخواست تازه */
  m.querySelectorAll("#nt-tabs .nt-tab").forEach(tb => {
    tb.onclick = () => {
      m.querySelectorAll("#nt-tabs .nt-tab").forEach(x => x.classList.remove("on"));
      tb.classList.add("on");
      notifLoadList(m.querySelector("#nt-list"), false, tb.dataset.c);
    };
  });
  notifLoadList(m.querySelector("#nt-list"), true, "all");
}
async function notificationsScreen() {
  render(topbar("اعلانها") + `<div class="page"><div id="page-loading">${skeletonCards(5)}</div></div>` + tabs("act"));
  wireTabs();
  const page = document.querySelector(".page");
  page.innerHTML = `<button class="btn gray" id="nt-mark">علامتگذاری همهٔ اعلانها خواندهشده</button>
    <div class="sec-h"><span>فعالیتها و درخواستهای دنبال کردن</span></div>
    <div id="nt-list"></div>`;
  document.getElementById("nt-mark").onclick = async () => {
    const r = await api("update_notifications", {});
    toast(r.success !== false ? "اعلانها خواندهشده علامت خوردند" : (r.error_message || "ناموفق"));
    if (r.success !== false) notifLoadList(document.getElementById("nt-list"), false);
  };
  notifLoadList(document.getElementById("nt-list"), true);
}

/* ── آیکنهای هموزن بخش کاوش (stroke یکسان، صفر ایموجی) ── */
const EX_IC = {
  event: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.5h17M8 3v3.5M16 3v3.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M10 8.8v6.4l5.4-3.2z"/></svg>',
  house: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 3.5l8 7V20a1 1 0 0 1-1 1h-4.5v-5.5h-5V21H5a1 1 0 0 1-1-1z"/></svg>',
  invite: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9.5" cy="8.5" r="3.6"/><path d="M3.2 20c1.1-3.6 3.9-5.2 6.3-5.2s5.2 1.6 6.3 5.2"/><path d="M18.5 5.5v6M15.5 8.5h6"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
};
const SEARCH_TYPES = [
  ["UserProfile", "افراد"],
  ["LiveChannel", "اتاقهای زنده"],
  ["SocialClub", "هاوسها"],
  ["Event", "رویدادها"],
  ["Replay", "پخشهای مجدد"],
  ["SegmentTranscription", "نقل سخنها"],
];
/* کاربر پیشنهادی با دلیل (get_followers_to_follow: user_profile + subtitle) */
function suggestedUserRow(u, reason) {
  const p = u.user_profile || u;
  const el = $(`<div class="row-cell">${avatarHtml(p, 40)}<div class="rc-body"><div class="t">${esc(p.name || "")}</div><div class="s">${reason ? esc(reason) + " · " : ""}${esc(p.username || "")}</div></div><span class="fb-slot"></span><button class="mini" data-nav>نمایه</button></div>`);
  appendFollowBtn(el.querySelector(".fb-slot"), p);
  el.querySelector("[data-nav]").onclick = () => profileScreen(p.user_id);
  return el;
}
/* مودال دعوت دوستان به اپ (invite_to_app — endpoint زندهٔ سرور) */
function inviteFriendsModal() {
  const bg = document.createElement("div"); bg.className = "modal-bg";
  const m = document.createElement("div"); m.className = "modal";
  m.innerHTML = `<div class="m-title">دعوت دوستان</div>
    <div class="s" style="text-align:center">نام و شمارهٔ دوستت را بده — از کلابهاوس برایش دعوتنامه میرود.</div>
    <input id="iv-name" placeholder="نام دوست" style="width:100%;margin-top:10px">
    <input id="iv-phone" placeholder="شمارهٔ موبایل با +۹۸" inputmode="tel" style="width:100%;margin-top:8px">
    <div class="m-actions" style="margin-top:12px"><button class="btn gray" id="iv-cancel">انصراف</button><button class="btn" id="iv-send">ارسال دعوت</button></div>`;
  bg.appendChild(m); document.body.appendChild(bg);
  const close = () => { bg.classList.add("out"); m.classList.add("out"); setTimeout(() => bg.remove(), 220); };
  m.querySelector("#iv-cancel").onclick = close;
  bg.onclick = (e) => { if (e.target === bg) close(); };
  m.querySelector("#iv-send").onclick = async () => {
    const name = m.querySelector("#iv-name").value.trim();
    let phone = toEnDigits(m.querySelector("#iv-phone").value.trim()).replace(/\s/g, "");
    if (!name) { toast("نام دوست را بنویس"); return; }
    if (!/^\+\d{8,15}$/.test(phone)) { toast("شماره را با کد کشور و به شکل +98… بنویس"); return; }
    const b = m.querySelector("#iv-send"); b.disabled = true; b.textContent = "در حال ارسال…";
    const r = await api("invite_to_app", { name, phone_number: phone });
    close();
    if (r.success !== false) toast("دعوت برای " + name + " ارسال شد");
    else toast(r.error_message || "ارسال دعوت ناموفق بود");
  };
}
/* ── زیرصفحههای درختی خانه: «همه را ببین» — دقیقاً همان زبان بصری تنظیمات (set-group/set-card/set-row) ── */
/* صبر برای mount صفحه: setSubShell در نخستین فراخوان از shim لِیزِ چانک میگذرد و رندر async است —
   getElementById همزمان null میدهد و زیرصفحه خالی میماند (باغ واقعی: لینک مستقیم از خانه). */
function subWait(id, tries = 40) {
  return new Promise(res => {
    const tick = (n) => { const el = document.getElementById(id); if (el || n <= 0) return res(el); setTimeout(() => tick(n - 1), 50); };
    tick(tries);
  });
}
function setCardShell(ghTitle, innerId) {
  return `<div class="set-group"><div class="set-gh">${esc(ghTitle)}</div><div class="set-card" id="${innerId}"><div class="set-row static"><div class="set-txt"><div class="set-s">بارگذاری…</div></div></div></div></div>`;
}
async function homeLiveAll() {
  setSubShell("اتاقهای زنده", setCardShell("همهٔ اتاقهای زندهٔ همین حالا", "lv-all"), homeScreen);
  const jr = await api("get_recent_channels_speakers?page_size=50", null).catch(e => netFail(e, true));
  const box = await subWait("lv-all");
  if (!box) return;
  const chs = (jr.channels || jr.recent_channels || []).filter(c => c && (c.channel || c.topic));
  if (!chs.length) { box.innerHTML = `<div class="set-row static"><div class="set-txt"><div class="set-s">فعلاً اتاق زندهای ثبت نشده — بعد از دنبال کردن چند نفر همینجا پر میشود</div></div></div>`; return; }
  box.innerHTML = "";
  chs.forEach((ch, i) => {
    box.insertAdjacentHTML("beforeend", setRowHtml("lv-" + i, "mode", "#FF3B30", esc(ch.topic || "اتاق زنده"), esc(`${toFaDigits(ch.num_all ?? (ch.users || []).length)} نفر · میزبان: ${(ch.host_user_profile || {}).name || "نامشخص"}`)));
    const el = document.getElementById("lv-" + i);
    if (el) el.onclick = rowNav(() => roomScreen(ch.channel));
  });
}
async function homeSchedAll() {
  setSubShell("اتاقهای زمانبندیشده", setCardShell("همهٔ رویدادهای زمانبندیشدهٔ هاوسها", "sd-all"), homeScreen);
  const houses = [];
  const seenH = new Set();
  const addHouse = (id, name) => { id = String(id || ""); if (!id || seenH.has(id)) return; seenH.add(id); houses.push({ id, name: (name || "هاوس") }); };
  try { const r = await api("get_user_social_clubs", { user_profile_id: S.uid }, { quiet: true }); (r && r.social_clubs || []).forEach(c => addHouse(c.social_club_id, c.name)); } catch {}
  (typeof PIN_HOUSES !== "undefined" ? PIN_HOUSES : []).forEach(h => addHouse(h.id, h.name));
  const results = await Promise.all(houses.slice(0, 8).map(h => api("get_social_club_events", { social_club_id: h.id, page_size: 30 }, { quiet: true }).then(r => ({ h, r })).catch(e => ({ h, e }))));
  const seenE = new Set();
  const evs = [];
  results.forEach(({ h, r, e }) => {
    if (e || !r || r.success === false) return;
    (r.events || r.items || r.results || []).forEach(ev => {
      if (!ev || !(ev.name || ev.title) || !(ev.time_start_epoch || ev.time_start)) return;
      const key = String(ev.event_id || ev.event_hashid || (ev.name || ev.title || "") + ev.time_start_epoch);
      if (seenE.has(key)) return;
      seenE.add(key);
      const hObj = ev.social_club && ev.social_club.name ? ev.social_club : (ev.club && ev.club.name ? ev.club : null);
      evs.push(Object.assign({ _house: hObj ? hObj.name : h.name }, ev));
    });
  });
  evs.sort((a, b) => Number(a.time_start_epoch || a.time_start || 0) - Number(b.time_start_epoch || b.time_start || 0));
  const box = await subWait("sd-all");
  if (!box) return;
  if (!evs.length) { box.innerHTML = `<div class="set-row static"><div class="set-txt"><div class="set-s">سرور فهرست رویدادهای زمانبندیشده را ارائه نمیدهد یا هنوز رویدادی در هاوسهایت ثبت نشده</div></div></div>`; return; }
  box.innerHTML = "";
  evs.forEach((e, i) => {
    const ts = Number(e.time_start_epoch || e.time_start || 0);
    const when = ts ? Jalali.longTime(ts) : "";
    box.insertAdjacentHTML("beforeend", setRowHtml("sd-" + i, "bell", "#FF9500", esc(e.name || e.title || "رویداد"), esc(`هاوس ${e._house || ""}${when ? " · " + when : ""}`)));
    const el = document.getElementById("sd-" + i);
    if (el) el.onclick = () => eventsScreen();
  });
}
async function homeHousesAll() {
  setSubShell("هاوسها", setCardShell("همهٔ هاوسها — عضویتها و محبوبها", "hs-all"), homeScreen);
  const r = await api("get_user_social_clubs", { user_id: Number(S.uid), page_size: 50, return_members: false }).catch(e => netFail(e, true));
  const box = await subWait("hs-all");
  if (!box) return;
  const cs = (r.social_clubs || r.clubs || []).filter(c => c && (c.name || c.social_club_id));
  const pins = (typeof PIN_HOUSES !== "undefined" ? PIN_HOUSES : []).map(p => ({ social_club_id: p.id, name: p.name }));
  const seen = new Set();
  const all = [];
  cs.concat(pins).forEach(c => { const k = String(c.social_club_id || c.name); if (seen.has(k)) return; seen.add(k); all.push(c); });
  if (!all.length) { box.innerHTML = `<div class="set-row static"><div class="set-txt"><div class="set-s">فعلاً هاوسی برای نمایش نیست — از کاوش، هاوسهای محبوب را ببین و دنبال کن</div></div></div>`; return; }
  box.innerHTML = "";
  all.forEach((cl, i) => {
    box.insertAdjacentHTML("beforeend", setRowHtml("hs-" + i, "list", "#0A84FF", esc(cl.name || "هاوس"), esc(toFaDigits(cl.num_members ?? cl.num_followers ?? 0) + " عضو")));
    const el = document.getElementById("hs-" + i);
    if (el) el.onclick = rowNav(() => clubScreen(String(cl.social_club_id || cl.club_id || cl.slug || cl.name)));
  });
}
async function homeFollowAll() {
  setSubShell("پیشنهاد فالو", setCardShell("همهٔ افراد پیشنهادی و سرشناسان", "fw-all"), homeScreen);
  const [f2f, sg] = await Promise.all([
    api("get_followers_to_follow", { page_size: 40 }).catch(e => netFail(e, true)),
    api("get_suggested_follows_all", {}).catch(e => netFail(e, true)),
  ]);
  const seen = new Set();
  const list = [];
  (f2f.users || []).forEach(x => { const p = x.user_profile || x; const k = String(p.user_id); if (k && !seen.has(k)) { seen.add(k); list.push(p); } });
  (sg.users || []).forEach(u => { const k = String(u.user_id); if (k && !seen.has(k)) { seen.add(k); list.push(u); } });
  const box = await subWait("fw-all");
  if (!box) return;
  if (!list.length) { box.innerHTML = `<div class="set-row static"><div class="set-txt"><div class="set-s">فعلاً پیشنهادی نیست — بعد از اولین فالوها، افراد مرتبط همینجا میآیند</div></div></div>`; return; }
  box.innerHTML = "";
  list.forEach((u, i) => {
    box.insertAdjacentHTML("beforeend", `<div class="set-row" id="fw-${i}" role="button" tabindex="0">${avatarHtml(u, 30)}<div class="set-txt"><div class="set-t">${esc(u.name || "")}</div><div class="set-s">${esc(u.username || "")} · ${toFaDigits(u.num_followers ?? 0)} دنبالکننده</div></div><span class="set-chev">‹</span></div>`);
    const el = document.getElementById("fw-" + i);
    if (el) el.onclick = rowNav(() => profileScreen(u.user_id));
  });
}
/* ── صفحهٔ مخصوص «سرشناسان و پیشنهاد فالو» (topCreatorsAll) — سرچ درونصفحهای (نام/یوزرنیم، سمت کلاینت)،
   فیلترها (همه / پیشنهاد سرور / دنبالشدهها)، مرتبسازی واقعی بر اساس follower_count، اسکرول بیپایان
   صفحات ۲۰تایی از بلاکهای واقعی سرور، شمارندهٔ کل فارسی، کارت استاندارد (آواتار/نام/یوزرنیم/فالوور فارسی/
   بج تایید/دکمهٔ فالو با state واقعی و toggle سیمکشیده به follow/unfollow واقعی)، کلیک کارت → پروفایل،
   حالت خالی صادقانه و اسکلتون سقفدار ── */
const _TCA_PAGE = 20;
const _TCA_SKEL_CAP_MS = 9000;
/* سرشناسان ثابت خانه — همان سه سازندهٔ بخش اصلی (دیتای واقعی ثبتشده، بدون ساخت عدد) */
const TCA_SEED_CREATORS = [
  { uid: "2054031946", name: "Skeptic Tyson", username: "clubskeptic", followers: 19789, photo: "https://d14u0p1qkech25.cloudfront.net/2054031946_6319e84b-0835-4872-bc1c-1370535797cf" },
  { uid: "563650291", name: "جیکوب المستشار", username: "jacobred", followers: 4006, photo: "https://d14u0p1qkech25.cloudfront.net/563650291_adf41201-f76d-4547-8ccd-e30c5d0e0b41" },
  { uid: "42683222", name: "Harry Potter", username: "harrypotterplus", followers: 11586, photo: "https://d14u0p1qkech25.cloudfront.net/42683222_cc859db7-03ec-4fc5-a458-db96e0d08452" },
];
async function topCreatorsAll() {
  render(topbar("سرشناسان و پیشنهاد فالو", "بازگشت", () => homeScreen()) +
    `<div class="page sub-page" id="tca-page">
      <div class="set-card" style="padding:10px 12px">
        <input id="tca-q" type="search" placeholder="جستجوی نام یا یوزرنیم" style="width:100%">
        <div id="tca-chips" style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;align-items:center"></div>
      </div>
      <div class="note" id="tca-count" style="margin:6px 2px">بارگذاری…</div>
      <div id="tca-list"></div>
      <div id="tca-more"></div>
      <div id="tca-skel"></div>
      <div id="tca-sentinel" style="height:34px"></div>
    </div>`);
  const st = window._tcaState = { pool: [], drawn: 0, blockIdx: 0, done: false, busy: false, q: "", filter: "all", sort: "followers", failed: false };
  const list = document.getElementById("tca-list");
  const skelBox = document.getElementById("tca-skel");
  const moreBox = document.getElementById("tca-more");
  const countEl = document.getElementById("tca-count");
  let skelTimer = null;
  const skelShow = () => {
    skelBox.innerHTML = `<div class="note">بارگذاری…</div>` + skeletonCards(4);
    skelTimer = setTimeout(() => { skelTimer = null; if (st.busy) { skelBox.innerHTML = `<div class="note">دریافت از سرور طول کشیده — چند لحظه دیگر دوباره اسکرول کن</div>`; st.busy = false; } }, _TCA_SKEL_CAP_MS);
  };
  const skelHide = () => { if (skelTimer) { clearTimeout(skelTimer); skelTimer = null; } skelBox.innerHTML = ""; };
  const fCount = (u) => (typeof u.num_followers === "number" ? u.num_followers : (typeof u.follower_count === "number" ? u.follower_count : null));
  const seen = new Set();
  const addRow = (u, src) => {
    if (!u || u.user_id == null) return;
    const k = String(u.user_id);
    if (!k || seen.has(k) || Number(k) === Number(S.uid)) return;
    seen.add(k); st.pool.push({ u, src });
  };
  TCA_SEED_CREATORS.forEach(c => addRow({ user_id: Number(c.uid), name: c.name, username: c.username, photo_url: c.photo, num_followers: c.followers }, "creator"));
  /* بلاکهای واقعی سرور به ترتیب — صفحهٔ ۲ f2f پراب میشود؛ اگر سرور همان صفحهٔ اول را بفرستد، صادقانه تمام میشود */
  const tcaBlocks = [
    async () => { const r = await api("get_followers_to_follow", { page_size: _TCA_PAGE, page: 1 }).catch(e => netFail(e, true));
      return ((r && r.users) || []).map(x => ({ u: x.user_profile || x, src: "srv" })); },
    async () => { const r = await api("get_suggested_follows_all", {}).catch(e => netFail(e, true));
      return ((r && (r.users || r.suggestions)) || []).map(x => ({ u: x, src: "srv" })); },
    async () => { const r = await api("get_followers_to_follow", { page_size: _TCA_PAGE, page: 2 }).catch(e => netFail(e, true));
      return ((r && r.users) || []).map(x => ({ u: x.user_profile || x, src: "srv" })); },
  ];
  const visibleRows = () => {
    let rs = st.pool;
    if (st.filter === "srv") rs = rs.filter(r => r.src === "srv");
    if (st.filter === "followed") rs = rs.filter(r => isFollowedUser(r.u));
    if (st.q) {
      const q = st.q.toLowerCase();
      rs = rs.filter(r => ((r.u.name || "") + " " + (r.u.username || "")).toLowerCase().includes(q));
    }
    if (st.sort === "followers") rs = rs.slice().sort((a, b) => (fCount(b.u) ?? -1) - (fCount(a.u) ?? -1));
    if (st.sort === "name") rs = rs.slice().sort((a, b) => String(a.u.name || "").localeCompare(String(b.u.name || ""), "fa"));
    return rs;
  };
  const cardOf = (row) => {
    const u = row.u;
    const fc = fCount(u);
    const un = u.username ? (String(u.username).startsWith("@") ? u.username : "@" + u.username) : "";
    const el = $(`<div class="set-row tca-row" role="button" tabindex="0">
      ${avatarHtml(u, 40)}
      <div style="flex:1;min-width:0">
        <div class="set-t">${esc(u.name || un || "بدون نام")}${u.is_verified ? `<span class="vbadge">تاییدشده</span>` : ""}</div>
        <div class="set-s">${esc(un)}${fc != null ? " · " + toFaDigits(fc) + " دنبالکننده" : ""}</div>
      </div>
      <span class="fb-slot"></span>
      <button class="mini" data-p>پروفایل</button>
    </div>`);
    el.querySelector(".fb-slot").innerHTML = followBtnHtml(u);
    el.querySelector("[data-p]").onclick = (e) => { e.stopPropagation(); navToProfile(Number(u.user_id), topCreatorsAll); };
    el.onclick = rowNav(() => navToProfile(Number(u.user_id), topCreatorsAll));
    return el;
  };
  const drawChips = () => {
    const chips = document.getElementById("tca-chips");
    chips.innerHTML = "";
    const mk = (k, t) => { const c = $(`<button class="snap-chip${st.filter === k ? " on" : ""}" aria-pressed="${st.filter === k}">${t}</button>`); c.onclick = () => { st.filter = k; st.drawn = 0; drawAll(true); }; return c; };
    chips.appendChild(mk("all", "همه"));
    chips.appendChild(mk("srv", "پیشنهاد سرور"));
    chips.appendChild(mk("followed", "دنبالشدهها"));
    const sel = $(`<select class="snap-chip sel" style="max-width:210px"><option value="followers"${st.sort === "followers" ? " selected" : ""}>بیشترین دنبالکننده</option><option value="name"${st.sort === "name" ? " selected" : ""}>بر اساس نام</option></select>`);
    sel.onchange = () => { st.sort = sel.value; drawAll(true); };
    chips.appendChild(sel);
  };
  const drawCount = () => {
    const rs = visibleRows();
    /* شمارندهٔ «مجموع» = کل فهرست شناختهشده، «نمایش» = تعداد رسمشده — هرگز مجموع > نمایش با همین شمارهها اشتباه نشود */
    const shown = st.q ? rs.length : Math.min(rs.length, st.drawn);
    const total = st.q ? rs.length : rs.length;
    const base = `مجموع ${toFaDigits(total)} نفر`;
    countEl.textContent = (st.q ? `${base} — ${toFaDigits(shown)} نتیجهٔ «${st.q}»` : `${base} — نمایش ${toFaDigits(shown)} نفر`)
      + (st.done && !st.q ? "" : " · ادامه با اسکرول");
  };
  const emptyNote = () => {
    if (st.failed) return `<div class="note">فهرست از سرور بارگذاری نشد — با دکمهٔ «دوباره تلاش کن» امتحان مجدد کن</div>`;
    if (st._srvEmpty) return `<div class="note">سرور فعلاً پیشنهاد بیشتری برای تو ندارد — بعد از اولین فالوها و اتاقها، پیشنهادهای واقعی همینجا میآیند</div>`;
    if (st.q) return `<div class="note">نتیجهای برای «${esc(st.q)}» پیدا نشد — نام یا یوزرنیم دیگری امتحان کن</div>`;
    if (st.filter === "srv") return `<div class="note">سرور فعلاً پیشنهادی نفرستاده — بعد از اولین فالوها و اتاقها، پیشنهادها همینجا میآیند</div>`;
    if (st.filter === "followed") return `<div class="note">هنوز کسی را دنبال نکردی — از همین صفحه با دکمهٔ «دنبال» شروع کن</div>`;
    return `<div class="note">فعلاً پیشنهاد تازهای از سرور نیامده — چند لحظه بعد دوباره امتحان کن</div>`;
  };
  /* رندر مجدد لیست (فیلتر/بیشتر) اسکرول صفحه را نگه میدارد — الگوی واحد ممیزی پرش صفحه */
  const _drawAll = (resetWindow) => {
    if (resetWindow) st.drawn = 0;
    const rs = visibleRows();
    st.drawn = Math.max(st.drawn, 0);
    list.innerHTML = "";
    if (!rs.length) { list.innerHTML = emptyNote(); moreBox.innerHTML = ""; drawCount(); drawChips(); return; }
    const n = Math.min(rs.length, st.drawn || _TCA_PAGE);
    rs.slice(0, n).forEach(r => list.appendChild(cardOf(r)));
    st.drawn = n;
    const rest = rs.length - n;
    if (rest > 0) moreBox.innerHTML = `<button class="btn gray" id="tca-morebtn" style="width:100%">نمایش ${toFaDigits(Math.min(rest, _TCA_PAGE))} نفر بعدی (از ${toFaDigits(rest)} نفر باقیمانده)</button>`;
    else if (st.done) moreBox.innerHTML = st.pool.length ? `<div class="note">همهٔ ${toFaDigits(rs.length)} نفر این دسته نمایش داده شد</div>` : "";
    else moreBox.innerHTML = "";
    const mb = document.getElementById("tca-morebtn");
    if (mb) mb.onclick = () => { st.drawn += _TCA_PAGE; drawAll(false); };
    drawCount(); drawChips();
  };
  const drawAll = (resetWindow) => withScroll(document.querySelector(".page"), () => _drawAll(resetWindow));
  /* اسکرول بیپایان: پنجرهٔ ۲۰تایی رندر؛ وقتی پنجره تمام شد بلاک واقعی بعدی از سرور میآید؛
     بلاکی که ردیف تازه نیاورد (سرور page را نادیده میگیرد) = پایان صادقانه فهرست */
  async function loadBlock() {
    if (st.done || st.busy || st.blockIdx >= tcaBlocks.length) { if (st.blockIdx >= tcaBlocks.length) { st.done = true; drawAll(false); } return; }
    st.busy = true;
    if (!st.pool.some(r => r.src === "srv") && st.blockIdx === 0) skelShow();
    else moreBox.innerHTML = `<div class="note">بارگذاری بلاک بعدی از سرور…</div>`;
    const before = st.pool.length;
    let rows = null;
    try {
      rows = await Promise.race([
        tcaBlocks[st.blockIdx](),
        new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 25000)),
      ]) || [];
    } catch (e) { rows = null; }
    skelHide();
    st.busy = false;
    if (rows === null) {
      /* سقف انتظار: upstream پاسخ نداد — یادداشت صادقانه + تلاش دوباره (بدون اسکلتون بیپایان) */
      moreBox.innerHTML = `<button class="btn gray" id="tca-retry" style="width:100%">دوباره تلاش کن</button>`;
      document.getElementById("tca-retry").onclick = () => loadBlock();
      countEl.textContent = "دریافت بلاک از سرور طول کشید — دوباره تلاش کن";
      return;
    }
    moreBox.innerHTML = "";
    if (!Array.isArray(rows) || !rows.length) {
      /* بلاک خالی از سرور = شکست نیست؛ حالت خالی انسانی — نوار خطا فقط برای rows===null (شبکه/تایماوت) */
      st.failed = false;
      st._srvEmpty = st.pool.every(r => r.src === "creator");
      st.done = true;
    }
    else {
      st.failed = false;
      rows.forEach(r => addRow(r.u, r.src));
      if (st.pool.length === before) { st.done = true; /* سرور صفحات بیشتری نمیدهد — صادقانه اعلام میشود */ }
      else st.blockIdx += 1;
    }
    st.drawn = Math.max(st.drawn, Math.min(st.pool.length, st.drawn || _TCA_PAGE));
    drawAll(false);
    if (st.failed && st.pool.length) {
      /* بلاک از سرور نیامد (نه اینکه خالی بود) — صادقانه: تلاش دوباره، نه ادعای پایان فهرست */
      moreBox.innerHTML = `<div class="note">بلاک بعدی از سرور بارگذاری نشد</div><button class="btn gray" id="tca-retry2" style="width:100%">تلاش دوباره</button>`;
      document.getElementById("tca-retry2").onclick = () => { st.done = false; st.failed = false; loadBlock(); };
    } else if (st._srvEmpty && st.done && st.pool.length) {
      /* اکانت بیفالو: سرور بلاکهای پیشنهاد را خالی فرستاد — حالت خالی انسانی + تلاش دوبارهٔ واقعی */
      st._srvEmpty = false;
      moreBox.innerHTML = `<button class="btn gray" id="tca-retry3" style="width:100%">تلاش دوباره</button>`;
      document.getElementById("tca-retry3").onclick = () => { st.done = false; loadBlock(); };
    } else if (st.done && st.pool.length) {
      moreBox.innerHTML = `<div class="note">سرور در مجموع ${toFaDigits(st.pool.length)} نفر را برای این فهرست میفرستد — همه نمایش داده شد</div>`;
    }
  }
  const qIn = document.getElementById("tca-q");
  let qT = null;
  qIn.oninput = () => { clearTimeout(qT); qT = setTimeout(() => { st.q = qIn.value.trim().toLowerCase(); drawAll(true); }, 400); };
  /* ناظر تازه در هر mount — ناظر مشترک با closure قدیمی، رویدادها را به state نسخهٔ قبلی میفرستد */
  if (S._tcaIO) S._tcaIO.disconnect();
  S._tcaIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const rs = visibleRows();
    if (st.drawn < rs.length) { st.drawn += _TCA_PAGE; drawAll(false); }
    else loadBlock();
  }));
  S._tcaIO.observe(document.getElementById("tca-sentinel"));
  /* اسکرول بیپایان با اسکرول سند (محتوای صفحه روی body اسکرول میشود، نه داخل .page) */
  window.addEventListener("scroll", st._onScroll = () => {
    if (st.done || st.busy) return;
    if (!document.getElementById("tca-page") || !document.getElementById("tca-page").isConnected) { window.removeEventListener("scroll", st._onScroll); return; }
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 260) {
      const rs = visibleRows();
      if (st.drawn < rs.length) { st.drawn += _TCA_PAGE; drawAll(false); }
      else loadBlock();
    }
  }, { passive: true });
  drawChips();
  await loadBlock();
}
function searchCatRow(k, x) {
  let t = "", s = "", fn = null, av = "";
  if (k === "user") { t = x.name || ""; s = `${esc(x.username || "")} · ${toFaDigits(x.num_followers ?? 0)} دنبالکننده`; fn = () => profileScreen(x.user_id); av = avatarHtml(x, 30); }
  else if (k === "room") { t = x.topic || "اتاق زنده"; s = `${toFaDigits(x.num_all ?? (x.users || []).length)} نفر · میزبان: ${(x.host_user_profile || {}).name || "نامشخص"}`; fn = () => roomScreen(x.channel); }
  else if (k === "house") { t = x.name || ""; s = x.subtitle || `${toFaDigits(x.num_members ?? x.num_followers ?? 0)} عضو`; av = x.photo_url ? `<img class="set-av" src="${esc(x.photo_url)}" alt="" onerror="this.remove()">` : ""; fn = () => clubScreen(String(x.social_club_id || x.club_id || x.slug || x.name)); }
  else if (k === "replay") { const ch = x.channel || x.replay || x; t = ch.topic || x.title || "ریپلی"; s = ch.duration ? `${toFaDigits(Math.round(ch.duration / 60))} دقیقه` : ""; fn = () => joinReplay(ch); }
  else if (k === "event") { t = x.name || x.title || ""; s = x.time_start ? `زمان: ${Jalali.longTime(x.time_start)}` : ""; }
  else if (k === "tr") { t = "نقل سخن"; s = String(x.text || x.transcript || x).slice(0, 140); }
  const el = $(`<div class="set-row" role="button" tabindex="0">${av}<div class="set-txt"><div class="set-t">${esc(t)}</div>${s ? `<div class="set-s" dir="auto">${esc(s)}</div>` : ""}</div>${fn ? `<span class="set-chev">‹</span>` : ""}</div>`);
  if (fn) el.onclick = fn;
  return el;
}
async function searchCatScreen(k) {
  const sr = S._searchRes || { q: "", cats: [] };
  const c = (sr.cats || []).find(x => x.k === k);
  if (!c) { toast("نتیجهٔ ذخیرهشدهای برای این دسته نیست — دوباره جستجو کن"); return; }
  const q = sr.q || "";
  const back = () => { if (q) S.explorePresetQuery = q; exploreScreen(); };
  setSubShell(c.l, `<div class="set-group"><div class="set-gh">${esc(c.l)} — ${toFaDigits((c.list || []).length)} نتیجه${q ? ` برای «${esc(q)}»` : ""}</div><div class="set-card" id="scat-list"></div></div>`, back);
  const lb = await subWait("scat-list");
  if (!lb) return;
  const list = (c.list || []).slice(0, 40);
  if (!list.length) { lb.innerHTML = `<div class="set-row static"><div class="set-txt"><div class="set-s">نتیجهای در این دسته پیدا نشد</div></div></div>`; return; }
  list.forEach(x => lb.appendChild(searchCatRow(k, x)));
}
async function exploreScreen() {
  S.searchTypes = S.searchTypes || ["UserProfile", "LiveChannel", "SocialClub", "Event", "Replay"];
  render(topbar("کاوش") + `<div class="page snap-flat">
    <div class="ex-search"><input id="q" placeholder="جستجوی افراد، اتاقها، هاوسها…"><button class="btn" id="q-go">جستجو</button></div>
    <div class="row" id="q-types" style="flex-wrap:wrap;gap:6px;margin-top:8px"></div>
    <div id="res"></div>
    <div class="sec-h"><span>اتاقهای زندهٔ الان</span></div><div id="joinrooms">${skeletonCards(3)}</div>
    <div id="pers"></div>
    <div class="sec-h"><span>رویدادهای پیشروی هاوسها</span></div><div id="ex-upcoming">${skeletonCards(2)}</div>
    <div class="sec-h" id="ppl"><span>افراد پیشنهادی</span></div><div id="sug">${skeletonCards(4)}</div>
    <div class="sec-h"><span>گویندههای اخیر اتاقها</span></div><div id="rcs"></div>
    <div class="sec-h" id="hous"><span>هاوسهای محبوب</span></div><div id="hous-box">${skeletonCards(3)}</div>
    <div class="sec-h"><span>دسترسی سریع</span></div>
    <div class="ex-quick">
      <button class="ex-q" id="ex-events">${EX_IC.event}<span>رویدادهای هاوسها</span></button>
      <button class="ex-q" id="ex-replays">${EX_IC.play}<span>ریپلیهای هاوسها</span></button>
      <button class="ex-q" id="ex-myclubs">${EX_IC.house}<span>هاوسهای من</span></button>
      <button class="ex-q" id="ex-invite">${EX_IC.invite}<span>دعوت دوستان</span></button>
    </div>
    <div id="ex-out"></div>
  </div>` + tabs("explore"));
  wireTabs();
  api("me", { return_following_ids: true }).then(r => { const u = r.user_profile || r.me || r; if (u.user_id) { S.me = u; S.uid = String(u.user_id); localStorage.setItem("ch_uid", S.uid); updateTopAvatar(); }
    /* فالواستور را با لیست واقعی دنبالشدههای سرور سینک کن */
    if (Array.isArray(r.following_ids)) { followStore.set = new Set(r.following_ids.map(String)); followStore.persist(); followStore.synced = true; refreshFollowMarks(); }
  }).catch(e => netFail(e, true));
  /* ── فیلتر نوع جستجو ── */
  const typeBox = document.getElementById("q-types");
  const drawTypes = () => {
    typeBox.innerHTML = "";
    SEARCH_TYPES.forEach(([key, label]) => {
      const on = S.searchTypes.includes(key);
      const b = $(`<button class="snap-chip ${on ? "on" : ""}" aria-pressed="${on}">${esc(label)}</button>`);
      b.onclick = () => {
        S.searchTypes = on ? S.searchTypes.filter(k => k !== key) : S.searchTypes.concat([key]);
        if (!S.searchTypes.length) { toast("حداقل یک دسته باید روشن باشد"); return; }
        drawTypes();
      };
      typeBox.appendChild(b);
    });
  };
  drawTypes();
  /* ── جستجو: پاسخ از items[] تایپ‌دار سرور خوانده میشود (fallback: آرایههای قدیمی) ── */
  const searchInput = document.getElementById("q");
  const runSearch = (auto) => { const b = document.getElementById("q-go"); if (b && b.onclick) b.onclick(auto === true ? true : null); };
  searchInput.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); runSearch(true); } });
  /* دبیانس تایپ زندهٔ جستجو: ۴۰۰ms پس از آخرین نویسه، خودکار جستجو میکند — هر نویسه یک درخواست نمیشود */
  let _qDeb = null;
  searchInput.addEventListener("input", () => {
    clearTimeout(_qDeb);
    const v = searchInput.value.trim();
    if (v.length < 2) return;
    _qDeb = setTimeout(() => { if (searchInput.value.trim() === v) runSearch(true); }, 400);
  });
  document.getElementById("q-go").onclick = async (auto) => {
    let q = searchInput.value.trim();
    if (!q) { toast("چه چیزی را جستجو کنم؟"); searchInput.focus(); return; }
    if (q.startsWith("@")) q = q.slice(1).trim();
    if (q.length < 2) { toast("عبارت جستجو کوتاه است — حداقل دو نویسه"); return; }
    const res = document.getElementById("res");
    res.innerHTML = `<div class="card">${skeletonCards(3)}</div>`;
    const r = await searchBg({ query: q, limit_to_object_types: S.searchTypes.slice() }, { quiet: false }).catch(e => netFail(e, true));
    if (r.success === false && r.error_message) { res.innerHTML = `<div class="note">جستجو انجام نشد — ${esc(r.error_message)}</div>`; return; }
    const bk = { UserProfile: [], SocialClub: [], Event: [], LiveChannel: [], Replay: [], SegmentTranscription: [] };
    (r.items || []).forEach(it => {
      if (it.user_profile) bk.UserProfile.push(it.user_profile);
      else if (it.social_club) bk.SocialClub.push(it.social_club);
      else if (it.event) bk.Event.push(it.event);
      else if (it.live_channel || it.channel) bk.LiveChannel.push(it.live_channel || it.channel);
      else if (it.replay) bk.Replay.push(it.replay);
      else if (it.segment_transcription || it.transcription) bk.SegmentTranscription.push(it.segment_transcription || it.transcription);
    });
    let users = bk.UserProfile.length ? bk.UserProfile : (r.users || []);
    if (!users.length) { const su = await api("search_users", { query: q, page_size: 25 }).catch(e => netFail(e, true)); users = su.users || su.profiles || []; }
    users.forEach(u => { if (u.num_followers == null && u.user_id != null) { api("get_profile", { user_id: Number(u.user_id) }).then(p => { const pp = p.user_profile || p; if (pp.num_followers != null) { const cell = res.querySelector(`.row-cell[data-uid="${u.user_id}"] .s`); if (cell) cell.textContent = (pp.username || "") + " · " + toFaDigits(pp.num_followers) + " دنبالکننده"; } }).catch(e => netFail(e, true)); } });
    res.innerHTML = "";
    /* تب نتیجه (اتاق/کاربر/هاوس/ریپلی + رویداد/نقل فقط اگر واقعا نتیجه داشتند) — یک fetch، فیلتر محلی */
    const cats = [
      ["room", "اتاقها", bk.LiveChannel.length ? bk.LiveChannel : (r.channels || r.live_channels || []), ch => {
        const el = $(`<div class="card" style="cursor:pointer"><div class="t">${esc(ch.topic || "")}</div><div class="s">${toFaDigits(ch.num_all ?? (ch.users || []).length)} نفر · ${esc((ch.host_user_profile || {}).name || "")}</div></div>`);
        el.onclick = rowNav(() => roomScreen(ch.channel));
        return el;
      }],
      ["user", "کاربران", users, u => userRow(u)],
      ["house", "هاوسها", bk.SocialClub.length ? bk.SocialClub : (r.social_clubs || r.clubs || []), c => {
        const el = $(`<div class="row-cell">${c.photo_url ? `<img class="rc-av" src="${esc(c.photo_url)}">` : ""}<div class="rc-body"><div class="t">${esc(c.name || "")}</div><div class="s">${esc(c.subtitle || "") || toFaDigits(c.num_members ?? c.num_followers ?? 0) + " عضو"}</div></div><button class="mini">مشاهده</button></div>`);
        el.querySelector(".mini").onclick = () => clubScreen(String(c.social_club_id || c.club_id || c.slug || c.name));
        return el;
      }],
      ["replay", "ریپلیها", bk.Replay.length ? bk.Replay : (r.replays || []), rp => {
        const ch = rp.channel || rp.replay || rp;
        const el = $(`<div class="card" style="cursor:pointer"><div class="t">${esc(ch.topic || rp.title || "ریپلی")}</div><div class="s">${ch.duration ? toFaDigits(Math.round(ch.duration / 60)) + " دقیقه" : ""}</div></div>`);
        el.onclick = rowNav(() => joinReplay(ch));
        return el;
      }],
      ["event", "رویدادها", bk.Event.length ? bk.Event : (r.events || []), e => {
        const el = $(`<div class="card"><div class="t">${esc(e.name || e.title || "")}</div><div class="s">${e.time_start ? "زمان: " + Jalali.longTime(e.time_start) : ""}</div></div>`);
        return el;
      }],
      ["tr", "نقل سخنها", bk.SegmentTranscription.length ? bk.SegmentTranscription : (r.transcriptions || r.segment_transcriptions || []), tr => $(`<div class="card"><div class="s">${esc(String(tr.text || tr.transcript || tr).slice(0, 140))}</div></div>`)],
    ];
    const avail = cats.filter(([k, l, list]) => (list || []).length);
    if (!avail.length) { res.innerHTML = `<div class="note">چیزی برای «${esc(q)}» پیدا نشد — دستهٔ دیگری از فیلترها را روشن کن یا عبارت را عوض کن</div>`; return; }
    /* ناوبری درختی جستجو: هر دسته نتیجه = زیرصفحهٔ کامل با بازگشت به کاوش (همان زبان بصری تنظیمات) */
    S._searchRes = { q, cats: avail.map(([k, l, list]) => ({ k, l, list: list || [] })) };
    res.innerHTML = "";
    const bar = document.createElement("div");
    bar.className = "res-tabs";
    avail.forEach(([k, label, list]) => {
      const b = $(`<button class="res-tab" data-k="${k}">${esc(label)}<span class="res-cnt">${toFaDigits((list || []).length)}</span></button>`);
      b.onclick = () => searchCatScreen(k);
      bar.appendChild(b);
    });
    res.appendChild(bar);
    res.insertAdjacentHTML("beforeend", `<div class="note">برای دیدن نتایج هر دسته، تب آن را باز کن — نتیجهها در صفحهٔ خودشان با دکمهٔ بازگشت نمایش داده میشوند</div>`);
    if (auto === true && avail.length) searchCatScreen(avail[0][0]);
  };
  /* ── اتاقهای زندهٔ الان (GET get_recent_channels_speakers) ── */
  const jr = await api("get_recent_channels_speakers?page_size=30", null).catch(e => netFail(e, true));
  const jchs = (jr.channels || jr.recent_channels || []).filter(c => c && (c.channel || c.topic));
  const jrBox = document.getElementById("joinrooms");
  if (jchs.length) {
    jrBox.innerHTML = "";
    jchs.slice(0, 12).forEach(ch => {
      const el = $(`<div class="card" style="cursor:pointer"><div class="t">${esc(ch.topic || "اتاق")}</div><div class="s">${toFaDigits(ch.num_all ?? (ch.users || []).length)} نفر · میزبان: ${esc((ch.host_user_profile || {}).name || "نامشخص")}</div></div>`);
      el.onclick = rowNav(() => roomScreen(ch.channel));
      jrBox.appendChild(el);
    });
  } else {
    const sugg = (jr.users || []);
    jrBox.innerHTML = "";
    jrBox.appendChild(quickFollowRow(sugg, sugg.length ? "فعلاً اتاق آماده‌ای نیست — برای دیدن اتاقها و گویندهها چند نفر را دنبال کن:" : "فعلاً اتاق آماده‌ای نیست؛ چند لحظه بعد «بهروزرسانی» را بزن یا از جستجوی بالا استفاده کن"));
  }
  document.getElementById("rcs").innerHTML = "";
  (jr.users || []).slice(0, 12).forEach(u => document.getElementById("rcs").appendChild(userRow(u)));
  if (!(jr.users || []).length) document.getElementById("rcs").innerHTML = `<div class="note">فعلاً گویندهای ثبت نشده — بعد از دنبال کردن چند نفر این بخش پر میشود</div>`;
  /* ── شخصیسازی مبتنی بر فالوها: با فالو داشتن، اتاقهای فید ── */
  const pers = document.getElementById("pers");
  const nFollowed = followStore.set.size;
  if (nFollowed > 0) {
    pers.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>مخصوص تو</span></div><div class="note">بر پایهٔ ${toFaDigits(nFollowed)} نفر و هاوسی که دنبال میکنی</div>`);
    const fbox = document.createElement("div"); pers.appendChild(fbox);
    api("get_feed_v3", { next_cursor: "", insert_fresh_content: true, topic_key: "" }).then(fd => {
      const items = (fd.channels || fd.items || []).filter(c => c && (c.channel || c.topic));
      fbox.innerHTML = "";
      if (items.length) items.slice(0, 8).forEach(ch => {
        const el = $(`<div class="card" style="cursor:pointer"><div class="t">${esc(ch.topic || "اتاق")}</div><div class="s">${toFaDigits(ch.num_all ?? 0)} نفر · ${esc((ch.host_user_profile || {}).name || "")}</div></div>`);
        el.onclick = rowNav(() => roomScreen(ch.channel));
        fbox.appendChild(el);
      });
      else fbox.innerHTML = `<div class="note">فید شخصی فعلاً خالی است — هر چه بیشتر دنبال کنی پیشنهادها دقیقتر میشود</div>`;
    }).catch(e => netFail(e, true));
  }
  /* ── رویدادهای پیشروی هاوسها (get_social_club_events — پراب زندهٔ 200) ── */
  api("get_social_club_events", {}).then(ev => {
    const evs = (ev.events || []).filter(e => e && (e.name || e.title));
    const ub = document.getElementById("ex-upcoming");
    ub.innerHTML = "";
    if (evs.length) evs.slice(0, 8).forEach(e => {
      ub.appendChild($(`<div class="card"><div class="t">${esc(e.name || e.title || "")}</div><div class="s">${e.time_start ? Jalali.longTime(e.time_start) : ""}${e.social_club && e.social_club.name ? " · " + esc(e.social_club.name) : ""}</div></div>`));
    });
    else ub.innerHTML = `<div class="note">رویداد پیشروی ثبت نشده — رویدادهای هاوسهایی که عضویت داری از همین بخش پیدا میشوند</div>`;
  }).catch(() => { document.getElementById("ex-upcoming").innerHTML = `<div class="note">رویدادها بارگذاری نشد — چند لحظه بعد دوباره</div>`; });
  /* ── افراد پیشنهادی: get_followers_to_follow (با دلیل) + get_suggested_follows_all، یک بار هر کدام ── */
  const sug = document.getElementById("sug");
  const [f2f, sg] = await Promise.all([
    api("get_followers_to_follow", { page_size: 12 }).catch(e => netFail(e, true)),
    api("get_suggested_follows_all", {}).catch(e => netFail(e, true)),
  ]);
  const seen = new Set(); const sugList = [];
  (f2f.users || []).forEach(x => { const p = x.user_profile || x; const k = String(p.user_id); if (k && !seen.has(k)) { seen.add(k); sugList.push([p, x.subtitle || ""]); } });
  (sg.users || []).forEach(u => { const k = String(u.user_id); if (k && !seen.has(k)) { seen.add(k); sugList.push([u, ""]); } });
  sug.innerHTML = "";
  if (sugList.length) sugList.slice(0, 12).forEach(([u, why]) => sug.appendChild(suggestedUserRow(u, why)));
  else sug.innerHTML = `<div class="note">فعلاً پیشنهادی نیست — بعد از اولین فالوها، افراد مرتبط همینجا میآیند</div>`;
  /* ── هاوسهای محبوب (get_user_social_clubs — زنده) ── */
  const hb = document.getElementById("hous-box");
  api("get_user_social_clubs", { page_size: 20, page: 1, return_members: false }).then(async r => {
    const cs = (r.social_clubs || r.clubs || []).filter(c => c && (c.name || c.social_club_id));
    /* عضویت واقعی خودم — اگر هاوس عضو باشم، «دنبال کردن» جایش «عضو هستی» میآید */
    let myHouses = new Set();
    try {
      const mc = await api("get_user_social_clubs", { user_profile_id: S.uid }, { quiet: true });
      ((mc && mc.social_clubs) || []).forEach(c => myHouses.add(String(c.social_club_id)));
    } catch {}
    hb.innerHTML = "";
    if (cs.length) cs.slice(0, 10).forEach(cl => {
      const rid = String(cl.social_club_id || cl.club_id || "");
      const isMember = rid && myHouses.has(rid);
      const el = $(`<div class="row-cell">${cl.photo_url ? `<img class="rc-av" src="${esc(cl.photo_url)}">` : ""}<div class="rc-body"><div class="t">${esc(cl.name || "")}</div><div class="s">${toFaDigits(cl.num_members ?? 0)} عضو</div></div>${isMember ? `<button class="mini" disabled style="opacity:.55">عضو هستی</button>` : `<button class="mini" data-hf>عضویت</button>`}<button class="mini">مشاهده</button></div>`);
      el.querySelector(".mini:not([data-hf])").onclick = () => clubScreen(String(cl.social_club_id || cl.club_id || cl.name));
      const hf = el.querySelector("[data-hf]");
      if (hf) hf.onclick = (e) => {
        e.stopPropagation();
        joinHouseConfirm(cl.social_club_id || cl.club_id, cl.name, hf);
      };
      hb.appendChild(el);
    });
    else hb.innerHTML = `<div class="note">فعلاً هاوسی برای نمایش نیست — از جستجو با فیلتر «هاوسها» استفاده کن</div>`;
  }).catch(() => { hb.innerHTML = `<div class="note">هاوسها بارگذاری نشد — چند لحظه بعد دوباره</div>`; });
  /* ── دسترسی سریع ── */
  document.getElementById("ex-events").onclick = () => eventsScreen();
  document.getElementById("ex-replays").onclick = () => replaysScreen();
  document.getElementById("ex-myclubs").onclick = () => myClubsScreen();
  document.getElementById("ex-invite").onclick = () => inviteFriendsModal();
  /* ── جستجو با نقلی از صفحهٔ قبل: ?q= ── */
  if (S.explorePresetQuery) { searchInput.value = S.explorePresetQuery; S.explorePresetQuery = null; runSearch(); }
}
/* ── صفحهٔ هاوسهای من (از دسترسی سریع کاوش) ── */
async function myClubsScreen() {
  render(topbar("هاوسهای من", "بازگشت", () => exploreScreen()) + `<div class="page"><div id="page-loading">${skeletonCards(4)}</div></div>`);
  const page = document.querySelector(".page");
  const r = await api("get_user_social_clubs", { user_id: Number(S.uid) }).catch(e => netFail(e, true));
  const cs = r.social_clubs || r.clubs || [];
  page.innerHTML = "";
  if (!cs.length) { page.innerHTML = `<div class="note">هنوز عضو هاوسی نیستی — از کاوش، هاوسهای محبوب را ببین و دنبال کن</div>`; return; }
  cs.forEach(c => {
    const el = $(`<div class="row-cell">${c.photo_url ? `<img class="rc-av" src="${esc(c.photo_url)}">` : ""}<div class="rc-body"><div class="t">${esc(c.name || "")}</div><div class="s">${toFaDigits(c.num_members ?? 0)} عضو</div></div><button class="mini">مشاهده</button></div>`);
    el.querySelector(".mini").onclick = () => clubScreen(String(c.social_club_id || c.club_id || c.name));
    page.appendChild(el);
  });
}

/* ── صفحهٔ رویدادهای هاوسها (get_social_club_events / create_social_club_event) ── */
async function eventsScreen() {
  render(topbar("رویدادهای هاوسها", "بازگشت", () => exploreScreen()) + `<div class="page"><div id="page-loading">${skeletonCards(4)}</div></div>`);
  const page = document.querySelector(".page");
  const cr = await api("get_user_social_clubs", { user_id: Number(S.uid) }).catch(e => netFail(e, true));
  const clubs = cr.social_clubs || [];
  if (!clubs.length) { page.innerHTML = `<div class="note">هاوسی نداری تا رویدادش را دید${cr.success === false ? " — " + esc(cr.error_message || "") : ""}</div>`; return; }
  const opts = clubs.map(c => `<option value="${esc(String(c.social_club_id))}">${esc(c.name || String(c.social_club_id))}</option>`).join("");
  page.innerHTML = `<div class="sec-h"><span>هاوس</span></div>
    <div class="set-card" style="margin:0 0 4px"><select id="ev-club" class="house-select" style="border:none;box-shadow:none;margin:0">${opts}</select></div>
    <div class="sec-h"><span>رویدادها</span></div><div id="ev-list"></div>`;
  const list = document.getElementById("ev-list");
  /* تفکیک نقش: فرم ساخت رویداد فقط وقتی برای هاوس انتخابی دسترسی واقعی هست رندر میشود
     (permissions.can_create_edit_events از پاسخ get_social_club) */
  let evPerm = { isAdmin: false, canEvents: false };
  const checkEvPerm = async () => {
    const cid = String(document.getElementById("ev-club").value); /* شناسهٔ ۱۹رقمی — Number() دقت میبُرد */
    const sc = await api("get_social_club", { social_club_id: cid }).catch(e => netFail(e, true));
    const pm = sc.permissions || {};
    evPerm = { isAdmin: !!(pm.is_club_admin || String((sc.social_club || {}).creator_profile_id) === String(S.uid)), canEvents: !!pm.can_create_edit_events };
    const form = document.getElementById("ev-create-card");
    if (form) form.style.display = evPerm.canEvents ? "" : "none";
    const note = document.getElementById("ev-perm-note");
    if (note) note.textContent = evPerm.canEvents ? "دسترسی ساخت رویداد داری" : "ساخت رویداد فقط برای مدیرها و سازندهٔ هاوس باز است — فرم پنهان شده";
  };
  page.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>ساخت رویداد </span></div>
    <div class="card" id="ev-create-card" style="display:none;flex-direction:column;gap:8px">
      <div class="s">نام رویداد</div><input class="opt" id="ev-name" placeholder="مثلاً جلسهٔ هفتگی">
      <div class="s">تاریخ و ساعت شروع</div><input class="opt" id="ev-time" type="datetime-local">
      <div class="s">توضیح (اختیاری)</div><input class="opt" id="ev-desc" placeholder="توضیح">
      <button class="btn" id="ev-create">ساخت رویداد</button>
    </div>
    <div class="note" id="ev-perm-note"></div>`);
  const wireCreateForm = () => {
    const btn = document.getElementById("ev-create");
    if (!btn) return;
    btn.onclick = async () => {
      const name = document.getElementById("ev-name").value.trim();
      const t = document.getElementById("ev-time").value;
      if (!name || !t) { toast("نام و زمان شروع لازم است"); return; }
      const body = { social_club_id: Number(document.getElementById("ev-club").value), name, time_start_epoch: Math.floor(new Date(t).getTime() / 1000) };
      const d = document.getElementById("ev-desc").value.trim();
      if (d) body.description = d;
      const r = await api("create_social_club_event", body);
      toast(r.success !== false ? "رویداد ساخته شد" : "ساخته نشد — " + (r.error_message || ""));
      if (r.success !== false) load();
    };
  };
  const load = async () => {
    const cid = String(document.getElementById("ev-club").value);
    list.innerHTML = skeletonCards(3);
    const r = await api("get_social_club_events", { social_club_id: cid, page_size: 30 }).catch(e => netFail(e, true));
    const es = r.events || [];
    list.innerHTML = "";
    if (!es.length) { list.innerHTML = `<div class="note">رویدادی برای این هاوس ثبت نشده${r.success === false ? " — " + esc(r.error_message || "") : ""}</div>`; return; }
    es.forEach(e => {
      const el = $(`<div class="card"><div class="t">${esc(e.name || e.title || "رویداد")}</div><div class="s">${e.time_start_epoch ? Jalali.longTime(e.time_start_epoch) : (e.time_start ? Jalali.longTime(e.time_start) : "")}</div></div>`);
      const row = document.createElement("div");
      row.style.cssText = "display:flex;gap:6px;margin-top:6px;flex-wrap:wrap";
      const b = (label, fn, gray) => { const btn = document.createElement("button"); btn.className = "mini"; btn.textContent = label; if (gray) btn.style.opacity = ".7"; btn.onclick = fn; row.appendChild(btn); };
      b("حاضرم ", async () => { const rr = await api("rsvp_social_club_event", { event_id: e.event_id, status: "going" }); toast(rr.success !== false ? "ثبت شد" : (rr.error_message || "ناموفق")); });
      const rb = document.createElement("button"); rb.className = "mini"; rb.textContent = "فهرست حاضران";
      rb.onclick = async () => { const rr = await api("get_social_club_event_rsvp_list", { social_club_id: cid, event_id: e.event_id }).catch(e => netFail(e, true)); const us = rr.users || rr.rsvps || []; toast(us.length ? toFaDigits(us.length) + " نفر ثبتنام کردهاند" : "کسی ثبتنام نکرده" + (rr.success === false ? " — " + (rr.error_message || "") : "")); };
      row.appendChild(rb);
      el.appendChild(row);
      list.appendChild(el);
    });
  };
  document.getElementById("ev-club").onchange = () => { load(); checkEvPerm(); };
  load();
  checkEvPerm();
  wireCreateForm();
}
/* ── صفحهٔ ریپلیهای هاوسها (get_replays با social_club_id + get_channel_replayers) ── */
async function replaysScreen() {
  render(topbar("ریپلیهای هاوسها", "بازگشت", () => exploreScreen()) + `<div class="page"><div id="page-loading">${skeletonCards(4)}</div></div>`);
  const page = document.querySelector(".page");
  const cr = await api("get_user_social_clubs", { user_id: Number(S.uid) }).catch(e => netFail(e, true));
  const clubs = cr.social_clubs || [];
  if (!clubs.length) { page.innerHTML = `<div class="note">هاوسی نداری تا ریپلیاش را دید${cr.success === false ? " — " + esc(cr.error_message || "") : ""}</div>`; return; }
  const opts = clubs.map(c => `<option value="${esc(String(c.social_club_id))}">${esc(c.name || String(c.social_club_id))}</option>`).join("");
  page.innerHTML = `<div class="sec-h"><span>هاوس</span></div>
    <div class="set-card" style="margin:0 0 4px"><select id="rp-club" class="house-select" style="border:none;box-shadow:none;margin:0">${opts}</select></div>
    <div class="sec-h"><span>ریپلیها</span></div><div id="rp-list"></div>`;
  const list = document.getElementById("rp-list");
  const load = async () => {
    const selNow = document.getElementById("rp-club");
    if (!selNow) return;
    const cid = String(selNow.value); /* شناسهٔ هاوس تا ۱۹ رقم است — Number() دقت را میبُرد و سرور فهرست خالی 200 میدهد */
    list.innerHTML = skeletonCards(3);
    const r = await api("get_replays?social_club_id=" + cid + "&page=1&page_size=30", null).catch(e => netFail(e, true));
    const rs = r.replays || [];
    list.innerHTML = "";
    if (!rs.length) { list.innerHTML = `<div class="note">ریپلیای برای این هاوس نبود${r.success === false ? " — " + esc(r.error_message || "") : ""}</div>`; return; }
    rs.forEach(rp => {
      const ch = rp.channel || rp.replay || rp;
      const el = replayCard(rp);
      if (!el || typeof el.appendChild !== "function" || !list.isConnected) return; /* کارت نامعتبر یا ناوبری وسط لود */
      const row = document.createElement("div");
      row.className = "rp-acts";
      const rb = document.createElement("button"); rb.className = "rp-replayers";
      rb.innerHTML = `بازپخشکنندهها<span class="rp-cnt" hidden></span>`;
      const setCnt = (us) => { const b = rb.querySelector(".rp-cnt"); b.hidden = !us.length; b.textContent = toFaDigits(us.length); };
      api("get_channel_replayers?channel=" + encodeURIComponent(ch.channel), null).catch(e => netFail(e, true)).then(rr => setCnt(rr.user_profiles || rr.replayers || []));
      rb.onclick = async (e) => {
        e.stopPropagation();
        const rr = await api("get_channel_replayers?channel=" + encodeURIComponent(ch.channel), null).catch(e => netFail(e, true));
        const us = rr.user_profiles || rr.replayers || [];
        setCnt(us);
        replayersSheet(ch.channel);
      };
      const sb = document.createElement("button"); sb.className = "rp-replayers"; sb.textContent = "اشتراکگذاری";
      sb.onclick = (e) => { e.stopPropagation(); replayShare(ch.channel); };
      row.appendChild(sb);
      el.appendChild(row);
      list.appendChild(el);
    });
  };
  const rpSel = document.getElementById("rp-club");
  if (!rpSel) return; /* صفحه در فاصلهٔ لود جایگزین شده — بدون onchange روی عنصر نال */
  rpSel.onchange = load;
  load();
}
async function topicScreen(topic) {
  if (!topic) return exploreScreen();
  render(topbar("تاپیک: " + topic, "بازگشت", () => exploreScreen()) + `<div class="page"><div id="page-loading">${skeletonCards(5)}</div></div>`);
  const page = document.querySelector(".page");
  /* قرارداد واقعی: تاپیک در API فعلی فقط رشتهٔ متن است؛ get_topic، get_all_topics،
     get_users_for_topic، get_clubs_for_topic و subscribe_to_topic همگی ۴۰۴ میدهند.
     محتوای مرتبط با جستجو روی همان متن تاپیک پیدا میشود. */
  const [us, cs, chs] = await Promise.all([
    searchBg({ query: topic, limit_to_object_types: ["UserProfile"] }).catch(e => netFail(e, true)),
    searchBg({ query: topic, limit_to_object_types: ["SocialClub"] }).catch(e => netFail(e, true)),
    searchBg({ query: topic, limit_to_object_types: ["LiveChannel"] }).catch(e => netFail(e, true)),
  ]);
  const users = (us.items || []).map(x => x.user_profile || x).filter(u => u.user_id);
  const clubs = (cs.items || []).map(x => x.social_club || x).filter(c => c.social_club_id || c.name);
  const chans = (chs.items || []).map(x => x.channel || x).filter(c => c.channel);
  page.innerHTML = `<div class="card"><div class="t">${esc(topic)}</div><div class="s">تاپیک در API فعلی فقط برچسب متنی اتاقهاست؛ دنبال کردن تاپیک در سرور پشتیبانی نمیشود (subscribe_to_topic پاسخ ۴۰۴ میدهد) و اینجا صادقانه نشان داده میشود</div></div>
    <div class="sec-h"><span>اتاقهای مرتبط — ${toFaDigits(chans.length)}</span></div><div id="tp-chans"></div>
    <div class="sec-h"><span>افراد مرتبط — ${toFaDigits(users.length)}</span></div><div id="tp-users"></div>
    <div class="sec-h"><span>هاوسهای مرتبط — ${toFaDigits(clubs.length)}</span></div><div id="tp-clubs"></div>`;
  const cb = document.getElementById("tp-chans");
  if (!chans.length) cb.innerHTML = `<div class="note">اتاق مرتبطی پیدا نشد${chs.success === false && faSrvErr(chs.error_message) ? " — " + esc(faSrvErr(chs.error_message)) : ""}</div>`;
  else chans.slice(0, 15).forEach(c => {
    const el = $(`<div class="card" style="cursor:pointer"><div class="t">${esc(c.topic || "اتاق")}</div><div class="s">${c.channel ? "کد: " + esc(c.channel) : ""}</div></div>`);
    el.onclick = rowNav(() => roomScreen(String(c.channel)));
    cb.appendChild(el);
  });
  const ub = document.getElementById("tp-users");
  if (!users.length) ub.innerHTML = `<div class="note">کسی پیدا نشد${us.success === false && faSrvErr(us.error_message) ? " — " + esc(faSrvErr(us.error_message)) : ""}</div>`;
  else users.slice(0, 25).forEach(u => ub.appendChild(userRow(u)));
  const clb = document.getElementById("tp-clubs");
  if (!clubs.length) clb.innerHTML = `<div class="note">هاوسی پیدا نشد${cs.success === false && faSrvErr(cs.error_message) ? " — " + esc(faSrvErr(cs.error_message)) : ""}</div>`;
  else clubs.slice(0, 25).forEach(c => {
    const el = $(`<div class="row-cell clickable"><div class="rc-body"><div class="t">${esc(c.name || "")}</div><div class="s">${toFaDigits(c.num_members ?? 0)} عضو</div></div><button class="mini">مشاهده</button></div>`);
    el.onclick = rowNav(() => clubScreen(String(c.social_club_id || c.club_id || c.slug || c.name)));
    clb.appendChild(el);
  });
}
function userRow(u) {
  const el = $(`<div class="row-cell" data-uid="${esc(u.user_id)}">${avatarHtml(u, 40)}<div class="rc-body"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username || "")} · ${toFaDigits(u.num_followers ?? 0)} دنبالکننده</div></div><span class="fb-slot"></span><button class="mini" data-nav>نمایه</button></div>`);
  appendFollowBtn(el.querySelector(".fb-slot"), u);
  el.querySelector("[data-nav]").onclick = () => profileScreen(u.user_id);
  return el;
}
const quickFollowRow = (users, note) => {
  const wrap = document.createElement("div");
  if (note) wrap.insertAdjacentHTML("beforeend", `<div class="note">${esc(note)}</div>`);
  const row = document.createElement("div"); row.style.cssText = "display:flex;flex-wrap:wrap;gap:6px";
  (users || []).slice(0, 10).forEach(u => { appendFollowBtn(row, u); });
  wrap.appendChild(row);
  return wrap;
};

/* ── چتها — پاریتی کامل بکچنل/DM با قراردادهای زندهٔ سرور (سند: /workspace/backchannel-dm-audit.md) ── */
function dmTime(iso) {
  if (!iso) return "—";
  try {
    const d = new Date(iso), now = new Date();
    if (isNaN(d.getTime())) return "—";
    const diff = (now - d) / 1000;
    if (diff < 60) return "همین حالا";
    if (diff < 3600) return toFaDigits(Math.floor(diff / 60)) + " دقیقه پیش";
    if (diff < 86400 && d.getDate() === now.getDate()) return Jalali.time(d);
    if (diff < 172800) return "دیروز";
    return Jalali.long(d);
  } catch (e) { return ""; }
}
function convAvatar(c, size) {
  const ph = (c.social_club || {}).photo_url || (c.creator_user_profile || {}).photo_url || "";
  const nm = c.title || (c.creator_user_profile || {}).name || "گفتگو";
  if (ph) return `<img class="conv-av" src="${esc(ph)}" style="width:${size}px;height:${size}px">`;
  return `<div class="conv-av conv-av-glyph" style="width:${size}px;height:${size}px">${esc(nm[0] || "?")}</div>`;
}
function convTitleOf(c) {
  return c.title || (c.creator_user_profile || {}).name || (c.social_club || {}).name || "گفتگو";
}
function dmConvCard(c, isReq) {
  const cid = c.conversation_id || c.chat_id;
  const others = (c.users || []).filter(u => String(u.user_id) !== String(S.uid));
  const title = convTitleOf(c);
  /* پیشنمایش آخرین پیام: نوع واقعی از payload (صوتی/عکس) وگرنه متن */
  const pv = c.preview_segment || {};
  const pvType = pv.type || c.preview_type || "";
  let preview = faPlaceholder(c.preview_segment_text || c.summary || pv.text || "");
  if (!preview && (pvType === "audio" || pv.segment_audio_url)) preview = "پیام صوتی";
  else if (!preview && (pvType === "photo" || pv.photo_url)) preview = "عکس";
  if (!preview) preview = "هنوز پیامی نیست";
  const unread = !!(c.has_new_segments || (c.has_new_segments === undefined && isReq));
  const unCount = Number(c.unread_count || c.num_unread_segments || 0);
  const el = $(`<div class="conv-row ${isReq ? "conv-req" : ""} ${unread && !isReq ? "conv-unread" : ""}">
    ${convAvatar(c, 48)}${unread && !isReq ? `<span class="unread-dot conv-dot-abs"></span>` : ""}
    <div class="conv-mid">
      <div class="conv-top"><span class="t">${esc(title)}</span><span class="conv-time">${dmTime(c.time_content_updated || c.time_created)}</span></div>
      <div class="conv-sub"><span class="s">${esc(String(preview).slice(0, 90))}</span>${unread && !isReq ? `<span class="unread-badge">${toFaDigits(unCount || 1)}</span>` : ""}</div>
    </div></div>`);
  el.onclick = () => openDmConversation(c);
  if (isReq) {
    const acts = $(`<div class="conv-req-acts"></div>`);
    const b1 = $(`<button class="mini">پذیرفتن</button>`);
    b1.onclick = async ev => { ev.stopPropagation(); b1.disabled = true;
      const r = await api("accept_dm_conversation_request", { conversation_id: cid }).catch(e => netFail(e, true));
      toast(r.success !== false ? "درخواست پذیرفته شد" : (r.error_message || "ناموفق"));
      if (r.success !== false) { el.classList.add("out"); setTimeout(() => el.remove(), 220); if (window._chatsRefresh) window._chatsRefresh(); } };
    const b2 = $(`<button class="mini gray">رد کردن</button>`);
    b2.onclick = async ev => { ev.stopPropagation(); b2.disabled = true;
      const r = await api("hide_dm_conversation_request", { conversation_id: cid, hide: true }).catch(e => netFail(e, true));
      toast(r.success !== false ? "درخواست رد شد" : (r.error_message || "ناموفق"));
      if (r.success !== false) { el.classList.add("out"); setTimeout(() => el.remove(), 220); if (window._chatsRefresh) window._chatsRefresh(); } };
    acts.appendChild(b1); acts.appendChild(b2); el.appendChild(acts);
  }
  return el;
}
/* شیت گفتگو — حبابها با آواتار/نقش، پیام صوتی (VM)، عکس، واکنش، حذف، نخوانده — همه با قرارداد واقعی سرور */
async function openDmConversation(c) {
  const cid = c.conversation_id || c.chat_id;
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet chat-sheet dm-sheet";
  const title = convTitleOf(c);
  const sub = (c.social_club || {}).name ? "هاوس · " + (c.social_club || {}).name : (c.target_type === "public" ? "گفتگوی عمومی" : "گفتگوی خصوصی");
  const canReply = !c.permissions || c.permissions.can_reply !== false;
  sh.innerHTML = `
    <div class="chat-sheet-grip"></div>
    <div class="dm-head">${convAvatar(c, 46)}
      <div class="dm-head-mid"><div class="t">${esc(title)}</div><div class="s">${esc(sub)}</div></div>
      <span class="live-dot" title="زنده"></span></div>
    <div id="dm-segs" class="sheet-msgs">${loadHint()}<div class="skel-line w80"></div><div class="skel-line w60"></div><div class="skel-line w80"></div></div>
    ${canReply ? `<div id="dm-qr" class="qr-chips"></div><div class="chat-bar dm-bar"><button class="mic-btn" id="dm-mic" aria-label="پیام صوتی"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/></svg></button><input id="dm-in" placeholder="پیام…"><button class="send-btn" id="dm-go" aria-label="ارسال">↑</button></div>`
               : `<div class="note" style="padding:8px 0">سرور اجازهٔ پاسخ در این گفتگو را نداده است</div>`}`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  const close = () => { if (sh.dataset.timer) { clearInterval(sh.dataset.timer); } bg.remove(); sh.remove(); };
  bg.onclick = close;
  let segs = [];
  let lastCount = 0;
  const drawSegs = (animateLast) => {
    const box = document.getElementById("dm-segs"); if (!box) return;
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 120 || lastCount === 0;
    if (!segs.length) { box.innerHTML = `<div class="note dm-empty">هنوز پیامی نیست — اولین پیام را بفرست</div>`; lastCount = 0; return; }
    box.innerHTML = segs.map((s, i) => {
      const mine = String((s.creator_user_profile || {}).user_id) === String(S.uid);
      const u = s.creator_user_profile || {};
      const isLast = animateLast && i === segs.length - 1;
      const txt = faPlaceholder(s.user_text || "") || "";
      const photo = s.photo_url || s.full_size_photo_url || "";
      const audio = s.segment_audio_url || "";
      const reacts = (s.reactions || []);
      let inner = "";
      if (txt) inner += `<div class="bub-txt">${esc(txt)}</div>`;
      if (photo) inner += `<img class="bub-photo" src="${esc(photo)}" alt="عکس">`;
      if (audio && !txt) inner += `<div class="vm2" data-sid="${esc(s.segment_id)}" data-url="${esc(audio)}" data-dur="${Math.round((s.duration || 0) / 1000)}"><button class="vm2-btn" aria-label="پخش">${ic_play}</button><div class="vm2-wave">${Array.from({ length: 34 }, () => `<i></i>`).join("")}</div><div class="vm2-meta"><button class="vm2-rate" aria-label="سرعت پخش">۱×</button><span class="vm2-time">۰:${toFaDigits(String(Math.round((s.duration || 0) / 1000)).padStart(2, "0"))}</span></div></div>`;
      if (reacts.length) inner += `<div class="bub-reacts">${reacts.map(r => { const e = r.emoji || "❤️"; const g = e === "❤️" ? `<span class="rchip-ic">${ic_heart}</span>` : esc(e); return `<span class="rchip">${g}${r.count ? " " + toFaDigits(r.count) : ""}</span>`; }).join("")}</div>`;
      const canDel = (s.permissions || {}).can_delete === true && mine;
      const rxOpts = ["❤️", "👏", ...reacts.map(r => r.emoji).filter(e => e && e !== "❤️" && e !== "👏")].filter((v, i, a) => a.indexOf(v) === i);
      return `<div class="dm-row ${mine ? "mine" : ""} ${isLast ? "msg-new" : ""}">
        ${mine ? "" : avatarHtml(u, 26)}
        <div class="msg ${mine ? "mine" : ""}">
          ${mine ? "" : `<div class="who">${esc(u.name || "")}</div>`}
          ${inner}
          ${canDel ? `<button class="mdel btn sm" data-sid="${esc(s.segment_id)}">حذف</button>` : ""}
        </div>
        <button class="bub-react" data-sid="${esc(s.segment_id)}" data-opts="${esc(rxOpts.join("|"))}" aria-label="واکنش">${ic_heart}</button>
      </div>`;
    }).join("");
    if (nearBottom) box.scrollTop = box.scrollHeight;
    wireSegs();
    lastCount = segs.length;
  };
  const wireSegs = () => {
    const box = document.getElementById("dm-segs"); if (!box) return;
    /* پخشکنندهٔ پیام صوتی: waveform حین پخش + سرعت ۱/۱٫۵/۲ — موج واقعی از decodeAudioData، فالبک میلهٔ پیشرفت */
    box.querySelectorAll(".vm2").forEach(b => {
      if (b.dataset.wired) return; b.dataset.wired = "1";
      const au = new Audio(b.dataset.url); au.preload = "none"; b._au = au;
      const bars = [...b.querySelectorAll(".vm2-wave i")];
      const tEl = b.querySelector(".vm2-time"); const btn = b.querySelector(".vm2-btn"); const rateBtn = b.querySelector(".vm2-rate");
      const dur = Number(b.dataset.dur) || 0;
      const alive = () => b.isConnected;
      const fill = () => {
        if (!alive()) return;
        const p = au.duration ? au.currentTime / au.duration : (dur ? au.currentTime / dur : 0);
        const n = Math.round(p * bars.length);
        bars.forEach((el, i) => el.classList.toggle("on", i < n));
        const t = Math.floor(au.currentTime || 0);
        tEl.textContent = `${toFaDigits(Math.floor(t / 60))}:${toFaDigits(String(t % 60).padStart(2, "0"))}`;
      };
      const stopUi = () => { if (!alive()) return; btn.innerHTML = ic_play; bars.forEach(el => el.classList.remove("pulse")); };
      btn.onclick = () => {
        if (!alive()) return;
        if (!au.paused) { au.pause(); btn.innerHTML = ic_play; bars.forEach(el => el.classList.remove("pulse")); return; }
        au.play().catch(() => toast("پخش صدا در مرورگر بسته شد — دوباره لمس کن"));
        btn.innerHTML = ic_pause; bars.forEach(el => el.classList.add("pulse"));
        api("mark_conversation_segment_listened", { conversation_id: cid, segment_id: b.dataset.sid }).catch(e => netFail(e, true));
      };
      rateBtn.onclick = () => {
        if (!alive()) return;
        const seq = [1, 1.5, 2]; const cur = seq.indexOf(au.playbackRate) === -1 ? 0 : seq.indexOf(au.playbackRate);
        const nx = seq[(cur + 1) % seq.length]; au.playbackRate = nx;
        rateBtn.textContent = nx === 1.5 ? "۱٫۵×" : (toFaDigits(nx) + "×");
      };
      au.ontimeupdate = fill; au.onended = () => { if (alive()) { fill(); au.currentTime = 0; } stopUi(); };
      au.onpause = () => { stopUi(); };
      /* موج واقعی: یکبار decode — شکست (CORS) میلههای ثابت پیشرفت را نگه میدارد؛ دیتای جعلی ساخته نمیشود */
      fetch(b.dataset.url, { mode: "cors" }).then(r => r.ok ? r.arrayBuffer() : Promise.reject(0)).then(buf => {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return Promise.reject(0);
        return new AC().decodeAudioData(buf).then(ab => {
          const ch = (ab.getChannelData(0) || []).length; if (!ch) return;
          const step = Math.max(1, Math.floor(ab.length / bars.length));
          const mx = Math.max(...Array.from({ length: bars.length }, (_, i) => {
            let m2 = 0; const d = ab.getChannelData(0); for (let j = i * step; j < Math.min((i + 1) * step, d.length); j += 16) m2 = Math.max(m2, Math.abs(d[j])); return m2;
          })) || 1;
          bars.forEach((el, i) => {
            let m2 = 0; const d = ab.getChannelData(0); for (let j = i * step; j < Math.min((i + 1) * step, d.length); j += 16) m2 = Math.max(m2, Math.abs(d[j]));
            el.style.height = Math.max(12, Math.round((m2 / mx) * 100)) + "%"; el.classList.add("real");
          });
        });
      }).catch(e => { if (typeof diag === "function") diag("waveform " + e); });
    });
    box.querySelectorAll(".bub-react").forEach(b => {
      b.onclick = async ev => {
        ev.stopPropagation();
        const opts = (b.dataset.opts || "❤️|👏").split("|").filter(Boolean);
        const pk = document.createElement("div"); pk.className = "rx-picker";
        pk.innerHTML = opts.map(o => `<button class="rx-opt" data-e="${esc(o)}">${o === "❤️" ? `<span class="rchip-ic">${ic_heart}</span>` : esc(o)}</button>`).join("");
        document.body.appendChild(pk);
        const r0 = ev.currentTarget.getBoundingClientRect ? ev.currentTarget.getBoundingClientRect() : b.getBoundingClientRect();
        pk.style.top = Math.max(8, r0.top - 46) + "px";
        pk.style.left = Math.min(window.innerWidth - 130, Math.max(8, r0.left - 40)) + "px";
        const closePk = () => { pk.remove(); document.removeEventListener("click", closePk, true); };
        setTimeout(() => document.addEventListener("click", closePk, true), 0);
        pk.querySelectorAll(".rx-opt").forEach(ob => {
          ob.onclick = async e2 => {
            e2.stopPropagation(); closePk();
            const r = await api("send_conversation_emoji_reaction", { conversation_id: cid, segment_id: b.dataset.sid, emoji: ob.dataset.e }).catch(x => netFail(x, true));
            if (r.success !== false) loadSegs(); else toast(r.error_message || "واکنش ثبت نشد");
          };
        });
      };
    });
    box.querySelectorAll(".mdel").forEach(b => {
      b.onclick = async () => {
        const r = await api("delete_conversation_segment", { conversation_id: cid, segment_id: b.dataset.sid }).catch(e => netFail(e, true));
        toast(r.success !== false ? "حذف شد" : (r.error_message || "حذف نشد")); if (r.success !== false) loadSegs();
      };
    });
  };
  const loadSegs = async (anim) => {
    if (loadSegs._busy) return; /* گارد busy — رفرشهای ۴ ثانیهای همپوشانی ندارند */
    loadSegs._busy = true;
    try {
      const box0 = document.getElementById("dm-segs");
      const first = !!(box0 && box0.querySelector(".load-hint"));
      const r = await loadGuard(first ? box0 : null, () => api("get_conversation", { conversation_id: cid, limit: 40 }), () => { loadSegs._busy = false; loadSegs(false); }).catch(e => netFail(e, true));
      if (r && r.segments) { segs = r.segments.slice(); drawSegs(anim); }
      else if (!segs.length) { const box = document.getElementById("dm-segs"); if (box) box.innerHTML = `<div class="note dm-empty">گفتگو بارگذاری نشد — چند لحظه بعد دوباره باز کن</div>`; }
    } finally { loadSegs._busy = false; }
  };
  await loadSegs(false);
  /* علامت خواندهشده + تایمر زندهٔ ۴ ثانیهای — با بسته شدن شیت قطع میشود */
  api("mark_conversation_as_read", { conversation_id: cid }).catch(e => netFail(e, true));
  const tmr = setInterval(() => {
    if (!document.getElementById("dm-segs")) { clearInterval(tmr); return; }
    loadSegs(true);
  }, 4000);
  sh.dataset.timer = tmr;
  if (canReply) {
    /* پاسخهای سریع قابل شخصیسازی — ذخیره در localStorage، ویرایش با مودال iOS */
    const qr = document.getElementById("dm-qr");
    const qrGet = () => { try { return JSON.parse(localStorage.getItem("ch_qr")) || ["سلام!", "اینجا هستم", "به اتاق میآی؟"]; } catch (e) { return ["سلام!", "اینجا هستم", "به اتاق میآی؟"]; } };
    const qrDraw = () => {
      if (!qr) return;
      qr.innerHTML = qrGet().map(q => `<button class="qr-chip" data-q="${esc(q)}">${esc(q)}</button>`).join("") + `<button class="qr-chip qr-edit">ویرایش</button>`;
      qr.querySelectorAll(".qr-chip[data-q]").forEach(cb => { cb.onclick = () => sendText(cb.dataset.q); });
      qr.querySelector(".qr-edit").onclick = () => uiAsk("پاسخهای سریع (با ویرگول جدا کن)", txt => {
        const arr = txt.split(/[,،]/).map(x => x.trim()).filter(Boolean).slice(0, 6);
        if (arr.length) { try { localStorage.setItem("ch_qr", JSON.stringify(arr)); } catch (e) {} }
        qrDraw();
      });
    };
    qrDraw();
    const sendText = async (t0) => {
      const inp = document.getElementById("dm-in");
      const t = (t0 !== undefined ? t0 : (inp ? inp.value.trim() : ""));
      if (!t) return;
      if (inp) inp.value = "";
      const r = await api("add_conversation_segment", {
        conversation_id: cid,
        segment_batch_id: crypto.randomUUID(),
        client_segment_id: crypto.randomUUID(),
        duration: 500, segment_batch_index: 0, user_text: t
      }).catch(e => netFail(e, true));
      if (r.success !== false) { await loadSegs(true); api("mark_conversation_as_read", { conversation_id: cid }).catch(e => netFail(e, true)); }
      else { if (inp && t0 === undefined) inp.value = t; toast("ارسال نشد: " + (r.error_message || "")); }
    };
    document.getElementById("dm-go").onclick = () => sendText();
    document.getElementById("dm-in").addEventListener("keydown", e => { if (e.key === "Enter") sendText(); });
    /* پیام صوتی: ضبط با MediaRecorder و ارسال واقعی با audio_file به add_conversation_segment
       (قرارداد مرجع: multipart با segment_batch_id/client_segment_id/duration؛ اگر سرور گیت «rolling out» داد پیام صادقانه) */
    const mic = document.getElementById("dm-mic");
    let rec = null; let recTmr = null; let recT0 = 0;
    mic.onclick = async () => {
      if (rec) { rec.stop(); return; }
      if (!navigator.mediaDevices || !window.MediaRecorder) return toast("مرورگر ضبط صدا را پشتیبانی نمیکند");
      let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { return toast("دسترسی میکروفون داده نشد"); }
      const mime = MediaRecorder.isTypeSupported("audio/mp4") ? "audio/mp4" : (MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "");
      rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks = []; rec.ondataavailable = e => chunks.push(e.data);
      recT0 = Date.now();
      mic.classList.add("rec-on");
      recTmr = setInterval(() => { const s = Math.floor((Date.now() - recT0) / 1000); mic.title = "ضبط " + s + " ثانیه"; }, 500);
      rec.onstop = () => {
        clearInterval(recTmr); mic.classList.remove("rec-on"); stream.getTracks().forEach(t => t.stop());
        const dur = Math.max(500, Date.now() - recT0); rec = null;
        const ext = mime === "audio/mp4" ? "m4a" : "webm";
        const fd = new FormData();
        fd.append("conversation_id", cid);
        fd.append("segment_batch_id", crypto.randomUUID());
        fd.append("client_segment_id", crypto.randomUUID());
        fd.append("duration", String(dur));
        fd.append("segment_batch_index", "0");
        fd.append("audio_file", new Blob(chunks, { type: mime || "audio/webm" }), "voice." + ext);
        toast("در حال ارسال پیام صوتی…");
        fetch("/api/upload/add_conversation_segment", { method: "POST", headers: { "X-CH-Token": S.token || "", "X-CH-UID": S.uid || "<0>", "X-CH-DeviceId": S.deviceId }, body: fd })
          .then(r => r.json()).then(async r => {
            if (r.success !== false) { toast("پیام صوتی فرستاده شد"); await loadSegs(true); }
            else {
              const em = String(r.error_message || "");
              toast(/rolling out/i.test(em) ? "سرور کلابهاس آپلود پیام صوتی را هنوز برای همه باز نکرده است — پیام متنی کار میکند" : ("ارسال نشد: " + em));
            }
          }).catch(() => toast("ارسال پیام صوتی ناموفق بود — چند لحظه بعد دوباره امتحان کن"));
      };
      rec.start();
    };
  }
}
async function newChatComposer() {
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet chat-sheet";
  sh.innerHTML = `<div class="chat-sheet-grip"></div><div class="sheet-title">گفتگوی تازه</div>
    <div class="chat-bar" style="margin-bottom:8px"><input id="nc-q" placeholder="جستجوی نام یا شناسه…"><button class="send-btn" id="nc-go" aria-label="جستجو">↑</button></div>
    <div id="nc-picked" class="nc-picked" style="display:none"></div>
    <div id="nc-list"><div class="note dm-empty">نامی بنویس تا مخاطبها بیاید</div></div>
    <div class="chat-bar dm-bar"><button class="btn" id="nc-create" style="width:100%">شروع گفتگو</button></div>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  bg.onclick = () => { bg.remove(); sh.remove(); };
  const picked = new Map();
  const drawPicked = () => {
    const p = document.getElementById("nc-picked");
    if (!picked.size) { p.style.display = "none"; return; }
    p.style.display = "block";
    p.textContent = "انتخابشدهها: " + [...picked.values()].map(x => x.name).join("، ");
  };
  const addRow = (u) => {
    const uid = u.user_id, name = u.name || "کاربر";
    const el = $(`<div class="row-cell dm-nc-row">${avatarHtml(u, 36)}<div style="flex:1;cursor:pointer"><div class="t">${esc(name)}</div><div class="s">${esc(u.username ? "@" + u.username : "")}</div></div><button class="mini">انتخاب</button></div>`);
    el.querySelector("[style*=flex\\:1]").onclick = () => profileScreen(Number(uid));
    el.querySelector(".mini").onclick = ev => {
      picked.set(String(uid), { user_id: Number(uid), name });
      ev.target.textContent = "انتخاب شد"; ev.target.disabled = true;
      drawPicked();
    };
    document.getElementById("nc-list").appendChild(el);
  };
  const doSearch = async () => {
    const q = document.getElementById("nc-q").value.trim(); if (!q) return;
    const box = document.getElementById("nc-list");
    box.innerHTML = `<div class="skel-line w80"></div><div class="skel-line w60"></div>`;
    /* قرارداد زنده: search با limit_to_object_types:["UserProfile"] — آیتمها در items[].user_profile */
    const r = await api("search", { query: q, limit_to_object_types: ["UserProfile"] }).catch(e => netFail(e, true));
    const recs = (r.items || []).map(it => it.user_profile || it.user || it).filter(x => x && x.user_id);
    box.innerHTML = "";
    if (!recs.length) { box.innerHTML = `<div class="note dm-empty">کسی با این نام پیدا نشد</div>`; return; }
    recs.slice(0, 20).forEach(addRow);
  };
  document.getElementById("nc-go").onclick = doSearch;
  document.getElementById("nc-q").addEventListener("keydown", e => { if (e.key === "Enter") doSearch(); });
  document.getElementById("nc-create").onclick = async () => {
    if (!picked.size) return toast("حداقل یک نفر را انتخاب کن");
    /* قرارداد زنده: create_conversation {source:14, user_ids:[…], is_private:true} — create_chat روی سرور نیست (404) */
    const r = await api("create_conversation", { source: 14, user_ids: [...picked.values()].map(x => x.user_id), is_private: true }).catch(e => netFail(e, true));
    if (r.success !== false) { toast("گفتگو ساخته شد"); bg.click(); if (window._chatsRefresh) window._chatsRefresh(); else chatsScreen(); }
    else toast("ساخته نشد: " + (r.error_message || ""));
  };
}
async function chatsScreen() {
  render(topbar("چتها") + `<div class="page snap-flat"><div class="sec-h"><span>گفتگوها</span></div>${skeletonCards(5)}<div class="sec-h"><span>درخواستهای گفتگو</span></div>${skeletonCards(2)}</div>` + tabs("chats"));
  wireTabs();
  window._chatsRefresh = load;
  const page = document.querySelector(".page");
  async function load() {
    const cr0 = await loadGuard(page, () => api("get_conversations", {}), () => { chatsScreen(); }).catch(e => netFail(e, true));
    const dr = await api("get_dm_conversation_requests", {}).catch(e => netFail(e, true));
    if (!page.isConnected) return; /* ناوبری وسط لود: صفحهٔ قبلی دیگر زنده نیست */
    const chats = (cr0.conversations || []).filter(c => !c.is_archived);
    const reqs = dr.conversations || [];
    updateChatBadge(chats, reqs);
    /* درخواست تازه فقط وقتی درخواستی هست «دیدهشده» ثبت میشود؛ بدون conversation_id خطای Conversation id میدهد */
    if (reqs.length && reqs[0].conversation_id) api("mark_dm_conversation_request_as_seen", { conversation_id: reqs[0].conversation_id }).catch(e => netFail(e, true));
    let html = `<button class="btn" id="ch-new"><span class="new-chat-ic">＋</span>گفتگوی تازه</button>
      <div class="sec-h"><span>گفتگوها — ${toFaDigits(chats.length)}</span></div>`;
    if (!chats.length && cr0.success !== false) html += `<div class="note dm-empty">هنوز گفتگویی نداری — از «گفتگوی تازه» یا پروفایل هر کاربر شروع کن</div>`;
    if (cr0.success === false) html += `<div class="note">فهرست گفتگوها بارگذاری نشد — کشیدن پایین یا ورود دوباره امتحان کن</div>`;
    html += `<div id="ch-list" class="ch-list"></div>`;
    html += `<div class="sec-h"><span>درخواستهای گفتگو — ${toFaDigits(dr.new_dm_requests_count ?? reqs.length)}</span></div>`;
    if (!reqs.length) html += `<div class="note dm-empty">درخواستی باز نیست</div>`;
    html += `<div id="dm-reqs" class="ch-list"></div>`;
    page.innerHTML = html;
    const listBox = document.getElementById("ch-list");
    const reqBox = document.getElementById("dm-reqs");
    if (!listBox || !reqBox) return; /* ناوبری وسط لود */
    chats.forEach(c => listBox.appendChild(dmConvCard(c, false)));
    reqs.forEach(c => reqBox.appendChild(dmConvCard(c, true)));
    document.getElementById("ch-new").onclick = newChatComposer;
    /* فیبل R3 — ورودی پنل DM گروهی (ماژول مستقل house-admin.js) */
    {
      const grpBtn = document.createElement("button"); grpBtn.className = "btn gray"; grpBtn.style.marginTop = "8px"; grpBtn.textContent = "پنل گفتگوی گروهی";
      grpBtn.onclick = () => window.__loadHA().then(() => HA.openGroupDm({ refresh: () => { if (window._chatsRefresh) window._chatsRefresh(); else chatsScreen(); } })).catch(() => toast("پنل گفتگوی گروهی بارگذاری نشد"));
      document.getElementById("ch-new").after(grpBtn);
    }
  }
  await load();
}
async function friendsScreen() {
  render(topbar("دوستان") + `<div class="page">${skeletonCards(6)}</div>` + tabs("friends"));
  wireTabs();
  const page = document.querySelector(".page");
  const sg = await loadGuard(page, () => api("get_suggested_follows_all", {}), () => friendsScreen()).catch(e => netFail(e, true));
  const rc = await api("get_recent_channels_speakers?page_size=30", null).catch(e => netFail(e, true));
  const mu = await api("get_mutual_follows", { user_id: Number(S.uid) }).catch(e => netFail(e, true));
  page.innerHTML = `<div class="sec-h"><span>دعوت دوستان از مخاطبین</span></div>
    <button class="btn gray" id="fr-invite">دعوت با لینک</button>
    <div class="sec-h"><span>دنبالشدههای مشترک</span></div><div id="fr-mu"></div>
    <div class="sec-h"><span>گویندههای اخیر</span></div><div id="fr-rc"></div>
    <div class="sec-h"><span>پیشنهاد دنبالکردن</span></div><div id="fr-sg"></div>
    <div class="sec-h"><span>افراد تازه برای کشف</span></div><div id="fr-sgf"></div>
    <div class="sec-h"><span>دعوت از مخاطبین گوشی</span></div><div id="fr-contacts"></div>
    <div class="sec-h"><span>دعوت گروهی پیشنهادی</span></div><div id="fr-group"></div>`;
  const put = (id, users) => { const b = document.getElementById(id); if (!b) return; (users || []).slice(0, 15).forEach(u => b.appendChild(userRow(u))); if (!(users || []).length) b.innerHTML = `<div class="note">کسی نیست</div>`; };
  put("fr-mu", mu.following || mu.users || mu.mutual_follows);
  put("fr-rc", rc.users);
  put("fr-sg", sg.users);
  const sgf = await api("get_suggested_follows_all", {}).catch(e => netFail(e, true));
  put("fr-sgf", sgf.users || sgf.suggestions);
  /* get_users_and_contacts_to_invite روی سرور بدون conversation_id خطای انگلیسی میدهد —
     فراخوانی برداشته شد؛ دعوت فقط با لینک (دکمهٔ بالای همین صفحه) */
  document.getElementById("fr-contacts").innerHTML = `<div class="note">دعوت دوستان با لینک بالای همین صفحه انجام میشود</div>`;
  const grp = await api("get_group_suggested_invites", {}).catch(e => netFail(e, true));
  put("fr-group", grp.users || grp.invites);
  document.getElementById("fr-invite").onclick = async () => { const r = await api("invite_to_app", {}); navigator.clipboard.writeText("https://www.clubhouse.com/i/nCvpqu"); toast(r.success !== false ? "لینک دعوت کپی شد و دعوت ثبت شد" : (r.error_message || "دعوت ثبت نشد")); };
}

function updateMiniPlayer() {
  const old = document.getElementById("mini-player");
  if (old) old.remove();
  const rp = S._replay;
  if (!S.roomCode && !(rp && S._replayAudio)) return;
  /* حالت ریپلی: پخش HLS از خودِ عنصر Audio پایدار ادامه دارد؛ قرص پخش/توقف + خروج واقعی میدهد */
  if (!S.roomCode && rp && S._replayAudio) {
    const onReplayPage = !!document.querySelector(".rp-player");
    if (onReplayPage) return;
    const paused = S._replayAudio.paused;
    const el = document.createElement("div");
    el.id = "mini-player"; el.className = "mini-player";
    el.innerHTML = `<span class="mp-dot ${paused ? "" : "on"}"></span>
      <span class="mp-ic"><svg class="mp-svg" viewBox="0 0 24 24" width="16" height="16"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path class="mp-waves" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg></span>
      <span class="mp-t">${esc((rp.topic || "ریپلی").slice(0, 24))}</span>
      <button class="mp-b" id="mp-rp-tgl">${paused ? "پخش" : "توقف"}</button>
      <button class="mp-b" id="mp-back">بازگشت به ریپلی</button>
      <button class="mp-b mp-x" id="mp-exit">خروج</button>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    document.getElementById("mp-rp-tgl").onclick = async () => {
      try { if (S._replayAudio.paused) { await S._replayAudio.play(); } else S._replayAudio.pause(); } catch (e) { toast("پخش در این دستگاه شروع نشد — به ریپلی برگرد و دکمهٔ پخش را بزن"); }
      updateMiniPlayer();
    };
    document.getElementById("mp-back").onclick = () => { openReplayPlayer(); };
    document.getElementById("mp-exit").onclick = () => { leaveReplayAll(); };
    return;
  }
  if (!S.roomCode) return;
  /* داخل صفحهٔ اتاق قرص نشان داده نمیشود — داک اتاق همانجا کنترل دارد؛ تداخل ممنوع */
  if (document.querySelector(".room-dock") && !document.getElementById("mini-player")) return;
  const st = S.agora ? (S.agora.connectionState || "") : "";
  const audioLive = st === "CONNECTED" || st === "CONNECTING";
  const muted = S._audioMuted === true;
  const el = document.createElement("div");
  el.id = "mini-player"; el.className = "mini-player";
  el.innerHTML = `<span class="mp-dot ${st === "CONNECTED" && !muted ? "on" : ""}"></span>
    <span class="mp-ic"><svg class="mp-svg${muted ? " off" : ""}" viewBox="0 0 24 24" width="16" height="16"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path class="mp-waves" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg></span>
    <span class="mp-t">${esc((S.roomTopic || "اتاق").slice(0, 24))}</span>
    <button class="mp-b mp-mute" id="mp-mute">${muted ? "وصل صدا" : "قطع صدا"}</button>
    ${S._audioDead ? `<button class="mp-b mp-retry" id="mp-retry">اتصال دوباره</button>` : ``}
    <button class="mp-b" id="mp-back">بازگشت به اتاق</button>
    <button class="mp-b mp-x" id="mp-exit">خروج</button>`;
  document.body.appendChild(el);
  if (S._audioDead) el.classList.add("dead");
  else if (!audioLive) el.classList.add("dim"); /* بدون اتصال واقعی، کمجان و شفاف — نه ادعای صدا */
  requestAnimationFrame(() => el.classList.add("show"));
  document.getElementById("mp-mute").onclick = () => { setRoomAudioMuted(!muted); updateMiniPlayer(); };
  const rt = document.getElementById("mp-retry");
  if (rt) rt.onclick = () => { S._audioDead = false; updateMiniPlayer(); safeRejoin(S.roomCode); };
  document.getElementById("mp-back").onclick = () => { updateMiniPlayer(); roomScreen(S.roomCode); };
  document.getElementById("mp-exit").onclick = async () => {
    const lr2 = await api("leave_channel", { channel: S.roomCode }).catch(e => netFail(e, true));
    if (lr2.success === false) toast("خروج از اتاق ثبت نشد — " + (lr2.error_message || "ناموفق"));
    S.roomCode = ""; S.roomTopic = "";
    try { localStorage.removeItem("ch_room"); localStorage.removeItem("ch_room_t"); } catch (e) {}
    if (S.roomTimer) clearInterval(S.roomTimer);
    if (S.pingTimer) { clearInterval(S.pingTimer); S.pingTimer = null; } /* پینگ اتاق نباید پس از خروج ادامه یابد */
    if (S.agora) { try { S.agora.leave(); } catch (e) {} S.agora = null; }
    teardownRoomAudio();
    updateMiniPlayer();
    toast("از اتاق خارج شدی");
  };
}

function mediaSessionArm() {
  if (!("mediaSession" in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: S.roomTopic || "اتاق زنده", artist: "کلابهاوس", album: "کلاب‌وب" });
    navigator.mediaSession.playbackState = "playing";
    navigator.mediaSession.setActionHandler("play", () => { if (S._bgAudio) { S._bgAudio.play(); mediaSessionArm(); } });
    navigator.mediaSession.setActionHandler("pause", () => { if (S._bgAudio) S._bgAudio.pause(); if (navigator.mediaSession) navigator.mediaSession.playbackState = "paused"; });
    navigator.mediaSession.setActionHandler("stop", () => { if (S._bgAudio) { S._bgAudio.pause(); S._bgAudio.srcObject = null; } });
    if (S._bgAudio && !isNaN(S._bgAudio.duration)) navigator.mediaSession.setPositionState({ duration: S._bgAudio.duration || 1, playbackRate: 1, position: S._bgAudio.currentTime || 0 });
  } catch (e) { diagDraw("MS: " + e.message); }
}
async function notifSettingsScreen() {
  const back = () => settingsScreen();
  render(topbar("اعلانها", "بازگشت", back) + `<div class="page">
    <div id="nf-body"><div class="set-row static"><div class="set-txt"><div class="set-s">بارگذاری…</div></div></div></div>
  </div>`);
  const r = await api("get_settings", {}).catch(e => netFail(e, true));
  const box = document.getElementById("nf-body");
  if (!box) return;
  if (r.success === false && !r.notifications_frequency) {
    box.innerHTML = `<div class="set-group"><div class="set-card"><div class="set-row static"><div class="set-txt"><div class="set-t">تنظیمات اعلان خوانده نشد</div><div class="set-s">${esc(r.error_message || "داده نبود")}</div></div></div></div></div>`;
    return;
  }
  const faB = v => v ? "روشن" : "خاموش";
  const statRow = (t, s) => `<div class="set-row static"><div class="set-txt"><div class="set-t">${t}</div><div class="set-s">${s}</div></div></div>`;
  box.innerHTML = `
    <div class="set-group"><div class="set-gh">وضعیت فعلی</div><div class="set-card" id="nf-stat">
      ${statRow("اعلان اتاقها", faB(r.notifications_enable_room))}
      ${statRow("اعلان سایر", faB(r.notifications_enable_other))}
      ${statRow("اعلان مستقیم", faB(r.notifications_enable_direct))}
      <div class="set-row static"><div class="set-txt"><div class="set-t">توقف موقت</div><div class="set-s" id="nf-pause-l">${faB(r.notifications_is_paused)}</div></div>
        <span class="seg"><button class="seg-b${r.notifications_is_paused ? "" : " on"}" id="nf-resume">فعال</button><button class="seg-b${r.notifications_is_paused ? " on" : ""}" id="nf-pause">توقف ۸ ساعت</button></span></div>
      <div class="set-row static"><div class="set-txt"><div class="set-t">دورهٔ اعلان</div><div class="set-s" id="nf-freq-l">هر ${toFaDigits(r.notifications_frequency ?? 0)} تیک</div></div>
        <button class="btn sm" id="nf-freq">تغییر</button></div>
    </div></div>
    <div class="note" style="padding:0 4px">ردیفهای وضعیت از get_settings میآیند؛ تغییرها با update_notifications روی سرور ثبت میشوند</div>`;
  const save = async (patch, okMsg) => {
    const body = Object.assign({ system_enabled: 1, enable_trending: 1, frequency: r.notifications_frequency ?? 3, pause_till: 0, apn_token: "" }, patch);
    const wr = await api("update_notifications", body);
    if (wr.success !== false) toast(okMsg + " — روی سرور ثبت شد");
    else toast("ثبت نشد — " + (wr.error_message || "ناموفق"));
    return wr.success !== false;
  };
  const b1 = document.getElementById("nf-pause"), b2 = document.getElementById("nf-resume"), fl = document.getElementById("nf-freq-l");
  if (b1) b1.onclick = async () => { const till = Math.floor(Date.now() / 1000) + 8 * 3600; if (await save({ pause_till: till }, "اعلانها تا ۸ ساعت متوقف شد")) notifSettingsScreen(); };
  if (b2) b2.onclick = async () => { if (await save({ pause_till: 0 }, "ادامهٔ اعلانها")) notifSettingsScreen(); };
  const fb = document.getElementById("nf-freq");
  if (fb) fb.onclick = () => iosModal("دورهٔ اعلان", "هر چند تیک یکبار اعلان جمع بفرستد؟", [
    { t: "هر ۱ تیک", f: async () => { await save({ frequency: 1 }, "دورهٔ اعلان ۱"); } },
    { t: "هر ۳ تیک", f: async () => { await save({ frequency: 3 }, "دورهٔ اعلان ۳"); } },
    { t: "هر ۶ تیک", f: async () => { await save({ frequency: 6 }, "دورهٔ اعلان ۶"); } },
    { t: "انصراف", k: "gray" }
  ]);
}

function teardownRoomAudio() {
  S._autoAudioCode = "";
  S._blockedAudio = [];
  S._audioAttached = new Set();
  bgAudioKeepAliveOff();
  if (S._bgAudio) { try { S._bgAudio.pause(); S._bgAudio.srcObject = null; S._bgAudio.remove(); } catch (e) {} S._bgAudio = null; S._bgStream = null; }
  roomKeeperDisarm(); /* نگهدارندهٔ اتاق + نشست رسانهای + Wake Lock کامل تخلیه — نشت صفر */
  if (S._actx) { try { if (S._actx._kaSrc) { try { S._actx._kaSrc.stop(); } catch (e) {} S._actx._kaSrc = null; } S._actx.suspend(); } catch (e) {} }
}

/* ── نگهبان پسزمینهٔ صدا — ریشهٔ قطع صدا در اندروید/کروم: AudioContext در پسزمینه suspend
   میشود و برخی موبایلها audio با srcObject را در پسزمینه رها میکنند. لایههای فیکس:
   (۱) حلقهٔ سکوت از همان AudioContext تا هستهٔ وبادیو زنده بماند؛
   (۲) تایمر keep-alive در حالت hidden که هر ۳ ثانیه ctx را resume و عناصر پخش را احیا میکند؛
   (۳) MediaSession با metadata واقعی تا پخش در سطح سیستمعامل شناخته شود؛
   (۴) عناصر audio از MediaStreamTrack خام تغذیه میشوند (بدون وابستگی به AudioContext). ── */
function audioKeepAliveLoop(ctx) {
  try {
    if (!ctx) return;
    if (ctx._kaSrc) { try { ctx._kaSrc.stop(); } catch (e) {} ctx._kaSrc = null; }
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = 0;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const g = ctx.createGain(); g.gain.value = 0.01; /* سکوت عملی ولی زنده — صفر محض ممکن است بهینهسازی شود */
    src.connect(g); g.connect(ctx.destination); src.start();
    ctx._kaSrc = src;
  } catch (e) { diagDraw("BG: حلقهٔ سکوت ساخته نشد — " + e.message); }
}
function bgAudioKeepAliveOn() {
  if (S._kaTimer) return;
  S._kaTimer = setInterval(() => {
    if (!document.hidden) return;
    try { if (S._actx && S._actx.state === "suspended") S._actx.resume(); } catch (e) {}
    try { if (S._bgAudio && S._bgAudio.paused) S._bgAudio.play().catch(() => diagDraw("BG: پخش پسزمینه رد شد — در تیک بعدی دوباره")); } catch (e) {}
    try { if (S._replayAudio && !S._replayUserPaused && S._replayAudio.paused && !S._replayAudio.ended) S._replayAudio.play().catch(() => diagDraw("BG: پخش پسزمینه رد شد — در تیک بعدی دوباره")); } catch (e) {}
    try { if (S._roomKeeper && S._roomKeeper.paused) S._roomKeeper.play().catch(() => diagDraw("BG: پخش پسزمینه رد شد — در تیک بعدی دوباره")); } catch (e) {}
    try { if ("mediaSession" in navigator && (S._bgAudio || S._replayAudio || S._roomKeeper)) navigator.mediaSession.playbackState = "playing"; } catch (e) {}
  }, 3000);
}
function bgAudioKeepAliveOff() {
  if (S._kaTimer) { clearInterval(S._kaTimer); S._kaTimer = null; }
}
/* نشست رسانهای ریپلی در سطح سیستمعامل — پخش در پسزمینه ادامه یابد و کنترلهای نوتیف کار کنند */
function mediaSessionReplayArm(title) {
  if (!("mediaSession" in navigator)) return;
  try {
    const a = S._replayAudio;
    navigator.mediaSession.metadata = new MediaMetadata({ title: title || "ریپلی", artist: "کلابهاوس", album: "کلاب‌وب" });
    navigator.mediaSession.playbackState = "playing";
    navigator.mediaSession.setActionHandler("play", () => { if (S._replayAudio) { S._replayUserPaused = false; S._replayAudio.play().catch(() => diagDraw("BG: پخش پسزمینه رد شد — در تیک بعدی دوباره")); } });
    navigator.mediaSession.setActionHandler("pause", () => { if (S._replayAudio) { S._replayUserPaused = true; S._replayAudio.pause(); } });
    navigator.mediaSession.setActionHandler("stop", () => { if (S._replayAudio) { S._replayUserPaused = true; S._replayAudio.pause(); } });
    if (a && isFinite(a.duration) && a.duration > 0) navigator.mediaSession.setPositionState({ duration: a.duration, playbackRate: a.playbackRate || 1, position: Math.min(a.currentTime || 0, a.duration) });
  } catch (e) {}
}
/* ── نگهدارندهٔ اختصاصی اتاق لایو (فیکس قطع صدا با مینیمایز/قفل صفحه در اندروید):
   Chrome اندروید WebRTC تب مخفی را سوسپند میکند مگر یک عنصر رسانهای واقعی در حال پخش +
   MediaSession فعال باشد. راهحل: عنصر Audio نامرئی با WAV سکوتِ عملی (دامنهٔ ۱/۲۵۵ — صفر
   محض ممکن است بهینهسازی شود) لوپشده که در تب مخفی به پخش ادامه میدهد و MediaSession را
   زنده نگه میدارد. با joinAudio موفق روشن و با خروج اتاق کامل تخلیه میشود — نشت صفر.
   گارد iOS/Safari: playsinline روی عنصر ست میشود؛ مرورگر بدون MediaSession فالبک ساکت
   دارد (فقط نگهدارندهٔ صوتی، بدون نشست رسانهای). ── */
function roomKeeperWavUrl() {
  try {
    const sr = 8000, n = sr; /* ۱ ثانیه، ۸bit mono */
    const buf = new ArrayBuffer(44 + n);
    const v = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVEfmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    w(36, "data"); v.setUint32(40, n, true);
    for (let i = 0; i < n; i++) v.setUint8(44 + i, 129); /* 128=سکوت محض؛ 129=دامنهٔ ۱/۲۵۵ — عملاً ناشنیدنی ولی صفرِ بهینهشدنی نیست */
    return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
  } catch (e) { diagDraw("ROOMKEEP: ساخت WAV سکوت ناموفق — " + e.message); return ""; }
}
function roomKeeperArm(topic, house) {
  try {
    if (!S._roomKeeper) {
      const a = document.createElement("audio");
      a.autoplay = true; a.loop = true; a.playsInline = true;
      a.setAttribute("playsinline", ""); a.setAttribute("aria-hidden", "true");
      a.style.cssText = "position:absolute;width:0;height:0;opacity:0;pointer-events:none";
      a.src = roomKeeperWavUrl();
      document.body.appendChild(a);
      S._roomKeeper = a;
    }
    S._roomKeeper.volume = 0.01; /* سکوت عملی ولی زنده — صفر محض ممکن است بهینهسازی شود */
    const p = S._roomKeeper.play();
    if (p && p.catch) p.catch(() => { /* پخش تا لمس کاربر مسدود است — دکمهٔ احیا */ S._blockedAudio = S._blockedAudio || []; showAudioUnlockBtn(); });
    roomMediaSessionArm(topic, house);
    bgAudioKeepAliveOn();
    diagDraw("ROOMKEEP: نگهدارندهٔ صوتی اتاق روشن شد" + (house ? " — هاوس " + house : ""));
  } catch (e) { diagDraw("ROOMKEEP: " + e.message); }
}
function roomKeeperDisarm() {
  if (S._roomKeeper) { try { S._roomKeeper.pause(); S._roomKeeper.src = ""; S._roomKeeper.remove(); } catch (e) {} S._roomKeeper = null; diagDraw("ROOMKEEP: نگهدارندهٔ اتاق خاموش شد"); }
  roomWakeLockRelease();
  try { if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused"; } catch (e) {}
}
/* نشست رسانهای اتاق لایو — متصل به عنصر نگهدارنده تا سطح سیستمعامل «در حال پخش» ببیند */
function roomMediaSessionArm(topic, house) {
  if (!("mediaSession" in navigator)) return; /* فالبک ساکت — مرورگر بدون MediaSession فقط نگهدارنده */
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: topic || S.roomTopic || "اتاق زنده", artist: house ? "هاوس " + house : "کلابهاوس", album: "کلاب‌وب" });
    navigator.mediaSession.playbackState = "playing";
    navigator.mediaSession.setActionHandler("play", () => { try { if (S._roomKeeper) S._roomKeeper.play(); if (S._bgAudio) S._bgAudio.play(); navigator.mediaSession.playbackState = "playing"; } catch (e) {} });
    navigator.mediaSession.setActionHandler("pause", () => { try { if (S._roomKeeper) S._roomKeeper.pause(); if (S._bgAudio) S._bgAudio.pause(); navigator.mediaSession.playbackState = "paused"; } catch (e) {} });
    navigator.mediaSession.setActionHandler("stop", () => { try { if (S._roomKeeper) S._roomKeeper.pause(); if (S._bgAudio) S._bgAudio.pause(); navigator.mediaSession.playbackState = "paused"; } catch (e) {} });
  } catch (e) { diagDraw("MS-ROOM: " + e.message); }
}
/* Wake Lock — فقط وقتی کاربر خودش گوینده است صفحه روشن بماند؛ شنونده نیازی ندارد.
   مرورگرها بدون wakeLock فالبک ساکت دارند. آزادسازی در خروج اتاق و در hidden خودکار
   مرورگر انجام میشود؛ در بازگشت به جلو برای گوینده دوباره گرفته میشود. */
async function roomWakeLockRequest(force) {
  if (!S._isSpeaker) return;
  if (document.hidden && !force) return;
  try {
    if (!("wakeLock" in navigator) || S._wakeLock) return;
    S._wakeLock = await navigator.wakeLock.request("screen");
    S._wakeLock.addEventListener("release", () => { S._wakeLock = null; });
    diagDraw("WAKELOCK: قفل صفحه برای گوینده فعال شد");
  } catch (e) { S._wakeLock = null; }
}
function roomWakeLockRelease() {
  if (S._wakeLock) { try { S._wakeLock.release(); } catch (e) {} S._wakeLock = null; diagDraw("WAKELOCK: قفل صفحه آزاد شد"); }
}
/* یک لیسنسر سراسری یکتا (نه به ازای هر رندر اتاق): در رفتن به پسزمینه keep-alive روشن
   میشود؛ در بازگشت، اول AudioContext resume و بعد پخش عناصر احیا میشود — بدون هیچ pause مصنوعی */
document.addEventListener("visibilitychange", () => {
  try {
    if (document.hidden) {
      diagDraw("BG: صفحه به پسزمینه رفت — صدا نگه داشته میشود");
      /* بازیابی فوری (نه ۳ ثانیه بعد): کروم اندروید در لحظهٔ hidden تایمربه‌ها را میخواباند
         و WebRTC را فریز میکند — همین تیک باید ctx را resume و همهٔ عناصر را دوباره play بزند */
      try { if (S._actx && S._actx.state === "suspended") S._actx.resume(); } catch (e) {}
      try { if (S._bgAudio && S._bgAudio.paused) S._bgAudio.play().catch(() => diagDraw("BG: پخش پسزمینه رد شد — در تیک بعدی دوباره")); } catch (e) {}
      try { if (S._replayAudio && !S._replayUserPaused && S._replayAudio.paused && !S._replayAudio.ended) S._replayAudio.play().catch(() => diagDraw("BG: پخش پسزمینه رد شد — در تیک بعدی دوباره")); } catch (e) {}
      try { if (S._roomKeeper && S._roomKeeper.paused) S._roomKeeper.play().catch(() => diagDraw("BG: نگهدارنده رد شد — در تیک بعدی دوباره")); } catch (e) {}
      if (S.roomCode && S._isSpeaker) { try { roomWakeLockRequest(true); } catch (e) {} } /* گارد اندروید: wake lock در hidden هم تلاش شود */
      if ("mediaSession" in navigator) { try { navigator.mediaSession.playbackState = "playing"; } catch (e) {} }
      bgAudioKeepAliveOn();
    } else {
      diagDraw("BG: بازگشت به جلو — احیای صدا");
      if (S._actx && S._actx.state === "suspended") { try { S._actx.resume(); } catch (e) {} }
      if (S._bgAudio && S._bgAudio.paused) { try { S._bgAudio.play().catch(() => diagDraw("BG: پخش پسزمینه رد شد — در تیک بعدی دوباره")); } catch (e) {} }
      if (S._replayAudio && !S._replayUserPaused && S._replayAudio.paused) { try { S._replayAudio.play().catch(() => diagDraw("BG: پخش پسزمینه رد شد — در تیک بعدی دوباره")); } catch (e) {} }
      if (S._roomKeeper && S._roomKeeper.paused) { try { S._roomKeeper.play().catch(() => diagDraw("BG: پخش پسزمینه رد شد — در تیک بعدی دوباره")); } catch (e) {} }
      if (S.roomCode && S._isSpeaker) { try { roomWakeLockRequest(); } catch (e) {} } /* Wake Lock در hidden خودکار آزاد شده — برای گوینده دوباره */
      (S._blockedAudio || []).forEach(t => { try { t.play(); } catch (e) {} });
      if ("mediaSession" in navigator) { try { navigator.mediaSession.playbackState = "playing"; } catch (e) {} }
      bgAudioKeepAliveOff();
    }
  } catch (e) {}
}, { passive: true });
/* attach یکتای ترک صوتی ریموت: per-uid dedupe (S._audioAttached)؛ اگر استریم پسزمینه
   بین راه پرید (ورود دوم/ریفرش)، همان uid یکبار reattach میشود نه چندبار — شاهد کارفرما:
   «صدای کاربر X وصل شد» ×۵ برای یک uid یعنی attach دوبل و منبع صدا دوبل/مرده */
function leaveAudio() { try { S.agora && S.agora.leave(); } catch (e) {} S.roomCode = null; if (S.roomTimer) clearInterval(S.roomTimer); }
function findToken(o) {
  if (o && typeof o === "object") {
    for (const [k, v] of Object.entries(o)) {
      if (k.toLowerCase().includes("token") && typeof v === "string" && v.length > 10) return v;
      const d = findToken(v); if (d) return d;
    }
    if (Array.isArray(o)) for (const v of o) { const d = findToken(v); if (d) return d; }
  }
  return null;
}

/* ── عیب‌یابی ── */
async function diagScreen() {
  subShell("گزارش عیب‌یابی", () => S.token ? homeScreen() : loginScreen(), `
    <div class="set-group"><div class="set-gh">کنترلها</div><div class="set-card">
      <div class="set-row" id="d-refresh" role="button" tabindex="0"><div class="set-txt"><div class="set-t">بروزرسانی گزارش</div></div><span class="set-chev" aria-hidden="true">‹</span></div>
      <div class="set-row" id="d-upd" role="button" tabindex="0"><div class="set-txt"><div class="set-t">بررسی بروزرسانی برنامه</div></div><span class="set-chev" aria-hidden="true">‹</span></div>
    </div></div>
    <div class="set-group"><div class="set-gh">گزارش سرور</div>
      <div class="set-card"><div class="diagbox" id="d-box" style="border:none;box-shadow:none">در حال دریافت…</div></div></div>` + tabs("diag"));
  wireTabs();
  const load = async () => {
    const r = await fetch("/diag"); const lines = await r.json();
    document.getElementById("d-box").innerHTML = lines.slice().reverse().map(l => esc(l) + "<br>").join("") || "خالی";
  };
  await load();
  document.getElementById("d-refresh").onclick = load;
  document.getElementById("d-upd").onclick = async () => { const r = await api("check_for_update", {}).catch(e => netFail(e, true)); toast(r.success !== false ? "بررسی بروزرسانی: " + (r.new_version || r.version || "برنامه به‌روز است") : (r.error_message || "بررسی نشد")); };
}
let diagBuf = [];
function diagDraw(line) { diagBuf.push(line); const b = document.getElementById("rdiag"); if (b && b.style.display !== "none") b.innerHTML = diagBuf.slice(-12).reverse().map(esc).join("<br>"); }

/* ── OTP ── */
function otpStep1() {
  render(`${topbar("ورود با کد پیامکی")}<div class="page">
    <input id="o-phone" placeholder="شماره با کد کشور"><button class="btn" id="o-go">ارسال کد</button>
    <button class="btn gray" id="o-back">بازگشت</button></div>`);
  document.getElementById("o-back").onclick = () => loginScreen();
  document.getElementById("o-go").onclick = async () => {
    const pn = document.getElementById("o-phone").value.trim();
    if (!pn) return toast("شماره را وارد کن");
    const r = await api("start_phone_number_auth", { phone_number: pn, phoneNumber: pn });
    if (r.success === false) return loginScreen("ارسال کد ناموفق: " + (faSrvErr(r.error_message) || friendlyApiErr(0, r.error_message || "") || "چند لحظه بعد دوباره امتحان کن"));
    otpStep2(pn);
  };
}
function otpStep2(pn) {
  let otpResendBusy = false;
  render(`${topbar("ورود با کد پیامکی")}<div class="page">
    <div class="card"><div class="s">کد به ${esc(pn)} ارسال شد — اگر SMS نرسید، گزینهٔ «تماس صوتی» را امتحان کن</div></div>
    <input id="o-code" placeholder="کد ۶ رقمی"><button class="btn" id="o-go2">ورود</button>
    <button class="btn gray" id="o-resend">ارسال مجدد</button>
    <button class="btn gray" id="o-call">کد تلفنی (تماس صوتی)</button>
    <button class="btn gray" id="o-back">بازگشت</button></div>`);
  document.getElementById("o-go2").onclick = async () => {
    const c = document.getElementById("o-code").value.trim();
    const r = await api("complete_phone_number_auth", { verification_code: c, phone_number: pn });
    const tok = r.auth_token || r.access_token;
    if (tok) { S.token = tok; localStorage.setItem("ch_token", tok); S.uid = String(r.user_profile?.user_id || ""); localStorage.setItem("ch_uid", S.uid); followStore.syncFromServer(true); homeScreen(); setTimeout(() => { consumeDeeplink(); }, 900); }
    else {
      /* ثبتنام: شمارهٔ تازه = سرور اکانت ندارد و برای ساخت اکانت name_on_signup میخواهد.
         دو شکل پاسخ پوشش داده شده: (۱) success:false با پیام اجباریبودن فیلدها، (۲) پاسخ ۲۰۰ بدون
         توکن با نشانگر اکانت تازه (is_new_user/requires_signup). برای اکانت موجود فقط خطای کد/محدودیت میآید. */
      const em = (r.error_message || "").toLowerCase();
      const needsSignup = r.is_new_user === true || r.requires_signup === true || r.needs_name_on_signup === true
        || /name_on_signup|signup|first_name|display_name|name.*required|username.*required|choose.*(name|username)/.test(em);
      if (needsSignup) return otpSignup(pn, c);
      loginScreen("کد پذیرفته نشد: " + (faSrvErr(r.error_message) || friendlyApiErr(0, r.error_message || "") || "چند لحظه بعد دوباره امتحان کن"));
    }
  };
  document.getElementById("o-back").onclick = () => loginScreen();
  /* دکمهٔ «کد تلفنی»: endpoint رسمی call_phone_number_auth — برای شمارههایی (مثل ایران +98) که
     SMS هرگز نمیرسد؛ سرور بهجای پیامک تماس صوتی میدهد. مسیر مشروع API رسمی، بدون bypass. */
  document.getElementById("o-call").onclick = async () => {
    const btn = document.getElementById("o-call");
    btn.disabled = true; btn.innerText = "در حال درخواست تماس…";
    const r = await api("call_phone_number_auth", { phone_number: pn });
    btn.disabled = false; btn.innerText = "کد تلفنی (تماس صوتی)";
    toast(r.success === false ? "تماس صوتی ناموفق: " + (faSrvErr(r.error_message) || friendlyApiErr(0, r.error_message || "") || "چند دقیقه بعد دوباره امتحان کن") : "درخواست تماس صوتی ثبت شد — گوشی در دسترس باشد");
  };
  /* خنک‌کنندهٔ ۶۰ ثانیهای ارسال مجدد — ضد ۴۲۹؛ ارسال پیاپی درخواست OTP خودش تریگر محدودیت است
     (مستند رسمی: «high usage… wait 20 minutes») */
  document.getElementById("o-resend").onclick = async () => {
    if (otpResendBusy) return;
    otpResendBusy = true;
    const r = await api("resend_phone_number_auth", { phone_number: pn });
    otpResendBusy = false;
    if (r.success === false && (r._rate_limited || (r.error_message || "").includes("high usage"))) {
      loginScreen("سرور گفت «high usage» — حداقل ۲۰ دقیقه صبر کن و دوباره امتحان کن (ارسال پیاپی درخواست کد، محدودیت را طولانیتر میکند)");
      return;
    }
    toast(r.success === false ? "ارسال مجدد ناموفق" : "کد دوباره ارسال شد — حداقل ۶۰ ثانیه صبر کن قبل از تلاش بعدی");
    document.getElementById("o-resend").disabled = true;
    let s = 60; const t = setInterval(() => { if (--s <= 0) { clearInterval(t); const b = document.getElementById("o-resend"); if (b) b.disabled = false; } }, 1000);
  };
}

/* ── ثبتنام (اکانت تازه) — بعد از پذیرفتهشدن کد، اگر سرور گفت اکانت ندارد:
   فرم نام + یوزرنیم + عکس اختیاری، تکمیل با فیلدهای رسمی complete_phone_number_auth
   (name_on_signup / username / photo_url طبق REA). خطاها فارسی صادقانه. */
function otpSignup(pn, code) {
  render(`${topbar("ساخت حساب کلاب‌وب")}<div class="page">
    <div class="card"><div class="s">حسابی با ${esc(pn)} پیدا نشد — حساب جدید میسازیم. نام و یوزرنیم را انتخاب کن</div></div>
    <div class="card" style="display:flex;flex-direction:column;gap:10px">
      <input id="s-name" placeholder="نام کامل (اجباری)" autocomplete="name">
      <input id="s-user" placeholder="یوزرنیم (حروف انگلیسی، عدد و _)" autocomplete="username" dir="ltr" style="text-align:left">
      <input id="s-photo" placeholder="لینک عکس پروفایل (اختیاری)" dir="ltr" style="text-align:left">
      <div class="s" id="s-hint" style="color:var(--label-2)">یوزرنیم بعداً هم قابل تغییر است؛ عکس اگر خالی بماند آواتار پیشفرض میگیری</div>
      <button class="btn" id="s-go">ساخت حساب و ورود</button>
      <button class="btn gray" id="s-back">انصراف</button>
    </div></div>`);
  document.getElementById("s-back").onclick = () => loginScreen();
  document.getElementById("s-go").onclick = async () => {
    const btn = document.getElementById("s-go");
    const name = document.getElementById("s-name").value.trim();
    const user = document.getElementById("s-user").value.trim();
    const photo = document.getElementById("s-photo").value.trim();
    if (name.length < 2) return toast("نام را کامل وارد کن (حداقل ۲ حرف)");
    if (!/^[a-zA-Z0-9_]{2,30}$/.test(user)) return toast("یوزرنیم فقط حروف انگلیسی، عدد و خط زیر — بین ۲ تا ۳۰ نویسه");
    if (photo && !/^https?:\/\//.test(photo)) return toast("لینک عکس باید با http یا https شروع شود");
    btn.disabled = true; btn.innerText = "در حال ساخت حساب…";
    const body = { verification_code: code, phone_number: pn, name_on_signup: name, username: user };
    if (photo) body.photo_url = photo;
    const r = await api("complete_phone_number_auth", body);
    btn.disabled = false; btn.innerText = "ساخت حساب و ورود";
    const tok = r.auth_token || r.access_token;
    if (tok) {
      toast("حساب ساخته شد — خوش آمدی");
      S.token = tok; localStorage.setItem("ch_token", tok);
      S.uid = String(r.user_profile?.user_id || ""); localStorage.setItem("ch_uid", S.uid);
      followStore.syncFromServer(true);
      homeScreen(); setTimeout(() => { consumeDeeplink(); }, 900);
      return;
    }
    const em = (r.error_message || "").toLowerCase();
    if (/username.*(taken|exists|already|unavailable)|taken|already in use/.test(em)) {
      toast("این یوزرنیم قبلاً گرفته شده — یکی دیگر انتخاب کن");
    } else if (/first_name|name_on_signup|name.*required|name.*(blank|short|invalid)/.test(em)) {
      toast("نام پذیرفته نشد — نام کامل واقعی را وارد کن");
    } else if (/photo/.test(em)) {
      toast("لینک عکس پذیرفته نشد — میتوانی خالی بگذاری و بعداً از تنظیمات بگذاری");
    } else if (r._rate_limited || /high usage|throttl/.test(em)) {
      loginScreen("سرور محدودیت زده («high usage») — حداقل ۲۰ دقیقه صبر کن و دوباره ورود را از اول امتحان کن");
    } else {
      toast("ساخت حساب انجام نشد: " + (faSrvErr(r.error_message) || friendlyApiErr(0, r.error_message || "") || "چند لحظه بعد دوباره امتحان کن"));
    }
  };
}

/* شروع */
if (S.token) {
  api("record_action_trails", { action_trails: [{ action: "app_open", time_created: Date.now() }] }, { quiet: true }).catch(e => netFail(e, true));
  /* سینک اولیهٔ فالواستور با لیست واقعی دنبالشدههای سرور */
  followStore.syncFromServer(true);
  homeScreen();
  /* لینک عمومی (/r /h /u) — اولویت با آن؛ اتاق = join بعد از login، بقیه مسیرها باز مستقیم */
  const _hasDeep = (() => { try { return !!localStorage.getItem("ch_deeplink"); } catch (e) { return false; } })();
  /* لینک دعوت کلابهاوس در خود URL وباپ (?channel= / ?room= / لینک کامل چسباندهشده) — قبل از deeplink عمومی */
  const _urlTxt = (() => { try { return location.search + " " + decodeURIComponent(location.hash); } catch (e) { return location.search; } })();
  if (parseChLink(_urlTxt)) setTimeout(() => { resolveChLink(_urlTxt); }, 1200);
  else if (_hasDeep) setTimeout(() => { consumeDeeplink(); }, 900);
  else {
  const savedRoom = (() => { try { return localStorage.getItem("ch_room"); } catch (e) { return null; } })();
  if (savedRoom === "[object Object]") { try { localStorage.removeItem("ch_room"); localStorage.removeItem("ch_room_t"); } catch (e) {} }
  /* گارد پرش: بازگشت خودکار فقط اگر اتاق واقعاً بهتازگی ترک نشده باشد (رفرش داخل اتاق).
     ch_room کهنه (بیش از ۱۰ دقیقه) یعنی کاربر مدتها پیش از اتاق بیرون آمده — اینجا نباید
     بازکردن صفحهٔ اصلی را به صفحهٔ اتاق پرت کند؛ فقط پاک میشود و کاربر در خانه میماند. */
  const ROOM_FRESH_MS = 10 * 60 * 1000;
  const savedRoomT = Number((() => { try { return localStorage.getItem("ch_room_t"); } catch (e) { return "0"; } })()) || 0;
  if (savedRoom && (!savedRoomT || Date.now() - savedRoomT > ROOM_FRESH_MS)) {
    try { localStorage.removeItem("ch_room"); localStorage.removeItem("ch_room_t"); } catch (e) {}
  } else if (savedRoom) setTimeout(async () => {
    try {
      const g = await api("get_channel", { channel: savedRoom });
      if (g && g.success !== false && !(g.error_message || "").includes("Invalid")) {
        toast("بازگشت به اتاق — صدا خودکار وصل میشود");
        roomScreen(savedRoom);
      } else { try { localStorage.removeItem("ch_room"); localStorage.removeItem("ch_room_t"); } catch (e) {} }
    } catch (e) {}
  }, 1200);
  /* بازیابی ریپلی پس از رفرش — فقط وقتی اتاقی در جریان نیست و نشست ریپلی تازه است (کلید ch_replay + تازگی) */
  else {
    const savedRp = (() => { try { return localStorage.getItem("ch_replay"); } catch (e) { return null; } })();
    const savedRpT = Number((() => { try { return localStorage.getItem("ch_replay_t"); } catch (e) { return "0"; } })()) || 0;
    const REPLAY_FRESH_MS = 60 * 60 * 1000; /* کلید مسبب ناوبری خودکار باید تازگی داشته باشد — کهنه فقط پاک میشود */
    if (savedRp && savedRpT && Date.now() - savedRpT < REPLAY_FRESH_MS) {
      setTimeout(() => { toast("بازگشت به ریپلی — پخش از سر گرفته میشود"); joinReplay({ channel: savedRp }); }, 1600);
    } else if (savedRp) {
      try { localStorage.removeItem("ch_replay"); localStorage.removeItem("ch_replay_t"); } catch (e) {}
    } else {
      /* رفرش وسط یک زیرصفحه → همان صفحه بازگشت داده میشود (تازگی ۱۵ دقیقه؛ اتاق/خانه/فرم ویرایش مستثنا) */
      try {
        const ls = JSON.parse(sessionStorage.getItem("ch_last_screen") || "null");
        const SKIP = ["roomScreen", "drawRoom", "homeScreen", "loginScreen", "accountSettings", "otpStep2"];
        if (ls && ls.n && Date.now() - (ls.t || 0) < 15 * 60 * 1000 && !SKIP.includes(ls.n)) {
          const fn = window[ls.n];
          if (typeof fn === "function" && fn.length === 0) setTimeout(() => { try { fn(); } catch (e) {} }, 1400);
        } else if (ls) { try { sessionStorage.removeItem("ch_last_screen"); } catch (e) {} }
      } catch (e) {}
    }
  }
  }
} else loginScreen();

/* ── رفرش داخلی SPA: هر صفحه بهصورت درونبرنامهای با اسکلت تازه میشود؛ اتاق هرگز رفرش کلی نمیشود و صدا نمیافتد ── */
(function () {
  const origRender = render;
  window.render = function (html) {
    const st = (new Error()).stack || "";
    const m = st.split("\n").map(l => l.trim().match(/^at\s+([A-Za-z_$][\w$]*)\s*\(/)).filter(x => x && !["render","HTMLDivElement.appendChild","Array.forEach"].includes(x[1]));
    if (m && m[0] && window[m[0][1]]) { S._curScreen = m[0][1]; try { sessionStorage.setItem("ch_last_screen", JSON.stringify({ n: S._curScreen, t: Date.now() })); } catch (e) {} }
    return origRender(html);
  };
  setInterval(() => {
    try {
      if (document.hidden) return;
      if (!pollDue("screen", 15000)) return; /* هوشمند: خانه ۱۵s، idle ۶۰s */
      if (document.querySelector(".sheet-bg") || document.querySelector(".modal-bg") || document.getElementById("audio-unlock")) return;
      const ae = document.activeElement;
      if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName)) return;
      const fn = S._curScreen && window[S._curScreen];
      if (!fn || fn.length > 0) return; /* فقط توابع بدون آرگومان رفرش میشوند؛ صفحات شناسهدار (هاوس/پروفایل/لیست) هرگز */
      if (S._curScreen === "roomScreen" || S._curScreen === "drawRoom") return; /* اتاق: رفرش درجای ۵ ثانیهای خودش */
      if (S._curScreen === "accountSettings") return; /* فرم ویرایش پروفایل: رندر مجدد وسط ویرایش، ورودی و وضعیت ذخیرهٔ کاربر را میبلعد */
      if (S._curScreen === "homeScreen") { if (window._homeRefreshFeed) window._homeRefreshFeed(); return; } /* خانه: فقط فید با اسکلت */
      fn();
    } catch (e) {}
  }, 15000);
})();

/* ── ریکاوری قطع شبکه: برگشت اینترنت → کشهای خطا خالی + بخش جاری واقعاً دوباره خوانده میشود ── */
window.addEventListener("online", () => {
  try {
    if (SmartPoll) SmartPoll._last = {};
    _profCache.clear(); _sCache.clear();
    if (window._lsaLive) window._lsaLive.t = 0;
    if (!S.token) return;
    toast("اتصال اینترنت برگشت — بخشها تازه میشوند");
    if (document.hidden) return;
    if (S._curScreen === "homeScreen" && window._homeRefreshFeed) { window._homeRefreshFeed(); return; }
    const SKIP = ["roomScreen", "drawRoom", "accountSettings", "loginScreen", "otpStep2"];
    const fn = S._curScreen && window[S._curScreen];
    if (typeof fn === "function" && fn.length === 0 && !SKIP.includes(S._curScreen)) fn();
  } catch (e) {}
}, { passive: true });

/* ادامهٔ پخش پسزمینه با نخستین لمس کاربر — سیاست autoplay کروم */
document.addEventListener("pointerdown", () => {
  try {
    if (S._bgAudio && S._bgAudio.paused) S._bgAudio.play().then(() => mediaSessionArm()).catch(e => netFail(e, true));
    if (S._roomKeeper && S._roomKeeper.paused) { try { S._roomKeeper.play().catch(() => diagDraw("ROOMKEEP: play پسزمینه رد شد — در لمس بعدی")); roomMediaSessionArm(S.roomTopic, S.roomHouse || ""); } catch (e) {} }
    if (S._actx && S._actx.state === "suspended") S._actx.resume();
  } catch (e) {}
}, { passive: true });
/* ── پیل شنیدن (مثل کلابهاوس): اتاق زنده یا ریپلی در حال پخش وقتی کاربر در صفحهٔ دیگری است ── */
(function () {
  const ensurePill = () => {
    const onRoomPage = !!document.getElementById("speakers");
    const onReplayPage = !!document.querySelector(".rp-player");
    const rpLive = !!(S._replay && S._replayAudio && !S._replayAudio.paused);
    /* شیت بکچنل/DM یا مودال باز است؟ پیل (z=900) بالای شیت (z=95) میافتد و لمس نوار
       ورودی شیت به roomScreen برگردانده میشد — باگ «دست میرو صفحه، صفحهٔ دیگه باز میشه». */
    const overlayOpen = !!document.querySelector(".sheet, .sheet-bg, .modal-bg");
    const mode = !overlayOpen ? (S.roomCode && !onRoomPage ? "room" : (rpLive && !onReplayPage ? "replay" : null)) : null;
    let pill = document.getElementById("room-pill");
    if (!mode) { if (pill) pill.remove(); return; }
    if (!pill || pill.dataset.mode !== mode) {
      if (pill) pill.remove();
      pill = document.createElement("div"); pill.id = "room-pill"; pill.dataset.mode = mode;
      pill.innerHTML = mode === "room"
        ? `<div class="rp-info"><div class="rp-wave"><i></i><i></i><i></i><i></i></div><div class="rp-tx"><div class="t" id="rp-topic">اتاق</div><div class="s" id="rp-sub">اتاق در جریان — لمس کن تا برگردی</div></div></div><button class="rp-leave">خروج از اتاق</button>`
        : `<div class="rp-info"><div class="rp-wave"><i></i><i></i><i></i><i></i></div><div class="rp-tx"><div class="t" id="rp-topic">ریپلی</div><div class="s" id="rp-sub">پخش ریپلی در جریان — لمس کن تا برگردی</div></div></div><button class="rp-leave">خروج از ریپلی</button>`;
      document.body.appendChild(pill);
      pill.querySelector(".rp-info").onclick = () => { if (mode === "room") roomScreen(S.roomCode); else openReplayPlayer(); };
      pill.querySelector(".rp-leave").onclick = async (e) => {
        e.stopPropagation();
        if (mode === "room") {
          if (S.agora) { try { await S.agora.leave(); } catch (er) {} S.agora = null; }
          teardownRoomAudio();
          await api("leave_channel", { channel: S.roomCode }).catch(e => netFail(e, true));
          try { localStorage.removeItem("ch_room"); localStorage.removeItem("ch_room_t"); } catch (e) {}
          S.roomCode = ""; clearInterval(S.roomTimer);
          if (S.pingTimer) { clearInterval(S.pingTimer); S.pingTimer = null; } /* پینگ اتاق نباید پس از خروج ادامه یابد */
          toast("از اتاق خارج شدی");
          if (window.Realtime) Realtime.leaveRoom();
        } else leaveReplayAll();
        pill.remove();
      };
    }
    const t = document.getElementById("rp-topic");
    if (t && mode === "room" && t.innerText !== (S.roomTopic || S.roomCode)) t.innerText = S.roomTopic || S.roomCode;
    if (t && mode === "replay" && t.innerText !== (S._replay.topic || "ریپلی")) t.innerText = S._replay.topic || "ریپلی";
    const sub = document.getElementById("rp-sub");
    if (sub && mode === "room") {
      const st = S.agora ? (S.agora.connectionState || "") : "";
      const live = st === "CONNECTED" && S._audioMuted !== true;
      sub.innerText = live ? "صدا در حال پخش — لمس کن تا برگردی" : "اتاق در جریان — لمس کن تا برگردی";
    } else if (sub && mode === "replay") {
      sub.innerText = S._replayAudio && !S._replayAudio.paused ? "پخش ریپلی در جریان — لمس کن تا برگردی" : "پخش متوقف — لمس کن تا برگردی";
    }
  };
  setInterval(ensurePill, 2000);
  const origRender2 = window.render;
  window.render = function (html) { const r = origRender2(html); setTimeout(ensurePill, 300); return r; };
})();
