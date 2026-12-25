/* ── roommod.js — پنل مدیر اتاق پرشین کلاب (موج دوم پاریتی، R2) ──
   مالکیت: همهٔ ابزارهای مدیر اتاق فقط همین ماژول. app.js فقط دو نقطهٔ اتصال دارد.
   شاهد زندهٔ curl (۱۴۰۵/۱۲/۱۸، توکن ایجنت منقضی → 401 یعنی endpoint سمت upstream موجود است):
     make_moderator / block_from_channel / enable_channel_messages / disable_channel_messages /
     invite_to_existing_channel → 401 {"detail":"Invalid token."}   ← زنده، فعال
     report_incident / share_channel → 404                          ← در این گِیت مرده، غیرفعال صادقانه
   این ماژول با realtime.js کاری ندارد — فقط درخواستهای یکبارهٔ POST. پنل فقط برای مدیر واقعی. */
(function () {
  "use strict";

  const LIVE = {
    make_moderator: true, block_from_channel: true,
    enable_channel_messages: true, disable_channel_messages: true,
    invite_to_existing_channel: true,
    report_incident: false, share_channel: false, /* curl زنده → 404 */
  };
  const DEAD_MSG = "در نسخهٔ فعلی سرور کلابهاوس در دسترس نیست (404)";

  function apiWrap(ep, body) {
    return api(ep, body).catch(e => ({ success: false, error_message: (e && e.message) || "ناموفق" }));
  }

  function sheet(html, cls) {
    const bg = document.createElement("div"); bg.className = "sheet-bg";
    const sh = document.createElement("div"); sh.className = "sheet rm-sheet" + (cls ? " " + cls : "");
    sh.innerHTML = `<div class="rm-head"><div class="sheet-handle"></div><button class="rm-x" id="rm-x" aria-label="بستن">✕</button></div>` + html;
    document.body.appendChild(bg); document.body.appendChild(sh);
    const close = () => { bg.remove(); sh.remove(); };
    bg.onclick = close;
    return { bg, sh, close };
  }

  function ico(svg) { return `<span class="rm-ico">${svg}</span>`; }
  const I = {
    star: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z"/></svg>',
    block: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M5.5 5.5l13 13"/></svg>',
    flag: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4"/><path d="M5 4h11l-2 3 2 3H5"/></svg>',
    chat: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z"/></svg>',
    chatOff: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z"/><path d="M3 3l18 18"/></svg>',
    invite: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 8l9 6 9-6"/></svg>',
    share: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="6" r="2.5"/><circle cx="17" cy="18" r="2.5"/><path d="M8.2 10.8l6.6-3.6M8.2 13.2l6.6 3.6"/></svg>',
    link: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 1 0-5.7-5.7l-1.2 1.2"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 1 0 5.7 5.7l1.2-1.2"/></svg>',
  };

  function row(id, icon, title, sub, opts) {
    const o = opts || {};
    const dead = o.dead === true;
    const danger = o.danger === true;
    return `<div class="rm-row ${dead ? "rm-dead" : ""} ${danger ? "rm-danger" : ""}" id="${id}" ${dead ? `title="${DEAD_MSG}"` : ""}>
      ${ico(icon)}
      <div class="rm-txt"><div class="rm-t">${title}</div>
      ${sub ? `<div class="rm-sub">${sub}</div>` : ""}</div>
      <span class="rm-chev" aria-hidden="true">‹</span>
    </div>`;
  }

  /* ── انتخاب کاربر با فیلتر زنده — کاربران واقعی پاسخ join_channel ── */
  function pickUser(title, users, onPick, opts) {
    const o = opts || {};
    const list = (users || []).filter(u => String(u.user_id) !== String(S.uid));
    const s = sheet(`<div class="sheet-title">${title}</div>
      <input id="rm-uf" placeholder="فیلتر نام یا یوزرنیم…" style="width:100%">
      <div class="rinv-list" id="rm-ul"></div>
      <button class="mini" id="rm-u-close" style="width:100%;margin-top:10px">بستن</button>`);
    document.getElementById("rm-u-close").onclick = s.close;
    const box = document.getElementById("rm-ul");
    const render = (q) => {
      const qq = String(q || "").trim().toLowerCase();
      const rows = list.filter(u => !qq || String(u.name || "").toLowerCase().includes(qq) || String(u.username || "").toLowerCase().includes(qq));
            if (!list.length) { box.innerHTML = `<div class="rm-empty"><b>هنوز کسی در اتاق نیست</b><div>وقتی شنوندهها بیایند، همینجا برای ارتقا یا بلاک انتخابشان میکنی.</div></div>`; return; }
      box.innerHTML = rows.length ? rows.map(u => {
        const nm = esc(u.name || u.username || u.user_id);
        return `<div class="rm-row rm-person" data-uid="${esc(String(u.user_id))}">
          ${avatarHtml(u, 36)}
          <div class="rm-txt"><div class="rm-t">${nm}</div>
          ${u.username ? `<div class="rm-sub">@${esc(u.username)}</div>` : ""}</div>
          <span class="rm-chev" aria-hidden="true">‹</span></div>`;
      }).join("") : `<div class="note">کسی با این نام در اتاق نیست</div>`;
      box.querySelectorAll(".rm-person").forEach(el => {
        el.onclick = () => { onPick(el.dataset.uid, el.querySelector(".rm-t").textContent.trim()); s.close(); };
      });
    };
    render("");
    document.getElementById("rm-uf").oninput = (e) => render(e.target.value);
  }

  /* وضعیت عملیات داخل پنل: ستون «در حال ثبت…» بعد نتیجه + توست فارسی */
  async function callUserTool(ep, label, uid, statusEl) {
    if (LIVE[ep] === false) { toast(label + " در دسترس نیست — " + DEAD_MSG); return; }
    if (statusEl) { statusEl.textContent = "در حال ثبت " + label + "…"; statusEl.className = "rm-status rm-busy"; }
    const body = { channel: S.roomCode, channel_id: S.roomChannelId, user_id: Number(toEnDigits(uid)) };
    const r = await apiWrap(ep, body);
    if (r.success !== false && r.error_message == null) {
      toast(label + " — ثبت شد");
      if (statusEl) { statusEl.textContent = "✓ " + label + " ثبت شد"; statusEl.className = "rm-status rm-ok"; }
      if (typeof refreshRoom === "function") { try { refreshRoom(); } catch (e) {} }
    } else {
      const m = faSrvErr(r.error_message) || r.error_message || "ناموفق";
      toast(label + " ثبت نشد: " + m);
      if (statusEl) { statusEl.textContent = label + " ثبت نشد: " + m; statusEl.className = "rm-status rm-err"; }
    }
    return r;
  }

  /* ── دعوت به اتاق: دوستان + گویندههای اخیر، دعوت با invite_to_existing_channel ── */
  async function inviteSheet(code) {
    const s = sheet(`<div class="sheet-title">دعوت به اتاق</div>
      <div class="rm-hint">از دوستان و گویندههای اخیر انتخاب کن</div>
      <input id="rm-if" placeholder="فیلتر نام…" style="width:100%">
      <div class="rinv-list" id="rm-iv"><div class="sk" style="height:56px"></div><div class="sk" style="height:56px"></div></div>
      <div class="rm-status" id="rm-iv-status"></div>
      <button class="mini" id="rm-iv-close" style="width:100%;margin-top:10px">بستن</button>`);
    document.getElementById("rm-iv-close").onclick = s.close;
    const box = document.getElementById("rm-iv");
    const stat = document.getElementById("rm-iv-status");
    const seen = new Set(); const rows = [];
    stat.textContent = "در حال دریافت آشناها…"; stat.className = "rm-status rm-busy";
    const [fr, rc] = await Promise.all([
      apiWrap("get_followers", { user_id: Number(toEnDigits(S.uid)), page_size: 20, page: 1 }),
      api("get_recent_channels_speakers?page_size=30", null, { quiet: true }).catch(e => ({ success: false })),
    ]);
    (fr.followers || fr.users || []).forEach(u => { if (!seen.has(String(u.user_id))) { seen.add(String(u.user_id)); rows.push({ u, src: "دوست" }); } });
    (rc.recent_channels || []).forEach(ch => (ch.speakers || []).forEach(u => { if (!seen.has(String(u.user_id))) { seen.add(String(u.user_id)); rows.push({ u, src: "گویندهٔ اخیر" }); } }));
    if (!rows.length) {
      stat.textContent = "";
      stat.className = "rm-status";
      box.innerHTML = `<div class="rm-empty"><b>فعلاً کسی برای دعوت نداری</b><div>دوستانت بعد از فالو شدن و گویندههای اتاقهای اخیر همینجا ظاهر میشوند. فعلاً از «کپی لینک اتاق» لینک را بفرست؛ دفعههای بعدی «کپی لینک اتاق» بفرست.</div></div>`;
    } else {
      stat.textContent = toFaDigits(rows.length) + " نفر برای دعوت";
      stat.className = "rm-status";
    }
    const render = (q) => {
      const qq = String(q || "").trim().toLowerCase();
      const list = rows.filter(r => !qq || String(r.u.name || "").toLowerCase().includes(qq) || String(r.u.username || "").toLowerCase().includes(qq));
      box.innerHTML = list.length ? list.slice(0, 40).map(r => {
        const nm = esc(r.u.name || r.u.username || r.u.user_id);
        return `<div class="rm-row rm-person" data-uid="${esc(String(r.u.user_id))}">
          <span class="rm-av">${esc(nm.trim().slice(0, 1))}</span>
          <div class="rm-txt"><div class="rm-t">${nm}</div><div class="rm-sub">@${esc(r.u.username || "")} · ${r.src}</div></div>
          <span class="rm-chev" aria-hidden="true">‹</span></div>`;
      }).join("") : `<div class="note">کسی با این نام پیدا نشد</div>`;
      box.querySelectorAll(".rm-person").forEach(el => {
        el.onclick = async () => {
          const uid = el.dataset.uid;
          el.style.opacity = ".5";
          stat.textContent = "در حال ثبت دعوت…"; stat.className = "rm-status rm-busy";
          const r2 = await apiWrap("invite_to_existing_channel", { channel: code, user_id: Number(toEnDigits(uid)) });
          if (r2.success !== false && r2.error_message == null) { toast("دعوت به اتاق ثبت شد"); stat.textContent = "✓ دعوت ثبت شد"; stat.className = "rm-status rm-ok"; el.remove(); }
          else { const m = faSrvErr(r2.error_message) || r2.error_message || "ناموفق"; toast("دعوت ثبت نشد: " + m); stat.textContent = "دعوت ثبت نشد: " + m; stat.className = "rm-status rm-err"; el.style.opacity = ""; }
        };
      });
    };
    render("");
    document.getElementById("rm-if").oninput = (e) => render(e.target.value);
  }

  /* ── مودال ورودی متن iOS (جایگزین prompt خام — قانون UI) ── */
  function rmInput(title, placeholder, onSave) {
    const s = sheet(`<div class="sheet-title">${title}</div>
      <input id="rm-in" placeholder="${placeholder}" style="width:100%">
      <div class="rm-status" id="rm-in-status"></div>
      <div style="display:flex;gap:8px;margin-top:8px"><button class="btn primary sm" id="rm-in-ok" style="flex:1">ثبت</button><button class="mini" id="rm-in-no" style="flex:1">انصراف</button></div>`);
    document.getElementById("rm-in-no").onclick = s.close;
    document.getElementById("rm-in-ok").onclick = async () => {
      const v = (document.getElementById("rm-in").value || "").trim();
      if (!v) { toast("متن خالی است"); return; }
      const okb = document.getElementById("rm-in-ok"); okb.disabled = true;
      const r = await onSave(v);
      okb.disabled = false;
      if (r !== false) s.close();
    };
    setTimeout(() => { const el = document.getElementById("rm-in"); if (el) el.focus(); }, 60);
  }

  function rmConfirm(title, hint, yesLabel, onYes) {
    const bg = document.createElement("div"); bg.className = "sheet-bg";
    const sh = document.createElement("div"); sh.className = "sheet rm-sheet";
    sh.innerHTML = `<div class="sheet-title">${title}</div>
      <div class="rm-hint">${hint}</div>
      <div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm rm-btn-danger" id="rm-c-yes" style="flex:1">${yesLabel}</button><button class="mini" id="rm-c-no" style="flex:1">انصراف</button></div>`;
    document.body.appendChild(bg); document.body.appendChild(sh);
    const cl = () => { bg.remove(); sh.remove(); };
    bg.onclick = cl;
    document.getElementById("rm-c-no").onclick = cl;
    document.getElementById("rm-c-yes").onclick = async () => { document.getElementById("rm-c-yes").disabled = true; await onYes(); cl(); };
  }

  /* عملیات عمومی اتاق (بدون کاربر هدف) — نتیجه با ستون وضعیت + توست فارسی */
  async function callRoomTool(ep, label, body, statusEl) {
    if (statusEl) { statusEl.textContent = "در حال ثبت " + label + "…"; statusEl.className = "rm-status rm-busy"; }
    const r = await apiWrap(ep, body || { channel: S.roomCode, channel_id: S.roomChannelId });
    const ok = r.success !== false && r.error_message == null;
    const m = ok ? "✓ " + label + " ثبت شد" : label + " ثبت نشد: " + (faSrvErr(r.error_message) || r.error_message || "ناموفق");
    toast(m);
    if (statusEl) { statusEl.textContent = m; statusEl.className = "rm-status " + (ok ? "rm-ok" : "rm-err"); }
    return r;
  }

  /* ── پنل اصلی — فقط برای مدیر واقعی اتاق ── */
  function open() {
    const code = S.roomCode;
    if (!code) return;
    if (!S.isRoomMod) { toast("ابزار مدیر فقط برای مدیر اتاق فعال است"); return; }
    const channelId = S.roomChannelId;
    const link = roomLink(code);
    const s = sheet(`<div class="sheet-title">ابزار مدیر اتاق</div>
      <div class="rm-hint">${esc(S.roomTopic || code)}</div>
      <div class="rm-sec">دسترسی سریع — یک لمس</div>
      <div class="rm-quick">
        <button class="rm-q" id="rm-q-promote">${I.star}<span>ارتقا به مدیر</span></button>
        <button class="rm-q rm-q-danger" id="rm-q-block">${I.block}<span>بلاک کاربر</span></button>
        <button class="rm-q" id="rm-q-chatoff">${I.chatOff}<span>قطع چت</span></button>
        <button class="rm-q" id="rm-q-invite">${I.invite}<span>دعوت به اتاق</span></button>
      </div>
      <div class="rm-sec">مدیریت کاربران</div>
      ${row("rm-promote", I.star, "ارتقای کاربر به مدیر", "از کاربران همین اتاق انتخاب میشود")}
      ${row("rm-block", I.block, "بلاک کردن کاربر از اتاق", "با مودال تأیید", { danger: true })}
      ${row("rm-report", I.flag, "گزارش مورد (incident)", "— " + DEAD_MSG, { dead: true })}
      <div class="rm-sec">کنترل اتاق</div>
      ${row("rm-poll", I.chat, "ساخت نظرسنجی اتاق", "سوال (حداقل ۵ نویسه) + ۲ تا ۴ گزینه")}
      ${row("rm-chat-on", I.chat, "روشن کردن چت اتاق", "کامنتهای اتاق دوباره باز میشود")}
      ${row("rm-chat-off", I.chatOff, "قطع چت کل اتاق", "کامنتها تا اطلاع بعدی بسته میشوند")}
      ${row("rm-stage", I.chat, "حالت صحنه (دستبلندی)", "باز / فقط با دعوت مدیر / درخواست")}
      ${row("rm-games", I.chat, "بازی داخل اتاق", "Trivia محلی بین گویندهها — endpoint بازی در APK نیست")}
      ${row("rm-battle", I.block, "جنگ (مچآپ گویندهها)", "دو گویندهٔ روبهرو + رأی حاضرین — محلی")}
      ${row("rm-stats", I.chat, "آمار شنوندهها", "زمان حضور و تعداد ورود هر شنونده — از snapshotهای get_channel")}
      ${row("rm-title", I.star, "تغییر عنوان اتاق", "با مودال ورودی، نه prompt")}
      ${row("rm-priv", I.block, "خصوصی / عمومی کردن اتاق", "دو گزینه جدا")}
      ${row("rm-muteall", I.block, "بیصدا کردن همه", "با مودال تأیید", { danger: true })}
      ${row("rm-become", I.star, "رفتن به صحنه", "برای خود مدیر")}
      ${row("rm-game", I.chat, "رد کردن نوبت به گویندهٔ بعد", "channel_advance_game")}
      ${row("rm-clips", I.chatOff, "خاموش کردن کلیپها", "disable_channel_clips")}
      ${row("rm-replayoff", I.chatOff, "حذف بازپخش اتاق", "disable_replay")}
      <div class="rm-sec">لینکها و بنر</div>
      ${row("rm-copy", I.link, "کپی لینک اتاق", esc(link))}
      ${row("rm-perm", I.link, "ساخت لینک دائمی اتاق", "create_permalink — لینک کپی میشود")}
      ${row("rm-linkadd", I.link, "افزودن لینک به اتاق", "با مودال ورودی")}
      ${row("rm-linkrm", I.link, "برداشتن لینک اتاق", "remove_channel_link")}
      ${row("rm-checklink", I.link, "بررسی لینک اتاق", "وضعیت لینک فعلی")}
      ${row("rm-banner", I.flag, "ثبت بنر اتاق", "با مودال ورودی")}
      <div class="rm-sec">مدیریت کاربران (انتخاب از فهرست اتاق)</div>
      ${row("rm-uninvite", I.invite, "لغو دعوت گوینده", "از کاربران همین اتاق انتخاب میشود")}
      ${row("rm-remove", I.block, "برداشتن عضو از اتاق", "با مودال تأیید", { danger: true })}
      <div class="rm-sec">گزارشها</div>
      ${row("rm-replayers", I.invite, "بازپخشکنندههای اتاق", "فهرست و تعداد")}
      <div class="rm-sec">دعوت و اشتراکگذاری</div>
      ${row("rm-invite", I.invite, "دعوت کاربر به این اتاق", "از دوستان و گویندههای اخیر")}
      ${row("rm-share", I.share, "اشتراکگذاری سروری اتاق", "— " + DEAD_MSG, { dead: true })}
      <div class="rm-status" id="rm-status"></div>
      <button class="mini" id="rm-close" style="width:100%;margin-top:10px">بستن</button>`);

    const stat = () => document.getElementById("rm-status");
    document.getElementById("rm-x").onclick = s.close;
    document.getElementById("rm-close").onclick = s.close;
    document.getElementById("rm-report").onclick = () => toast("گزارش مورد در دسترس نیست — " + DEAD_MSG);
    document.getElementById("rm-share").onclick = () => toast("اشتراکگذاری سروری در دسترس نیست (" + DEAD_MSG + ") — لینک اتاق را کپی کن");
    document.getElementById("rm-copy").onclick = async () => {
      try { navigator.clipboard.writeText(link); toast("لینک اتاق کپی شد — برای اشتراکگذاری بفرست"); const st = stat(); if (st) { st.textContent = "✓ لینک کپی شد"; st.className = "rm-status rm-ok"; } }
      catch (e) { toast(link); }
    };
    document.getElementById("rm-poll").onclick = () => { s.close(); openPollForm(code); };
    document.getElementById("rm-invite").onclick = () => { s.close(); inviteSheet(code); };
    /* ── گزینههای ادغامشده از modSheet قدیمی — همه بدون prompt و بدون ورود شناسهٔ عددی ── */
    document.getElementById("rm-stage").onclick = () => {
      s.close();
      const s2 = sheet(`<div class="sheet-title">حالت صحنه (دستبلندی)</div>
        <div class="opt" id="rm-hs-0">دستبلندی باز — همه میتوانند دست بدهند</div>
        <div class="opt" id="rm-hs-1">فقط با دعوت مدیر</div>
        <div class="opt" id="rm-hs-2">درخواست — مدیر تأیید میکند</div>
        <div class="rm-status" id="rm-hs-status"></div>
        <button class="mini" id="rm-hs-close" style="width:100%;margin-top:8px">بستن</button>`);
      document.getElementById("rm-hs-close").onclick = s2.close;
      [0, 1, 2].forEach(v => {
        document.getElementById("rm-hs-" + v).onclick = () =>
          callRoomTool("update_handraise_queue_setting", ["حالت باز", "فقط با دعوت مدیر", "حالت درخواست"][v], { channel: code, handraise_queue_setting: v }, document.getElementById("rm-hs-status"));
      });
    };
    document.getElementById("rm-title").onclick = () => {
      s.close();
      rmInput("تغییر عنوان اتاق", "عنوان تازهٔ اتاق…", async (t) => {
        const r = await callRoomTool("set_channel_title", "تغییر عنوان", { title: t, channel: code }, null);
        if (r.success !== false && r.error_message == null) { S.roomTopic = t; const tb = document.querySelector(".topbar span"); if (tb) tb.textContent = t; }
        return true;
      });
    };
    document.getElementById("rm-priv").onclick = () => {
      s.close();
      const s2 = sheet(`<div class="sheet-title">خصوصی / عمومی کردن اتاق</div>
        <div class="opt" id="rm-vp">خصوصی کردن اتاق</div><div class="opt" id="rm-vu">عمومی کردن اتاق</div>
        <div class="rm-status" id="rm-v-status"></div>
        <button class="mini" id="rm-v-close" style="width:100%;margin-top:8px">بستن</button>`);
      document.getElementById("rm-v-close").onclick = s2.close;
      document.getElementById("rm-vp").onclick = () => callRoomTool("make_channel_private", "خصوصی کردن", { channel: code, channel_id: channelId }, document.getElementById("rm-v-status"));
      document.getElementById("rm-vu").onclick = () => callRoomTool("make_channel_public", "عمومی کردن", { channel: code, channel_id: channelId }, document.getElementById("rm-v-status"));
    };
    document.getElementById("rm-muteall").onclick = () => {
      s.close();
      rmConfirm("بیصدا کردن همه", "صدای همهٔ گویندههای اتاق خاموش میشود — با فاصلهٔ ۱.۵ ثانیه بین هر درخواست (ضد 429). مطمئنی؟", "بله، همه بیصدا", async () => {
        /* مسیر واقعی سرور: حلقهٔ mute_speaker روی هر گوینده — اندپوینت mute_all وجود ندارد */
        const others = (S.users || []).filter(u => String(u.user_id) !== String(S.uid) && (u.is_speaker || u.is_moderator || u.is_mod) && !u.is_muted);
        if (!others.length) { toast("گویندهٔ بیصداشدنی روی صحنه نیست"); return; }
        toast("بیصدا کردن " + toFaDigits(others.length) + " گوینده…");
        let done = 0, stopped = "";
        for (const u of others) {
          const r = await apiWrap("mute_speaker", { channel: code, user_id: Number(u.user_id) });
          if (r && r.success === false && /429|high usage/i.test(r.error_message || "")) { stopped = "سهمیهٔ سرور پر شد (429) — بعداً از همین دکمه ادامه بده"; break; }
          if (r && r.success !== false) done++;
          await new Promise(rs => setTimeout(rs, 1500));
        }
        toast(done ? ("بیصدا کردن " + toFaDigits(done) + " گوینده ثبت شد" + (stopped ? " — " + stopped : "")) : (stopped || "هیچ بیصدایی ثبت نشد"));
      });
    };
    document.getElementById("rm-become").onclick = () => { s.close(); callRoomTool("become_speaker", "رفتن به صحنه", { channel: code }, null); };
    document.getElementById("rm-game").onclick = () => { s.close(); callRoomTool("channel_advance_game", "رد کردن نوبت", { channel: code, channel_id: channelId }, null); };
    document.getElementById("rm-games").onclick = () => { s.close(); if (typeof roomGameSheet === "function") roomGameSheet(); };
    document.getElementById("rm-battle").onclick = () => { s.close(); if (typeof roomBattleSheet === "function") roomBattleSheet(); };
    document.getElementById("rm-stats").onclick = () => { s.close(); if (typeof roomStatsSheet === "function") roomStatsSheet(); };
    document.getElementById("rm-clips").onclick = () => { s.close(); callRoomTool("disable_channel_clips", "خاموش کردن کلیپها", { channel: code }, null); };
    document.getElementById("rm-replayoff").onclick = () => { s.close(); callRoomTool("disable_replay", "حذف بازپخش", { channel: code }, null); };
    document.getElementById("rm-perm").onclick = async () => {
      const r = await apiWrap("create_permalink", { name: S.roomTopic || code, channel: code });
      const l = r.permalink || r.url || (r.success !== false ? link : null);
      if (l) { try { navigator.clipboard.writeText(l); toast("لینک دائمی کپی شد"); } catch (e) { toast(l); } }
      else toast("ساخت لینک نشد: " + (faSrvErr(r.error_message) || r.error_message || "ناموفق"));
    };
    document.getElementById("rm-linkadd").onclick = () => { s.close(); rmInput("افزودن لینک به اتاق", "آدرس لینک…", (l) => callRoomTool("add_channel_link", "افزودن لینک", { channel: code, link: l }, null).then(() => true)); };
    document.getElementById("rm-linkrm").onclick = () => { s.close(); callRoomTool("remove_channel_link", "برداشتن لینک", { channel: code }, null); };
    document.getElementById("rm-checklink").onclick = async () => {
      const r = await apiWrap("check_channel_link", { channel: code });
      const ok = r.success !== false && r.error_message == null;
      toast(ok ? "وضعیت لینک بررسی شد" + (r.exists === false ? " — لینکی ثبت نیست" : "") : "بررسی نشد: " + (faSrvErr(r.error_message) || r.error_message || "ناموفق"));
    };
    document.getElementById("rm-banner").onclick = () => { s.close(); rmInput("ثبت بنر اتاق", "متن بنر…", (b) => callRoomTool("set_channel_banner", "ثبت بنر", { channel: code, banner: b }, null).then(() => true)); };
    document.getElementById("rm-replayers").onclick = async () => {
      const r = await api("get_channel_replayers?channel=" + encodeURIComponent(code), null, { quiet: true }).catch(() => null);
      const list = (r && (r.replayers || r.users)) || [];
      toast(list.length ? toFaDigits(list.length) + " بازپخشکننده: " + list.slice(0, 5).map(u => u.name || u.username || u.user_id).join("، ") : "بازپخشکنندهای نیست" + (r && r.success === false ? " — " + (faSrvErr(r.error_message) || "") : ""));
    };
    document.getElementById("rm-uninvite").onclick = () => {
      s.close();
      pickUser("لغو دعوت کدام کاربر؟", S.users, (uid, nm) => {
        callUserTool("uninvite_speaker", "لغو دعوت " + nm, uid, null);
      });
    };
    document.getElementById("rm-remove").onclick = () => {
      s.close();
      pickUser("برداشتن کدام عضو از اتاق؟", S.users, (uid, nm) => {
        rmConfirm("برداشتن عضو از اتاق", "«" + esc(nm) + "\" از این اتاق برداشته میشود. مطمئنی؟", "بله، بردار", async () => {
          await callUserTool("remove_chat_member", "برداشتن " + nm, uid, null);
        });
      }, { danger: true });
    };
    document.getElementById("rm-q-promote").onclick = () => document.getElementById("rm-promote").click();
    document.getElementById("rm-q-block").onclick = () => document.getElementById("rm-block").click();
    document.getElementById("rm-q-chatoff").onclick = () => document.getElementById("rm-chat-off").click();
    document.getElementById("rm-q-invite").onclick = () => document.getElementById("rm-invite").click();
    document.getElementById("rm-chat-on").onclick = async () => {
      const st = stat(); st.textContent = "در حال روشن کردن چت…"; st.className = "rm-status rm-busy";
      const r = await apiWrap("enable_channel_messages", { channel: code, channel_id: channelId });
      if (r.success !== false && r.error_message == null) { toast("چت اتاق روشن شد"); st.textContent = "✓ چت اتاق روشن شد"; st.className = "rm-status rm-ok"; }
      else { const m = faSrvErr(r.error_message) || r.error_message || "ناموفق"; toast("روشن نشد: " + m); st.textContent = "روشن نشد: " + m; st.className = "rm-status rm-err"; }
    };
    document.getElementById("rm-chat-off").onclick = async () => {
      const st = stat(); st.textContent = "در حال قطع چت…"; st.className = "rm-status rm-busy";
      const r = await apiWrap("disable_channel_messages", { channel: code, channel_id: channelId });
      if (r.success !== false && r.error_message == null) { toast("چت اتاق قطع شد"); st.textContent = "✓ چت اتاق قطع شد"; st.className = "rm-status rm-ok"; }
      else { const m = faSrvErr(r.error_message) || r.error_message || "ناموفق"; toast("قطع نشد: " + m); st.textContent = "قطع نشد: " + m; st.className = "rm-status rm-err"; }
    };
    document.getElementById("rm-promote").onclick = () => {
      s.close();
      pickUser("ارتقای کدام کاربر به مدیر؟", S.users, uid => {
        const s2 = sheet(`<div class="sheet-title">ارتقا به مدیر</div>
          <div class="rm-hint">در حال ثبت ارتقا…</div><div class="rm-status rm-busy" id="rm-p-status"></div>
          <button class="mini" id="rm-p-close" style="width:100%;margin-top:10px">بستن</button>`);
        document.getElementById("rm-p-close").onclick = s2.close;
        callUserTool("make_moderator", "ارتقا به مدیر", uid, document.getElementById("rm-p-status"));
      });
    };
    document.getElementById("rm-block").onclick = () => {
      s.close();
      pickUser("بلاک کردن کدام کاربر از اتاق؟", S.users, (uid, nm) => {
        const bg2 = document.createElement("div"); bg2.className = "sheet-bg";
        const sh2 = document.createElement("div"); sh2.className = "sheet rm-sheet";
        sh2.innerHTML = `<div class="sheet-title">تأیید بلاک</div>
          <div class="rm-hint">«${esc(nm)}» از این اتاق بلاک میشود و دیگر نمیتواند در آن حرف بزند. مطمئنی؟</div>
          <div class="rm-status" id="rm-b-status"></div>
          <div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm rm-btn-danger" id="rm-yes" style="flex:1">بله، بلاک کن</button><button class="mini" id="rm-no" style="flex:1">انصراف</button></div>`;
        document.body.appendChild(bg2); document.body.appendChild(sh2);
        const cl = () => { bg2.remove(); sh2.remove(); };
        bg2.onclick = cl;
        document.getElementById("rm-no").onclick = cl;
        document.getElementById("rm-yes").onclick = () => { document.getElementById("rm-b-status").textContent = "در حال ثبت بلاک…"; callUserTool("block_from_channel", "بلاک در اتاق", uid, document.getElementById("rm-b-status")); };
      }, { danger: true });
    };
  }

  /* ── فرم ساخت نظرسنجی اتاق — مثل اپ رسمی: سوال ≥۵ نویسه + ۲ تا ۴ گزینه از خود میزبان ── */
  function openPollForm(code) {
    const bg = document.createElement("div"); bg.className = "sheet-bg";
    const sh = document.createElement("div"); sh.className = "sheet rm-sheet pollform";
    sh.innerHTML = `<div class="sheet-title">ساخت نظرسنجی اتاق</div>
      <input class="pf-q" id="pf-q" placeholder="سوال نظرسنجی (حداقل ۵ نویسه)" maxlength="120">
      <input class="pf-o" id="pf-o1" placeholder="گزینهٔ ۱" maxlength="60">
      <input class="pf-o" id="pf-o2" placeholder="گزینهٔ ۲" maxlength="60">
      <input class="pf-o" id="pf-o3" placeholder="گزینهٔ ۳ (اختیاری)" maxlength="60">
      <input class="pf-o" id="pf-o4" placeholder="گزینهٔ ۴ (اختیاری)" maxlength="60">
      <div class="rm-status" id="rm-pf-status"></div>
      <button class="btn primary" id="pf-go" style="width:100%;margin-top:10px">ساخت نظرسنجی</button>
      <button class="mini" id="pf-close" style="width:100%;margin-top:8px">بستن</button>`;
    document.body.appendChild(bg); document.body.appendChild(sh);
    const close = () => { bg.remove(); sh.remove(); };
    bg.onclick = close; document.getElementById("pf-close").onclick = close;
    document.getElementById("pf-go").onclick = async () => {
      const q = (document.getElementById("pf-q").value || "").trim();
      const opts = [1, 2, 3, 4].map(i => (document.getElementById("pf-o" + i).value || "").trim()).filter(Boolean);
      const st = document.getElementById("rm-pf-status");
      if (q.length < 5) { toast("سوال باید حداقل ۵ نویسه باشد — مثل اپ رسمی"); return; }
      if (opts.length < 2) { toast("حداقل دو گزینه لازم است"); return; }
      const go = document.getElementById("pf-go"); go.disabled = true;
      st.textContent = "در حال ساخت نظرسنجی…"; st.className = "rm-status rm-busy";
      const r = await apiWrap("create_channel_user_poll", { channel: code, title: q, options: opts });
      go.disabled = false;
      if (r.success !== false && r.error_message == null) {
        toast("نظرسنجی ساخته شد");
        st.textContent = "✓ نظرسنجی ساخته شد"; st.className = "rm-status rm-ok";
        if (typeof loadPoll === "function") loadPoll();
        setTimeout(close, 600);
      } else {
        const m = faSrvErr(r.error_message) || r.error_message || "ناموفق";
        toast("ساخته نشد: " + m); st.textContent = "ساخته نشد: " + m; st.className = "rm-status rm-err";
      }
    };
  }

  window.RoomMod = { open, openPollForm };
})();
