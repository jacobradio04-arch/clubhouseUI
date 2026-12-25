/* پرشین کلاب — چانک اتاق زنده (lazy-load: فقط در نخستین ورود به اتاق) */
/* ── اتاق کامل ── */
/* آگورا — فالبک AppID (فلگ enableAgoraFallback):
   اولویت با AppID پاسخ join_channel؛ اگر پاسخ شناسهٔ اپ نداد و فلگ روشن بود،
   از AppID شناختهشدهٔ وب استفاده میشود. فلگ خاموش = بدون AppID سرور وارد آگورا نمیشویم. */
/* خواندن امن فلگهای pc-flags.js — هر قابلیت گیت میشود */
function pcFlag(name) { return !!(window.__pc_flags && window.__pc_flags[name]); }
const PC_FALLBACK_APPID = "938de3e8055e42b281bb8c6f69c21f78";
function pcAgoraAppId(joinResp) {
  const resp = joinResp || {};
  const fromSrv = resp.app_id || resp.appid || resp.agora_app_id || "";
  if (fromSrv) return String(fromSrv);
  if (window.__pc_flags && window.__pc_flags.enableAgoraFallback) return PC_FALLBACK_APPID;
  return ""; /* فلگ خاموش: فالبک انجام نمیشود */
}
function roomEndedScreen(code) {
  /* صفحهٔ صادقانهٔ «اتاق تمام شد» — مشترک بین ورود به اتاق و پایان وسط نشست؛
     دکمهٔ ریپلی همان کد را با joinReplay باز میکند (join_replay_channel در همان مسیر رسمی) */
  render(topbar("اتاق", "بازگشت", () => homeScreen()) + `<div class="page"><div class="card" style="text-align:center;padding:28px 16px">
    <div style="margin:12px 0 4px;font-weight:700">اتاق تمام شد</div>
    <div class="s">این اتاق دیگر زنده نیست — میتوانی ریپلی آن را گوش بدهی</div>
    <button class="btn" id="replay-go" style="margin-top:16px">پخش ریپلی</button>
    <button class="btn sm" id="ended-home" style="margin-top:8px">بازگشت به خانه</button></div></div>`);
  const rg = document.getElementById("replay-go");
  if (rg) rg.onclick = () => (typeof joinReplay === "function" ? joinReplay({ channel: code }) : toast("ریپلی این اتاق در دسترس نیست"));
  const eh = document.getElementById("ended-home");
  if (eh) eh.onclick = () => homeScreen();
}
async function roomScreen(code) {
  /* نرمالسازی ورودی: هر مسیری که رکورد channel (آبجکت) را پاس داده باشد کد واقعی بیرون میآید —
     ورود با شناسهٔ نامعتبر هرگز join_channel با [object Object] نمیزند */
  if (code && typeof code === "object") code = code.channel || code.channel_id || code.code || "";
  if (typeof code !== "string" || !code.trim() || code === "[object Object]") { toast("شناسهٔ این اتاق معتبر نیست — از کارت دیگری وارد شو"); return homeScreen(); }
  /* فیکس دوبل بوت اتاق: اگر همین اتاق در جریان بوت/زنده است، roomScreen دوم هرگز join دوباره نمیزند —
     (ROOMKEEP دوبار + دو subscription آگورا روی همان گوینده = اکو)؛ خروج واقعی S._roomBoot را پاک میکند */
  if (S._roomBoot === code && S.roomCode === code) {
    /* گارد دوبل بوت فقط وقتی معنا دارد که کاربر واقعاً روی صفحهٔ اتاق است —
       فیکس «بازگشت به اتاق»: اگر در خانه/صفحهٔ دیگر است، ورود کامل دوباره انجام شود */
    if (document.getElementById("speakers")) { diagDraw("ROOM: roomScreen تکراری برای همین اتاق رد شد — تکثیر بلوک شد"); return; }
    S._roomBoot = null;
  }
  S._roomBoot = code;
  S.roomCode = code;
  S._enteringRoom = true; /* ورود به اتاق: render نباید آن را «ترک اتاق» بفهمد */
  S._handRaised = false;
  try { localStorage.setItem("ch_room", code); localStorage.setItem("ch_room_t", String(Date.now())); } catch (e) {}
  render(topbar("اتاق", "بازگشت", () => homeScreen()) + `<div class="page"><div class="note">در حال ورود…</div></div>`);
  const j = await api("join_channel", { channel: code });
  // پاسخ join_channel فیلدها را در ریشه میدهد (users و …)
  S._lastJoinResp = j; /* برای فالبک AppID آگورا */
  const ch = (j.channel && typeof j.channel === "object" && Array.isArray(j.channel.users)) ? j.channel : j;
  /* فیکس sync وضعیت اتاق: وضعیت واقعی فقط از پاسخ تازهٔ join_channel — اتاق تمامشده یا
     غیرقابلعضویت هرگز صفحهٔ «زنده» با کش کهنه باز نمیکند؛ صفحهٔ صادقانهٔ «اتاق تمام شد» */
  if (j.success === false || j.should_leave || /invalid request|invalid channel|not a valid/i.test(String(j.error_message || ""))) {
    S._roomBoot = null; S.roomCode = ""; S._enteringRoom = false;
    try { localStorage.removeItem("ch_room"); localStorage.removeItem("ch_room_t"); } catch (e) {}
    roomEndedScreen(code);
    return;
  }
  S.roomChannelId = ch.channel_id || j.channel_id;
  const token = j.token || findToken(j);
  /* فیکس PAM: اگر پاسخ join گرانت واقعی PubNub داشت، فقط همینجا به لایهٔ realtime داده شود —
     هرگز توکن اپ (S.token) بهعنوان authKey PubNub فرستاده نشود (رفع شدن = PNAccessDenied). */
  if (window.Realtime) {
    /* فیکس PAM: ورود عمیق به اتاق هم باید لایهٔ لحظهای را بوت کند — rtBoot فقط در homeScreen صدا میشود */
    if (Realtime.state() === "init") { try { Realtime.init({ token: S.token, uid: S.uid, deviceId: S.deviceId }); } catch (e) {} }
    const pam = j.pubnub_token || j.pubnub_auth_key || j.pam_auth_key || (j.pubnub && (j.pubnub.auth_key || j.pubnub.token)) || null;
    if (pam && typeof pam === "string" && pam.length > 10) Realtime.setAuth(pam);
    Realtime.joinRoom(code, S.roomChannelId);
  }
  drawRoom(ch, token, j);
  refreshRoom();
}
function drawRoom(ch, rtcToken, joinResp) {
  const code = S.roomCode;
  /* نقش کاربر فقط از پاسخ واقعی join_channel: is_moderator خودش در users،
     is_club_admin پاسخ، و قابلیتهای واقعی user_capabilities */
  const myId = String((joinResp && joinResp.user_profile_id) || S.uid || "");
  const selfU = (ch.users || []).find(u => String(u.user_id) === myId) || null;
  const cap = (joinResp && joinResp.user_capabilities) || {};
  /* نقش گوینده/شنونده فقط از پاسخ واقعی join_channel — حالت تماشاچی مقابل گوینده */
  const isSpeaker = !!(selfU && (selfU.is_speaker || selfU.is_moderator || selfU.is_mod));
  S._isSpeaker = isSpeaker;
  const isRoomMod = !!(selfU && selfU.is_moderator) || !!(joinResp && joinResp.is_club_admin) || !!(cap.can_mute_speakers || cap.can_end_room || cap.can_edit_room_title || cap.can_remove_speakers);
  S.users = ch.users || [];
  S.isRoomMod = isRoomMod;
  S.emojiOptions = ch.emoji_reaction_options || joinResp.emoji_reaction_options || null;
  S.roomTopic = ch.topic || code;
  /* نام هاوس برای نشست رسانهای اتاق (MediaSession artist) — از پاسخ واقعی اگر باشد */
  S.roomHouse = (ch.social_club && ch.social_club.name) || ch.club_name || ch.house_name || S.roomHouse || "";
  const _cl = ch.club || ch.social_club || {};
  S.roomClubId = _cl.social_club_id || _cl.club_id || ch.club_id || S.roomClubId || "";
  /* سازندهٔ اتاق فقط از پاسخ واقعی — بج «میزبان» از همین شناسه */
  S.roomCreatorId = ch.creator_profile_id || ch.creator_user_id || joinResp.creator_profile_id || null;
  /* هدر اتاق به سبک اپ رسمی: تاپیک + دکمهٔ اطلاعات و اشتراکگذاری در نوار بالا */
  const infoSvg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>';
  const shareSvg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="6" r="2.5"/><circle cx="17" cy="18" r="2.5"/><path d="M8.2 10.8l6.6-3.6M8.2 13.2l6.6 3.6"/></svg>';
  render(topbar(ch.topic || code, "بازگشت", () => { homeScreen(); },
      `<button class="tb-act" id="rh-search" aria-label="جستجوی کاربران در اتاق"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></button>` +
      `<button class="tb-act" id="rh-info" aria-label="اطلاعات اتاق">${infoSvg}</button>` +
      `<button class="tb-act" id="rh-share" aria-label="اشتراکگذاری اتاق">${shareSvg}</button>`) + `
    <div class="page room-page">
      <div class="room-cols">
        <div class="rc-stage">
          <div class="card">
            <div class="rc-hero"><div class="t">${esc(ch.topic || "")}</div>
            <div class="s" id="rc-counts">…</div></div>
            <div class="room-stat" id="room-stat" title="وضعیت صدا و بروز رسانی"><span class="rs-dot"></span><span id="rs-tx">در حال اتصال…</span></div>
            <div id="room-link-bar" class="rlink-bar" style="display:none"></div>
            <div class="room-vol"><span class="rv-l">حجم صدا</span><input type="range" id="room-vol" min="0" max="100" value="100" aria-label="کنترل حجم صدای اتاق"></div></div>
          ${isRoomMod ? '<div class="sec-h"><span>روی صحنه</span><a class="link" id="mod-tools">ابزار مدیریت</a></div>' : '<div class="sec-h"><span>روی صحنه</span></div>'}
          <div class="grid" id="speakers"></div>
          <div class="sec-h side-h"><button class="li-toggle" id="li-tgl" aria-label="بازکردن/بستن فهرست شنوندگان"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><span>شنوندگان <b class="li-count" id="li-count"></b></span></div>
          <div class="grid" id="listeners"></div>
        </div>
        <div class="rc-side">
          <button class="btn sm" id="b-rinvite" style="width:100%;margin-top:8px">دعوت دوستان به اتاق</button>
          <div id="poll-sec" style="display:none"><div class="sec-h"><span>نظرسنجی</span></div>
          <div id="poll"></div></div>
          <div class="sec-h"><span>دستهای بالا</span></div>
          <div id="hands"><div class="note">هنوز دستی بالا نشده — اولین نفر باش و صدا بگیر</div></div>
          ${(isRoomMod || isSpeaker) ? dbtPanelHtml() : ""}
          <div class="diagbox" id="rdiag" style="display:none"></div>
        </div>
        <div class="rc-feed">
          <div class="sec-h"><span>کامنتهای زندهٔ اتاق</span><span class="lc-count" id="lc-count"></span></div>
          <div class="lc-cap" id="lc-cap" style="display:none"></div>
          <div class="lc-wrap">
            <div class="lc-feed" id="lc-feed"><div class="lc-sk"></div><div class="lc-sk lc-sk2"></div><div class="lc-sk lc-sk3"></div></div>
            <button class="lc-new" id="lc-new" aria-label="رفتن به پیامهای تازه" style="display:none">جدید<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button>
            <div class="chat-bar lc-bar"><input id="lc-in" placeholder="کامنت…" maxlength="280"><button class="send-btn" id="lc-go" aria-label="ارسال">↑</button></div>
          </div>
          <div class="sec-h"><span>واکنشها</span></div>
          <div class="rx-wrap"><div class="row" id="reactions"></div></div>
          <div class="sec-h cap-h"><button class="li-toggle" id="cap-tgl" aria-label="بازکردن/بستن زیرنویس زندهٔ اتاق"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><span>زیرنویس زندهٔ اتاق</span><span class="lc-count" id="cap-state"></span></div>
          <div class="cap-body" id="cap-body" style="display:none">
            <div class="cap-note">رونویسی زنده با تأخیر حدود ۱۰ تا ۳۰ ثانیه پس از گفتن هر جمله میرسد (طول چانک صوتی + پردازش روی پردازندهٔ سرور) — آنی و دومهم نیست و این محدودیت واقعی سرویس است.</div>
            <div class="cap-users" id="cap-users"></div>
            <div class="cap-lines" id="cap-lines"><div class="note">زیرنویس زنده خاموش است — زیرنویس هر گوینده را جداگانه روشن کن تا صدایش رونویسی شود.</div></div>
          </div>
        </div>
      </div>
      <div class="rx-float" id="rx-float" aria-hidden="true"></div>
      <div class="dock-spacer"></div>
    </div>`);
  document.body.classList.add("room-wide");
  const rt = document.getElementById("rdiag-tgl");
  if (rt) rt.onclick = () => { const d = document.getElementById("rdiag"); d.style.display = d.style.display === "none" ? "block" : "none"; };
  drawUsers();
  /* دستبلندی واقعی: raise/lower با become_speaker (پراب زنده: raise_hand → 404) */
  const hand = async () => {
    const btn = document.getElementById("b-hand");
    const raiseNext = !S._handRaised;
    if (btn) btn.disabled = true;
    const r = await api("become_speaker", { channel: code, channel_id: S.roomChannelId, raise_hands: raiseNext, unraise_hands: !raiseNext }).catch(e => netFail(e, true));
    if (btn) btn.disabled = false;
    if (r.success !== false && r.error_message == null) {
      S._handRaised = raiseNext;
      if (btn) { btn.textContent = raiseNext ? "پایین دست" : "دست"; btn.classList.toggle("rd-hand-up", !!raiseNext); btn.setAttribute("aria-pressed", String(raiseNext)); }
      /* موقعیت واقعی در صف از دادهٔ سرور — بدون عدد جعلی */
      const q = await api("get_handraise_queue?channel=" + encodeURIComponent(code), null).catch(() => null);
      const hs = (q && q.success !== false) ? (q.handraises || q.handraise_queue || q.queue || []) : [];
      const myIdx = hs.findIndex(h => String((h.user_profile || {}).user_id || h.user_id) === String(S.uid));
      toast(raiseNext ? (myIdx >= 0 ? "دستت بالا رفت — نفر " + toFaDigits(myIdx + 1) + " در صف دعوت به صحنه" : "دستت بالا رفت — در انتظار مدیر") : "دستت پایین آمد");
    } else {
      const m = faSrvErr(r.error_message) || "دست بالا نبرد — کمی بعد دوباره امتحان کن";
      toast(m);
    }
    loadHands();
  };
  let hb = document.getElementById("b-hand");
  // دکمهٔ دست در tabbar جا ندارد؛ با نوار ابزار اتاق:
  document.querySelector(".topbar span").insertAdjacentHTML("afterend", "");
  const tools = document.createElement("div"); tools.className = "room-dock";
  const micSvg = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg>';
  const handSvg = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 11V6a1.5 1.5 0 0 0-3 0v4"/><path d="M15 10V4.5a1.5 1.5 0 0 0-3 0V10"/><path d="M12 10V5.5a1.5 1.5 0 0 0-3 0V11"/><path d="M9 11.5V8a1.5 1.5 0 0 0-3 0v6a7 7 0 0 0 14 0"/></svg>';
  const modSvg = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>';
  const reactSvg = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c.9 1.2 2.1 1.8 3.5 1.8s2.6-.6 3.5-1.8"/><circle cx="9" cy="9.6" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="9.6" r="1" fill="currentColor" stroke="none"/></svg>';
  const speakerSvg = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
  const micSelfSvg = micSvg.replace("</svg>", '<path class="mp-slash" d="M4 4l16 16"/></svg>');
   tools.innerHTML =
    `<button class="rd-act" id="b-mute" aria-label="قطع صدای اتاق">${speakerSvg}<span class="rd-l">صدا</span></button>` +
  (S._isSpeaker ? `<button class="rd-act" id="b-mic" aria-label="میکروفون من">${micSelfSvg}<span class="rd-l">میک</span></button>` : "") +
    `<button class="rd-act" id="b-hand" aria-label="دست">${handSvg}<span class="rd-l">دست</span></button>` +
    `<button class="rd-act" id="b-react" aria-label="واکنش">${reactSvg}<span class="rd-l">واکنش</span></button>` +
    (isRoomMod ? `<button class="rd-act" id="b-rlink" aria-label="لینک اتاق">${modSvg}<span class="rd-l">لینک</span></button>` : "") +
    (isRoomMod ? `<button class="rd-act" id="b-mod" aria-label="ابزار مدیریت">${modSvg}<span class="rd-l">مدیریت</span></button>` : "") +
    `<button class="rd-leave" id="b-leave">خروج</button>`;
  /* دکمهٔ شناور کامنت‌ها — مودال فنری قابل باز/بسته در هر نقطهٔ صفحه */
  const cBtn = document.createElement("button");
  cBtn.className = "comments-fab"; cBtn.id = "b-comments";
  cBtn.setAttribute("aria-label", "کامنتهای زندهٔ اتاق");
  cBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12.2 3.6a8.9 8.9 0 0 1 0 17.8c-1.5 0-2.9-.3-4.1-.9l-4.5 1.2a.7.7 0 0 1-.86-.88l1.3-4.2a8.9 8.9 0 0 1 8.16-13z"/></svg><span>کامنتها</span>';
  document.body.appendChild(cBtn);
  const cOv = document.createElement("div"); cOv.className = "comments-ov"; cOv.id = "comments-ov";
  const cSh = document.createElement("div"); cSh.className = "comments-sheet"; cSh.id = "comments-sheet";
  cSh.innerHTML = `<div class="comments-grab" aria-hidden="true"></div>
    <div class="comments-head"><span>کامنتهای زندهٔ اتاق</span><button class="comments-close" id="c-sh-close" aria-label="بستن"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="comments-host" id="comments-host"></div>`;
  cOv.appendChild(cSh); document.body.appendChild(cOv);
  let commentsModalOpen = false;
  const openComments = () => {
    if (commentsModalOpen) return; commentsModalOpen = true;
    const feed = document.querySelector(".rc-feed"); const host = document.getElementById("comments-host");
    if (feed && host) host.appendChild(feed); /* جابجایی واقعی node — وضعیت و eventها حفظ میشوند */
    document.getElementById("lc-in") && document.getElementById("lc-in").setAttribute("autocomplete", "off");
    cOv.classList.add("show"); document.body.classList.add("sheet-open");
    const onKey = (e) => { if (e.key === "Escape") closeComments(); };
    window.addEventListener("keydown", onKey);
    cOv._esc = onKey;
  };
  const closeComments = () => {
    if (!commentsModalOpen) return; commentsModalOpen = false;
    /* فید در host مودال میماند — برگشت به بدنهٔ اتاق ممنوع (فرمان کارفرما: باکس ایستا هرگز نمایش داده نشود) */
    cOv.classList.remove("show"); document.body.classList.remove("sheet-open");
    if (cOv._esc) { window.removeEventListener("keydown", cOv._esc); cOv._esc = null; }
  };
  const clubLink = document.getElementById("rc-club-link");
  if (clubLink) clubLink.onclick = () => { const cl = ch.club || ch.social_club || {}; const cid = cl.social_club_id || cl.club_id || cl.slug || cl.name; if (typeof clubScreen === "function" && cid != null) clubScreen(cid); else toast("صفحهٔ هاوس در دسترس نیست"); };
  cBtn.onclick = openComments;
  cOv.onclick = (e) => { if (e.target === cOv) closeComments(); };
  /* مسیر واحد فاب کامنتها: app.js هر ۱٫۵ ثانیه onclick را بازمیگذارد —
     پس مسیر دروناتاق باید همان openComments باشد (جابجایی node فید به host مودال)،
     وگرنه مودال با #comments-host خالی باز میشد (باگ فید خالی دروناتاق) */
  window.__openCommentsInRoom = () => { if (commentsModalOpen) closeComments(); else openComments(); };
  const shClose = document.getElementById("c-sh-close"); if (shClose) shClose.onclick = closeComments;
  S._closeCommentsModal = closeComments;

  /* ── نوار واحد (فرمان کارفرما: همه در یک نوار — نه دو ردیف موازی):
     آواتار اعضا + شمارنده داخل خود داک؛ پیل جدا (ch-pill) با دکمههای تکراری واکنش/دست حذف شد. ── */
  document.querySelectorAll(".ch-pill").forEach(e => e.remove());
  const peopleSvgCluster = `<div class="chp-left" id="chp-people" aria-label="اعضای اتاق">
       <div class="chp-stack" id="chp-stack"></div>
       <span class="chp-count" id="chp-count">+0</span>
     </div>`;
  document.body.appendChild(tools);
  tools.insertAdjacentHTML("afterbegin", peopleSvgCluster);
  window.__chPillUpdate = () => {
    const us = S.users || [];
    const stack = document.getElementById("chp-stack"); const cnt = document.getElementById("chp-count");
    if (!stack || !cnt) return;
    const sp = us.filter(u => u.is_speaker || u.is_moderator || u.is_mod);
    const show = (sp.length ? sp : us).slice(0, 3);
    stack.innerHTML = show.map(u => {
      const src = u.photo_url || (u.user_profile && u.user_profile.photo_url) || "";
      const nm = (u.name || u.username || "؟");
      return src
        ? `<img class="chp-av" src="${esc(src)}" alt="${esc(nm)}" loading="lazy">`
        : `<span class="chp-av chp-av-txt">${esc((nm[0] || "؟").toUpperCase())}</span>`;
    }).join("");
    cnt.textContent = "+" + Math.max(0, us.length - show.length);
  };
  window.__chPillUpdate();
  /* دو کنترل جدا: «صدا» = شنیدن صدای اتاق (خروجی) — «میک» = میکروفون خود گوینده (ورودی) */
  const muteBtn = document.getElementById("b-mute");
  muteBtn.classList.toggle("rd-dim", S._audioMuted === true);
  muteBtn.onclick = () => setRoomAudioMuted(!(S._audioMuted === true));
  const micBtn = document.getElementById("b-mic");
  if (micBtn) micBtn.onclick = () => micBtnAction();
  updateMicStatusAll(); /* پیل هدر + دوحالت دکمهٔ میک از لحظهٔ ورود به اتاق (فرمان مالک) */
  /* اسلایدر حجم صدای اتاق — کنترل پخش ورودی (ترکهای ریموت) بدون دست زدن به میک خودم */
  const volEl = document.getElementById("room-vol");
  if (volEl) { volEl.value = String(S._roomVol ?? 100); volEl.oninput = () => setRoomVolume(Number(volEl.value)); }
  document.getElementById("b-react").onclick = () => roomReactionSheet(code);
  /* هدر اتاق: اطلاعات + اشتراکگذاری */
  const rhi = document.getElementById("rh-info"); if (rhi) rhi.onclick = () => roomInfoSheet(code);
  const rhs = document.getElementById("rh-share"); if (rhs) rhs.onclick = () => roomInfoSheet(code, true);
  /* جستجوی درونکانالی کاربران — search_channel_users (GET ?channel&query؛ پراب زنده: endpoint زنده است) */
  const rhs2 = document.getElementById("rh-search");
  if (rhs2) rhs2.onclick = () => {
    const bg = document.createElement("div"); bg.className = "sheet-bg";
    const sh = document.createElement("div"); sh.className = "sheet chat-sheet";
    sh.innerHTML = `<div class="chat-sheet-grip"></div><div class="sheet-title">جستجوی کاربر در اتاق</div>
      <div class="chat-bar"><input id="rcu-q" placeholder="نام کاربر داخل این اتاق…"><button class="send-btn" id="rcu-go" aria-label="جستجو">↑</button></div>
      <div id="rcu-res"><div class="note dm-empty">نامی بنویس تا داخل همین اتاق جستجو شود</div></div>`;
    document.body.appendChild(bg); document.body.appendChild(sh);
    bg.onclick = () => { bg.remove(); sh.remove(); };
    const box = document.getElementById("rcu-res");
    const run = async () => {
      const q = document.getElementById("rcu-q").value.trim();
      if (!q) return;
      box.innerHTML = `<div class="skel-line w80"></div><div class="skel-line w60"></div>`;
      const r = await api("search_channel_users?channel=" + encodeURIComponent(code) + "&query=" + encodeURIComponent(q), null, { quiet: true }).catch(e => netFail(e, true));
      /* گارد «Channel is required»: بدون کد اتاق، upstream این پیام خام را میدهد — گارد کلاینت */
      if (!code || r.success === false && /channel is required/i.test(String(r.error_message || ""))) { const el = document.getElementById("rcu-res"); if (el) el.innerHTML = '<div class="note dm-empty">کد اتاق در دسترس نیست — اتاق را دوباره باز کن</div>'; return; }
      if (!box.isConnected) return;
      const us = (r && r.users) || (r && r.profiles) || [];
      if (r && r.success === false) { box.innerHTML = `<div class="note">${esc(r.error_message || "جستجو در اتاق ناموفق بود")}</div>`; return; }
      if (!us.length) { box.innerHTML = `<div class="note dm-empty">کسی با این نام در اتاق نیست</div>`; return; }
      box.innerHTML = "";
      us.forEach(u => {
        const el = $(`<div class="row-cell">${avatarHtml(u, 36)}<div style="flex:1;cursor:pointer"><div class="t">${esc(u.name || "")}</div><div class="s">${esc((u.username || "") + (u.is_speaker ? " · روی صحنه" : ""))}</div></div><button class="mini">نمایه</button></div>`);
        el.querySelector("[style*=flex\\:1]").onclick = () => { bg.click(); profileScreen(u.user_id); };
        el.querySelector(".mini").onclick = () => { bg.click(); profileScreen(u.user_id); };
        box.appendChild(el);
      });
    };
    document.getElementById("rcu-go").onclick = run;
    document.getElementById("rcu-q").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); run(); } });
    setTimeout(() => { const i = document.getElementById("rcu-q"); if (i) i.focus(); }, 300);
  };
  /* پیل ظریف وضعیت صدا/polling — تازه شود */
  setTimeout(updateRoomStat, 900);
  /* بازیابی حالت دست بالا اگر در همین نشست قبلاً بالا برده (رندر مجدد اتاق نباید حالت را پاک کند) */
  if (S._handRaised) { const hb0 = document.getElementById("b-hand"); if (hb0) { hb0.textContent = "پایین دست"; hb0.classList.add("rd-hand-up"); } }
  /* ورود خودکار به صدا — بدون تاچ؛ اگر مرورگر اجازهٔ پخش نداد دکمهٔ لمس ظاهر میشود */
  if (S._autoAudioCode !== code) {
    S._autoAudioCode = code;
    setTimeout(() => joinAudio(code, rtcToken, false), 800);
  }
  wireAudioAutoResume(); /* رزومهٔ خودکار صدا روی visibilitychange/focus + نگهبان آرام (فیکس ۱۷۹۸۵۰۰۱۰۶) */
  const ad = document.getElementById("b-audiodiag"); if (ad) ad.onclick = () => audioDiag(code, rtcToken);
  const riv = document.getElementById("b-rinvite");
  if (riv) riv.onclick = () => roomInviteSheet(code);
  document.getElementById("b-hand").onclick = hand;
  const bm = document.getElementById("b-mod");
  /* لینک معرفی اتاق — فقط مدیر */
  const brl = document.getElementById("b-rlink");
  if (brl) brl.onclick = () => { const bar = document.getElementById("room-link-bar"); roomLinkSheet(bar && bar.dataset.sig ? bar.dataset.sig : ""); loadRoomLink(); };
  /* R2: ابزارهای مدیر از ماژول roommod.js (RoomMod.open) — modSheet فقط فالبک اگر ماژول لود نشده باشد */
  if (bm) bm.onclick = () => window.__loadRoomMod().then(() => (window.RoomMod ? RoomMod.open() : modSheet())).catch(() => modSheet());
  /* تشویق فقط وقتی 👏 در گزینههای واقعی سرور هست — در ردیف واکنشها؛ بدون دکمهٔ بیمعنا در بلوک پایین */
  const clapSvg = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12 6.2 8.6a1.7 1.7 0 0 1 3-1.6L11 10"/><path d="M11 10 8.8 5.6a1.7 1.7 0 0 1 3-1.6l2.5 4.8"/><path d="M14.3 8.8 13 6.4a1.7 1.7 0 0 1 3-1.6l1.9 3.6a10 10 0 0 1 1 4.4c0 3.9-3 6.6-6.9 6.2-2.9-.3-4.6-1.5-6-3.7L4 12.6a1.7 1.7 0 0 1 2.9-1.7l1.4 1.8"/></svg>';
  const wireClap = () => {
    const rx = document.getElementById("reactions");
    if (!rx || !Array.isArray(S.emojiOptions) || !S.emojiOptions.includes("👏")) return;
    const b = document.createElement("button");
    b.className = "rd-clap"; b.setAttribute("aria-label", "تشویق"); b.innerHTML = clapSvg;
    b.onclick = async () => {
      b.disabled = true;
      const r = await api("emoji_reaction", { channel: code, emoji: "👏" }).catch(e => netFail(e, true));
      if (r.success !== false && r.error_message == null) spawnUserReaction(S.uid, "👏");
      b.disabled = false;
      toast(r.success !== false && r.error_message == null ? "تشویق فرستاده شد" : (faSrvErr(r.error_message) || "تشویق فرستاده نشد — کمی بعد دوباره"));
    };
    rx.appendChild(b);
  };
  wireClap();
  const _wireClapAfterLoad = setInterval(() => { if (document.getElementById("reactions") && Array.isArray(S.emojiOptions) && S.emojiOptions.includes("👏")) { if (!document.getElementById("reactions").querySelector(".rd-clap")) wireClap(); clearInterval(_wireClapAfterLoad); } }, 1500);
  setTimeout(() => clearInterval(_wireClapAfterLoad), 15000);
  /* پسزمینهٔ صدا: هندل سراسری در app.js — در اینجا هر رندر اتاق لیسنسر تکراری ثبت نمیشود */
  
/* ── web_listener_leave — خروج نشست شنوندهٔ وب ──
   منبع: باندل رسمی وب (WEB_LISTENER_LEAVE) — POST {session_id, staff_token?} — endpoint UNVERIFIED روی تونل ما.
   گیت فلگ: enableGuestJoin (خانوادهٔ web listening مهمان). session فقط وقتی نشست مهمان وب خودمان ثبت شده باشد فرستاده میشود. */
function webListenerLeave(code) {
  try {
    if (!(window.__pc_flags && window.__pc_flags.enableGuestJoin)) return;
    const sid = S.webListenerSessionId;
    if (!sid) return; /* نشست وب-لیسنر ثبت نشده — تماس بیهوده نمیزنیم */
    S.webListenerSessionId = null;
    api("web_listener_leave", { channel: code, session_id: sid }, { quiet: true }).catch(() => {});
  } catch (e) { /* خروج UI نباید بهخاطر leave کمکی بشکند */ }
}
window.webListenerLeave = webListenerLeave;

