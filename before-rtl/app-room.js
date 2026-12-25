/* کلاب‌وب — چانک اتاق زنده (lazy-load: فقط در نخستین ورود به اتاق) */
/* ── اتاق کامل ── */
async function roomScreen(code) {
  /* نرمالسازی ورودی: هر مسیری که رکورد channel (آبجکت) را پاس داده باشد کد واقعی بیرون میآید —
     ورود با شناسهٔ نامعتبر هرگز join_channel با [object Object] نمیزند */
  if (code && typeof code === "object") code = code.channel || code.channel_id || code.code || "";
  if (typeof code !== "string" || !code.trim() || code === "[object Object]") { toast("شناسهٔ این اتاق معتبر نیست — از کارت دیگری وارد شو"); return homeScreen(); }
  S.roomCode = code;
  S._enteringRoom = true; /* ورود به اتاق: render نباید آن را «ترک اتاق» بفهمد */
  S._handRaised = false;
  try { localStorage.setItem("ch_room", code); localStorage.setItem("ch_room_t", String(Date.now())); } catch (e) {}
  render(topbar("اتاق", "بازگشت", () => homeScreen()) + `<div class="page"><div class="note">در حال ورود…</div></div>`);
  const j = await api("join_channel", { channel: code });
  // پاسخ join_channel فیلدها را در ریشه میدهد (users و …)
  const ch = (j.channel && typeof j.channel === "object" && Array.isArray(j.channel.users)) ? j.channel : j;
  S.roomChannelId = ch.channel_id || j.channel_id;
  const token = j.token || findToken(j);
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
  /* سازندهٔ اتاق فقط از پاسخ واقعی — بج «میزبان» از همین شناسه */
  S.roomCreatorId = ch.creator_profile_id || ch.creator_user_id || joinResp.creator_profile_id || null;
  /* هدر اتاق به سبک اپ رسمی: تاپیک + دکمهٔ اطلاعات و اشتراکگذاری در نوار بالا */
  const infoSvg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/></svg>';
  const shareSvg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="6" r="2.5"/><circle cx="17" cy="18" r="2.5"/><path d="M8.2 10.8l6.6-3.6M8.2 13.2l6.6 3.6"/></svg>';
  render(topbar(ch.topic || code, "بازگشت", () => { homeScreen(); },
      `<button class="tb-act" id="rh-info" aria-label="اطلاعات اتاق">${infoSvg}</button>` +
      `<button class="tb-act" id="rh-share" aria-label="اشتراکگذاری اتاق">${shareSvg}</button>`) + `
    <div class="page room-page">
      <div class="room-cols">
        <div class="rc-stage">
          <div class="card"><div class="t">${esc(ch.topic || "")}</div>
            <div class="s" id="rc-counts">…</div>
            <div class="room-stat" id="room-stat" title="وضعیت صدا و بهروزرسانی"><span class="rs-dot"></span><span id="rs-tx">در حال اتصال…</span></div>
            <div class="room-vol"><span class="rv-l">حجم صدا</span><input type="range" id="room-vol" min="0" max="100" value="100" aria-label="کنترل حجم صدای اتاق"></div></div>
          ${isRoomMod ? '<div class="sec-h"><span>روی صحنه</span><a class="link" id="mod-tools">ابزار مدیریت</a></div>' : '<div class="sec-h"><span>روی صحنه</span></div>'}
          <div class="grid" id="speakers"></div>
        </div>
        <div class="rc-side">
          <div class="sec-h side-h"><button class="li-toggle" id="li-tgl" aria-label="بازکردن/بستن فهرست تماشاچیها"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><span>تماشاچیها <b class="li-count" id="li-count"></b></span></div>
          <div class="grid" id="listeners"></div>
          <button class="btn sm" id="b-rinvite" style="width:100%;margin-top:8px">دعوت دوستان به اتاق</button>
          <div class="sec-h"><span>نظرسنجی</span></div>
          <div id="poll"><div class="note">—</div></div>
          <div class="sec-h"><span>دستهای بالا</span></div>
          <div id="hands"><div class="note">—</div></div>
          ${(isRoomMod || isSpeaker) ? dbtPanelHtml() : ""}
          <div class="sec-h cap-h"><button class="li-toggle" id="dv-tgl" aria-label="بازکردن/بستن رأیگیری مناظره"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><span>رأیگیری مناظره</span><span class="lc-count" id="dv-count"></span></div>
          <div id="dv-body" style="display:none">
            <div class="dv-bar"><div class="dv-fill" id="dv-fill" style="width:50%"></div></div>
            <div class="dv-leg" id="dv-leg"><span>گزینهٔ A — ۰</span><span>گزینهٔ B — ۰</span></div>
            <div class="dv-acts" id="dv-acts">
              <button class="btn sm" id="dv-a">رأی به A</button>
              <button class="btn sm" id="dv-b">رأی به B</button>
            </div>
            <div class="dbt-note" id="dv-note">دکمهٔ رأی فقط برای شنوندهها فعال است — درصد رأیها زنده در همین بخش برای همه بهروز میشود.</div>
          </div>
          <div class="sec-h cap-h"><button class="li-toggle" id="dlog-tgl" aria-label="بازکردن/بستن لاگ نوبتهای مناظره"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button><span>لاگ نوبتهای مناظره</span></div>
          <div id="dlog-body" style="display:none"><div class="dbt-log" id="dlog-list"><div class="note">در حال خواندن…</div></div><div class="dbt-note">لاگ نوبتها سمت سرور ذخیره میشود و برای همهٔ حاضران اتاق همینجا بازشدنی است.</div></div>
          <div class="sec-h"><span>دسترسی بالا</span></div>
          <div class="dev-acts room-dev">
            <button class="mini" id="b-audiodiag">تشخیص صدا</button>
            <button class="mini" id="rdiag-tgl">گزارش فنی صدا</button>
          </div>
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
    </div>` + tabs());
  document.body.classList.add("room-wide");
  wireTabs();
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
  tools.innerHTML =
    `<button class="rd-act" id="b-mute" aria-label="قطع صدای اتاق">${micSvg}<span class="rd-l">صدا</span></button>` +
    (S._isSpeaker ? `<button class="rd-act" id="b-mic" aria-label="میکروفون من">${micSvg}<span class="rd-l">میک</span></button>` : "") +
    `<button class="rd-act" id="b-hand" aria-label="دست">${handSvg}<span class="rd-l">دست</span></button>` +
    `<button class="rd-act" id="b-react" aria-label="واکنش">${reactSvg}<span class="rd-l">واکنش</span></button>` +
    (isRoomMod ? `<button class="rd-act" id="b-mod" aria-label="ابزار مدیریت">${modSvg}<span class="rd-l">مدیریت</span></button>` : "") +
    `<button class="rd-leave" id="b-leave">خروج</button>`;
  document.body.appendChild(tools);
  /* دو کنترل جدا: «صدا» = شنیدن صدای اتاق (خروجی) — «میک» = میکروفون خود گوینده (ورودی) */
  const muteBtn = document.getElementById("b-mute");
  muteBtn.classList.toggle("rd-dim", S._audioMuted === true);
  muteBtn.onclick = () => setRoomAudioMuted(!(S._audioMuted === true));
  const micBtn = document.getElementById("b-mic");
  if (micBtn) micBtn.onclick = () => setMicMuted(!(S._micMuted === true));
  /* اسلایدر حجم صدای اتاق — کنترل پخش ورودی (ترکهای ریموت) بدون دست زدن به میک خودم */
  const volEl = document.getElementById("room-vol");
  if (volEl) { volEl.value = String(S._roomVol ?? 100); volEl.oninput = () => setRoomVolume(Number(volEl.value)); }
  document.getElementById("b-react").onclick = () => roomReactionSheet(code);
  /* هدر اتاق: اطلاعات + اشتراکگذاری */
  const rhi = document.getElementById("rh-info"); if (rhi) rhi.onclick = () => roomInfoSheet(code);
  const rhs = document.getElementById("rh-share"); if (rhs) rhs.onclick = () => roomInfoSheet(code, true);
  /* پیل ظریف وضعیت صدا/polling — تازه شود */
  setTimeout(updateRoomStat, 900);
  /* بازیابی حالت دست بالا اگر در همین نشست قبلاً بالا برده (رندر مجدد اتاق نباید حالت را پاک کند) */
  if (S._handRaised) { const hb0 = document.getElementById("b-hand"); if (hb0) { hb0.textContent = "پایین دست"; hb0.classList.add("rd-hand-up"); } }
  /* ورود خودکار به صدا — بدون تاچ؛ اگر مرورگر اجازهٔ پخش نداد دکمهٔ لمس ظاهر میشود */
  if (S._autoAudioCode !== code) {
    S._autoAudioCode = code;
    setTimeout(() => joinAudio(code, rtcToken, false), 800);
  }
  document.getElementById("b-audiodiag").onclick = () => audioDiag(code, rtcToken);
  const riv = document.getElementById("b-rinvite");
  if (riv) riv.onclick = () => roomInviteSheet(code);
  document.getElementById("b-hand").onclick = hand;
  const bm = document.getElementById("b-mod");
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
      if (r.success !== false && r.error_message == null) spawnFloatReaction("👏");
      b.disabled = false;
      toast(r.success !== false && r.error_message == null ? "تشویق فرستاده شد" : (faSrvErr(r.error_message) || "تشویق فرستاده نشد — کمی بعد دوباره"));
    };
    rx.appendChild(b);
  };
  wireClap();
  const _wireClapAfterLoad = setInterval(() => { if (document.getElementById("reactions") && Array.isArray(S.emojiOptions) && S.emojiOptions.includes("👏")) { if (!document.getElementById("reactions").querySelector(".rd-clap")) wireClap(); clearInterval(_wireClapAfterLoad); } }, 1500);
  setTimeout(() => clearInterval(_wireClapAfterLoad), 15000);
  /* پسزمینهٔ صدا: هندل سراسری در app.js — در اینجا هر رندر اتاق لیسنسر تکراری ثبت نمیشود */
  document.getElementById("b-leave").onclick = async () => {
    const lr = await api("leave_channel", { channel: code }).catch(e => netFail(e, true));
    if (lr.success === false) toast("خروج از اتاق ثبت نشد — " + (lr.error_message || "ناموفق"));
    S.roomCode = ""; S.roomTopic = "";
    roomKeeperDisarm(); /* نگهدارنده + MediaSession paused + Wake Lock — قبل از تخلیهٔ کامل */
    try { localStorage.removeItem("ch_room"); localStorage.removeItem("ch_room_t"); } catch (e) {} /* خروج واقعی = کلید بازیابی هم پاک شود */
    if (window.Realtime) Realtime.leaveRoom();
    if (S.roomTimer) clearInterval(S.roomTimer);
    if (S.pingTimer) { clearInterval(S.pingTimer); S.pingTimer = null; } /* پینگ اتاق نباید پس از خروج ادامه یابد */
    if (S.agora) { try { S.agora.leave(); } catch (e) {} S.agora = null; }
    capStopAll(); /* فاز ۲: ریکوردرها/تایمر/صف زیرنویس کامل تخلیه شود — leak صفر */
    dbtStopAll(); /* زمانسنج مناظره: تیک و وضعیت نوبت کامل تخلیه شود */
    dbtVoteStopAll(); /* رأیگیری مناظره: تایمر شمارش تخلیه شود */
    /* تخلیهٔ میک: ترک بسته شود و پرچم publish ریست — ورود بعدی میک تازه میگیرد */
    try { if (S._micTrack && S._micTrack.close) S._micTrack.close(); } catch (e) {}
    S._micTrack = null; S._micPublished = false; S._micMuted = false;
    teardownRoomAudio();
    updateMiniPlayer();
    homeScreen();
  };
  const lcGo = document.getElementById("lc-go");
  const lcSend = async () => {
    const mi = document.getElementById("lc-in"); const t = mi ? mi.value.trim() : ""; if (!t) return;
    if (S._chatClosed) { toast("مدیر چت این اتاق را بسته است — کامنتها فقط خواندنیاند"); return; }
    if (lcGo) lcGo.disabled = true;
    const r = await api("send_channel_message", { channel: code, message: t });
    if (r.success) { if (document.getElementById("lc-in")) document.getElementById("lc-in").value = ""; loadLiveComments(true); }
    else {
      const em = r.error_message || "";
      if (/disable|closed|chat|message/i.test(em)) { S._chatClosed = true; setChatClosedBanner(true); toast("مدیر چت اتاق را بسته است"); }
      else toast("ارسال نشد — کمی بعد دوباره تلاش کن");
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
  dbtVoteInit(); /* رأیگیری A/B تماشاچیها — درصد زنده برای همه */
  dbtLogInit(); /* لاگ نوبتهای مناظره — بازشدنی برای همهٔ حاضران */
  roomEnterFx();
  if (S.roomTimer) clearInterval(S.roomTimer);
  S.roomTimer = setInterval(() => { if (window.Realtime && Realtime.isLive()) return; if (S.roomCode && pollDue("room", 5000)) refreshRoom(); }, 5000); /* لحظهای زنده → رفرش لازم نیست؛ هوشمند: اتاق فعال ۵s، خانه ۱۵s، idle ۶۰s، تب پسزمینه صفر */
  drawRoleTestWidget(ch, joinResp, selfU, isRoomMod, cap); /* آزمایشگاه تست نقش — موقت برای راستیآزمایی کارفرما */
}
/* ── آزمایشگاه تست نقش (ویجت موقت تست کارفرما): نقش واقعی از join_channel + پرتاب مستقیم mute_speaker و نمایش پاسخ خام سرور ── */
function drawRoleTestWidget(ch, joinResp, selfU, isRoomMod, cap) {
  const side = document.querySelector(".rc-side"); if (!side || document.getElementById("rt-lab")) return;
  const myId = String((joinResp && joinResp.user_profile_id) || S.uid || "");
  const others = (ch.users || []).filter(u => String(u.user_id) !== myId && (u.is_speaker || u.is_moderator || u.is_mod));
  const target = others[0] || null;
  const role = isRoomMod ? "مدیر" : (selfU && (selfU.is_speaker || selfU.is_mod)) ? "گوینده" : "شنونده";
  const card = document.createElement("div");
  card.className = "card rt-lab"; card.id = "rt-lab";
  card.innerHTML = `
    <div class="t">آزمایشگاه تست نقش <span class="rt-tag">موقت</span></div>
    <div class="s" id="rt-role">نقش تو: <b>${role}</b> — is_moderator: ${isRoomMod ? "بله" : "خیر"}${cap && cap.can_mute_speakers ? " · can_mute_speakers: بله" : ""}</div>
    ${others.length ? `<div class="s" id="rt-target">گویندههای دیگر: ${esc(others.map(u => u.name || "").slice(0, 4).join("، "))}${others.length > 4 ? " و " + toFaDigits(others.length - 4) + " نفر دیگر" : ""}</div>
    <button class="btn sm" id="rt-fire" style="width:100%;margin-top:6px">تست: بیصدا کردن مدیرانهٔ «${esc((target.name || "").slice(0, 18))}»</button>
    <button class="btn sm" id="rt-fire-all" style="width:100%;margin-top:6px">بیصدا کردن همهٔ گویندهها (${toFaDigits(others.length)})</button>
    <pre class="rt-out" id="rt-out" dir="ltr">—</pre>` : `<div class="s">سخنران دیگری روی صحنه نیست — برای تست به یک گویندهٔ دیگر نیاز داری</div>`}
    <div class="s rt-note">پاسخ success:true یعنی سرور اجازه داد؛ پیام خطا یعنی گیت سمت سرور است. لانگپرس روی آواتار همین درخواست را میزند (باگ شناختهشده — فیکس در جریان).</div>`;
  side.appendChild(card);
  const muteOne = async (u) => {
    const opt = { method: "POST", headers: { "Content-Type": "application/json", "X-CH-Token": S.token, "X-CH-UID": S.uid || "<0>", "X-CH-DeviceId": S.deviceId }, body: JSON.stringify({ channel: S.roomCode, user_id: Number(u.user_id) }) };
    try { const res = await fetch("/api/mute_speaker", opt); const txt = await res.text(); return "HTTP " + res.status + " — " + (txt || "(بدنهٔ خالی)").slice(0, 200); }
    catch (e) { return "خطای شبکه: " + (e && e.message || e); }
  };
  const fireAll = document.getElementById("rt-fire-all");
  if (fireAll) fireAll.onclick = async () => {
    const out = document.getElementById("rt-out");
    fireAll.disabled = true;
    out.textContent = "در حال ارسال برای " + toFaDigits(others.length) + " نفر…";
    const lines = [];
    for (const u of others) {
      lines.push((u.name || u.user_id) + " → " + await muteOne(u));
      out.textContent = lines.join("\n");
      if (/high usage|429/.test(lines[lines.length - 1])) { lines.push("— متوقف شد: سهمیهٔ سرور پر شد، چند دقیقه بعد دوباره"); out.textContent = lines.join("\n"); break; }
      await new Promise(r => setTimeout(r, 1500)); /* فاصلهٔ ۱.۵s بین درخواستها — جلوگیری از 429 */
    }
    out.className = "rt-out rt-ok";
    fireAll.disabled = false;
  };
  const fire = document.getElementById("rt-fire");
  if (fire && target) fire.onclick = async () => {
    const out = document.getElementById("rt-out");
    fire.disabled = true; out.textContent = "در حال ارسال…";
    out.textContent = await muteOne(target);
    out.className = "rt-out rt-ok";
    fire.disabled = false;
  };
}
/* ── شیت دعوت دوستان به اتاق — افراد واقعی از سرور، دعوت با invite_to_existing_channel {channel, user_id} ── */
async function roomInviteSheet(code) {
  if (!code) return;
  const sh = document.createElement("div"); sh.className = "sheet";
  sh.innerHTML = `<div class="sheet-handle"></div><div class="sheet-title">دعوت دوستان به اتاق</div>
    <input id="riv-q" placeholder="جستجوی نام…" style="width:100%;margin-bottom:6px">
    <div class="rinv-list" id="rinv-list"><div class="sk" style="height:56px"></div><div class="sk" style="height:56px"></div></div>
    <button class="mini" id="rinv-close" style="width:100%;margin-top:10px">بستن</button>`;
  const bgel = document.createElement("div"); bgel.className = "sheet-bg";
  document.body.appendChild(bgel); document.body.appendChild(sh);
  bgel.onclick = () => { bgel.remove(); sh.remove(); };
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
  sh.innerHTML = `<div class="sheet-handle"></div><div class="sheet-title">واکنش بفرست</div>
    ${opts && opts.length ? `<div class="rd-pop-grid">${opts.map(e => `<button class="rd-pop-emo" data-e="${esc(e)}">${esc(e)}</button>`).join("")}</div>`
      : `<div class="note">واکنش در این اتاق فعال نیست — سرور گزینهٔ ایموجی برای این اتاق نداده است</div>`}
    <button class="mini" id="rd-pop-close" style="width:100%;margin-top:10px">بستن</button>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  const close = () => { bg.remove(); sh.remove(); };
  bg.onclick = close;
  document.getElementById("rd-pop-close").onclick = close;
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
  if (st === "CONNECTED" && S._micMuted === true) { s = "میکروفون تو خاموش است — صدای بقیه وصل است"; cls = "off"; }
  else if (st === "CONNECTED" && S._audioMuted === true) { s = "صدای اتاق از طرف تو قطع است (دکمهٔ صدا) — " + (live ? "لحظهای" : "هر ۵ ثانیه"); cls = "off"; }
  else if (st === "CONNECTED" && S._audioMuted !== true) { s = "صدا وصل — " + (live ? "بهروزرسانی لحظهای" : "بهروزرسانی هر ۵ ثانیه"); cls = "on"; }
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
  sh.innerHTML = `<div class="sheet-handle"></div><div class="sheet-title">اطلاعات اتاق</div>
    <div class="ri-topic">${esc(S.roomTopic || code)}</div>
    <div class="ri-meta">${toFaDigits(nspk)} روی صحنه · ${toFaDigits(nlis)} شنونده${host ? ` · میزبان: ${esc(host.name || "")}` : ""}</div>
    <div class="ri-share">
      <button class="btn sm primary" id="ri-copy" style="width:100%">کپی متن دعوت</button>
      <div class="ri-note">ساخت لینک اشتراک سمت سرور در نسخهٔ فعلی در دسترس نیست (share_channel → 404) — متن دعوت کپی میشود</div>
    </div>
    <button class="mini" id="ri-invite" style="width:100%;margin-top:8px">دعوت دوستان به اتاق</button>
    <button class="mini" id="ri-close" style="width:100%;margin-top:8px">بستن</button>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  const close = () => { bg.remove(); sh.remove(); };
  bg.onclick = close;
  document.getElementById("ri-close").onclick = close;
  document.getElementById("ri-copy").onclick = async () => {
    const txt = `اتاق «${S.roomTopic || code}» در کلابهاوس در جریان است — ${toFaDigits(ch0.length)} نفر`;
    try { await navigator.clipboard.writeText(txt); toast("متن دعوت کپی شد"); }
    catch (e) { toast("کپی نشد — مرورگر اجازه نداد"); }
  };
  const inv = document.getElementById("ri-invite");
  if (inv) inv.onclick = () => { close(); roomInviteSheet(code); };
  requestAnimationFrame(() => { sh.classList.add("show"); if (openShare) document.getElementById("ri-copy").focus(); });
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
    if (r.success !== false && r.error_message == null) { close(); toast("روی صحنه رفت — میکروفونت وصل شد"); refreshRoom(); }
    else { ab.disabled = false; toast(faSrvErr(r.error_message) || r.error_message || "رفتن به صحنه ثبت نشد"); }
  };
  requestAnimationFrame(() => sh.classList.add("show"));
}
/* ── ریاکشن شناور: ایموجی دادهٔ سرور (channel_emoji / گزینههای اتاق) از پایین بالا میرود و محو میشود ── */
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
    spawnFloatReaction(u.channel_emoji);
  });
  S._lastRx = seen;
}
/* ── انیمیشن ورود به اتاق: اشکال هندسی ظریف — صفر ایموجی ── */
function roomEnterFx() {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const host = document.createElement("div"); host.className = "room-enter-fx";
  const cols = ["var(--blue)", "var(--purple)", "var(--green)", "var(--orange)", "#FF2D55", "var(--label)"];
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
      b.onclick = async () => { const r = await api("emoji_reaction", { channel: code, emoji: e }); const ok = r.success !== false && r.error_message == null; if (ok) spawnFloatReaction(e); toast(ok ? "واکنش فرستاده شد" : (faSrvErr(r.error_message) || "واکنش فرستاده نشد")); };
      box.appendChild(b);
    });
  }
}
async function refreshRoom() {
  if (!S.roomCode || S._rrBusy) return;
  S._rrBusy = true;
  try { await refreshRoomInner(); } finally { S._rrBusy = false; }
}
async function refreshRoomInner() {
  if (!S.roomCode) return;
  const g = await api("get_channel", { channel: S.roomCode });
  if ((g.error_message || "").includes("Invalid channel") || (g.error_message || "").includes("Invalid request") || g.should_leave) {
    S.roomCode = ""; clearInterval(S.roomTimer);
    if (S.pingTimer) { clearInterval(S.pingTimer); S.pingTimer = null; }
    if (S.agora) { try { S.agora.leave(); } catch (e) {} }
    roomKeeperDisarm(); /* اتاق از دسترس خارج شد — نشست رسانهای و Wake Lock پاک شود */
    toast("اتاق دیگر در دسترس نیست — از خانه وارد اتاق تازه شو");
    return;
  }
  // پاسخ get_channel فیلدها را در سطح ریشه میدهد؛ گاهی channel آبجکت است گاهی کد رشته
  const c = (g.channel && Array.isArray(g.channel.users)) ? g.channel : g;
  if (Array.isArray(c.users)) { S.users = c.users; drawUsers(); trackIncomingReactions(c.users); }
  const ns = (c.users || []).filter(u => u.is_speaker || u.is_moderator).length;
  const nl = (c.users || []).length - ns;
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
  // شمارندهٔ کامنتها زنده حتی وقتی شیت بسته است — پولینگ واحد (E4): فید/شیت/رفرش همه روی کلید مشترک pollDue("lc") هستند
  if (!S._lcTimer && pollDue("lc", 3000)) api("get_channel_messages?channel=" + encodeURIComponent(S.roomCode)).then(r => {
    /* پراب ۱۷۹۷۵۹۰۰۰: سرور فقط ~۲۰ پیام آخر را میدهد ولی num_messages جمع واقعی است — شمارندهٔ واقعی، نه تعداد بلوک */
    const marr = r.messages || [];
    S.msgTotal = (typeof r.num_messages === "number") ? r.num_messages : null;
    S.msgCount = S.msgTotal || marr.length;
    const cnt = document.getElementById("lc-count");
    if (cnt) cnt.textContent = toFaDigits(S.msgCount) + " پیام";
    if (document.getElementById("lc-feed") && !loadLiveComments._busy) { renderLiveComments(marr, false); capNote("lc-cap", S.msgTotal, marr.length); }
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
    /* حالت میکروفون: بیصدا بودن گوینده فقط از پرچم واقعی is_muted سرور — آیکن میکروفون-خاموش روی آواتار */
    const micBadge = u.is_muted ? '<span class="umic" title="بیصدا"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M3 3l18 18"/></svg></span>' : "";
    return `<div class="user" data-uid="${u.user_id}">${avatarHtml(u, sz)}${micBadge}${u.channel_emoji ? `<span class="ureact">${u.channel_emoji}</span>` : ""}${roleBadge}${!isFollowedUser(u) ? `<button class="u-follow" data-fuid="${u.user_id}" title="دنبال کردن">+</button>` : ""}<div class="n">${esc(u.name || u.username)}</div></div>`;
  };
  spBox.innerHTML = sp.map(u => urow(u, 48)).join("") || `<div class="note">سخنرانی روی صحنه نیست</div>`;
  liBox.innerHTML = li.map(u => urow(u, 44)).join("") || `<div class="note">تماشاچیای نیست — اتاق تازه شروع شده</div>`;
  const liCnt = document.getElementById("li-count");
  if (liCnt) liCnt.textContent = toFaDigits(li.length) + " نفر";
  const liTgl = document.getElementById("li-tgl");
  if (liTgl && !liTgl.dataset.wired) {
    liTgl.dataset.wired = "1";
    liTgl.onclick = () => { liBox.classList.toggle("collapsed"); liTgl.classList.toggle("closed"); };
  }
  [...spBox.children, ...liBox.children].forEach(el => {
    const isSpkEl = sp.some(u => String(u.user_id) === String(el.dataset.uid));
    el.onclick = () => userSheet(el.dataset.uid);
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
      let lp;
      el.ontouchstart = el.onmousedown = () => { lp = setTimeout(async () => {
        if (!el.dataset.uid) return;
        const r = await api("mute_speaker", { channel: S.roomCode, user_id: Number(el.dataset.uid) });
        toast(r.success !== false && r.error_message == null ? "بی‌صدا شد" : (faSrvErr(r.error_message) || r.error_message || "بی‌صدا نشد — شاید این کاربر از اپ رسمی است")); }, 600); };
      el.ontouchend = el.onmouseup = () => clearTimeout(lp);
    }
  });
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
    if (!document.getElementById("lc-feed") || !S.roomCode || S.roomCode !== S._lcCode) { clearInterval(S._lcTimer); S._lcTimer = null; return; }
    if (window.Realtime && Realtime.isLive()) return; /* پیام لحظهای از PubNub میآید */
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
async function loadLiveComments(force) {
  const code = S.roomCode; const box = document.getElementById("lc-feed");
  if (!code || !box || loadLiveComments._busy) return;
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
    capNote("lc-cap", total, msgs.length);
    renderLiveComments(msgs, force);
  } catch (e) { /* خطای گذرا — فید با دادهٔ قبلی میماند و کاربر پیام فنی نمیبیند */ }
  finally { loadLiveComments._busy = false; }
}
function renderLiveComments(msgs, force) {
  const box = document.getElementById("lc-feed"); if (!box) return;
  const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
  if (force || !S._lcRendered) S._lcRendered = new Map();
  const seen = S._lcRendered;
  const keep = new Set(msgs.map(m => String(m.message_id || m.id)));
  /* حذف پیامهایی که واقعاً از سرور حذف شدهاند؛ پنجرهٔ آخرین ۵۰ پیام فقط فرو ریزی میشود، نه چرخهٔ حذف/افزودن */
  const shrink = msgs.length < 50 || msgs.length < (S._lcLen || 0);
  S._lcLen = msgs.length;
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
    if (seen.has(id)) return;
    const up = m.user_profile || {};
    const mine = String(up.user_id || "") === String(S.uid);
    const role = lcRoleOf(up.user_id);
    const u = { user_id: up.user_id, name: up.name, photo_url: up.photo_url };
    const el = document.createElement("div");
    el.className = "lc-row" + (mine ? " mine" : "") + (role ? " " + role : "");
    el.innerHTML = `${avatarHtml(u, 30)}
      <div class="lc-body"><div class="lc-name">${esc(up.name || "کاربر")}${role === "mod" ? `<span class="lc-badge">مدیر</span>` : (role === "spk" ? `<span class="lc-badge spk">روی صحنه</span>` : "")}</div>
      <div class="lc-text">${esc(m.message || m.text || "")}</div></div>
      ${mine || lcRoleOf(S.uid) === "mod" ? `<button class="lc-del" data-mid="${id}" title="${mine ? "حذف پیام من" : "حذف پیام بهعنوان مدیر"}">حذف</button>` : ""}`;
    el.classList.add("in");
    seen.set(id, el);
    frag.appendChild(el);
  });
  box.appendChild(frag);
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
    const r = await api("send_channel_message", { channel: code, message: t });
    const mi = document.getElementById("msg-in");
    if (r.success) { if (mi) mi.value = ""; loadMessages(); } else toast("ارسال نشد: " + (r.error_message || ""));
  };
  loadMessages();
}

