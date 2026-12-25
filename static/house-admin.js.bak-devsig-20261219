/* ── فیبل R3 — پنل مدیر هاوس و DM گروهی (مالکیت: house-admin.js) ──
   سرویس کامل با UI مخصوص iOS: شیت شیشهای، کارتها، مودال تأیید عملیات مخرب،
   حالت لودینگ/موفقیت/خطا همه با پیام فارسی.
   قواعد: هیچ تداخلی با roommod/realtime/app.js نداریم — فقط window.HA و دو ورودی دکمه.
   صداقت داده: هر endpoint فقط با شکل اثباتشدهٔ شاهد تککِرل (tests/r3_evidence.json) پیاده شده؛
   مردهها صادقانه غیرفعال، قفلها واقعاً به سرور میروند و جواب واقعی میگیرند. توکن هرگز از اینجا پاک نمیشود. */
(function () {
  "use strict";
  /* وضعیت زندهٔ هر endpoint — از شاهد تککِرل tests/fible_r3_probe.py */
  var ST = {
    authLocked: ["update_social_club_name", "update_social_club_description", "update_social_club_photo",
                 "add_social_club_member", "remove_social_club_member", "grant_social_club_invites",
                 "search_users_to_invite_to_social_club", "get_chats", "get_chat_messages", "invite_to_conversation"],
    srvLocked: ["get_social_club_members", "get_social_club_messages", "add_conversation_segment"],
    dead: ["send_social_club_message", "get_social_club_message_thread", "create_chat",
           "send_chat_message", "add_chat_member", "remove_chat_member", "archive_chat",
           /* اندپوینتهای مردهٔ قطعی حسابرسی هاوس (پراب ۴۰۴) — هیچ فراخوانی به upstream نمیرود */
           "send_social_club_threaded_message", "send_social_club_message_emoji_reaction",
           "delete_social_club_message", "update_last_read_social_club_message",
           "join_social_club_lounge", "join_social_club_recurring_room",
           "get_club_nominations", "check_waitlist_status", "follow_club"]
  };
  var GET_ONLY = { "get_chats": true };

  function tok() { return localStorage.getItem("ch_token") || ""; }
  function uid() { return localStorage.getItem("ch_uid") || "<0>"; }
  function did() { return localStorage.getItem("ch_did") || "8E5B35D1-7E62-4B75-9C13-3F9B2A5C0D41"; }

  /* پراکسی خود ماژول — برخلاف api() اپ، در ۴۰۱ توکن را پاک نمیکند تا نشست کاربر نخوابد */
  function ha(ep, body) {
    var isGet = GET_ONLY[ep] || (body === null || body === undefined);
    var qs = "";
    if (isGet && body && typeof body === "object") {
      var parts = Object.keys(body).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(body[k]); });
      qs = parts.length ? "?" + parts.join("&") : "";
    }
    var opt = isGet
      ? { method: "GET", headers: { "X-CH-Token": tok(), "X-CH-UID": uid(), "X-CH-DeviceId": did() } }
      : { method: "POST", headers: { "Content-Type": "application/json", "X-CH-Token": tok(), "X-CH-UID": uid(), "X-CH-DeviceId": did() }, body: JSON.stringify(body || {}) };
    return fetch("/api/" + ep + qs, opt).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        j.http = r.status;
        if (r.status === 401) { j.success = false; j.error_message = "احراز هویت سرور قفل است — توکن این نشست از سوی کلابهاوس پذیرفته نمیشود"; }
        else if (r.status === 404) { j.success = false; j.error_message = "این مسیر روی سرور کلابهاوس وجود ندارد"; j.dead = true; }
        else if (r.status === 503 || r.status === 502) { j.success = false; j.error_message = "سرور کلابهاوس موقتاً قفل است — چند لحظه بعد دوباره امتحان کن"; }
        else if (r.status === 429) { j.success = false; j.error_message = "سرور شلوغ است — کمی صبر کن و دوباره امتحان کن"; }
        return j;
      });
    }).catch(function () {
      return { success: false, error_message: "ارتباط با سرور برقرار نشد — اینترنت را چک کن" };
    });
  }

  function isDead(ep) { return ST.dead.indexOf(ep) >= 0; }

  /* ═══ استایل مخصوص این سرویس — یکبار تزریق، فقط با پیشوند ha- ═══ */
  var CSS = `
  .ha-skill { display:none }
  .ha-sheet { max-height:84vh; display:flex; flex-direction:column; padding-bottom:env(safe-area-inset-bottom,0) }
  .ha-body { overflow:auto; -webkit-overflow-scrolling:touch; padding:0 16px 20px; overscroll-behavior:contain }
  .ha-title-row { display:flex; align-items:center; justify-content:space-between; gap:8px }
  .ha-close { flex:none; width:44px; height:44px; margin:-8px -4px -8px 0; border:0; background:var(--chip,#f2f2f7);
    border-radius:50%; font-size:16px; color:var(--sub,#6b6b70); font-family:inherit; cursor:pointer;
    transition:transform .25s cubic-bezier(.32,.72,0,1) }
  .ha-close:active { transform:scale(.9) }
  .ha-quick { display:flex; gap:8px; margin-top:6px }
  .ha-quick .ha-btn { width:auto; flex:1; text-align:center; min-height:44px }
  .ha-banner { background:var(--card,#fff); border-radius:12px; padding:10px 12px; margin:8px 0 2px;
    font-size:12.5px; color:var(--sub,#6b6b70); border-inline-start:3px solid var(--blue,#2f7cf6); line-height:1.9 }
  .ha-sec { margin-top:14px }
  .ha-sec > .sec-h { margin:0 0 8px }
  .ha-card { background:var(--card,#fff); border-radius:14px; padding:12px; box-shadow:0 1px 4px rgba(0,0,0,.06);
    display:flex; flex-direction:column; gap:8px }
  .ha-row { display:flex; gap:8px; align-items:center }
  .ha-row input { flex:1 }
  .ha-btn { min-height:44px; border-radius:12px; border:0; background:var(--chip,#f2f2f7); color:var(--text,#111);
    font-size:14px; font-weight:600; padding:10px 14px; text-align:start; width:100%;
    transition:transform .25s cubic-bezier(.32,.72,0,1), opacity .2s; font-family:inherit }
  .ha-btn:active { transform:scale(.97) }
  .ha-btn[disabled] { opacity:.45 }
  .ha-btn.red { background:var(--red,#ff3b30); color:#fff }
  .ha-btn.blue { background:var(--blue,#2f7cf6); color:#fff }
  .ha-state { border-radius:10px; padding:8px 10px; font-size:12.5px; line-height:1.8; display:none;
    animation:haIn .3s cubic-bezier(.32,.72,0,1) }
  .ha-state.loading { display:block; background:var(--chip,#f2f2f7); color:var(--sub,#6b6b70) }
  .ha-state.loading::before { content:""; display:inline-block; width:12px; height:12px; margin-inline-end:6px;
    border:2px solid var(--sub,#8e8e93); border-top-color:transparent; border-radius:50%;
    vertical-align:-2px; animation:haSpin .8s linear infinite }
  .ha-state.ok { display:block; background:rgba(52,199,89,.12); color:#1f8a3d }
  .ha-state.err { display:block; background:rgba(255,59,48,.1); color:#c02a20 }
  .ha-item { display:flex; align-items:center; gap:10px; padding:8px 4px; border-bottom:1px solid rgba(0,0,0,.05) }
  .ha-item:last-child { border-bottom:0 }
  .ha-av { width:34px; height:34px; border-radius:50%; background:var(--chip,#f2f2f7); flex:none;
    display:flex; align-items:center; justify-content:center; font-weight:700; overflow:hidden }
  .ha-av img { width:100%; height:100%; object-fit:cover }
  .ha-item .n { flex:1; min-width:0; font-size:14px; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap }
  .ha-item .s { font-size:11px; color:var(--sub,#8e8e93); font-weight:400 }
  .ha-badge { font-size:11px; font-weight:700; padding:2px 8px; border-radius:10px; background:var(--chip,#f2f2f7); color:var(--sub,#6b6b70); flex:none }
  .ha-badge.red { background:rgba(255,59,48,.12); color:#c02a20 }
  .ha-modal-bg { position:fixed; inset:0; background:rgba(0,0,0,.35); backdrop-filter:blur(8px); -webkit-backdrop-filter:blur(8px);
    z-index:9999; display:flex; align-items:center; justify-content:center; animation:haIn .25s cubic-bezier(.32,.72,0,1) }
  .ha-modal { width:min(320px,86vw); background:var(--card,#fff); border-radius:18px; overflow:hidden; text-align:center;
    animation:haPop .35s cubic-bezier(.32,.72,0,1) }
  .ha-modal .t { padding:18px 16px 6px; font-size:15px; font-weight:800 }
  .ha-modal .m { padding:4px 18px 16px; font-size:13px; color:var(--sub,#6b6b70); line-height:1.9; white-space:pre-line }
  .ha-modal .acts { border-top:1px solid rgba(0,0,0,.08); display:flex }
  .ha-modal .acts button { flex:1; min-height:46px; border:0; background:none; font-size:15px; font-weight:600; font-family:inherit; color:var(--blue,#2f7cf6) }
  .ha-modal .acts button + button { border-inline-start:1px solid rgba(0,0,0,.08) }
  .ha-modal .acts button.red { color:#ff3b30; font-weight:800 }
  @keyframes haSpin { to { transform:rotate(360deg) } }
  @keyframes haIn { from { opacity:0 } }
  @keyframes haPop { from { opacity:0; transform:scale(.92) } }
  @media (prefers-reduced-motion:reduce) { .ha-state,.ha-modal,.ha-modal-bg,.ha-btn { animation:none !important; transition:none !important } }
  `;
  function injectCss() {
    if (document.getElementById("ha-css")) return;
    var s = document.createElement("style"); s.id = "ha-css"; s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ═══ ابزارهای رندر ═══ */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function toFa(n) { return String(n == null ? "" : n).replace(/[0-9]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹"[d]; }); }

  function sheet(title, onclose) {
    injectCss();
    var bg = document.createElement("div"); bg.className = "sheet-bg";
    var sh = document.createElement("div"); sh.className = "sheet ha-sheet";
    sh.innerHTML = '<div class="chat-sheet-grip"></div>' +
      '<div class="sheet-title ha-title-row">' + esc(title) +
      '<button class="ha-close" aria-label="بستن">✕</button></div><div class="ha-body"></div>';
    document.body.appendChild(bg); document.body.appendChild(sh);
    var close = function () { bg.remove(); sh.remove(); if (onclose) onclose(); };
    sh.querySelector(".ha-close").onclick = close;
    bg.onclick = close;
    return { sh: sh, body: sh.querySelector(".ha-body"), close: close };
  }
  /* حالت خالی کاربرپسند: متن راهنمای فارسی + نماد */
  function emptyBox(host, text) {
    var e = document.createElement("div"); e.className = "ha-banner"; e.style.textAlign = "center";
    e.innerHTML = '<div style="font-size:26px;opacity:.35;margin-bottom:4px">◌</div>' + esc(text);
    host.appendChild(e); return e;
  }
  function sec(host, label) {
    var w = document.createElement("div"); w.className = "ha-sec";
    w.innerHTML = '<div class="sec-h"><span>' + esc(label) + '</span></div>';
    var card = document.createElement("div"); card.className = "ha-card";
    w.appendChild(card); host.appendChild(w); return card;
  }
  function stateEl(card) {
    var s = document.createElement("div"); s.className = "ha-state"; card.appendChild(s); return s;
  }
  /* سهحالت موظف: loading → ok/err، همه با پیام فارسی */
  function setState(el, kind, msg) {
    el.className = "ha-state " + (kind || "");
    el.textContent = msg || "";
  }
  function runAction(st, fn, okMsg) {
    setState(st, "loading", "در حال انجام…");
    fn().then(function (j) {
      if (j && j.success !== false) setState(st, "ok", okMsg || "انجام شد");
      else setState(st, "err", (j && j.error_message) || "انجام نشد");
      return j;
    });
  }
  function btn(card, label, fn, opts) {
    opts = opts || {};
    var b = document.createElement("button"); b.className = "ha-btn" + (opts.red ? " red" : "") + (opts.blue ? " blue" : "");
    b.textContent = label;
    if (opts.disabled) { b.disabled = true; b.title = opts.note || ""; }
    else b.onclick = function () { if (opts.confirm) haConfirm(opts.confirm, function (ok) { if (ok) fn(); }); else fn(); };
    card.appendChild(b);
    if (opts.note) { var n = document.createElement("div"); n.style.cssText = "font-size:11.5px;color:var(--sub,#8e8e93);line-height:1.8"; n.textContent = opts.note; card.appendChild(n); }
    return b;
  }
  function inputRow(card, placeholder, goLabel, fn, initv) {
    var r = document.createElement("div"); r.className = "ha-row";
    var ip = document.createElement("input"); ip.style.fontSize = "16px"; ip.placeholder = placeholder; ip.value = initv || "";
    var go = document.createElement("button"); go.className = "ha-btn blue"; go.style.cssText = "width:auto;flex:none"; go.textContent = goLabel;
    go.onclick = function () { fn(ip.value.trim(), ip); };
    r.appendChild(ip); r.appendChild(go); card.appendChild(r); return ip;
  }
  /* مودال تأیید iOS برای عملیات مخرب */
  function haConfirm(msg, cb) {
    injectCss();
    if (window.iosModal) { iosModal("تأیید", msg, [{ t: "انجام", k: "red" }, "انصراف"]).then(function (r) { cb(r === "انجام"); }); return; }
    var bg = document.createElement("div"); bg.className = "ha-modal-bg";
    bg.innerHTML = '<div class="ha-modal"><div class="t">تأیید</div><div class="m">' + esc(msg) + '</div><div class="acts"><button class="red">انجام</button><button>انصراف</button></div></div>';
    document.body.appendChild(bg);
    var bs = bg.querySelectorAll(".acts button");
    bs[0].onclick = function () { bg.remove(); cb(true); };
    bs[1].onclick = function () { bg.remove(); cb(false); };
    bg.onclick = function (e) { if (e.target === bg) { bg.remove(); cb(false); } };
  }
  function ask(label, cb, initv) {
    var ip = window.prompt(label, initv || "");
    if (ip === null) return;
    cb(String(ip).trim());
  }
  function statusBanner(host) {
    var b = document.createElement("div"); b.className = "ha-banner";
    b.textContent = "وضعیت سرویس بر پایهٔ شاهد تککِرل زنده (tests/r3_evidence.json): " +
      toFa(ST.dead.length) + " مسیر مرده صادقانه غیرفعال — " +
      toFa(ST.authLocked.length) + " مسیر قفل احراز — " +
      toFa(ST.srvLocked.length) + " مسیر سرورقفل. کنشهای قفل واقعاً به سرور میروند و جواب واقعی میگیرند؛ هیچ دکمهای ادعای جعلی ندارد.";
    host.appendChild(b);
  }
  function userItem(host, u, actionBtn) {
    var it = document.createElement("div"); it.className = "ha-item";
    var av = document.createElement("div"); av.className = "ha-av";
    av.innerHTML = u.photo_url ? '<img src="' + esc(u.photo_url) + '" loading="lazy" onerror="this.remove()">' : esc((u.name || u.username || "?")[0]);
    var tx = document.createElement("div"); tx.className = "n";
    tx.innerHTML = esc(u.name || u.username || u.user_id) + '<div class="s">' + (u.is_admin || u.is_leader ? "سرشناس هاوس — " : "") + esc(u.username || ("شناسه: " + u.user_id)) + "</div>";
    it.appendChild(av); it.appendChild(tx);
    if (actionBtn) it.appendChild(actionBtn);
    host.appendChild(it); return it;
  }

  /* ═══ پنل ۱ — مدیر هاوس (فقط permissions واقعی get_social_club) ═══ */
  function openHouseAdmin(ctx) {
    var perms = ctx.perms || {};
    var isAdmin = !!(perms.is_club_admin || ctx.isCreator);
    var SH = sheet("پنل مدیر هاوس" + (ctx.name ? " — " + ctx.name : ""));
    var b = SH.body;
    statusBanner(b);
    if (!isAdmin) {
      var nx = document.createElement("div"); nx.className = "ha-banner";
      nx.style.borderInlineStartColor = "var(--red,#ff3b30)";
      nx.textContent = "تو مدیر این هاوس نیستی — مدیریت فقط برای نقش مدیر واقعی سرور باز میشود";
      b.appendChild(nx); return;
    }
    /* کنشهای پرتکرار یکلمسی */
    var quick = document.createElement("div"); quick.className = "ha-quick";
    b.appendChild(quick);
    var quickMap = [["اعضا", "mem"], ["پیامها", "msg"]];
    quickMap.forEach(function (qp) {
      var qb = document.createElement("button"); qb.className = "ha-btn"; qb.textContent = qp[0];
      qb.onclick = function () {
        var target = { mem: function () { var bs = cardMem.querySelectorAll(".ha-btn"); bs[0] && bs[0].click(); },
                       msg: function () { var bs = cardMsg.querySelectorAll(".ha-btn"); bs[0] && bs[0].click(); } }[qp[1]];
        target();
      };
      quick.appendChild(qb);
    });
    /* تنظیمات هاوس — گیت is_club_admin */
    var cardSet = sec(b, "تنظیمات هاوس");
    var stSet = stateEl(cardSet);
    var editField = function (label, key, cur, ep) {
      inputRow(cardSet, label, "ثبت", function (v, ip) {
        if (!v) return;
        var body = { social_club_id: ctx.scId }; body[key] = v;
        runAction(stSet, function () { return ha(ep, body); }, "ثبت شد — " + esc(label) + " تازه ذخیره شد").then(function (j) {
          if (j.success !== false) { if (ip) ip.value = v; if (ctx.refresh) ctx.refresh(); }
        });
      }, cur);
    };
    editField("نام تازهٔ هاوس", "name", ctx.name, "update_social_club_name");
    editField("توضیح تازهٔ هاوس", "description", ctx.description, "update_social_club_description");
    editField("لینک تصویر تازه", "photo_url", ctx.photoUrl, "update_social_club_photo");
    /* مدیریت اعضا — گیت can_remove_club_member / can_add_members */
    var cardMem = sec(b, "مدیریت اعضا");
    var stMem = stateEl(cardMem);
    var memList = document.createElement("div");
    btn(cardMem, "نمایش فهرست اعضا", function () {
      setState(stMem, "loading", "در حال خواندن اعضا…");
      ha("get_social_club_members", { social_club_id: ctx.scId, admins_only: false }).then(function (j) {
        if (j.success === false) { setState(stMem, "err", j.error_message || "فهرست اعضا بارگذاری نشد"); return; }
        var us = j.users || j.members || [];
        setState(stMem, "ok", toFa(us.length) + " عضو خوانده شد");
        memList.innerHTML = "";
        if (!us.length) emptyBox(memList, "این هاوس هنوز عضوی ندارد — از «جستجوی کاربر برای دعوت» اولین عضو را اضافه کن");
        us.forEach(function (u) {
          var del = (perms.can_remove_club_member && String(u.user_id) !== String(ctx.selfUid))
            ? (function () { var d = document.createElement("button"); d.className = "ha-badge red"; d.textContent = "حذف"; return d; })() : null;
          if (del) del.onclick = function () {
            haConfirm("حذف «" + (u.name || u.username || u.user_id) + "» از هاوس؟ این عمل برگرداندنی نیست.", function (ok) {
              if (!ok) return;
              setState(stMem, "loading", "در حال حذف عضو…");
              ha("remove_social_club_member", { social_club_id: ctx.scId, user_id: u.user_id }).then(function (j2) {
                if (j2.success !== false) { setState(stMem, "ok", "عضو برداشته شد"); del.remove(); }
                else setState(stMem, "err", j2.error_message || "حذف نشد");
              });
            });
          };
          userItem(memList, u, del);
        });
        cardMem.appendChild(memList);
      });
    }, { note: "شاهد زنده: سرورقفل (۵۰۳، دوبار تکرار شد) — تلاش واقعی میشود" });
    if (perms.can_remove_club_member) {
      btn(cardMem, "حذف عضو با شناسه", function () {
        ask("شناسهٔ عضو برای حذف:", function (u) {
          if (!u) return;
          haConfirm("عضو با شناسهٔ " + u + " از هاوس حذف شود؟", function (ok) {
            if (!ok) return;
            runAction(stMem, function () { return ha("remove_social_club_member", { social_club_id: ctx.scId, user_id: u }); }, "عضو برداشته شد");
          });
        });
      }, { red: true, confirm: null });
    } else {
      var n1 = document.createElement("div"); n1.className = "ha-banner"; n1.textContent = "حذف عضو برای نقش تو باز نیست (can_remove_club_member خاموش است)";
      cardMem.appendChild(n1);
    }
    if (perms.can_add_members) {
      var stInv = stateEl(cardMem);
      btn(cardMem, "جستجوی کاربر برای دعوت", function () {
        ask("نام کاربر برای دعوت:", function (q) {
          if (!q) return;
          setState(stInv, "loading", "در حال جستجو…");
          ha("search_users_to_invite_to_social_club", { social_club_id: ctx.scId, query: q }).then(function (j) {
            var us = j.users || [];
            if (j.success === false) { setState(stInv, "err", j.error_message || "جستجو نشد"); return; }
            if (!us.length) { setState(stInv, "err", "کسی با این نام پیدا نشد"); return; }
            setState(stInv, "ok", toFa(us.length) + " نامزد پیدا شد — از فهرست زیر انتخاب کن");
            memList.innerHTML = "";
            us.slice(0, 12).forEach(function (u) {
              var add = document.createElement("button"); add.className = "ha-badge"; add.style.background = "var(--blue,#2f7cf6)"; add.style.color = "#fff"; add.textContent = "دعوت";
              add.onclick = function () {
                haConfirm("«" + (u.name || u.username || u.user_id) + "» به هاوس اضافه شود؟", function (ok) {
                  if (!ok) return;
                  setState(stInv, "loading", "در حال افزودن…");
                  ha("add_social_club_member", { social_club_id: ctx.scId, user_id: u.user_id, is_founding_member: false }).then(function (j2) {
                    if (j2.success !== false) { setState(stInv, "ok", "عضو اضافه شد"); add.remove(); }
                    else setState(stInv, "err", j2.error_message || "افزودن نشد");
                  });
                });
              };
              userItem(memList, u, add);
            });
            cardMem.appendChild(memList);
          });
        });
      });
      btn(cardMem, "دادن دعوتنامه به هاوس", function () {
        ask("تعداد دعوتنامه:", function (n) {
          n = Number(n); if (!n || n < 1) return;
          runAction(stInv, function () { return ha("grant_social_club_invites", { social_club_id: ctx.scId, num_invites: n }); }, toFa(n) + " دعوتنامه داده شد");
        });
      });
    }
    /* پیامهای هاوس (thread) */
    var cardMsg = sec(b, "پیامهای هاوس");
    var stMsg = stateEl(cardMsg);
    var msgList = document.createElement("div");
    btn(cardMsg, "بارگذاری پیامهای هاوس", function () {
      setState(stMsg, "loading", "در حال خواندن پیامها…");
      ha("get_social_club_messages", { social_club_id: ctx.scId, next_cursor: "" }).then(function (j) {
        if (j.success === false) { setState(stMsg, "err", j.error_message || "بارگذاری نشد"); return; }
        var ms = j.messages || [];
        setState(stMsg, "ok", toFa(ms.length) + " پیام خوانده شد");
        msgList.innerHTML = "";
        if (!ms.length) emptyBox(msgList, "هنوز پیامی در هاوس نیست — اولین پیام را تو بنویس");
        ms.forEach(function (m) {
          userItem(msgList, { name: (m.user_profile || {}).name, photo_url: (m.user_profile || {}).photo_url, user_id: m.message_id || "" }).querySelector(".n")
            .innerHTML = esc((m.user_profile || {}).name || "") + '<div class="s">' + esc(m.text || m.message || "") + "</div>";
        });
        cardMsg.appendChild(msgList);
      });
    }, { note: "شاهد زنده: سرورقفل (۵۰۳، دوبار تکرار شد) — تلاش واقعی میشود" });
    btn(cardMsg, "فرستادن پیام به هاوس", function () {
      ask("متن پیام:", function (t) {
        if (!t) return;
        runAction(stMsg, function () { return ha("send_social_club_message", { social_club_id: ctx.scId, message: t }); }, "پیام فرستاده شد");
      });
    }, { disabled: isDead("send_social_club_message"), note: isDead("send_social_club_message") ? "غیرفعال — شاهد زنده: این مسیر روی سرور کلابهاوس وجود ندارد (۴۰۴). پیامها از تب پیام صفحهٔ هاوس فرستاده نمیشوند" : "" });
    btn(cardMsg, "رشتهٔ یک پیام (thread)", function () {
      ask("شناسهٔ پیام:", function (mid) {
        if (!mid) return;
        runAction(stMsg, function () { return ha("get_social_club_message_thread", { social_club_id: ctx.scId, message_id_str: mid, next_cursor: "" }); }, "رشته باز شد");
      });
    }, { disabled: isDead("get_social_club_message_thread"), note: isDead("get_social_club_message_thread") ? "غیرفعال — شاهد زنده: مسیر روی سرور وجود ندارد (۴۰۴)" : "" });
  }

  /* ═══ پنل ۲ — DM گروهی ═══ */
  function openGroupDm(ctx) {
    ctx = ctx || {};
    var SH = sheet("گفتگوی گروهی");
    var b = SH.body;
    statusBanner(b);
    /* ساخت گفتگوی گروهی */
    var cardNew = sec(b, "ساخت گفتگوی گروهی");
    var picked = [];
    var stNew = stateEl(cardNew);
    var pickView = document.createElement("div"); pickView.className = "ha-banner"; pickView.textContent = "هیچ عضوی انتخاب نشده";
    var ip = inputRow(cardNew, "شناسهٔ کاربر (با کاما برای چندنفر)", "افزودن", function (v, box) {
      v.split(/[،,]/).map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (u) { if (picked.indexOf(u) < 0) picked.push(u); });
      if (box) box.value = "";
      pickView.textContent = picked.length ? "اعضای انتخابی: " + picked.join("، ") : "هیچ عضوی انتخاب نشده";
    });
    cardNew.appendChild(pickView);
    btn(cardNew, "ساخت گفتگو", function () {
      runAction(stNew, function () { return ha("create_chat", { source: "chat", participant_ids: picked.map(Number) }); }, "گفتگو ساخته شد").then(function (j) {
        if (j.success !== false) { SH.close(); if (ctx.refresh) ctx.refresh(); }
      });
    }, { disabled: isDead("create_chat"), blue: true,
         note: isDead("create_chat") ? "غیرفعال — شاهد زنده: create_chat روی سرور وجود ندارد (۴۰۴). مسیر زندهٔ جایگزین همین اپ: دکمهٔ «گفتگوی تازه» صفحهٔ چتها" : "" });
    /* گفتگوی موجود: مدیریت عضو، آرشیو، دعوت */
    var cardConv = sec(b, "مدیریت گفتگوی موجود");
    var stConv = stateEl(cardConv);
    var convIp = inputRow(cardConv, "شناسهٔ گفتگو (conversation_id)", "انتخاب", function (v) { if (v) setState(stConv, "ok", "گفتگوی " + v + " انتخاب شد"); });
    var cid = function () { return convIp.value.trim(); };
    btn(cardConv, "خواندن پیامهای گفتگو", function () {
      if (!cid()) { setState(stConv, "err", "اول شناسهٔ گفتگو را وارد کن"); return; }
      runAction(stConv, function () { return ha("get_chat_messages", { chat_id: cid() }); }, "پیامها خوانده شد");
    });
    btn(cardConv, "افزودن عضو به گفتگو", function () {
      if (!cid()) { setState(stConv, "err", "اول شناسهٔ گفتگو را وارد کن"); return; }
      ask("شناسهٔ عضو تازه:", function (u) {
        if (!u) return;
        runAction(stConv, function () { return ha("add_chat_member", { chat_id: cid(), member_user_profile_id: u }); }, "عضو اضافه شد");
      });
    }, { disabled: isDead("add_chat_member"), note: isDead("add_chat_member") ? "غیرفعال — شاهد زنده: مسیر روی سرور وجود ندارد (۴۰۴)" : "" });
    btn(cardConv, "برداشتن عضو از گفتگو", function () {
      if (!cid()) { setState(stConv, "err", "اول شناسهٔ گفتگو را وارد کن"); return; }
      ask("شناسهٔ عضو:", function (u) {
        if (!u) return;
        haConfirm("عضو با شناسهٔ " + u + " از گفتگو برداشته شود؟", function (ok) {
          if (!ok) return;
          runAction(stConv, function () { return ha("remove_chat_member", { chat_id: cid(), member_user_profile_id: u }); }, "عضو برداشته شد");
        });
      });
    }, { disabled: isDead("remove_chat_member"), red: true, confirm: null,
         note: isDead("remove_chat_member") ? "غیرفعال — شاهد زنده: مسیر روی سرور وجود ندارد (۴۰۴)" : "" });
    btn(cardConv, "آرشیو کردن گفتگو", function () {
      if (!cid()) { setState(stConv, "err", "اول شناسهٔ گفتگو را وارد کن"); return; }
      haConfirm("این گفتگو آرشیو شود؟", function (ok) {
        if (!ok) return;
        runAction(stConv, function () { return ha("archive_chat", { chat_id: cid() }); }, "گفتگو آرشیو شد").then(function (j) {
          if (j.success !== false && ctx.refresh) ctx.refresh();
        });
      });
    }, { disabled: isDead("archive_chat"), red: true, confirm: null,
         note: isDead("archive_chat") ? "غیرفعال — شاهد زنده: مسیر روی سرور وجود ندارد (۴۰۴)" : "" });
    btn(cardConv, "دعوت به گفتگو", function () {
      if (!cid()) { setState(stConv, "err", "اول شناسهٔ گفتگو را وارد کن"); return; }
      ask("شناسهٔ کاربر برای دعوت:", function (u) {
        if (!u) return;
        runAction(stConv, function () { return ha("invite_to_conversation", { user_id: u, conversation_id: cid() }); }, "دعوت رفت");
      });
    });
    btn(cardConv, "فرستادن پیام در گفتگو", function () {
      if (!cid()) { setState(stConv, "err", "اول شناسهٔ گفتگو را وارد کن"); return; }
      ask("متن پیام:", function (t) {
        if (!t) return;
        runAction(stConv, function () { return ha("send_chat_message", { chat_id: cid(), message_body: t, client_message_id: "r3-" + Date.now() }); }, "پیام فرستاده شد");
      });
    }, { disabled: isDead("send_chat_message"), note: isDead("send_chat_message") ? "غیرفعال — شاهد زنده: مسیر روی سرور وجود ندارد (۴۰۴)" : "" });
    /* پیوستها */
    var cardAtt = sec(b, "پیوستها در گفتگو");
    var stAtt = stateEl(cardAtt);
    btn(cardAtt, "پیوست صوتی به گفتگو", function () {
      if (!cid()) { setState(stAtt, "err", "اول شناسهٔ گفتگو را وارد کن"); return; }
      setState(stAtt, "loading", "در حال ثبت پیوست…");
      var fd = new FormData(); fd.append("method", "audio"); fd.append("conversation_id", cid());
      fetch("/api/upload/add_conversation_segment", { method: "POST", headers: { "X-CH-Token": tok(), "X-CH-UID": uid(), "X-CH-DeviceId": did() }, body: fd })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.http = r.status; return j; }); })
        .catch(function () { return { success: false, error_message: "ارتباط با سرور برقرار نشد — اینترنت را چک کن" }; })
        .then(function (j) {
          if (j.http === 401) setState(stAtt, "err", "پیوست فعلاً باز نمیشود — احراز هویت سرور قفل است");
          else if (j.http === 503 || j.http === 502) setState(stAtt, "err", "پیوست فعلاً باز نمیشود — سرور کلابهاوس موقتاً قفل است (۵۰۳)");
          else if (j.success !== false) setState(stAtt, "ok", "پیوست ثبت شد");
          else setState(stAtt, "err", j.error_message || "ثبت نشد");
        });
    }, { note: "شاهد زنده: سرورقفل (۵۰۳، دوبار تکرار شد) — تلاش واقعی میشود و جواب واقعی میگیرد" });
    /* فهرست چتها */
    var cardList = sec(b, "فهرست چتها");
    var stList = stateEl(cardList);
    var listView = document.createElement("div");
    btn(cardList, "خواندن فهرست چتها", function () {
      setState(stList, "loading", "در حال خواندن…");
      ha("get_chats", {}).then(function (j) {
        if (j.success === false) { setState(stList, "err", j.error_message || "خوانده نشد"); return; }
        var cs = j.chats || [];
        setState(stList, "ok", toFa(cs.length) + " چت خوانده شد");
        listView.innerHTML = "";
        if (!cs.length) emptyBox(listView, "هنوز چتی باز نشده — شناسهٔ گفتگو را دستی وارد کن یا از «گفتگوی تازه» شروع کن");
        cs.forEach(function (c) {
          var it = document.createElement("div"); it.className = "ha-item";
          it.innerHTML = '<div class="n">' + esc(c.name || c.chat_id || "") + '<div class="s">شناسه: ' + esc(c.chat_id || "") + "</div></div>";
          var pick = document.createElement("button"); pick.className = "ha-badge"; pick.textContent = "انتخاب";
          pick.onclick = function () { convIp.value = String(c.chat_id || ""); setState(stConv, "ok", "گفتگو انتخاب شد"); };
          it.appendChild(pick); listView.appendChild(it);
        });
        cardList.appendChild(listView);
      });
    });
    cardList.appendChild(listView);
  }

  window.HA = { openHouseAdmin: openHouseAdmin, openGroupDm: openGroupDm, status: ST, ha: ha };
})();