document.getElementById("b-leave").onclick = async () => {
    const lr = await leaveChannelSafe(code, "b-leave").catch(() => null);
    if (lr.success === false) toast("خروج از اتاق ثبت نشد — " + (lr.error_message || "ناموفق"));
    webListenerLeave(code); /* خروج شنوندهٔ وب — فلگ-گیت */
    S.roomCode = ""; S.roomTopic = "";
    roomKeeperDisarm(); /* نگهدارنده + MediaSession paused + Wake Lock — قبل از تخلیهٔ کامل */
    try { localStorage.removeItem("ch_room"); localStorage.removeItem("ch_room_t"); } catch (e) {} /* خروج واقعی = کلید بازیابی هم پاک شود */
    if (window.Realtime) Realtime.leaveRoom();
    if (S.roomTimer) clearInterval(S.roomTimer);
    if (S.pingTimer) { clearInterval(S.pingTimer); S.pingTimer = null; } /* پینگ اتاق نباید پس از خروج ادامه یابد */
    if (S.agora) { try { S.agora.leave(); } catch (e) {} S.agora = null; }
    S._audioAttached = new Set(); S._subState = {}; S._blockedAudio = []; S._audioJoining = false; S._roomBoot = null; /* فیکس دوبل: teardown کامل صوت */
    capStopAll(); /* فاز ۲: ریکوردرها/تایمر/صف زیرنویس کامل تخلیه شود — leak صفر */
    dbtStopAll(); /* زمانسنج مناظره: تیک و وضعیت نوبت کامل تخلیه شود */
    dbtVoteStopAll(); /* رأیگیری مناظره: تایمر شمارش تخلیه شود */
    /* تخلیهٔ میک: ترک بسته شود و پرچم publish ریست — ورود بعدی میک تازه میگیرد */
    try { if (S._micTrack && S._micTrack.close) S._micTrack.close(); } catch (e) {}
    S._micTrack = null; S._micPublished = false; S._micMuted = false;
    jrTeardownAllAudio();
    teardownRoomAudio();
    try { if (S._closeCommentsModal) S._closeCommentsModal(); } catch (e) {}
    document.querySelectorAll(".comments-ov,.comments-fab").forEach(e => e.remove()); /* نشت صفر */
    document.querySelectorAll(".ch-pill").forEach(e => e.remove()); /* پیل اتاق — نشت صفر */
    document.querySelectorAll("#room-pill,.host-fab,.audio-unlock-pill,.room-dock,#mic-meter,.rx-float").forEach(e => e.remove()); /* فرمان کارفرما: هیچ بقایای رابط اتاق بعد از خروج نماند */
    updateMiniPlayer();
    homeScreen();
  };
  const lcGo = document.getElementById("lc-go");
  const lcSend = async () => {
    const mi = document.getElementById("lc-in"); const t = mi ? mi.value.trim() : ""; if (!t) return;
    if (t[0] === "/") { if (mi) mi.value = ""; try { await roomSlash(t); } catch (e) { toast("فرمان اجرا نشد"); } return; }
    if (S._chatClosed) { toast("مدیر چت این اتاق را بسته است — کامنتها فقط خواندنیاند"); return; }
    if (lcGo) lcGo.disabled = true;
    const r = await api("send_channel_message", { channel: code, message: t });
    if (r.success) { if (document.getElementById("lc-in")) document.getElementById("lc-in").value = ""; appendOwnComment(t); loadLiveComments(true); }
    else {
      const em = r.error_message || "";
      if (/disable|closed|chat|message/i.test(em)) { S._chatClosed = true; setChatClosedBanner(true); toast("مدیر چت اتاق را بسته است"); }
      else toast("کامنت ارسال نشد — " + (faSrvErr(em) || em || "خطای نامشخص سرور؛ کمی بعد دوباره تلاش کن"));
    }
    if (lcGo) lcGo.disabled = false;
  };
  if (lcGo) lcGo.onclick = lcSend;
  const lcIn = document.getElementById("lc-in");
  if (lcIn) lcIn.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); lcSend(); } };
  /* قفل هوشمند به ته + قرص «جدید»: وقتی کاربر بالای فید است و پیام تازه میرسد، قرص میآید؛ لمس = پرش به ته */
  const lcFeedEl = document.getElementById("lc-feed");
  const lcNew = document.getElementById("lc-new");
  if (lcFeedEl && lcNew) {
    lcFeedEl.addEventListener("scroll", () => {
      const far = lcFeedEl.scrollHeight - lcFeedEl.scrollTop - lcFeedEl.clientHeight > 120;
      if (far) lcNew.style.display = "flex";
      else lcNew.style.display = "none";
    }, { passive: true });
    lcNew.onclick = () => { lcFeedEl.scrollTop = lcFeedEl.scrollHeight; lcNew.style.display = "none"; };
  }
  startLiveComments(code);
  if (window.Realtime) Realtime.joinRoom(S.roomCode, S.roomChannelId); /* subscribe channel.{cid} + channel_user.{cid}.{uid} — لحظهای */
  /* رویداد invite_speaker لحظهای: شیت قبول/رد واقعی بهجای رفرش خام — یکبار سیم میشود، هر رندر اتاق هندلر تکراری نمیسازد */
  if (window.Realtime && !S._inviteWired) {
    S._inviteWired = true;
    Realtime.on("room_event", (ev) => {
      if (!ev || ev.type !== "invite_speaker") return;
      if (S.roomCode) inviteSpeakerSheet(S.roomCode);
    });
  }
  const mt = document.getElementById("mod-tools");
  /* R2: اتصال به RoomMod (roommod.js) — فالبک modSheet */
  if (mt) mt.onclick = () => window.__loadRoomMod().then(() => (window.RoomMod ? RoomMod.open() : modSheet)).catch(() => modSheet);
  if (!S.pingTimer && code) S.pingTimer = setInterval(() => { if (pollDue("ping", 30000)) api("active_ping", { channel: S.roomCode }).catch(e => netFail(e, true)); }, 30000);
  const oc = document.getElementById("open-chat");
  if (oc) oc.onclick = () => chatSheet();
  loadPoll(); loadHands(); loadReactions();
  capInit(); /* فاز ۲: زیرنویس زندهٔ اتاق — پنل جمعشدنی زیر فید کامنتها */
  dbtInit(isRoomMod, isSpeaker); /* زمانسنج سخنرانان (مناظره فاز ۱) — فقط مدیر و گوینده */
  roomEnterFx();
  if (S.roomTimer) clearInterval(S.roomTimer);
  S.roomTimer = setInterval(() => { if (window.Realtime && Realtime.isLive()) return; if (S.roomCode && pollDue("room", 5000)) refreshRoom(); }, 5000); /* لحظهای زنده → رفرش لازم نیست؛ هوشمند: اتاق فعال ۵s، خانه ۱۵s، idle ۶۰s، تب پسزمینه صفر */
}
/* آزمایشگاه تست نقش حذف شد (فرمان کارفرما 2026-12-19) — gیت نقش R5 خودش در drawUsers برقرار است */
/* آزمایشگاه تست نقش حذف شد — فرمان کارفرما 2026-12-19؛ گیت نقش R5 خودش در drawUsers برقرار است */ /* حذف‌شده — فرمان کارفرما */

/* ── شیت دعوت دوستان به اتاق — افراد واقعی از سرور، دعوت با invite_to_existing_channel {channel, user_id} ── */
async function roomInviteSheet(code) {
  if (!code) return;
  const sh = document.createElement("div"); sh.className = "sheet";
  sh.innerHTML = `<div class="sheet-handle"></div><div class="sheet-title">دعوت دوستان به اتاق</div>
    <button class="mini" id="riv-link" style="width:100%;margin-bottom:6px">لینک دعوت اتاق (کپی/اشتراک)</button>
    <input id="riv-q" placeholder="جستجوی نام…" style="width:100%;margin-bottom:6px">
    <div class="rinv-list" id="rinv-list"><div class="sk" style="height:56px"></div><div class="sk" style="height:56px"></div></div>
    <button class="mini" id="rinv-close" style="width:100%;margin-top:10px">بستن</button>`;
  const bgel = document.createElement("div"); bgel.className = "sheet-bg";
  document.body.appendChild(bgel); document.body.appendChild(sh);
  bgel.onclick = () => { bgel.remove(); sh.remove(); };
  const lk = document.getElementById("riv-link");
  if (lk) lk.onclick = () => window.__loadHA().then(() => HA.openInviteLink({ type: "room", id: code })).catch(() => toast("پنل لینک دعوت بارگذاری نشد"));
  requestAnimationFrame(() => sh.classList.add("show"));
  /* کاندیدها = افراد پیشنهادی با دلیل + گویندگان اخیر (هر دو دادهٔ واقعی سرور، ادغام با حذف تکراری) */
  const [sg, rc] = await Promise.all([
    api("get_followers_to_follow", { page_size: 20 }).catch(() => null),
    api("get_recent_channels_speakers").catch(() => null),
  ]);
  const box = document.getElementById("rinv-list"); if (!box) { bgel.click(); return; }
  const seen = new Set(); const people = [];
  (rc.users || []).concat(sg.users || []).forEach(u => {
    const k = String(u.user_id); if (!k || seen.has(k) || k === String(S.uid)) return;
    seen.add(k); people.push(u);
  });
  const list = document.getElementById("rinv-list");
  const draw = (q) => {
    const rows = people.filter(u => !q || (u.name || "").includes(q) || (u.username || "").includes(q));
    if (!rows.length) { list.innerHTML = `<div class="note">${people.length ? "کسی با این نام پیدا نشد" : "هنوز کسی برای دعوت در شبکهٔ تو نیست — بعد از فالو کردن افراد، اینجا پر میشود"}</div>`; return; }
    list.innerHTML = rows.slice(0, 40).map(u => `
      <div class="rinv-row" data-uid="${u.user_id}">
        ${avatarHtml(u, 40)}
        <div style="flex:1;min-width:0"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username || "")}${u.subtitle ? " · " + esc(u.subtitle) : ""}</div></div>
        ${isFollowedUser(u) ? '<span class="pill" data-invited-ok="1">دنبالشده</span>' : (u.follows_me ? `<span class="pill fb-back" data-fuid="${u.user_id}">فالو بک</span>` : "")}
        <button class="mini rinv-btn" data-uid="${u.user_id}">دعوت</button>
      </div>`).join("");
    list.querySelectorAll(".rinv-btn").forEach(b => {
      b.onclick = async (ev) => {
        ev.stopPropagation(); b.disabled = true;
        const r = await api("invite_to_existing_channel", { channel: code, user_id: Number(b.dataset.uid) }).catch(e => ({ success: false, error_message: e && e.message }));
        if (r.success !== false && r.error_message == null) { b.textContent = "دعوت شد"; toast("دعوت برای «" + (b.dataset.name || "کاربر") + "» فرستاده شد"); }
        else { b.disabled = false; toast(faSrvErr(r.error_message) || "دعوت ثبت نشد"); }
      };
      b.dataset.name = b.parentElement.querySelector(".t") ? b.parentElement.querySelector(".t").textContent : "";
    });
  };
  draw("");
  const qi = document.getElementById("riv-q");
  if (qi) qi.oninput = () => draw(qi.value.trim());
}
/* ── شیت ریاکشن اتاق — ایموجیها فقط از گزینههای واقعی سرور (emoji_reaction_options) ── */
async function roomReactionSheet(code) {
  if (!code) return;
  /* اگر گزینهها هنوز کش نشده، از get_channel بگیر — قبل از رندر شیت */
  if (!Array.isArray(S.emojiOptions) || !S.emojiOptions.length) {
    try { const g = await api("get_channel", { channel: code }); const ch = (g.channel && typeof g.channel === "object") ? g.channel : g; if (Array.isArray(ch.emoji_reaction_options) && ch.emoji_reaction_options.length) S.emojiOptions = ch.emoji_reaction_options; } catch (e) { /* گزینههای کششدهٔ قبلی کش میمانند — شیت پیام صادق میدهد */ }
  }
  const opts = Array.isArray(S.emojiOptions) ? S.emojiOptions : null;
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet rd-sheet";
  sh.innerHTML = `<div class="sheet-handle"></div><div class="rd-pop-head"><span class="sheet-title">واکنش بفرست</span><button class="rd-pop-x" id="rd-pop-x" aria-label="بستن"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    ${opts && opts.length ? `<div class="rd-pop-grid">${opts.map(e => `<button class="rd-pop-emo" data-e="${esc(e)}">${esc(e)}</button>`).join("")}</div>`
      : `<div class="note">واکنش در این اتاق فعال نیست — سرور گزینهٔ ایموجی برای این اتاق نداده است</div>`}
    ${pcFlag("enableGifReactions") ? '<button class="mini" id="rd-gif-tab" style="width:100%;margin-top:10px">جستجوی GIF</button><div id="rd-gif-box" style="display:none;margin-top:10px"></div>' : ""}
    <div class="rd-gift-note">واکنشهای پریمیوم (هدیه/سکه) در نسخهٔ وب در دسترس نیست — فقط واکنشهای واقعی اتاق</div>
    <button class="mini" id="rd-pop-close" style="width:100%;margin-top:10px">بستن</button>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  const close = () => { bg.remove(); sh.remove(); };
  bg.onclick = close;
  document.getElementById("rd-pop-close").onclick = close;
  const px = document.getElementById("rd-pop-x"); if (px) px.onclick = close;
  requestAnimationFrame(() => sh.classList.add("show"));
  sh.querySelectorAll(".rd-pop-emo").forEach(b => {
    b.onclick = async () => {
      b.disabled = true;
      const r = await api("emoji_reaction", { channel: code, emoji: b.dataset.e }).catch(e => ({ success: false, error_message: e && e.message }));
      b.disabled = false;
      if (r.success !== false && r.error_message == null) { spawnFloatReaction(b.dataset.e); close(); }
      toast(r.success !== false && r.error_message == null ? "واکنش فرستاده شد" : (faSrvErr(r.error_message) || "واکنش فرستاده نشد — کمی بعد دوباره"));
    };
  });
  /* تب GIF (فلگ enableGifReactions): جستجوی عمومی Giphy و ارسال gif_reaction با شناسهٔ رسانه */
  const gtab = document.getElementById("rd-gif-tab");
  if (gtab) gtab.onclick = () => {
    const box2 = document.getElementById("rd-gif-box");
    if (!box2) return;
    const show = box2.style.display === "none";
    box2.style.display = show ? "block" : "none";
    if (!show || box2.dataset.built) return;
    box2.dataset.built = "1";
    box2.innerHTML = '<input id="rd-gif-q" placeholder="جستجوی GIF…" style="width:100%;padding:8px 10px;border-radius:10px;border:1px solid var(--line,#ddd);background:none;color:inherit;font-size:14px"><div id="rd-gif-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px"></div>';
    const grid = document.getElementById("rd-gif-grid");
    const doSearch = async (q) => {
      grid.innerHTML = '<div class="note">در حال جستجو…</div>';
      try {
        const url = "https://api.giphy.com/v1/gifs/search?api_key=SRLj4jEX3SL4TDpxmVyGKBR96NjFv4Nx&limit=12&rating=g&q=" + encodeURIComponent(q || "clap");
        const res = await fetch(url);
        const gj = await res.json();
        const arr = ((gj.data || [])).map(g => ({ id: g.id, url: (g.images && (g.images.fixed_width_small || g.images.fixed_width) || {}).url || "", w: (g.images && g.images.fixed_width || {}).width || "120" }));
        if (!arr.length) { grid.innerHTML = '<div class="note">نتیجهای پیدا نشد</div>'; return; }
        grid.innerHTML = arr.map(g => '<img class="rd-gif-item" data-id="' + g.id + '" src="' + g.url + '" alt="gif" loading="lazy" style="width:100%;height:auto;border-radius:8px;cursor:pointer">').join("");
        grid.querySelectorAll(".rd-gif-item").forEach(img => {
          img.onclick = async () => {
            img.style.opacity = "0.5";
            /* ارسال واکنش GIF: شناسهٔ رسانهٔ Giphy — قرارداد ChannelGifReaction {channel, mediaId} */
            const r2 = await api("gif_reaction", { channel: code, media_id: img.dataset.id, source: "web" }).catch(e => ({ success: false, error_message: e && e.message }));
            if (r2 && r2.success !== false && r2.error_message == null) { spawnFloatReaction("gif"); close(); toast("GIF فرستاده شد"); }
            else { img.style.opacity = "1"; toast("ارسال GIF ثبت نشد — " + (faSrvErr(r2 && r2.error_message) || (r2 && r2.error_message) || "ناموفق")); }
          };
        });
      } catch (e) { grid.innerHTML = '<div class="note">جستجو انجام نشد — اتصال به Giphy برقرار نشد</div>'; }
    };
    document.getElementById("rd-gif-q").onkeydown = (ev) => { if (ev.key === "Enter") doSearch(ev.target.value.trim()); };
    doSearch("");
  };
}
/* ── پیل ظریف وضعیت صدا/polling — فقط از حالت واقعی اتصال و SmartPoll، بدون عدد جعلی ── */
function updateRoomStat() {
  const el = document.getElementById("room-stat"); if (!el) return;
  const tx = document.getElementById("rs-tx"); if (!tx) return;
  const st = S.agora ? (S.agora.connectionState || "") : "";
  const live = window.Realtime && Realtime.isLive();
  const mode = (window.SmartPoll && SmartPoll.mode && SmartPoll.mode()) || "";
  let s, cls;
  if (!S.roomCode) return;
  const rtFa = (window.Realtime && Realtime.faState) ? Realtime.faState() : "";
  if (st === "CONNECTED" && S._micMuted === true) { s = "میکروفون: بسته — صدای بقیه وصل است"; cls = "off"; }
  else if (st === "CONNECTED" && S._isSpeaker && S._micPublished) { s = "میکروفون: باز — " + (live ? "لحظهای" : "هر ۵ ثانیه"); cls = "on mic-on"; }
  else if (st === "CONNECTED" && S._audioMuted === true) { s = "صدای اتاق از طرف تو قطع است (دکمهٔ صدا) — " + (live ? "لحظهای" : "هر ۵ ثانیه"); cls = "off"; }
  else if (st === "CONNECTED" && S._audioMuted !== true) { s = "صدا وصل — " + (live ? "بروز رسانی لحظهای" : "بروز رسانی هر ۵ ثانیه"); cls = "on"; }
  else if (st === "CONNECTING" || st === "RECONNECTING" || !st) { s = "در حال اتصال صدا…"; cls = "wait"; }
  else { s = "اتصال صدا برقرار نشد — از «تشخیص صدا» تلاش دوباره" + (rtFa ? " · " + rtFa : ""); cls = "err"; }
  tx.textContent = s;
  el.className = "room-stat " + cls;
  el.dataset.pollmode = mode;
}
/* ── شیت اطلاعات و اشتراکگذاری اتاق (اپ رسمی: تاپیک، میزبان، شمارش، اشتراک) ── */
function roomInfoSheet(code, openShare) {
  const ch0 = (S.users || []);
  const nspk = ch0.filter(u => u.is_speaker || u.is_moderator || u.is_mod).length;
  const nlis = ch0.length - nspk;
  const host = ch0.find(u => String(u.user_id) === String(S.roomCreatorId));
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet";
  /* وضعیت ریپلی فقط از دادهٔ واقعی اتاق (is_recorded / replays) — بیادعا مثل اپ رسمی */
  const recRaw = S.roomRecorded ?? S._joinResp?.is_recorded ?? S._joinResp?.replays ?? ch0.recorded;
  const recOn = recRaw === true || recRaw === 1;
  const recUnknown = recRaw == null;
  const row = (id, icon, title, sub, cls) =>
    `<button class="ld-row ${cls || ""}" id="${id}"><span class="ld-t"><span class="ld-title">${title}</span><span class="ld-sub">${sub}</span></span>${icon}</button>`;
  sh.innerHTML = `<div class="sheet-handle"></div><div class="sheet-title">جزئیات لایو</div>
    <div class="ld-banner">
      <span class="ld-play"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>
      <span class="ld-bt"><b>${recUnknown ? "وضعیت ریپلی نامشخص" : recOn ? "ریپلی روشن است" : "ریپلی خاموش است"}</b>
      <span>${recUnknown ? "اتاق میتواند پس از پایان ضبط شود" : recOn ? "این اتاق ضبط میشود و پس از پایان قابل شنیدن و همرسانی است" : "این اتاق پس از پایان ضبط نمیشود"}</span></span>
    </div>
    <div class="ld-group">
      ${row("ld-search", '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>', "جستجو", "کاربر داخل همین اتاق")}
      ${row("ld-report", '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V4"/><path d="M4 4h13l-2.5 4L17 12H4"/></svg>', "گزارش تیتر اتاق", "تیتر نامناسب یا گمراه‌کننده")}
      ${row("ld-share", '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="M8.3 10.8l7-4M8.3 13.2l7 4"/></svg>', "اشتراکگذاری", "لینک اتاق برای دیگران")}
      ${row("ld-save", '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z"/></svg>', "ذخیرهٔ ریپلی", "برای شنیدن دوباره در پروفایل")}
    </div>
    <div class="ri-meta" style="margin-top:10px">${toFaDigits(nspk)} روی صحنه · ${toFaDigits(nlis)} شنونده${host ? " · میزبان: " + esc(host.name || "") : ""}</div>
    <button class="mini" id="ri-close" style="width:100%;margin-top:8px">بستن</button>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  const close = () => { bg.remove(); sh.remove(); };
  bg.onclick = close;
  document.getElementById("ri-close").onclick = close;
  document.getElementById("ld-search").onclick = () => { close(); const el = document.getElementById("rh-search"); if (el) el.click(); else toast("جستجو در دسترس نیست"); };
  document.getElementById("ld-share").onclick = () => { close(); roomShareSheet(code); };
  document.getElementById("ld-save").onclick = async (ev) => {
    ev.currentTarget.disabled = true;
    const r = await api("add_replay", { channel: code }).catch(e => ({ success: false, error_message: String(e && e.message || e) }));
    toast((r && r.success !== false) ? "ریپلی اتاق ذخیره شد" : (faSrvErr(r && r.error_message) || "ذخیرهٔ ریپلی ثبت نشد — اتاق باید ریپلی داشته باشد"));
  };
  document.getElementById("ld-report").onclick = () => {
    close();
    uiAsk("گزارش تیتر اتاق", async (txt) => {
      const r = await api("report_channel", { channel: code, reason: "title", note: txt }).catch(e => ({ success: false, error_message: String(e && e.message || e) }));
      toast((r && r.success !== false) ? "گزارش ارسال شد" : (faSrvErr(r && r.error_message) || "گزارش ثبت نشد"));
    }, { placeholder: "" });
  };
  requestAnimationFrame(() => sh.classList.add("show"));
}
/* ── شیت اشتراکگذاری اتاق به سبک اپ رسمی: همرسانی در شبکهها + کپی لینک + دعوت افراد ── */
function roomShareSheet(code) {
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet";
  const link = (typeof roomLink === "function" ? roomLink(code) : CLUBWEB_BASE + "/r/" + encodeURIComponent(code));
  const txt = "اتاق «" + (S.roomTopic || code) + "» در پرشین کلاب لایو است — " + link;
  sh.innerHTML = `<div class="sheet-handle"></div><div class="sheet-title">اشتراکگذاری</div>
    <div class="ld-sharevia"><span class="ld-t"><span class="ld-title">همرسانی با…</span><span class="ld-sub">توییتر، واتساپ، تلگرام و…</span></span>
      <span class="ld-icons">
        <button class="ld-ic tw" data-net="tw" aria-label="توییتر"><svg viewBox="0 0 24 24" width="18" height="18" fill="#fff"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-6.4L6.4 22H3.3l7.3-8.3L2.5 2h6.4l4.4 5.9L18.9 2zm-1.1 18h1.7L7.1 3.9H5.3L17.8 20z"/></svg></button>
        <button class="ld-ic wa" data-net="wa" aria-label="واتساپ"><svg viewBox="0 0 24 24" width="18" height="18" fill="#fff"><path d="M12 2a10 10 0 0 0-8.5 15.3L2 22l4.8-1.4A10 10 0 1 0 12 2zm5.2 14.1c-.2.6-1.2 1.2-1.7 1.2-.4.1-1 .1-1.6-.1a13 13 0 0 1-5.8-5.1c-.6-1-.9-2-.9-2.6 0-.7.3-1.3.7-1.7.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2 0 .4-.1.6l-.5.6c-.2.2-.3.4-.1.7a8 8 0 0 0 3.6 3.1c.3.1.5.1.7-.1l.8-.9c.2-.2.4-.2.6-.1l2 .9c.3.2.4.3.4.5s0 .8-.2 1z"/></svg></button>
        <button class="ld-ic tg" data-net="tg" aria-label="تلگرام"><svg viewBox="0 0 24 24" width="18" height="18" fill="#fff"><path d="M21.9 3.4L2.9 10.8c-1 .4-1 1-.2 1.3l4.8 1.5 1.9 5.7c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.1-1.6zM8 13.4l9.5-6c.5-.3.9-.1.6.3l-8.2 7.4-.3 3.3-1.6-5z"/></svg></button>
        <button class="ld-ic fb" data-net="fb" aria-label="فیسبوک"><svg viewBox="0 0 24 24" width="18" height="18" fill="#fff"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.4c0-.9.3-1.6 1.7-1.6h1.6V4.1c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.7H7.6V14h2.8v8h3.1z"/></svg></button>
      </span></div>
    <button class="ld-row" id="sh-copy"><span class="ld-t"><span class="ld-title">کپی لینک</span><span class="ld-sub">لینک عمومی اتاق</span></span><span class="ld-linkbtn"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M10 14a5 5 0 0 0 7.1 0l2.9-2.9a5 5 0 0 0-7.1-7.1l-1.5 1.5"/><path d="M14 10a5 5 0 0 0-7.1 0L4 12.9a5 5 0 0 0 7.1 7.1l1.5-1.5"/></svg></span></button>
    <button class="ld-row" id="sh-invite"><span class="ld-t"><span class="ld-title">دعوت افراد</span><span class="ld-sub">پیام دادن به کسی برای ورود به اتاق</span></span><span class="ld-linkbtn ld-inv"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.4"/><path d="M3 20c0-3.3 2.7-5.4 6-5.4s6 2.1 6 5.4"/><path d="M18 6v6M15 9h6"/></svg></span></button>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  const close = () => { bg.remove(); sh.remove(); };
  bg.onclick = close;
  sh.querySelector(".ld-ic.tw").onclick = () => window.open("https://twitter.com/intent/tweet?text=" + encodeURIComponent(txt), "_blank");
  sh.querySelector(".ld-ic.wa").onclick = () => window.open("https://wa.me/?text=" + encodeURIComponent(txt), "_blank");
  sh.querySelector(".ld-ic.tg").onclick = () => window.open("https://t.me/share/url?url=" + encodeURIComponent(link) + "&text=" + encodeURIComponent("اتاق «" + (S.roomTopic || code) + "» در پرشین کلاب لایو است"), "_blank");
  sh.querySelector(".ld-ic.fb").onclick = () => window.open("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(link), "_blank");
  document.getElementById("sh-copy").onclick = async () => {
    try { await navigator.clipboard.writeText(link); toast("لینک اتاق کپی شد"); }
    catch (e) {
      const ta = document.createElement("textarea"); ta.value = link; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); toast("لینک اتاق کپی شد"); } catch (e2) { toast("کپی نشد — لینک: " + link); }
      ta.remove();
    }
  };
  document.getElementById("sh-invite").onclick = () => { close(); roomInviteSheet(code); };
  requestAnimationFrame(() => sh.classList.add("show"));
}
/* ── شیت قبول/رد دعوت به صحنه (رویداد invite_speaker لحظهای یا فالبک پولینگ) ── */
function inviteSpeakerSheet(code) {
  if (!code || document.getElementById("iv-speaker")) return;
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet"; sh.id = "iv-speaker";
  sh.innerHTML = `<div class="sheet-handle"></div><div class="sheet-title">دعوت به صحنه</div>
    <div class="ri-meta">مدیر اتاق تو را برای صحبت روی صحنه دعوت کرد</div>
    <div style="display:flex;gap:8px;margin-top:10px">
      <button class="btn primary" id="iv-acc" style="flex:1">قبول — روی صحنه میروم</button>
      <button class="btn gray" id="iv-rej" style="flex:1">رد</button>
    </div>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  const close = () => { bg.remove(); sh.remove(); };
  bg.onclick = close;
  document.getElementById("iv-rej").onclick = () => { close(); toast("دعوت را نادیده گرفتی — صدایت فرستاده نمیشود"); };
  document.getElementById("iv-acc").onclick = async () => {
    const ab = document.getElementById("iv-acc"); ab.disabled = true;
    const r = await api("become_speaker", { channel: code }).catch(e => ({ success: false, error_message: e && e.message }));
    if (r.success !== false && r.error_message == null) {
      close();
      S._isSpeaker = true;
      ensureMicDockBtn();
      const ok = await promoteMicToHost(); /* ارتقای واقعی آگورا: setClientRole(host) + publish میک + مجوز مرورگر */
      toast(ok ? "روی صحنه رفت — میک باز شد" : "روی صحنه رفتی — میک هنوز وصل نشد، از دکمهٔ میک تلاش کن");
      updateMicStatusAll(); drawUsers(); refreshRoom();
    }
    else { ab.disabled = false; toast(faSrvErr(r.error_message) || r.error_message || "رفتن به صحنه ثبت نشد"); }
  };
  requestAnimationFrame(() => sh.classList.add("show"));
}
/* ── ریاکشن شناور: ایموجی دادهٔ سرور (channel_emoji / گزینههای اتاق) از پایین بالا میرود و محو میشود ── */
/* واکنش خودم کنار آواتار خودم نمایش داده می‌شود؛ شناور عمومی فقط fallback است. */
function spawnUserReaction(uid, emoji) {
  if (!emoji) return;
  const cards = [...document.querySelectorAll(".user[data-uid]")];
  const card = cards.find(el => String(el.dataset.uid) === String(uid));
  if (!card) { spawnFloatReaction(emoji); return; }
  /* سبک کلابهاوس: چند قلب/ایموجی دور آواتار پاپ میشود + پالس روی خود عکس */
  card.classList.remove("rx-pulse"); void card.offsetWidth; card.classList.add("rx-pulse");
  const av = card.querySelector(".avatar, .uav, img") || card;
  for (let i = 0; i < 4; i++) {
    const b = document.createElement("span");
    b.className = "user-rx-pop";
    b.textContent = emoji;
    b.setAttribute("aria-label", "واکنش ارسال‌شده");
    b.style.setProperty("--rx-i", String(i));
    b.style.setProperty("--rx-dx", ((i - 1.5) * 14 + (Math.random() * 8 - 4)).toFixed(0) + "px");
    b.style.setProperty("--rx-rot", (Math.random() * 40 - 20).toFixed(0) + "deg");
    (av.parentElement === card ? av : card).parentElement === card ? null : null;
    card.appendChild(b);
    setTimeout(() => b.remove(), 1700 + i * 90);
  }
  setTimeout(() => card.classList.remove("rx-pulse"), 1300);
}
function spawnFloatReaction(emoji) {
  const host = document.getElementById("rx-float"); if (!host || !emoji) return;
  if (host.childElementCount > 24 && host.firstChild) host.firstChild.remove();
  const s = document.createElement("span");
  s.className = "rx-float-item"; s.textContent = emoji;
  s.style.insetInlineStart = (6 + Math.random() * 84).toFixed(1) + "%";
  s.style.setProperty("--drift", (Math.random() * 48 - 24).toFixed(0) + "px");
  s.style.setProperty("--dur", (2.6 + Math.random() * 1.6).toFixed(2) + "s");
  host.appendChild(s);
  setTimeout(() => s.remove(), 4500);
}
/* تشخیص واکنشهای تازهٔ دیگران از اسنپشات get_channel (channel_emoji روی کاربران) */
function trackIncomingReactions(users) {
  if (!Array.isArray(users)) return;
  const seen = {}; const now = Date.now();
  users.forEach(u => {
    if (!u.channel_emoji) return;
    const k = String(u.user_id);
    seen[k] = { e: u.channel_emoji, t: now };
    /* دیبانس ملایم (R5/C1): فقط همان (کاربر، ایموجی) در پنجرهٔ کوتاه تکرار نمیشود؛
       واکنش متفاوتِ همان کاربر و ادامهٔ همان ایموجی در پولهای بعدی میرود، نه گپ میافتد */
    const prev = (S._lastRx || {})[k];
    if (prev && prev.e === u.channel_emoji && now - prev.t < 1200) return;
    spawnUserReaction(k, u.channel_emoji);
  });
  S._lastRx = seen;
}
/* ── انیمیشن ورود به اتاق: اشکال هندسی ظریف — صفر ایموجی ── */
function roomEnterFx() {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const host = document.createElement("div"); host.className = "room-enter-fx";
  const cols = ["#0A84FF", "#0066CC", "#0A84FF", "#0066CC"];
  for (let i = 0; i < 16; i++) {
    const s = document.createElement("i");
    s.className = "refx-" + (i % 3);
    s.style.background = cols[i % cols.length];
    s.style.color = cols[i % cols.length];
    s.style.insetInlineStart = (4 + Math.random() * 92).toFixed(1) + "%";
    s.style.setProperty("--dx", (Math.random() * 70 - 35).toFixed(0) + "px");
    s.style.setProperty("--rot", (Math.random() * 640 - 320).toFixed(0) + "deg");
    s.style.setProperty("--delay", (Math.random() * .5).toFixed(2) + "s");
    s.style.setProperty("--dur", (1.4 + Math.random() * 1.2).toFixed(2) + "s");
    host.appendChild(s);
  }
  document.body.appendChild(host);
  setTimeout(() => host.remove(), 3400);
}
async function loadReactions() {
  const code = S.roomCode; if (!code || !document.getElementById("reactions")) return;
  /* ایموجیهای مجاز فقط از دادهٔ واقعی سرور (join_channel/get_channel) — فهرست هاردکد ممنوع */
  let opts = S.emojiOptions || null;
  try {
    if (!opts) {
      const g = await api("get_channel", { channel: code });
      const ch = (g.channel && typeof g.channel === "object") ? g.channel : g;
      opts = ch.emoji_reaction_options || null;
      if (opts) S.emojiOptions = opts;
    }
  } catch (e) {}
  if (!opts || !opts.length) { document.getElementById("reactions").innerHTML = `<div class="note">واکنش در این اتاق فعال نیست</div>`; return; }
  const box = document.getElementById("reactions");
  if (!box.dataset.loaded) {
    box.dataset.loaded = "1";
    opts.forEach(e => {
      const b = document.createElement("button");
      b.textContent = e;
      b.onclick = async () => {
        const r = await api("emoji_reaction", { channel: code, emoji: e });
        const ok = r.success !== false && r.error_message == null;
        if (ok) {
          S._lastRx = S._lastRx || {};
          S._lastRx[String(S.uid)] = { e, t: Date.now() };
          spawnUserReaction(S.uid, e);
        }
        toast(ok ? "واکنش فرستاده شد" : (faSrvErr(r.error_message) || "واکنش فرستاده نشد"));
      };
      box.appendChild(b);
    });
  }
  /* واکنشهای فعلی اتاق — GET get_channel_reactions (فلگ enableChannelReactions) */
  if (pcFlag("enableChannelReactions") && !box.dataset.rxLoaded) {
    try {
      const rr = await api("get_channel_reactions", { channel: code });
      const items = (rr && (rr.reactions || rr.channel_reactions)) || [];
      if (Array.isArray(items) && items.length) {
        box.dataset.rxLoaded = "1";
        S._lastRx = S._lastRx || {};
        items.forEach(x => {
          const uid2 = x.user_id || (x.user_profile || {}).user_profile_id || (x.user_profile || {}).user_id;
          const em = x.emoji || x.reaction || x.reactionId;
          if (uid2 && em) { S._lastRx[String(uid2)] = { e: em, t: Date.now() }; spawnUserReaction(uid2, em); }
        });
      }
    } catch (e) { /* واکنش فعلی حیاتی نیست — خطا بیصدا رد میشود */ }
  }
}
async function refreshRoom() {
  if (!S.roomCode || S._rrBusy) return;
  S._rrBusy = true;
  try { await refreshRoomInner(); } finally { S._rrBusy = false; }
}
async function refreshRoomInner() {
  if (!S.roomCode) return;
  const _roomCode0 = S.roomCode; /* کد اتاق قبل از پاک شدن ذخیره میشود — صفحهٔ «تمام شد» به آن نیاز دارد */
  const g = await api("get_channel", { channel: _roomCode0 });
  if ((g.error_message || "").includes("Invalid channel") || (g.error_message || "").includes("Invalid request") || g.should_leave) {
    S.roomCode = ""; clearInterval(S.roomTimer);
    if (S.pingTimer) { clearInterval(S.pingTimer); S.pingTimer = null; }
    if (S.agora) { try { S.agora.leave(); } catch (e) {} }
    roomKeeperDisarm(); /* اتاق از دسترس خارج شد — نشست رسانهای و Wake Lock پاک شود */
    S._roomBoot = null; S._enteringRoom = false;
    try { localStorage.removeItem("ch_room"); localStorage.removeItem("ch_room_t"); } catch (e) {}
    roomEndedScreen(_roomCode0);
    return;
  }
  // پاسخ get_channel فیلدها را در سطح ریشه میدهد؛ گاهی channel آبجکت است گاهی کد رشته
  const c = (g.channel && Array.isArray(g.channel.users)) ? g.channel : g;
  if (Array.isArray(c.users)) { S.users = c.users; drawUsers(); if (window.__chPillUpdate) window.__chPillUpdate(); }
  else { if (window.__chPillUpdate) try { window.__chPillUpdate(); } catch (e) {} }
  const ns = (c.users || []).filter(u => u.is_speaker || u.is_moderator).length;
  const nl = (c.users || []).length - ns;
  /* لینک معرفی مدیر اتاق — بالای حجم صدا؛ هر ۱۰ ثانیه */
  if (pollDue("rlink", 10000) && document.getElementById("room-link-bar")) loadRoomLink();
  /* نظرسنجی زنده مثل اپ رسمی — هر ۳۰ ثانیه در چرخهٔ رفرش اتاق (نه هر تیک) */
  if (pollDue("poll", 30000) && document.getElementById("poll")) loadPoll();
  const el = document.getElementById("rc-counts");
  if (el) el.textContent = toFaDigits(`${ns} سخنران · ${nl} شنونده · ${c.num_all ?? ns + nl} نفر`);
  updateRoomStat();
  /* فلگ چت‌بسته از snapshot سرور (هر فیلدی که سرور واقعاً فرستد) → بنر صادقانه در فید کامنت */
  const chatClosed = c.enable_comments === false || c.comments_disabled === true || c.messages_disabled === true;
  if (chatClosed !== !!S._chatClosed) { S._chatClosed = chatClosed; setChatClosedBanner(chatClosed); }
  (c.active_speakers || []).forEach(u => S.speaking.add(String(u.user_id)));
  drawUsers();
  /* تغییر نقش از snapshot سرور (فرمان مالک): شنوندهای که مدیر به صحنهاش دعوت کرده → ارتقای واقعی
     آگورا (setClientRole host + publish میک) بدون شیت دوباره؛ گویندهای که پایین آورده شده → تخلیهٔ میک */
  const myId2 = String((S.me && (S.me.user_id ?? S.me.id)) || S.uid || "");
  const meU2 = (c.users || []).find(u => String(u.user_id) === myId2);
  if (meU2) {
    const nowSpk = !!(meU2.is_speaker || meU2.is_moderator || meU2.is_mod);
    if (nowSpk && !S._isSpeaker) {
      S._isSpeaker = true;
      ensureMicDockBtn();
      promoteMicToHost().then(ok => { if (ok) toast("روی صحنه رفتی — میک باز شد"); });
      S._usersSig = null; drawUsers();
    } else if (!nowSpk && S._isSpeaker) {
      S._isSpeaker = false;
      try { if (S._micPublished && S.agora) { await S.agora.unpublish([S._micTrack]); } } catch (e) {}
      S._micPublished = false; S._micMuted = false;
      const mb2 = document.getElementById("b-mic"); if (mb2) mb2.remove();
      updateMicPill(); updateRoomStat();
      toast("از صحنه پایین آورده شدی — میک بسته شد");
      S._usersSig = null; drawUsers();
    }
  }
  /* بعد از آخرین بازسازی DOM واکنشها را بچسبان؛ رندر دوم نباید حباب تازه را حذف کند. */
  if (Array.isArray(c.users)) trackIncomingReactions(c.users);
  // شمارندهٔ کامنتها زنده حتی وقتی شیت بسته است — پولینگ واحد (E4): فید/شیت/رفرش همه روی کلید مشترک pollDue("lc") هستند
  if (!S._lcTimer && pollDue("lc", 3000)) api("get_channel_messages?channel=" + encodeURIComponent(S.roomCode)).then(r => {
    /* پراب ۱۷۹۷۵۹۰۰۰: سرور فقط ~۲۰ پیام آخر را میدهد ولی num_messages جمع واقعی است — شمارندهٔ واقعی، نه تعداد بلوک */
    const marr = r.messages || [];
    S.msgTotal = (typeof r.num_messages === "number") ? r.num_messages : null;
    S.msgCount = S.msgTotal || marr.length;
    const cnt = document.getElementById("lc-count");
    if (cnt) cnt.textContent = toFaDigits(S.msgCount) + " پیام";
    if (document.getElementById("lc-feed") && !loadLiveComments._busy) { lcMerge(marr); renderLiveComments(lcAllArr(), false); capNote("lc-cap", S.msgTotal, lcAllArr().length); }
    if (document.getElementById("msgs") && S._chatOpen) renderMsgs(marr);
  }).catch(e => netFail(e, true));
  updateMiniPlayer();
}