/* اکتیوکردن MediaSession — کروم موبایل فقط وقتی نشست رسانهای فعال باشد صدا را در پسزمینه نگه میدارد */
function showAudioUnlockBtn() {
  /* دکمهٔ جدا حذف شد — رفع بلوک پخش از قرص صدا (mini-player) با دکمهٔ «اتصال دوباره» انجام میشود */
  S._audioDead = true;
  updateMiniPlayer();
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
    r = await api("get_channel_messages", { channel: code, backchannel: true }).catch(e => netFail(e, true));
    if (r.success === false) {
      r = await api("get_channel_messages", { channel: code, source: "backchannel" }).catch(e => netFail(e, true));
      if (r.success === false) toast("بکچنل بارگذاری نشد: " + (r.error_message || ""));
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
  const prevCount = S._lastMsgCount || 0;
  S._lastMsgCount = msgs.length;
  box.innerHTML = msgs.map(m => {
    const mine = (m.user_profile || {}).user_id === Number(S.uid);
    return `<div class="msg ${mine ? "mine" : ""}">
      <div class="who">${esc((m.user_profile || {}).name || "")}</div>
      ${esc(m.text || m.message || "")}
      ${mine ? `<button class="mdel btn sm" data-mid="${m.message_id || m.id}" style="background:none;color:inherit;padding:2px 6px;margin:0">حذف</button>` : ""}
    </div>`;
  }).join("");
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
  box.innerHTML = `<div class="note">—</div>`;
  let r;
  try { r = await api("get_channel_user_poll", { channel: code }); }
  catch (e) { if (box.isConnected) box.innerHTML = `<div class="note">نظرسنجی فعالی نیست</div>`; return; }
  if (!box.isConnected) return;
  const q = r.poll || r.question || (r.polls || [])[0];
  if (!q) {
    box.innerHTML = r.success === false
      ? `<div class="note">نظرسنجی فعالی نیست</div>`
      : `<div class="empty-mini"><div class="e"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h7"/></svg></div><div class="s">نظرسنجی فعالی نیست — میزبان میسازد</div></div>`;
    return;
  }
  const opts = q.options || [];
  if (!opts.length) { box.innerHTML = `<div class="note">نظرسنجی فعالی نیست</div>`; return; }
  const myVote = (q.my_vote ?? q.voted_option_index ?? (q.vote || {}).option_index);
  const total = opts.reduce((a, o) => a + (Number(o.vote_count ?? o.count ?? o.votes ?? 0) || 0), 0);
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
    if (hb.isConnected) hb.innerHTML = `<div class="note">خواندن صف دستها ناموفق بود — ${esc(faSrvErr(r.error_message) || "کمی بعد دوباره")}</div>`;
    return;
  }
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
    <button class="mini" id="ms-close" style="width:100%;margin-top:8px">بستن</button>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  bg.onclick = () => { bg.remove(); sh.remove(); };
  document.getElementById("ms-close").onclick = () => { bg.remove(); sh.remove(); };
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
async function userSheet(uid) {
  const r = await api("get_profile", { user_id: Number(uid) });
  const up = r.user_profile || {};
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet";
  const rid = "react-grid-" + Date.now();
  const um = userAudioMuted(uid);
  sh.innerHTML = `<div class="opt" id="us-prof">نمایهٔ ${esc(up.name || uid)}</div><div class="opt" id="us-follow">دنبال کردن</div><div class="opt" id="us-wave">ویو بفرست</div>${S.roomCode ? `<div class="opt" id="us-locmute">${um ? "وصل کردن صدای این کاربر (محلی)" : "قطع صدای این کاربر (محلی)"}</div>` : ""}${(S.roomCode && S.isRoomMod) ? `<div class="opt" id="us-mod">بیصدا کردن بهعنوان مدیر</div>` : ""}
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
  document.getElementById("us-follow").onclick = async () => { const v = await api("follow", { user_id: Number(uid) }); toast(v.success ? "دنبال شد" : "ناموفق"); bg.click(); };
  document.getElementById("us-wave").onclick = async () => { /* بدنهٔ واقعی پرابشده: {to_user_profile_id, wave_id, source} */ const v = await api("send_wave", { to_user_profile_id: Number(uid), wave_id: "👋", source: 19 }); toast(v.success !== false && v.error_message == null ? "ویو فرستاده شد" : (faSrvErr(v.error_message) || "ویو فرستاده نشد")); bg.click(); };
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
/* میکروفون خود گوینده — جدا از میوت صدای اتاق؛ فقط با ترک واقعی منتشرشده */
async function setMicMuted(m) {
  const t = S._micTrack;
  if (!t || typeof t.setEnabled !== "function") { toast("میکروفون هنوز وصل نیست — اتصال صدا را چک کن"); return; }
  try { await t.setEnabled(!m); } catch (e) { toast("تغییر وضعیت میک ثبت نشد — " + ((e && e.message) || "ناموفق")); return; }
  S._micMuted = m;
  const b = document.getElementById("b-mic");
  if (b) { b.classList.toggle("rd-off", !!m); b.classList.toggle("rd-dim", !!m); b.setAttribute("aria-label", m ? "وصل کردن میکروفون" : "خاموش کردن میکروفون"); }
  updateRoomStat();
  toast(m ? "میکروفونت خاموش شد — شنوندهها صدایت را نمیشنوند" : "میکروفونت وصل شد");
}
/* حجم صدای اتاق: مقدار ۰..۱۰۰ — روی ترکهای ریموت آگورا (۰..۱۰) و المان پسزمینه (۰..۱) */
function setRoomVolume(v) {
  S._roomVol = Math.max(0, Math.min(100, Number(v) || 0));
  try { if (S._bgAudio) S._bgAudio.volume = S._roomVol / 100; } catch (e) {}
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
function hookRemoteAudio(user, tag) {
  /* گارد typeof: user یا audioTrack نبود/غیرمنتظره بود — بی‌صدا رد شو، نه کرش */
  if (!user || typeof user.audioTrack === "undefined" || !user.audioTrack) { diagDraw(tag + "AGORA: ترک صوتی کاربر موجود نیست — نادیده"); return false; }
  const t = user.audioTrack;
  const uidKey = String(user && user.uid);
  if (!t || typeof t.getMediaStreamTrack !== "function") { diagDraw(tag + "AGORA: ترک صدا هنوز آماده نیست — نادیده"); return false; }
  if (S._audioAttached && S._audioAttached.has(uidKey) && S._bgAudio && S._bgStream && S._bgStream.getAudioTracks().length > 0) return false; /* همین uid قبلاً attach شده */
  S._audioAttached = S._audioAttached || new Set();
  S._audioAttached.add(uidKey);
  try { t.play(); } catch (e) { diagDraw(tag + "AGORA: play نشد — انتظار لمس"); }
  try {
    if (!S._bgAudio) { S._bgAudio = document.createElement("audio"); S._bgAudio.autoplay = true; S._bgAudio.playsInline = true; S._bgAudio.setAttribute("playsinline", ""); document.body.appendChild(S._bgAudio); S._bgStream = new MediaStream(); S._bgAudio.srcObject = S._bgStream; }
    const mst = t.getMediaStreamTrack();
    if (!S._bgStream.getAudioTracks().some(x => x.id === mst.id)) S._bgStream.addTrack(mst);
    S._bgAudio.play().then(() => {
      try { mediaSessionArm(); roomKeeperArm(S.roomTopic, S.roomHouse || ""); } catch (e) {}
    }).catch(() => { S._blockedAudio = S._blockedAudio || []; S._blockedAudio.push(t); showAudioUnlockBtn(); });
  } catch (e) { diagDraw(tag + "BGAUDIO: " + e.message); }
  if (!t.isPlaying) {
    S._blockedAudio = S._blockedAudio || [];
    S._blockedAudio.push(t);
    showAudioUnlockBtn();
  } else if (S._actx) {
    // اگر وبادیو فعال است ترکهای تازه را هم مسیر کن
    try { S._actx.createMediaStreamSource(new MediaStream([t.getMediaStreamTrack()])).connect(S._actx.destination); } catch (e) {}
  }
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
async function joinAudio(code, token, manual) {
  try {
    if (!S.uid) { toast("user_id ندارد — اول پروفایل را باز کن"); return; }
    /* گارد ورود دوم: فقط وقتی return کن که اتصال زنده و استریم صوتی هم واقعاً کاشتهشده باشد؛
       در غیر این صورت ادامه بده — پس از خروج/ورود دوم، ترکها دوباره attach میشوند */
    const bgAlive = !!(S._bgAudio && S._bgStream && S._bgStream.getAudioTracks().length > 0);
    if (S.agora && (S.agora.connectionState === "CONNECTED" || S.agora.connectionState === "CONNECTING") && S.roomCode === code && bgAlive) { if (manual) toast("صدا همین حالا وصل است"); return; }
    if (!S.agora) {
      /* آگورا تنبل: SDK (~1MB) فقط با اولین ورود به اتاق لود میشود، نه در boot */
      if (!window.AgoraRTC) {
        await new Promise((res, rej) => {
          const s = document.createElement("script");
          s.src = "https://download.agora.io/sdk/release/AgoraRTC_N-4.20.0.js";
          s.onload = res; s.onerror = () => rej(new Error("لود کتابخانهٔ صدا ناموفق بود"));
          document.head.appendChild(s);
        });
      }
      S.agora = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
    }
    try { await S.agora.leave(); } catch (e) {}
    /* نقش آگورا بر اساس نقش واقعی در اتاق: گویندهٔ واقعی = host (میک قابل publish) — شنونده = audience */
    await S.agora.setClientRole(S._isSpeaker ? "host" : "audience");
    S._audioAttached = new Set();
    S.agora.on("user-published", async (user, media) => {
      await S.agora.subscribe(user, media);
      applyTrackMute(user, media);
      if (media === "audio") hookRemoteAudio(user, "");
      else diagDraw("AGORA: صدای کاربر " + user.uid + " وصل شد");
    });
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
      await safeJoin(S.agora, "938de3e8055e42b281bb8c6f69c21f78", code, token, Number(S.uid) || 0);
    } catch (te) {
      diagDraw("AGORA: join با توکن شکست (" + te.message + ") — تلاش بدون توکن");
      try { await S.agora.leave(); } catch (e) {}
      await new Promise(r => setTimeout(r, 150));
      await safeJoin(S.agora, "938de3e8055e42b281bb8c6f69c21f78", code, null, Number(S.uid) || 0);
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
      try {
        if (!S._micTrack) S._micTrack = await AgoraRTC.createMicrophoneAudioTrack();
        await S.agora.publish([S._micTrack]);
        S._micPublished = true;
        S._micMuted = false;
        capSelfCheck(); /* اگر زیرنویس صدای من روشن است، با میک واقعی شروع کن */
        const mb = document.getElementById("b-mic");
        if (mb) mb.classList.remove("rd-dim");
        diagDraw("AGORA: میکروفون منتشر شد");
      } catch (me) {
        diagDraw("AGORA: publish میک شکست — " + me.message);
        toast("اجازهٔ میکروفون داده نشد — صدایت به اتاق نمیرسد؛ از تنظیمات مرورگر اجازه بده");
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
            await S.agora.subscribe(user, media);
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
      const tok = j.token || "";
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
      + `<div class="ad-hint">هر ردیف سبز یعنی سالم، قرمز یعنی مشکل همینجاست</div>`;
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
    if (!au.length) {
      push("۸. نتیجه", "هیچ صدایی در کانال جاری نیست — یا کانال اشتباه است یا کسی صحبت نمیکند؛ با اپ رسمی داخل همان اتاق چک کن", false); draw();
      return;
    }
    // 8) play
    let anyPlay = false;
    au.forEach(u => { try { u.audioTrack.play(); } catch (e) {} if (u.audioTrack.isPlaying) anyPlay = true; });
    push("۸. پخش ", anyPlay ? "روشن است" : "بلوک است — دکمهٔ رفع پایین را لمس کن", anyPlay); draw();
    if (!anyPlay) { S._blockedAudio = au.map(u => u.audioTrack); showAudioUnlockBtn(); }
    // 9) سطح صدا ۵ ثانیه
    let maxv = 0;
    for (let i = 0; i < 10; i++) {
      au.forEach(u => { const l = u.audioTrack.getVolumeLevel ? u.audioTrack.getVolumeLevel() : 0; if (l > maxv) maxv = l; });
      document.getElementById("ad-run").textContent = "اندازهگیری " + (9 - i) + "…";
      await new Promise(r => setTimeout(r, 500));
    }
    document.getElementById("ad-run").textContent = "اجرای کامل";
    push("۹. سطح صدای دریافتی (۵ ثانیه)", Math.round(maxv * 100) + " درصد" + (maxv > 0.01 ? " — صدا از سرور میرسد!" : " — سکوت از کانال"), maxv > 0.01); draw();
    if (maxv > 0.01 && anyPlay) push("۱۰. نتیجهٔ نهایی", "همهچیز سالم است — اگر هنوز نمیشنوی: ولوم مدیا گوشی (دکمهٔ ولوم حین پخش) یا هدست بلوتوث را چک کن", true);
    else if (maxv > 0.01) push("۱۰. نتیجهٔ نهایی", "صدا میرسد ولی پخش بلوک است — پیل آبی را لمس کن", false);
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
      : "شمارش زندهٔ رأی تماشاچیها — رأی دادن فقط از شنوندهها پذیرفته میشود.")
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
function dbtVoteInit() {
  const tgl = document.getElementById("dv-tgl"), body = document.getElementById("dv-body");
  if (tgl && body) tgl.onclick = () => {
    const open = body.style.display === "none";
    body.style.display = open ? "block" : "none";
    tgl.classList.toggle("open", open);
    if (open) dbtVoteRefresh();
  };
  dbtVoteRefresh();
  if (S._voteTimer) clearInterval(S._voteTimer);
  S._voteTimer = setInterval(() => { const b = document.getElementById("dv-body"); if (b && b.style.display !== "none" && pollDue("vote", 5000)) dbtVoteRefresh(); }, 5000);
}
function dbtVoteStopAll() { if (S._voteTimer) { clearInterval(S._voteTimer); S._voteTimer = null; } }
function dbtLogLoad() {
  const box = document.getElementById("dlog-list"); if (!box || !S.roomCode) return;
  fetch("/debate/log?channel=" + encodeURIComponent(S.roomCode), { headers: dbtVoteHeaders() })
    .then(r => r.json()).then(r => {
      const lines = (r && r.lines) || [];
      if (!box.isConnected) return;
      box.innerHTML = lines.length
        ? lines.slice(-30).reverse().map(l => `<div class="dbt-li">سخنران ${esc(l.name || "—")} — ${dbtFaDur(l.dur_s || 0)}${l.by === "auto" ? " (سقف)" : ""}</div>`).join("")
        : `<div class="note">هنوز نوبتی ثبت نشده — وقتی مدیر «پایان نوبت» بزند، همینجا میآید.</div>`;
    })
    .catch(() => { if (box.isConnected) box.innerHTML = `<div class="note">خواندن لاگ نوبتها ناموفق بود — دوباره باز کن.</div>`; });
}
function dbtLogInit() {
  const tgl = document.getElementById("dlog-tgl"), body = document.getElementById("dlog-body");
  if (tgl && body) tgl.onclick = () => {
    const open = body.style.display === "none";
    body.style.display = open ? "block" : "none";
    tgl.classList.toggle("open", open);
    if (open) dbtLogLoad();
  };
}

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
    const av = p.photo ? `<img class="cap-u-av" src="${esc(p.photo)}" alt="" onerror="this.style.display='none'">` : `<span class="cap-u-av cap-u-ph">${esc((p.name || "?").slice(0, 1))}</span>`;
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
    const av = who.photo ? `<img class="cap-av" src="${esc(who.photo)}" alt="" onerror="this.style.display='none'">` : `<span class="cap-av cap-av-ph">${esc((l.name || "?").slice(0, 1))}</span>`;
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
