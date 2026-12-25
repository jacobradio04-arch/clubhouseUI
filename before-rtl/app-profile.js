/* کلاب‌وب — چانک پروفایل/تنظیمات/ریپلی/هاوس (lazy-load: در نخستین ورود به این صفحات) */
/* ── پروفایل کامل ── */

/* ── شبکههای اجتماعی — مسیر ثبت واقعی: بیو پروفایل.
   پراب زنده (توکن ایجنت، ۱۴۰۵/۱۲/۱۸): update_profile و update_user_display_info روی سرور 404 میدهند؛
   update_twitter_username / update_instagram_username همیشه 200 {success:true} جعلی برمیگردانند ولی
   هیچگاه در get_profile/get_account_settings ذخیره نمیشوند. تنها مسیر 200 + ماندگاری تأییدشده:
   update_bio — پس شناسهها در بیو جاسازی میشوند («Twitter: x | Instagram: y»، بدون نویسهٔ خاص چون
   سرور «Your input cannot contain special characters» میدهد) و نسخهٔ ساختاریافته در localStorage
   برای رندر آیکندار لینکدار نگه داشته میشود. برچسب صادقانه همراه رندر است. ── */
const BIO_SOC_RE = {
  instagram: /(?:Instagram|IG)\s*:\s*@?([A-Za-z0-9._]{1,30})/i,
  twitter: /(?:Twitter|X)\s*:\s*@?([A-Za-z0-9_]{1,15})/i,
};
function parseBioSocial(bio) {
  const b = String(bio || "");
  const out = {};
  for (const k of Object.keys(BIO_SOC_RE)) { const m = b.match(BIO_SOC_RE[k]); if (m) out[k] = m[1]; }
  return out;
}
/* پسوند اجتماعی را فقط وقتی برمیدارد که واقعاً شناسه در بیو باشد — بیو معمولی دستنخورده میماند */
function stripBioSocial(bio) {
  const b = String(bio || "");
  const s = parseBioSocial(b);
  if (!s.twitter && !s.instagram) return b.trim();
  return b.replace(/\s*[|·]?\s*(?:Instagram|IG)\s*:\s*@?[A-Za-z0-9._]{1,30}(?:\s*[|·]\s*)?(?:Twitter|X)\s*:\s*@?[A-Za-z0-9_]{1,15}\s*[|·]?\s*$/i, "")
          .replace(/\s*[|·]?\s*(?:Instagram|IG)\s*:\s*@?[A-Za-z0-9._]{1,30}\s*[|·]?\s*$/i, "")
          .replace(/\s*[|·]?\s*(?:Twitter|X)\s*:\s*@?[A-Za-z0-9_]{1,15}\s*[|·]?\s*$/i, "")
          .trim();
}
function buildBioSocial(base, tw, ig) {
  const parts = [String(base || "").trim()];
  if (ig) parts.push("Instagram: " + ig);
  if (tw) parts.push("Twitter: " + tw);
  return parts.filter(Boolean).join(" | ");
}
function localSocialKey(uid) { return "ch_social_" + (uid == null ? "" : uid); }
function getLocalSocial(uid) {
  try {
    const s = JSON.parse(localStorage.getItem(localSocialKey(uid)) || "{}") || {};
    return { twitter: s.twitter || s.twitter_username || "", instagram: s.instagram || s.instagram_username || "" };
  } catch (e) { return { twitter: "", instagram: "" }; }
}
function saveLocalSocial(uid, s) { try { localStorage.setItem(localSocialKey(uid), JSON.stringify({ twitter: (s && (s.twitter || s.twitter_username)) || "", instagram: (s && (s.instagram || s.instagram_username)) || "" })); } catch (e) {} }
/* عدد صادقانه: فیلد دنبالکننده اگر سرور نفرستاد، صفر جعلی رندر نمیشود (حسابرسی بند ۳) */
const folTxt = (u) => (u && typeof u.num_followers === "number") ? " · " + toFaDigits(u.num_followers) + " دنبالکننده" : "";
/* دکمهٔ مردهٔ صادقانه: اندپوینت ۴۰۴ قطعی — غیرفعال با توضیح فارسی + tooltip، هیچ فراخوانی به سرور نمیرود */
const deadify = (b, why) => { b.disabled = true; b.title = why; b.style.opacity = ".45"; b.style.cursor = "not-allowed"; return b; };
const SOC_LOCAL_NOTE = "ثبتشده در کلاب‌وب (در بیو پروفایل) — فیلد جداگانهٔ توییتر/اینستاگرام روی سرور کلابهاوس ذخیره نمیشود";
const IC_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 3H20l-6.3 7.2L21 21h-5.6l-4.4-5.7L5.9 21H3.4l6.7-7.7L3 3h5.7l4 5.3L17.5 3zm-1 16.4h1.6L7.3 4.5H5.6l10.9 14.9z"/></svg>';
const IC_IG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none"/></svg>';
function socialRowsHtml(tw, ig, note) {
  /* سبک رسمی کلابهاوس: تپ روی ردیف → شیت «لینکهای پروفایل» با آیکون + @هندل + URL کامل */
  const row = (svg, href, label, val) => `<div class="s pf-soc pf-soc-tap" data-href="${esc(href)}" data-val="${esc(val)}" data-label="${esc(label)}" data-ic="${esc(svg)}" role="button" tabindex="0"><span class="pf-soc-ic">${svg}</span><span class="pf-soc-label">${label}:</span> <a class="link" href="${esc(href)}" target="_blank" rel="noopener" dir="ltr" onclick="event.stopPropagation()">@${esc(val)}</a></div>`;
  let h = "";
  if (tw) h += row(IC_X, "https://x.com/" + encodeURIComponent(tw), "توییتر", tw);
  if (ig) h += row(IC_IG, "https://instagram.com/" + encodeURIComponent(ig), "اینستاگرام", ig);
  if (h && note) h += `<div class="s pf-soc-note">${esc(note)}</div>`;
  if (h) {
    setTimeout(() => {
      if (!window.__pfSocSheetBound) {
        window.__pfSocSheetBound = true;
        document.addEventListener("click", (ev) => {
          const el = ev.target.closest && ev.target.closest(".pf-soc-tap");
          if (!el) return;
          const bg = document.createElement("div"); bg.className = "sheet-bg";
          const sh = document.createElement("div"); sh.className = "sheet";
          sh.innerHTML = `<div class="sheet-title">لینکهای پروفایل</div>
            <div class="opt" style="display:flex;gap:10px;align-items:center;direction:ltr;justify-content:flex-end"><span style="width:20px;height:20px;display:inline-flex">${el.dataset.ic || ""}</span><span style="flex:1;text-align:left"><b>@${esc(el.dataset.val || "")}</b><br><span class="s">${esc(el.dataset.href || "")}</span></span></div>
            <div class="opt" onclick="window.open('${esc(el.dataset.href || "")}','_blank');this.closest('.sheet').remove();this.closest('.sheet-bg').remove()">باز کردن لینک</div>
            <div class="opt" onclick="if(navigator.clipboard)navigator.clipboard.writeText('${esc(el.dataset.href || "")}').then(()=>toast('لینک کپی شد')).catch(()=>toast('کپی نشد')); else toast('کپی نشد');this.closest('.sheet').remove();this.closest('.sheet-bg').remove();">کپی لینک</div>
            <div class="opt">بستن</div>`;
          document.body.appendChild(bg); document.body.appendChild(sh);
          bg.onclick = () => { bg.remove(); sh.remove(); };
          const close = sh.querySelector(".opt:last-child"); if (close) close.onclick = () => bg.click();
        });
      }
    }, 0);
  }
  return h;
}

async function othersProfileScreen(uid) {
  render(topbar("پروفایل", "بازگشت", navBackFn(homeScreen)) + `<div class="page"><div id="page-loading">${skeletonCards(5)}</div></div>`);
  const p = await loadGuard(document.querySelector(".page"), () => api("get_profile", { user_id: uid }), () => profileScreen(uid)).catch(e => netFail(e, true));
  const up = p.user_profile || {};
  const page = document.querySelector(".page");
  if (!up.user_id) { page.innerHTML = `<div class="empty-mini"><div class="e"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8h.01M12 11v5"/></svg></div><div class="s">${esc(p.error_message || "این پروفایل در دسترس نیست — شاید محافظت‌شده یا حذفشده باشد")}</div></div>`; return; }
  const soc = (k, base) => {
    const v = up[k];
    if (!v) return "";
    if (typeof v === "object") { const un = v.username || (v.url || "").split("/").filter(Boolean).pop() || ""; return un ? `<div class="s">${esc(k === "instagram" ? "اینستاگرام" : "توییتر")}: <a class="link" href="${esc(v.url || base + un)}" target="_blank" rel="noopener">@${esc(String(un))}</a></div>` : ""; }
    return `<div class="s">${esc(k === "instagram" ? "اینستاگرام" : "توییتر")}: <a class="link" href="${esc(base + String(v).replace("@", ""))}" target="_blank" rel="noopener">${esc(String(v))}</a></div>`;
  };
  const ig = soc("instagram", "https://instagram.com/");
  const tw = soc("twitter", "https://x.com/");
  /* فالبک صادقانه: شناسههای ثبتشده در بیو (مسیر واقعی وباپ) وقتی فیلد سرور خالی است */
  const bs = parseBioSocial(up.bio);
  const socFb = socialRowsHtml(tw ? "" : (bs.twitter || ""), ig ? "" : (bs.instagram || ""), (bs.twitter || bs.instagram) && !(tw || ig) ? SOC_LOCAL_NOTE : "");
  const mutual = up.mutual_follows || [];
  const clubs = up.social_clubs || up.clubs || [];
  const bioLinks = up.bio_links || [];
  const folBtn = `<button class="btn" id="op-follow"></button>`;
  const waveBtn = up.can_wave === true ? `<button class="btn gray" id="op-wave">سلام (ویو)</button>` : "";
  page.innerHTML = `
    <div class="card snap-banner" style="text-align:center">
      <div style="display:flex;justify-content:center">${avatarHtml(up, 84)}</div>
      <div class="t" style="margin-top:8px">${esc(up.name || "")} ${up.is_verified ? '<span class="pill" style="font-size:10px">تأییدشده</span>' : ""} ${up.is_public_figure ? '<span class="pill" style="font-size:10px">شخصیت عمومی</span>' : ""}</div>
      <div class="s">${esc(up.username || "")}</div>
      ${up.has_protected_profile ? '<div class="s">پروفایل محافظتشده</div>' : ""}
      ${(up.bio && stripBioSocial(up.bio)) ? `<div class="s" style="white-space:pre-wrap;margin-top:6px">${esc(stripBioSocial(up.bio))}</div>` : ""}
      ${socFb ? `<div style="margin-top:6px">${socFb}</div>` : ""}
      ${bioLinks.length ? `<div class="s">${bioLinks.map(l => `<a class="link" href="${esc(l.url || l)}" target="_blank">${esc((l.title || l.url || l).slice(0, 40))}</a>`).join(" · ")}</div>` : ""}
      <div class="s" style="margin-top:6px">
        ${typeof up.num_followers === "number" ? `<a class="link" id="op-fol">${toFaDigits(up.num_followers)} دنبالکننده</a> · ` : ""}<a class="link" id="op-fog">${toFaDigits(up.num_following ?? 0)} دنبالشده</a>${typeof up.num_cofollows === "number" ? " · " + toFaDigits(up.num_cofollows) + " مشترک" : ""}
      </div>
      ${up.url ? `<div class="s snap-ellip">لینک: <a class="link" href="${esc(up.url)}" target="_blank">${esc(up.url)}</a></div>` : ""}
      ${up.time_created ? `<div class="s">عضویت: ${toFaDigits(new Date(up.time_created).toLocaleDateString("fa-IR"))}</div>` : ""}
      ${up.invited_by_user_profile ? `<div class="s" style="cursor:pointer" onclick="profileScreen(${up.invited_by_user_profile.user_id})">دعوتکننده: ${esc(up.invited_by_user_profile.name || "")}</div>` : ""}
      ${up.invited_by_club ? `<div class="s">دعوتکنندهٔ هاوس: ${esc(up.invited_by_club.name || "")}</div>` : ""}
      ${typeof up.follows_me === "boolean" ? (up.follows_me ? (up.follow_status === "following" || followStore.has(up.user_id) ? '<div class="s" style="color:var(--blue);font-weight:600">متبادل — شما را دنبال میکند</div>' : '<div class="s">شما را دنبال میکند</div>') : "") : ""}
      ${up.display_language ? `<div class="s">زبان: ${esc(String(up.display_language))}</div>` : ""}
      ${up.is_guest_user ? '<div class="s">کاربر مهمان</div>' : ""}
      ${up.topics && up.topics.length ? `<div class="s">${up.topics.slice(0, 6).map(t => `<span class="pill">${esc(t.name || "")}</span>`).join(" ")}</div>` : ""}
    </div>
    <div>${folBtn} ${waveBtn}</div>
    ${mutual.length ? `<div class="sec-h"><span>دنبالکنندههای مشترک (${toFaDigits(up.mutual_follows_count ?? mutual.length)})</span></div><div class="cluster" style="display:flex;flex-wrap:wrap;gap:8px;padding:0 14px">${mutual.slice(0, 8).map(u => avatarHtml(u, 36)).join("")}</div><button class="btn sm" id="op-mutual">مشاهدهٔ همه</button>` : ""}
    ${clubs.length ? `<div class="sec-h"><span>هاوسها (${toFaDigits(up.social_clubs_count ?? clubs.length)})</span></div><div id="op-clubs"></div>` : ""}
    ${(up.upcoming_events || []).length ? `<div class="sec-h"><span>رویدادهای پیشرو</span></div><div id="op-events"></div>` : ""}
    <div class="sec-h"><span>کنشها</span></div>
    <div id="op-actions"></div>`;
  const clubsBox = document.getElementById("op-clubs");
  if (clubsBox) clubs.forEach(c => { const el = $(`<div class="card" style="display:flex;gap:10px;align-items:center"><div class="s" style="flex:1"><div class="t">${esc(c.name || "")}</div><div class="s">${toFaDigits(c.num_members ?? c.member_count ?? "?")} عضو</div></div><button class="mini">مشاهده</button></div>`); clubsBox.appendChild(el); });
  const evBox = document.getElementById("op-events");
  if (evBox) (up.upcoming_events || []).forEach(e => evBox.appendChild($(`<div class="card"><div class="t">${esc(e.name || e.title || "")}</div><div class="s">${toFaDigits(new Date(e.time_created || e.start_time || Date.now()).toLocaleString("fa-IR"))}</div></div>`)));
  const bgb = await api("get_user_badges", { user_id: uid }).catch(e => netFail(e, true));
  const bds = bgb.badges || bgb.user_badges || [];
  if (bds.length) page.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>نشانها — ${toFaDigits(bds.length)}</span></div><div style="display:flex;flex-wrap:wrap;gap:6px;padding:0 14px">${bds.slice(0, 12).map(b => `<span class="pill">${esc(b.name || b.badge || b.type || "")}</span>`).join("")}</div>`);
  // فالو — وضعیت واقعی سرور: follow_status پروفایل یا فالواستور سینکشده
  const fb = document.getElementById("op-follow");
  let opFollowing = up.follow_status === "following" || followStore.has(uid);
  const drawF = () => { fb.textContent = opFollowing ? "آنفالو" : (up.follow_status === "requested" ? "درخواست داده شد" : "دنبال کردن"); };
  drawF();
  fb.onclick = async () => {
    const r = await api(opFollowing ? "unfollow" : "follow", { user_id: uid });
    if (r.success !== false) { opFollowing = !opFollowing; up.follow_status = r.follow_status || (opFollowing ? "following" : "not_following"); drawF(); toast(opFollowing ? "دنبال شد" : "برداشته شد"); }
    else toast(r.error_message || "ناموفق");
  };
  const wb = document.getElementById("op-wave");
  if (wb) wb.onclick = async () => { /* بدنهٔ واقعی پرابشده: {to_user_profile_id, wave_id, source} — بدنهٔ قبلی {user_id} خطای 400 میداد */ const r = await api("send_wave", { to_user_profile_id: Number(uid), wave_id: "👋", source: 19 }); toast(r.error_message == null ? "سلام فرستاده شد" : (faSrvErr(r.error_message) || "ویو ارسال نشد")); };
  /* دکمهٔ مدیر فقط داخل userSheet اتاق معنا دارد؛ اینجا نه bg داریم نه س-sheet */
  document.getElementById("op-fog").onclick = () => peopleListScreen("get_following", "دنبالشدهها", uid);
  const ofol = document.getElementById("op-fol"); if (ofol) ofol.onclick = () => peopleListScreen("get_followers", "دنبالکنندهها", uid);
  /* چرخهٔ کشف: هاوسها (از همان up.social_clubs بالا — بدون fetch دوباره) + افراد تازه */
  const netBox = document.createElement("div");
  const page2 = document.querySelector(".page");
  page2.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>دنیای این کاربر — چرخهٔ کشف</span></div>`);
  page2.appendChild(netBox);
  (async () => {
    try {
      /* fetch دوبارهٔ هاوسها حذف شد (حسابرسی بند ۱۲): فهرست هاوسها همان up.social_clubs است که بالا رندر شده؛
         دکمهٔ عضویت روی آن ردیفها با چک عضویت خودِ کاربر داده میشود */
      const sug = await api("get_suggested_follows_all", {}).catch(e => netFail(e, true));
      const sgu = (sug.users || []).filter(x => String(x.user_id) !== String(uid));
      if (sgu.length) {
        netBox.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>افراد تازه برای کشف</span></div>`);
        sgu.slice(0, 6).forEach(u => {
          const el = $(`<div class="card" style="display:flex;gap:10px;align-items:center">${avatarHtml(u, 40)}<div style="flex:1;cursor:pointer"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username || "")}${folTxt(u)}</div></div></div>`);
          el.onclick = rowNav(() => profileScreen(u.user_id));
          appendFollowBtn(el, u);
          netBox.appendChild(el);
        });
      }
    } catch (e) { netBox.innerHTML = `<div class="note">دنیای این کاربر فعلاً بارگذاری نشد — چند لحظه بعد دوباره صفحه را باز کن</div>`; }
  })();
  /* ── ریپلیهای این کاربر (get_profile_replay_feed با user_id — پراب زنده: بدون user_id همیشه خالی) ── */
  const rpBox = document.createElement("div");
  page2.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>ریپلیها</span></div>`);
  page2.appendChild(rpBox);
  rpBox.innerHTML = skeletonCards(2);
  (async () => {
    try {
      const rr = await api("get_profile_replay_feed", { user_id: Number(uid) }).catch(e => netFail(e, true));
      const rs = rr.replays || [];
      rpBox.innerHTML = "";
      if (rs.length) rs.slice(0, 10).forEach(o => rpBox.appendChild(replayCard(o)));
      else rpBox.innerHTML = `<div class="note">${rr.success === false ? "ریپلیها موقتاً در دسترس نیستند — چند لحظه بعد دوباره امتحان کن" : "هنوز ریپلی ضبطشدهای از این کاربر نیست"}</div>`;
    } catch (e) { rpBox.innerHTML = `<div class="note">ریپلیها موقتاً در دسترس نیستند — چند لحظه بعد دوباره امتحان کن</div>`; }
  })();
  const mb = document.getElementById("op-mutual");
  if (mb) mb.onclick = () => mutualListScreen(mutual);
  /* کنشها در op-actions پایین رندر میشوند */
  /* ── عملیات تکمیلی پروفایل (نشست ۶) ── */
  const opBox = document.getElementById("op-actions");
  const opBtn = (label, fn, dim) => { const b = document.createElement("button"); b.className = "btn gray"; if (dim) b.style.opacity = ".7"; b.textContent = label; b.onclick = fn; opBox.appendChild(b); };
  const run2 = async (ep, body, ok) => { const r = await api(ep, body); toast(r.success !== false ? ok : (r.error_message || "ناموفق")); return r; };
  opBtn("مسدود کردن کاربر", () => iosModal("مسدود کردن", "از این کاربر، همهجا حذف میشود. مطمئنی؟", [{ t: "انصراف", k: "gray" }, { t: "مسدود کن", k: "red", f: () => run2("block", { user_id: Number(uid) }, "کاربر مسدود شد") }]));
  opBtn("گزارش تخلف", () => iosModal("گزارش تخلف", "این کاربر را گزارش میکنی؟", [{ t: "انصراف", k: "gray" }, { t: "گزارش", k: "red", f: () => run2("report_user", { user_id: uid, reason: "other" }, "گزارش ثبت شد") }]));
  /* اشتراکگذاری نمایه: endpoint اختصاصی ندارد — کپی لینک عمومی با یوزرنیم واقعی از سرور */
  if (up.username) opBtn("اشتراکگذاری نمایه", () => { const l = userLink(up.user_id); try { navigator.clipboard.writeText(l); toast("لینک نمایه کپی شد"); } catch (e) { toast(l); } });

}
function mutualListScreen(list) {
  render(topbar("مشترکها", "بازگشت", homeScreen) + `<div class="page"></div>`);
  const page = document.querySelector(".page");
  /* گارد شکل داده: پاسخ نامعتبر/آرایهنبودن هرگز کرش خاموش نمیسازد — حالت خالی صادقانه */
  const people = Array.isArray(list) ? list : [];
  if (!people.length) { page.innerHTML = `<div class="note">مشترکی میان شما نیست — هر فردی که هر دوی شما را دنبال کند همینجا میآید</div>`; return; }
  people.forEach(u => { if (!u || u.user_id == null) return; const el = userRow(u); page.appendChild(el); });
}