/* قرص سراسری صدا — در همهٔ صفحات دنبال کاربر میرود؛ فقط وقتی اتصال صوتی واقعی هست رندر میشود (صداقت داده) */
function drawUsers() {
  const sp = S.users.filter(u => u.is_speaker || u.is_moderator || u.is_mod);
  const li = S.users.filter(u => !(u.is_speaker || u.is_moderator || u.is_mod));
  const spBox = document.getElementById("speakers"), liBox = document.getElementById("listeners");
  if (!spBox) return;
  const urow = (u, sz) => {
    const isHost = S.roomCreatorId != null && String(u.user_id) === String(S.roomCreatorId);
    const isFounder = !!u.is_founder;
    const isMod = !!(u.is_moderator || u.is_mod || u.is_leader);
    /* بجها از پرچمهای واقعی سرور — اپ رسمی: میزبان/مدیر/بنیانگذار فقط یکی بالای آواتار */
    const roleBadge = isHost ? '<span class="role-badge host">میزبان</span>'
      : isFounder ? '<span class="role-badge founder">بنیانگذار</span>'
      : isMod ? '<span class="role-badge mod">مدیر</span>' : "";
    /* حالت میکروفون: برای هر سخنران صحنه — میکباز سبز / میکبسته قرمز خطخورده (از پرچم is_muted سرور) */
    const isSpkU = !!(u.is_speaker || u.is_moderator || u.is_mod);
    const spkMuted = (u.is_muted === true) || (u.muted === true) || (u.audio_muted === true) || (S._muteMap && S._muteMap.get(String(u.user_id)) === true);
    const micSvgOn = '<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg>';
    const micSvgOff = '<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M3 3l18 18"/></svg>';
    const micBadge = isSpkU
      ? (spkMuted
        ? `<span class="umic umic-off" title="میک بسته">${micSvgOff}</span>`
        : `<span class="umic umic-on" title="میک باز">${micSvgOn}</span>`)
      : (spkMuted ? `<span class="umic umic-off" title="بیصدا">${micSvgOff}</span>` : "");
    /* وضعیت میک خودم روی کارت خودم (فرمان مالک): میکباز سبز / میکبسته قرمز خطخورده */
    const isSelfU = String(u.user_id) === String(S.uid);
    const selfMic = (isSelfU && S._isSpeaker && S._micPublished)
      ? (S._micMuted === true
        ? '<span class="umic umic-self-off" title="میکروفون تو بسته است"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M3 3l18 18"/></svg></span>'
        : '<span class="umic umic-self-on" title="میکروفون تو باز است"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg></span>')
      : "";
    /* دست بلند کرده: نشانهٔ ✋ فقط از دادهٔ واقعی صف سرور (get_handraise_queue) —
       فرمان مالک: نشانگر زامبی S._handRaised محلی هرگز تنها ملاک نیست؛ اگر سرور دست را پایین آورده، نشانه رندر نمیشود.
       لغو دست خود کاربر هم از کارت خودی (umc-hand-lower) با become_speaker unraise انجام میشود */
    const handBadge = handIdSet.has(String(u.user_id)) ? '<span class="uhand" title="دست بلند کرده">👋</span>' : "";
    /* دکمهٔ فالو برای همهٔ دنبالنشدهها — حتی کسانی که واکنش ایموجی فرستادهاند (گِیت قبلی
       !u.channel_emoji دکمهٔ فالو را دقیقاً برای همین افراد حذف میکرد؛ گوشههای CSS تداخل ندارند) */
    /* پنل ادمین اتاق (fible-roomadmin): دکمههای بیصدا/اخراج/ارتقا روی هر ردیف — فقط برای مدیر اتاق و بجز خودش و میزبان */
    const admUid = esc(String(u.user_id ?? ""));
    const canAdm = !!S.isRoomMod && String(u.user_id) !== String(S.uid) && !isHost;
    const admBtns = canAdm ? `<span class="u-adm">` +
      (!isMod ? `<button class="u-ab u-prom" data-act="promote" data-uid="${admUid}" title="ارتقا به مدیر" aria-label="ارتقا به مدیر">↑</button>` : "") +
      `<button class="u-ab u-mute" data-act="mute" data-uid="${admUid}" title="بیصدا کردن (سروری)" aria-label="بیصدا کردن"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M3 3l18 18"/></svg></button>` +
      `<button class="u-ab u-kick" data-act="kick" data-uid="${admUid}" title="اخراج از اتاق" aria-label="اخراج از اتاق"><svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></span>` : "";
    return `<div class="user" data-uid="${esc(String(u.user_id ?? ""))}">${avatarHtml(u, sz)}${selfMic}${micBadge}${handBadge}${u.channel_emoji ? `<span class="ureact">${esc(String(u.channel_emoji))}</span>` : ""}${roleBadge}${!isFollowedUser(u) ? `<button class="u-follow" data-fuid="${esc(String(u.user_id ?? ""))}" title="دنبال کردن">+</button>` : ""}${admBtns}<div class="n">${esc(u.name || u.username)}</div></div>`;
  };
  /* ضدفلش فاز ۲: sig کاربران — تغییر واقعی دیتا نبود، rebuild نشو (الگوی drawAll فاز ۱) */
  /* تفکیک شنوندگان (فرمان کارفرما): اعضای هاوس / دوستان سخنرانان / دیگران / ناشناسان */
  const clubId = S.roomClubId || S.roomClubid || "";
  const isMemberOfHouse = (u) => {
    const cs = u.clubs || u.social_club_ids || [];
    if (Array.isArray(cs) && clubId && cs.some(c => String(c && c.club_id ? c.club_id : c) === String(clubId))) return true;
    if (u.is_club_member === true) return true;
    return false;
  };
  const isAnon = (u) => u.is_anonymous === true || (!u.user_id && !u.username);
  const isFriendOfSpeakers = (u) => {
    if (u.friend_of_speaker === true || u.follows_speaker === true) return true;
    const spkIds = new Set(sp.map(x => String(x.user_id)));
    if (spkIds.has(String(u.user_id))) return false;
    return isFollowedUser(u) && u.follows_me === true;
  };
  const gMembers = [], gFriends = [], gOthers = [], gAnons = [];
  li.forEach(u => { if (isAnon(u)) gAnons.push(u); else if (isMemberOfHouse(u)) gMembers.push(u); else if (isFriendOfSpeakers(u)) gFriends.push(u); else gOthers.push(u); });
  const liGroups = [["شاید اعضای هاوس", gMembers, "hh"], ["دوستان سخنرانان", gFriends, "fr"], ["دیگران", gOthers, "ot"], ["ناشناسان", gAnons, "an"]].filter(g => g[1].length);
  const liSig = liGroups.map(g => g[2] + g[1].map(u => u.user_id).join(",")).join("|");
  /* صفحهٔ دستهای بالا — نشانگر ✋ روی کارت (از آخرین صف سالم get_handraise_queue) */
  const handIdSet = new Set((S._handsLast && S._handsLast.code === S.roomCode && Array.isArray(S._handsLast.list)) ? S._handsLast.list.map(h => String((h.user_profile || {}).user_id || h.user_id || "")) : []);
  const _usig = (S.roomCode || "") + "#" + sp.map(u => `${u.user_id}:${u.name || u.username || ""}:${(u.is_muted || (S._muteMap && S._muteMap.get(String(u.user_id))) ? 1 : 0)}:${u.channel_emoji || ""}:${(u.is_speaker || u.is_moderator || u.is_mod) ? 1 : 0}`).join(",") + "|" + liSig + "|" + (S._isSpeaker && S._micPublished ? (S._micMuted === true ? "moff" : "mon") : "mna") + "|" + handIdSet.size + "|" + Array.from(S._muteMap || []).filter(([k, v]) => v).map(([k]) => k).join(".");
  const _unchanged = S._usersSig === _usig && spBox.childElementCount && liBox.childElementCount;
  S._usersSig = _usig;
  /* ضدفلش + fix roomadmin: rebuild فقط وقتی دیتا عوض شده — rebuild بیدلیل listenerها (کلیک ردیف/دنبال/ادمین) را میکشت */
  if (!_unchanged) {
    spBox.innerHTML = sp.map(u => urow(u, 62)).join("") || `<div class="note">سخنرانی روی صحنه نیست</div>`;
    if (!li.length) { liBox.innerHTML = `<div class="note">شنوندهای نیست — اتاق تازه شروع شده</div>`; }
    else {
      let html = "";
      liGroups.forEach(([title, arr, tag]) => {
        html += `<div class="li-g-h">${esc(title)} <b>${toFaDigits(arr.length)}</b></div>`;
        html += arr.map(u => urow(u, 44)).join("");
      });
      liBox.innerHTML = html;
    }
  }
  const liCnt = document.getElementById("li-count");
  if (liCnt) liCnt.textContent = toFaDigits(li.length) + " نفر";
  if (_unchanged) return;
  const liTgl = document.getElementById("li-tgl");
  if (liTgl && !liTgl.dataset.wired) {
    liTgl.dataset.wired = "1";
    liTgl.onclick = () => { liBox.classList.toggle("collapsed"); liTgl.classList.toggle("closed"); };
  }
  [...spBox.children, ...liBox.children].forEach(el => {
    const isSpkEl = sp.some(u => String(u.user_id) === String(el.dataset.uid));
    el.onclick = (ev) => { ev.stopPropagation(); userMiniCard(el.dataset.uid, el); };
    const fbtn = el.querySelector(".u-follow");
    if (fbtn) fbtn.onclick = async (ev) => {
      ev.stopPropagation();
      const r = await api("follow", { user_id: Number(fbtn.dataset.fuid) });
      if (r.success) toast("دنبال شد"); /* حذف نشان + خودکار در api hook (refreshFollowMarks) */
      else toast(r.error_message || "ناموفق");
    };
    /* گیت نقش (R5 + فرمان مالک): لمس طولی = میوت سروری — روی هر آواتار فقط وقتی خودم مدیر اتاقم؛
       بدون نقش مدیریت هیچ عمل مدیریتی از لمس طولی رخ نمیدهد */
    if (S.isRoomMod) {
      /* دکمههای پنل ادمین — قبل از لمس طولی وایر میشوند تا لمس روی دکمهها عمل مدیریتی دوباره نزند */
      el.querySelectorAll(".u-ab").forEach(b => {
        b.onclick = (ev) => { ev.stopPropagation(); roomAdminAction(b.dataset.act, b.dataset.uid, b); };
        b.ontouchstart = b.ontouchend = b.onmousedown = b.onmouseup = (ev) => ev.stopPropagation();
      });
      /* لمس طولی = میوت سروری — اما با گارد حرکت: هر ژست اسکرول/درگ که روی کاشی کاربر شروع
         شود و جابجا شود تایمر را میکشد، وگرنه اسکرول عادی اتاق گوینده را بیصدا میکرد */
      let lp, lpx = 0, lpy = 0;
      const lpClear = () => { if (lp) { clearTimeout(lp); lp = null; } };
      el.ontouchstart = el.onmousedown = (ev) => {
        const p = (ev && ev.touches && ev.touches[0]) || ev;
        lpx = p ? p.clientX : 0; lpy = p ? p.clientY : 0;
        lpClear();
        lp = setTimeout(async () => {
        if (!el.dataset.uid) return;
        const r = await api("mute_speaker", { channel: S.roomCode, user_id: Number(el.dataset.uid) });
        toast(r.success !== false && r.error_message == null ? "بی‌صدا شد" : (faSrvErr(r.error_message) || r.error_message || "بی‌صدا نشد — شاید این کاربر از اپ رسمی است")); }, 600); };
      el.ontouchmove = el.onmousemove = (ev) => {
        const p = (ev && ev.touches && ev.touches[0]) || ev;
        if (p && (Math.abs(p.clientX - lpx) > 8 || Math.abs(p.clientY - lpy) > 8)) lpClear();
      };
      el.ontouchend = el.onmouseup = el.onmouseleave = () => lpClear();
    }
  });
}
/* ── پنل ادمین اتاق (fible-roomadmin): کنشهای بیصدا / اخراج / ارتقای مدیر از دکمههای ردیف و شیت کاربر ── */
function roomAdminConfirm(title, hint, yesLabel, onYes) {
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet rm-adm-cf";
  sh.innerHTML = `<div class="sheet-title">${esc(title)}</div><div class="note" style="margin:8px 0 14px">${esc(hint)}</div><div style="display:flex;gap:10px;justify-content:flex-start"><button class="btn btn-danger" id="rmcf-yes">${esc(yesLabel)}</button><button class="btn" id="rmcf-no">انصراف</button></div>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  const close = () => { bg.remove(); sh.remove(); };
  bg.onclick = close;
  document.getElementById("rmcf-no").onclick = close;
  document.getElementById("rmcf-yes").onclick = async () => { close(); await onYes(); };
}
async function roomAdminAction(act, uid, btn) {
  if (!S.isRoomMod) { toast("فقط مدیر اتاق"); return; }
  if (!S.roomCode || !uid) return;
  const num = Number(toEnDigits(uid));
  const u = (S.users || []).find(x => String(x.user_id) === String(uid));
  const nm = (u && (u.name || u.username)) || "این کاربر";
  if (btn) { btn.disabled = true; btn.classList.add("busy"); }
  const done = (ok, msg) => { if (btn) { btn.disabled = false; btn.classList.remove("busy"); } toast(msg); if (ok && typeof refreshRoom === "function") { try { refreshRoom(); } catch (e) {} } };
  try {
    if (act === "mute") {
      const r = await api("mute_speaker", { channel: S.roomCode, user_id: num });
      const ok = r && r.success !== false && r.error_message == null;
      done(ok, ok ? `${nm} بیصدا شد` : "بیصدا نشد — " + (faSrvErr(r.error_message) || r.error_message || "ناموفق"));
    } else if (act === "promote") {
      const r = await api("make_moderator", { channel: S.roomCode, channel_id: S.roomChannelId, user_id: num });
      const ok = r && r.success !== false && r.error_message == null;
      done(ok, ok ? `${nm} مدیر شد` : "ارتقا ثبت نشد — " + (faSrvErr(r.error_message) || r.error_message || "ناموفق"));
    } else if (act === "kick") {
      roomAdminConfirm("اخراج از اتاق", `${nm} از این اتاق اخراج و بلاک میشود. مطمئنی؟`, "اخراج", async () => {
        const r = await api("block_from_channel", { channel: S.roomCode, channel_id: S.roomChannelId, user_id: num });
        const ok = r && r.success !== false && r.error_message == null;
        done(ok, ok ? `${nm} اخراج شد` : "اخراج ثبت نشد — " + (faSrvErr(r.error_message) || r.error_message || "ناموفق"));
      });
      if (btn) { btn.disabled = false; btn.classList.remove("busy"); }
    } else done(false, "کنش ناشناخته");
  } catch (e) { done(false, "خطای شبکه — " + ((e && e.message) || "ناموفق")); }
}
/* ── فید کامنت زندهٔ اتاق به سبک کلابهاوس — بالای کف اتاق، رفرش جزئی فقط همین بخش ── */
function stopLiveComments() { if (S._lcTimer) { clearInterval(S._lcTimer); S._lcTimer = null; } }
/* بنر «چت بسته است» — داخل نوار فید کامنت؛ فقط صادقانه از فلگ سرور یا خطای ارسال واقعی روشن میشود */
function setChatClosedBanner(on) {
  const wrap = document.querySelector(".lc-wrap");
  if (!wrap) return;
  let b = document.getElementById("lc-closed");
  if (on) {
    if (!b) {
      b = document.createElement("div"); b.id = "lc-closed"; b.className = "lc-closed";
      b.textContent = "چت این اتاق بسته است — کامنتها فقط خواندنیاند";
      wrap.insertBefore(b, wrap.firstChild);
    }
  } else if (b) b.remove();
}
function startLiveComments(code) {
  if (S._lcTimer) { clearInterval(S._lcTimer); S._lcTimer = null; }
  S._lcRendered = new Map(); /* message_id → عنصر رندرشده */
  S._lcCode = code;
  loadLiveComments(true);
  S._lcTimer = setInterval(() => {
    if (!S.roomCode || S.roomCode !== S._lcCode) { clearInterval(S._lcTimer); S._lcTimer = null; return; }
    if (!document.getElementById("lc-feed")) { if (pollDue("lcbg", 15000)) loadLiveComments(); return; } /* آرشیو پسزمینه — شیت کامنتها از هر صفحه از همین آرشیو رندر میشود */
    if (window.Realtime && Realtime.isLive()) { if (pollDue("lcrt", 15000)) loadLiveComments(); return; } /* پیام لحظهای از PubNub میآید؛ فقط پولینگ آرام بهبودگر برای همگامسازی (فیکس ۱۷۹۸۵۰۰۱۰۶) */
    if (!pollDue("lc", 3000)) return; /* هوشمند: تب پسزمینه صفر؛ خانه/idle بهبکآف میفتد */
    loadLiveComments();
    /* صف دستها هم زنده تازه شود (اپ رسمی صف را لحظهای نشان میدهد) — هر ۹ ثانیه */
    if (pollDue("hands", 9000) && document.getElementById("hands")) loadHands();
  }, 3000);
}
/* صداقت سقف سرور: پراب کامل (walk7–10) نشان داد سرور cursor/page_size/limit/before را نمیدهد و همیشه آخرین ~۲۰ پیام را میفرستد؛ num_messages جمع واقعی است — جملهٔ فارسی صادق، نه دیتای جعلی */
function capNote(id, total, shown) {
  const el = document.getElementById(id);
  if (!el) return;
  if (total && shown && total > shown) {
    el.textContent = "نمایش " + toFaDigits(shown) + " پیام آخر از " + toFaDigits(total) + " پیام — سرور سابقهٔ بیشتری برای این اتاق نمی‌فرستد";
    el.style.display = "";
  } else el.style.display = "none";
}
function lcRoleOf(uid) {
  const u = (S.users || []).find(x => String(x.user_id) === String(uid));
  if (!u) return null;
  if (u.is_moderator || u.is_mod || u.is_leader) return "mod";
  if (u.is_speaker) return "spk";
  return null;
}
/* ── آرشیو کامل کامنتهای اتاق: سرور فقط ~۲۰ پیام آخر را میدهد (پراب ثبتشده) —
   هر پاس با آرشیو محلی merge میشود تا تمام کامنتهای طول نشست (۵/۵۰۰/۵۰۰۰+) نمایش داده شوند؛
   تاریخچهٔ قبل از ورود فقط تا سقف واقعی سرور (۲۰) موجود است و همان صادقانه اعلام میشود ── */
function lcArchive() {
  if (!S._lcAll || S._lcAllCode !== S.roomCode) { S._lcAll = new Map(); S._lcAllCode = S.roomCode; S._lcLastIds = new Set(); }
  return S._lcAll;
}
function lcMerge(msgs, fromRt) {
  const arc = lcArchive();
  /* فیکس فایبل ۱۷۹۸۵۰۰۱۰۶: merge لحظهای (PubNub) نباید ردیاب پنجرهٔ REST را دست بزند —
     وگرنه پنجرهٔ بعدی که هنوز به eventual consistency نرسیده، پیام لحظهای را «حذفشده» میپندارد */
  let keep = null;
  if (!fromRt) {
    keep = new Set((msgs || []).map(m => String(m.message_id || m.id || "")));
    /* حذف واقعی: فقط آیتمهایی که در پنجرهٔ قبلی هم بودند و حالا نیستند */
    arc.forEach((v, id) => { if (S._lcLastIds.has(id) && !keep.has(id)) arc.delete(id); });
  }
  (msgs || []).forEach(m => {
    const id = String(m.message_id || m.id || "");
    /* overwrite: نسخهٔ سرور (با فیلدهای کامل مثل count_likes/liked_by_me) همیشه برنده است —
       رندر فوری لحظهای فقط نسخهٔ حدسی میگذارد و reconcile سرور آن را بهروز میکند */
    if (id && (m.message || m.text)) arc.set(id, m);
  });
  reconcileOwnComment(msgs);
  S._lcLastIds = keep || S._lcLastIds;
}
function lcAllArr() { return [...lcArchive().values()]; }
/* پیام حدسی خود کاربر: فوری بعد از send_channel_message موفق رندر میشود و
   وقتی نسخهٔ واقعی سرور (همان user + همان متن) رسید، نسخهٔ حدسی حذف میشود — بدون تکرار */
function appendOwnComment(t) {
  if (!t) return;
  const id = "tmp-" + Date.now();
  S._lcTmpIds = S._lcTmpIds || new Set();
  S._lcTmpIds.add(id);
  lcMerge([{ message_id: id, message: t, user_profile: (S.me && (S.me.user_profile || S.me)) || { user_id: S.uid, name: (S.me && S.me.name) || "من" }, created_at: Math.floor(Date.now() / 1000), _optimistic: true }], true);
  renderLiveComments(lcAllArr(), false);
}
function reconcileOwnComment(msgs) {
  /* نسخهٔ سرور رسید → حدسیِ همان کاربر/همان متن حذف */
  if (!S._lcTmpIds || !S._lcTmpIds.size) return;
  const arc = lcArchive();
  (msgs || []).forEach(m => {
    const k = String((m.user_profile || {}).user_id || "") + "|" + String(m.message || m.text || "");
    [...S._lcTmpIds].forEach(id => {
      const o = arc.get(id);
      if (o && String(o.message || "") === String(m.message || m.text || "") && String((o.user_profile || {}).user_id || "") === String((m.user_profile || {}).user_id || "")) {
        arc.delete(id); S._lcTmpIds.delete(id);
      }
    });
  });
}
/* ── رندر فوری پیام از payload خود PubNub (فیکس ۱۷۹۸۵۰۰۱۰۶) —
   اگر شکل payload قابل تشخیص نبود، false برمیگرداند و فقط reconcile دنبال میشود ── */
function lcApplyRealtime(ev) {
  const a = (ev && ev.raw) || {};
  const m = (typeof a.message === "object" && a.message) ? a.message : a;
  const id = String((m && (m.message_id || m.id)) || a.message_id || a.id || "");
  const text = String((m && (m.message || m.text)) || a.message_body || a.text || "");
  if (!id || !text.trim()) return false;
  const up = (m && m.user_profile) || a.user_profile || {};
  lcMerge([{ message_id: Number(id) || id, message: text, user_profile: up }], true);
  if (S.msgTotal != null) S.msgTotal += 1;
  S.msgCount = (S.msgCount || 0) + 1;
  const cnt = document.getElementById("lc-count");
  if (cnt) cnt.textContent = toFaDigits(S.msgCount) + " پیام";
  renderLiveComments(lcAllArr(), false);
  capNote("lc-cap", S.msgTotal, lcAllArr().length);
  return true;
}
async function loadLiveComments(force, _noretry) {
  const code = S.roomCode; const box = document.getElementById("lc-feed");
  if (!code || loadLiveComments._busy) return; /* آرشیو حتی بدون صفحهٔ اتاق تازه میشود (شیت همهصفحهای) */
  loadLiveComments._busy = true;
  try {
    const r = await api("get_channel_messages?channel=" + encodeURIComponent(code));
    const msgs = (r && r.success !== false && Array.isArray(r.messages)) ? r.messages : [];
    /* شمارندهٔ واقعی: num_messages جمع کامل سرور است (پراب — پراب صفحهبندی ثبت شد: سرور cursor/page نمیدهد) */
    const total = (r && typeof r.num_messages === "number") ? r.num_messages : null;
    S.msgTotal = total;
    S.msgCount = total || msgs.length;
    const cnt = document.getElementById("lc-count");
    if (cnt) cnt.textContent = toFaDigits(S.msgCount) + " پیام";
    lcMerge(msgs);
    capNote("lc-cap", total, lcAllArr().length);
    renderLiveComments(lcAllArr(), force);
  } catch (e) {
    /* خطای گذرا — فید با دادهٔ قبلی میماند و کاربر پیام فنی نمیبیند؛
       اما اگر RT زنده است پولینگ خاموش است و این پیام برای همیشه گم میشد (فیکس ۱۷۹۸۵۰۰۱۰۶)
       → یک تلاش دیرتر، فقط یکبار، بدون حلقهٔ بیپایان */
    if (!_noretry) setTimeout(() => { if (document.getElementById("lc-feed") && S.roomCode === code) loadLiveComments(false, true); }, 2500);
  }
  finally { loadLiveComments._busy = false; }
}
/* ── لایک پیام اتاق (endpoint رسمی) ──
   like_channel_message / unlike_channel_message / get_channel_message_likes — همه در فهرست رسمی APK.
   شمارنده فقط از فیلد واقعی سرور یا پاسخ get_channel_message_likes میآید؛ اگر هیچ دادهٔ واقعی
   در دسترس نباشد عدد نمایش داده نمیشود — بدون شمارندهٔ جعلی. */
function msgLikeCount(m) {
  const v = m.count_likes ?? m.num_likes ?? m.likes_count ?? (typeof m.likes === "number" ? m.likes : null);
  return (v == null) ? null : (Number(v) || 0);
}
function msgLikedByMe(m, id) {
  return !!(m.liked_by_me ?? m.liked ?? m.did_i_like ?? (S._likedMsgs && S._likedMsgs.has(String(id))));
}
function likeBtnHtml(m, id) {
  const liked = msgLikedByMe(m, id);
  const n = msgLikeCount(m);
  return `<button class="lc-like${liked ? " liked" : ""}" data-mid="${id}" aria-pressed="${liked}" title="لایک پیام">❤<span class="lc-lc-n">${n == null ? "" : toFaDigits(n)}</span></button>`;
}
function _applyLikeBtn(btn, liked, n) {
  btn.classList.toggle("liked", liked);
  btn.setAttribute("aria-pressed", String(liked));
  const sp = btn.querySelector(".lc-lc-n");
  if (sp && n != null) sp.textContent = toFaDigits(n);
  /* انیمیشن سبک: فقط بازپخش pop؛ با prefers-reduced-motion خاموش میشود */
  btn.classList.remove("pop"); void btn.offsetWidth; btn.classList.add("pop");
}
async function toggleMsgLike(btn) {
  const id = btn.dataset.mid; if (!id || btn.dataset.busy) return;
  const code = S.roomCode; if (!code) return;
  btn.dataset.busy = "1";
  const wasLiked = btn.classList.contains("liked");
  const ep = wasLiked ? "unlike_channel_message" : "like_channel_message";
  const nEl = btn.querySelector(".lc-lc-n");
  const n0 = nEl && nEl.textContent ? Number(String(nEl.textContent).replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))) : null;
  try {
    const r = await api(ep, { channel: code, message_id: Number(id) || id }).catch(e => ({ success: false, error_message: e && e.message }));
    if (r && r.success !== false) {
      S._likedMsgs = S._likedMsgs || new Set();
      if (wasLiked) S._likedMsgs.delete(id); else S._likedMsgs.add(id);
      /* شمارندهٔ جدید: از پاسخ رسمی اگر بود؛ وگرنه ±۱ بهینه روی آخرین عدد واقعی */
      let n1 = r.count_likes ?? r.count ?? r.num_likes ?? null;
      if (n1 == null && n0 != null) n1 = Math.max(0, n0 + (wasLiked ? -1 : 1));
      _applyLikeBtn(btn, !wasLiked, n1);
    } else {
      toast(faSrvErr(r && r.error_message) || (r && r.error_message) || "لایک ثبت نشد — کمی بعد دوباره امتحان کن");
    }
  } finally { delete btn.dataset.busy; }
}
/* شمارندهٔ واقعی: برای پیامهایی که فیلد شمارش ندارند، یکبار از get_channel_message_likes خوانده میشود */
async function syncMsgLikes(root) {
  const btns = [...(root || document).querySelectorAll(".lc-like .lc-lc-n:empty")].slice(0, 8);
  const code = S.roomCode; if (!code || !btns.length) return;
  for (const sp of btns) {
    const btn = sp.closest(".lc-like"); if (!btn || btn.dataset.lsync) continue;
    btn.dataset.lsync = "1";
    const id = Number(btn.dataset.mid) || btn.dataset.mid;
    try {
      /* فیکس موج «Channel is required» (پراب تهران ۱۴۰۵/۱۰/۰۱ اکانت ۲): POST این endpoint بدنه را
         نمیخواند → 400 «Channel is required.»؛ شکل درست GET ?channel=&message_id= (200). api() با
         GET_ONLY خودش POST را به GET querystring تبدیل میکند — یک فراخوانی، بدون فالبک دوبل. */
      let r = await api("get_channel_message_likes", { channel: code, message_id: id }).catch(() => null);
      if (!r) r = await api("get_channel_message_likes?channel=" + encodeURIComponent(code) + "&message_id=" + encodeURIComponent(id)).catch(() => null);
      if (!btn.isConnected) continue;
      const n = r ? (r.count_likes ?? r.count ?? r.num_likes ?? (Array.isArray(r.likes) ? r.likes.length : (Array.isArray(r.likers) ? r.likers.length : null))) : null;
      if (n != null) sp.textContent = toFaDigits(Number(n) || 0);
    } finally { /* یکبار در هر رندر کافی است؛ دوباره پر نشود */ }
  }
}
function bindMsgLikes(root) {
  if (!root || root._likeBound) return;
  root._likeBound = true;
  root.addEventListener("click", ev => {
    const btn = ev.target.closest(".lc-like");
    if (btn) { ev.stopPropagation(); toggleMsgLike(btn); }
  });
}
function renderLiveComments(msgs, force) {
  const box = document.getElementById("lc-feed"); if (!box) return;
  const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
  if (force || !S._lcRendered) S._lcRendered = new Map();
  const seen = S._lcRendered;
  /* فیکس فایبل ۱۷۹۸۵۰۰۱۰۶: رندر همیشه از آرشیو (منبع حقیقت) است نه پنجرهٔ REST —
     پنجرهٔ تازه ممکن است به دلیل eventual consistency هنوز پیام لحظهای رندرشده را
     نداشته باشد؛ حذف ردیف فقط وقتی مجاز است که از خود آرشیو هم پاک شده باشد */
  const arr = lcAllArr();
  msgs = arr;
  const keep = new Set(arr.map(m => String(m.message_id || m.id)));
  /* حذف پیامهایی که واقعاً از سرور حذف شدهاند؛ پنجرهٔ آخرین ۵۰ پیام فقط فرو ریزی میشود، نه چرخهٔ حذف/افزودن */
  const shrink = arr.length < 50 || arr.length < (S._lcLen || 0);
  S._lcLen = arr.length;
  if (shrink) [...seen.keys()].forEach(id => { if (!keep.has(id)) { const el = seen.get(id); if (el && el.parentNode) el.remove(); seen.delete(id); } });
  if (!msgs.length) {
    if (!seen.size) box.innerHTML = `<div class="note">هنوز کامنتی نیست — اولین کامنت را بفرست</div>`;
    return;
  }
  if (seen.size === 0 && box.querySelector(".lc-sk")) box.innerHTML = "";
  if (!seen.size) box.innerHTML = "";
  const frag = document.createDocumentFragment();
  msgs.forEach(m => {
    const id = String(m.message_id || m.id || "");
    if (seen.has(id)) {
      /* reconcile سرور: ردیف لحظهای حدسی وقتی نسخهٔ کاملتر سرور رسید فیلدهایش تکمیل میشود */
      const el = seen.get(id);
      const n = msgLikeCount(m);
      if (el && n != null) { const sp = el.querySelector(".lc-lc-n"); if (sp && !sp.textContent) sp.textContent = toFaDigits(n); }
      return;
    }
    const up = m.user_profile || {};
    const mine = String(up.user_id || "") === String(S.uid);
    const role = lcRoleOf(up.user_id);
    const u = { user_id: up.user_id, name: up.name, photo_url: up.photo_url };
    const el = document.createElement("div");
    el.className = "lc-row" + (mine ? " mine" : "") + (role ? " " + role : "");
    el.innerHTML = `${avatarHtml(u, 30)}
      <div class="lc-body"><div class="lc-name">${esc(up.name || "کاربر")}${role === "mod" ? `<span class="lc-badge">مدیر</span>` : (role === "spk" ? `<span class="lc-badge spk">روی صحنه</span>` : "")}</div>
      <div class="lc-text">${esc(m.message || m.text || "")}</div>
      <div class="lc-likebar">${likeBtnHtml(m, id)}</div></div>
      ${mine || lcRoleOf(S.uid) === "mod" ? `<button class="lc-del" data-mid="${id}" title="${mine ? "حذف پیام من" : "حذف پیام بهعنوان مدیر"}">حذف</button>` : ""}`;
    el.classList.add("in");
    seen.set(id, el);
    frag.appendChild(el);
  });
  box.appendChild(frag);
  bindMsgLikes(box);
  syncMsgLikes(box);
  /* قرص «جدید» فقط وقتی کاربر خودش ته فید نیست — خوداسکرول پایین فقط وقتی ته است */
  const nb2 = document.getElementById("lc-new");
  if (nb2 && !nearBottom) nb2.style.display = "flex";
  box.querySelectorAll(".lc-del").forEach(b => {
    b.onclick = async (ev) => {
      ev.stopPropagation();
      const d = await api("delete_channel_message", { channel: S.roomCode, message_id: b.dataset.mid }).catch(e => ({ success: false, error_message: e && e.message }));
      if (d.success) { const el = b.closest(".lc-row"); if (el) { el.remove(); [...(S._lcRendered || new Map()).entries()].forEach(([k, e2]) => { if (e2 === el) S._lcRendered.delete(k); }); } }
      /* حذف پیام دیگران فقط با اندپوینت زندهٔ سرور — ۴۰۴ یعنی صادقانه غیرفعال، نه ادعای حذف */
      toast(d.success ? "حذف شد" : (d.error_message && /404|not found/i.test(String(d.error_message)) ? "حذف پیام دیگران روی سرور فعال نیست" : (faSrvErr(d.error_message) || d.error_message || "حذف نشد")));
    };
  });
  /* خوداسکرول پایین فقط وقتی کاربر خودش ته فید است — گشت آزاد محفوظ است */
  if (nearBottom) box.scrollTop = box.scrollHeight;
}
function chatSheet() {
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet chat-sheet";
  sh.innerHTML = `<div class="chat-sheet-grip"></div><div class="sheet-title">کامنتها — زنده<span class="live-dot"></span></div>
    <div class="row" style="margin:0 0 6px"><button class="mini" id="bc-sw">بکچنل: خاموش</button></div>
    <div class="lc-cap" id="bc-cap" style="display:none"></div>
    <div id="msgs" class="sheet-msgs">${loadHint()}</div>
    <div class="chat-bar"><input id="msg-in" placeholder="پیام…"><button class="send-btn" id="msg-go">↑</button></div>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  bg.onclick = () => { if (S._chatTimer) { clearInterval(S._chatTimer); S._chatTimer = null; } bg.remove(); sh.remove(); };
  const code = S.roomCode;
  let bcOn = false;
  if (S._chatTimer) clearInterval(S._chatTimer);
  S._chatTimer = setInterval(() => { if (document.getElementById("msgs")) { if (window.Realtime && Realtime.isLive()) return; if (!pollDue("lc", 3000)) return; loadMessages(bcOn); } else { clearInterval(S._chatTimer); S._chatTimer = null; } }, 3000);
  document.getElementById("bc-sw").onclick = () => {
    bcOn = !bcOn;
    document.getElementById("bc-sw").textContent = "بکچنل: " + (bcOn ? "روشن" : "خاموش");
    loadMessages(bcOn);
  };
  document.getElementById("msg-go").onclick = async () => {
    const t = document.getElementById("msg-in").value.trim(); if (!t) return;
    if (t[0] === "/") { const mi = document.getElementById("msg-in"); if (mi) mi.value = ""; try { await roomSlash(t); } catch (e) { toast("فرمان اجرا نشد"); } return; }
    const r = await api("send_channel_message", { channel: code, message: t });
    const mi = document.getElementById("msg-in");
    if (r.success) { if (mi) mi.value = ""; loadMessages(); } else toast("ارسال نشد: " + (faSrvErr(r.error_message) || r.error_message || "خطای نامشخص سرور"));
  };
  loadMessages();
}

/* اکتیوکردن MediaSession — کروم موبایل فقط وقتی نشست رسانهای فعال باشد صدا را در پسزمینه نگه میدارد */
function showAudioUnlockBtn() {
  /* فیکس فایبل ۱۷۹۸۵۰۰۱۰۶: پخش خودکار صدا — بلوک autoplay policy فقط یک پیل ظریف
     «صدا را روشن کن» میگذارد (بدون شیت تشخیصی)؛ قرص مینیپلیر هم مثل قبل بهروز میشود */
  S._audioDead = true;
  updateMiniPlayer();
  showAudioUnlockPill();
}
/* ── پیل ظریف رفع بلوک صدا + رزومهٔ خودکار (فیکس فایبل ۱۷۹۸۵۰۰۱۰۶) ── */
function showAudioUnlockPill() {
  let p = document.getElementById("audio-unlock");
  if (!p) {
    p = document.createElement("button");
    p.id = "audio-unlock";
    p.className = "audio-unlock-pill";
    p.setAttribute("aria-label", "روشن کردن صدای اتاق");
    p.innerHTML = "صدا را روشن کن";
    p.onclick = () => autoResumeAudio("لمس پیل");
    document.body.appendChild(p);
  }
  p.style.display = "flex";
}
function hideAudioUnlockPill() { const p = document.getElementById("audio-unlock"); if (p) p.style.display = "none"; S._audioDead = false; updateMiniPlayer(); }
async function autoResumeAudio(tag) {
  let fixed = 0;
  try { var _jrc = jrAudioCtx(); if (_jrc && _jrc.state === "suspended") { await _jrc.resume(); fixed++; } } catch (e) {}
  try { if (S._actx && S._actx.state === "suspended") { await S._actx.resume(); fixed++; } } catch (e) {}
  if (S._blockedAudio && S._blockedAudio.length) {
    /* فیکس پسزمینهٔ کروم: رزومه فقط روی مسیر واحد (المان audio) — t.play() دوباره مسیر
       دوم میسازد و اکو برمیگردد؛ فقط AudioContext و المان رزومه میشوند */
    const still = S._blockedAudio;
    try { if (S._actx && S._actx.state === "suspended") await S._actx.resume(); } catch (e) {}
    try { if (S._bgAudio) await S._bgAudio.play(); } catch (e) {}
    S._blockedAudio = [];
  }
  if (S._bgAudio) { try { await S._bgAudio.play(); fixed++; } catch (e) {} }
  if (!S._blockedAudio || !S._blockedAudio.length) hideAudioUnlockPill();
  if (fixed) diagDraw("AUDIO: رزومهٔ خودکار صدا (" + tag + ") — " + fixed + " مورد درست شد");
  return fixed;
}
function wireAudioAutoResume() {
  if (S._audioResumeWired) return;
  S._audioResumeWired = true;
  const kick = () => { if (S.roomCode && ((S._blockedAudio && S._blockedAudio.length) || (S._actx && S._actx.state === "suspended"))) autoResumeAudio("visibility/focus"); };
  document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(kick, 150); });
  window.addEventListener("focus", () => setTimeout(kick, 150));
  var jrGestureKick = function () {
    var ctx = jrAudioCtx();
    if (ctx && ctx.state === "suspended") ctx.resume().catch(function () {});
    if (S._actx && S._actx.state === "suspended") S._actx.resume().catch(function () {});
    if (S.roomCode && ((S._blockedAudio && S._blockedAudio.length) || (S._jrCtxNodes && S._jrCtxNodes.size))) autoResumeAudio("gesture");
    hideAudioUnlockPill();
  };
  document.addEventListener("pointerdown", jrGestureKick, { passive: true });
  document.addEventListener("touchend", jrGestureKick, { passive: true });
  /* نگهبان آرام: هر ۴ ثانیه اگر ترک بلوکشده ماند، بیصدا دوباره تلاش کن — تا پیل هم لازم نشود */
  setInterval(() => { if (S.roomCode && S._blockedAudio && S._blockedAudio.length) autoResumeAudio("نگهبان"); }, 4000);
}
async function loadMessages(bc) {
  const code = S.roomCode; if (!code || !document.getElementById("msgs")) return;
  if (loadMessages._busy) return;
  loadMessages._busy = true;
  try { await loadMessagesInner(bc, code); } finally { loadMessages._busy = false; }
}
async function loadMessagesInner(bc, code) {
  /* گارد مشترک بارگذاری: بار اول شیت نشانی «بارگذاری…» دارد و اگر fetch بعد از ۱۰ ثانیه
     جواب نداد، بدنهٔ خالی/اسکلت بیپایان با «موقتاً در دسترس نیست — تلاش دوباره» جایگزین میشود */
  const box0 = document.getElementById("msgs");
  const first = !!(box0 && box0.querySelector(".load-hint"));
  return loadGuard(first ? box0 : null,
    () => _loadMessagesInnerImpl(bc, code),
    () => { const b = document.getElementById("msgs"); if (b) { b.innerHTML = loadHint(); loadMessages(bc); } });
}
async function _loadMessagesInnerImpl(bc, code) {
  if (!code || !document.getElementById("msgs")) return;
  let r;
  if (bc) {
    /* فیکس «Channel is required»: backchannel همیشه با شکل GET querystring زده میشود —
       POST با بدنهٔ JSON روی endpointهای GET-فقط بدنه را از دست میدهد (ریشهٔ خطای مالک) */
    r = await api("get_channel_messages?channel=" + encodeURIComponent(code) + "&backchannel=true").catch(e => netFail(e, true));
    if (r.success === false) {
      r = await api("get_channel_messages?channel=" + encodeURIComponent(code) + "&source=backchannel").catch(e => netFail(e, true));
      if (r.success === false) { diagDraw("BC quiet-fail: " + (r.error_message || "") + " — بدون توست (فرمان کارفرما)"); } /* ویجت پسزمینه بیصدا — فرمان کارفرما */
    }
  } else {
    r = await api("get_channel_messages?channel=" + encodeURIComponent(code));
    if (!r || r.success === false || !(r.messages || []).length) {
      const c = await api("get_chat_messages", { channel: code }).catch(e => netFail(e, true));
      if ((c.messages || []).length) r = c;
    }
  }
  const msgs = r.messages || [];
  const box = document.getElementById("msgs");
  if (!box) return; /* شیت حین درخواست بسته شده — گارد null بعد از await */
  const capEl = document.getElementById("bc-cap");
  if (capEl) capNote("bc-cap", (r && typeof r.num_messages === "number") ? r.num_messages : null, msgs.length);
  if (!msgs.length) { box.innerHTML = `<div class="note">هنوز پیامی نیست — اولین پیام را بفرست</div>`; return; }
  box.className = "msgs";
  /* ضدفلش فاز ۲: sig پیامها — چت تایمر هر 3s کل فید را از صفر نمیسازد */
  const _msig = msgs.map(m => `${m.message_id || m.id}:${m.text || m.message || ""}`).join(",");
  if (box.dataset.sig === _msig && box.childElementCount) return;
  box.dataset.sig = _msig;
  const prevCount = S._lastMsgCount || 0;
  S._lastMsgCount = msgs.length;
  box.innerHTML = msgs.map(m => {
    const mine = (m.user_profile || {}).user_id === Number(S.uid);
    return `<div class="msg ${mine ? "mine" : ""}">
      <div class="who">${esc((m.user_profile || {}).name || "")}</div>
      ${esc(m.text || m.message || "")}
      ${likeBtnHtml(m, String(m.message_id || m.id || ""))}
      ${mine ? `<button class="mdel btn sm" data-mid="${m.message_id || m.id}" style="background:none;color:inherit;padding:2px 6px;margin:0">حذف</button>` : ""}
    </div>`;
  }).join("");
  bindMsgLikes(box);
  syncMsgLikes(box);
  box.querySelectorAll(".mdel").forEach(b => {
    b.onclick = async () => {
      const d = await api("delete_channel_message", { channel: code, message_id: Number(b.dataset.mid) });
      toast(d.success ? "حذف شد" : (d.error_message || "حذف نشد")); loadMessages();
    };
  });
}
async function loadPoll() {
  const code = S.roomCode;
  const box = document.getElementById("poll");
  if (!code || !box) return;
  const sec = document.getElementById("poll-sec");
  /* بخش نظرسنجی فقط وقتی نظرسنجی واقعی فعالی هست نمایش داده میشود — بدون poll، بدون باکس (فرمان کارفرما) */
  const hideSec = () => { if (sec) sec.style.display = "none"; };
  /* پراب تهران ۱۴۰۵/۱۰/۰۱ اکانت ۲: get_channel_user_poll فقط POST با بدنهٔ JSON میخورد
     (GET → 405) و بدنه خوانده میشود (200 حتی برای اتاق غیرعضو) — شکل فعلی درست است. */
  let r;
  try { r = await api("get_channel_user_poll", { channel: code }); }
  catch (e) { hideSec(); return; }
  if (!box.isConnected) return;
  const q = r.poll || r.question || (r.polls || [])[0];
  const opts0 = q ? (q.options || []) : [];
  if (!q || !opts0.length) { hideSec(); return; }
  if (sec) sec.style.display = "";
  const myVote = (q.my_vote ?? q.voted_option_index ?? (q.vote || {}).option_index);
  const total = opts.reduce((a, o) => a + (Number(o.vote_count ?? o.count ?? o.votes ?? 0) || 0), 0);
  /* ضدفلش فاز ۲: sig نظرسنجی — دیتا عوض نشده، بازسازی نکن (دکمههای رأی فلش نخورند) */
  const _psig = code + "|" + (q.question || q.text || q.title || "") + "|" + total + "|" + myVote + "|" + opts.length;
  if (box.dataset.sig === _psig && box.childElementCount) return;
  box.dataset.sig = _psig;
  box.innerHTML = `<div class="card"><div class="t">${esc(q.question || q.text || q.title || "نظرسنجی")}</div><div class="s">${total ? toFaDigits(total) + " رأی" : ""}${myVote != null ? " — رأی تو: گزینهٔ " + toFaDigits(Number(myVote) + 1) : ""}</div></div>`;
  opts.forEach((o, i) => {
    const cnt = Number(o.vote_count ?? o.count ?? o.votes ?? 0) || 0;
    const pct = total ? Math.round(cnt * 100 / total) : null;
    const b = $(`<button class="btn ${Number(myVote) === i ? "blue" : "gray"}">${esc(o.text || o)}${pct != null ? " — " + toFaDigits(pct) + "٪ (" + toFaDigits(cnt) + " رأی)" : ""}</button>`);
    b.onclick = async () => {
      b.disabled = true;
      const v = await api("submit_channel_user_poll_vote", { channel: code, option_index: i });
      if (v.success !== false) { toast("رأی ثبت شد"); setTimeout(loadPoll, 600); }
      else { toast("رأی ثبت نشد — " + (v.error_message || "ناموفق")); b.disabled = false; }
    };
    box.appendChild(b);
  });
}
async function loadHands() {
  const code = S.roomCode; const hb = document.getElementById("hands");
  if (!code || !hb) return;
  const r = await api("get_handraise_queue?channel=" + encodeURIComponent(code), null).catch(e => netFail(e, true));
  const hs = (r && r.success !== false) ? (r.handraises || r.handraise_queue || r.queue || []) : [];
  if (r.success === false && !hs.length) {
    /* فرمان کارفرما: صف دستها نباید با پیام خطا خالی شود — آخرین فهرست سالم با یادداشت تازگی میماند */
    if (S._handsLast && S._handsLast.code === code && S._handsLast.list.length) {
      if (hb.isConnected) hb.innerHTML = `<div class="note">بروز رسانی لحظهای صف موقتاً در دسترس نیست — آخرین وضعیت پایین است</div>` + S._handsLast.html;
    } else if (hb.isConnected) {
      hb.innerHTML = `<div class="note">خواندن صف دستها موقتاً نشد — هر ۹ ثانیه خودش تلاش میکند</div>`;
    }
    return;
  }
  const _hsig = code + "|" + hs.map(h => String((h.user_profile || {}).user_id || h.user_id || "")).join(",");
  if (hb.dataset.sig === _hsig && hb.childElementCount) return;
  hb.dataset.sig = _hsig;
  S._handsLast = { code, list: hs, html: "" }; /* بعد از رندر پر میشود */
  if (!hb.isConnected) return;
  document.getElementById("hands").innerHTML = hs.length
    ? hs.map(h => {
        const uid = (h.user_profile || {}).user_id || h.user_id;
        const nm = esc((h.user_profile || {}).name || String(uid));
        const mine = String(uid) === String(S.uid);
        if (mine) return `<div class="card hand-mine"><div class="s">${nm} — دست تو بالاست، منتظر دعوت مدیر</div></div>`;
        const dismiss = S.isRoomMod ? `<button class="btn sm hdis" data-uid="${uid}">رد کردن</button>` : "";
        /* گیت نقش: دکمهٔ «دعوت به صحنه» فقط برای مدیر واقعی اتاق رندر میشود — شنونده فقط نام و ترتیب میبیند */
        const invite = S.isRoomMod ? `<button class="btn blue sm hacc" data-uid="${uid}">دعوت به صحنه</button>` : "";
        return `<div class="card"><div class="s">${nm}</div>${invite}${dismiss}</div>`;
      }).join("")
    : `<div class="note">دستی بالا نیست</div>`;
  if (S._handsLast && S._handsLast.code === code) S._handsLast.html = document.getElementById("hands").innerHTML;
  document.querySelectorAll(".hacc").forEach(b => {
    b.onclick = async () => {
      const r = await api("invite_speaker", { channel: code, user_id: Number(b.dataset.uid) });
      toast(r.success ? "روی صحنه آمد" : (faSrvErr(r.error_message) || r.error_message || "دعوت نشد")); loadHands(); refreshRoom();
    };
  });
  document.querySelectorAll(".hdis").forEach(b => {
    b.onclick = async () => {
      /* پارامتر واقعی: dismiss_handraise_request {channel, user_id} — پراب زنده 200 */
      const r = await api("dismiss_handraise_request", { channel: code, user_id: Number(b.dataset.uid) });
      toast(r.success !== false ? "دست رد شد" : (faSrvErr(r.error_message) || r.error_message || "رد نشد"));
      loadHands();
    };
  });
}
async function modSheet() {
  /* فالبک RoomMod — فقط برای مدیر واقعی؛ هیچ prompt شناسهٔ عددی اینجا نیست (ادغام پنل مدیر در roommod.js) */
  if (!S.isRoomMod) { toast("ابزار مدیر فقط برای مدیر اتاق فعال است"); return; }
  if (window.RoomMod) { RoomMod.open(); return; }
  const code = S.roomCode;
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet";
  sh.innerHTML = `<div class="sheet-title">ابزار مدیر (فالبک)</div>
    <div class="note">پنل کامل مدیر بارگذاری نشد — این نسخهٔ سبک است؛ عملیات روی کاربر را از پنل کامل انجام بده</div>
    <div class="opt" id="ms-chat">روشن کردن چت اتاق</div>
    <div class="opt" id="ms-dismsg">خاموش کردن چت اتاق</div>
    <div class="opt" id="ms-hand">تنظیم دستبلندی (باز / دعوت / درخواست)</div>
    <div class="opt" id="ms-clips">خاموش کردن کلیپها</div>
    <div class="opt" id="ms-killreplay">حذف بازپخش اتاق</div>
    ${pcFlag("enableHostHub") ? '<div class="opt" id="ms-mute-others">میوت کردن بقیهٔ گویندهها</div><div class="opt" id="ms-end">پایان دادن به اتاق</div>' : ""}
    <button class="mini" id="ms-close" style="width:100%;margin-top:8px">بستن</button>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  bg.onclick = () => { bg.remove(); sh.remove(); };
  document.getElementById("ms-close").onclick = () => { bg.remove(); sh.remove(); };
  if (document.getElementById("ms-mute-others")) document.getElementById("ms-mute-others").onclick = async () => {
    /* mute_other_speakers {channel, source} — همهٔ گویندههای دیگر میوت میشوند (فلگ enableHostHub) */
    const r = await api("mute_other_speakers", { channel: code, source: "web" });
    const ok = r && r.success !== false && r.error_message == null;
    toast(ok ? "بقیهٔ گویندهها میوت شدند" : (faSrvErr(r.error_message) || (r && r.error_message) || "ثبت نشد"));
  };
  if (document.getElementById("ms-end")) document.getElementById("ms-end").onclick = async () => {
    /* end_channel {channel, source} — جریان پایان اتاق: پاکسازی کامل نشست رسانهای و سپس roomEndedScreen */
    const el2 = document.getElementById("ms-end");
    el2.textContent = "در حال پایان دادن…";
    const r = await api("end_channel", { channel: code, source: "web" });
    const ok = r && r.success !== false && r.error_message == null;
    if (ok) {
      S.roomCode = ""; clearInterval(S.roomTimer);
      if (S.pingTimer) { clearInterval(S.pingTimer); S.pingTimer = null; }
      if (S.agora) { try { S.agora.leave(); } catch (e) {} }
      roomKeeperDisarm();
      S._roomBoot = null; S._enteringRoom = false;
      try { localStorage.removeItem("ch_room"); localStorage.removeItem("ch_room_t"); } catch (e) {}
      bg.click();
      roomEndedScreen(code);
    } else { el2.textContent = "پایان دادن به اتاق"; toast("پایان اتاق ثبت نشد — " + (faSrvErr(r && r.error_message) || (r && r.error_message) || "ناموفق")); }
  };
  document.getElementById("ms-chat").onclick = async () => { const on = await api("enable_channel_messages", { channel: code }); toast(on.success !== false && on.error_message == null ? "چت اتاق روشن شد" : (faSrvErr(on.error_message) || "روشن نشد")); };
  document.getElementById("ms-dismsg").onclick = async () => { const r = await api("disable_channel_messages", { channel: code }); toast(r.success !== false && r.error_message == null ? "چت اتاق خاموش شد" : (faSrvErr(r.error_message) || "ثبت نشد")); };
  document.getElementById("ms-clips").onclick = async () => { const r = await api("disable_channel_clips", { channel: code }); toast(r.success !== false && r.error_message == null ? "کلیپها خاموش شد" : (faSrvErr(r.error_message) || "ثبت نشد")); };
  document.getElementById("ms-killreplay").onclick = async () => { const r = await api("disable_replay", { channel: code }); toast(r.success !== false && r.error_message == null ? "بازپخش حذف شد" : (faSrvErr(r.error_message) || "ثبت نشد")); };
  document.getElementById("ms-hand").onclick = () => {
    const bg2 = document.createElement("div"); bg2.className = "sheet-bg";
    const sh2 = document.createElement("div"); sh2.className = "sheet";
    sh2.innerHTML = `<div class="opt" id="hs-0">دستبلندی باز — همه میتوانند دست بدهند</div><div class="opt" id="hs-1">فقط با دعوت مدیر</div><div class="opt" id="hs-2">درخواست — مدیر تأیید میکند</div>`;
    document.body.appendChild(bg2); document.body.appendChild(sh2);
    bg2.onclick = () => { bg2.remove(); sh2.remove(); };
    [0,1,2].forEach(v => document.getElementById("hs-"+v).onclick = async () => {
      const r = await api("update_handraise_queue_setting", { channel: code, handraise_queue_setting: v });
      toast(r.success !== false && r.error_message == null ? ["دستبلندی باز شد","فقط با دعوت مدیر شد","حالت درخواست شد"][v] : (faSrvErr(r.error_message) || "ثبت نشد"));
      bg2.click();
    });
  };
}
/* ── کارت کوچک کاربر در اتاق (تپ روی آواتار هر شنونده/گوینده) —
   وضعیت فالو واقعی از endpoint چک میشود (me{return_following_ids:true} + پرچم is_followed سرور)؛
   follow/unfollow با endpoint واقعی؛ دکمه بعد از نتیجهٔ واقعی endpoint وضعیت میگیرد
   (optimistic با rollback روی خطا) ── */
function setUmcFollow(btn, on) {
  btn.dataset.followed = on ? "1" : "0";
  btn.classList.toggle("on", on);
  btn.textContent = on ? "دنبالشده" : "دنبال کردن";
}
function userMiniCard(uid, anchorEl) {
  const id = Number(uid);
  if (!id) return;
  const u = (S.users || []).find(x => String(x.user_id) === String(uid)) || { user_id: id };
  const isSelfCard = String(uid) === String(S.uid);
  document.querySelectorAll(".umc, .umc-back").forEach(e => e.remove());
  const back = document.createElement("div"); back.className = "umc-back";
  const card = document.createElement("div"); card.className = "umc";
  const followed0 = isFollowedUser(u);
  /* فرمان مالک: روی کارت خود کاربر «دنبال کردن» معنی ندارد — بهجایش «رفتن به شنوندهها» وقتی روی صحنه است */
  const followBtn = isSelfCard ? "" : `<button class="umc-follow" id="umc-follow" data-followed="${followed0 ? "1" : "0"}">${followed0 ? "دنبالشده" : "دنبال کردن"}</button>`;
  const selfStage = (isSelfCard && S._isSpeaker) ? `<div class="opt" id="umc-to-aud">رفتن به شنوندهها</div><div class="note" style="font-size:11px;color:var(--sec)">میک بسته میشود و از صحنه پایین میآیی</div>` : "";
  /* فرمان مالک: 👋 زامبی ممنوع — دستبلندی فقط از صف واقعی سرور؛ اگر در صف است، لغو از همین کارت */
  const selfHandUp = isSelfCard && Array.isArray(S._handsLast && S._handsLast.list) &&
    S._handsLast.list.some(h => String((h.user_profile || {}).user_id || h.user_id) === String(S.uid));
  const selfHandOpt = selfHandUp ? `<div class="opt" id="umc-hand-lower">پایین آوردن دست</div>` : "";
  card.innerHTML = `<div class="umc-head">${avatarHtml(u, 40)}<div class="umc-name">${esc(u.name || u.username || "")}</div><span class="umc-state" id="umc-state">${(!isSelfCard && followed0) ? "دنبالشده" : ((!isSelfCard) ? "دنبالنشده" : "کارت تو")}</span></div>
    ${followBtn}${selfStage}${selfHandOpt}
    <div class="opt umc-prof" id="umc-prof">نمایهٔ کامل</div>`;
  document.body.appendChild(back); document.body.appendChild(card);
  const handLower = document.getElementById("umc-hand-lower");
  if (handLower) handLower.onclick = async (ev) => {
    ev.stopPropagation(); handLower.textContent = "در حال پایین آوردن…";
    const r = await api("become_speaker", { channel: S.roomCode, channel_id: S.roomChannelId, raise_hands: false, unraise_hands: true }).catch(e => netFail(e, true));
    const ok = !!(r && r.success !== false && r.error_message == null);
    if (ok) { S._handRaised = false; const hb0 = document.getElementById("b-hand"); if (hb0) { hb0.textContent = "دست"; hb0.classList.remove("rd-hand-up"); } drawUsers(); toast("دست پایین آورده شد"); }
    else toast("پایین آوردن دست ثبت نشد — " + ((r && r.error_message) || "ناموفق"));
    handLower.textContent = ok ? "دست پایین آورده شد" : "پایین آوردن دست";
  };
  /* «رفتن به شنوندهها»: endpoint اختصاصی downgrade در APK مرجع نیست — مسیر صادقانه:
     تلاش uninvite_speaker روی خود کاربر (اگر سرور پذیرفت نقش سروری پایین میآید) + در هر صورت
     تخلیهٔ واقعی میک (unpublish + close) و setClientRole("audience") در آگورا؛ snapshot بعدی سرور وضعیت را همگن میکند */
  const toAud = document.getElementById("umc-to-aud");
  if (toAud) toAud.onclick = async (ev) => {
    ev.stopPropagation(); toAud.textContent = "در حال پایین آمدن…";
    let srvOk = false;
    try { const r = await api("uninvite_speaker", { channel: S.roomCode, user_id: id }); srvOk = !!(r && r.success !== false && r.error_message == null); } catch (e) {}
    try { if (S._micTrack) { try { await S.agora.unpublish([S._micTrack]); } catch (e) {} try { S._micTrack.close(); } catch (e) {} } } catch (e) {}
    S._micTrack = null; S._micPublished = false; S._micMuted = false;
    try { if (S.agora) await S.agora.setClientRole("audience"); } catch (e) {}
    S._isSpeaker = false;
    updateMicStatusAll(); drawUsers(); updateRoomStat();
    toAud.textContent = "به شنوندهها منتقل شدی";
    setTimeout(() => { document.querySelectorAll(".umc, .umc-back").forEach(e => e.remove()); }, 900);
    toast(srvOk ? "از صحنه پایین آمدی — میک بسته شد" : "از صحنه پایین آمدی (میک بسته شد) — نقش سروری با رفرش بعدی همگن میشود");
  };
  if (!isSelfCard) {
  /* پروفایلینگ شنونده (fible-room-games): حضور/ورود از snapshotهای واقعی get_channel */
  if (S.roomCode) localApi("/roomstats?channel=" + encodeURIComponent(S.roomCode)).then(rs => {
    const hit = ((rs && rs.stats) || []).find(x => String(x.uid) === String(id));
    if (!hit || !card.parentNode) return;
    const mm = Math.floor((hit.seconds || 0) / 60);
    const line = document.createElement("div");
    line.className = "opt umc-stats";
    line.textContent = `حضور در این اتاق: ${mm ? toFaDigits(mm) + " دقیقه" : toFaDigits(hit.seconds || 0) + " ثانیه"} · ${toFaDigits(hit.joins || 1)} ورود`;
    const profEl = card.querySelector(".umc-prof"); if (profEl) card.insertBefore(line, profEl); else card.appendChild(line);
  }).catch(() => null);
  } /* پایان شاخهٔ غیرخودی (فالو/آمار روی کارت خودی معنا ندارد) */
  const r = anchorEl.getBoundingClientRect();
  card.style.visibility = "hidden";
  requestAnimationFrame(() => {
    const cw = card.offsetWidth, ch = card.offsetHeight;
    let x = Math.min(Math.max(8, r.left + r.width / 2 - cw / 2), window.innerWidth - cw - 8);
    let y = r.top - ch - 8; if (y < 8) y = Math.min(r.bottom + 8, window.innerHeight - ch - 8);
    card.style.left = x + "px"; card.style.top = y + "px"; card.style.visibility = "";
  });
  const close = () => { back.remove(); card.remove(); };
  back.onclick = close;
  /* چک وضعیت واقعی از endpoint: me{return_following_ids:true} — بعد از پاسخ، دکمه/نشان با وضعیت سرور همگن میشوند */
  followStore.syncFromServer(true).then(() => {
    const on = followStore.has(id);
    const fb = document.getElementById("umc-follow");
    if (fb && !fb.disabled && fb.dataset.followed !== (on ? "1" : "0")) setUmcFollow(fb, on);
    const st = document.getElementById("umc-state"); if (st && !isSelfCard) st.textContent = on ? "دنبالشده" : "دنبالنشده";
  }).catch(() => { /* نتیجهٔ سینک تأیید فالو اختیاری است */ });
  const fb = document.getElementById("umc-follow");
  if (fb) fb.onclick = async (ev) => {
    ev.stopPropagation();
    if (fb.disabled) return;
    const willFollow = fb.dataset.followed !== "1";
    const prevOn = fb.dataset.followed === "1";
    fb.disabled = true;
    setUmcFollow(fb, willFollow); /* optimistic — فقط نمایش؛ نتیجهٔ واقعی از endpoint میآید */
    let ok = false, errMsg = "";
    try {
      const res = await api(willFollow ? "follow" : "unfollow", { user_id: id });
      ok = !!(res && res.success !== false && !res._rate_limited);
      if (!ok) errMsg = faSrvErr(res && res.error_message) || (res && res.error_message) || "ناموفق";
    } catch (e) { errMsg = (e && e.message) || "ناموفق"; }
    if (ok) {
      followStore.mark(id, willFollow); refreshFollowMarks();
      try { await followStore.syncFromServer(true); } catch (e) {}
      const on = followStore.has(id);
      setUmcFollow(fb, on);
      const st = document.getElementById("umc-state"); if (st) st.textContent = on ? "دنبالشده" : "دنبالنشده";
      toast(on ? "دنبال شد" : "از دنبال کردن برداشته شد");
    } else {
      setUmcFollow(fb, prevOn); /* rollback — وضعیت واقعی endpoint تغییر نکرده */
      toast(errMsg || "ناموفق — وضعیت برگشت");
    }
    fb.disabled = false;
  };
  document.getElementById("umc-prof").onclick = () => { close(); profileScreen(id); };
}

async function userSheet(uid) {
  const r = await api("get_profile", { user_id: Number(uid) });
  const up = r.user_profile || {};
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet";
  const rid = "react-grid-" + Date.now();
  const um = userAudioMuted(uid);
  /* گارد بلاک: کاربر مسدودشده در شیت اتاق کنش تماس ندارد — فقط رفع مسدودی */
  const usBlocked = isUserBlocked(uid) || up.blocked_by_me === true || up.is_blocked === true;
  const blkLabel = usBlocked ? "رفع مسدودی این کاربر" : "مسدود کردن این کاربر";
  const blkOpt = String(uid) !== String(S.uid) ? `<div class="opt" id="us-blk">${blkLabel}</div>` : "";
  const repOpt = String(uid) !== String(S.uid) ? `<div class="opt" id="us-report">گزارش تخلف این کاربر</div>` : "";
  const guardedOpt = (id, fallbackHtml) => usBlocked ? "" : fallbackHtml;
  sh.innerHTML = `<div class="opt" id="us-prof">نمایهٔ ${esc(up.name || uid)}</div>${usBlocked ? '<div class="note" style="color:#FF3B30">این کاربر مسدود شده — دنبال کردن و ویو غیرفعال است</div>' : ""}${guardedOpt("us-follow", '<div class="opt" id="us-follow">دنبال کردن</div>')}${guardedOpt("us-wave", '<div class="opt" id="us-wave">ویو بفرست</div>')}${S.roomCode && !usBlocked ? `<div class="opt" id="us-locmute">${um ? "وصل کردن صدای این کاربر (محلی)" : "قطع صدای این کاربر (محلی)"}</div>` : ""}${(S.roomCode && S.isRoomMod && !usBlocked) ? `<div class="opt" id="us-mod">بیصدا کردن بهعنوان مدیر</div><div class="opt" id="us-prom">ارتقا به مدیر اتاق</div><div class="opt" id="us-kick" style="color:var(--red,#e0483e)">اخراج از اتاق</div>` : ""}${blkOpt}${repOpt}
    <div class="sec-h" style="margin:10px 0 6px"><span>واکنش به ${esc((up.name || "").split(" ")[0] || "این کاربر")}</span></div>
    <div class="reactions" id="${rid}"></div>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  bg.onclick = () => { bg.remove(); sh.remove(); };
  // واکنش زنده به سخنران
  if (S.roomCode) {
    (async () => {
      const g = await api("get_channel", { channel: S.roomCode });
      const ch = (g.channel && typeof g.channel === "object") ? g.channel : g;
      const opts = ch.emoji_reaction_options || S.emojiOptions || [];
      const box = document.getElementById(rid);
      if (!opts.length) { box.innerHTML = `<div class="note">واکنش در این اتاق فعال نیست</div>`; return; }
      opts.slice(0, 18).forEach(e => {
        const b = document.createElement("button"); b.textContent = e;
        b.onclick = async () => {
          /* emoji_reaction فقط {channel, emoji} — ارسال user_id روی سرور «Invalid operation» میدهد (پراب زنده) */
          const r = await api("emoji_reaction", { channel: S.roomCode, emoji: e });
          toast(r.success ? "واکنش فرستاده شد" : (faSrvErr(r.error_message) || "واکنش فرستاده نشد")); bg.click();
        };
        box.appendChild(b);
      });
    })();
  }
  document.getElementById("us-prof").onclick = () => { bg.click(); profileScreen(Number(uid)); };
  const usf = document.getElementById("us-follow");
  if (usf) usf.onclick = async () => { const v = await api("follow", { user_id: Number(uid) }); toast(v.success ? "دنبال شد" : "ناموفق"); bg.click(); };
  const usw = document.getElementById("us-wave");
  if (usw) usw.onclick = async () => { /* بدنهٔ واقعی پرابشده: {to_user_profile_id, wave_id, source} */ const v = await api("send_wave", { to_user_profile_id: Number(uid), wave_id: "👋", source: 19 }); toast(v.success !== false && v.error_message == null ? "ویو فرستاده شد" : (faSrvErr(v.error_message) || "ویو فرستاده نشد")); bg.click(); };
  /* بلاک/رفع مسدودی + گزارش از منوی اتاق — endpoint رسمی block/unblock با مودال تأیید */
  const usb = document.getElementById("us-blk");
  if (usb) usb.onclick = () => {
    if (usBlocked) {
      iosModal("رفع مسدودی", "از این کاربر مسدودی برداشته شود؟", [
        { t: "انصراف", k: "gray" },
        { t: "رفع مسدودی", k: "blue", f: async () => { const v = await api("unblock", { user_id: Number(uid) }); toast(v.success !== false ? "مسدودی برداشته شد" : (v.error_message || "ناموفق")); bg.click(); if (v.success !== false) blockStore.syncFromServer(true); } }
      ]);
    } else {
      iosModal("مسدود کردن کاربر", "از این کاربر، همهجا حذف میشود. مطمئنی؟", [
        { t: "انصراف", k: "gray" },
        { t: "مسدود کن", k: "red", f: async () => { const v = await api("block", { user_id: Number(uid) }); toast(v.success !== false ? "کاربر مسدود شد" : (v.error_message || "ناموفق")); bg.click(); if (v.success !== false) blockStore.syncFromServer(true); } }
      ]);
    }
  };
  const usr = document.getElementById("us-report");
  if (usr) usr.onclick = () => iosModal("گزارش تخلف", "این کاربر را گزارش میکنی؟", [
    { t: "انصراف", k: "gray" },
    { t: "گزارش", k: "red", f: async () => { const v = await api("report_user", { user_id: Number(uid), reason: "other" }); toast(v.success !== false ? "گزارش ثبت شد" : (v.error_message || "گزارش ثبت نشد — endpoint گزارش کاربر در upstream در دسترس نیست")); bg.click(); } }
  ]);
  if (S.roomCode) {
    const lm = document.getElementById("us-locmute");
    if (lm) lm.onclick = () => {
      const m = !userAudioMuted(uid);
      const ok = setPerUserAudioMuted(uid, m);
      if (ok) { toast(m ? "صدای این کاربر برای تو قطع شد" : "صدای این کاربر وصل شد"); bg.click(); }
    };
    const md = document.getElementById("us-mod");
    if (md) md.onclick = async () => {
      const v = await api("mute_speaker", { channel: S.roomCode, user_id: Number(uid) });
      toast(v.success !== false ? "بیصدا شد (سمت سرور)" : (v.error_message || "بیصدا نشد — شاید این کاربر از اپ رسمی است")); bg.click();
    };
    const pr = document.getElementById("us-prom");
    if (pr) pr.onclick = async () => {
      const v = await api("make_moderator", { channel: S.roomCode, channel_id: S.roomChannelId, user_id: Number(toEnDigits(uid)) });
      const ok = v && v.success !== false && v.error_message == null;
      toast(ok ? "این کاربر مدیر اتاق شد" : "ارتقا ثبت نشد — " + (faSrvErr(v.error_message) || v.error_message || "ناموفق"));
      if (ok) { bg.click(); if (typeof refreshRoom === "function") { try { refreshRoom(); } catch (e) {} } }
    };
    const kk = document.getElementById("us-kick");
    if (kk) kk.onclick = () => {
      const nm = (up && up.name) || uid;
      bg.click();
      roomAdminConfirm("اخراج از اتاق", `${nm} از این اتاق اخراج و بلاک میشود. مطمئنی؟`, "اخراج", async () => {
        const v = await api("block_from_channel", { channel: S.roomCode, channel_id: S.roomChannelId, user_id: Number(toEnDigits(uid)) });
        const ok = v && v.success !== false && v.error_message == null;
        toast(ok ? "کاربر اخراج شد" : "اخراج ثبت نشد — " + (faSrvErr(v.error_message) || v.error_message || "ناموفق"));
        if (ok && typeof refreshRoom === "function") { try { refreshRoom(); } catch (e) {} }
      });
    };
  }
}