async function profileScreen(uid) {
  if (!uid && S.uid) uid = Number(S.uid);
  if (uid && String(uid) !== String(S.uid)) return othersProfileScreen(uid);
  render(topbar("پروفایل", "خانه", homeScreen) + `<div class="page snap-flat"><div id="page-loading">${skeletonCards(5)}</div></div>` + tabs("profile"));
  wireTabs();
  /* prof-1b: پاسخ نامعتبر/۴۲۹ هرگز نمای دیگران نمیسازد — حالت خطای صادقانه + تلاش دوباره */
  const p = await loadGuard(document.querySelector(".page"), () => api("get_profile", { user_id: uid }), () => profileScreen(uid)).catch(e => ({ success: false, error_message: (typeof e === "string" ? e : "") || "" }));
  const up = p.user_profile || {};
  const page = document.querySelector(".page");
  if (p.success === false || !up.user_id) {
    const em = faSrvErr(p.error_message) || friendlyApiErr(0, p.error_message) || p.error_message || "پاسخ سرور معتبر نبود — چند لحظه بعد دوباره امتحان کن";
    page.innerHTML = `<div class="note">پروفایل بارگذاری نشد — ${esc(em)}</div><button class="btn" id="pf-retry">تلاش دوباره</button>`;
    document.getElementById("pf-retry").onclick = () => profileScreen(uid);
    return;
  }
  /* لودتنهی: هر شش لودر جداگانه بالا میندازد، همزمان میروند؛ شکست هرکدام حالت خالی خودش را میسازد */
  const [clubsR, pollsR, repsR, feedR, savedR, wavesR] = await Promise.all([
    api("get_user_social_clubs", { user_id: uid }).catch(e => netFail(e, true)),
    api("get_profile_poll_feed", {}).catch(e => netFail(e, true)),
    api("get_profile_replay_feed", { user_id: Number(uid) }).catch(e => netFail(e, true)),
    api("get_profile_feed", { user_id: uid }).catch(e => netFail(e, true)),
    api("get_saved_replays").catch(e => netFail(e, true)),
    api("get_received_waves").catch(e => netFail(e, true)),
  ]);
  const polls = pollsR.polls || [];
  const reps = repsR.replays || [];
  const feed = feedR.items || [];
  const saved = savedR.replays || [];
  const waves = wavesR.waves || [];
  const isMe = String(uid) === String(S.uid);
  /* شبکههای اجتماعی خودم: فیلد سرور → شناسهٔ داخل بیو → localStorage، با آیکون و لینک و برچسب صادقانه */
  const myBs = parseBioSocial(up.bio);
  const myLs = getLocalSocial(uid);
  const myTw = up.twitter_username || myBs.twitter || myLs.twitter || "";
  const myIg = up.instagram_username || myBs.instagram || myLs.instagram || "";
  const mySoc = socialRowsHtml(myTw, myIg, (myTw || myIg) && !(up.twitter_username || up.instagram_username) ? SOC_LOCAL_NOTE : "");
  page.innerHTML = `
    <div class="card snap-banner" style="display:flex;gap:12px;align-items:center">${avatarHtml(up, 64)}
      <div><div class="t">${esc(up.name || "")}</div><div class="s">${esc(up.username || "")}</div>
      ${(up.bio && stripBioSocial(up.bio)) ? `<div class="s" style="white-space:pre-wrap;max-width:none;text-overflow:clip;overflow:visible">${esc(stripBioSocial(up.bio))}</div>` : ""}
      <div class="s">${typeof up.num_followers === "number" ? `<a class="link" id="pf-fol">${toFaDigits(up.num_followers)} دنبالکننده</a> · ` : ""}<a class="link" id="pf-fog">${toFaDigits(up.num_following ?? 0)} دنبالشده</a></div>
      <div class="s">${up.time_joined ? "عضویت: " + toFaDigits(new Date(up.time_joined).toLocaleDateString("fa-IR")) : ""}</div>
      ${mySoc ? `<div style="margin-top:4px">${mySoc}</div>` : ""}
      <div class="s">${(up.topics || []).slice(0, 5).map(t => esc(t.name || "")).join("، ")}</div></div></div>
    <div class="snap-badges">${(typeof up.num_gold === "number" ? `<span class="pill"><b>${esc(String(up.num_gold))}</b> <span>طلا</span></span>` : "")}
    ${(typeof up.karma === "number" ? `<span class="pill"><b>${esc(String(up.karma))}</b> <span>کارما</span></span>` : "")}
      ${waves.length ? `<span class="pill" id="pf-waves" style="cursor:pointer"><b>${esc(String(waves.length))}</b> <span>ویو</span></span>` : ""}</div>
    ${isMe ? "" : `<button class="btn" id="pf-follow"></button>`}
    <div class="sec-h" id="pf-hs-link" role="button" tabindex="0" style="cursor:pointer"><span>هاوسها</span></div><div class="row" id="houses"></div>
    <div class="sec-h"><span>فید پروفایل</span></div><div id="pfeed"></div>
    <div class="sec-h"><span>نظرسنجیها</span></div><div id="polls"></div>
    <div class="sec-h" id="pf-rp-link" role="button" tabindex="0" style="cursor:pointer"><span>پخشهای مجدد</span></div><div id="reps"></div>
    <div class="sec-h"><span>ذخیره‌شدهها</span></div><div id="saved"></div>
    ${isMe ? '<button class="btn gray" id="acc-set">تنظیمات حساب</button>' : ""}`;
  if (!isMe) {
    const fb = document.getElementById("pf-follow");
    let pfFollowing = up.follow_status === "following" || followStore.has(uid);
    const drawF = () => { fb.textContent = pfFollowing ? "آنفالو" : (up.follow_status === "requested" ? "درخواست داده شد" : "دنبال کردن"); };
    drawF();
    fb.onclick = async () => {
      const r = await api(pfFollowing ? "unfollow" : "follow", { user_id: uid });
      if (r.success) { pfFollowing = !pfFollowing; up.follow_status = r.follow_status || (pfFollowing ? "following" : "not_following"); drawF(); toast(pfFollowing ? "دنبال شد" : "برداشته شد"); } else toast(r.error_message || "ناموفق");
    };
  }
  document.getElementById("pf-fol") && (document.getElementById("pf-fol").onclick = () => profileListsScreen("followers", uid));
  document.getElementById("pf-fog") && (document.getElementById("pf-fog").onclick = () => profileListsScreen("following", uid));
  const hsLink = document.getElementById("pf-hs-link");
  if (hsLink) hsLink.onclick = () => profileListsScreen("houses", uid);
  const rpLink = document.getElementById("pf-rp-link");
  if (rpLink) rpLink.onclick = () => profileListsScreen("replays", uid);
  /* بجها در پروفایل خودم هم لود میشود (حسابرسی بند ۱۴) — تا حالا فقط پروفایل دیگران داشت */
  api("get_user_badges", { user_id: uid }).then(bgb => {
    const bds = (bgb && (bgb.badges || bgb.user_badges)) || [];
    if (bds.length) { const pg = document.querySelector(".page"); if (pg) pg.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>نشانها — ${toFaDigits(bds.length)}</span></div><div style="display:flex;flex-wrap:wrap;gap:6px;padding:0 14px">${bds.slice(0, 12).map(b => `<span class="pill">${esc(b.name || b.badge || b.type || "")}</span>`).join("")}</div>`); }
  }).catch(e => netFail(e, true));
  const wvPill = document.getElementById("pf-waves");
  if (wvPill) wvPill.onclick = () => {
    const bg = document.createElement("div"); bg.className = "sheet-bg";
    const sh = document.createElement("div"); sh.className = "sheet";
    sh.innerHTML = `<div class="sheet-title">ویوها</div><div id="wave-list"></div>
      <div class="row" style="margin-top:8px">
        <button class="mini" id="wv-cancel-all">لغو همهٔ ویوها</button>
        <button class="mini" id="wv-suspend">تعلیق ویوها</button>
        <button class="mini" id="wv-unsuspend">برداشتن تعلیق</button>
        <button class="mini" id="wv-initiated">ویوهای ارسالی من</button>
      </div>`;
    document.body.appendChild(bg); document.body.appendChild(sh);
    bg.onclick = () => { if (S._pingTimer) { clearInterval(S._pingTimer); S._pingTimer = null; } bg.remove(); sh.remove(); };
    const box = document.getElementById("wave-list");
    if (!waves.length) box.innerHTML = `<div class="note">ویوی دریافت نشده</div>`;
    waves.forEach(w => {
      const who = w.wav_user_profile || w.user_profile || {};
      const el = $("<div class=\"msg\" style=\"display:flex;gap:6px;align-items:center\">");
      el.appendChild($(`<span style="flex:1">${esc(who.name || "کاربر")}${w.wave_type ? " — " + esc(w.wave_type) : ""}</span>`));
      const ab = $("<button class=\"mini\">"); ab.textContent = "پذیرفتن";
      ab.onclick = async () => { const r = await api("accept_wave", { from_user_profile_id: who.user_id, wave_id: w.wave_id || w.id, source: 19 }); toast(r.success !== false ? "ویو پذیرفته شد" : (r.error_message || "پذیرفته نشد")); };
      const cb = $("<button class=\"mini\">"); cb.textContent = "لغو"; cb.style.opacity = ".7";
      cb.onclick = async () => { const r = await api("cancel_wave", { user_id: Number(S.uid), to_user_profile_id: who.user_id, source: 19 }); toast(r.success !== false ? "ویو لغو شد" : (r.error_message || "لغو نشد")); el.remove(); };
      el.appendChild(ab); el.appendChild(cb);
      box.appendChild(el);
    });
    document.getElementById("wv-cancel-all").onclick = async () => { const r = await api("cancel_waves", { user_id: Number(S.uid), source: 19 }); toast(r.success !== false ? "همهٔ ویوها لغو شد" : (r.error_message || "لغو نشد")); box.innerHTML = `<div class="note">ویوی باز نماند</div>`; };
    document.getElementById("wv-suspend").onclick = async () => { const r = await api("suspend_waves", { user_id: Number(S.uid) }); toast(r.success !== false ? "ویوها تعلیق شد" : (r.error_message || "تعلیق نشد")); };
    document.getElementById("wv-unsuspend").onclick = async () => { const r = await api("unsuspend_waves", { user_id: Number(S.uid) }); toast(r.success !== false ? "تعلیق برداشته شد" : (r.error_message || "ناموفق")); };
    document.getElementById("wv-initiated").onclick = async () => {
      const g = await api("get_initiated_waves?page=1&page_size=20", null).catch(e => netFail(e, true));
      const list = g.waves || g.users || g._value || [];
      const arr = Array.isArray(list) ? list : [];
      const el2 = $("<div class=\"note\">");
      el2.textContent = arr.length ? "ارسالی: " + arr.map(x => (x.user_profile || x.wav_user_profile || {}).name || "کاربر").join("، ") : "ویوی ارسالی ثبت نشد";
      box.prepend(el2);
    };
  };
  const h = document.getElementById("houses");
  (clubsR.social_clubs || []).forEach(c => { const el = $(`<div class="house" style="cursor:pointer"><div class="sq">${c.photo_url ? `<img src="${esc(c.photo_url)}" loading="lazy" onerror="this.remove()">` : esc((c.name || "?")[0])}</div><div class="n">${esc(c.name || "")}</div></div>`); el.onclick = () => clubScreen(c.social_club_id || c.slug || c.club_id || c.name); h.appendChild(el); });
  if (!(clubsR.social_clubs || []).length) h.innerHTML = `<div class="note" style="flex:1">هنوز عضو هاوسی نشده‌ای — از کاوش هاوسها را پیدا کن</div>`;

  const pf = document.getElementById("pfeed");
  /* فید پروفایل: شکست شبکه/سرور = پیام فارسی صادقانه (اسکلتون بیپایان ممنوع)،
     آیتمهای واقعی دو شکل دارند: {replay:{...}} از get_profile_feed و {channel:{...}} از پستهای اتاق */
  if (feedR.success === false) pf.innerHTML = `<div class="note">فید پروفایل موقتاً در دسترس نیست — چند لحظه بعد دوباره امتحان کن</div>`;
  else feed.slice(0, 8).forEach(it => {
    if (it.replay && typeof it.replay === "object") { pf.appendChild(replayCard(it.replay, false)); return; }
    const ch = it.channel || {};
    const el = $(`<div class="card" style="cursor:pointer"><div class="s">${esc(ch.topic || it.type || "")}</div></div>`);
    el.onclick = () => { if (ch.channel) roomScreen(ch.channel); };
    pf.appendChild(el);
  });
  if (feedR.success !== false && !feed.length) pf.innerHTML = `<div class="note">هنوز پستی در فید پروفایل نیست</div>`;
  const pl = document.getElementById("polls");
  polls.slice(0, 6).forEach(o => pl.appendChild($(`<div class="card"><div class="t">${esc(o.question || o.text || "")}</div></div>`)));
  if (!polls.length) pl.innerHTML = `<div class="note">هنوز نظرسنجیای نساخته‌ای</div>`;
  const rp = document.getElementById("reps");
  reps.slice(0, 10).forEach(o => rp.appendChild(replayCard(o)));
  if (!reps.length) rp.innerHTML = `<div class="note">هنوز پخش مجددی ضبط نشده</div>`;
  const sv = document.getElementById("saved");
  saved.slice(0, 8).forEach(o => {
    const ch = o.channel || o.replay || o;
    const el = replayCard(o, false);
    const row = document.createElement("div"); row.className = "row"; row.style.cssText = "margin-top:6px;display:flex;gap:6px";
    const ub = $("<button class=\"mini\">"); ub.textContent = "از ذخیره‌ها بردار"; ub.style.opacity = ".7";
    ub.onclick = async (ev) => { ev.stopPropagation(); const r = await api("unsave_replay", { channel: ch.channel, user_id: Number(S.uid) }); toast(r.success !== false ? "از ذخیره‌ها برداشته شد" : (r.error_message || "ناموفق")); if (r.success !== false) el.remove(); };
    row.appendChild(ub);
    el.appendChild(row);
    sv.appendChild(el);
  });
  if (!saved.length) sv.innerHTML = `<div class="note">چیزی ذخیره نکرده‌ای — از لیست بازپخشهای هاوس ذخیره کن</div>`;
  /* get_replays روی سرور فقط با social_club_id کار میکند (بدون آن خطای انگلیسی 400) —
     ریپلیهای هر هاوس در صفحهٔ خود هاوس رندر میشوند؛ فراخوانی بدون شناسه برداشته شد */
  const asEl = document.getElementById("acc-set");
  if (asEl) asEl.onclick = accountSettings;  // ویرایش پروفایل (فقط وقتی isMe رندر شده)
}
/* ── ریپلی: مدت فارسی + کارت ریپلی (پراب زنده: get_replays/get_profile_replay_feed →
   duration_ms، speakers[]، num_all، can_save/can_delete_replay) ── */
function fmtDur(ms) {
  const n = Number(ms);
  if (!n || n <= 0) return "";
  const s = Math.round(n / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  const p = (x) => String(x).padStart(2, "0");
  return toFaDigits(h ? h + ":" + p(m) + ":" + p(ss) : m + ":" + p(ss));
}
/* ── صفحهٔ لیست بازپخشهای هاوس (get_replays با social_club_id) ──
   پراب زندهٔ صفحه‌بندی واقعی (صادقانه): سرور page_size را نادیده میگیرد و در هر درخواست
   بلوک ثابت (بیش از ۱۹۰ آیتم در هاوس پرآمار) میدهد؛ صفحهبندی واقعی با next_cursor است —
   پاسخ صفحهٔ ۱ «next_cursor» میدهد و صفحهٔ بعد باید «next_cursor=<مقدار>&page=<شمرده» باشد؛
   کرسر یکمصرف است (استفادهٔ دوباره همان مقدار → خالی). پس ۱۰-تا-۱۰-رندر از استخر همان
   بلوک واقعی انجام میشود و وقتی استخر تمام شد صفحهٔ بعدی با کرسر تازه لود میشود؛ تا جایی
   که سرور دیگر آیتمی ندهد («به آخرین بازپخش رسیدی»). هیچ صفحهٔ جعلی ساخته نمیشود. */
function houseReplaysScreen(cid, name) {
  if (cid == null || String(cid) === "" ) { toast("شناسهٔ هاوس در دسترس نیست"); return; }
  render(topbar("بازپخشهای هاوس", "بازگشت", () => clubScreen(cid)) + `<div class="page"><div class="sec-h" style="margin-top:0"><span>${esc(name || "هاوس")}</span></div><div id="hrl-list"></div><div id="hrl-more"></div></div>`);
  const list = document.getElementById("hrl-list"), more = document.getElementById("hrl-more");
  const pool = [], seen = new Set();
  let cursor = null, pageNum = 1, ridx = 0, done = false, busy = false, skel = null;
  const setSkel = (n) => { more.innerHTML = n ? skeletonCards(n) : ""; };
  const note = (t) => { more.innerHTML = `<div class="note">${esc(t)}</div>`; };
  async function fetchPage() {
    if (busy || done) return;
    busy = true; setSkel(2);
    const q = pageNum === 1
      ? "social_club_id=" + encodeURIComponent(cid)
      : "social_club_id=" + encodeURIComponent(cid) + (cursor ? "&next_cursor=" + encodeURIComponent(cursor) + "&page=" + pageNum : "");
    const r = await api("get_replays?" + q, null).catch(e => netFail(e, true));
    busy = false;
    if (r.success === false) { done = true; setSkel(0); note(list.childElementCount ? "بقیهٔ بازپخشها لود نشد — پایین صفحه بکش تا دوباره امتحان شود" : "بازپخشها بارگذاری نشد — چند لحظه بعد دوباره امتحان کن"); return; }
    let added = 0;
    (r.replays || []).forEach(o => {
      const ch = o.channel || o.replay || o;
      const code = typeof ch === "string" ? ch : (ch.channel || "");
      if (!code || seen.has(code)) return;
      seen.add(code); pool.push(o); added++;
    });
    cursor = r.next_cursor || null;
    if (added) renderBatch();
    if (!pool.length) { done = true; setSkel(0); note("ریپلیای برای این هاوس ثبت نشده"); return; }
    if (!added && (!cursor || !(r.replays || []).length)) { done = true; setSkel(0); note("به آخرین بازپخش رسیدی"); return; }
    maybeFill();
  }
  function renderBatch() {
    const end = Math.min(ridx + 10, pool.length);
    for (; ridx < end; ridx++) {
      const card = replayCard(pool[ridx]);
      /* فیبل توسعهٔ ۳: شیت ریپلایرها + اشتراکگذاری روی هر کارت */
      const chx = pool[ridx].channel || pool[ridx].replay || pool[ridx];
      const code = typeof chx === "string" ? chx : (chx.channel || "");
      if (code) {
        const row = document.createElement("div"); row.className = "rp-acts";
        const b1 = document.createElement("button"); b1.className = "rp-replayers"; b1.textContent = "بازپخشکنندهها";
        b1.onclick = (e) => { e.stopPropagation(); replayersSheet(code); };
        const b2 = document.createElement("button"); b2.className = "rp-replayers"; b2.textContent = "اشتراکگذاری";
        b2.onclick = (e) => { e.stopPropagation(); replayShare(code); };
        row.append(b1, b2); card.appendChild(row);
      }
      list.appendChild(card);
    }
    if (ridx >= pool.length) maybeFill(); /* استخر تمام شد → صفحهٔ بعد؛ وگرنه منتظر اسکرول میمانیم */
  }
  function maybeFill() {
    if (done) return;
    if (ridx < pool.length) { renderBatch(); return; }
    if (!cursor) { done = true; setSkel(0); note("به آخرین بازپخش رسیدی"); return; }
    if (!skel) {
      skel = true; setSkel(2);
      fetchPage().then(() => { skel = null; });
    }
  }
  const nearBottom = () => (window.innerHeight + window.scrollY) >= document.body.scrollHeight - 700;
  const onScroll = () => { if (!document.getElementById("hrl-list")) { window.removeEventListener("scroll", onScroll); return; } if (nearBottom()) maybeFill(); };
  window.addEventListener("scroll", onScroll, { passive: true });
  fetchPage();
}
/* ── فیبل توسعهٔ ۳: شیت ریپلایرها (get_channel_replayers) — iOS sheet ── */
async function replayersSheet(ch) {
  const code = typeof ch === "string" ? ch : (ch.channel || "");
  if (!code) return toast("کد اتاق ریپلی در دسترس نیست");
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  bg.innerHTML = `<div class="sheet"><div class="sheet-title">بازپخشکنندهها</div><div class="rp-sheet-list" id="rpl-list">${skeletonCards(2)}</div></div>`;
  document.body.appendChild(bg);
  bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
  const r = await api("get_channel_replayers?channel=" + encodeURIComponent(code), null).catch(e => netFail(e, true));
  const list = document.getElementById("rpl-list"); if (!list) return;
  const us = r.user_profiles || r.replayers || r.users || [];
  if (!us.length) { list.innerHTML = `<div class="note">${r.success === false ? esc(r.error_message || "در دسترس نیست") : "بازپخشکنندهای ثبت نشده"}</div>`; return; }
  list.innerHTML = "";
  us.forEach(u => {
    const el = $(`<div class="rp-sheet-user">${avatarHtml(u, 40)}<div style="flex:1;min-width:0"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username || "")}${folTxt(u)}</div></div><span class="fb-slot"></span></div>`);
    appendFollowBtn(el.querySelector(".fb-slot"), u);
    el.onclick = () => { bg.remove(); profileScreen(u.user_id); };
    list.appendChild(el);
  });
}
/* ── فیبل توسعهٔ ۳: اشتراکگذاری لینک ریپلی (کپی + ثبت share واقعی) ── */
async function replayShare(code) {
  const l = roomLink(code);
  try { navigator.clipboard && navigator.clipboard.writeText(l); toast("لینک ریپلی کپی شد"); } catch (e) { toast(l); }
  api("record_external_channel_share", { channel: code, share_domain: "clipboard" }).catch(e => netFail(e, true));
}
function replayCard(r, showHouse) {
  /* دو شکل واقعی سرور: تو در تو (channel آبجکت) و تخت (channel کد رشته + بقیهٔ فیلدها در ریشه) */
  const ch = r.channel || r.replay || r;
  const flat = typeof ch === "string";
  const src = flat ? r : ch;
  const club = src.social_club || {};
  const dur = fmtDur(src.duration_ms ?? r.duration_ms);
  const sps = src.speakers || r.speakers || [];
  const names = sps.slice(0, 3).map(s => s.name || "").join("، ");
  const el = $(`<div class="card card-room replay-card" style="cursor:pointer">
    <div class="room-head"><span class="club-line">${showHouse !== false && club.photo_url ? `<img src="${esc(club.photo_url)}">` : ""}${showHouse !== false ? esc(club.name || "") : ""}</span><span class="dur-pill">مدت ${dur || "نامشخص"}</span></div>
    <div class="t">${esc(src.topic || "ریپلی")}</div>
    <div class="s">${names ? esc(names) + (sps.length > 3 ? " و " + toFaDigits(sps.length - 3) + " نفر دیگر" : "") : ""}${src.num_all != null ? (names ? " · " : "") + toFaDigits(src.num_all) + " شنونده" : (src.num_speakers != null ? (names ? " · " : "") + toFaDigits(src.num_speakers) + " گوینده" : "")}</div></div>`);
  el.onclick = rowNav(() => joinReplay(src, src === r ? null : r));
  return el;
}
/* صفحهٔ پخش ریپلی — همان زبان طراحی اتاق؛ صدا از پلیلیست HLS با پراکسی خودمان
   (join_replay_channel → audio_m3u8_url + primary_speaker_list_url؛ پراب زندهٔ نشست ریپلی) */
function joinReplay(ch, meta) {
  /* کد کانال از هر شکل سرور — کد واقعی رشتهٔ الفبایی است؛ شناسهٔ عددی کانال «Invalid channel ID»
     (۴۰۰) میدهد و علت توست «ورود به ریپلی نشد — درخواست پذیرفته نشد» بود */
  let code = "";
  const _c = ch.channel;
  if (typeof _c === "string" && _c) code = _c;
  else if (_c && typeof _c === "object") code = _c.channel || "";
  if (!code) code = ch.replay_channel || (ch.source_channel && ch.source_channel.channel) || "";
  if (!code || !/^[A-Za-z0-9]{5,32}$/.test(code)) { toast("این بازپخش پیدا نشد — از لیست بازپخشهای هاوس دوباره باز کن"); return; }
  /* بازگشت ≠ خروج (قانون کارفرما): ورود مجدد به همان ریپلی از نشست فعال — join_replay_channel دوباره زده نمیشود
     و عنصر Audio همان قبلی است؛ پس صدا از قطع برنمیگردد و مکان پخش حفظ میشود. */
  const resumed = !!(S._replay && S._replay.code === code && S._replayJoin && S._replayAudio);
  const metaEff = meta || (S._replayCtx && S._replayCtx.meta) || null;
  const chEff = (ch && (ch.channel || ch.topic || ch.channel_id)) ? ch : ((S._replayCtx && S._replayCtx.ch) || ch);
  (async () => {
    render(topbar("ریپلی", "بازگشت", homeScreen) + `<div class="page"><div id="page-loading">${skeletonCards(4)}</div></div>`);
    window.scrollTo(0, 0);
    const page = document.querySelector(".page");
    const r0 = resumed ? S._replayJoin : await api("join_replay_channel", { channel: code, channel_id: chEff.channel_id, reason: "listen" });
    /* upstream گاهی گذرا 401/503 میدهد — یک تلاش مجدد قبل از اعلام شکست (پراب زنده: تلاش دوم سبز) */
    const r = (!resumed && r0.success === false) ? await new Promise(res => setTimeout(() => api("join_replay_channel", { channel: code, channel_id: chEff.channel_id, reason: "listen" }).then(res, res), 2500)) : r0;
    if (r.success === false || !r.audio_m3u8_url && !r.source_channel) {
      /* خطای واقعی فقط یکبار — توست کوتاه فارسی + حالت خالی تمیز؛ هرگز پیام خام/ترسناک */
      const invalid = /invalid|not found|does not exist/i.test(String(r.error_message || ""));
      toast(invalid ? "این بازپخش پیدا نشد یا حذف شده است" : "ورود به بازپخش نشد — چند لحظه بعد دوباره امتحان کن");
      page.innerHTML = `<div class="note">این بازپخش الان در دسترس نیست — از لیست بازپخشهای هاوس دوباره امتحان کن</div>`;
      return;
    }
    const src = r.source_channel || chEff || {};
    const club = src.social_club || {};
    const durMs = Number((metaEff && metaEff.duration_ms) || 0);
    const pro = r.all_primary_speaker_user_profiles || [];
    /* اتحاد گویندهها: متادیتای فهرست + پروفایلهای اصلی پاسخ join — بدون تکرار */
    const _seenU = new Set();
    const sps = [...((metaEff && metaEff.speakers) || []), ...pro].filter(u => { const k = String(u.user_id || u.id || ""); if (!k || _seenU.has(k)) return false; _seenU.add(k); return true; });
    /* حذف ریپلی فقط با فلگ واقعی سرور (قانون ۱۱) — نه حدس نقش */
    const canDelReplay = !!(r.can_delete_replay || (metaEff && metaEff.can_delete_replay));
    const canHide = !!(r.can_hide_self_from_audience || (metaEff && metaEff.can_hide_replay));
    const canSave = (metaEff ? !!metaEff.can_save : true) && r.can_save !== false;
    const isSaved0 = !!(metaEff && metaEff.is_saved) || !!r.is_saved;
    /* نشست شنیدن ریپلی ثبت میشود: بازگشت به صفحهٔ دیگر پخش را نمیکشد؛ خروج فقط با دکمهٔ صریح */
    S._replay = { code, topic: src.topic || chEff.topic || "ریپلی" };
    S._replayJoin = r;
    S._replayCtx = { ch: chEff, meta: metaEff };
    try { localStorage.setItem("ch_replay", code); localStorage.setItem("ch_replay_t", String(Date.now())); } catch (e) {}
    page.innerHTML = `
      <div class="card rp-player">
        <div class="rp-top"><span class="club-line">${club.photo_url ? `<img src="${esc(club.photo_url)}">` : ""}${esc(club.name || "")}</span><span class="dur-pill">مدت ${fmtDur(durMs) || "نامشخص"}</span></div>
        <div class="rp-title">${esc(src.topic || ch.topic || "ریپلی")}</div>
        <div class="s rp-sub">${r.num_ever != null ? toFaDigits(r.num_ever) + " شنونده تاکنون · " : ""}${r.time_live_started ? "زنده: " + esc(new Date(r.time_live_started).toLocaleDateString("fa-IR")) : ""}${r.time_live_ended ? " تا " + esc(new Date(r.time_live_ended).toLocaleDateString("fa-IR")) : ""}</div>
        <div class="rp-ctl">
          <button class="rp-btn" id="rp-play" aria-label="پخش/توقف"><svg viewBox="0 0 24 24" id="rp-btn-ic"><path d="M8 5.5v13l11-6.5z"/></svg></button>
          <div class="rp-prog">
            <div class="rp-times"><span id="rp-cur">۰:۰۰</span><span id="rp-dur">${fmtDur(durMs)}</span></div>
            <input type="range" id="rp-seek" min="0" max="1000" value="0" aria-label="پیشرفت پخش">
          </div>
          <div class="rp-rates" id="rp-rates">
            <button class="rp-rate on" data-r="1">۱×</button>
            <button class="rp-rate" data-r="1.5">۱٫۵×</button>
            <button class="rp-rate" data-r="2">۲×</button>
          </div>
        </div>
        <div class="rp-nowrow" id="rp-nowrow" style="display:none">
          <span class="rp-now-av" id="rp-now-av"></span>
          <span class="rp-now" id="rp-now"></span>
        </div>
        <div class="note" id="rp-err" style="display:none;margin-top:8px"></div>
      </div>
      <div class="sec-h"><span>گویندهها</span></div><div id="rp-sps"></div>
      <div class="sec-h"><span>عملیات</span></div><div id="rp-acts" style="display:flex;gap:8px;flex-wrap:wrap;padding:0 14px"></div>`;
    /* اسکرول صفحه از بالای کارت پخشکننده شروع شود — نه وسط/بریده از رندر قبلی */
    window.scrollTo(0, 0);
    /* ── گویندهها از متادیتا ── */
    const spBox = document.getElementById("rp-sps");
    if (!sps.length) spBox.innerHTML = `<div class="note">فهرست گویندهها از سرور نیامد</div>`;
    sps.slice(0, 12).forEach(s => {
      const el = $(`<div class="card" style="display:flex;gap:10px;align-items:center">${avatarHtml(s, 40)}<div><div class="t">${esc(s.name || "کاربر")}</div><div class="s">${esc(s.username || "")}</div></div></div>`);
      if (s.user_id) el.onclick = rowNav(() => profileScreen(s.user_id));
      spBox.appendChild(el);
    });
    /* ── پخش صدا: HLS — سافاری بومی، بقیه با hls.js؛ رسانه از پراکسی خودمان میگذرد ── */
    const m3u8 = r.audio_m3u8_url || "";
    const uuid = (m3u8.match(/uuid_key=([^&]+)/) || [])[1] || "";
    let audio = S._replayAudio;
    if (!resumed || !audio) {
      audio = new Audio(); audio.preload = "none";
      audio.playsInline = true; audio.setAttribute("playsinline", ""); /* پسزمینهٔ موبایل: عنصر باید inline-قابل پخش باشد */
      const errBox = document.getElementById("rp-err");
      const rpFail = () => { if (errBox) { errBox.style.display = ""; errBox.textContent = "پخش صوتی ریپلی در این دستگاه یا شبکه در دسترس نشد — اتصال رسانه از سمت سرور ریپلی برقرار نشد؛ متادیتا و گویندهها پایین صفحه نمایش داده میشوند"; } };
      if (!uuid) { rpFail(); }
      else if (audio.canPlayType("application/vnd.apple.mpegurl")) { audio.src = "/rp/" + uuid; }
      else if (window.Hls && window.Hls.isSupported()) {
        const hls = new window.Hls(); hls.loadSource("/rp/" + uuid); hls.attachMedia(audio);
        hls.on(window.Hls.Events.ERROR, (e, d) => { if (d.fatal) rpFail(); });
      } else rpFail();
      audio.onerror = rpFail;
      audio.addEventListener("play", () => { updateMiniPlayer(); try { mediaSessionReplayArm((S._replay && S._replay.topic) || "ریپلی"); } catch (e) {} S._replayUserPaused = false; });
      audio.addEventListener("pause", () => updateMiniPlayer());
    }
    S._replayAudio = audio;
    const curEl = document.getElementById("rp-cur"), seekEl = document.getElementById("rp-seek"), nowEl = document.getElementById("rp-now");
    const sec = (t) => { const s = Math.floor(t || 0), m = Math.floor(s / 60); return toFaDigits(m + ":" + String(s % 60).padStart(2, "0")); };
    audio.addEventListener("loadedmetadata", () => { const d = document.getElementById("rp-dur"); if (d && audio.duration && isFinite(audio.duration)) d.textContent = sec(audio.duration); });
    /* ── گویندهٔ همین لحظه: ردیف آواتار + نام از speaker_transitions سرور ── */
    let trans = null;
    const spkUrl = String(r.primary_speaker_list_url || "");
    if (spkUrl.indexOf("https://replay-audio.clubhouseapi.com/") === 0) {
      fetch("/ra/" + spkUrl.slice("https://replay-audio.clubhouseapi.com/".length)).then(x => x.json()).then(j => { trans = j.speaker_transitions || j.transitions || null; }).catch(e => netFail(e, true));
    }
    const userOf = (id) => sps.find(x => String(x.user_id) === String(id));
    const nameOf = (id) => { const u = userOf(id); return u ? (u.name || "") : ""; };
    audio.addEventListener("timeupdate", () => {
      const t = audio.currentTime || 0;
      curEl.textContent = sec(t);
      const dur = (audio.duration && isFinite(audio.duration)) ? audio.duration : durMs / 1000;
      if (dur > 0) seekEl.value = Math.round(1000 * t / dur);
      if (trans && trans.length) {
        let cur = null;
        for (const tr of trans) { if (tr[0] <= t * 1000) cur = tr[1]; else break; }
        const nm = nameOf(cur);
        const row = document.getElementById("rp-nowrow");
        if (row) {
          if (nm) {
            row.style.display = "flex";
            nowEl.textContent = nm;
            const u = userOf(cur), av = document.getElementById("rp-now-av");
            if (av) av.innerHTML = u ? avatarHtml(u, 20) : "";
          } else row.style.display = "none";
        }
      }
    });
    seekEl.oninput = () => { const dur = (audio.duration && isFinite(audio.duration)) ? audio.duration : durMs / 1000; if (dur > 0) { audio.currentTime = seekEl.value / 1000 * dur; curEl.textContent = sec(audio.currentTime); } };
    const rateBox = document.getElementById("rp-rates");
    if (rateBox) rateBox.querySelectorAll(".rp-rate").forEach(b => {
      b.onclick = () => { audio.playbackRate = Number(b.dataset.r) || 1; rateBox.querySelectorAll(".rp-rate").forEach(x => x.classList.toggle("on", x === b)); };
    });
    const pb = document.getElementById("rp-play");
    const IC_PLAY = '<path d="M8 5.5v13l11-6.5z"/>', IC_PAUSE = '<path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/>';
    pb.onclick = async () => {
      try {
        const ico = document.getElementById("rp-btn-ic");
        if (audio.paused) { S._replayUserPaused = false; await audio.play(); ico.innerHTML = IC_PAUSE; }
        else { S._replayUserPaused = true; audio.pause(); ico.innerHTML = IC_PLAY; }
      } catch (e) { rpFail(); }
    };
    const acts = document.getElementById("rp-acts");
    /* ── دانلود واقعی ریپلی (پراب زنده: پلیلیست HLS ۴۴۴ قطعهٔ MPEG-TS ~۳۰ثانیهای؛ چون
       download_replay_audio برای این حساب success:false با پیام خالی میدهد، دانلود رسمی
       قطعهبهقطعه از پراکسی خودمان میشود: /rp/<uuid> → قطعههای /ra/… → چسباندن ترتیبی
       MPEG-TS → فایل .ts که در VLC/پلیرهای استاندارد پخش میشود. با نوار پیشرفت فارسی و
       امکان لغو؛ هیچ قطعهای دانلودنشده باقی نمیماند و درصد واقعی قطعهها نمایش داده میشود) ── */
    if (uuid) {
      const dlBtn = document.createElement("button"); dlBtn.className = "mini"; dlBtn.textContent = "دانلود ریپلی";
      const dlBox = document.createElement("div");
      dlBox.style.cssText = "display:none;width:100%;margin-top:6px";
      dlBox.innerHTML = `<div style="font-size:12px;color:var(--label-2,#667)" id="rp-dl-txt"></div>
        <div style="height:6px;border-radius:3px;background:var(--bg-2,#e6e8ee);margin-top:4px;overflow:hidden"><div id="rp-dl-bar" style="height:100%;width:0%;background:var(--blue,#3a7dfd);transition:width .3s"></div></div>`;
      document.querySelector(".rp-player").appendChild(dlBox);
      S._rpDlCancel = false;
      dlBtn.onclick = async (ev) => {
        ev.stopPropagation();
        if (S._rpDlCancel === "running") { S._rpDlCancel = true; return; } /* لغو دانلود در حال اجرا */
        S._rpDlCancel = "running";
        dlBtn.textContent = "لغو دانلود";
        dlBox.style.display = "";
        const txt = document.getElementById("rp-dl-txt"), bar = document.getElementById("rp-dl-bar");
        try {
          const plRes = await fetch("/rp/" + encodeURIComponent(uuid));
          if (!plRes.ok) throw new Error("playlist " + plRes.status);
          const plText = await plRes.text();
          const segs = plText.split("\n");
          const urls = [];
          for (let i = 0; i < segs.length; i++) {
            const ln = segs[i].trim();
            if (ln.startsWith("/ra/")) urls.push(ln);
            else if (ln.startsWith("https://replay-audio.clubhouseapi.com/")) urls.push("/ra/" + ln.slice("https://replay-audio.clubhouseapi.com/".length));
          }
          if (!urls.length) throw new Error("no segments");
          const total = urls.length, chunks = [];
          const faPct = (p) => toFaDigits(Math.round(p)) + "٪";
          let aborted = false;
          for (let i = 0; i < total; i++) {
            if (S._rpDlCancel === true) { aborted = true; break; }
            const rr = await fetch(urls[i]);
            if (!rr.ok) throw new Error("segment " + i + " " + rr.status);
            chunks.push(await rr.arrayBuffer());
            const p = 100 * (i + 1) / total;
            if (txt) txt.textContent = "دانلود ریپلی — قطعهٔ " + toFaDigits(i + 1) + " از " + toFaDigits(total) + " (" + faPct(p) + ")";
            if (bar) bar.style.width = p + "%";
          }
          if (aborted) { toast("دانلود لغو شد"); }
          else {
            const blob = new Blob(chunks, { type: "video/mp2t" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a"); a.href = url; a.download = "replay-" + code + ".ts"; a.click();
            setTimeout(() => URL.revokeObjectURL(url), 120000);
            toast("دانلود کامل شد — فایل صوتی ریپلی ذخیره شد");
          }
        } catch (e) {
          toast("دانلود ریپلی ناتمام ماند — دوباره امتحان کن");
          netFail(e, true);
        }
        S._rpDlCancel = false;
        dlBox.style.display = "none"; if (bar) bar.style.width = "0%";
        dlBtn.textContent = "دانلود ریپلی";
      };
      acts.appendChild(dlBtn);
    }
    if (S._pingTimer) clearInterval(S._pingTimer);
    S._pingTimer = setInterval(() => { if (pollDue("rping", 30000)) api("replay_active_ping", { channel: code, current_playback_offset: Math.round(audio.currentTime || 0) }).catch(e => netFail(e, true)); }, 30000);
    /* ── عملیات: ذخیره/برداشتن + شیت عملیات؛ حذف فقط با فلگ سرور ── */
    const run2 = async (ep, body, ok) => { const rr = await api(ep, body).catch(e => netFail(e, true)); toast(rr.success !== false ? ok : (rr.error_message || "ناموفق")); return rr; };
    if (canSave) {
      let saved = isSaved0;
      const sb = document.createElement("button"); sb.className = "mini"; sb.textContent = saved ? "از ذخیره‌ها بردار" : "ذخیرهٔ ریپلی";
      sb.onclick = async (ev) => {
        ev.stopPropagation();
        const rr = saved ? await api("unsave_replay", { channel: code, user_id: Number(S.uid) }) : await api("save_replay", { channel: code });
        if (rr.success !== false) { saved = !saved; sb.textContent = saved ? "از ذخیره‌ها بردار" : "ذخیرهٔ ریپلی"; toast(saved ? "ذخیره شد" : "از ذخیره‌ها برداشته شد"); }
        else toast(rr.error_message || "ناموفق");
      };
      acts.appendChild(sb);
    }
    const ob = document.createElement("button"); ob.className = "mini"; ob.textContent = "عملیات بیشتر";
    ob.onclick = () => {
      const rbg = document.createElement("div"); rbg.className = "sheet-bg";
      const rsh = document.createElement("div"); rsh.className = "sheet";
      rsh.innerHTML = `<div class="sheet-title">عملیات ریپلی</div><div class="opt" id="rp-chunk">قطعهٔ صوتی ریپلی </div><div class="opt" id="rp-dl">دانلود صدای ریپلی </div><div class="opt" id="rp-hide">پنهان کردن من از شنوندگان </div>${canDelReplay ? '<div class="opt" id="rp-del">حذف ریپلی </div>' : ''}<div class="opt" id="rp-close">بستن</div>`;
      document.body.appendChild(rbg); document.body.appendChild(rsh);
      rbg.onclick = () => { rbg.remove(); rsh.remove(); };
      document.getElementById("rp-close").onclick = () => rbg.click();
      document.getElementById("rp-chunk").onclick = async () => { rbg.click(); const off = prompt("افست شروع (ثانیه):", "0"); if (off === null) return; const rr = await api("get_replay_chunk", { channel: code, start_offset: Number(toEnDigits(off)) }).catch(e => netFail(e, true)); const u = rr.url || rr.audio_url || rr.chunk_url; toast(u ? "قطعهٔ صوتی آماده شد: " + String(u).slice(0, 60) : "قطعهای نبود" + (rr.success === false ? " (" + (rr.error_message || "") + ")" : "")); };
      document.getElementById("rp-dl").onclick = async () => { rbg.click(); const rr = await api("download_replay_audio", { channel: code }).catch(e => netFail(e, true)); const u = rr.url || rr.download_url; if (u) { const a = document.createElement("a"); a.href = u; a.download = "replay-" + code + ".m4a"; a.click(); toast("دانلود شروع شد"); } else toast("لینک دانلود نبود" + (rr.success === false ? " (" + (rr.error_message || "") + ")" : "")); };
      document.getElementById("rp-hide").onclick = async () => { rbg.click(); await run2("hide_self_from_replay_audience", { channel: code }, "از فهرست شنوندگان پنهان شدی"); };
      const confirmDelReplay = () => iosModal("حذف ریپلی", "این ریپلی برای همیشه حذف میشود. مطمئنی؟", [
        { t: "انصراف", k: "gray" },
        { t: "حذف", k: "red", f: async () => { const rr = await run2("delete_replay", { channel: code }, "ریپلی حذف شد"); if (rr.success !== false) { leaveReplayAll(); homeScreen(); } } }
      ]);
      if (canDelReplay) document.getElementById("rp-del").onclick = () => { rbg.click(); confirmDelReplay(); };
    };
    acts.appendChild(ob);
    /* خروج صریح از ریپلی: تنها مسیر توقف — بازگشت هرگز پخش را نمیبندد */
    const xb = document.createElement("button"); xb.className = "mini"; xb.textContent = "خروج از ریپلی";
    xb.onclick = () => { leaveReplayAll(); homeScreen(); };
    acts.appendChild(xb);
    /* ── زیرنویس ریپلی (فاز ۱ سرویس AI صوت به متن): پنل جمعشدنی زیر پخشکننده ── */
    if (uuid && S.token) rpSttPanel(code, audio, durMs);
  })();
}
/* ── زیرنویس ریپلی — پنل جمعشدنی با پرش زمانی و پیشرفت فارسی (فاز ۱ سرویس AI) ──
   تولید سمت سرور: صف تکپردازشی در stt_service.py + کش دیسکی؛ اینجا فقط وضعیت/
   متن مصرف میشود. خطها: نام گوینده (از speaker_transitions سرور) + زمان + متن؛
   کلیک روی خط → پرش پخش به همان لحظه. ریپلی بلندتر از ۲۰ دقیقه اول پیشنمایش
   ۵ دقیقهٔ اول میآید و «رونویسی کامل» فقط با تأیید صریح کاربر. */
function rpSttPanel(code, audio, durMs) {
  const card = document.querySelector(".rp-player");
  if (!card || document.getElementById("rp-stt-toggle")) return;
  const wrap = document.createElement("div");
  wrap.style.cssText = "margin-top:12px;border-top:1px solid var(--bg-2,#e6e8ee);padding-top:8px";
  wrap.innerHTML = `<button class="mini" id="rp-stt-toggle" aria-label="بازکردن زیرنویس ریپلی">زیرنویس ریپلی</button>
    <div id="rp-stt-panel" style="display:none;margin-top:8px">
      <div class="note" id="rp-stt-msg" style="margin:0">در حال آمادهسازی…</div>
      <div id="rp-stt-prog" style="display:none;margin-top:6px">
        <div style="font-size:12px;color:var(--label-2,#667)" id="rp-stt-ptxt"></div>
        <div style="height:6px;border-radius:3px;background:var(--bg-2,#e6e8ee);margin-top:4px;overflow:hidden"><div id="rp-stt-bar" style="height:100%;width:0%;background:var(--blue,#3a7dfd);transition:width .3s"></div></div>
      </div>
      <div id="rp-stt-lines" style="max-height:320px;overflow:auto;margin-top:8px"></div>
      <button class="mini" id="rp-stt-how" style="display:none;margin-top:8px">چگونه کار میکند</button>
      <div id="rp-stt-howbox" class="note" style="display:none;margin-top:6px;font-size:12px;line-height:1.9">
        <b>زنجیرهٔ ساخت زیرنویس:</b><br>
        ۱. قطعههای صوتی ریپلی (HLS، هرکدام حدود ۳۰ ثانیه) از پراکسی کلاب‌وب دانلود میشود.<br>
        ۲. هر قطعه با مدل فارسی <b>C1Tech/whisper_base_persian</b> (روی CPU سرور ما، در صف تکپردازشی) به متن تبدیل میشود.<br>
        ۳. زمان هر جمله با زمان شروع همان قطعه همترازی میشود.<br>
        ۴. گویندهٔ هر لحظه از «انتقالهای گوینده» خودِ سرور کلابهاوس میآید (شناسهٔ واقعی کاربر → نام از پروفایل)؛ اگر سرور فهرست گوینده نداده باشد، خطها فقط زمان و متن میگیرند.<br>
        ۵. نتیجه در سرور کش میشود تا دوباره تولید نشود؛ ریپلیهای بلندتر از ۲۰ دقیقه اول پیشنمایش ۵ دقیقهٔ اول میدهند و ادامه فقط با دکمهٔ «رونویسی کامل».
      </div>
      <button class="mini" id="rp-stt-full" style="display:none;margin-top:8px">رونویسی کامل</button>
    </div>`;
  card.appendChild(wrap);
  const sttPost = (body) => fetch("/stt/queue", { method: "POST",
    headers: { "Content-Type": "application/json", "X-CH-Token": S.token, "X-CH-UID": S.uid || "<0>" },
    body: JSON.stringify(body) }).then(r => r.json());
  const sttGet = (path) => fetch(path, { headers: { "X-CH-Token": S.token, "X-CH-UID": S.uid || "<0>" } }).then(r => r.json());
  const panel = document.getElementById("rp-stt-panel");
  const msgEl = document.getElementById("rp-stt-msg"), progEl = document.getElementById("rp-stt-prog");
  const pTxt = document.getElementById("rp-stt-ptxt"), pBar = document.getElementById("rp-stt-bar");
  const linesEl = document.getElementById("rp-stt-lines"), fullBtn = document.getElementById("rp-stt-full");
  const howBtn = document.getElementById("rp-stt-how"), howBox = document.getElementById("rp-stt-howbox");
  howBtn.style.display = "";
  howBtn.onclick = () => { howBox.style.display = howBox.style.display === "none" ? "" : "none"; };
  let pollTimer = null, rendered = false;
  const faTime = (ms) => { const s = Math.floor((ms || 0) / 1000), m = Math.floor(s / 60); return toFaDigits(m + ":" + String(s % 60).padStart(2, "0")); };
  const stopPoll = () => { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } };
  const pollTick = async () => {
    if (!panel || !panel.isConnected) { stopPoll(); return; }
    let st;
    try { st = await sttGet("/stt/status?channel=" + encodeURIComponent(code)); } catch (e) { return; }
    progEl.style.display = "none";
    if (st.state === "none") { ensure(); return; }
    if (st.state === "queued") {
      msgEl.textContent = st.queue_ahead > 0 ? "در صف رونویسی — سرور مشغول است، نوبت شما بعد از رونویسی فعلی میرسد" : "در صف رونویسی…";
      return;
    }
    if (st.state === "preparing" || st.state === "downloading") { msgEl.textContent = "در حال آمادهسازی — دریافت قطعههای صوت…"; return; }
    if (st.state === "running") {
      msgEl.textContent = "در حال رونویسی…";
      progEl.style.display = "";
      const done = st.done || 0, total = st.total || 0;
      if (total > 0) {
        pTxt.textContent = "در حال رونویسی… قطعهٔ " + toFaDigits(done) + " از " + toFaDigits(total);
        pBar.style.width = Math.round(100 * done / total) + "%";
      } else pTxt.textContent = "در حال رونویسی…";
      /* خطهای کششده تا همین لحظه هم نمایش داده میشوند — پنل خالی نمیماند */
      if (!linesEl.childElementCount) {
        try {
          const t = await sttGet("/stt/transcript?channel=" + encodeURIComponent(code));
          if (t.segments && t.segments.length) { renderTranscript(t); }
        } catch (e) {}
      }
      return;
    }
    if (st.state === "error") { msgEl.textContent = st.error || "رونویسی ناتمام ماند — دوباره امتحان کن"; stopPoll(); return; }
    if (st.state === "ready") {
      msgEl.style.display = "none";
      try {
        const t = await sttGet("/stt/transcript?channel=" + encodeURIComponent(code));
        renderTranscript(t);
        if (t.preview && !t.full) {
          fullBtn.style.display = "";
          fullBtn.textContent = "رونویسی کامل";
        } else fullBtn.style.display = "none";
      } catch (e) { msgEl.style.display = ""; msgEl.textContent = "متن رونویسی خوانده نشد — پنل را ببند و دوباره باز کن"; }
      stopPoll();
      return;
    }
  };
  const ensure = async () => {
    stopPoll();
    try {
      const st = await sttGet("/stt/status?channel=" + encodeURIComponent(code));
      if (st.state === "none") await sttPost({ channel: code, dur_ms: durMs || 0, full: false });
    } catch (e) { msgEl.textContent = "سرویس رونویسی در دسترس نشد — چند لحظه بعد دوباره پنل را باز کن"; return; }
    pollTick();
    pollTimer = setInterval(pollTick, 3000);
  };
  const renderTranscript = (t) => {
    linesEl.innerHTML = "";
    const segs = t.segments || [];
    if (!segs.length) { msgEl.style.display = ""; msgEl.textContent = "هنوز متنی آماده نشده"; return; }
    let renderedAny = false;
    segs.forEach(seg => {
      const spkName = t.spk_ok ? (seg.speaker || "") : "";
      if (seg.silent) return; /* قطعهٔ بیصدا — بدون خط جعلی */
      (seg.lines && seg.lines.length ? seg.lines : (seg.text ? [{ start: seg.start, text: seg.text }] : [])).forEach(ln => {
        if (!ln.text) return;
        renderedAny = true;
        const el = document.createElement("div");
        el.className = "rp-stt-ln";
        el.dataset.start = String(ln.start || seg.start || 0);
        el.style.cssText = "padding:7px 10px;border-radius:8px;font-size:13px;line-height:1.7;cursor:pointer";
        /* ردیف گوینده: عکس سمت چپ، نام سمت راست (در RTL نام در ابتدای خط قرار میگیرد) */
        const spkAvatar = spkName ? `<img class="rp-stt-av" src="https://clubhousestatic.blob.core.windows.net/static/avatars/default.png" alt="" onerror="this.style.display='none'">` : "";
        el.innerHTML = `<div class="rp-stt-head"><img class="rp-stt-av" src="https://clubhousestatic.blob.core.windows.net/static/avatars/default.png" alt="" onerror="this.remove()" style="margin-left:6px"><span style="font-size:11px;color:var(--label-2,#667)">${esc(spkName || "")}${spkName ? " · " : ""}${faTime(ln.start || seg.start)}</span></div><div>${esc(ln.text)}</div>`;
        const spkSeg = (seg.speaker_avatar || seg.avatar || (seg.speaker_user || {}).photo_url || "");
        if (spkSeg) { const im = el.querySelector(".rp-stt-av"); if (im) { im.src = spkSeg; im.onerror = () => im.remove(); } }
        el.onclick = () => {
          const at = (Number(el.dataset.start) || 0) / 1000 + 0.05;
          try { audio.currentTime = at; S._replayUserPaused = false; audio.play().catch(e => {}); toast("پخش از " + faTime(el.dataset.start)); } catch (e) {}
          hl(at * 1000);
        };
        linesEl.appendChild(el);
      });
    });
    if (!renderedAny) { msgEl.style.display = ""; msgEl.textContent = "در این بخش گفتگویی رونویسی نشد"; }
  };
  const hl = (ms) => {
    let best = null;
    linesEl.querySelectorAll(".rp-stt-ln").forEach(el => {
      const st = Number(el.dataset.start) || 0;
      el.style.background = "";
      if (st <= ms && (!best || st > Number(best.dataset.start))) best = el;
    });
    if (best) {
      best.style.background = "var(--bg-2,#eef1f7)";
      if (best.scrollIntoView) try { best.scrollIntoView({ block: "nearest" }); } catch (e) {}
    }
  };
  audio.addEventListener("timeupdate", () => { if (panel.style.display !== "none") hl((audio.currentTime || 0) * 1000); });
  fullBtn.onclick = () => {
    iosModal("رونویسی کامل", "رونویسی کامل این ریپلی روی سرور زمان زیادی میگیرد و در صف انجام میشود. ادامه میدهی؟", [
      { t: "انصراف", k: "gray" },
      { t: "رونویسی کامل", k: "blue", f: async () => {
          try { await sttPost({ channel: code, dur_ms: durMs || 0, full: true }); } catch (e) {}
          msgEl.style.display = ""; msgEl.textContent = "رونویسی کامل در صف گذاشته شد";
          fullBtn.style.display = "none";
          ensure();
        } }
    ]);
  };
  document.getElementById("rp-stt-toggle").onclick = () => {
    const open = panel.style.display === "none";
    panel.style.display = open ? "" : "none";
    if (open && !rendered) { rendered = true; ensure(); }
    else if (!open) stopPoll();
  };
}
/* خروج کامل از نشست ریپلی (توقف صدا + پینگ + پاکسازی حالت و کلیدهای localStorage) — فقط از دکمهٔ صریح صدا زده میشود */
function leaveReplayAll() {
  const rp = S._replay;
  if (S._pingTimer) { clearInterval(S._pingTimer); S._pingTimer = null; }
  if (rp && S._replayAudio) { try { S._replayAudio.pause(); S._replayAudio.removeAttribute("src"); } catch (e) {} }
  S._replay = null; S._replayJoin = null; S._replayCtx = null; S._replayAudio = null; S._replayUserPaused = true;
  bgAudioKeepAliveOff();
  try { localStorage.removeItem("ch_replay"); localStorage.removeItem("ch_replay_t"); } catch (e) {}
  const mp = document.getElementById("mini-player"); if (mp) mp.remove();
  const pill = document.getElementById("room-pill"); if (pill) pill.remove();
  if (rp) toast("پخش ریپلی متوقف شد");
}
/* بازگشت به ریپلی فعال از پیل/قرص — بدون join مجدد، همان عنصر Audio ادامه مییابد */
function openReplayPlayer() {
  if (S._replay && S._replayCtx) joinReplay(S._replayCtx.ch, S._replayCtx.meta);
}
/* ── تنظیمات: ناوبری درختی iOS — صفحهٔ اصلی + پنج زیرصفحهٔ کامل با دکمهٔ بازگشت ── */
/* ناوبری درختی iOS عمومی: backFn اختیاری — تنظیمات به تنظیمات، صفحات اصلی به مقصد خودشان برمیگردند */
function setSubShell(title, bodyHtml, backFn) {
  render(topbar(title, "بازگشت", backFn || (() => settingsScreen())) + `<div class="page">${bodyHtml}</div>`);
}
const SET_IC = {
  user: '<circle cx="12" cy="8.5" r="3.6"/><path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4s6.1 1.8 7.5 5.4"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  exit: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
  bell: '<path d="M18 15v-4a6 6 0 1 0-12 0v4l-2 3h16z"/><path d="M10 21h4"/>',
  shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
  check: '<path d="M5 13l4 4L19 7"/>',
  msg: '<path d="M4 5h16v11H9l-5 4z"/>',
  mode: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 0 0-5.2 5.2L4 17l3 3 5.3-5.3a4 4 0 0 0 5.2-5.2l-2.4 2.4-2.4-2.4z"/>',
  sub: '<path d="M4 11a8 8 0 0 1 16 0v5a2 2 0 0 1-2 2h-2v-6h4M4 16v-5h4v6H6a2 2 0 0 1-2-1z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
  upd: '<circle cx="12" cy="16" r="5"/><path d="M12 13.5v3M12 13.5l-1.3 1.3M12 13.5l1.3 1.3M7 9l-2-2h10a4 4 0 0 1 4 4"/>'
};
function setRowHtml(id, iconKey, color, title, sub, cls) {
  const chev = `<span class="set-chev" aria-hidden="true">‹</span>`;
  const icon = `<span class="set-ic" style="background:${color}"><svg viewBox="0 0 24 24" aria-hidden="true">${SET_IC[iconKey]}</svg></span>`;
  return `<div class="set-row${cls ? " " + cls : ""}" id="${id}" role="button" tabindex="0">${icon}<div class="set-txt"><div class="set-t">${title}</div>${sub ? `<div class="set-s">${sub}</div>` : ""}</div>${chev}</div>`;
}
/* صفحهٔ اصلی تنظیمات — هر ردیف به زیرصفحهٔ کامل میرود */
async function settingsScreen() {
  const page = document.querySelector(".page");
  if (!page) {
    render(topbar("تنظیمات", "بازگشت", () => S.token ? homeScreen() : loginScreen()) + `<div class="page"></div>`);
  }
  const p2 = document.querySelector(".page");
  p2.innerHTML = `
    <div class="set-group"><div class="set-gh">حساب</div><div class="set-card">
      ${setRowHtml("st-account", "user", "#0A84FF", "حساب", "ویرایش پروفایل و خروج از حساب")}
    </div></div>
    <div class="set-group"><div class="set-gh">اعلانها</div><div class="set-card">
      ${setRowHtml("st-notifs", "bell", "#FF9500", "اعلانها", "اتاقها، پیامهای مستقیم و توقف موقت")}
    </div></div>
    <div class="set-group"><div class="set-gh">حریم خصوصی</div><div class="set-card">
      ${setRowHtml("st-privacy", "shield", "#8E8E93", "حریم خصوصی", "مسدودشدهها و درخواستهای گفتگو")}
    </div></div>
    <div class="set-group"><div class="set-gh">زبان و ظاهر</div><div class="set-card">
      ${setRowHtml("st-lang", "globe", "#34C759", "زبان و ظاهر", "فیلتر زبان سالن و پوستهٔ روشن/تیره")}
    </div></div>
    <div class="set-group"><div class="set-gh">درباره</div><div class="set-card">
      ${setRowHtml("st-about", "info", "#AF52DE", "درباره و عیبیابی", "وضعیت سرور، اشتراکها و بررسی بروزرسانی")}
    </div></div>`;
  const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  bind("st-account", () => accountSection());
  bind("st-notifs", () => notifSettingsScreen());
  bind("st-privacy", () => privacyScreen());
  bind("st-lang", () => langScreen());
  bind("st-about", () => aboutScreen());
}
/* زیرصفحهٔ ۱ — حساب: ویرایش پروفایل + مشخصات حساب + خروج با مودال تأیید */
async function accountSection() {
  setSubShell("حساب", `
    <div class="set-group"><div class="set-card">
      ${setRowHtml("ac-profile", "user", "#0A84FF", "ویرایش پروفایل", "نام، بیو، شبکههای اجتماعی و تصویر")}
    </div></div>
    <div class="set-group"><div class="set-gh">مشخصات کامل حساب</div><div class="set-card" id="ac-info">
      <div class="set-row static"><div class="set-txt"><div class="set-s">بارگذاری…</div></div></div>
    </div></div>
    <div class="set-group"><div class="set-card">
      ${setRowHtml("ac-logout", "exit", "#FF3B30", "خروج از حساب", "با تأیید — نشست فعلی بسته میشود", "danger")}
    </div></div>`);
  document.getElementById("ac-profile").onclick = () => accountSettings();
  document.getElementById("ac-logout").onclick = () => iosModal("خروج از حساب", "از حساب کلاب‌وب خارج می‌شوید؟ برای ورود دوباره به کد پیامکی نیاز دارید.", [
    { t: "خروج", k: "red", f: () => {
      localStorage.removeItem("ch_token"); localStorage.removeItem("ch_uid"); localStorage.removeItem("ch_room"); localStorage.removeItem("ch_room_t");
      S.token = null; S.uid = null;
      toast("از حساب خارج شدید"); loginScreen();
    } },
    { t: "انصراف", k: "gray" }
  ]);
  const r0 = await api("get_settings", {}).catch(e => netFail(e, true));
  const box = document.getElementById("ac-info");
  if (!box) return;
  if (r0 && r0.success !== false) {
    /* فیلد اجتماعی سرور همیشه null است (200 جعلی) — فالبک صادقانه از بیو/localStorage */
    const ls0 = getLocalSocial(S.uid);
    const igVal = r0.instagram_username || ls0.instagram || "";
    const twVal = r0.twitter_username || ls0.twitter || "";
    const socTag = (v) => r0.instagram_username || r0.twitter_username ? "" : (v ? " — ثبتشده در کلاب‌وب" : "");
    const rows = [
      ["نامکاربری", r0.username],
      ["اینستاگرام", igVal ? igVal + socTag(igVal) : null],
      ["توییتر", twVal ? twVal + socTag(twVal) : null],
      ["ایمیل", r0.email],
      ["دورهٔ اعلان", r0.notifications_frequency != null ? "هر " + toFaDigits(r0.notifications_frequency) + " تیک" : null]
    ].filter(x => x[1] != null && x[1] !== "");
    box.innerHTML = rows.length
      ? rows.map(x => `<div class="set-row static"><div class="set-txt"><div class="set-t">${esc(x[0])}</div><div class="set-s" dir="auto">${esc(String(x[1]))}</div></div></div>`).join("")
      : `<div class="set-row static"><div class="set-txt"><div class="set-s">سرور فیلد مشخصات جداگانه نفرستاد — مشخصات از پروفایل خوانده میشود</div></div></div>`;
  } else {
    box.innerHTML = `<div class="set-row static"><div class="set-txt"><div class="set-t">خوانده نشد</div><div class="set-s">${esc((r0 && r0.error_message) || "خطای اتصال")}</div></div></div>`;
  }
}
/* زیرصفحهٔ ۳ — حریم خصوصی: مسدودشدهها + رفع مسدودی با مودال + حالت درخواست گفتگو + درخواست پیام */
async function privacyScreen() {
  setSubShell("حریم خصوصی", `
    <div class="set-group"><div class="set-gh">مسدودشدهها</div>
      <div class="set-card" id="pv-blocked"><div class="set-row static"><div class="set-txt"><div class="set-s">بارگذاری…</div></div></div></div>
    </div>
    <div class="set-group"><div class="set-gh">درخواست پیام و گفتگو</div><div class="set-card">
      <div class="set-row static"><div class="set-txt"><div class="set-t">درخواست پیام</div><div class="set-s" id="pv-mr-l">وضعیت فعلی را سرور نفرستاده — با انتخاب ثبت میشود</div></div>
        <span class="seg"><button class="seg-b" id="pv-mr-on">از همه</button><button class="seg-b" id="pv-mr-off">فقط دنبالشدهها</button></span></div>
      <div class="set-row static"><div class="set-txt"><div class="set-t">حالت درخواست گفتگو — در سرور قفل است</div><div class="set-s">اندپوینت update_conversation_request_mode همهٔ مقادیر پرابشده (۰ تا ۷ و رشتههای انگلیسی) را با «not a valid choice» رد میکند — نمایش غیرفعال و صادقانه</div></div></div>
    </div></div>`);
  const bl = document.getElementById("pv-blocked");
  const drawBlocked = async () => {
    const r = await api("get_blocked_users", {}).catch(e => netFail(e, true));
    if (!bl) return;
    const us = (r.blocked_users || r.users || []);
    if (r.success === false && !us.length) { bl.innerHTML = `<div class="set-row static"><div class="set-txt"><div class="set-t">فهرست خوانده نشد</div><div class="set-s">${esc(r.error_message || "خطای اتصال")}</div></div></div>`; return; }
    if (!us.length) { bl.innerHTML = `<div class="set-row static"><div class="set-txt"><div class="set-t">مسدودشدهای ندارید</div><div class="set-s">فهرست از سرور خوانده شد و خالی است</div></div></div>`; return; }
    bl.innerHTML = us.map(u => {
      const nm = esc(u.name || u.username || ("کاربر " + toFaDigits(u.user_id)));
      return `<div class="set-row"><div class="set-txt"><div class="set-t">${nm}</div>${u.username ? `<div class="set-s" dir="ltr" style="text-align:right">@${esc(u.username)}</div>` : ""}</div>
        <button class="btn sm" data-un="${esc(String(u.user_id))}">رفع مسدودی</button></div>`;
    }).join("");
    bl.querySelectorAll("[data-un]").forEach(b => b.onclick = (ev) => {
      ev.stopPropagation();
      iosModal("رفع مسدودی", "از این کاربر مسدودی برداشته شود؟ پیام و دعوت او دوباره به تو میرسد.", [
        { t: "رفع مسدودی", k: "red", f: async () => {
      const rr = await api("unblock", { user_id: Number(toEnDigits(b.dataset.un)) });
      if (rr.success !== false) { toast("مسدودی برداشته شد"); drawBlocked(); }
      else toast("رفع نشد — " + (rr.error_message || "ناموفق"));
    } },
    { t: "انصراف", k: "gray" }
      ]);
    });
  };
  drawBlocked();
  document.getElementById("pv-mr-on").onclick = async () => { const r = await api("enable_message_requests", {}); const l = document.getElementById("pv-mr-l"); if (r.success !== false) { toast("درخواست پیام روشن شد"); if (l) l.textContent = "آخرین انتخاب: از همه"; } else toast("ثبت نشد — " + (r.error_message || "")); };
  document.getElementById("pv-mr-off").onclick = async () => { const r = await api("disable_message_requests", {}); const l = document.getElementById("pv-mr-l"); if (r.success !== false) { toast("درخواست پیام خاموش شد"); if (l) l.textContent = "آخرین انتخاب: فقط دنبالشدهها"; } else toast("ثبت نشد — " + (r.error_message || "")); };
}
/* زیرصفحهٔ ۴ — زبان و ظاهر: انتخاب زبانها با تیک + پوستهٔ روشن/تیره */
async function langScreen() {
  setSubShell("زبان و ظاهر", `
    <div class="set-group"><div class="set-gh">پوستهٔ برنامه</div><div class="set-card">
      <div class="set-row static"><span class="set-ic" style="background:#FF9500"><svg viewBox="0 0 24 24" aria-hidden="true">${SET_IC.sun}</svg></span>
        <div class="set-txt"><div class="set-t">پوستهٔ برنامه</div><div class="set-s">${CH_THEME === "dark" ? "تیره" : "روشن (پیشفرض)"}</div></div>
        <span class="seg"><button class="seg-b${CH_THEME === "light" ? " on" : ""}" id="th-light">روشن</button><button class="seg-b${CH_THEME === "dark" ? " on" : ""}" id="th-dark">تیره</button></span></div>
    </div></div>
    <div class="set-group"><div class="set-gh">زبان — فیلتر محتوای سالن</div>
      <div class="set-card" id="langs"><div class="set-row static"><div class="set-txt"><div class="set-s">بارگذاری…</div></div></div></div>
      <button class="btn sm" id="lang-save">ذخیرهٔ زبانها</button>
    </div>`);
  document.getElementById("th-light").onclick = () => { setTheme("light"); langScreen(); };
  document.getElementById("th-dark").onclick = () => { setTheme("dark"); langScreen(); };
  const lp = await api("get_language_preferences", {}).catch(e => netFail(e, true));
  const prefs = lp.language_preferences || lp.preferences || [];
  const box = document.getElementById("langs");
  if (!box) return;
  const state = {};
  prefs.forEach(pp => { state[pp.language] = !!pp.selected; });
  const tick = `<span class="set-check"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg></span>`;
  const drawLangs = () => {
    const fa = prefs.filter(pp => pp.language === "fa" || (pp.native_name || "").includes("فارسی"));
    const others = prefs.filter(pp => !fa.includes(pp) && (state[pp.language] || ["en", "ar", "tr"].includes(pp.language)));
    const list = fa.concat(others);
    if (!list.length) { box.innerHTML = `<div class="set-row static"><div class="set-txt"><div class="set-s">فهرست زبانها از سرور خوانده نشد</div></div></div>`; return; }
    box.innerHTML = list.map(pp => `<div class="set-row lang" role="button" tabindex="0" data-l="${esc(pp.language)}">
      <div class="set-txt"><div class="set-t">${esc(pp.native_name || pp.language)}</div></div>${state[pp.language] ? tick : ""}</div>`).join("");
    box.querySelectorAll(".lang").forEach(el => el.onclick = () => { state[el.dataset.l] = !state[el.dataset.l]; drawLangs(); });
  };
  drawLangs();
  const sb = document.getElementById("lang-save");
  if (sb) sb.onclick = async () => {
    const body = { language_preferences: Object.keys(state).map(k => ({ language: k, selected: state[k] })) };
    const res = await api("update_language_preferences", body);
    toast(res.success ? "زبانها ذخیره شد" : "ذخیره نشد" + (res.error_message ? " — " + res.error_message : ""));
  };
}
/* زیرصفحهٔ ۵ — درباره و عیبیابی: وضعیت /diag، اشتراکها، بررسی بروزرسانی */
async function aboutScreen() {
  setSubShell("درباره و عیبیابی", `
    <div class="set-group"><div class="set-gh">وضعیت</div><div class="set-card">
      <div class="set-row static"><span class="set-ic" style="background:#34C759"><svg viewBox="0 0 24 24" aria-hidden="true">${SET_IC.globe}</svg></span>
        <div class="set-txt"><div class="set-t">سرور کلاب‌وب</div><div class="set-s" id="ab-status">در حال بررسی…</div></div></div>
      <div class="set-row static"><span class="set-ic" style="background:#8E8E93"><svg viewBox="0 0 24 24" aria-hidden="true">${SET_IC.info}</svg></span>
        <div class="set-txt"><div class="set-t">نسخه</div><div class="set-s">کلاب‌وب — نسخهٔ وب</div></div></div>
    </div></div>
    <div class="set-group"><div class="set-gh">اشتراکها</div><div class="set-card" id="ab-subs">
      <div class="set-row static"><div class="set-txt"><div class="set-s">بارگذاری…</div></div></div>
    </div></div>
    <div class="set-group"><div class="set-card">
      ${setRowHtml("ab-upd", "upd", "#0A84FF", "بررسی بروزرسانی برنامه", "پرس و جو از سرور کلابهاوس")}
      ${setRowHtml("ab-diag", "wrench", "#FF9500", "گزارش عیبیابی", "لاگ فنی اتصال و دستگاه")}
    </div></div>`);
  fetch("/diag").then(r => { const el = document.getElementById("ab-status"); if (el) el.textContent = r.ok ? "سرور در دسترس است" : "سرور پاسخ نداد"; })
    .catch(() => { const el = document.getElementById("ab-status"); if (el) el.textContent = "سرور در دسترس نیست"; });
  const sb = document.getElementById("ab-subs");
  if (sb) sb.innerHTML = `<div class="set-row static"><div class="set-txt"><div class="set-t">اشتراکهای اعلان — در سرور در دسترس نیست</div><div class="set-s">اندپوینت get_subscription_tokens روی سرور کلابهاوس وجود ندارد (پاسخ 404) — نمایش غیرفعال و صادقانه</div></div></div>`;
  document.getElementById("ab-upd").onclick = async () => {
    const rr = await api("check_for_update", {}).catch(e => netFail(e, true));
    toast(rr.success !== false ? "بررسی بروزرسانی: " + (rr.new_version || rr.version || "برنامه بهروز است") : (rr.error_message || "بررسی نشد"));
  };
  document.getElementById("ab-diag").onclick = () => diagScreen();
}
/* ── ویرایش پروفایل (بازطراحی iOS): کارتهای بخشبندی، label شناور، شمارندهٔ زندهٔ بیو،
   اعتبارسنجی نامکاربری، آپلود واقعی عکس با برش دایرهای، دکمهٔ ذخیرهٔ شناور + خواندن مجدد تأییدی ── */
async function accountSettings() {
  const r0 = await api("get_account_settings", {}).catch(e => netFail(e, true));
  const meP = await api("get_profile", { user_id: Number(S.uid) }).catch(e => netFail(e, true));
  const up = (meP && meP.user_profile) || {};
  /* بیو ویرایشی همیشه بدون پسوند اجتماعی — پسوند هنگام ذخیره از مقدار فیلدهای اجتماعی ساخته میشود */
  const orig = {
    name: up.name || "",
    bio: stripBioSocial(up.bio || up.bio_short || ""),
    username: up.username || (r0 && r0.username) || "",
    instagram_username: up.instagram_username || (parseBioSocial(up.bio).instagram) || getLocalSocial(S.uid).instagram || "",
    twitter_username: up.twitter_username || (parseBioSocial(up.bio).twitter) || getLocalSocial(S.uid).twitter || "",
    photo_url: up.photo_url || ""
  };
  /* endpoint واقعی هر فیلد — هر کدام جدا ذخیره میشوند، بعد از ذخیره با get_profile تأیید میشوند
     فیلدهای اجتماعی (soc:true) از مسیر بیو ذخیره میشوند — endpointهای اختصاصی سرور 200 جعلی میدهند */
  const FIELDS = [
    { id: "name", key: "name", ep: "update_name", sec: "id", label: "نام نمایشی", ph: "نام تو", max: 50 },
    { id: "bio", key: "bio", ep: "update_bio", sec: "id", label: "بیو (معرفی)", ph: "چند جمله دربارهٔ خودت", ta: true, max: 160, counter: true },
    { id: "username", key: "username", ep: "update_username", sec: "un", label: "نام‌کاربری", ph: "مثلاً ali_karimi", re: /^[A-Za-z0-9._]{2,30}$/, ltr: true,
      hint: "فقط حروف لاتین، عدد، نقطه و زیرخط — ۲ تا ۳۰ نویسه، بدون @. سرور نام‌کاربری را فقط یکبار میپذیرد." },
    { id: "instagram_username", key: "instagram_username", ep: "update_bio", sec: "soc", soc: true, label: "اینستاگرام", ph: "شناسهٔ اینستاگرام", re: /^[A-Za-z0-9._]{1,30}$/, ltr: true,
      hint: "بدون @ — این مقدار در بیو پروفایل ثبت میشود (سرور کلابهاوس فیلد جداگانهٔ اینستاگرام را نمیپذیرد — پراب زنده: 200 جعلی بدون ذخیره)" },
    { id: "twitter_username", key: "twitter_username", ep: "update_bio", sec: "soc", soc: true, label: "توییتر", ph: "شناسهٔ توییتر", re: /^[A-Za-z0-9_]{1,15}$/, ltr: true,
      hint: "بدون @ — حداکثر ۱۵ نویسه — این مقدار در بیو پروفایل ثبت میشود (سرور کلابهاوس فیلد جداگانهٔ توییتر را نمیپذیرد — پراب زنده: 200 جعلی بدون ذخیره)" },
  ];
  const SECS = { id: "هویت", un: "نام‌کاربری", soc: "شبکههای اجتماعی — در بیو پروفایل ثبت میشود" };
  const fieldHtml = (f) => {
    const v = esc(orig[f.key] || "");
    const ctl = f.ta
      ? `<textarea id="ed-${f.id}" rows="3" placeholder=" ">${v}</textarea>`
      : `<input id="ed-${f.id}" placeholder=" " autocomplete="off" ${f.ltr ? 'dir="ltr" style="text-align:left"' : ""} value="${v}">`;
    const counter = f.counter ? `<div class="ed-count" id="cnt-${f.id}"></div>` : "";
    const hint = f.hint ? `<div class="ed-hint">${f.hint}</div>` : "";
    const st = `<div class="ed-status" id="st-${f.id}" hidden></div>`;
    return `<div class="fld ${v ? "has-val" : ""}" id="fl-${f.id}"><label for="ed-${f.id}">${f.label}</label>${ctl}${counter}${hint}${st}</div>`;
  };
  const secHtml = (sk) => {
    const parts = FIELDS.filter(f => f.sec === sk).map(fieldHtml).join("");
    return `<div class="card ed-card"><div class="ed-card-t">${SECS[sk]}</div>${parts}</div>`;
  };
  /* ── تنظیمات تکمیلی: گروههای set-row با کنش واقعی — زندهٔ تأییدشده فعال، مردهٔ 404 صادقانه غیرفعال ── */
  const topics = Array.isArray(up.topics) ? up.topics.map(x => (x && (x.name || x.topic || x)) || "").filter(Boolean) : [];
  const chipsHtml = topics.length
    ? topics.map(t => `<span class="chip">${esc(String(t))}</span>`).join("")
    : `<span class="ed-hint" style="margin:0">هنوز موضوعی ثبت نشده است</span>`;
  const deadRow = (t, eps, why) => `<div class="set-row static dead" role="button" aria-disabled="true" title="${esc(eps)} — 404">
    <div class="set-txt"><div class="set-t">${t}</div><div class="set-s">${esc(why)}</div></div><span class="set-chev" style="opacity:.18" aria-hidden="true">‹</span></div>`;
  /* کنش زندهٔ تأییدشده: update_nsfw_status بدنهٔ {hide_nsfw} — پراب 200 موفق (400 بدون فیلد و 200 با فیلد ثبت شد) */
  const nsfwOn = !!(r0 && (r0.has_enabled_nsfw || r0.hide_nsfw));
  render(topbar("ویرایش پروفایل", "بازگشت", () => settingsScreen()) + `<div class="page ed-page">
    ${secHtml("id")}
    ${secHtml("un")}
    ${secHtml("soc")}
    <div class="card ed-card">
      <div class="ed-card-t">تصویر پروفایل</div>
      <div class="ed-photo">
        <div class="ed-avatar" id="ed-av">${orig.photo_url ? `<img src="${esc(orig.photo_url)}" alt="" onerror="this.remove()">` : esc((orig.name || "؟")[0])}</div>
        <div class="ed-pcol">
          <button class="ed-pick" id="ed-pick">انتخاب عکس</button>
          <div class="ed-hint">عکس بهصورت دایرهای برش میخورد و آپلود واقعی میشود</div>
        </div>
      </div>
      <div class="ed-status" id="st-photo" hidden></div>
      <input type="file" id="ed-file" accept="image/*" hidden>
      <div class="ed-note">تغییر شماره و ایمیل فقط از اپ رسمی با تأیید پیامکی سرور انجام میشود — در وب پشتیبانی نمیشود</div>
    </div>
    <div class="ed-gt">موضوعات علاقه</div>
    <div class="set-card">
      <div class="ed-chips" id="ed-chips">${chipsHtml}</div>
      ${deadRow("افزودن موضوع تازه", "add_user_topic", "اندپوینت ثبت موضوع روی سرور پاسخ 404 میدهد — فعلاً غیرفعال")}
      ${deadRow("برداشتن موضوع من", "remove_user_topic", "اندپوینت حذف موضوع روی سرور پاسخ 404 میدهد — فعلاً غیرفعال")}
      ${deadRow("ویرایش موضوع کاربری", "update_user_topic", "اندپوینت ویرایش موضوع روی سرور پاسخ 404 میدهد — فعلاً غیرفعال")}
      ${deadRow("انتخاب از فهرست موضوعات", "update_user_interests · get_all_topics", "اندپوینتهای فهرست و انتخاب موضوعات روی سرور 404 میدهند — فعلاً غیرفعال")}
    </div>
    <div class="ed-gt">موقعیت</div>
    <div class="set-card">
      ${deadRow("موقعیت مکانی", "update_user_location · autocomplete_location", "اندپوینتهای موقعیت روی سرور 404 میدهند — فعلاً غیرفعال")}
    </div>
    <div class="ed-gt">وضعیت حساب</div>
    <div class="set-card">
      <div class="set-row" id="ed-nsfw" role="switch" aria-checked="${nsfwOn}" tabindex="0">
        <div class="set-txt"><div class="set-t">پنهان کردن محتوای حساس</div><div class="set-s" id="ed-nsfw-s">${nsfwOn ? "روشن — محتوای حساس پنهان میشود" : "خاموش — همهٔ محتوا نمایش داده میشود"}</div></div>
        <span class="switch ${nsfwOn ? "on" : ""}" id="ed-nsfw-sw" aria-hidden="true"><span class="knob"></span></span>
      </div>
      ${deadRow("مشخصات نمایشی حساب", "update_user_display_info", "اندپوینت مشخصات نمایشی روی سرور پاسخ 404 میدهد — فعلاً غیرفعال")}
    </div>
    <div class="ed-gt">سیاست دنبال شدن و جامعه</div>
    <div class="set-card">
      ${deadRow("اجازهٔ دنبال شدن", "update_is_follow_allowed", "اندپوینت روی سرور پاسخ 404 میدهد — فعلاً غیرفعال")}
      ${deadRow("جامعه باشد", "update_is_community", "اندپوینت روی سرور پاسخ 404 میدهد — فعلاً غیرفعال")}
      ${deadRow("درخواست عضویت", "update_is_ask_to_join_allowed", "اندپوینت روی سرور پاسخ 404 میدهد — فعلاً غیرفعال")}
      ${deadRow("عضویت باز", "update_is_membership_open", "اندپوینت روی سرور پاسخ 404 میدهد — فعلاً غیرفعال")}
      ${deadRow("عضویت خصوصی", "update_is_membership_private", "اندپوینت روی سرور پاسخ 404 میدهد — فعلاً غیرفعال")}
    </div>
  </div>
  <button class="ed-save" id="ed-save"><span class="ed-spin" hidden></span><span id="ed-save-t">ذخیرهٔ تغییرات</span></button>`);
  /* label شناور: مقدار یا فوکوس → بالا میرود */
  FIELDS.forEach(f => {
    const el = document.getElementById("ed-" + f.id), fl = document.getElementById("fl-" + f.id);
    if (!el || !fl) return;
    el.addEventListener("focus", () => fl.classList.add("has-val"));
    el.addEventListener("blur", () => { if (!el.value.trim()) fl.classList.remove("has-val"); });
    el.addEventListener("input", () => {
      fl.classList.toggle("has-val", !!el.value.trim());
      if (f.counter) drawCount(f);
      refreshSave();
    });
    if (f.counter) drawCount(f);
  });
  /* شمارندهٔ زندهٔ فارسی بیو */
  function drawCount(f) {
    const el = document.getElementById("ed-" + f.id), c = document.getElementById("cnt-" + f.id);
    if (!el || !c) return;
    const n = el.value.length;
    c.textContent = toFaDigits(n) + " از " + toFaDigits(f.max) + " نویسه";
    c.classList.toggle("over", n > f.max);
  }
  const setStatus = (id, msg, kind) => {
    const el = document.getElementById("st-" + id);
    if (!el) return;
    el.hidden = !msg;
    el.textContent = msg || "";
    el.className = "ed-status" + (kind ? " " + kind : "");
  };
  /* خواندن مجدد تأییدی: ذخیره → get_profile → تطبیق — با کلید کش تازه (پارامتر نادیدهگرفتهشدهٔ سرور)
     تا پاسخ کش ۱۲۰ثانیهای get_profile «ثبت شد اما نمایش نمیدهد» جعلی نسازد */
  const verifySaved = async (key, want) => {
    /* خواندن upstream بلافاصله بعد از mutate گاهی کهنه میآید — تا ۳ بار با فاصله چک کن */
    for (let i = 0; i < 3; i++) {
      if (i) await new Promise(rs => setTimeout(rs, 1100 * i));
      const p = await api("get_profile", { user_id: Number(S.uid), _nocache: true, _v: Date.now() }).catch(() => null);
      if (p && p.user_profile) {
        if (p.user_profile[key] === want) return true;
      }
    }
    return false;
  };
  /* اعتبارسنجی سمت کلاینت — خطای دقیق فارسی قبل از ضربه به سرور */
  const validate = (f, v) => {
    if (f.re && !f.re.test(v)) return "قالب درست نیست — " + (f.id === "username" ? "فقط حروف لاتین، عدد، نقطه و زیرخط، بین ۲ تا ۳۰ نویسه" : "فقط حروف لاتین و نویسههای مجاز شناسه");
    if (f.max && v.length > f.max) return "بیشتر از " + toFaDigits(f.max) + " نویسه مجاز نیست";
    return "";
  };
  const mapSrv = (em) => {
    const s = String(em || "");
    if (/can no longer be changed/i.test(s)) return "این مورد فقط یکبار قابل ثبت است و قبلاً ثبت شده — تغییر بعدی از سمت سرور پذیرفته نمیشود";
    if (/empty image/i.test(s)) return "سرور عکس را نپذیرفت — فایل تصویر معتبر نیست";
    if (/photo histor|full size|update your app/i.test(s)) return "تغییر عکس پروفایل در سرور کلابهاوس فعلاً قفل است — نسخهٔ جدید اپ رسمی لازم است";
    return faSrvErr(s) || friendlyApiErr(0, s) || "";
  };
  /* ذخیرهٔ یک فیلد: حالت لودینگ → endpoint واقعی → خطای دقیق فارسی → خواندن مجدد تأییدی */
  const socInputs = () => ({
    twitter_username: (document.getElementById("ed-twitter_username") || { value: "" }).value.trim(),
    instagram_username: (document.getElementById("ed-instagram_username") || { value: "" }).value.trim(),
  });
  const saveOne = async (f) => {
    const el = document.getElementById("ed-" + f.id);
    const v = el.value.trim();
    const bad = validate(f, v);
    if (bad) { setStatus(f.id, bad, "err"); return false; }
    setStatus(f.id, "در حال ذخیره…", "wait");
    /* فیلد بیو و فیلدهای اجتماعی همگی از مسیر واقعی update_bio میروند:
       بیو پایه از ورودی بیو، پسوند از ورودیهای اجتماعی — هر سه فیلد همیشه یکپارچه ذخیره میشوند */
    if (f.id === "bio" || f.soc) {
      const bioEl = document.getElementById("ed-bio");
      const base = bioEl ? bioEl.value.trim() : orig.bio;
      const soc = socInputs();
      const nb = buildBioSocial(base, soc.twitter_username, soc.instagram_username);
      if (nb.length > 160) { setStatus(f.id, "جمع بیو و شناسهها بیش از ۱۶۰ نویسه شد — بیو یا شناسهها را کوتاهتر کن", "err"); return false; }
      const rr2 = await api("update_bio", { bio: nb }).catch(e => ({ success: false, error_message: typeof e === "string" ? e : "" }));
      if (rr2.success === false) {
        setStatus(f.id, mapSrv(rr2.error_message) || "ذخیره نشد — چند لحظه بعد دوباره امتحان کن", "err");
        return false;
      }
      saveLocalSocial(S.uid, soc);
      const ok = await verifySaved("bio", nb);
      if (ok === true) {
        orig.bio = base;
        orig.instagram_username = soc.instagram_username;
        orig.twitter_username = soc.twitter_username;
        if (f.soc) setStatus(f.id, "ثبت شد — در بیو پروفایل ذخیره و نمایش داده میشود (فیلد جداگانهٔ سرور این مقدار را نگه نمیدارد)", "ok");
        else setStatus(f.id, "ذخیره شد — سرور تأیید کرد", "ok");
        return true;
      }
      if (ok === false) { setStatus(f.id, "ثبت شد اما سرور هنوز نمایش نمیدهد — چند لحظه بعد صفحه را باز کن", "warn"); return true; }
      setStatus(f.id, "ذخیره شد اما تأیید مجدد ممکن نشد", "warn");
      return true;
    }
    const rr = await api(f.ep, { [f.key]: v }).catch(e => ({ success: false, error_message: typeof e === "string" ? e : "" }));
    if (rr.success === false) {
      setStatus(f.id, mapSrv(rr.error_message) || "ذخیره نشد — چند لحظه بعد دوباره امتحان کن", "err");
      return false;
    }
    const ok = await verifySaved(f.key, v);
    if (ok === true) { setStatus(f.id, "ذخیره شد — سرور تأیید کرد", "ok"); orig[f.key] = v; return true; }
    if (ok === false) { setStatus(f.id, "ثبت شد اما سرور هنوز آن را نمایش نمیدهد — ممکن است برای این حساب قفل باشد", "warn"); return true; }
    setStatus(f.id, "ذخیره شد اما تأیید مجدد ممکن نشد", "warn");
    return true;
  };
  /* دکمهٔ ذخیرهٔ شناور: فقط فیلدهای واقعاً تغییرکرده را ذخیره میکند */
  const saveBtn = document.getElementById("ed-save");
  const saveTxt = document.getElementById("ed-save-t");
  const spin = saveBtn.querySelector(".ed-spin");
  const changed = () => FIELDS.filter(f => {
    const el = document.getElementById("ed-" + f.id);
    return el && el.value.trim() !== orig[f.key];
  });
  function refreshSave() {
    if (!saveBtn || saveBtn.dataset.busy === "1") return;
    const n = changed().length;
    saveBtn.disabled = !n;
    saveTxt.textContent = n ? "ذخیرهٔ تغییرات (" + toFaDigits(n) + ")" : "تغییری برای ذخیره نیست";
  }
  refreshSave();
  saveBtn.onclick = async () => {
    if (saveBtn.dataset.busy === "1") return;
    const list = changed();
    if (!list.length) return;
    saveBtn.dataset.busy = "1";
    saveBtn.classList.add("busy");
    spin.hidden = false;
    saveTxt.textContent = "در حال ذخیره…";
    let okN = 0, badN = 0;
    for (const f of list) {
      const ok = await saveOne(f);
      if (ok) okN++; else badN++;
    }
    saveBtn.dataset.busy = "";
    saveBtn.classList.remove("busy");
    spin.hidden = true;
    saveBtn.disabled = true;
    saveTxt.textContent = okN && !badN ? "ذخیره شد" : (okN ? "بخشی ذخیره شد" : "ذخیره نشد");
    setTimeout(refreshSave, 2200);
    if (okN && okN === list.length) { toast("پروفایل ذخیره شد"); if (up.name === orig.name || orig.name) updateTopAvatar(); }
  };
  /* ── عکس: انتخاب فایل → برش دایرهای روی بوم → آپلود واقعی multipart → حالت لودینگ/خطا ── */
  const pickBtn = document.getElementById("ed-pick");
  const fileInp = document.getElementById("ed-file");
  const avBox = document.getElementById("ed-av");
  if (pickBtn && fileInp && avBox) {
    pickBtn.onclick = () => fileInp.click();
    fileInp.onchange = () => {
      const file = fileInp.files && fileInp.files[0];
      if (!file) return;
      if (!/^image\//.test(file.type)) { setStatus("photo", "فقط فایل تصویر انتخاب کن", "err"); return; }
      setStatus("photo", "در حال آمادهسازی برش…", "wait");
      const img = new Image();
      img.onload = () => {
        const S2 = 480;
        const cv = document.createElement("canvas");
        cv.width = S2; cv.height = S2;
        const ctx = cv.getContext("2d");
        const sc = Math.max(S2 / img.width, S2 / img.height);
        const w = img.width * sc, h = img.height * sc;
        ctx.drawImage(img, (S2 - w) / 2, (S2 - h) / 2, w, h);
        cv.toBlob(async (blob) => {
          if (!blob) { setStatus("photo", "برش عکس ممکن نشد — فایل دیگری امتحان کن", "err"); return; }
          avBox.innerHTML = `<img src="${cv.toDataURL("image/jpeg", 0.92)}" alt="">`;
          setStatus("photo", "در حال آپلود واقعی…", "wait");
          pickBtn.disabled = true; pickBtn.classList.add("busy");
          try {
            const fd = new FormData();
            fd.append("file", blob, "profile.jpg");
            const resp = await fetch("/api/upload/update_photo", { method: "POST", headers: { "X-CH-Token": S.token || "", "X-CH-UID": String(S.uid || ""), "X-CH-DeviceId": "8E5B35D1-7E62-4B75-9C13-3F9B2A5C0D41" }, body: fd });
            const jr = await resp.json().catch(() => ({ success: false, error_message: "" }));
            if (jr.success && (jr.photo_url || jr.url)) {
              const pu = jr.photo_url || jr.url;
              orig.photo_url = pu;
              avBox.innerHTML = `<img src="${esc(pu)}" alt="">`;
              if (S.me) S.me.photo_url = pu;
              updateTopAvatar();
              setStatus("photo", "تصویر ذخیره شد", "ok");
              toast("تصویر پروفایل ذخیره شد");
            } else {
              setStatus("photo", mapSrv(jr.error_message) || "آپلود از سمت سرور پذیرفته نشد — چند لحظه بعد دوباره امتحان کن", "err");
            }
          } catch (e2) {
            setStatus("photo", "ارتباط در آپلود برقرار نشد — چند لحظه بعد دوباره امتحان کن", "err");
          }
          pickBtn.disabled = false; pickBtn.classList.remove("busy");
        }, "image/jpeg", 0.92);
      };
      img.onerror = () => setStatus("photo", "این فایل تصویر باز نشد — فایل دیگری انتخاب کن", "err");
      img.src = URL.createObjectURL(file);
    };
  }
  /* ── تنظیمات تکمیلی: سیمکشی ردیف زندهٔ NSFW (تعریفها بالای render هستند) ── */
  const nsfwRow = document.getElementById("ed-nsfw");
  if (nsfwRow) {
    nsfwRow.onclick = async () => {
      if (nsfwRow.dataset.busy === "1") return;
      nsfwRow.dataset.busy = "1";
      const wasOn = nsfwRow.getAttribute("aria-checked") === "true";
      const want = !wasOn;
      const setUi = (on) => {
        nsfwRow.setAttribute("aria-checked", String(on));
        document.getElementById("ed-nsfw-sw").classList.toggle("on", on);
        const s = document.getElementById("ed-nsfw-s");
        if (s) s.textContent = on ? "روشن — محتوای حساس پنهان میشود" : "خاموش — همهٔ محتوا نمایش داده میشود";
      };
      setUi(want);
      const rr = await api("update_nsfw_status", { hide_nsfw: want }).catch(e => ({ success: false, error_message: typeof e === "string" ? e : "" }));
      if (rr.success === false) { setUi(wasOn); toast(mapSrv(rr.error_message) || "ثبت نشد — چند لحظه بعد دوباره امتحان کن"); }
      else { toast(want ? "محتوای حساس پنهان شد" : "نمایش همهٔ محتوا فعال شد"); }
      nsfwRow.dataset.busy = "";
    };
  }
}

/* ── پروفایل: زیرصفحهٔ درختی تبها (دنبالکنندهها/دنبالشدهها/هاوسها/ریپلیها) — همان زبان بصری تنظیمات ── */
const PFTABS = [
  { k: "followers", t: "دنبالکنندهها" },
  { k: "following", t: "دنبالشدهها" },
  { k: "houses", t: "هاوسها" },
  { k: "replays", t: "ریپلیها" },
];
async function profileListsScreen(kind, uid) {
  const back = () => profileScreen(uid);
  const segHtml = `<div class="seg seg-page" id="pl-seg" role="tablist">${PFTABS.map(t => `<button class="seg-b ${t.k === kind ? "on" : ""}" data-k="${t.k}">${t.t}</button>`).join("")}</div><div id="pl-body"><div class="note loading">بارگذاری…</div></div>`;
  subShell(PFTABS.find(t => t.k === kind)?.t || "لیستها", back, segHtml);
  let cur = kind;
  const seg = document.getElementById("pl-seg");
  const body = document.getElementById("pl-body");
  const rowPeople = (people, emptyNote, uidOf) => {
    body.innerHTML = "";
    if (!people.length) { body.innerHTML = `<div class="note">${emptyNote}</div>`; return; }
    const card = document.createElement("div"); card.className = "set-card";
    people.forEach(u => {
      let followed = isFollowedUser(u);
      const mutual = u.follows_me === true;
      const row = $(`<div class="set-row">${avatarHtml(u, 36)}<div class="set-txt"><div class="set-t">${esc(u.name || "")}</div><div class="set-s">${esc(u.username || "")}${folTxt(u)}${mutual && !followed ? " · <span style=\"color:var(--blue);font-weight:600\">همچنین تو را دنبال میکند</span>" : ""}</div></div></div>`);
      row.style.cursor = "pointer";
      row.onclick = rowNav(() => navToProfile(u.user_id, () => profileListsScreen(cur, uid)));
      /* دکمهٔ فالو یکنواخت از فالواستور سینکشدهٔ سرور (followBtnHtml + هندلر سراسری fb-follow) —
         بعد از follow همین دکمه «دنبالشده» میماند و همهٔ دکمههای همان کاربر همگن میشوند */
      appendFollowBtn(row, u);
      card.appendChild(row);
    });
    body.innerHTML = "";
    body.appendChild(card);
  };
  const loadTab = async (k) => {
    body.innerHTML = `<div class="note loading">بارگذاری…</div>`;
    try {
      if (k === "followers") {
        if (String(uid) === String(S.uid)) {
          /* پراب 1405/10: get_followers پارامتر user_id را نادیده میگیرد و همیشه فهرست کامل فالوورهای
             خودِ توکن درخواستکننده را میدهد (پارامترهای page/page_size/cursor هم اثری ندارند و
             پاسخ بدون next است — فهرست کامل در یک پاسخ). پس فقط برای خودمان معتبر است */
          const r = await api("get_followers?user_id=" + uid, {}).catch(e => netFail(e, true));
          const ppl = r.followers || r.users || [];
          rowPeople(ppl, (r && (r.followers || r.users)) ? "هنوز کسی تو را دنبال نکرده — وقتی دنبالکننده پیدا شود اینجا میآید" : "فهرست دنبالکنندهها از سرور بارگذاری نشد — اتصال را چک کن و دوباره امتحان کن");
        } else {
          /* سرور کلابهاوس برای کاربران دیگر فهرست دنبالکنندهها را نمیفهمد: get_followers با هر
             user_id فقط فالوورهای خود توکن را برمیگرداند (پراب ۱۴۰۵/۱۰ با ۵ توکن مستند شد).
             نمایش پاسخ بهعنوان «فالوورهای او» جعل داده است — عدد واقعی پروفایل + پیام صادقانه */
          const pr = await api("get_profile", { user_id: Number(uid) }).catch(e => netFail(e, true));
          const n = pr && pr.user_profile ? pr.user_profile.num_followers : null;
          body.innerHTML = `<div class="note">${n != null ? `${toFaDigits(n)} دنبالکننده دارد — اما سرور کلابهاوس فهرستشان را نمیفرستد` : "فهرست دنبالکنندهها از سرور در دسترس نیست"}</div>`;
        }
      } else if (k === "following") {
        if (String(uid) === String(S.uid)) {
          /* مسیر واقعی: me{return_following_ids:true} (get_following روی upstream 404 قطعی است).
             فالبک صادقانه: اگر me خطا داد یا فهرست را نفرستاد، هرگز «کسی را دنبال نکردهای» قلمداد نمیشود */
          const meR = await api("me", { return_following_ids: true }).catch(e => netFail(e, true));
          const ids = (meR && Array.isArray(meR.following_ids)) ? meR.following_ids : null;
          if (ids == null) { body.innerHTML = `<div class="note">${meR ? "سرور فهرست دنبالشدهها را نفرستاد — چند لحظه بعد دوباره امتحان کن" : "فهرست دنبالشدهها از سرور بارگذاری نشد — اتصال را چک کن و دوباره امتحان کن"}</div>`; return; }
          if (!ids.length) { body.innerHTML = `<div class="note">هنوز کسی را دنبال نکردهای — از صفحهٔ جستجو یا دوستان شروع کن</div>`; return; }
          const profs = await Promise.all(ids.map(id => api("get_profile", { user_id: Number(id) }).catch(() => null)));
          /* پاس دوم با فاصلهٔ ۹۰۰ms برای پروفایلهای نیامده (upstream get_profile سخت 429 میکند؛
             حداکثر ۸ در هر باز — با باز کردن دوبارهٔ صفحه فهرست نوبتی کامل میشود؛ کش سرور جا میماند) */
          const missing = ids.filter((id, i) => !(profs[i] && profs[i].user_profile));
          for (const id of missing.slice(0, 8)) {
            await new Promise(res => setTimeout(res, 900));
            const p = await api("get_profile", { user_id: Number(id) }).catch(() => null);
            if (p && p.user_profile) profs[ids.indexOf(id)] = p;
          }
          const ppl = profs.filter(p => p && p.user_profile).map(p => p.user_profile);
          if (!ppl.length) { body.innerHTML = `<div class="note">${toFaDigits(ids.length)} دنبالشده ثبت شده ولی پروفایلها بارگذاری نشد — چند لحظه بعد دوباره باز کن</div>`; return; }
          rowPeople(ppl, "فهرست خالی است");
          if (ppl.length < ids.length) body.insertAdjacentHTML("beforeend", `<div class="note">نمایش ${toFaDigits(ppl.length)} از ${toFaDigits(ids.length)} دنبالشده — سرور بقیه را موقتاً محدود کرده؛ کمی بعد همین صفحه را دوباره باز کن تا کامل شود</div>`);
        } else {
          const pr = await api("get_profile", { user_id: Number(uid) }).catch(e => netFail(e, true));
          const n = pr && pr.user_profile ? pr.user_profile.num_following : null;
          body.innerHTML = `<div class="note">${n != null ? `${toFaDigits(n)} دنبالشده دارد — اما سرور کلابهاوس فهرستشان را نمیفرستد` : "فهرست دنبالشدهها از سرور در دسترس نیست"}</div>`;
        }
      } else if (k === "houses") {
        const r = await api("get_user_social_clubs", { user_id: uid }).catch(e => netFail(e, true));
        const clubs = r.social_clubs || r.clubs || [];
        body.innerHTML = "";
        if (!clubs.length) { body.innerHTML = `<div class="note">هاوسی در این فهرست نیست — عضویت در هاوسها از صفحهٔ کاوش انجام میشود</div>`; return; }
        const card = document.createElement("div"); card.className = "set-card";
        clubs.forEach(c => {
          const row = $(`<div class="set-row"><div class="set-txt"><div class="set-t">${esc(c.name || "")}</div><div class="set-s">${toFaDigits(c.num_members ?? c.member_count ?? 0)} عضو</div></div><span class="set-chev" aria-hidden="true">‹</span></div>`);
          row.onclick = rowNav(() => clubScreen(c.social_club_id || c.club_id || c.slug));
          card.appendChild(row);
        });
        body.appendChild(card);
      } else if (k === "replays") {
        const r = await api("get_profile_replay_feed", { user_id: Number(uid) }).catch(e => netFail(e, true));
        const items = (r.replays || []).map(x => x.replay || x.channel || x).filter(x => x && (x.channel || x.replay_id || x.title));
        body.innerHTML = "";
        if (!items.length) { body.innerHTML = `<div class="note">ریپلیای ثبت نشده — اتاقهای ضبطشدهٔ این پروفایل اینجا میآیند</div>`; return; }
        const card = document.createElement("div"); card.className = "set-card";
        items.forEach(x => {
          const row = $(`<div class="set-row"><div class="set-txt"><div class="set-t">${esc(x.title || x.topic || "")}</div><div class="set-s">${esc(((x.speakers || [])[0] || {}).name || "")} · ${toFaDigits(x.duration_ms ? Math.round(x.duration_ms / 60000) : 0)} دقیقه</div></div><span class="set-chev" aria-hidden="true">‹</span></div>`);
          row.onclick = rowNav(() => joinReplay(x, null));
          card.appendChild(row);
        });
        body.appendChild(card);
      }
    } catch (e) {
      body.innerHTML = `<div class="note">بارگذاری نشد — چند لحظه بعد دوباره امتحان کن</div>`;
    }
  };
  seg.querySelectorAll(".seg-b").forEach(b => {
    b.onclick = () => {
      seg.querySelectorAll(".seg-b").forEach(x => x.classList.remove("on"));
      b.classList.add("on");
      cur = b.dataset.k;
      loadTab(cur);
    };
  });
  await loadTab(cur);
}
async function peopleListScreen(ep, title, uid) {
  render(topbar(title, "بازگشت", () => profileScreen(uid)) + `<div class="page"><div id="page-loading">${skeletonCards(5)}</div></div>`);
  let people = [];
  let honestNote = "";
  if (ep === "get_following" && String(uid) === String(S.uid)) {
    /* get_following روی upstream 404 قطعی است (GET و POST هر دو) — مسیر واقعی: me{return_following_ids:true} + get_profile.
       فالبک صادقانه: اگر خود me هم خطا داد، پیام واقعی میدهد — هرگز «خالی» قلمداد نمیشود */
    const meR = await api("me", { return_following_ids: true }).catch(e => netFail(e, true));
    const ids = (meR && Array.isArray(meR.following_ids)) ? meR.following_ids : null;
    if (ids == null) {
      honestNote = meR ? "سرور فهرست دنبالشدهها را نفرستاد — چند لحظه بعد دوباره امتحان کن" : "فهرست دنبالشدهها از سرور بارگذاری نشد — اتصال را چک کن و دوباره امتحان کن";
    } else if (ids.length) {
      const profs = await Promise.all(ids.map(id => api("get_profile", { user_id: Number(id) }).catch(() => null)));
      people = profs.filter(p => p && p.user_profile).map(p => p.user_profile);
      if (!people.length) honestNote = `${toFaDigits(ids.length)} دنبالشده ثبت شده ولی پروفایلها بارگذاری نشد — چند لحظه بعد دوباره باز کن`;
      else if (people.length < ids.length) honestNote = `نمایش ${toFaDigits(people.length)} از ${toFaDigits(ids.length)} دنبالشده — سرور بقیه را موقتاً محدود کرده؛ کمی بعد همین صفحه را دوباره باز کن تا کامل شود`;
    }
  } else if (ep === "get_following") {
    /* سرور کلابهاوس فهرست دنبالشدههای کاربران دیگر را نمیدهد — فقط عدد واقعی پروفایل، حالت خالی صادقانه */
    const pr = await api("get_profile", { user_id: Number(uid) }).catch(e => netFail(e, true));
    const n = pr && pr.user_profile ? pr.user_profile.num_following : null;
    honestNote = n != null ? `${toFaDigits(n)} دنبالشده دارد — اما سرور کلابهاوس فهرستشان را نمیفرستد` : "فهرست دنبالشدهها از سرور در دسترس نیست";
  } else if (ep === "get_followers" && String(uid) !== String(S.uid)) {
    /* پراب ۱۴۰۵/۱۰: get_followers پارامتر user_id را نادیده میگیرد و همیشه فالوورهای خودِ
       توکن درخواستکننده را برمیگرداند — نمایش آن بهعنوان «فالوورهای او» جعل داده است.
       عدد واقعی از get_profile + پیام صادقانه */
    const pr = await api("get_profile", { user_id: Number(uid) }).catch(e => netFail(e, true));
    const n = pr && pr.user_profile ? pr.user_profile.num_followers : null;
    honestNote = n != null ? `${toFaDigits(n)} دنبالکننده دارد — اما سرور کلابهاوس فهرستشان را نمیفرستد` : "فهرست دنبالکنندهها از سرور در دسترس نیست";
  } else {
    const r = await api(ep + "?user_id=" + uid, {}).catch(e => netFail(e, true));
    people = r.followers || r.following || r.users || [];
  }
  const page = document.querySelector(".page");
  if (!people.length) { page.innerHTML = `<div class="note">${honestNote || "هنوز کسی در این فهرست نیست"}</div>`; return; }
  page.innerHTML = "";
  people.forEach(u => {
    let followed = isFollowedUser(u);
    const mutual = u.follows_me === true;
    const el = $(`<div class="card" style="display:flex;gap:10px;align-items:center">${avatarHtml(u, 40)}<div style="flex:1;cursor:pointer;min-width:0"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username || "")}${folTxt(u)}${mutual && !followed ? " · <span style=\"color:var(--blue);font-weight:600\">همچنین تو را دنبال میکند</span>" : ""}</div></div></div>`);
    el.onclick = rowNav(() => navToProfile(u.user_id, () => peopleListScreen(ep, title, uid)));
    /* دکمهٔ فالو یکنواخت از فالواستور سینکشدهٔ سرور (followBtnHtml + هندلر سراسری fb-follow):
       بعد از follow همین دکمه «دنبالشده» میماند و همهٔ دکمههای همان کاربر در صفحه همگن میشوند */
    appendFollowBtn(el, u);
    page.appendChild(el);
  });
  if (honestNote) page.insertAdjacentHTML("beforeend", `<div class="note">${esc(honestNote)}</div>`);
}
async function clubScreen(id) {
  if (id == null || id === undefined) return; /* فراخوانی بدون شناسه (رفرش داخلی) — همین صفحه بماند */
  if (String(id) === "undefined" || String(id) === "null" || String(id) === "") { toast("شناسهٔ هاوس در دسترس نیست — دوباره از لیست باز کن"); return exploreScreen(); }
  render(topbar("هاوس", "بازگشت", () => profileScreen(Number(S.uid))) + `<div class="page"><div id="page-loading">${skeletonCards(5)}</div></div>`);
  const scBody = /^\d+$/.test(String(id)) ? { social_club_id: String(id) } : { social_club_slug: String(id) };
  const r = await api("get_social_club", scBody);
  const c = r.social_club || {};
  const page = document.querySelector(".page");
  /* ── تشخیص نقش فقط از پاسخ واقعی get_social_club ── */
  const perms = r.permissions || {};
  const caps = r.capabilities || {};
  const isCreator = String(c.creator_profile_id) === String(S.uid);
  const isMember = !!(perms.is_club_member || isCreator);
  const isLeader = !!(perms.is_club_leader || isCreator);
  const isAdmin = !!(perms.is_club_admin || isCreator);
  const isWaitlisted = !!c.viewer_is_waitlisted;
  const scId = String(c.social_club_id || id);
  const clubId = c.club_id || c.parent_club_id || null;
  const canSeeMembers = !!perms.can_view_member_list;
  /* ── هدر قهرمانی ── */
  const badgeTxt = isAdmin ? "سازنده / مدیر" : isLeader ? "سرگروه" : isMember ? "عضو" : isWaitlisted ? "در لیست انتظار" : "غیروعضو";
  const hero = $(`<div class="card snap-hero">
    <div style="display:flex;align-items:center;gap:12px">
      <div class="snap-hero-av">${c.photo_url ? `<img src="${esc(c.photo_url)}" style="width:100%;height:100%;object-fit:cover" onerror="this.remove()">` : esc((c.name || "?")[0])}</div>
      <div style="flex:1;min-width:0">
        <div class="t" style="font-size:19px;font-weight:800">${esc(c.name || String(id))}</div>
        <div class="snap-hero-badge">${badgeTxt}</div>
      </div>
    </div>
    <div class="s" style="margin-top:10px;white-space:pre-line">${esc(c.description || "توضیحی ثبت نشده")}</div>
    <div class="snap-hero-stats">
      ${(Number(c.num_members ?? c.num_followers ?? 0) ? `<div><div class="t" id="hh-count">۰</div><div class="s">عضو</div></div>` : "")}
      ${(Number(c.num_live_channels ?? 0) ? `<div><div class="t">${toFaDigits(c.num_live_channels ?? 0)}</div><div class="s">اتاق زنده</div></div>` : "")}
      ${((c.rules || []).length ? `<div><div class="t">${toFaDigits((c.rules || []).length)}</div><div class="s">قاعده</div></div>` : "")}
    </div>
    <div class="hh-membar" id="hh-membar"><span class="hh-chip off" id="hh-mem-chip">…</span><span class="hh-acts" id="hh-mem-acts"></span></div>
    <div class="s" style="margin-top:8px">${c.founder_name ? "بنیانگذار: " + esc(c.founder_name) : ""}${c.recent_activity_summary ? " · " + esc(c.recent_activity_summary) : ""}${c.is_membership_open ? " · عضویت باز" : " · عضویت بسته"}</div>
  </div>`);
  page.innerHTML = "";
  page.appendChild(hero);
  /* انیمیشن شمارش تعداد عضو (با فالبک setTimeout برای محیطهای بدون rAF) */
  const cntEl = hero.querySelector("#hh-count");
  const cntTarget = Number(c.num_members ?? c.num_followers ?? 0);
  if (cntTarget) {
    const t0 = Date.now();
    const iv = setInterval(() => {
      const p = Math.min(1, (Date.now() - t0) / 900);
      cntEl.textContent = toFaDigits(Math.round(cntTarget * (1 - Math.pow(1 - p, 3))));
      if (p >= 1) { cntEl.textContent = toFaDigits(cntTarget); clearInterval(iv); }
    }, 30);
  }
  /* ── مأموریت هاوس: وضعیت عضویت درجا + عضویت سریع یکتپ ──
     وضعیت از permissions.is_club_member پاسخ واقعی get_social_club بلافاصله ست میشود
     (همین بارگذاری صفحه — بدون انتظار برای اسکرول). اگر پاسخ permissions نداشت،
     فالبک get_clubs (فهرست هاوسهای عضو) با کش ۶۰ ثانیهای. عضویت/خروج بهروزرسانی
     موضعی است — صفحه رفرش نمیشود. 429/محدودیت → پیام صادقانهٔ فارسی. */
  const hhChip = document.getElementById("hh-mem-chip");
  const hhActs = document.getElementById("hh-mem-acts");
  const _myClubsCache = { t: 0, ids: null };
  async function myClubIdsCached() {
    if (_myClubsCache.ids && Date.now() - _myClubsCache.t < 60000) return _myClubsCache.ids;
    const rr = await api("get_clubs", {}).catch(() => null);
    const list = (rr && rr.success !== false && (rr.clubs || rr.social_clubs)) || null;
    if (list) { _myClubsCache.ids = list.map(x => String(x.social_club_id || x.club_id || x.id || "")); _myClubsCache.t = Date.now(); return _myClubsCache.ids; }
    return null; /* فالبک هم خطا داد — وضعیت نامشخص، صادقانه */
  }
  const hhCheck = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>';
  const hhSetChip = (member, unknown) => {
    hhChip.innerHTML = unknown ? "وضعیت عضویت نامشخص" : member ? "عضو هستم " + hhCheck : "عضو نیستم";
    hhChip.className = "hh-chip " + (unknown ? "unk" : member ? "on" : "off");
  };
  const faLimit = (em) => { const s = String(em || ""); return /429|high usage|rate|throttl|too many/i.test(s) ? "سرور کلابهاوس فعلاً محدودیت زمانی گذاشته — چند دقیقه دیگر دوباره امتحان کن" : null; };
  function hhRenderActs(member) {
    hhActs.innerHTML = "";
    if (member) {
      const lb = document.createElement("button"); lb.className = "mini hh-out"; lb.textContent = "خروج از هاوس"; lb.onclick = hhLeave; hhActs.appendChild(lb);
    } else if (c.is_membership_open && !isWaitlisted) {
      const jb = document.createElement("button"); jb.className = "mini hh-join"; jb.id = "hh-join"; jb.textContent = "عضو شدن"; jb.onclick = hhQuickJoin; hhActs.appendChild(jb);
    }
  }
  async function hhQuickJoin() {
    const jb = hhActs.querySelector("#hh-join"); if (jb) { jb.disabled = true; jb.textContent = "در حال عضویت…"; }
    const rr = await api("join_social_club", { social_club_id: scId }).catch(e => ({ success: false, error_message: String(e) }));
    if (rr && rr.success !== false) {
      _myClubsCache.t = 0; /* فهرست عضویت کششده کهنه شد */
      hhApplyMember(true);
      toast("عضو هاوس شدی: " + (c.name || ""));
    } else {
      if (jb) { jb.disabled = false; jb.textContent = "عضو شدن"; }
      toast(faLimit(rr && rr.error_message) || (rr && rr.error_message) || "عضویت انجام نشد — چند لحظه بعد دوباره امتحان کن");
    }
  }
  async function hhLeave() {
    const ok = await iosModal("خروج از هاوس", "از «" + (c.name || "این هاوس") + "» خارج شوی؟", [{ t: "خروج", k: "red" }, { t: "انصراف", k: "gray" }]);
    if (ok !== "خروج") return;
    const rr = await api("leave_social_club", { social_club_id: scId }).catch(e => ({ success: false, error_message: String(e) }));
    if (rr && rr.success !== false) { _myClubsCache.t = 0; hhApplyMember(false); toast("از هاوس خارج شدی"); }
    else toast(faLimit(rr && rr.error_message) || (rr && rr.error_message) || "خروج انجام نشد — چند لحظه بعد دوباره امتحان کن");
  }
  /* بهروزرسانی موضعی تبها پس از عضویت/خروج — بدون رفرش کل صفحه */
  function hhApplyMember(member) {
    hhSetChip(member); hhRenderActs(member);
    const waitSec = tpWait.querySelector(".sec-h");
    if (member) {
      if (waitSec) waitSec.remove(); /* کل بخش «عضویت» تب انتظار برداشته شد */
      tpMem.innerHTML = `<div class="sec-h"><span>اعضا</span></div><div id="mem-box">${skeletonCards(3)}</div><div class="sec-h"><span>رویدادهای هاوس</span></div><div id="ev-box"></div>`;
      api("get_social_club_members", { social_club_id: scId, admins_only: false }).then(m => {
        const mem = m.members || m.users || []; const box = document.getElementById("mem-box"); if (!box) return;
        if (!mem.length) { box.innerHTML = `<div class="note">${m.success === false && m.error_message ? "فهرست اعضا فعلاً در دسترس نیست" : "هنوز عضوی برای نمایش نیست"}</div>`; return; }
        box.innerHTML = "";
        mem.slice(0, 60).forEach(u => {
          const role = u.is_founder ? "بنیانگذار" : (u.is_admin ? "مدیر" : (u.is_leader ? "سرگروه" : ""));
          /* دکمهٔ فالو واقعی روی هر عضو (endpoint follow با user_id — سیمکشی سراسری fb-follow)؛
             وضعیت دنبالشده از فالواستور سینکشده با سرور */
          const el = $(`<div class="hh-mrow">${avatarHtml(u, 40)}<div style="flex:1;min-width:0"><div class="t">${esc(u.name || "")}${role ? ` <span class="hh-role">${role}</span>` : ""}</div><div class="s">${esc(u.username || "")}</div></div>${followBtnHtml(u)}</div>`);
          el.onclick = rowNav(() => navToProfile(u.user_id, () => clubScreen(scId))); box.appendChild(el);
        });
        if (mem.length > 60) box.insertAdjacentHTML("beforeend", `<div class="s">نمایش ${toFaDigits(60)} اول از ${toFaDigits(mem.length)} عضو</div>`);
      }).catch(() => { const b = document.getElementById("mem-box"); if (b) b.innerHTML = `<div class="note">اعضا فعلاً بارگذاری نشد</div>`; });
      api("get_social_club_events", { social_club_id: scId, page_size: 30 }).then(rr => {
        const evs = rr.events || []; const ev = document.getElementById("ev-box"); if (!ev) return;
        if (!evs.length) { ev.innerHTML = `<div class="note">${rr.success === false && rr.error_message ? "رویدادهای هاوس فعلاً در دسترس نیستند" : "هنوز رویدادی برای این هاوس ثبت نشده"}</div>`; return; }
        ev.innerHTML = ""; evs.forEach(e => {
          const el = $(`<div class="card"><div class="t">${esc(e.name || e.title || "رویداد")}</div><div class="s">${esc(e.description || "")}</div></div>`);
          const go = document.createElement("button"); go.className = "mini"; go.textContent = "حاضرم";
          go.onclick = async () => { const g = await api("rsvp_social_club_event", { event_id: e.event_id, status: "going" }).catch(() => null); toast(g && g.success !== false ? "حضور ثبت شد" : ((g && g.error_message) || "ناموفق")); };
          el.appendChild(go); ev.appendChild(el);
        });
      }).catch(() => { const ev = document.getElementById("ev-box"); if (ev) ev.innerHTML = `<div class="note">رویدادها فعلاً بارگذاری نشد</div>`; });
    } else {
      tpMem.innerHTML = `<div class="sec-h"><span>اعضا</span></div><div class="note">فهرست اعضا فقط برای اعضای هاوس باز است</div>`;
      tpEv.innerHTML = `<div class="sec-h"><span>رویدادها</span></div><div class="note">رویدادهای داخلی هاوس فقط برای اعضا باز است</div>`;
      tpWait.innerHTML = `<div class="sec-h"><span>عضویت</span></div><div class="card" id="nm-card"><div class="t">${c.is_membership_open ? "عضویت در این هاوس باز است" : "عضویت این هاوس بسته است"}</div><div class="s">برای دیدن اعضا و رویدادهای داخلی، اول عضو شو</div></div>`;
      const nm = document.getElementById("nm-card");
      if (c.is_membership_open) {
        const jb = document.createElement("button"); jb.className = "btn"; jb.textContent = "عضو شدن"; jb.onclick = hhQuickJoin; nm.appendChild(jb);
      }
    }
  }
  if (r.permissions) { hhSetChip(isMember); hhRenderActs(isMember); }
  else { hhSetChip(false, true); (async () => { const ids = await myClubIdsCached(); const mem = !!(ids && ids.indexOf(scId) !== -1); hhSetChip(mem, ids === null); hhRenderActs(mem); })(); }
  /* ── فیبل توسعهٔ ۳: تبهای iOS (اتاقها/اعضا/رویدادها/ریپلیها/انتظار) — هر تب endpoint واقعی خودش ── */
  page.insertAdjacentHTML("beforeend", `<div class="sc-tabs">
    <button class="sc-tab on" data-t="tp-rooms">اتاقها</button>
    <button class="sc-tab" data-t="tp-mem">اعضا</button>
    <button class="sc-tab" data-t="tp-ev">رویدادها</button>
    <button class="sc-tab" data-t="tp-rep">ریپلیها</button>
    <button class="sc-tab" data-t="tp-wait">انتظار</button></div>
    <div class="sc-pane" id="tp-rooms"></div>
    <div class="sc-pane" id="tp-mem" hidden></div>
    <div class="sc-pane" id="tp-ev" hidden></div>
    <div class="sc-pane" id="tp-rep" hidden></div>
    <div class="sc-pane" id="tp-wait" hidden></div>`);
  const tpRooms = document.getElementById("tp-rooms"), tpMem = document.getElementById("tp-mem"),
    tpEv = document.getElementById("tp-ev"), tpRep = document.getElementById("tp-rep"), tpWait = document.getElementById("tp-wait");
  document.querySelectorAll(".sc-tab").forEach(b => b.onclick = () => {
    document.querySelectorAll(".sc-tab").forEach(x => x.classList.toggle("on", x === b));
    [tpRooms, tpMem, tpEv, tpRep, tpWait].forEach(p => p.hidden = p.id !== b.dataset.t);
  });
  /* ── پیشنمایش عمومی: اتاقهای زندهٔ فعلی هاوس (همه میبینند) ── */
  const liveRooms = (r.items || []).filter(x => x.channel && x.channel.channel);
  if (liveRooms.length) {
    tpRooms.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>اتاقهای زندهٔ هاوس</span></div><div class="snap-hrow" id="tp-rooms-row"></div>`);
    const roomsRow = document.getElementById("tp-rooms-row");
    liveRooms.slice(0, 10).forEach(x => {
      const ch = x.channel;
      const el = $(`<div class="card" style="cursor:pointer"><div class="t">${esc(ch.topic || ch.privacy_settings?.display_text || "اتاق زنده")}</div><div class="s">${toFaDigits(ch.num_all ?? ch.num_speakers ?? 0)} نفر · ${esc(ch.privacy_settings?.display_text || "")}</div><button class="mini">ورود</button></div>`);
      el.onclick = rowNav(() => roomScreen(ch.channel));
      roomsRow.appendChild(el);
    });
  } else {
    tpRooms.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>اتاقهای زندهٔ هاوس</span></div><div class="note">الان اتاق زنده‌ای در این هاوس نیست</div>`);
  }
  /* ── تب ریپلیها: get_replays با social_club_id (۵ تای اول + شیت ریپلایرها + اشتراکگذاری)؛
     «همهٔ بازپخشها» → صفحهٔ جدا با صفحه‌بندی کرسر واقعی (houseReplaysScreen) ── */
  {
    tpRep.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>ریپلیهای هاوس</span></div><div class="snap-hrow" id="tp-rep-list">${skeletonCards(2)}</div>`);
    api("get_replays?social_club_id=" + encodeURIComponent(scId) + "&page=1&page_size=30", null).then(rr => {
      const lb = document.getElementById("tp-rep-list"); if (!lb) return;
      const rs = rr.replays || [];
      if (!rs.length) { lb.innerHTML = `<div class="note">${rr.success === false && rr.error_message ? esc(rr.error_message) : "ریپلیای برای این هاوس ثبت نشده"}</div>`; return; }
      lb.innerHTML = "";
      rs.slice(0, 5).forEach(o => {
        const card = replayCard(o, false);
        const chx = o.channel || o.replay || o;
        const code = typeof chx === "string" ? chx : (chx.channel || "");
        if (code) {
          const row = document.createElement("div"); row.className = "rp-acts";
          const b1 = document.createElement("button"); b1.className = "rp-replayers"; b1.textContent = "بازپخشکنندهها";
          b1.onclick = (e) => { e.stopPropagation(); replayersSheet(code); };
          const b2 = document.createElement("button"); b2.className = "rp-replayers"; b2.textContent = "اشتراکگذاری";
          b2.onclick = (e) => { e.stopPropagation(); replayShare(code); };
          row.append(b1, b2); card.appendChild(row);
        }
        lb.appendChild(card);
      });
      const more = document.createElement("button"); more.className = "btn gray"; more.style.margin = "8px 0";
      more.textContent = "همهٔ بازپخشها (" + toFaDigits(rs.length) + "+)";
      more.onclick = () => houseReplaysScreen(scId, c.name || String(id));
      tpRep.appendChild(more);
    }).catch(e => { const lb = document.getElementById("tp-rep-list"); if (lb) lb.innerHTML = `<div class="note">ریپلیها لود نشد — چند لحظه بعد دوباره امتحان کن</div>`; });
  }
  /* ── قواعد در کارت شیشهای ── */
  if ((c.rules || []).length) {
    tpRooms.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>قواعد هاوس</span></div><div class="card" style="background:var(--bg-2,#eef0f4);backdrop-filter:blur(12px);border-radius:18px">${(c.rules || []).map((x, i) => `<div style="display:flex;gap:8px;padding:8px 0${i ? ";border-top:1px solid var(--sep)" : ""}"><span style="color:var(--blue);font-weight:800">${toFaDigits(i + 1)}</span><span class="s" style="flex:1">${esc(typeof x === "string" ? x : (x.rule || x.text || ""))}</span></div>`).join("")}</div>`);
  }
  if (c.website) tpRooms.insertAdjacentHTML("beforeend", `<div class="card"><div class="s">وبسایت: <a href="${esc(c.website)}" target="_blank" rel="noopener">${esc(c.website)}</a></div></div>`);
  /* ── بخش غیروعضو: کارت عضویت در تب اول «اعضا» (فرمان کارفرما)؛ تب انتظار فقط اشاره میکند ── */
  if (!isMember) {
    tpMem.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>عضویت</span></div><div class="card" id="nm-card"></div>`);
    tpWait.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>لیست انتظار</span></div><div class="note">کارت عضویت و درخواست، در تب «اعضا» است — اینجا فقط وضعیت لیست انتظار نشان داده میشود</div>`);
    tpMem.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>اعضا</span></div><div class="note">فهرست اعضا فقط برای اعضای هاوس باز است — این بخش صادقانه پنهان شده تا دکمهٔ بی‌دسترسی نشان داده نشود</div>`);
    tpEv.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>رویدادها</span></div><div class="note">رویدادهای داخلی هاوس فقط برای اعضا باز است</div>`);
    const nm = document.getElementById("nm-card");
    if (isWaitlisted) {
      nm.innerHTML = `<div class="t">درخواست تو در لیست انتظار این هاوس است</div><div class="s">تا پذیرفته شدن، فهرست اعضا و پیامهای هاوس باز نیست</div>`;
      const b = document.createElement("button"); b.className = "btn"; b.textContent = "برداشتن درخواست از لیست انتظار";
      b.onclick = async () => { const rr = await api("leave_social_club_waitlist", { social_club_id: scId }).catch(e => netFail(e, true)); toast(rr.success !== false ? "درخواست برداشته شد" : (rr.error_message || "ناموفق")); if (rr.success !== false) clubScreen(id); };
      nm.appendChild(b);
    } else {
      nm.innerHTML = `<div class="t">${c.is_membership_open ? "عضویت در این هاوس باز است" : "عضویت این هاوس بسته است"}</div><div class="s">برای دیدن اعضا، پیامها و رویدادهای داخلی، اول عضو شو${c.is_membership_open ? "" : " یا به لیست انتظار برو"}</div>`;
      if (c.is_membership_open) {
        const jb = document.createElement("button"); jb.className = "btn"; jb.textContent = "عضویت در هاوس";
        jb.onclick = async () => { const rr = await api("join_social_club", { social_club_id: scId }).catch(e => netFail(e, true)); if (rr.success !== false) { _myClubsCache.t = 0; hhApplyMember(true); toast("عضو هاوس شدی: " + (c.name || "")); } else toast((rr.error_message) || "عضویت ناموفق"); };
        nm.appendChild(jb);
      }
      if (perms.can_join_waitlist) {
        const wb = document.createElement("button"); wb.className = "btn" + (c.is_membership_open ? " gray" : ""); wb.textContent = "رفتن به لیست انتظار";
        wb.onclick = async () => { const rr = await api("join_social_club_waitlist", { social_club_id: scId }).catch(e => netFail(e, true)); toast(rr.success !== false ? "به لیست انتظار رفتی" : (rr.error_message || "ناموفق")); if (rr.success !== false) clubScreen(id); };
        nm.appendChild(wb);
      }
    }
  }
  /* ── بخش عضو ── */
  if (isMember) {
    /* فیبل توسعهٔ ۳: اعضا و پیامها در تب «اعضا» */
    tpMem.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>اعضا</span></div><div class="card" id="mem-wrap"><div class="t">اعضا</div><div id="mem-box">${skeletonCards(3)}</div></div>`);
    const memBox = document.getElementById("mem-box");
    const loadMembers = () => api("get_social_club_members", { social_club_id: scId, admins_only: false }).then(m => {
      const mem = m.members || m.users || [];
      if (!mem.length) {
        if (m.success === false) memBox.innerHTML = `<div class="note">فهرست اعضا فعلاً در دسترس نیست — چند لحظه بعد دوباره امتحان کن</div>`;
        else memBox.innerHTML = `<div class="note">هنوز عضوی برای نمایش نیست</div>`;
        return;
      }
      memBox.innerHTML = "";
      /* شمارندهٔ واقعی سقف ۶۰ (حسابرسی بند ۴): سرور صفحه را نادیده میگیرد و همهٔ اعضا را میدهد */
      if (mem.length > 60) memBox.insertAdjacentHTML("beforeend", `<div class="s" style="padding:2px 0 6px">نمایش ${toFaDigits(60)} اول از ${toFaDigits(mem.length)} عضو</div>`);
      mem.slice(0, 60).forEach(u => {
        const role = u.is_founder ? "بنیانگذار" : (u.is_admin ? "مدیر" : (u.is_leader ? "سرگروه" : ""));
        /* فالو یکتا با فالواستور سینکشدهٔ سرور (followBtnHtml + هندلر سراسری fb-follow):
           endpoint واقعی follow {user_id}، وضعیت «دنبالشده/دنبال» واقعی و همگنسازی همهٔ دکمهها */
        const el = $(`<div style="display:flex;gap:10px;align-items:center;padding:8px 0;cursor:pointer;border-top:1px solid rgba(0,0,0,.06)">
          ${avatarHtml(u, 40)}
          <div style="flex:1;min-width:0"><div class="t">${esc(u.name || "")}${role ? ` <span style="font-size:11px;padding:2px 8px;border-radius:10px;background:var(--blue);color:#fff;font-weight:700">${role}</span>` : ""}</div>
          <div class="s">${esc(u.username || "")}${folTxt(u)}</div></div>
          ${followBtnHtml(u)}</div>`);
        el.onclick = rowNav(() => navToProfile(u.user_id, () => clubScreen(scId)));
        memBox.appendChild(el);
      });
      /* «دوستان من در این هاوس» حذف شد: get_following روی سرور وجود ندارد (404 قطعی) و
         این بخش فقط یک بلوک مردهٔ همیشهخالی میساخت — قانون ۱۱: بخش بیپشتوانه رندر نمیشود */
    }).catch(e => { memBox.innerHTML = `<div class="note">اعضا فعلاً بارگذاری نشد — پایین کارت بکش تا دوباره امتحان شود</div>`; });
    loadMembers();
    /* پیامهای هاوس */
    tpMem.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>پیامهای هاوس</span></div><div id="sc-msgs"></div>`);
    const msgsBox = document.getElementById("sc-msgs");
    const loadMsgs = async () => {
      const m = await api("get_social_club_messages", { social_club_id: scId, page_size: 20, page: 1 }).catch(e => netFail(e, true));
      const ms = m.messages || [];
      msgsBox.innerHTML = "";
      if (!ms.length) { msgsBox.innerHTML = `<div class="note">${m.success === false && m.error_message ? "پیامهای هاوس فعلاً در دسترس نیستند" : (perms.can_send_chat ? "هنوز پیامی نیست — اولین پیام را بفرست" : "هنوز پیامی نیست")}</div>`; }
      else ms.forEach(mm => {
        const mid = mm.message_id || mm.id;
        const el = $(`<div class="card"><div class="t">${esc((mm.user_profile || {}).name || "")}</div><div class="s">${esc(mm.text || "")}</div><div class="s">${toFaDigits(mm.reaction_count ?? 0)} واکنش</div></div>`);
        const row = document.createElement("div"); row.style.cssText = "display:flex;gap:6px;margin-top:6px";
        /* اندپوینتهای واکنش/پاسخ/حذف پیامهاوس مردهٔ قطعیاند (پراب ۴۰۴) — دکمه صادقانه غیرفعال با tooltip، هیچ فراخوانی */
        const rb = document.createElement("button"); rb.className = "mini"; rb.textContent = "واکنش";
        const tb = document.createElement("button"); tb.className = "mini"; tb.textContent = "پاسخ";
        deadify(rb, "واکنش به پیام هاوس فعلاً در دسترس نیست — اندپوینت واکنش روی سرور کلابهاوس موجود نیست (۴۰۴ قطعی)");
        deadify(tb, "پاسخ زنجیرهای به پیامهاوس فعلاً در دسترس نیست — اندپوینت آن روی سرور کلابهاوس موجود نیست (۴۰۴ قطعی)");
        row.append(rb, tb);
        if (perms.can_delete_message || isAdmin) { const db = document.createElement("button"); db.className = "mini"; db.textContent = "حذف"; deadify(db, "حذف پیام هاوس فعلاً در دسترس نیست — اندپوینت حذف روی سرور کلابهاوس موجود نیست (۴۰۴ قطعی)"); row.append(db); }
        el.appendChild(row); msgsBox.appendChild(el);
      });
      /* update_last_read_social_club_message مردهٔ قطعی است (۴۰۴) — فراخوانی حذف شد تا هر لود پیامها یک گرد بیفایده به upstream نزند */
    };
    loadMsgs();
    /* فرستادن پیام — فقط وقتی دسترسی چت هست  */
    if (perms.can_send_chat) {
      /* فرستادن پیامهاوس مردهٔ قطعی است (۴۰۴) — کامپوزر صادقانه غیرفعال با توضیح فارسی + tooltip */
      const bar = $(`<div style="display:flex;gap:6px;margin:6px 0"><input id="sc-msg" placeholder="پیام به هاوس" style="flex:1" disabled><button class="btn sm" id="sc-send" disabled>فرستادن</button></div>`);
      msgsBox.after(bar);
      const sendBtn = bar.querySelector("#sc-send");
      deadify(sendBtn, "فرستادن پیام در هاوس فعلاً در دسترس نیست — اندپوینت ارسال پیام روی سرور کلابهاوس موجود نیست (۴۰۴ قطعی)");
      const deadMsg = document.createElement("div"); deadMsg.className = "note";
      deadMsg.textContent = "فرستادن پیام در هاوس فعلاً روی سرور کلابهاوس در دسترس نیست — دکمهٔ ارسال صادقانه غیرفعال شده و هیچ درخواست بیفایدهای فرستاده نمیشود";
      bar.after(deadMsg);
    } else {
      const noChat = document.createElement("div"); noChat.className = "note"; noChat.textContent = "فرستادن پیام در این هاوس برای نقش تو باز نیست"; msgsBox.after(noChat);
    }
    /* رویدادها با تاریخ خوانا */
    tpEv.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>رویدادهای هاوس</span></div><div id="ev-box"></div>`);
    const evBox = document.getElementById("ev-box");
    const loadEvents = async () => {
      const rr = await api("get_social_club_events", { social_club_id: scId, page_size: 30 }).catch(e => netFail(e, true));
      const evs = rr.events || [];
      evBox.innerHTML = "";
      if (!evs.length) { evBox.innerHTML = `<div class="note">${rr.success === false && rr.error_message ? "رویدادهای هاوس فعلاً در دسترس نیستند" : "هنوز رویدادی برای این هاوس ثبت نشده"}</div>`; return; }
      evs.forEach(e => {
        const ts = e.time_start_epoch ? new Date(e.time_start_epoch * 1000) : (e.time_start || e.time_started ? new Date(e.time_start || e.time_started) : null);
        const dstr = ts && !isNaN(ts) ? toFaDigits(ts.toLocaleString("fa-IR")) : "";
        const el = $(`<div class="card"><div class="t">${esc(e.name || e.title || "رویداد")}</div><div class="s">${dstr}${e.description ? " · " + esc(e.description) : ""}</div></div>`);
        const row = document.createElement("div"); row.style.cssText = "display:flex;gap:6px;margin-top:6px";
        const go = document.createElement("button"); go.className = "mini"; go.textContent = "حاضرم"; go.onclick = async () => { const g = await api("rsvp_social_club_event", { event_id: e.event_id, status: "going" }); toast(g.success !== false ? "حضور ثبت شد" : (g.error_message || "ناموفق")); };
        row.appendChild(go);
        el.appendChild(row); evBox.appendChild(el);
      });
    };
    loadEvents();
    /* عملیات عضوی: لانژ، اتاق دورهٔای، سنجاق، خروج */
    tpMem.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>عملیات عضو</span></div><div id="mem-acts" style="display:flex;flex-wrap:wrap;gap:6px"></div>`);
    const memActs = document.getElementById("mem-acts");
    const mkBtn = (label, fn, red) => { const b = document.createElement("button"); b.className = "mini"; b.textContent = label; if (red) { b.style.background = "var(--red)"; b.style.color = "#fff"; } b.onclick = fn; memActs.appendChild(b); return b; };
    const run = async (ep, body, okMsg) => { const rr = await api(ep, body).catch(e => netFail(e, true)); toast(rr.success !== false ? okMsg : (rr.error_message || "ناموفق")); return rr; };
    deadify(mkBtn("ورود به لانژ", null), "لانژ هاوس روی سرور کلابهاوس موجود نیست (۴۰۴ قطعی) — دکمه صادقانه غیرفعال شده");
    deadify(mkBtn("اتاق دورهٔای", null), "اتاق دورهٔای هاوس روی سرور کلابهاوس موجود نیست (۴۰۴ قطعی) — دکمه صادقانه غیرفعال شده");
    mkBtn("سنجاق کردن", () => run("pin_social_club", { social_club_id: scId, is_pinned: true }, "هاوس سنجاق شد"));
    if (!isCreator) mkBtn("خروج از هاوس", async () => { const ok = await iosModal("خروج از هاوس", "از این هاوس خارج شوی؟", [{ t: "خروج", k: "red" }, "انصراف"]); if (ok !== "خروج") return; const rr = await run("leave_social_club", { social_club_id: scId }, "از هاوس خارج شدی"); if (rr.success !== false) { _myClubsCache.t = 0; hhApplyMember(false); } });
    /* دنبال کردن هاوس پدر (کلوپ) */
    if (clubId) {
      /* follow_club مردهٔ قطعی است (۴۰۴) — تنها مسیر زندهٔ عضویت join_social_club است (حسابرسی بند ۱) */
      mkBtn("عضویت در کلوپ", async () => { const rr = await api("join_social_club", { social_club_id: clubId }).catch(e => netFail(e, true)); toast(rr.success !== false ? "عضو کلوپ شدی" : (faSrvErr(rr.error_message) || "ناموفق")); });
    }
  } else {
    /* غیروعضو: همهٔ تبهای محدودشده قبلاً صادقانه پر شدهاند — چیزی اضافه رندر نمیشود */
  }
  /* ── بخش سازنده / مدیر: فقط برای مدیر واقعی ── */
  if (isAdmin) {
    tpMem.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>مدیریت هاوس (سازنده/مدیر)</span></div><div id="adm-acts" style="display:flex;flex-wrap:wrap;gap:6px"></div>`);
    const adm = document.getElementById("adm-acts");
    const mkA = (label, fn, red) => { const b = document.createElement("button"); b.className = "mini"; b.textContent = label; if (red) { b.style.background = "var(--red)"; b.style.color = "#fff"; } b.onclick = fn; adm.appendChild(b); return b; };
    const askNum = (m) => new Promise(res => uiAsk(m, n => res(n), { num: true }));
    const run = async (ep, body, okMsg) => { const rr = await api(ep, body).catch(e => netFail(e, true)); toast(rr.success !== false ? okMsg : (rr.error_message || "ناموفق")); return rr; };
    /* فیبل R3 — ورودی پنل مدیر هاوس (ماژول مستقل house-admin.js) */
    mkA("پنل مدیریت هاوس", () => window.__loadHA().then(() => HA.openHouseAdmin({ scId, name: c.name || "", description: c.description || "", photoUrl: c.photo_url || "", perms, isCreator, selfUid: S.uid, refresh: () => clubScreen(id) })).catch(() => toast("پنل مدیریت هاوس بارگذاری نشد")));
    /* مدیریت عضوها */
    mkA("جستجوی اعضا", async () => { const q = await uiAsk("جستجو در اعضا:"); if (!q) return; const rr = await api("search_social_club_members", { social_club_id: scId, query: q }).catch(e => netFail(e, true)); const us = rr.members || rr.users || []; toast(us.length ? toFaDigits(us.length) + " نتیجه: " + us.slice(0, 5).map(u => u.name || u.username).join("، ") : "نتیجهای نبود"); });
    if (perms.can_add_members) {
      mkA("جستجوی کاربر برای دعوت", async () => { const q = await uiAsk("جستجوی کاربر برای دعوت:"); if (!q) return; const rr = await api("search_users_to_invite_to_social_club", { social_club_id: scId, query: q }).catch(e => netFail(e, true)); const us = rr.users || []; toast(us.length ? toFaDigits(us.length) + " نامزد دعوت: " + us.slice(0, 5).map(u => u.name || u.username).join("، ") : "کسی نبود"); });
      mkA("افزودن عضو با شناسه", async () => { const u = await askNum("شناسهٔ کاربر:"); if (u) run("add_social_club_member", { social_club_id: scId, user_id: u }, "عضو اضافه شد"); });
    }
    if (perms.can_remove_club_member) mkA("حذف عضو", async () => { const u = await askNum("شناسهٔ عضو:"); if (u) run("remove_social_club_member", { social_club_id: scId, user_id: u }, "عضو برداشته شد"); });
    if (perms.can_generate_invite_secret_link) mkA("دادن دعوتنامه", async () => { const n = await askNum("تعداد دعوتنامه:"); if (n) run("grant_social_club_invites", { social_club_id: scId, num_invites: n }, toFaDigits(n) + " دعوتنامه داده شد"); });
    /* لیست انتظار: در تب «انتظار» با کارت per-user مدیریت میشود (approve/ignore واقعی) — دکمههای توستی قدیمی حذف شد */
    /* نامزدیها */
    /* نامزدیها: get_club_nominations و پذیرش/ردش مردهٔ قطعیاند (۴۰۴) — دکمهها صادقانه غیرفعال */
    deadify(mkA("نامزدیهای عضویت", null), "فهرست نامزدیها روی سرور کلابهاوس موجود نیست (۴۰۴ قطعی)");
    deadify(mkA("پذیرش نامزدی", null), "پذیرش نامزدی روی سرور کلابهاوس موجود نیست (۴۰۴ قطعی)");
    deadify(mkA("رد نامزدی", null), "رد نامزدی روی سرور کلابهاوس موجود نیست (۴۰۴ قطعی)");
    /* رویدادسازی — فقط اگر دسترسی ساخت هست */
    if (perms.can_create_edit_events) {
      mkA("ساخت رویداد", async () => { const name = await uiAsk("نام رویداد:"); if (!name) return; const desc = (await uiAsk("توضیح:")) || ""; const rr = await api("create_social_club_event", { social_club_id: scId, name, description: desc }); toast(rr.success !== false ? "رویداد ساخته شد" : (rr.error_message || "ناموفق")); });
      mkA("ویرایش رویداد", async () => { const e = await askNum("شناسهٔ رویداد:"); if (!e) return; const name = await uiAsk("نام تازه:"); if (!name) return; run("edit_social_club_event", { event_id: e, name }, "رویداد ویرایش شد"); });
      mkA("حذف رویداد", async () => { const e = await askNum("شناسهٔ رویداد:"); if (e) run("delete_social_club_event", { event_id: e }, "رویداد حذف شد"); });
    }
    /* تنظیمات هاوس */
    const cid0 = clubId || scId;
    mkA("نام هاوس", async () => { const n = await uiAsk("نام تازه:"); if (!n) return; run("update_social_club_name", { social_club_id: scId, name: n }, "نام ثبت شد"); });
    mkA("توضیح هاوس", async () => { const d = await uiAsk("توضیح تازه:"); if (!d) return; run("update_social_club_description", { social_club_id: scId, description: d }, "توضیح ثبت شد"); });
    mkA("تصویر هاوس", async () => { const p = await uiAsk("لینک تصویر:"); if (!p) return; run("update_social_club_photo", { social_club_id: scId, photo_url: p }, "تصویر ثبت شد"); });
    if (clubId) {
      mkA("قواعد کلوپ", async () => { const q = await uiAsk("قواعد (با ؛ جدا کن):"); if (!q) return; run("update_club_rules", { club_id: cid0, rules: q.split(/[؛;]/).map(x => x.trim()).filter(Boolean) }, "قواعد ثبت شد"); });
      mkA("تاپیکهای کلوپ", async () => { const raw = await uiAsk("شناسهٔ تاپیکها (با کاما):"); if (!raw) return; const tids = raw.split(/[،,]/).map(s => Number(toEnDigits(s.trim()))).filter(n => n > 0); if (!tids.length) return toast("شناسهٔ معتبری نبود"); run("update_club_topics", { club_id: cid0, topicIds: tids }, toFaDigits(tids.length) + " تاپیک ثبت شد"); });
    }
    mkA("سؤال ورود", async () => { const q = await uiAsk("سؤال ورود هاوس:"); if (!q) return; run("set_social_club_question", { social_club_id: scId, question: q }, "سؤال ثبت شد"); });
    mkA("لیست انتظار روشن/خاموش", async () => { const v = await uiAsk("لیست انتظار روشن باشد؟ ۱ بله، ۰ نه:", "1"); if (v === null) return; run("update_social_club_waitlist", { social_club_id: scId, waitlist_enabled: toEnDigits(v.trim()) === "1" }, "وضعیت لیست انتظار ثبت شد"); });
    mkA("سؤال لیست انتظار", async () => { const q = await uiAsk("سؤال لیست انتظار:"); if (!q) return; run("update_social_club_waitlist_question", { social_club_id: scId, question: q }, "سؤال انتظار ثبت شد"); });
    mkA("تنظیم دعوت", async () => { const v = await uiAsk("حالت دعوت (کد عددی):", "0"); if (v === null) return; run("update_social_club_invite_settings", { social_club_id: scId, invite_settings: Number(toEnDigits(v)) }, "تنظیم دعوت ثبت شد"); });
    mkA("پنهان بودن عضویت", async () => { const v = await uiAsk("پنهان باشد؟ ۱ بله، ۰ نه:", "0"); if (v === null) return; run("update_social_club_is_membership_hidden", { social_club_id: scId, is_membership_hidden: toEnDigits(v.trim()) === "1" }, "وضعیت عضویت ثبت شد"); });
    mkA("سهمیهٔ دعوت عضو", async () => { const n = await askNum("تعداد دعوتنامهٔ هر عضو:"); if (n) run("set_social_club_num_member_invites", { social_club_id: scId, num_member_invites: n }, "سهمیهٔ دعوت ثبت شد"); });
    mkA("چت سنجاقشده افزودن", async () => { const cid = await uiAsk("شناسهٔ چت:"); if (!cid) return; run("add_social_club_pinned_chat", { social_club_id: scId, chat_id: cid }, "چت سنجاق شد"); });
    mkA("چت سنجاقشده برداشتن", () => run("remove_social_club_pinned_chat", { social_club_id: scId }, "چت برداشته شد"));
    mkA("اتاق دورهٔای افزودن", async () => { const rcid = await uiAsk("شناسهٔ اتاق دورهٔای:"); if (!rcid) return; run("add_social_club_recurring_room", { social_club_id: scId, recurring_room_id: rcid }, "اتاق دورهٔای اضافه شد"); });
    mkA("اتاق دورهٔای برداشتن", () => run("remove_social_club_recurring_room", { social_club_id: scId }, "اتاق دورهٔای برداشته شد"));
    mkA("موقعیت افزودن", async () => { const loc = await uiAsk("نام موقعیت (مکان):"); if (!loc) return; run("add_social_club_location", { social_club_id: scId, location: loc }, "موقعیت اضافه شد"); });
    mkA("موقعیت برداشتن", () => run("remove_social_club_location", { social_club_id: scId }, "موقعیت برداشته شد"));
    if (perms.can_delete_club) mkA("حذف هاوس", async () => { const ok = await iosModal("حذف هاوس", "این کار برگشتپذیر نیست. حذف شود؟", [{ t: "حذف", k: "red" }, "انصراف"]); if (ok !== "حذف") return; await run("delete_social_club", { social_club_id: scId }, "هاوس حذف شد"); }, true);
  }
  /* ── فیبل توسعهٔ ۳: مدیریت لیست انتظار مالک — لیست واقعی get_social_club_waitlist با
     پذیرش (approve_social_club_waitlist_user) و رد (ignore_social_club_waitlist_user) per-user ── */
  if (perms.can_view_waitlist || isAdmin) {
    tpWait.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>لیست انتظار</span></div><div class="card" id="wl-box">${skeletonCards(2)}</div>`);
    api("get_social_club_waitlist", { social_club_id: scId, source: 1 }).then(rr => {
      const box = document.getElementById("wl-box"); if (!box) return;
      const us = rr.waitlist || rr.waitlist_users || rr.users || [];
      if (rr.success === false || !us.length) { box.innerHTML = `<div class="note">${rr.success === false && rr.error_message ? esc(rr.error_message || "در دسترس نیست") : "لیست انتظار خالی است"}</div>`; return; }
      box.innerHTML = `<div class="t">${toFaDigits(us.length)} نفر در انتظار</div>`;
      /* گیت پذیرش از پرچم اختصاصی نقش (سازنده/مدیر) گره میخورد نه از پرچم مشاهدهٔ لیست (حسابرسی بند ۵):
         دیدهٔ لیست با can_view_waitlist || isAdmin، ولی دکمههای پذیرش/رد فقط برای isAdmin */
      const canAdmit = !!isAdmin;
      us.forEach(u => {
        const p = u.user_profile || u;
        const uid2 = p.user_id || u.user_id;
        const el = $(`<div style="display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid rgba(0,0,0,.06)">
          ${avatarHtml(p, 40)}
          <div style="flex:1;min-width:0"><div class="t">${esc(p.name || "")}</div><div class="s">${esc(p.username || "")}${folTxt(p)}</div></div>
          ${canAdmit ? '<button class="mini" data-a>پذیرش</button><button class="mini" data-r style="opacity:.7">رد</button>' : '<span class="s">پذیرش فقط برای سازنده/مدیر هاوس</span>'}</div>`);
        el.style.cursor = "pointer";
        el.onclick = (ev) => { if (ev.target.tagName !== "BUTTON") profileScreen(uid2); };
        const ab = el.querySelector("[data-a]");
        if (ab) ab.onclick = async () => { const g = await api("approve_social_club_waitlist_user", { social_club_id: scId, user_profile_id: uid2, source: 1 }).catch(e => netFail(e, true)); toast(g.success !== false ? "پذیرفته شد: " + (p.name || "") : (g.error_message || "ناموفق")); if (g.success !== false) { el.remove(); if (!box.querySelector("[data-a]")) box.innerHTML = `<div class="note">لیست انتظار خالی شد</div>`; } };
        const rbj = el.querySelector("[data-r]");
        if (rbj) rbj.onclick = async () => { const g = await api("ignore_social_club_waitlist_user", { social_club_id: scId, user_profile_id: uid2, source: 1 }).catch(e => netFail(e, true)); toast(g.success !== false ? "رد شد: " + (p.name || "") : (g.error_message || "ناموفق")); if (g.success !== false) { el.remove(); if (!box.querySelector("[data-a]")) box.innerHTML = `<div class="note">لیست انتظار خالی شد</div>`; } };
        box.appendChild(el);
      });
    }).catch(e => { const box = document.getElementById("wl-box"); if (box) box.innerHTML = `<div class="note">لیست انتظار لود نشد — چند لحظه بعد دوباره امتحان کن</div>`; });
  } else if (isMember) {
    tpWait.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>لیست انتظار</span></div><div class="card"><div class="s">مدیریت لیست انتظار فقط برای سازنده/مدیر هاوس باز است</div></div>`);
  }
  /* ── اطلاعات عمومی: لینک و وضعیت انتظار من ── */
  tpWait.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>اطلاعات</span></div><div id="info-acts" style="display:flex;flex-wrap:wrap;gap:6px"></div>`);
  const inf = document.getElementById("info-acts");
  const mkI = (label, fn) => { const b = document.createElement("button"); b.className = "mini"; b.textContent = label; b.onclick = fn; inf.appendChild(b); return b; };
  mkI("لینک هاوس", async () => { const l = houseLink(scId); const rr = { unused: true }; toast(l ? "لینک: " + String(l).slice(0, 90) : "لینکی نبود"); if (l && navigator.clipboard) navigator.clipboard.writeText(String(l)).catch(e => netFail(e, true)); });
  deadify(mkI("وضعیت انتظار من", null), "وضعیت لیست انتظار روی سرور کلابهاوس موجود نیست (۴۰۴ قطعی) — نتیجهٔ درخواست عضویت با توست اعلام میشود");
}