/* ── اعلانها: زیرصفحهٔ کامل تنظیمات اعلان (نه شیت) — نمایش از get_settings، ثبت با update_notifications ── */
function setRoomAudioMuted(m) {
  S._audioMuted = m;
  try { if (S._bgAudio) S._bgAudio.muted = m; } catch (e) {}
  /* R5/A6: AudioContext مشترک را suspend نمیکنیم — حلقهٔ keepAlive و مسیر WebAudio ترکهای بعدی
     نمیمیرد؛ میوت فقط setEnabled روی ترکهای ریموت است تا unmute همیشه برگشتپذیر باشد */
  ((S.agora && S.agora.remoteUsers) || []).forEach(u => {
    const t = u.audioTrack;
    if (t && typeof t.setEnabled === "function") { try { t.setEnabled(!m); } catch (e) {} }
  });
  const b = document.getElementById("b-mute");
  if (b) { b.classList.toggle("rd-off", !!m); b.classList.toggle("rd-dim", !!m); b.setAttribute("aria-label", m ? "وصل صدای اتاق" : "قطع صدای اتاق"); }
  updateRoomStat();
  toast(m ? "صدای اتاق قطع شد" : "صدای اتاق وصل شد");
}
/* ── وضعیت میک همیشه واضح (فرمان مالک): دکمهٔ داک دوحالته، پیل هدر، نشانگر کارت خودم، توست ── */
function micOpenState() {
  return !!(S._isSpeaker && S._micPublished && S._micTrack && S._micMuted !== true);
}
function updateMicPill() {
  /* پیل متن فارسی در هدر اتاق — همیشه فقط وضعیت واقعی؛ وقتی گوینده نیست پیل رندر نمیشود */
  const tb = document.querySelector(".topbar");
  if (!tb) return;
  let p = document.getElementById("mic-pill");
  if (!S._isSpeaker) { if (p) p.remove(); return; }
  if (!p) { p = document.createElement("span"); p.id = "mic-pill"; tb.appendChild(p); }
  const on = micOpenState();
  p.textContent = "میکروفون: " + (on ? "باز" : "بسته");
  p.className = "mic-pill " + (on ? "mp-on" : "mp-off");
}
function updateMicDockBtn() {
  const b = document.getElementById("b-mic");
  if (!b) return;
  const on = micOpenState();
  b.classList.toggle("rd-mic-on", on);
  b.classList.toggle("rd-mic-off", !on);
  b.classList.remove("rd-off", "rd-dim");
  const lbl = b.querySelector(".rd-l"); if (lbl) lbl.textContent = on ? "میک باز" : "میک بسته";
  b.setAttribute("aria-label", on ? "خاموش کردن میکروفون" : "باز کردن میکروفون");
  b.setAttribute("aria-pressed", String(on));
}
function updateSelfMicBadge() { drawUsers(); } /* نشانگر میک روی کارت خودم از drawUsers میآید */
function updateMicStatusAll() { updateMicPill(); updateMicDockBtn(); updateRoomStat(); ensureMicMeter(); drawUsers(); }
/* کلیک دکمهٔ میک: ترک منتشر نشده → باز کردن واقعی میک (ارتقا+publish)؛ وگرنه میوت/آنمیوت */
function micBtnAction() {
  if (S._isSpeaker && !S._micTrack) { promoteMicToHost().then(ok => { if (ok) toast("میک باز شد"); }); return; }
  setMicMuted(!(S._micMuted === true));
}
/* اندازگر صدای خودم: ~۳۰ دندانهٔ سبز زیر داک — بلندی لحظهای میک خود کاربر (getVolumeLevel ترک لوکال).
   ترک منتشر نشده → حالت ثابت/قرمز تا مالک بداند صدایش واقعاً منتقل نمیشود */
function ensureMicMeter() {
  if (!document.getElementById("mic-meter")) {
    const d = document.createElement("div"); d.id = "mic-meter"; d.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 30; i++) d.appendChild(document.createElement("i"));
    document.body.appendChild(d);
  }
  if (!S._micMeterTimer) S._micMeterTimer = setInterval(micMeterTick, 100);
}
function micMeterTick() {
  const m = document.getElementById("mic-meter");
  if (!m) { if (S._micMeterTimer) { clearInterval(S._micMeterTimer); S._micMeterTimer = null; } return; }
  const on = micOpenState();
  m.classList.toggle("mm-off", !on);
  let lvl = 0;
  if (on) {
    try { lvl = (S._micTrack && typeof S._micTrack.getVolumeLevel === "function") ? S._micTrack.getVolumeLevel() : 0; }
    catch (e) { lvl = 0; }
    if (!lvl) { try { lvl = S._micTrack && S._micTrack._mockVol || 0; } catch (e2) {} }
  }
  lvl = Math.max(0, Math.min(1, Number(lvl) || 0));
  const bars = m.children;
  for (let i = 0; i < bars.length; i++) {
    /* شکل موج: مرکز بلندتر + کمی نوسان لحظهای */
    const center = 1 - Math.abs(i - bars.length / 2) / (bars.length / 2);
    const h = on ? 3 + Math.round((10 + lvl * 40) * (0.35 + 0.65 * center) * (0.75 + Math.random() * 0.25)) : 3;
    bars[i].style.height = Math.min(52, h) + "px";
  }
}
/* دکمهٔ میک در داک — برای شنوندهای که تازه گوینده شده هم داخل میشود */
function ensureMicDockBtn() {
  const tools = document.querySelector(".room-dock");
  if (!tools || document.getElementById("b-mic")) { updateMicDockBtn(); return; }
  const hand = document.getElementById("b-hand");
  const b = document.createElement("button");
  b.className = "rd-act"; b.id = "b-mic";
  b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/><path class="mp-slash" d="M4 4l16 16"/></svg><span class="rd-l">میک</span>';
  b.onclick = () => micBtnAction();
  if (hand && hand.parentNode === tools) tools.insertBefore(b, hand); else tools.insertBefore(b, tools.firstChild);
  updateMicDockBtn();
}
/* دوباره‌اتصال بدون توکن با نقش host: اگر توکن upstream فقط برای شنونده (audience) صادر شده باشد،
   publish با همان توکن ممکن نمیشود — این مسیر دوم نجات است و لاگش در گزارش فنی صدا می‌نشیند */
async function rejoinTokenlessAndPublish() {
  try {
    diagDraw("AGORA: publish با توکن نشد — تلاش مجدد بدون توکن با نقش host");
    try { await S.agora.leave(); } catch (e) {}
    await new Promise(r => setTimeout(r, 250));
    await S.agora.setClientRole("host");
    diagDraw("AGORA: rejoin — setClientRole(host) resolve شد");
    const _appid0 = pcAgoraAppId(S._lastJoinResp); if (!_appid0) { diagDraw("AGORA: AppID در دسترس نیست — فالبک خاموش است"); return false; }
    await S.agora.join(_appid0, S.roomCode, null, Number(S.uid) || 0);
    diagDraw("AGORA: rejoin — join بدون توکن resolve شد");
    S._audioAttached = new Set();
    await S.agora.publish([S._micTrack]);
    diagDraw("AGORA: rejoin — publish میک resolve شد");
    return true;
  } catch (e) {
    diagDraw("AGORA: rejoin بدون توکن شکست — " + (e && e.message || e));
    return false;
  }
}
/* ارتقای واقعی به گوینده در آگورا: نقش کلاینت → host + publish میک (مجوز مرورگر گرفته میشود) */
async function promoteMicToHost() {
  if (!S.agora || !window.AgoraRTC || !S.roomCode) { diagDraw("AGORA: ارتقا به گوینده — کلاینت صدا وصل نیست"); toast("اتصال صدا وصل نیست — چند ثانیه بعد دکمهٔ میک را دوباره بزن"); return false; }
  let roleOk = true;
  try { await S.agora.setClientRole("host"); diagDraw("AGORA: گام۱ — setClientRole(host) resolve شد"); }
  catch (e) {
    roleOk = false;
    const m = "نقش گوینده در آگورا ثبت نشد — " + (e && e.message || e);
    diagDraw("AGORA: گام۱ قرمز — " + m); toast(m); updateMicStatusAll(); return false;
  }
  if (!S._micPublished) {
    try {
      diagDraw("AGORA: گام۲ — createMicrophoneAudioTrack…");
      if (!S._micTrack) S._micTrack = await AgoraRTC.createMicrophoneAudioTrack();
      try { if (S._micTrack.setEnabled) await S._micTrack.setEnabled(true); } catch (ee) { diagDraw("AGORA: setEnabled(true) میک — " + ee.message); }
      await S.agora.publish([S._micTrack]);
      S._micPublished = true; S._micMuted = false;
      capSelfCheck();
      /* فرمان مالک: state ترک منتشرشده لاگ میشود — تشخیصِ «صدای منو کسی نمیشنود» */
      const t = S._micTrack;
      diagDraw("AGORA: گام۳ — publish resolve شد؛ ترک id=" + (t.trackId || "?") + " enabled=" + (typeof t.isEnabled === "function" ? t.isEnabled() : (t._enabled !== undefined ? t._enabled : "?")) + " muted=" + (t.muted !== undefined ? t.muted : "?"));
      const v = (typeof t.getVolumeLevel === "function") ? t.getVolumeLevel() : null;
      if (v != null) diagDraw("AGORA: ولوم لحظهای میک — " + Number(v).toFixed(2));
    } catch (me) {
      diagDraw("AGORA: گام۳ قرمز — publish شکست: " + me.message);
      const ok2 = await rejoinTokenlessAndPublish();
      if (ok2) { S._micPublished = true; S._micMuted = false; }
      else {
        toast("میک منتشر نشد — " + me.message + "؛ توکن صدا ممکن است فقط برای شنونده صادر شده باشد");
        updateMicStatusAll();
        return false;
      }
    }
  }
  updateMicStatusAll();
  return true;
}
async function setMicMuted(m) {
  const t = S._micTrack;
  if (!t || typeof t.setEnabled !== "function") { toast("میکروفون هنوز وصل نیست — اتصال صدا را چک کن"); return; }
  try { await t.setEnabled(!m); } catch (e) { toast("تغییر وضعیت میک ثبت نشد — " + ((e && e.message) || "ناموفق")); return; }
  S._micMuted = m;
  updateMicStatusAll();
  toast(m ? "میک بسته شد" : "میک باز شد");
}
/* حجم صدای اتاق: مقدار ۰..۱۰۰ — روی ترکهای ریموت آگورا (۰..۱۰) و المان پسزمینه (۰..۱) */
function setRoomVolume(v) {
  S._roomVol = Math.max(0, Math.min(100, Number(v) || 0));
  try { if (S._bgAudio) S._bgAudio.volume = S._roomVol / 100; } catch (e) {}
  try { if (S._jrCtxNodes) S._jrCtxNodes.forEach(function (n) { if (n.gain) n.gain.gain.value = S._roomVol / 100; }); } catch (e) {}
  ((S.agora && S.agora.remoteUsers) || []).forEach(u => {
    const t = u.audioTrack;
    if (t && typeof t.setVolume === "function") { try { t.setVolume(S._roomVol / 10); } catch (e) {} }
  });
}
function setPerUserAudioMuted(uid, m) {
  const u = ((S.agora && S.agora.remoteUsers) || []).find(x => String(x.uid) === String(uid));
  if (!u || !u.audioTrack) { toast("ترک صدای این کاربر پیدا نشد — شاید روی صحنه نیست"); return null; }
  const t = u.audioTrack;
  /* R5/A4: فقط setEnabled — t.stop() حذف شد؛ ترک متوقفشدهٔ آگورا با setEnabled(true) تضمین برگشت پخش ندارد */
  try { if (typeof t.setEnabled === "function") t.setEnabled(!m); } catch (e) {}
  S._perUserMuted = S._perUserMuted || {};
  if (m) S._perUserMuted[String(uid)] = true; else delete S._perUserMuted[String(uid)];
  return true;
}
function userAudioMuted(uid) { return !!((S._perUserMuted || {})[String(uid)]); }
function applyTrackMute(user, media) {
  if (media !== "audio") return;
  const t = user.audioTrack;
  if (!t || typeof t.setEnabled !== "function") return;
  try {
    if (S._audioMuted === true || userAudioMuted(user.uid)) t.setEnabled(false);
    else t.setEnabled(true);
  } catch (e) {}
}
/* ── صدا (Agora Web) ── */
/* تخلیهٔ کامل چرخهٔ صدا در خروج: گارد ورود خودکار (S._autoAudioCode) باید ریست شود
   تا ورود دوبارهٔ همان اتاق بدون تاچ صدای تازه بگیرد — ریشهٔ باگ «بعد از خروج صدا نیست». */
/* ── WebAudio پخش (فیکس Chrome Android autoplay): مسیر واحدِ خروجی = JR.ctx → destination. */
function jrAudioCtx() {
  if (S._jrCtx) return S._jrCtx;
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { S._jrCtx = new AC(); } catch (e) { diagDraw("AUDIO: ساخت AudioContext شکست — " + e.message); return null; }
  if (!S._jrCtxNodes) S._jrCtxNodes = new Map();
  return S._jrCtx;
}
function jrNeedsElementFallback() {
  var ua = navigator.userAgent || "";
  return /iPhone|iPad|iPod/.test(ua) && !(window.AudioContext && "createMediaStreamSource" in window.AudioContext.prototype);
}
function jrVolMeterOn() {
  try { if (/[?&]vol=1\b/.test(location.search)) return true; return localStorage.getItem("jrVolMeter") === "1"; } catch (e) { return false; }
}
function jrEnsureVolMeter() {
  /* پایش mute واقعی (بازبینی ChatGPT): رویداد فقط برای «تغییر» میآید؛ گویندهای که قبل از ورود ما
     mute بودهاند رویداد ندارند — پس هر ۳ثانیه سطح صدای واقعی هر ترک خوانده میشود؛
     ۷ تیک پیوستهٔ سکوت (~21ثانیه) = قرمز، هر صدای محسوس = سبز */
  if (!S._muteWatchTimer) {
    S._muteZero = S._muteZero || new Map();
    S._muteWatchTimer = setInterval(function () {
      try {
        const ru = (S.agora && S.agora.remoteUsers) || [];
        ru.forEach(function (u) {
          const t = u.audioTrack;
          if (!t || typeof t.getVolumeLevel !== "function") return;
          let v = 0;
          try { v = t.getVolumeLevel() || 0; } catch (e) { return; }
          const k = String(u.uid);
          if (v < 0.02) {
            const c = (S._muteZero.get(k) || 0) + 1;
            S._muteZero.set(k, c);
            if (c === 7 && !(S._muteMap && S._muteMap.get(k))) { S._muteMap = S._muteMap || new Map(); S._muteMap.set(k, true); drawUsers(); }
          } else {
            if (S._muteZero.get(k)) S._muteZero.set(k, 0);
            if (S._muteMap && S._muteMap.get(k) === true) { S._muteMap.set(k, false); drawUsers(); }
          }
        });
      } catch (e) {}
    }, 3000);
  }
  if (S._jrVolTimer || !jrVolMeterOn()) return;
  S._jrVolTimer = setInterval(function () {
    try {
      var ctx = jrAudioCtx(); if (!ctx || !S._jrCtxNodes) return;
      S._jrCtxNodes.forEach(function (n, uid) {
        var lvl = 0;
        if (n.analyser) { var buf = new Float32Array(n.analyser.fftSize); try { n.analyser.getFloatTimeDomainData(buf); } catch (e) {} var sum = 0; for (var i = 0; i < buf.length; i++) sum += buf[i] * buf[i]; lvl = Math.sqrt(sum / buf.length); }
        diagDraw("VOL: uid=…" + String(uid).slice(-4) + " سطح=" + Math.round(lvl * 100) + "% ctx=" + ctx.state);
      });
    } catch (e) {}
  }, 1000);
}
function jrDetachRemote(uidKey) {
  if (!S._jrCtxNodes) return false;
  var n = S._jrCtxNodes.get(String(uidKey)); if (!n) return false;
  try { if (n.src) n.src.disconnect(); } catch (e) {}
  try { if (n.gain) n.gain.disconnect(); } catch (e) {}
  try { if (n.analyser) n.analyser.disconnect(); } catch (e) {}
  try { if (n.mst && n.mst.stop) n.mst.stop(); } catch (e) {}
  S._jrCtxNodes.delete(String(uidKey));
  if (S._audioAttached) S._audioAttached.delete(String(uidKey));
  return true;
}
function jrTeardownAllAudio() {
  if (S._jrCtxNodes) { Array.from(S._jrCtxNodes.keys()).forEach(jrDetachRemote); S._jrCtxNodes.clear(); }
  if (S._jrVolTimer) { clearInterval(S._jrVolTimer); S._jrVolTimer = null; }
  if (S._muteWatchTimer) { clearInterval(S._muteWatchTimer); S._muteWatchTimer = null; }
  if (S._muteMap) S._muteMap.clear();
  if (S._muteZero) S._muteZero.clear();
  try { if (S._bgAudio) S._bgAudio.pause(); } catch (e) {}
  if (S._bgStream) { try { S._bgStream.getAudioTracks().forEach(function (tr) { try { S._bgStream.removeTrack(tr); } catch (e) {} }); } catch (e) {} }
  S._bgAnalyser = null;
}
function hookRemoteAudio(user, tag) {
  /* گارد typeof: user یا audioTrack نبود/غیرمنتظره بود — بی‌صدا رد شو، نه کرش */
  if (!user || typeof user.audioTrack === "undefined" || !user.audioTrack) { diagDraw(tag + "AGORA: ترک صوتی کاربر موجود نیست — نادیده"); return false; }
  const t = user.audioTrack;
  const uidKey = String(user && user.uid);
  if (!t || typeof t.getMediaStreamTrack !== "function") { diagDraw(tag + "AGORA: ترک صدا هنوز آماده نیست — نادیده"); return false; }
  S._audioAttached = S._audioAttached || new Set();
  /* فیکس دوبل صدا: اگر همین uid قبلاً attach شده، دوباره attach نکن — گارد بدون شرط _bgAudio */
  if (S._audioAttached.has(uidKey)) return false;
  S._audioAttached.add(uidKey);
  try {
    /* فیکس WebAudio (پرامپت §۲): مسیر واحد خروجی = AudioContext مشترک → destination. */
    var useElement = jrNeedsElementFallback();
    var ctx = jrAudioCtx();
    if (!useElement && ctx) {
      if (!S._jrCtxNodes) S._jrCtxNodes = new Map();
      var mst0 = null; try { mst0 = t.getMediaStreamTrack(); } catch (e) {}
      var existing = S._jrCtxNodes.get(uidKey);
      if (existing && mst0 && existing.trackId === mst0.id) {
        try { if (!mst0.enabled && !(S._audioMuted === true || userAudioMuted(user.uid))) mst0.enabled = true; } catch (e) {}
        diagDraw(tag + "BGAUDIO(WebAudio): ترک uid=…" + String(uidKey).slice(-4) + " از قبل وصل است");
      } else {
        if (existing) jrDetachRemote(uidKey);
        try {
          var src = ctx.createMediaStreamSource(new MediaStream([mst0]));
          var gain = ctx.createGain(); gain.gain.value = (typeof S._roomVol === "number" ? S._roomVol : 100) / 100;
          src.connect(gain); gain.connect(ctx.destination);
          var analyser = null;
          if (jrVolMeterOn()) { analyser = ctx.createAnalyser(); analyser.fftSize = 512; gain.connect(analyser); }
          S._jrCtxNodes.set(uidKey, { src: src, gain: gain, analyser: analyser, trackId: mst0 ? mst0.id : null, mst: mst0 });
          if (ctx.state === "suspended") ctx.resume().catch(function () { showAudioUnlockBtn(); });
          jrEnsureVolMeter();
          diagDraw(tag + "BGAUDIO(WebAudio): ترک uid=…" + String(uidKey).slice(-4) + " وصل شد (ctx=" + ctx.state + ")");
          try { mediaSessionArm(); roomKeeperArm(S.roomTopic, S.roomHouse || ""); } catch (e) {}
        } catch (e2) {
          diagDraw(tag + "BGAUDIO(WebAudio): اتصال ترک شکست — " + e2.message + " (fallback عنصری)");
          jrDetachRemote(uidKey); useElement = true;
        }
      }
    }
    if (!useElement && ctx) { diagDraw(tag + "AGORA: صدای کاربر " + user.uid + " وصل شد"); return true; }
    /* fallback عنصری (فقط iOS/Safari یا خطای WebAudio) */
    if (!S._bgAudio) {
      S._bgAudio = document.createElement("audio"); S._bgAudio.autoplay = true; S._bgAudio.playsInline = true; S._bgAudio.setAttribute("playsinline", ""); document.body.appendChild(S._bgAudio);
      S._bgStream = new MediaStream();
      try {
        if (!S._actx) S._actx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = S._actx.createOscillator(); const g = S._actx.createGain(); g.gain.value = 0;
        const dest = S._actx.createMediaStreamDestination();
        osc.connect(g); g.connect(dest); osc.start();
        dest.stream.getAudioTracks().forEach(tr => S._bgStream.addTrack(tr));
        S._bgDest = dest; /* برای تحلیل سطح صدا در شیت تشخیص بدون play آگورا */
      } catch (e) { diagDraw(tag + "BGAUDIO: سکوتِ نگهدارنده ساخته نشد — " + e.message); }
      S._bgAudio.srcObject = S._bgStream;
      S._bgAudio.play().catch(() => { showAudioUnlockBtn(); });
    }
    if (!S._bgStream.getAudioTracks().some(x => x.id === (t.getMediaStreamTrack() || {}).id)) {
      try {
        const mst = t.getMediaStreamTrack();
        const mutedNow = S._audioMuted === true || userAudioMuted(user.uid);
        if (!mutedNow && mst) { mst.enabled = true; mst.muted = false; }
        S._bgStream.addTrack(mst);
        /* کروم: ترکِ تازه‌افزوده‌شده به MediaStreamِ ست‌شده گاهی پخش نمیشود — srcObject باید دوباره ست شود */
        S._bgAudio.srcObject = S._bgStream;
        diagDraw(tag + "BGAUDIO: ترک ریموت افزوده شد (enabled=" + (mst ? mst.enabled : "?") + ", muted=" + (mutedNow ? "کاربرمute" : "نه") + ") — srcObject تازه‌ست شد");
      } catch (e) { diagDraw(tag + "BGAUDIO: افزودن ترک ریموت شکست — " + e.message); }
    } else {
      /* ترک از قبل هست ولی ممکن است خاموش مانده باشد — هر بار بیدارش کن */
      try { const mst = t.getMediaStreamTrack(); if (mst && !mst.enabled && !(S._audioMuted === true || userAudioMuted(user.uid))) { mst.enabled = true; diagDraw(tag + "BGAUDIO: ترک خاموشِ موجود بیدار شد"); } S._bgAudio.srcObject = S._bgStream; } catch (e) {}
    }
    S._bgAudio.play().then(() => {
      try { mediaSessionArm(); roomKeeperArm(S.roomTopic, S.roomHouse || ""); } catch (e) {}
    }).catch(() => { showAudioUnlockBtn(); });
  } catch (e) { diagDraw(tag + "BGAUDIO: " + e.message); }
  diagDraw(tag + "AGORA: صدای کاربر " + user.uid + " وصل شد");
  return true;
}
/* پس از هر join موفق، ترکهای ریموتی که قبل از اتصال ما روی صحنه بودند دوباره attach شوند — ورود دوم */
function reattachExistingRemoteAudio(tag) {
  let n = 0;
  try { (S.agora.remoteUsers || []).forEach(u => { if (u.audioTrack) { applyTrackMute(u, "audio"); if (hookRemoteAudio(u, tag)) n++; } }); } catch (e) {}
  if (n) diagDraw(tag + "AGORA: " + n + " ترک موجود دوباره کاشته شد");
  return n;
}
/* فیکس دوبل صدا (فایبل ۱۵۷): join همزمان دوم — دو کلاینت آگورا با دو subscription روی همان
   گوینده = اکو. ورود صوتی تکفرواز: هر join در جریان، join بعدی رد میشود */
async function joinAudio(code, token, manual) {
  if (S._audioJoining) { diagDraw("AGORA: join همزمان دوم رد شد — تکثیر بلوک شد"); return; }
  S._audioJoining = true;
  try { return await joinAudioInner(code, token, manual); }
  finally { S._audioJoining = false; }
}
async function joinAudioInner(code, token, manual) {
  try {
    if (!S.uid) { toast("user_id ندارد — اول پروفایل را باز کن"); return; }
    /* گارد ورود دوم: فقط وقتی return کن که اتصال زنده و استریم صوتی هم واقعاً کاشتهشده باشد؛
       در غیر این صورت ادامه بده — پس از خروج/ورود دوم، ترکها دوباره attach میشوند */
    const bgAlive = !!(S._bgAudio && S._bgStream && S._bgStream.getAudioTracks().length > 0);
    if (S.agora && (S.agora.connectionState === "CONNECTED" || S.agora.connectionState === "CONNECTING") && S.roomCode === code && bgAlive) { if (manual) toast("صدا همین حالا وصل است"); return; }
    if (!S.agora) {
      /* آگورا تنبل: SDK (~1MB) فقط با اولین ورود به اتاق لود میشود، نه در boot */
      if (!window.AgoraRTC) {
        /* فیکس ایران: download.agora.io برای IP ایران بسته/تحریمی است — SDK از خودمان سرو میشود؛
           CDN فقط فالبک است. (پرشین کلاب — از مالک تحویل گرفته شد) */
        await new Promise((res, rej) => {
          const s = document.createElement("script");
          s.src = "/AgoraRTC_N-4.20.0.js?v=201";
          s.onload = res;
          s.onerror = () => {
            const s2 = document.createElement("script");
            s2.src = "https://download.agora.io/sdk/release/AgoraRTC_N-4.20.0.js";
            s2.onload = res; s2.onerror = () => rej(new Error("لود کتابخانهٔ صدا ناموفق بود"));
            document.head.appendChild(s2);
          };
          document.head.appendChild(s);
        });
      }
      S.agora = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
    }
    try { await S.agora.leave(); } catch (e) {}
    /* نقش آگورا بر اساس نقش واقعی در اتاق: گویندهٔ واقعی = host (میک قابل publish) — شنونده = audience */
    await S.agora.setClientRole(S._isSpeaker ? "host" : "audience");
    S._audioAttached = new Set();
    S._subState = S._subState || {}; /* فیکس شنوندهٔ بیصدا: وضعیت subscribe هر کاربر برای شیت تشخیص */
    S.agora.on("user-published", async (user, media) => {
      const sk = String(user && user.uid);
      try {
        await S.agora.subscribe(user, media);
        S._subState[sk] = { state: "subscribed", media: media, at: Date.now() };
      } catch (se) {
        S._subState[sk] = { state: "failed", reason: (se && se.message) || String(se), media: media, at: Date.now() };
        diagDraw("AGORA: subscribe کاربر " + sk + " شکست — " + ((se && se.message) || se) + " — تلاش دوباره");
        try { await new Promise(r => setTimeout(r, 800)); await S.agora.subscribe(user, media); S._subState[sk] = { state: "subscribed", media: media, retry: true, at: Date.now() }; } catch (se2) { S._subState[sk] = { state: "failed", reason: (se2 && se2.message) || String(se2), media: media, at: Date.now() }; return; }
      }
      applyTrackMute(user, media);
      if (media === "audio") hookRemoteAudio(user, "");
      else diagDraw("AGORA: صدای کاربر " + user.uid + " وصل شد");
    });
    S.agora.on("user-unpublished", async (user, media) => { if (media !== "audio") return; var k = String(user && user.uid); S._muteMap && S._muteMap.set(k, true); drawUsers(); if (jrDetachRemote(k)) diagDraw("BGAUDIO(WebAudio): ترک uid=…" + k.slice(-4) + " قطع شد (unpublished)"); });
    /* تشخیص mute گوینده از خود آگورا (بازبینی ChatGPT): user-info-updated با mute-audio/unmute-audio */
    S._muteMap = S._muteMap || new Map();
    S.agora.on("user-info-updated", (uid2, msg2) => {
      const k3 = String(uid2 == null ? "" : uid2);
      if (!k3) return;
      const m = String(msg2 || "");
      if (m.indexOf("mute-audio") >= 0 && m.indexOf("unmute-audio") < 0) { S._muteMap.set(k3, true); drawUsers(); }
      else if (m.indexOf("unmute-audio") >= 0) { S._muteMap.set(k3, false); drawUsers(); }
    });
    S.agora.on("user-left", async (user) => { var k2 = String(user && user.uid); if (jrDetachRemote(k2)) diagDraw("BGAUDIO(WebAudio): ترک uid=…" + k2.slice(-4) + " قطع شد (left)"); });
    const safeJoin = async (cli, appid, ch, tok, uidNum) => {
      try { await cli.leave(); } catch (e) {}
      await new Promise(r => setTimeout(r, 200));
      try {
        return await cli.join(appid, ch, tok, uidNum);
      } catch (je) {
        if (/already in (connecting|connected)/i.test(je.message || "")) {
          try { await cli.leave(); } catch (e) {}
          await new Promise(r => setTimeout(r, 300));
          return await cli.join(appid, ch, tok, uidNum);
        }
        throw je;
      }
    };
    try {
      const _appid = pcAgoraAppId(S._lastJoinResp);
      if (!_appid) { diagDraw("AGORA: AppID در دسترس نیست — فالبک خاموش است"); return; }
      await safeJoin(S.agora, _appid, code, token, Number(S.uid) || 0);
    } catch (te) {
      diagDraw("AGORA: join با توکن شکست (" + te.message + ") — تلاش بدون توکن");
      try { await S.agora.leave(); } catch (e) {}
      await new Promise(r => setTimeout(r, 150));
      await safeJoin(S.agora, _appid, code, null, Number(S.uid) || 0);
    }
    /* پسزمینه: AudioContext واقعی + حلقهٔ سکوت + نشست رسانهای — همان AudioContext منبع
       ترکهای آگورا هم هست؛ در بازگشت از پسزمینه اول همین resume میشود */
    if (!S._actx) {
      try { S._actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { diagDraw("BG: AudioContext ساخته نشد — " + e.message); }
    }
    try { if (S._actx && S._actx.state === "suspended") S._actx.resume(); } catch (e) {}
    try { audioKeepAliveLoop(S._actx); } catch (e) {}
    try { mediaSessionArm(); } catch (e) {}
    /* فیکس پسزمینهٔ اتاق لایو: نگهدارندهٔ صوتی + نشست رسانهای اتاق + Wake Lock برای گوینده */
    try { roomKeeperArm(S.roomTopic, S.roomHouse || ""); } catch (e) {}
    try { roomWakeLockRequest(); } catch (e) {}
    /* میکروفون واقعی گوینده (R5/A1): بعد از join موفق — درخواست مجوز مرورگر + createMicrophoneAudioTrack + publish؛
       شکست (رد مجوز/نبود میک) صادقانه گزارش میشود نه بیصدا رد */
    if (S._isSpeaker && !S._micPublished) {
      diagDraw("AGORA: ورود گوینده — join " + (token ? "با توکن (از join_channel)" : "بدون توکن"));
      try {
        if (!S._micTrack) S._micTrack = await AgoraRTC.createMicrophoneAudioTrack();
        await S.agora.publish([S._micTrack]);
        S._micPublished = true;
        S._micMuted = false;
        capSelfCheck(); /* اگر زیرنویس صدای من روشن است، با میک واقعی شروع کن */
        updateMicStatusAll(); /* پیل هدر + دکمهٔ دوحالتهٔ میک + نشانگر کارت خودم */
        diagDraw("AGORA: میکروفون منتشر شد");
      } catch (me) {
        diagDraw("AGORA: publish میک شکست — " + me.message);
        const ok2 = await rejoinTokenlessAndPublish(); /* توکن شاید فقط برای نقش شنونده صادر شده — نجات بدون توکن */
        if (ok2) updateMicStatusAll(); else toast("میک منتشر نشد — از تنظیمات مرورگر اجازهٔ میک بده و دکمهٔ میک را دوباره بزن");
      }
    }
    toast("صدای اتاق وصل شد");
    reattachExistingRemoteAudio("");
    setTimeout(() => { if (S.roomCode === code) reattachExistingRemoteAudio(""); }, 1500);
    // اگر بعد از ۴ ثانیه هیچ کاربری نیامد، با اپآیدی دسکتاپ دوباره تلاش کن
    setTimeout(async () => {
      try {
        const n = (S.agora && S.agora.remoteUsers || []).length;
        diagDraw("AGORA: کاربران ریموت بعد از 4s = " + n);
        if (n === 0 && S.roomCode === code) {
          diagDraw("AGORA: کانال با اپآیدی وب خالی بود — تلاش با اپآیدی دسکتاپ");
          try { await S.agora.leave(); } catch (e) {}
          await new Promise(r => setTimeout(r, 200));
          await S.agora.setClientRole("audience");
          S._audioAttached = new Set();
          S.agora.on("user-published", async (user, media) => {
            try { await S.agora.subscribe(user, media); } catch (se) { diagDraw("AGORA(دسکتاپ): subscribe شکست — " + ((se && se.message) || se)); return; }
            applyTrackMute(user, media);
            if (media === "audio") hookRemoteAudio(user, "AGORA(دسکتاپ): ");
            else diagDraw("AGORA(دسکتاپ): صدای کاربر " + user.uid + " وصل شد");
          });
          await safeJoin(S.agora, "37b8f15903f99f12e6167793e51386c7", code, null, Number(S.uid) || 0);
          toast("با اپآیدی دسکتاپ وصل شد — صدای اتاق را چک کن");
        }
      } catch (e) { diagDraw("AGORA: فالبک دسکتاپ شکست — " + e.message); }
    }, 4000);
    // نشانگر درحالصحبت (هالهٔ سبز) از سمت آگورا
    try {
      S.agora.enableAudioVolumeIndicator();
      S.speaking = S.speaking || new Set();
      const onVol = (vols) => roomOnVolume(vols);
      S.agora.on("volume-indicator", onVol);
      S.agora.on("audio-volume", onVol);
    } catch (e) { diagDraw("AGORA: volume indicator نبود — " + e.message); }
    /* بازیابی خودکار اتصال: وسط اتاق اگر آگورا قطع شد، با backoff 2/5/10 ثانیه از safeRejoin دوباره وصل شو */
    S.agora.on("connection-state-change", (cur, old) => {
      diagDraw("AGORA: state " + old + " → " + cur);
      if (cur === "DISCONNECTED" && S.roomCode === code) safeRejoin(code);
      /* بازیابی صدا پس از RECONNECTING: کاربران ریموتی که حین قطعی unsubscribed شدند
         دوباره subscribe و attach میشوند — صدا دیگر بعد از برگشت اتصال نمیمیرد */
      if (cur === "CONNECTED" && (old === "RECONNECTING" || old === "CONNECTING")) {
        setTimeout(async () => {
          try {
            const us = (S.agora && S.agora.remoteUsers) || [];
            let n = 0;
            for (const u of us) {
              if (!u.audioTrack) { try { await S.agora.subscribe(u, "audio"); } catch (e) { continue; } }
              applyTrackMute(u, "audio");
              if (hookRemoteAudio(u, "AGORA(احیا): ")) n++;
            }
            if (n) diagDraw("AGORA: " + n + " ترک صدا پس از احیای اتصال دوباره وصل شد");
          } catch (e) { diagDraw("AGORA: احیای ترکها شکست — " + e.message); }
        }, 800);
      }
      updateMiniPlayer();
      updateRoomStat(); /* پیل وضعیت بلافاصله با رویداد آگورا تازه شود، نه با تیک ۵ ثانیهای */
    });
  } catch (e) { toast("صدا وصل نشد: " + e.message); diagDraw("AGORA: شکست — " + e.message); if (S.roomCode === code) safeRejoin(code); }
}
/* rejoin واحد برای همهٔ مسیرها: قطع وسط اتاق و ورود دوم هر دو از اینجا میگذرند —
   توکن RTC قبل از هر rejoin از join_channel تازه گرفته میشود (توکن ممکن است expire کرده باشد) */
async function safeRejoin(code) {
  if (!code || S.roomCode !== code || S._rejoining) return;
  S._rejoining = true;
  try {
    const waits = [2000, 5000, 10000];
    for (let i = 0; i < waits.length; i++) {
      await new Promise(r => setTimeout(r, waits[i]));
      if (S.roomCode !== code) return;
      const st = S.agora ? S.agora.connectionState : "";
      if (st === "CONNECTED" || st === "CONNECTING") { S._audioDead = false; updateMiniPlayer(); return; }
      diagDraw("AGORA: rejoin تلاش " + (i + 1) + " — توکن تازه");
      const j = await api("join_channel", { channel: code }).catch(e => netFail(e, true));
      S._lastJoinResp = j; /* برای فالبک AppID آگورا */
      const tok = j.token || "";
      /* گرانت PAM پس از هر join تازه هم بهروز شود — توکن PubNub ممکن است بازچرخش شده باشد */
      try { if (window.Realtime && j && j.pubnub_token) Realtime.setAuth(j.pubnub_token); } catch (e) {}
      S._autoAudioCode = ""; S._audioAttached = new Set();
      await joinAudio(code, tok, false);
      const st2 = S.agora ? S.agora.connectionState : "";
      if (st2 === "CONNECTED") {
        S._audioDead = false;
        toast("اتصال صدا برقراری مجدد شد");
        updateMiniPlayer();
        return;
      }
    }
    /* هر سه تلاش شکست: قرص صوتی قرمز + دکمهٔ اتصال دوباره */
    S._audioDead = true;
    updateMiniPlayer();
    toast("اتصال صدا وصل نشد — از قرص صدا «اتصال دوباره» را بزن");
  } finally { S._rejoining = false; }
}

async function audioDiag(code, rtcToken) {
  const L = [];
  const push = (k, v, ok) => L.push({ k, v, ok });
  const sheetBg = document.createElement("div"); sheetBg.className = "sheet-bg";
  const sheet = document.createElement("div"); sheet.className = "sheet audio-diag";
  sheet.innerHTML = `<div class="sheet-grip"></div><div class="t">تشخیص صدا — گامبهگام</div><div id="ad-list"></div>
    <div style="display:flex;gap:8px;margin-top:10px">
      <button class="btn" id="ad-run">اجرای کامل</button>
      <button class="btn gray" id="ad-close">بستن</button>
    </div>`;
  document.body.appendChild(sheetBg); document.body.appendChild(sheet);
  requestAnimationFrame(() => { sheetBg.classList.add("on"); sheet.classList.add("on"); });
  const close = () => { sheetBg.classList.remove("on"); sheet.classList.remove("on"); setTimeout(() => { sheetBg.remove(); sheet.remove(); }, 250); };
  sheetBg.onclick = close; document.getElementById("ad-close").onclick = close;
  const draw = () => {
    document.getElementById("ad-list").innerHTML = L.map(x =>
      `<div class="ad-row ${x.ok === true ? "ok" : x.ok === false ? "bad" : "mid"}"><b>${esc(x.k)}</b><span>${esc(String(x.v))}</span></div>`).join("")
      + `<div class="ad-hint">هر ردیف سبز یعنی سالم، قرمز یعنی مشکل همینجاست</div>`
      + (diagBuf.length ? `<details class="ad-log"><summary>گزارش فنی صدا (میک) — ${Math.min(diagBuf.length, 40)} خط</summary>` + diagBuf.slice(-40).reverse().map(esc).join("<br>") + `</details>` : "");
  };
  draw();
  document.getElementById("ad-run").onclick = async () => {
    L.length = 0; draw();
    // 1) SDK
    push("۱. کتابخانهٔ آگورا", window.AgoraRTC ? ("بار است — نسخه " + (AgoraRTC.VERSION || "?")) : "تنبل — با ورود به اتاق لود میشود", true); draw();
    // 2) گوشی/مرورگر
    push("۲. مرورگر", (navigator.userAgent.match(/(Chrome|Firefox|Safari|SamsungBrowser|WebView)/) || ["?"])[0] + (navigator.userAgent.includes("wv") || navigator.userAgent.includes("WebView") ? " (داخل اپ — بد است!)" : " (مستقل — خوب)"), !navigator.userAgent.includes("wv") && !navigator.userAgent.includes("WebView")); draw();
    // 3) ورود
    push("۳. ورود به اتاق (سرور)", S.roomCode === code ? "داخل اتاقی" : "بیرون اتاق", S.roomCode === code); draw();
    // 4) uid
    push("۴. شناسهٔ کاربر (uid)", S.uid || "خالی!", !!S.uid); draw();
    // 5) توکن rtc
    push("۵. توکن صوتی سرور", rtcToken ? ("هست (" + String(rtcToken).length + " حرف)") : "خالی — با null تلاش میشود", true); draw();
    // 6) اتصال اگورا
    let st = "قطع";
    try { if (S.agora) st = S.agora.connectionState || "?" ; } catch (e) {}
    push("۶. وضعیت اتصال آگورا", st, st === "CONNECTED"); draw();
    if (st !== "CONNECTED") {
      push("وصل شدن آگورا", "در حال join…", null); draw();
      await joinAudio(code, rtcToken, true);
      await new Promise(r => setTimeout(r, 3000));
      try { st = S.agora.connectionState; } catch (e) {}
      L.pop(); push("۶. وضعیت اتصال آگورا", st, st === "CONNECTED"); draw();
    }
    // 7) کاربران ریموت
    const ru = (S.agora && S.agora.remoteUsers) || [];
    const au = ru.filter(u => u.audioTrack);
    push("۷. کاربران ریموت در کانال", ru.length + " نفر / " + au.length + " نفر با صدا", au.length > 0); draw();
    // ۷ب) وضعیت دقیق subscribe هر کاربر (فیکس شنوندهٔ بیصدا)
    (S._subState && Object.keys(S._subState).length ? Object.keys(S._subState) : []).forEach(sk => {
      const s2 = S._subState[sk];
      push("۷ب. subscribe کاربر …" + String(sk).slice(-4), (s2.state === "subscribed" ? "subscribed" + (s2.retry ? " (با تلاش دوباره)" : "") : "failed — " + (s2.reason || "?")).slice(0, 90), s2.state === "subscribed"); draw();
    });
    if (!au.length) {
      push("۸. نتیجه", "هیچ صدایی در کانال جاری نیست — یا کانال اشتباه است یا کسی صحبت نمیکند؛ با اپ رسمی داخل همان اتاق چک کن", false); draw();
      return;
    }
    // 8) play
    /* فیکس پسزمینهٔ کروم: پخش از المان واحد میرود — اینجا هرگز audioTrack.play() صدا زده
       نمیشود (مسیر دوم = اکو). معیار پخش: paused بودن المان _bgAudio */
    let anyPlay = false; try { anyPlay = !!(S._bgAudio && !S._bgAudio.paused && S._bgStream && S._bgStream.getAudioTracks().length > 1); } catch (e) {}
    push("۸. پخش ", anyPlay ? "روشن است (المان صوتی)" : "بلوک است — دکمهٔ رفع پایین را لمس کن", anyPlay); draw();
    if (!anyPlay) { S._blockedAudio = au.map(u => u.audioTrack); showAudioUnlockBtn(); }
    /* دکمهٔ «پخش صدا» فقط وقتی autoplay بلاک است (فیکس شنوندهٔ بیصدا) */
    const bar8 = document.getElementById("ad-run").parentElement;
    const oldBtn = [...bar8.children].find(b => b.id === "ad-play");
    if (oldBtn) oldBtn.remove();
    if (!anyPlay) {
      const bp = document.createElement("button");
      bp.className = "btn"; bp.id = "ad-play"; bp.textContent = "پخش صدا";
      bp.onclick = async () => { const f = await autoResumeAudio("شیت تشخیص"); toast(f ? "پخش صدا رفع شد" : "پخش هنوز بلاک است — یکبار دیگر لمس کن"); };
      bar8.insertBefore(bp, document.getElementById("ad-run"));
    }
    // 9) سطح صدا ۵ ثانیه — تحلیل مستقیم استریم خروجی (بدون play آگورا که مسیر دوم میسازد)
    let maxv = 0;
    let an = null, buf = null;
    try {
      if (S._actx) {
        if (!S._bgAnalyser) { S._bgAnalyser = S._actx.createAnalyser(); S._bgAnalyser.fftSize = 512; try { S._actx.createMediaStreamSource(S._bgStream).connect(S._bgAnalyser); } catch (e) { S._bgAnalyser = null; } }
        an = S._bgAnalyser; if (an) buf = new Float32Array(an.fftSize);
      }
    } catch (e) {}
    for (let i = 0; i < 10; i++) {
      if (an && buf) {
        try { an.getFloatTimeDomainData(buf); let s = 0; for (let j = 0; j < buf.length; j++) s += buf[j] * buf[j]; const rms = Math.sqrt(s / buf.length); if (rms > maxv) maxv = rms; } catch (e) {}
      } else {
        au.forEach(u => { const l = u.audioTrack.getVolumeLevel ? u.audioTrack.getVolumeLevel() : 0; if (l > maxv) maxv = l; });
      }
      document.getElementById("ad-run").textContent = "اندازهگیری " + (9 - i) + "…";
      await new Promise(r => setTimeout(r, 500));
    }
    document.getElementById("ad-run").textContent = "اجرای کامل";
    // 9ب) آمار ورودی RTC هر ترک — تفکیک قطعی: شبکه/گوینده vs خط لولهٔ پخش
    let rxPackets = 0, rxBitrate = 0, rxLost = 0;
    au.forEach(u => {
      try {
        const st = u.audioTrack.getStats ? u.audioTrack.getStats() : null;
        if (st) {
          rxPackets += st.receivePackets || st.packetsReceived || 0;
          rxBitrate = Math.max(rxBitrate, Math.round((st.receiveBitrate || st.bitrate || 0)));
          rxLost += st.receivePacketsLost || st.packetsLost || 0;
          const pk = st.receivePackets || st.packetsReceived || 0;
          push("۹ب. آمار ورودی …" + String(u.uid).slice(-4), pk + " پکت / " + Math.round(st.receiveBitrate || 0) + " kbps / گم‌شده " + (st.receivePacketsLost || 0) + " / مدت " + Math.round(st.totalDurationSeconds || 0) + "s", pk > 0); draw();
        }
      } catch (e) {}
    });
    try { push("۸ب. ترکهای داخل خط لولهٔ پخش", (S._bgStream ? S._bgStream.getAudioTracks().length : 0) + " ترک در استریم / المان " + (S._bgAudio ? (S._bgAudio.paused ? "متوقف" : "در حال پخش") : "نبود"), S._bgStream && S._bgStream.getAudioTracks().length > 0); draw(); } catch (e) {}
    push("۹. سطح صدای دریافتی (۵ ثانیه)", Math.round(maxv * 100) + " درصد" + (maxv > 0.01 ? " — صدا از سرور میرسد!" : " — سکوت از کانال"), maxv > 0.01); draw();
    if (rxPackets === 0) push("۱۰. نتیجهٔ نهایی", "هیچ پکتی از آگورا نرسیده — یا گوینده واقعاً ساکت است یا شبکهٔ ایران UDP دریافت را بسته؛ با اپ رسمی همان لحظه چک کن. اگر اپ رسمی صدا دارد ولی اینجا پکت صفر است: شبکهٔ ماست → TURN/TCP لازم", false);
    else if (maxv <= 0.01) push("۱۰. نتیجهٔ نهایی", "پکت میرسد ولی صدای خروجی صفر است — مشکل در خط لولهٔ پخش خود ماست (فیکس بعدی همین است)", false);
    else if (anyPlay) push("۱۰. نتیجهٔ نهایی", "همهچیز سالم است — ولوم مدیا گوشی یا هدست را چک کن", true);
    else push("۱۰. نتیجهٔ نهایی", "صدا میرسد ولی پخش بلوک است — پیل آبی را لمس کن", false);
    draw();
  };
}


/* ── زمانسنج سخنرانان (مناظره فاز ۱) — تایمر تجمعی از رویدادهای volume-indicator + شمارش معکوس نوبت + لاگ ── */
function roomOnVolume(vols) {
  const list = (Array.isArray(vols) ? vols : (vols && vols.list) || []);
  const now = new Set(); const levels = {};
  list.forEach(v => {
    const vol = v.volume ?? (v.level ?? 0) * 100;
    if (vol >= 5) { const k = String(v.uid); now.add(k); levels[k] = Math.min(1, Math.max(.1, vol / 100)); }
  });
  /* زمانسنج مناظره: شروع/پایان هر نوبت صحبت از همین رویداد */
  dbtOnVolume(now);
  /* پالس حجمی: مقدار --vol مستقیم روی آواتارها — بدون رندر مجدد در هر تیک */
  document.querySelectorAll("#speakers .user, #listeners .user").forEach(el => {
    const a = el.querySelector(".avatar"); if (!a) return;
    const lv = levels[el.dataset.uid != null ? String(el.dataset.uid) : ""];
    if (lv != null) { a.classList.add("speaking"); a.style.setProperty("--vol", lv.toFixed(2)); }
    else { a.classList.remove("speaking"); a.style.removeProperty("--vol"); }
  });
  if ([...now].join() !== [...S.speaking].join()) { S.speaking = now; drawUsers(); }
  /* زیرنویس زنده: هایلایت خط گویندهٔ درحالصحبت */
  document.querySelectorAll("#cap-lines .cap-line").forEach(el => {
    el.classList.toggle("cap-speaking", now.has(String(el.dataset.uid || "")));
  });
}
function dbtNameOf(uid) {
  const u = (S.users || []).find(x => String(x.user_id) === String(uid));
  return (u && (u.name || u.username)) || "گویندهٔ " + toFaDigits(String(uid).slice(-2));
}
function dbtPanelHtml() {
  return `<div class="sec-h cap-h"><button class="li-toggle" id="dbt-tgl" aria-label="بازکردن/بستن زمانسنج سخنرانان"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><span>زمانسنج سخنرانان</span><span class="lc-count" id="dbt-state"></span></div>
  <div class="dbt-body" id="dbt-body" style="display:none">
    <div class="dbt-limit">سقف نوبت:
      <select id="dbt-limit" aria-label="سقف زمان هر نوبت">
        <option value="30">۳۰ ثانیه</option>
        <option value="60" selected>۱ دقیقه</option>
        <option value="120">۲ دقیقه</option>
        <option value="180">۳ دقیقه</option>
      </select>
    </div>
    <div class="dbt-rows" id="dbt-rows"><div class="note">هنوز کسی صحبت نکرده — با شروع صدای هر گوینده، تایمرش همینجا میآید.</div></div>
    <div class="dbt-acts">
      <button class="btn sm" id="dbt-end">پایان نوبت</button>
      <button class="btn sm" id="dbt-next">نوبت بعدی</button>
      <button class="btn sm gray" id="dbt-dl">دانلود گزارش</button>
    </div>
    <div class="dbt-log" id="dbt-log"></div>
    <div class="dbt-note">وقت گوینده در ۱۰ ثانیهٔ آخر قرمز میشود. «پایان نوبت» میک همان گوینده را قطع میکند (یک درخواست، بدون حلقه). «نوبت بعدی» گویندهٔ بعدی را از صف دستهای بالا اعلام میکند.</div>
  </div>`;
}
function dbtInit(isRoomMod, isSpeaker) {
  S.dbt = { cum: {}, active: {}, limit: 60, turn: null, log: [], timer: null, autoFired: false, panel: !!(isRoomMod || isSpeaker) };
  if (!S.dbt.panel) return;
  const tgl = document.getElementById("dbt-tgl");
  const body = document.getElementById("dbt-body");
  if (tgl && body) tgl.onclick = () => {
    const open = body.style.display === "none";
    body.style.display = open ? "block" : "none";
    tgl.classList.toggle("open", open);
    if (open) dbtRender();
  };
  const sel = document.getElementById("dbt-limit");
  if (sel) sel.onchange = () => { S.dbt.limit = Number(sel.value) || 60; if (S.dbt.turn) S.dbt.turn.remain = Math.min(S.dbt.turn.remain, S.dbt.limit); dbtRender(); };
  const be = document.getElementById("dbt-end");
  if (be) be.onclick = () => dbtEndTurn(false);
  const bn = document.getElementById("dbt-next");
  if (bn) bn.onclick = () => dbtNextTurn();
  const bd = document.getElementById("dbt-dl");
  if (bd) bd.onclick = () => dbtDownload();
  S.dbt.timer = setInterval(dbtTick, 1000);
  dbtRender();
}
function dbtOnVolume(nowActive) {
  const d = S.dbt; if (!d || !d.panel) return;
  /* شروع صحبت: نوبت جاری اگر نوبتی باز نیست، روی اولین گویندهٔ جدید باز میشود */
  nowActive.forEach(uid => {
    if (!d.active[uid] && !S.dbt.turn) {
      d.turn = { uid, name: dbtNameOf(uid), remain: d.limit, over: false };
      d.autoFired = false;
    }
    d.active[uid] = true;
  });
  Object.keys(d.active).forEach(uid => { if (!nowActive.has(uid)) d.active[uid] = false; });
}
function dbtTick() {
  const d = S.dbt; if (!d || !d.panel || S.roomCode == null) return;
  /* تجمع زمان صحبت هر گوینده، تیک ۱ ثانیهای فقط برای فعالها */
  let changed = false;
  Object.keys(d.active).forEach(uid => {
    if (d.active[uid]) { d.cum[uid] = (d.cum[uid] || 0) + 1; changed = true; }
  });
  if (d.turn && d.active[d.turn.uid] && !d.turn.over) {
    d.turn.remain = Math.max(0, d.turn.remain - 1);
    if (d.turn.remain <= 10) changed = true;
    if (d.turn.remain === 0 && !d.autoFired) {
      d.autoFired = true;
      d.turn.over = true;
      toast("سقف نوبت «" + d.turn.name + "» تمام شد — میک قطع میشود");
      dbtEndTurn(true);
    }
  }
  if (changed || d.turn) dbtRender();
}
function dbtFaDur(s) {
  s = Math.max(0, Math.round(s));
  const m = Math.floor(s / 60), ss = s % 60;
  return toFaDigits(m + ":" + (ss < 10 ? "0" + ss : ss));
}
function dbtRender() {
  const d = S.dbt; if (!d || !d.panel) return;
  const rows = document.getElementById("dbt-rows");
  if (rows) {
    const uids = Object.keys(d.cum).filter(uid => d.cum[uid] > 0 || (d.turn && d.turn.uid === uid));
    rows.innerHTML = uids.length ? uids.map(uid => {
      const isCur = d.turn && d.turn.uid === uid;
      const remain = isCur ? dbtFaDur(d.turn.remain) : null;
      const warn = isCur && d.turn.remain <= 10 && d.turn.remain > 0;
      const over = isCur && d.turn.remain === 0;
      return `<div class="dbt-row${isCur ? " cur" : ""}${warn ? " warn" : ""}${over ? " over" : ""}">
        <span class="dbt-n">${esc(dbtNameOf(uid))}${isCur ? ' <span class="dbt-badge">نوبت جاری</span>' : ""}</span>
        <span class="dbt-t">جمع: <b>${dbtFaDur(d.cum[uid] || 0)}</b>${isCur ? ` · باقیمانده: <b>${remain}</b>` : ""}</span>
      </div>`;
    }).join("") : `<div class="note">هنوز کسی صحبت نکرده — با شروع صدای هر گوینده، تایمرش همینجا میآید.</div>`;
  }
  const st = document.getElementById("dbt-state");
  if (st) st.textContent = d.turn ? ("نوبت: " + d.turn.name) : "بیصدا";
}
function dbtLogAdd(uid, name, durS, by) {
  const d = S.dbt; if (!d) return;
  const item = { uid: String(uid), name, durS: Math.round(durS), by, t: Date.now() };
  d.log.push(item);
  const lg = document.getElementById("dbt-log");
  if (lg) lg.insertAdjacentHTML("afterbegin",
    `<div class="dbt-li">سخنران ${esc(name)} — ${dbtFaDur(durS)}${by === "auto" ? " (سقف)" : ""}</div>`);
  /* persist سمت سرور: endpoint سبک فقط-افزودنی (debate.jsonl کنار live.jsonl) */
  fetch("/debate/log", { method: "POST", headers: { "Content-Type": "application/json", "X-CH-Token": S.token || "", "X-CH-UID": S.uid || "<0>" },
    body: JSON.stringify({ channel: S.roomCode, uid: item.uid, name: item.name, dur_s: item.durS, by: item.by, kind: "turn" }) }).catch(e => { console && console.debug && console.debug("debate persist failed", e); });
}
function dbtEndTurn(auto) {
  const d = S.dbt;
  if (!d || !d.panel) return;
  if (!d.turn || !d.turn.uid) { if (!auto) toast("نوبت بازی وجود ندارد — اول «نوبت بعدی» را بزن"); return; }
  const t = d.turn;
  dbtLogAdd(t.uid, t.name, d.cum[t.uid] || 0, auto ? "auto" : "mod");
  d.turn = null; d.autoFired = false;
  dbtRender();
  if (!S.isRoomMod) { toast("نوبت «" + t.name + "» بسته شد — قطع میک فقط از سمت مدیر ممکن است"); return; }
  if (d._muting) return; /* هیچ حلقه یا درخواست دوم در پرواز نیست */
  d._muting = true;
  api("mute_speaker", { channel: S.roomCode, user_id: Number(t.uid) }).then(r => {
    d._muting = false;
    const em = (r && r.error_message) || "";
    if (r && r.success === false) {
      if (/429|high usage|rate/i.test(em)) toast("قطع صدا موقتاً سرد شده — سرور برای این قابلیت سقف usage گذاشته (429). چند دقیقه بعد یکبار امتحان کن.");
      else toast("میک قطع نشد — " + (faSrvErr(em) || em || "خطای ناشناختهٔ سرور"));
    } else toast("نوبت «" + t.name + "» بسته شد و میکش قطع شد");
  }).catch(e => { d._muting = false; toast("قطع میک ارسال نشد — " + (netFail(e, true) || "خطای شبکه")); });
}
function dbtNextTurn() {
  const d = S.dbt; if (!d || !d.panel) return;
  api("get_handraise_queue?channel=" + encodeURIComponent(S.roomCode), null).catch(() => null).then(q => {
    const hs = (q && q.success !== false) ? (q.handraises || q.handraise_queue || q.queue || []) : [];
    let next = null;
    for (const h of hs) {
      const uid = String((h.user_profile || {}).user_id || h.user_id || "");
      if (uid && (!d.turn || uid !== d.turn.uid) && ((S.users || []).some(u => String(u.user_id) === uid))) { next = { uid, name: dbtNameOf(uid) }; break; }
    }
    if (!next) { /* ترتیب دلخواه مدیر: گویندهٔ بعدی روی صحنه پس از گویندهٔ فعلی */
      const sp = (S.users || []).filter(u => u.is_speaker || u.is_moderator || u.is_mod).map(u => String(u.user_id));
      const i = d.turn ? sp.indexOf(String(d.turn.uid)) : -1;
      const cand = sp[(i + 1) % Math.max(1, sp.length)];
      if (cand && (!d.turn || cand !== String(d.turn.uid))) next = { uid: cand, name: dbtNameOf(cand) };
    }
    if (!next) { toast("گویندهٔ دیگری برای نوبت بعدی نیست"); return; }
    if (d.turn) dbtLogAdd(d.turn.uid, d.turn.name, d.cum[d.turn.uid] || 0, "next");
    d.turn = { uid: next.uid, name: next.name, remain: d.limit, over: false };
    d.autoFired = false;
    toast("نوبت بعدی: «" + next.name + "»");
    dbtRender();
  });
}
function dbtDownload() {
  const d = S.dbt; if (!d || !d.panel) return;
  const txt = "گزارش نوبتهای اتاق " + (S.roomTopic || S.roomCode) + "\n" +
    d.log.map(l => "سخنران " + l.name + " — " + dbtFaDur(l.durS) + (l.by === "auto" ? " (سقف)" : "")).join("\n") +
    `\n\nجمع زمان هر گوینده:\n` + Object.keys(d.cum).map(uid => dbtNameOf(uid) + ": " + dbtFaDur(d.cum[uid])).join("\n");
  try {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([txt], { type: "text/plain;charset=utf-8" }));
    a.download = "debate-" + S.roomCode + ".txt";
    document.body.appendChild(a); a.click(); a.remove();
    window.__dbtLastDownload = txt; /* برای تست headless محتوا در دسترس است */
    toast("گزارش دانلود شد");
  } catch (e) { toast("دانلود در این مرورگر ممکن نشد"); }
}
function dbtStopAll() {
  const d = S.dbt; if (!d) return;
  if (d.timer) { clearInterval(d.timer); d.timer = null; }
  d.turn = null; d.active = {}; d._muting = false;
}

/* ── رأیگیری A/B مناظره + لاگ نوبتها — endpoint سبک خودمان، برای همهٔ حاضران اتاق ── */
function dbtVoteHeaders() {
  return { "Content-Type": "application/json", "X-CH-Token": S.token || "", "X-CH-UID": S.uid || "<0>" };
}
function dbtVoteRender(r) {
  const fill = document.getElementById("dv-fill"), leg = document.getElementById("dv-leg"), cnt = document.getElementById("dv-count");
  if (!fill || !leg) return;
  const pa = (r && typeof r.pa === "number") ? r.pa : 0;
  const tot = (r && r.total) || 0;
  fill.style.width = (r && r.total ? pa : 50) + "%";
  leg.innerHTML = `<span>گزینهٔ A — ${toFaDigits(pa)}٪ (${toFaDigits((r && r.a) || 0)} رأی)</span><span>گزینهٔ B — ${toFaDigits(100 - pa)}٪ (${toFaDigits((r && r.b) || 0)} رأی)</span>`;
  if (cnt) cnt.textContent = tot ? toFaDigits(tot) + " رأی" : "";
  const mine = (r && r.mine) || "";
  ["a", "b"].forEach(sd => {
    const b = document.getElementById("dv-" + sd);
    if (b) b.classList.toggle("on", mine === sd);
  });
  const acts = document.getElementById("dv-acts"), note = document.getElementById("dv-note");
  const isListener = !S.isRoomMod && !((S.users || []).find(u => String(u.user_id) === String(S.uid) && (u.is_speaker || u.is_mod)));
  if (acts) {
    acts.style.display = isListener ? "flex" : "none";
    ["a", "b"].forEach(sd => { const b = document.getElementById("dv-" + sd); if (b) b.onclick = () => dbtVoteCast(sd); });
  }
  if (note) note.textContent = tot
    ? (isListener ? (mine ? "رأی تو ثبت شد — با لمس دکمهٔ دیگر میتوانی رأی را عوض کنی." : "رأی خودت را ثبت کن — درصد همان لحظه بهروز میشود.")
      : "شمارش زندهٔ رأی شنوندگان — رأی دادن فقط از شنوندهها پذیرفته میشود.")
    : (isListener ? "هنوز رأیی ثبت نشده — اولین رأی را تو بده." : "هنوز رأیی ثبت نشده — درصد وقتی شنوندهها رأی بدهند اینجا میآید.");
}
function dbtVoteRefresh() {
  if (!S.roomCode) return;
  fetch("/debate/vote?channel=" + encodeURIComponent(S.roomCode), { headers: dbtVoteHeaders() })
    .then(r => r.json()).then(r => { if (r && r.success !== false) dbtVoteRender(r); else { const n = document.getElementById("dv-note"); if (n) n.textContent = "شمارش رأی از سرور نیامد — چند لحظه بعد دوباره." } })
    .catch(() => { const n = document.getElementById("dv-note"); if (n) n.textContent = "شمارش رأی از سرور نیامد — چند لحظه بعد دوباره."; });
}
function dbtVoteCast(side) {
  if (!S.roomCode) return;
  fetch("/debate/vote", { method: "POST", headers: dbtVoteHeaders(), body: JSON.stringify({ channel: S.roomCode, side }) })
    .then(r => r.json()).then(r => {
      if (r && r.success) { dbtVoteRender(r); toast(side === "a" ? "رأی تو به گزینهٔ A ثبت شد" : "رأی تو به گزینهٔ B ثبت شد"); }
      else toast((r && r.error_message) || "ثبت رأی ناموفق بود — دوباره تلاش کن");
    })
    .catch(() => toast("ثبت رأی ارسال نشد — خطای شبکه"));
}
function dbtVoteInit() { return; } /* رأیگیری مناظره حذف شد — فرمان کارفرما 2026-12-19 (endpoint سرور دستنخورده) */
function dbtVoteStopAll() { if (S._voteTimer) { clearInterval(S._voteTimer); S._voteTimer = null; } }
function dbtLogLoad() { return; } /* بخش حذف شد — فرمان کارفرما */
function dbtLogInit() { return; } /* بخش «لاگ نوبتهای مناظره» حذف شد — فرمان کارفرما 2026-12-19 */

/* ── فاز ۲: زیرنویس زندهٔ اتاق — هر گوینده چانک جدا → تفکیک ذاتی بدون diarization ──
   گاردها: صف کلاینت با retry (قطع شبکه حین ارسال)، پیشفرض خاموش، تخلیهٔ کامل در خروج. */
function capSpeakers() {
  const out = [];
  (S.users || []).forEach(u => {
    if (u.is_speaker || u.is_moderator || u.is_mod) {
      if (String(u.user_id) === String(S.uid)) return; /* خودم جدا اضافه میشود */
      out.push({ uid: String(u.user_id), name: u.name || "", photo: u.photo || u.photo_url || "", self: false });
    }
  });
  if (S._isSpeaker) out.push({ uid: String(S.uid), name: (S.me && S.me.name) || "من", photo: (S.me && S.me.photo_url) || "", self: true });
  return out;
}
function capStateTxt() {
  const c = S._cap || {};
  const on = Object.keys(c.on || {}).filter(k => c.on[k]).length;
  const errs = c.errN ? " · خطا: " + toFaDigits(c.errN) : "";
  if (!on) return errs ? "خاموش" + errs : "خاموش";
  if ((c.pending || 0) > 0) return "در صف: " + toFaDigits(c.pending) + errs;
  if (c.err) return "خطای شبکه" + errs;
  return "روشن" + errs;
}
function capRenderUsers() {
  const box = document.getElementById("cap-users"); if (!box) return;
  const sp = capSpeakers();
  box.innerHTML = sp.length ? sp.map(p => {
    const on = !!(S._cap.on[p.uid]);
    const av = p.photo ? `<img loading="lazy" class="cap-u-av" src="${escImg(p.photo)}" alt="" onerror="imgFail(this)">` : `<span class="cap-u-av cap-u-ph">${esc((p.name || "?").slice(0, 1))}</span>`;
    return `<button class="cap-u${on ? " on" : ""}" data-uid="${esc(p.uid)}" data-name="${esc(p.name)}" data-photo="${esc(p.photo)}" aria-pressed="${on}">${av}<span class="cap-u-n">${esc(p.name || "گوینده")}</span><span class="cap-u-sw"></span></button>`;
  }) : `<div class="note">فعلاً گویندهای روی صحنه نیست.</div>`;
  box.querySelectorAll(".cap-u").forEach(b => { b.onclick = () => capToggleUser(b.dataset.uid, b.dataset.name, b.dataset.photo, b); });
  capPaintState();
}
function capPaintState() {
  const st = document.getElementById("cap-state"); if (st) st.textContent = capStateTxt();
  document.querySelectorAll("#cap-users .cap-u").forEach(b => {
    const on = !!(S._cap.on[b.dataset.uid]);
    b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
  });
}
/* ضداسپم توست زیرنویس: هر نوع خطا حداکثر یکبار در نشست اتاق توست میشود؛ تکرار فقط
   در شمارندهٔ کوچک وضعیت پنل ثبت میشود (S._cap.errN) — اسپم توست وسط صفحه ممنوع */
function capToastOnce(key, msg) {
  S._capToastOnce = S._capToastOnce || {};
  if (S._capToastOnce[key]) return;
  S._capToastOnce[key] = true;
  toast(msg);
}
function capErr(key, msg) {
  if (S._cap) S._cap.errN = (S._cap.errN || 0) + 1;
  capToastOnce(key, msg);
  capPaintState();
}
/* سقف زیرنویس همزمان: حداکثر ۳ گوینده — رونویسی CPU سرور با صف مشترک است و
   ~۹ گویندهٔ همزمان صف را پُر میکند (شاهد کارفرما). تپ نفر چهارم → توست راهنما، روشن نمیشود */
const CAP_MAX = 3;
function capOnCount() { const c = S._cap || {}; return Object.keys(c.on || {}).filter(k => c.on[k]).length; }
function capTrackOf(uid) {
  if (String(uid) === String(S.uid)) return S._micTrack || null;
  try {
    const u = ((S.agora && S.agora.remoteUsers) || []).find(x => String(x.uid) === String(uid));
    if (u && u.audioTrack && typeof u.audioTrack.getMediaStreamTrack === "function") return u.audioTrack;
  } catch (e) {}
  return null;
}
function capToggleUser(uid, name, photo, btn) {
  S._cap = S._cap || { on: {}, rec: {}, q: [], busy: {}, since: 0, pending: 0, err: false };
  const want = !S._cap.on[uid];
  if (want && capOnCount() >= CAP_MAX) {
    toast("برای کیفیت، همزمان حداکثر " + toFaDigits(CAP_MAX) + " زیرنویس — اول یکی را خاموش کن");
    return;
  }
  S._cap.on[uid] = want;
  if (!want) {
    capStopRec(uid); capPaintState();
    toast("زیرنویس «" + (name || "گوینده") + "» خاموش شد");
    return;
  }
  toast("زیرنویس «" + (name || "گوینده") + "» روشن شد — متنش با تأخیر ۱۰ تا ۳۰ ثانیهای همینجا میآید");
  capPaintState();
  const t = capTrackOf(uid);
  if (t) capStartRec(uid, name || "", photo || "", t);
  else {
    /* ترک هنوز نرسیده — کوتاه تلاش کن؛ آگورا ترک را دیر میدهد */
    let tries = 0;
    const w = setInterval(() => {
      tries++;
      const tt = capTrackOf(uid);
      if (tt) { clearInterval(w); if (S._cap.on[uid]) capStartRec(uid, name || "", photo || "", tt); }
      else if (tries > 20) { clearInterval(w); if (S._cap.on[uid]) { capErr("track", "ترک صوتی این گوینده پیدا نشد — زیرنویسش روشن ماند ولی فعلاً چیزی ضبط نمیشود"); } }
    }, 500);
  }
  if (btn) btn.classList.add("on");
}
function capStartRec(uid, name, photo, track) {
  capStopRec(uid);
  if (typeof MediaRecorder === "undefined") { toast("مرورگر ضبط صوت را پشتیبانی نمیکند — زیرنویس این گوینده فعال نشد"); S._cap.on[uid] = false; capPaintState(); return; }
  let mst = null;
  try { mst = track.getMediaStreamTrack(); } catch (e) { mst = null; }
  if (!mst) { S._cap.on[uid] = false; capPaintState(); return; }
  S._cap.rec[uid] = { stream: new MediaStream([mst]), mr: null, timer: null, chunks: [], photo: photo };
  const rec = S._cap.rec[uid];
  const arm = () => {
    if (!S._cap.on[uid] || !rec) return;
    rec.chunks = [];
    let mr;
    try { mr = new MediaRecorder(rec.stream); } catch (e) { setTimeout(arm, 2000); return; }
    rec.mr = mr;
    mr.ondataavailable = e => { if (e.data && e.data.size > 600) rec.chunks.push(e.data); };
    mr.onstop = () => {
      const blob = new Blob(rec.chunks, { type: "audio/webm" });
      rec.chunks = [];
      if (blob.size > 600) capSendChunk(uid, name, blob);
      setTimeout(arm, 150);
    };
    try { mr.start(); } catch (e) { setTimeout(arm, 2000); return; }
    rec.timer = setTimeout(() => { try { mr.stop(); } catch (e) {} }, 12000); /* چانک ۱۲ ثانیهای کامل و مستقل */
  };
  arm();
  if (!S._cap.poll) S._cap.poll = setInterval(capPoll, 4000);
}
function capSendChunk(uid, name, blob) {
  if (!S._cap.on[uid]) return;
  S._cap.q.push({ uid, name, blob, tries: 0 });
  capPump();
}
function capPump() {
  const q = S._cap.q || [];
  if (S._cap.busyNow || !q.length) return;
  const item = q[0];
  S._cap.busyNow = true;
  const reader = new FileReader();
  reader.onload = () => {
    fetch("/stt/live", { method: "POST", headers: { "Content-Type": "application/json", "X-CH-Token": S.token || "", "X-CH-UID": S.uid || "<0>" },
      body: JSON.stringify({ channel: S.roomCode, uid: item.uid, name: item.name, fmt: "webm", audio: String(reader.result).split(",")[1] || "" }) })
      .then(r => r.json())
      .then(j => {
        S._cap.busyNow = false;
        if (j && j.success) { S._cap.pending = j.queue_ahead || 0; S._cap.err = false; q.shift(); }
        else { item.tries++; if (item.tries >= 3) { q.shift(); S._cap.err = true; capErr("send", "ارسال چانک زیرنویس ناموفق بود — این قطعه رد شد"); } }
        capPaintState(); capPump();
      })
      .catch(() => {
        S._cap.busyNow = false;
        item.tries++; S._cap.err = true; capPaintState();
        if (item.tries >= 3) { q.shift(); capErr("net", "ارتباط حین ارسال زیرنویس قطع شد — این قطعه از دست رفت"); }
        else setTimeout(capPump, 5000); /* قطع شبکه: retry با تأخیر */
      });
  };
  reader.onerror = () => { S._cap.busyNow = false; q.shift(); capPump(); };
  reader.readAsDataURL(item.blob);
}
function capPoll() {
  if (!S._cap || !S.roomCode) return;
  if (!pollDue("cap", 4000)) return;
  const code = S.roomCode;
  fetch("/stt/live/lines?channel=" + encodeURIComponent(code) + "&since=" + (S._cap.since || 0),
        { headers: { "X-CH-Token": S.token || "", "X-CH-UID": S.uid || "<0>" } })
    .then(r => r.json())
    .then(j => {
      if (S.roomCode !== code) return;
      S._cap.pending = (j && j.pending) || 0;
      const ls = (j && j.lines) || [];
      if (ls.length) {
        S._cap.since = Math.max(S._cap.since || 0, ls[ls.length - 1].i || 0);
        capRenderLines(ls, j);
      }
      capPaintState();
    }).catch(() => { S._cap.err = true; capPaintState(); });
}
function capRenderLines(ls, j) {
  const box = document.getElementById("cap-lines"); if (!box) return;
  const empty = box.querySelector(".note");
  if (empty) empty.remove();
  const recs = (S._cap && S._cap.rec) || {};
  ls.forEach(l => {
    const who = recs[l.uid] || {};
    const d = new Date((l.t || 0) * 1000);
    const tm = toFaDigits(String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"));
    const av = who.photo ? `<img loading="lazy" class="cap-av" src="${escImg(who.photo)}" alt="" onerror="imgFail(this)">` : `<span class="cap-av cap-av-ph">${esc((l.name || "?").slice(0, 1))}</span>`;
    const el = document.createElement("div");
    el.className = "cap-line";
    el.dataset.uid = String(l.uid);
    el.innerHTML = `<div class="cap-main"><div class="cap-meta"><span class="cap-nm">${esc(l.name || "گوینده")}</span><span class="cap-tm">${tm}</span></div><div class="cap-tx">${esc(l.text || "")}</div></div>${av}`;
    box.appendChild(el);
  });
  /* خط جدید با انیمیشن ملایم: کلاس درآمد با rAF فعال شود */
  requestAnimationFrame(() => box.querySelectorAll(".cap-line:not(.in)").forEach(el => el.classList.add("in")));
  const near = box.scrollHeight - box.scrollTop - box.clientHeight < 140;
  if (near) box.scrollTop = box.scrollHeight;
}
function capStopRec(uid) {
  const rec = S._cap && S._cap.rec && S._cap.rec[uid];
  if (!rec) return;
  try { if (rec.timer) clearTimeout(rec.timer); } catch (e) {}
  try { if (rec.mr && rec.mr.state !== "inactive") rec.mr.stop(); } catch (e) {}
  try { if (rec.stream) rec.stream.getTracks().forEach(t => t.stop()); } catch (e) {} /* MediaStream محلی فقط دور ترک آگورا است — ترک اصلی بسته نمیشود */
  delete S._cap.rec[uid];
}
function capStopAll() {
  if (!S._cap) return;
  Object.keys(S._cap.rec || {}).forEach(capStopRec);
  S._cap.q = []; S._cap.on = {}; S._cap.busyNow = false;
  if (S._cap.poll) { clearInterval(S._cap.poll); S._cap.poll = null; }
  capPaintState();
}
function capInit() {
  S._cap = S._cap || { on: {}, rec: {}, q: [], since: 0, pending: 0, err: false };
  const tgl = document.getElementById("cap-tgl");
  const body = document.getElementById("cap-body");
  if (tgl && body) {
    tgl.onclick = () => {
      const open = body.style.display === "none";
      body.style.display = open ? "block" : "none";
      tgl.classList.toggle("open", open);
      if (open) { capRenderUsers(); capPoll(); if (!S._cap.poll) S._cap.poll = setInterval(capPoll, 4000); }
    };
  }
  capRenderUsers();
  /* وقتی ترک ریموت تازه میرسد، اگر زیرنویسش روشن است بلافاصله ضبط شروع شود */
  if (!S._capUserHooked) {
    S._capUserHooked = true;
    const oldHook = window.hookRemoteAudio;
    window.hookRemoteAudio = function (user, tag) {
      const r = oldHook ? oldHook.apply(this, arguments) : false;
      try {
        if (S._cap && S._cap.on && S._cap.on[String(user && user.uid)] && user && user.audioTrack) {
          const sp = capSpeakers().find(p => p.uid === String(user.uid)) || {};
          capStartRec(String(user.uid), sp.name || "", sp.photo || "", user.audioTrack);
        }
      } catch (e) {}
      return r;
    };
  }
}
function capSelfCheck() {
  /* صدای خودِ گویندهٔ واقعی: اگر زیرنویس «من» روشن است و میک منتشر شد، ضبط شروع شود */
  if (S._cap && S._cap.on && S._cap.on[String(S.uid)] && S._micTrack) {
    const me = capSpeakers().find(p => p.self) || { name: "من", photo: "" };
    capStartRec(String(S.uid), me.name, me.photo, S._micTrack);
  }
}


/* ── لینک معرفی مدیر اتاق: GET/POST /roomlink روی سرویس خودی ── */
function openRoomLink(url) {
  const m = String(url || "").match(/clubhouse\.com\/[A-Za-z0-9?=&%-]*?(?:room|event)?\/?([A-Za-z0-9]{5,32})(?:[?&#]|$)/);
  const code = m ? m[1] : (String(url || "").match(/[?&](?:room|channel)=([A-Za-z0-9]{5,32})/) || [])[1];
  if (code && typeof roomScreen === "function") return rowNav(() => roomScreen(code));
  window.open(url, "_blank");
}
async function loadRoomLink() {
  const bar = document.getElementById("room-link-bar");
  if (!bar || !S.roomCode) return;
  let r = null;
  try { r = await fetch(`/roomlink?channel=${encodeURIComponent(S.roomCode)}`).then(x => x.json()); } catch (e) { return; }
  if (!bar.isConnected || !r || !r.url) { bar.style.display = "none"; bar.innerHTML = ""; return; }
  if (bar.dataset.sig === r.url) return; /* sig-skip: فقط با تغییر واقعی رندر */
  bar.dataset.sig = r.url;
  bar.style.display = "";
  bar.innerHTML = `<span class="rl-chip">لینک مدیر</span><span class="rl-url">${esc((r.url || "").slice(0, 40))}</span><button class="mini rl-go">رفتن</button>`;
  const go = bar.querySelector(".rl-go");
  if (go) go.onclick = (e) => { e.stopPropagation(); openRoomLink(r.url); };
  bar.onclick = () => openRoomLink(r.url);
}
function roomLinkSheet(cur) {
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet";
  sh.innerHTML = `<div class="sheet-grip"></div><div class="sheet-h"><span>لینک معرفی اتاق</span></div>
    <div class="field"><label>آدرس لینک (اتاق دیگر یا هر URL)</label><input id="rl-input" type="url" inputmode="url" placeholder="https://..." value="${esc(cur || "")}"></div>
    <button class="btn-primary" id="rl-save">ذخیره و نمایش به همه</button>
    ${cur ? `<button class="btn-ghost" id="rl-clear">حذف لینک</button>` : ""}
    <button class="sheet-x" aria-label="بستن"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  const close = () => { try { bg.remove(); sh.remove(); } catch (e) {} };
  bg.onclick = close; const x = sh.querySelector(".sheet-x"); if (x) x.onclick = close;
  setTimeout(() => { try { sh.classList.add("open"); bg.classList.add("open"); } catch (e) {} }, 10);
  sh.querySelector("#rl-save").onclick = async () => {
    const url = (sh.querySelector("#rl-input").value || "").trim();
    if (!/^https?:\/\/[^\s]{4,500}$/.test(url)) return toast("لینک معتبر نیست");
    const r = await fetch("/roomlink", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ channel: S.roomCode, url }) }).then(x => x.json()).catch(() => null);
    if (r && r.success) { close(); toast("لینک برای همهٔ حاضران نمایش داده شد"); loadRoomLink(); }
    else toast((r && r.error_message) || "ثبت لینک نشد");
  };
  const cl = sh.querySelector("#rl-clear");
  if (cl) cl.onclick = async () => {
    const r = await fetch("/roomlink", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ channel: S.roomCode, url: "" }) }).then(x => x.json()).catch(() => null);
    if (r && r.success) { close(); toast("لینک حذف شد"); const bar = document.getElementById("room-link-bar"); if (bar) { bar.dataset.sig = ""; bar.style.display = "none"; bar.innerHTML = ""; } }
    else toast((r && r.error_message) || "حذف نشد");
  };
}
/* ── دستهٔ ۲ اتاق (fible-room-games): بازی محلی، جنگ/مچآپ، پروفایلینگ شنوندهها ──
   APK کلابهاوس (۰.۱.۸) هیچ endpoint بازی/trivia/جنگ ندارد — همهچیز سرویس محلی سرور
   (fible-server: /roomgame /roombattle /roomstats) است؛ پروفایل شنونده فقط از
   snapshotهای واقعی get_channel تغذیه میشود. هیچ وضعیتی جعل نمیشود. */
async function localApi(path, body) {
  const opt = body
    ? { method: "POST", headers: { "Content-Type": "application/json", "X-CH-UID": S.uid || "<0>" }, body: JSON.stringify(body) }
    : { method: "GET" };
  return fetch(path, opt).then(r => r.json()).catch(() => ({ success: false, error_message: "ارتباط با سرویس محلی اتاق برقرار نشد" }));
}
function roomGameStopTimer() { if (S._gameTimer) { clearInterval(S._gameTimer); S._gameTimer = null; } }
function roomBattleStopTimer() { if (S._btlTimer) { clearInterval(S._btlTimer); S._btlTimer = null; } }

/* آمار گوش دادن هر شنونده — از snapshotهای واقعی get_channel (سرویس سرور) */
async function roomStatsSheet() {
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet";
  sh.innerHTML = `<div class="sheet-title">آمار شنوندههای اتاق</div><div id="rstats-box"><div class="note">در حال خواندن…</div></div><button class="mini" id="rstats-x" style="width:100%;margin-top:8px">بستن</button>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  const close = () => { bg.remove(); sh.remove(); };
  bg.onclick = close; document.getElementById("rstats-x").onclick = close;
  const fmt = (s) => { s = Math.max(0, s|0); const m = Math.floor(s/60); return toFaDigits(m ? (m + " دقیقه") : (s + " ثانیه")); };
  try {
    const r = await localApi("/roomstats?channel=" + encodeURIComponent(S.roomCode));
    const box = document.getElementById("rstats-box"); if (!box) return;
    const arr = (r && r.stats) || [];
    if (!arr.length) { box.innerHTML = `<div class="note">هنوز آماری ثبت نشده — آمار از لحظهٔ باز شدن این اتاق روی سرور جمع میشود</div>`; return; }
    box.innerHTML = `<div class="li-g-h">${toFaDigits(arr.length)} نفر — مرتب بر زمان حضور</div>` +
      arr.slice(0, 60).map(u => `<div class="opt rm-stat-row"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">${esc(u.name || "کاربر " + toFaDigits(u.uid.slice(-4)))}</span><span class="note">حضور ${fmt(u.seconds)} · ${toFaDigits(u.joins)} ورود</span></div>`).join("");
  } catch (e) { const box = document.getElementById("rstats-box"); if (box) box.innerHTML = `<div class="note">خواندن آمار ناموفق بود</div>`; }
}

/* بازی محلی بین گویندهها (Trivia محلی) — سوالها از بانک سرور؛ مدیر شروع/بعد/پایان، گویندهها پاسخ */
function roomGameSheet() {
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet";
  sh.innerHTML = `<div class="sheet-title">بازی داخل اتاق</div><div id="rg-box"><div class="note">در حال بارگذاری…</div></div>
    <button class="mini" id="rg-x" style="width:100%;margin-top:8px">بستن</button>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  const close = () => { roomGameStopTimer(); bg.remove(); sh.remove(); };
  bg.onclick = close; document.getElementById("rg-x").onclick = close;
  const amMod = !!S.isRoomMod;
  const act = (b) => localApi("/roomgame", Object.assign({ channel: S.roomCode, uid: String(S.uid || ""), name: String(S.name || "") , is_mod: amMod }, b));
  const draw = async () => {
    const st = await localApi("/roomgame?channel=" + encodeURIComponent(S.roomCode));
    const box = document.getElementById("rg-box"); if (!box) { roomGameStopTimer(); return; }
    if (!st || st.success === false) { box.innerHTML = `<div class="note">${esc((st && st.error_message) || "خواندن وضعیت بازی ناموفق بود")}</div>`; return; }
    const g = st.game || {}, q = st.question;
    const scores = Object.values(g.scores || {}).sort((a, b) => b.score - a.score);
    const meSpk = !!(S.users || []).find(u => String(u.user_id) === String(S.uid) && (u.is_speaker || u.is_moderator || u.is_mod));
    let html = "";
    if (!g.open && !q) {
      html += `<div class="note">بازی فعالی نیست — بازی محلی پرسش و پاسخ بین گویندههاست (${toFaDigits(st.total)} سوال فارسی)</div>`;
      if (amMod) html += `<button class="btn primary" id="rg-start" style="width:100%;margin-top:8px">شروع بازی</button>`;
      else html += `<div class="note">شروع بازی با مدیر اتاق است</div>`;
    } else if (q) {
      html += `<div class="t" style="font-weight:600;margin:6px 0">${esc(q.text)}</div>`;
      if (q.answer != null) {
        const tally = q.answers || {};
        html += `<div class="note">جواب درست: <b>${esc(String(q.choices[q.answer] || ""))}</b> · ${toFaDigits(Object.keys(tally).length)} پاسخ</div>`;
      }
      html += q.choices.map((c, i) => `<div class="opt rg-ch" data-i="${i}" style="cursor:pointer">${["الف","ب","ج","د"][i] || ""}) ${esc(c)}</div>`).join("");
      if (amMod) html += `<div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm" id="rg-next" style="flex:1">سوال بعد</button><button class="btn sm" id="rg-stop" style="flex:1">پایان</button></div>`;
    }
    if (scores.length) html += `<div class="rm-sec">جدول امتیاز</div>` + scores.slice(0, 10).map((s, i) => `<div class="opt">${toFaDigits(i + 1)}. ${esc(s.name || "کاربر")} — ${toFaDigits(s.score)}</div>`).join("");
    box.innerHTML = html;
    const stBtn = document.getElementById("rg-start"); if (stBtn) stBtn.onclick = async () => { await act({ action: "start" }); draw(); };
    const nxBtn = document.getElementById("rg-next"); if (nxBtn) nxBtn.onclick = async () => { await act({ action: "next" }); draw(); };
    const spBtn = document.getElementById("rg-stop"); if (spBtn) spBtn.onclick = async () => { await act({ action: "stop" }); draw(); };
    box.querySelectorAll(".rg-ch").forEach(el => {
      el.onclick = async () => {
        if (q && q.answer != null) { toast("جواب فاش شده — برای سوال بعدی صبر کن"); return; }
        const r = await act({ action: "answer", choice: Number(el.dataset.i) });
        toast(r.success ? "پاسخ ثبت شد" : (r.error_message || "ثبت نشد"));
        draw();
      };
    });
  };
  draw();
  roomGameStopTimer(); S._gameTimer = setInterval(draw, 3000);
}

/* جنگ/مچآپ محلی — دو گوینده روبهرو؛ رأی همهٔ حاضرین؛ APK endpoint جنگ ندارد (کاملاً محلی) */
function roomBattleSheet() {
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet";
  sh.innerHTML = `<div class="sheet-title">جنگ (مچآپ گویندهها)</div><div id="rb-box"><div class="note">در حال بارگذاری…</div></div>
    <button class="mini" id="rb-x" style="width:100%;margin-top:8px">بستن</button>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  const close = () => { roomBattleStopTimer(); bg.remove(); sh.remove(); };
  bg.onclick = close; document.getElementById("rb-x").onclick = close;
  const amMod = !!S.isRoomMod;
  const act = (b) => localApi("/roombattle", Object.assign({ channel: S.roomCode, uid: String(S.uid || ""), name: String(S.name || ""), is_mod: amMod }, b));
  const spkOpts = () => (S.users || []).filter(u => u.is_speaker || u.is_moderator || u.is_mod)
    .map(u => `<option value="${esc(String(u.user_id))}">${esc(u.name || u.username || u.user_id)}</option>`).join("");
  const draw = async () => {
    const st = await localApi("/roombattle?channel=" + encodeURIComponent(S.roomCode));
    const box = document.getElementById("rb-box"); if (!box) { roomBattleStopTimer(); return; }
    if (!st || st.success === false) { box.innerHTML = `<div class="note">${esc((st && st.error_message) || "خواندن وضعیت جنگ ناموفق بود")}</div>`; return; }
    const b = st.battle || {};
    let html = "";
    if (b.open && b.a && b.b) {
      const na = (b.a.votes || []).length, nb = (b.b.votes || []).length;
      html += `<div style="display:flex;gap:8px;margin:6px 0">
        <button class="btn rb-side" data-s="a" style="flex:1;${na > nb ? "font-weight:700" : ""}">${esc(b.a.name || "طرف الف")}<br>${toFaDigits(na)} رأی</button>
        <button class="btn rb-side" data-s="b" style="flex:1;${nb > na ? "font-weight:700" : ""}">${esc(b.b.name || "طرف ب")}<br>${toFaDigits(nb)} رأی</button></div>
        <div class="note">هر نفر یک رأی — لمس دوباره طرف دیگر، رأی را منتقل میکند</div>`;
      if (amMod) html += `<button class="btn sm" id="rb-close" style="width:100%;margin-top:8px">بستن جنگ</button>`;
    } else {
      html += `<div class="note">جنگ فعالی نیست — دو گوینده را روبهرو کن تا تماشاچیها رأی بدهند</div>`;
      if (amMod) html += `<div style="display:flex;gap:8px;margin-top:8px"><select id="rb-a" style="flex:1">${spkOpts()}</select><select id="rb-b" style="flex:1">${spkOpts()}</select></div>
        <button class="btn primary" id="rb-open" style="width:100%;margin-top:8px">شروع جنگ</button>`;
      else html += `<div class="note">شروع جنگ با مدیر اتاق است</div>`;
    }
    box.innerHTML = html;
    const op = document.getElementById("rb-open"); if (op) op.onclick = async () => {
      const su = (id) => (S.users || []).find(u => String(u.user_id) === document.getElementById(id).value) || {};
      const r = await act({ action: "open", a_uid: document.getElementById("rb-a").value, b_uid: document.getElementById("rb-b").value, a_name: su("rb-a").name || "", b_name: su("rb-b").name || "" });
      toast(r.success ? "جنگ شروع شد" : (r.error_message || "شروع نشد")); draw();
    };
    const cl = document.getElementById("rb-close"); if (cl) cl.onclick = async () => { await act({ action: "close" }); draw(); };
    box.querySelectorAll(".rb-side").forEach(el => {
      el.onclick = async () => {
        const r = await act({ action: "vote", side: el.dataset.s });
        toast(r.success ? "رأی ثبت شد" : (r.error_message || "ثبت نشد")); draw();
      };
    });
  };
  draw();
  roomBattleStopTimer(); S._btlTimer = setInterval(draw, 3000);
}

/* اسلشکامندهای چت اتاق — کلادِک: /mute /kick /promote /chat /topic /hands /game /battle /stats /help
   گیت نقش سمت کلاینت با پرچم واقعی S.isRoomMod؛ خطای endpointها صادقانه فارسی (faSrvErr). */
async function roomSlash(raw) {
  const parts = raw.slice(1).trim().split(/\s+/);
  const cmd = (parts[0] || "").toLowerCase();
  const rest = parts.slice(1).join(" ");
  const findUser = (q) => {
    if (!q) return null;
    const ql = q.toLowerCase().replace(/^@/, "");
    return (S.users || []).find(u => String(u.user_id) === q)
      || (S.users || []).find(u => String(u.username || "").toLowerCase() === ql)
      || (S.users || []).find(u => String(u.name || "").toLowerCase() === ql)
      || (S.users || []).find(u => String(u.name || "").toLowerCase().includes(ql));
  };
  const modOnly = () => { if (!S.isRoomMod) { toast("این فرمان فقط برای مدیر اتاق است"); return false; } return true; };
  const ok = (r, yes, no) => toast(r && r.success !== false && r.error_message == null ? yes : ((r && (faSrvErr(r.error_message) || r.error_message)) || no));
  switch (cmd) {
    case "mute": case "سکوت": {
      if (!modOnly()) return true;
      const u = findUser(rest); if (!u) { toast("کاربر در اتاق پیدا نشد — /mute <نام یا شناسه>"); return true; }
      const r = await api("mute_speaker", { channel: S.roomCode, user_id: Number(u.user_id) });
      ok(r, "بی‌صدا شد: " + (u.name || ""), "بی‌صدا نشد"); return true;
    }
    case "kick": case "اخراج": {
      if (!modOnly()) return true;
      const u = findUser(rest); if (!u) { toast("کاربر در اتاق پیدا نشد — /kick <نام یا شناسه>"); return true; }
      await api("block_from_channel", { channel: S.roomCode, channel_id: S.roomChannelId, user_id: Number(u.user_id) }).then(r => ok(r, "اخراج شد: " + (u.name || ""), "اخراج نشد"));
      return true;
    }
    case "promote": case "مدیر": {
      if (!modOnly()) return true;
      const u = findUser(rest); if (!u) { toast("کاربر در اتاق پیدا نشد — /promote <نام یا شناسه>"); return true; }
      await api("make_moderator", { channel: S.roomCode, channel_id: S.roomChannelId, user_id: Number(u.user_id) }).then(r => ok(r, "مدیر شد: " + (u.name || ""), "ارتقا ثبت نشد"));
      return true;
    }
    case "chat": case "چت": {
      if (!modOnly()) return true;
      const on = /^on|روشن|باز$/i.test(rest.trim());
      const off = /^off|خاموش|بسته$/i.test(rest.trim());
      if (!on && !off) { toast("مثال: /chat off یا /chat on"); return true; }
      await api(off ? "disable_channel_messages" : "enable_channel_messages", { channel: S.roomCode }).then(r => ok(r, off ? "چت اتاق خاموش شد" : "چت اتاق روشن شد", "ثبت نشد"));
      return true;
    }
    case "topic": case "عنوان": {
      if (!modOnly()) return true;
      if (!rest.trim()) { toast("مثال: /topic عنوان تازهٔ اتاق"); return true; }
      await api("set_channel_title", { channel: S.roomCode, title: rest.trim() }).then(r => {
        ok(r, "عنوان اتاق تغییر کرد", "تغییر عنوان ثبت نشد");
        if (r && r.success !== false && r.error_message == null) {
          S.roomTopic = rest.trim();
          const hero = document.querySelector(".rc-hero .t"); if (hero) hero.textContent = rest.trim();
        }
      });
      return true;
    }
    case "hands": case "دست": {
      const r = await api("get_handraise_queue", null).catch(e => ({ success: false, error_message: e && e.message }));
      const q = (r && (r.handraisers || r.hand_raise_queue || r.queue || [])) || [];
      toast(q.length ? ("صف دست: " + q.map(u => (u.user_profile && u.user_profile.name) || u.name || "").filter(Boolean).join("، ")) : "صف دست خالی است" + (r && r.error_message ? "" : ""));
      return true;
    }
    case "game": case "بازی": roomGameSheet(); return true;
    case "battle": case "جنگ": roomBattleSheet(); return true;
    case "stats": case "آمار": roomStatsSheet(); return true;
    case "help": case "?":
      toast("/mute /kick /promote /chat on|off /topic <متن> /hands /game /battle /stats — فرمانهای مدیریتی فقط برای مدیر اتاق");
      return true;
    default:
      toast("فرمان ناشناخته: /" + esc(cmd) + " — /help فهرست را میدهد");
      return true;
  }
}

/* ── شیت «کامنتهای زندهٔ اتاق» از هر صفحه (فرمان مالک): وقتی کاربر هنوز در اتاق لایو است ولی
   روی صفحهٔ دیگر است، شیت از آرشیو زندهٔ همان اتاق رندر میشود و رویدادهای لحظهای PubNub
   (lcApplyRealtime در rtBoot) و پولینگ پسزمینه به همان آرشیو تزریق میشوند. ── */
function openCommentsAnywhere() {
  if (!S.roomCode) { toast("اتاق فعالی باز نیست"); return; }
  if (document.getElementById("anywhere-comments-ov")) return;
  const code = S.roomCode;
  const ov = document.createElement("div"); ov.className = "comments-ov"; ov.id = "anywhere-comments-ov";
  const sh = document.createElement("div"); sh.className = "comments-sheet";
  sh.innerHTML = `<div class="comments-grab" aria-hidden="true"></div>
    <div class="comments-head"><span>کامنتهای زندهٔ اتاق — ${esc(S.roomTopic || code)}</span><button class="comments-close" id="ac-sh-close" aria-label="بستن"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="lc-wrap">
      <div class="lc-feed" id="lc-feed"><div class="note">در حال خواندن کامنتهای اتاق…</div></div>
      <div class="chat-bar lc-bar"><input id="lc-in" placeholder="کامنت…" maxlength="280" autocomplete="off"><button class="send-btn" id="lc-go" aria-label="ارسال">↑</button></div>
    </div>`;
  ov.appendChild(sh); document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("show"));
  document.body.classList.add("sheet-open");
  const close = () => {
    ov.classList.remove("show"); document.body.classList.remove("sheet-open");
    setTimeout(() => ov.remove(), 220);
    if (S._acKey) { window.removeEventListener("keydown", S._acKey); S._acKey = null; }
    /* پولینگ آرام آرشیو ادامه دارد (زنده ماندن آرشیو تا وقتی اتاق فعال است) */
  };
  if (S._acKey) window.removeEventListener("keydown", S._acKey);
  S._acKey = (e) => { if (e.key === "Escape") close(); };
  window.addEventListener("keydown", S._acKey);
  document.getElementById("ac-sh-close").onclick = close;
  ov.onclick = (e) => { if (e.target === ov) close(); };
  /* رندر از آرشیو زندهٔ همان اتاق + شروع/ادامهٔ پولینگ */
  S._lcRendered = new Map();
  S._lcCode = code;
  const send = async () => {
    const mi = document.getElementById("lc-in"); const t = mi ? mi.value.trim() : ""; if (!t) return;
    if (t[0] === "/") { if (mi) mi.value = ""; try { await roomSlash(t); } catch (e) { toast("فرمان اجرا نشد"); } return; }
    if (S._chatClosed) { toast("مدیر چت این اتاق را بسته است — کامنتها فقط خواندنیاند"); return; }
    const go = document.getElementById("lc-go"); if (go) go.disabled = true;
    const r = await api("send_channel_message", { channel: code, message: t });
    if (r.success) { if (mi) mi.value = ""; appendOwnComment(t); loadLiveComments(true); }
    else {
      const em = r.error_message || "";
      if (/disable|closed|chat|message/i.test(em)) { S._chatClosed = true; setChatClosedBanner(true); toast("مدیر چت اتاق را بسته است"); }
      else toast("کامنت ارسال نشد — " + (faSrvErr(em) || em || "خطای نامشخص سرور؛ کمی بعد دوباره تلاش کن"));
    }
    if (go) go.disabled = false;
  };
  const goBtn = document.getElementById("lc-go"); if (goBtn) goBtn.onclick = send;
  const inBtn = document.getElementById("lc-in");
  if (inBtn) inBtn.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); send(); } });
  renderLiveComments(lcAllArr(), true);
  capNote("lc-cap", S.msgTotal, lcAllArr().length);
  if (!S._lcTimer) startLiveComments(code); else loadLiveComments(true);
}
window.__openCommentsAnywhere = openCommentsAnywhere;
