/* کلاب‌وب — کلاینت وب کلابهاوس
   ماژولها: لاگین، خانه (فید)، فعالیت، کاوش/جستجو، اتاق کامل (چت/واکنش/دست/مدیریت صحنه/نظرسنجی)،
   پروفایل کامل (فید/ویو/هاوسها/نظرسنجی/پخش مجدد/ویو/نشانها/تنظیمات)، اعلانها */
let CH_THEME = localStorage.getItem("ch_theme") || "light";
document.documentElement.dataset.theme = CH_THEME;
function setTheme(t) { CH_THEME = t; document.documentElement.dataset.theme = t; localStorage.setItem("ch_theme", t); }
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
    _profCache.set(key, { t: Date.now(), v });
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
    .then(v => { _sCache.set(key, { t: Date.now(), v }); _sFlight.delete(key); return v; })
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
async function api(ep, body = null, opts = {}) {
  /* لایهٔ ضدبمباران: endpointهای GET-فقط به GET با همان querystring تبدیل میشوند؛
     get_profile از کش (TTL ۹۰ ثانیه، single-flight) میگذرد؛ همهٔ درخواستها از throttle
     سراسری (حداکثر ۶ همزمان با صف) میگذرند؛ ۴۲۹ فقط پیام صادقانه — بدون retry خودکار. */
  const QUIET_404 = new Set(["get_following", "get_club", "get_language_preferences", "me", "get_channel_messages", "validate_phone_number"]);
  const GET_ONLY = new Set(["get_recent_channels_speakers", "get_language_preferences", "get_chats", "get_handraise_queue", "get_channel_replayers", "get_replays", "get_initiated_waves", "get_saved_replays", "get_received_waves", "get_channel_messages", "get_followers", "get_following"]);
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
    Object.entries(body || {}).forEach(([k, v]) => { if (v != null) qs.set(k, String(v)); });
    qep = epName + (qs.toString() ? "?" + qs.toString() : "");
    isGet = true;
  }
  const opt = isGet
    ? { method: "GET", headers: { "X-CH-Token": S.token, "X-CH-UID": S.uid || "<0>", "X-CH-DeviceId": S.deviceId } }
    : { method: "POST", headers: { "Content-Type": "application/json", "X-CH-Token": S.token, "X-CH-UID": S.uid || "<0>", "X-CH-DeviceId": S.deviceId }, body: JSON.stringify(body) };
  let r;
  try { r = await throttledFetch("/api/" + qep, opt); }
  catch (e) { return netFail(e, opts.quiet); }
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
    localStorage.removeItem("ch_token"); S.token = null;
    j = { success: false, error_message: "نشست منقضی شد — دوباره وارد شو" };
    localStorage.removeItem("ch_token"); S.token = null;
    if (!location.hash.includes("relogin")) { location.hash = "relogin"; loginScreen("نشست منقضی شد — دوباره وارد شو"); }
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
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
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
let topLinkFn = null;
const ic_invite = `<svg viewBox="0 0 24 24"><circle cx="10" cy="8.5" r="3.4"/><path d="M3.8 19.5c1-3.4 3.6-5 6.2-5s5.2 1.6 6.2 5"/><path d="M18.5 6.5v6M15.5 9.5h6"/></svg>`;
const ic_bell = `<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/></svg>`;
const ic_gear = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.56-1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.09a1.7 1.7 0 0 0 1-1.56V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.09a1.7 1.7 0 0 0 1.56 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.56 1z"/></svg>`;
/* آیکنهای هموزن جایگزین ایموجیهای تزئینی — فقط ظاهر؛ مقادیر ارسالی به سرور دستنخورده میمانند */
const ic_play = `<svg class="ic-s" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>`;
const ic_pause = `<svg class="ic-s" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`;
const ic_heart = `<svg class="ic-s" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3.1A4.6 4.6 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>`;
function topbar(title, linkText, linkFn, actions) {
  topLinkFn = linkFn || null;
  const meAv = S.me && S.me.photo_url ? `<img class="top-av" id="top-av" src="${esc(S.me.photo_url)}" alt="" onerror="this.remove()">` : "";
  const acts = actions ? `<div class="top-acts">${actions}</div>` : "";
  return `<div class="topbar"><span class="top-title" style="flex:1">${esc(title)}</span>${acts}${linkText ? `<a id="toplink">${esc(linkText)}</a>` : ""}${meAv}</div>`;
}
/* آواتار هدر بعد از me() دیر برسد هم درج/سیمکشی شود — رندر اولیه پیش از پاسخ سرور بدون آواتار میماند */
function updateTopAvatar() {
  const tb = document.querySelector(".topbar");
  if (!tb || !S.me || !S.me.photo_url) return;
  let av = document.getElementById("top-av");
  if (!av) { tb.insertAdjacentHTML("beforeend", `<img class="top-av" id="top-av" src="${esc(S.me.photo_url)}" alt="" onerror="this.remove()">`); av = document.getElementById("top-av"); }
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
  const item = (id, label, sub, cls) => `<button class="av-row ${cls || ""}" id="${id}"><span class="av-l">${label}</span>${sub ? `<span class="av-s">${sub}</span>` : ""}<span class="av-chev">‹</span></button>`;
  sh.innerHTML = `<div class="sheet-handle"></div><div class="sheet-title">${esc((S.me && S.me.name) || "من")}</div>
    ${item("am-prof", "پروفایل من")}
    ${item("am-edit", "ویرایش پروفایل")}
    ${item("am-status", "وضعیت", "وضعیت اتصال سرور")}
    ${item("am-invite", "دعوت دوستان")}
    ${item("am-acts", "فعالیتها")}
    ${item("am-friends", "دوستان")}
    ${item("am-clubs", "هاوسهای من")}
    ${item("am-settings", "تنظیمات")}
    ${item("am-diag", "گزارش عیب‌یابی")}
    ${item("am-logout", "خروج از حساب", "", "danger")}`;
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
  render(`${topbar("کلاب‌وب")}
    <div class="page">
      ${msg ? `<div class="card"><div class="s">${esc(msg)}</div></div>` : ""}
      <div class="card"><div class="t">ورود با شماره و رمز</div><div class="s">توکن نشست فقط در همین مرورگر می‌ماند</div></div>
      <div style="display:flex;gap:8px">
        <input id="f-cc" inputmode="numeric" value="98" style="width:90px;text-align:center;flex:none" title="کد کشور بدون صفر و پلاس">
        <input id="f-num" inputmode="numeric" placeholder="۹۱۹۰۳۳۹۲۴۴" style="flex:1" title="شماره بدون صفر اول">
      </div>
      <input id="f-pass" type="password" placeholder="رمز">
      <button class="btn" id="f-go">ورود با رمز</button>
      <button class="btn gray" id="f-otp">ورود با کد پیامکی</button>
      <button class="btn" id="f-email">ورود با ایمیل</button>
      <button class="btn gray" id="f-manual">ورود دستی با توکن</button>
      <button class="btn gray" id="f-diag">گزارش عیب‌یابی سرور</button>
    </div>`);
  document.getElementById("f-go").onclick = async () => {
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
      S.me = up; homeScreen();
    } else {
      const em = r.error_message || "";
      const msg = em.includes("high usage")
        ? "سرور کلاب‌هاوس گفت: این اکانت زیاد تلاش کرده — چند دقیقه صبر کن و دوباره بزن (خطای ۴۲۹)"
        : "ورود ناموفق: " + (faSrvErr(em) || friendlyApiErr(0, em) || (em || "چند لحظه بعد دوباره امتحان کن"));
      loginScreen(msg);
    }
  };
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
  document.getElementById("f-otp").onclick = otpStep1;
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
    <div id="waves-strip"></div>
    <div id="sched-strip"></div>
    <div class="sec-h" id="live-car-h" style="display:none"><span>اتاقهای زندهٔ هاوسها</span><span id="live-car-cnt"></span></div>
    <div id="live-carousel" class="snap-row"></div>
    <div id="foryou-widget"></div>
    <div class="sec-h"><span>سرشناسان</span></div><div id="pinned-creators"></div>
        <div id="feed"></div>
    <div class="sentinel" id="sentinel"></div>
    <div class="sec-h"><span>جستجوی اتاقهای زنده</span></div>
    <div style="display:flex;gap:6px"><input id="room-q" placeholder="جستجوی اتاق زنده (نام یا موضوع)"><button class="btn" id="room-q-go">جستجو</button></div>
    <div id="room-q-out"></div>
    <div class="sec-h"><span>هاوسهای محبوب</span></div><div class="row" id="disc-houses"></div>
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
  /* ── هیرو CTA خانه: سلام واقعی بر اساس ساعت + نام واقعی از me + شمار واقعی اتاقهای زنده ── */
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
      const el = $(`<div class="card" style="display:flex;gap:10px;align-items:center">${avatarHtml(u, 40)}<div style="flex:1"><div class="t">${esc(u.name || "")}</div><div class="s">میخواهد با تو حرف بزند</div></div><button class="mini">پذیرفتن</button></div>`);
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
    const faCountdown = (sec) => {
      if (sec <= 0) return "همین حالا";
      const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60);
      if (d > 0) return toFaDigits(d) + " روز و " + toFaDigits(h) + " ساعت";
      if (h > 0) return toFaDigits(h) + " ساعت و " + toFaDigits(m) + " دقیقه";
      return toFaDigits(Math.max(m, 1)) + " دقیقه";
    };
    const MAX = 5, shown = evs.slice(0, MAX);
    const headCount = evs.length > MAX
      ? `اتاقهای زمانبندیشده — ${toFaDigits(MAX)} از ${toFaDigits(evs.length)}`
      : `اتاقهای زمانبندیشده — ${toFaDigits(evs.length)} اتاق`;
    box.innerHTML = `<div class="sec-h"><span>${headCount}</span></div><div class="ev-list"></div>`;
    const list = box.querySelector(".ev-list");
    if (!list) return;
    shown.forEach(e => {
      const ts = Number(e.time_start_epoch || e.time_start || 0);
      const dt = ts ? new Date(ts * 1000) : null;
      const eid = String(e.event_id || e.event_hashid || "");
      const el = $(`<div class="card ev-card">
        <div class="ev-main">
          <div class="ev-title">${esc(e.name || e.title || "رویداد")}</div>
          <div class="ev-sub"><span class="ev-house-dot"></span>${esc(e._house ? "هاوس " + e._house : "")}</div>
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
        el.onclick = () => clubScreen(h.id);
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
      el.onclick = () => profileScreen(Number(u.user_id || u.uid));
      pc.appendChild(el);
    };
    PIN_CREATORS.forEach(u => wire({ user_id: u.uid, name: u.name, username: (u.username || "").replace("@", ""), photo_url: u.photo }, "سازندهٔ " + u.house, u.followers));
    window._homeRefreshNotables = async () => {
      try {
        /* کارتهای پویای قبلی حذف — سه سازندهٔ ثابت میمانند */
        Array.from(pc.querySelectorAll(".creator-card.dyn")).forEach(e => e.remove());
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
        /* ۱) لیدر/مدیر/بنیانگذار واقعی سه هاوس (فلگ سرور) */
        for (const h of PIN_HOUSES) {
          const m = await api("get_social_club_members", { social_club_id: h.id, admins_only: false, page_size: 100 }, { quiet: true }).catch(e => netFail(e, true));
          (m.users || []).forEach(u => {
            const role = u.is_founder ? "بنیانگذار " + h.name : (u.is_leader ? "لیدر " + h.name : (u.is_admin ? "مدیر " + h.name : ""));
            if (role) add(u, role);
          });
        }
        /* ۲) سازندگان هاوسهای محبوب فید کشف — فراتر از سه هاوس */
        const df = await api("get_discovery_feed", {}, { quiet: true }).catch(e => netFail(e, true));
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
        const TOP = 12;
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
      } else for (const q of ["skeptic", "jacob radio", "jacob media"]) {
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
      window._pinnedRoomsCache = { t: Date.now(), rooms };
      if (rooms.length) {
        const reg = window._liveRoomRegistry || new Map();
        rooms.forEach(ch => reg.set(ch.channel, ch));
        if (window._updateLiveCount) window._updateLiveCount();
        const car = document.getElementById("live-carousel");
        if (car && car.isConnected) {
          rooms.slice(0, 100).reverse().forEach(ch => {
            const photo = (ch.club || {}).photo_url || "";
            const sp = (ch.users || [])[0] || {};
            const el = $(`<div class="card snap-card live-card" style="cursor:pointer"><div class="lc-img">${photo ? `<img src="${esc(photo)}">` : ""}<div class="lc-ov"></div><span class="live-badge"><span class="live-dot"></span>زنده</span></div><div class="lc-body"><div class="t lc-topic">${esc(ch.topic || "بدون تاپیک")}</div><div class="s">${esc((ch.club || {}).name || "")}${sp.name ? " · " + esc(sp.name) : ""} · ${toFaDigits(ch.num_all ?? 0)} شنونده</div><button class="join-btn">ورود<span class="arr">←</span></button></div></div>`);
            el.onclick = () => roomScreen(ch.channel, ch.topic || "");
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
      /* هاوسهای عضو واقعی + سرچ زندهٔ هر هاوس (نتایج با نام هاوس فیلتر میشوند) */
      const clubs = await api("get_user_social_clubs", { user_id: Number(S.uid) }, { quiet: true }).catch(e => netFail(e, true));
      const myClubs = ((clubs.clubs || clubs.social_clubs || [])).filter(c => c && c.name).slice(0, 5);
      for (const cl of myClubs) {
        const r = await searchBg({ query: cl.name, limit_to_object_types: ["LiveChannel"], page_size: 30 }).catch(e => netFail(e, true));
        (r.items || []).forEach(it => {
          const ch = it.channel || {};
          if (((ch.club || {}).name || "") === cl.name) pushRoom(ch, "عضو " + cl.name);
        });
      }
      box = document.getElementById("foryou-widget");
      if (!box || !box.isConnected) return;
      if (!rooms.length) { box.innerHTML = ""; return; }
      const reg = window._liveRoomRegistry || new Map();
      rooms.forEach(({ ch }) => reg.set(ch.channel, ch));
      if (window._updateLiveCount) window._updateLiveCount();
      box.innerHTML = `<div class="sec-h"><span>مخصوص تو</span></div>`;
      const row = document.createElement("div"); row.className = "snap-row snap-sm"; box.appendChild(row);
      rooms.slice(0, 12).forEach(({ ch, why }) => {
        const sp = (ch.users || [])[0] || {};
        const el = $(`<div class="card card-room snap-card" style="cursor:pointer"><span class="why-pill">${esc(why)}</span><div class="t">${esc(ch.topic || "بدون تاپیک")}</div><div class="s">${esc(sp.name || "")} · ${toFaDigits(ch.num_all ?? 0)} شنونده</div><button class="join-btn">ورود<span class="arr">←</span></button></div>`);
        el.onclick = () => roomScreen(ch.channel, ch.topic || "");
        const jb = el.querySelector(".join-btn"); if (jb) jb.onclick = (ev) => { ev.stopPropagation(); roomScreen(ch.channel, ch.topic || ""); };
        row.appendChild(el);
      });
    } catch (e) { box = document.getElementById("foryou-widget"); if (box) box.innerHTML = ""; }
  })();
  const tbInv = document.getElementById("tb-inv");
  if (tbInv) tbInv.onclick = () => {
    navigator.clipboard && navigator.clipboard.writeText("https://www.clubhouse.com/profile/" + S.uid);
    toast("لینک پروفایلت کپی شد — برای دعوت دوستان بفرست");
  };
  const tbBell = document.getElementById("tb-bell");
  if (tbBell) tbBell.onclick = () => notifModal();
  notifRefreshBadge();
  if (!S._ntBadgeTimer) S._ntBadgeTimer = setInterval(() => {
    if (document.hidden || document.querySelector(".nt-modal")) return;
    if (window.Realtime && Realtime.isLive()) return; /* بج لحظهای از کانال user.{uid} میآید */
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
        box.appendChild(replayCard(it.replay || it));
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
  const fa = { "": "برای تو", "for_you": "برای تو", "entertainment": "سرگرمی", "politics": "سیاست", "faith": "ایمان" };
  ["", "entertainment", "politics", "faith", ...(S._topics || [])].forEach(k => {
    /* گارد PAGEERROR «k.replace is not a function»: تاپیکهای سرور همیشه رشته نیستند */
    const kk = typeof k === "string" ? k : "";
    const label = fa[kk] || fa[kk.replace("for_you", "")] || esc(kk);
    const b = $(`<button class="pill-t ${kk === (S.feedTopic || "") ? "on" : ""}">${kk === "" ? "برای تو" : label}</button>`);
    b.onclick = () => { S.feedTopic = kk; homeScreen(); };
    pillsBox.appendChild(b);
  });
  // هاوسهای محبوب
  const drawHouse = (c) => {
    const hBox = document.getElementById("disc-houses"); if (!hBox || !c) return;
    const el = $(`<div class="house" style="cursor:pointer"><div class="sq">${c.photo_url ? `<img src="${esc(c.photo_url)}">` : esc((c.name || "?")[0])}</div><div class="n">${esc(c.name || "")}</div></div>`);
    el.onclick = () => clubScreen(String(c.social_club_id || c.club_id || c.slug || c.name));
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
    el.onclick = () => roomScreen(ch.channel);
    return el;
  };
  const rcsCache = api("get_recent_channels_speakers?page_size=30", null).catch(e => netFail(e, true));
  const runRoomSearch = async () => {
    const q = toEnDigits(document.getElementById("room-q").value.trim());
    if (!q) return toast("چیزی برای جستجو بنویس");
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
      const el = $(`<div class="row-cell" style="display:flex;gap:8px;align-items:center;cursor:pointer">${avatarHtml(u, 40)}<div style="flex:1"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username || "")} · ${toFaDigits(u.num_followers ?? u.follower_count ?? 0)} دنبالکننده</div></div>${followBtnHtml(u)}</div>`);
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
    let clubs = r.social_clubs || r.clubs || [];
    if (!clubs.length) {
      const r2 = await api("search_clubs", { query: q, page_size: 25 }).catch(e => netFail(e, true));
      clubs = r2.clubs || r2.social_clubs || [];
    }
    clubQOut.innerHTML = "";
    if (!clubs.length) { clubQOut.innerHTML = `<div class="note">هاوسی با این نام پیدا نشد</div>`; return; }
    clubs.slice(0, 10).forEach(c => {
      const cid = c.club_id || c.social_club_id;
      const el = $(`<div class="row-cell" style="display:flex;gap:8px;align-items:center;cursor:pointer">${c.photo_url ? `<img src="${esc(c.photo_url)}" style="width:36px;height:36px;border-radius:50%">` : `<div style="width:36px;height:36px;border-radius:50%;background:#2c2c30;color:#fff;display:flex;align-items:center;justify-content:center">${esc((c.name || "?")[0])}</div>`}<div style="flex:1"><div class="t">${esc(c.name || "")}</div><div class="s">${toFaDigits(c.num_members ?? c.num_followers ?? 0)} عضو</div></div><button class="mini" data-f>دنبال</button></div>`);
      el.onclick = () => clubScreen(String(c.social_club_id || c.club_id || c.slug || c.name));
      el.querySelector("[data-f]").onclick = async (e) => {
        e.stopPropagation();
        if (!cid) return toast("شناسهٔ هاوس در پاسخ نبود");
        const fr = await api("follow_club", { club_id: cid });
        if (fr.success !== false) { e.target.textContent = "دنبال شد"; e.target.disabled = true; e.target.style.opacity = ".5"; toast((c.name || "") + " دنبال شد"); }
        else toast(fr.error_message || "دنبال کردن ناموفق");
      };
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
            el.onclick = () => profileScreen(u.user_id);
            el.appendChild(followBtnRow(u));
            userQOut.appendChild(el);
          });
        } else userQOut.innerHTML = `<div class="note">حلقهٔ گراف فعلا نتیجه نداشت — با جستجو شروع کن</div>`;
      } else {
        /* جهانی: افراد شاخص زنده */
        const jr = await api("get_recent_channels_speakers?page_size=30", null).catch(e => netFail(e, true));
        const sugg = (jr.users || []).slice(0, 10);
        userQOut.innerHTML = `<div class="note">این افراد جهانی الان زندهاند — از همینجا شروع کن:</div>`;
        if (sugg.length) sugg.forEach(u => { const el = $(`<div class="card" style="display:flex;gap:10px;align-items:center">${avatarHtml(u, 40)}<div style="flex:1;cursor:pointer"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username || "")}</div></div></div>`); el.onclick = () => profileScreen(u.user_id); el.appendChild(followBtnRow(u)); userQOut.appendChild(el); });
        else userQOut.innerHTML += `<div class="note">فعلا گویندهای آنلاین نبود — با جستجوی بالا شروع کن</div>`;
        /* اتاقهای جهانی زنده */
        const jchs = (jr.channels || jr.recent_channels || []).filter(c => c && (c.channel || c.topic));
        if (jchs.length) {
          clubQOut.innerHTML = `<div class="note">اتاقهای جهانی زندهٔ همین حالا:</div>`;
          jchs.slice(0, 7).forEach(ch => {
            const el = $(`<div class="card" style="cursor:pointer"><div class="t">${esc(ch.topic || "اتاق")}</div><div class="s">${toFaDigits(ch.num_all ?? 0)} نفر · ${esc((ch.host_user_profile || {}).name || "")}</div></div>`);
            el.onclick = () => roomScreen(ch.channel);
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
            const el = $(`<div class="row-cell" style="display:flex;gap:8px;align-items:center;cursor:pointer">${c.photo_url ? `<img src="${esc(c.photo_url)}" style="width:36px;height:36px;border-radius:50%">` : `<div style="width:36px;height:36px;border-radius:50%;background:#2c2c30;color:#fff;display:flex;align-items:center;justify-content:center">${esc((c.name || "?")[0])}</div>`}<div style="flex:1"><div class="t">${esc(c.name || "")}</div><div class="s">${toFaDigits(c.num_members ?? 0)} عضو</div></div><button class="mini" data-f>دنبال</button></div>`);
            el.onclick = () => clubScreen(String(cid));
            el.querySelector("[data-f]").onclick = async (e) => { e.stopPropagation(); const fr = await api("follow_club", { club_id: cid }); if (fr.success !== false) { e.target.textContent = "دنبال شد"; e.target.disabled = true; toast((c.name || "") + " دنبال شد"); } else toast(fr.error_message || "ناموفق"); };
            clubQOut.appendChild(el);
          });
        } else {
          /* فالبک جهانی: سرچ هاوسهای پرمخاطب */
          const qs = ["Public Club", "Music", "ایران"]; const seen2 = new Set(); const picks2 = [];
          for (const q of qs) { if (picks2.length >= 7) break; const rr = await searchBg({ query: q, limit_to_object_types: ["SocialClub"] }).catch(e => netFail(e, true)); (rr.items || []).forEach(it => { const sc = it.social_club || {}; const k = String(sc.social_club_id); if (k && !seen2.has(k) && picks2.length < 7) { seen2.add(k); picks2.push(sc); } }); }
          clubQOut.innerHTML = `<div class="note">هاوسهای جهانی پرطرفدار:</div>`;
          picks2.forEach(c => {
            const el = $(`<div class="row-cell" style="display:flex;gap:8px;align-items:center;cursor:pointer"><div style="flex:1"><div class="t">${esc(c.name || "")}</div><div class="s">${esc(c.subtitle || "")}</div></div><button class="mini" data-f>دنبال</button></div>`);
            el.onclick = () => clubScreen(String(c.social_club_id || c.slug || c.club_id || c.name));
            el.querySelector("[data-f]").onclick = async (e) => { e.stopPropagation(); const fr = await api("follow_club", { club_id: c.social_club_id }); if (fr.success !== false) { e.target.textContent = "دنبال شد"; e.target.disabled = true; toast((c.name || "") + " دنبال شد"); } else toast(fr.error_message || "ناموفق"); };
            clubQOut.appendChild(el);
          });
        }
      } else {
        /* جهانی: هاوسهای پرطرفدار */
        const qs = ["Public Club", "Music", "ایران", "Podcast"]; const seen2 = new Set(); const picks2 = [];
        for (const q of qs) { if (picks2.length >= 7) break; const rr = await searchBg({ query: q, limit_to_object_types: ["SocialClub"] }).catch(e => netFail(e, true)); (rr.items || []).forEach(it => { const sc = it.social_club || {}; const k = String(sc.social_club_id); if (k && !seen2.has(k) && picks2.length < 7) { seen2.add(k); picks2.push(sc); } }); }
        clubQOut.innerHTML = `<div class="note">هاوسهای پرطرفدار جهانی:</div>`;
        picks2.forEach(c => {
          const el = $(`<div class="row-cell" style="display:flex;gap:8px;align-items:center;cursor:pointer"><div style="flex:1"><div class="t">${esc(c.name || "")}</div><div class="s">${esc(c.subtitle || "")}</div></div><button class="mini" data-f>دنبال</button></div>`);
          el.onclick = () => clubScreen(String(c.social_club_id || c.slug || c.club_id || c.name));
          el.querySelector("[data-f]").onclick = async (e) => { e.stopPropagation(); const fr = await api("follow_club", { club_id: c.social_club_id }); if (fr.success !== false) { e.target.textContent = "دنبال شد"; e.target.disabled = true; toast((c.name || "") + " دنبال شد"); } else toast(fr.error_message || "ناموفق"); };
          clubQOut.appendChild(el);
        });
      }
    } catch (e) { clubQOut.innerHTML = `<div class="note">هاوسهای پیشنهادی بارگذاری نشد — ${esc(String(e).slice(0, 60))}</div>`; }
  })();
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
  render(topbar("فعالیت") + `<div class="page"><div id="page-loading">${skeletonCards(5)}</div></div>` + tabs("act"));
  wireTabs();
  const a = await loadGuard(document.querySelector(".page"), () => api("get_activities", {}), () => activitiesScreen()).catch(e => netFail(e, true));
  const acts = a.activities || [];
  const box = document.getElementById("app");
  const page = document.querySelector(".page");
  page.innerHTML = acts.length ? "" : `<div class="note">فعالیتی نیست — وقتی کاری در کلابهاوس بکنی اینجا میآید</div>`;
  const faActType = t => ({ follow: "دنبال کرد", follow_club: "هاوس را دنبال کرد", join_channel: "به اتاق پیوست", add_speaker: "روی صحنه رفت", channel_start: "اتاق تازه افتاد", invite: "دعوت کرد", chat_message: "پیام فرستاد", social_club_join: "به هاوس پیوست", wave: "ویو فرستاد", emoji_reaction: "واکنش گذاشت" }[t] || "");
  acts.forEach(x => {
    const tl = faActType(x.type || "") || "";
    page.appendChild($(`<div class="card"><div class="s">${esc(tl)}${tl ? " · " : ""}${esc((x.user_profile || {}).name || x.message || "")} · ${esc(String(x.time_created || ""))}</div></div>`));
  });
  if (acts.length) {
    const more = document.createElement("button");
    more.className = "btn gray"; more.textContent = "فعالیت بیشتر ";
    more.onclick = async () => {
      const r = await api("expand_activities", { page: (S._actPage = (S._actPage || 1) + 1) }).catch(e => netFail(e, true));
      const xs = r.activities || [];
      if (xs.length) xs.forEach(x => page.appendChild($(`<div class="card"><div class="s">${esc(x.type || "")} · ${esc((x.user_profile || {}).name || x.message || "")} · ${esc(String(x.time_created || ""))}</div></div>`)));
      else toast("فعالیتی بیشتر نبود" + (r.success === false ? " — " + (r.error_message || "") : ""));
      more.textContent = "صفحهٔ " + toFaDigits(S._actPage + 1);
    };
    page.appendChild(more);
  }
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
  return toFaDigits(d.getFullYear() - 621 > 0 ? d.toLocaleDateString("fa-IR") : String(ts));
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
        st.style.cssText = "margin-top:8px;font-size:13px;color:var(--text-2,#8a8a8e)";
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
  const el = $(`<div class="row-cell">${avatarHtml(p, 40)}<div style="flex:1;min-width:0"><div class="t">${esc(p.name || "")}</div><div class="s">${reason ? esc(reason) + " · " : ""}${esc(p.username || "")}</div></div><span class="fb-slot"></span><button class="mini">نمایه</button></div>`);
  appendFollowBtn(el.querySelector(".fb-slot"), p);
  el.querySelector(".mini:not([data-f])").onclick = () => profileScreen(p.user_id);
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
async function exploreScreen() {
  S.searchTypes = S.searchTypes || ["UserProfile", "LiveChannel", "SocialClub", "Event", "Replay"];
  render(topbar("کاوش") + `<div class="page">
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
      const b = $(`<button class="seg-b ${on ? "on" : ""}" style="border-radius:16px">${esc(label)}</button>`);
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
  const runSearch = () => document.getElementById("q-go").click();
  searchInput.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); runSearch(); } });
  /* دبیانس تایپ زندهٔ جستجو: ۴۰۰ms پس از آخرین نویسه، خودکار جستجو میکند — هر نویسه یک درخواست نمیشود */
  let _qDeb = null;
  searchInput.addEventListener("input", () => {
    clearTimeout(_qDeb);
    const v = searchInput.value.trim();
    if (v.length < 2) return;
    _qDeb = setTimeout(() => { if (searchInput.value.trim() === v) runSearch(); }, 400);
  });
  document.getElementById("q-go").onclick = async () => {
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
        el.onclick = () => roomScreen(ch.channel);
        return el;
      }],
      ["user", "کاربران", users, u => userRow(u)],
      ["house", "هاوسها", bk.SocialClub.length ? bk.SocialClub : (r.social_clubs || r.clubs || []), c => {
        const el = $(`<div class="row-cell" style="display:flex;gap:8px;align-items:center">${c.photo_url ? `<img src="${esc(c.photo_url)}" style="width:36px;height:36px;border-radius:50%">` : ""}<div style="flex:1"><div class="t">${esc(c.name || "")}</div><div class="s">${esc(c.subtitle || "") || toFaDigits(c.num_members ?? c.num_followers ?? 0) + " عضو"}</div></div><button class="mini">مشاهده</button></div>`);
        el.querySelector(".mini").onclick = () => clubScreen(String(c.social_club_id || c.club_id || c.slug || c.name));
        return el;
      }],
      ["replay", "ریپلیها", bk.Replay.length ? bk.Replay : (r.replays || []), rp => {
        const ch = rp.channel || rp.replay || rp;
        const el = $(`<div class="card" style="cursor:pointer"><div class="t">${esc(ch.topic || rp.title || "ریپلی")}</div><div class="s">${ch.duration ? toFaDigits(Math.round(ch.duration / 60)) + " دقیقه" : ""}</div></div>`);
        el.onclick = () => joinReplay(ch);
        return el;
      }],
      ["event", "رویدادها", bk.Event.length ? bk.Event : (r.events || []), e => {
        const el = $(`<div class="card"><div class="t">${esc(e.name || e.title || "")}</div><div class="s">${e.time_start ? "زمان: " + toFaDigits(new Date(e.time_start).toLocaleString("fa-IR")) : ""}</div></div>`);
        return el;
      }],
      ["tr", "نقل سخنها", bk.SegmentTranscription.length ? bk.SegmentTranscription : (r.transcriptions || r.segment_transcriptions || []), tr => $(`<div class="card"><div class="s">${esc(String(tr.text || tr.transcript || tr).slice(0, 140))}</div></div>`)],
    ];
    const avail = cats.filter(([k, l, list]) => (list || []).length);
    if (!avail.length) { res.innerHTML = `<div class="note">چیزی برای «${esc(q)}» پیدا نشد — دستهٔ دیگری از فیلترها را روشن کن یا عبارت را عوض کن</div>`; return; }
    const drawCat = (k) => {
      res.querySelectorAll(".res-tab").forEach(x => x.classList.toggle("on", x.dataset.k === k));
      const c = cats.find(([k2]) => k2 === k);
      const list = (c[2] || []);
      let out = res.querySelector(".res-body");
      if (!out) { out = document.createElement("div"); out.className = "res-body"; res.appendChild(out); }
      out.innerHTML = `<div class="sec-h"><span>${c[1]} — ${toFaDigits(list.length)}</span></div>`;
      list.slice(0, 25).forEach(x => out.appendChild(c[3](x)));
    };
    const bar = document.createElement("div");
    bar.className = "res-tabs";
    avail.forEach(([k, label, list]) => {
      const b = $(`<button class="res-tab" data-k="${k}">${esc(label)}<span class="res-cnt">${toFaDigits((list || []).length)}</span></button>`);
      b.onclick = () => drawCat(k);
      bar.appendChild(b);
    });
    res.appendChild(bar);
    drawCat(avail[0][0]);
  };
  /* ── اتاقهای زندهٔ الان (GET get_recent_channels_speakers) ── */
  const jr = await api("get_recent_channels_speakers?page_size=30", null).catch(e => netFail(e, true));
  const jchs = (jr.channels || jr.recent_channels || []).filter(c => c && (c.channel || c.topic));
  const jrBox = document.getElementById("joinrooms");
  if (jchs.length) {
    jrBox.innerHTML = "";
    jchs.slice(0, 12).forEach(ch => {
      const el = $(`<div class="card" style="cursor:pointer"><div class="t">${esc(ch.topic || "اتاق")}</div><div class="s">${toFaDigits(ch.num_all ?? (ch.users || []).length)} نفر · میزبان: ${esc((ch.host_user_profile || {}).name || "نامشخص")}</div></div>`);
      el.onclick = () => roomScreen(ch.channel);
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
        el.onclick = () => roomScreen(ch.channel);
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
      ub.appendChild($(`<div class="card"><div class="t">${esc(e.name || e.title || "")}</div><div class="s">${e.time_start ? toFaDigits(new Date(e.time_start).toLocaleString("fa-IR")) : ""}${e.social_club && e.social_club.name ? " · " + esc(e.social_club.name) : ""}</div></div>`));
    });
    else ub.innerHTML = `<div class="note">رویداد پیشروی ثبت نشده — رویدادهای هاوسهایی که عضویت داری از همین بخش پیدای میشوند</div>`;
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
  api("get_user_social_clubs", { page_size: 20, page: 1, return_members: false }).then(r => {
    const cs = (r.social_clubs || r.clubs || []).filter(c => c && (c.name || c.social_club_id));
    hb.innerHTML = "";
    if (cs.length) cs.slice(0, 10).forEach(cl => {
      const el = $(`<div class="row-cell" style="display:flex;gap:8px;align-items:center">${cl.photo_url ? `<img src="${esc(cl.photo_url)}" style="width:36px;height:36px;border-radius:50%">` : ""}<div style="flex:1;min-width:0"><div class="t">${esc(cl.name || "")}</div><div class="s">${toFaDigits(cl.num_members ?? 0)} عضو</div></div><button class="mini" data-hf>دنبال کردن</button><button class="mini">مشاهده</button></div>`);
      el.querySelector(".mini:not([data-hf])").onclick = () => clubScreen(String(cl.social_club_id || cl.club_id || cl.name));
      el.querySelector("[data-hf]").onclick = async (e) => {
        e.stopPropagation();
        const rid = cl.social_club_id || cl.club_id;
        const r2 = await api("follow_club", { club_id: rid }).catch(er => ({ success: false, error_message: String(er) }));
        if (r2.success !== false) { e.target.textContent = "دنبالشده"; e.target.disabled = true; e.target.style.opacity = ".5"; toast("هاوس دنبال شد: " + (cl.name || "")); }
        else toast("دنبال کردن هاوس ناموفق — " + (r2.error_message || ""));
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
    const el = $(`<div class="row-cell" style="display:flex;gap:8px;align-items:center">${c.photo_url ? `<img src="${esc(c.photo_url)}" style="width:36px;height:36px;border-radius:50%">` : ""}<div style="flex:1;min-width:0"><div class="t">${esc(c.name || "")}</div><div class="s">${toFaDigits(c.num_members ?? 0)} عضو</div></div><button class="mini">مشاهده</button></div>`);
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
    <div class="house-select-wrap"><select id="ev-club" class="house-select">${opts}</select></div>
    <div class="sec-h"><span>رویدادها</span></div><div id="ev-list"></div>`;
  const list = document.getElementById("ev-list");
  /* تفکیک نقش: فرم ساخت رویداد فقط وقتی برای هاوس انتخابی دسترسی واقعی هست رندر میشود
     (permissions.can_create_edit_events از پاسخ get_social_club) */
  let evPerm = { isAdmin: false, canEvents: false };
  const checkEvPerm = async () => {
    const cid = Number(document.getElementById("ev-club").value);
    const sc = await api("get_social_club", { social_club_id: String(cid) }).catch(e => netFail(e, true));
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
    const cid = Number(document.getElementById("ev-club").value);
    list.innerHTML = skeletonCards(3);
    const r = await api("get_social_club_events", { social_club_id: cid, page_size: 30 }).catch(e => netFail(e, true));
    const es = r.events || [];
    list.innerHTML = "";
    if (!es.length) { list.innerHTML = `<div class="note">رویدادی برای این هاوس ثبت نشده${r.success === false ? " — " + esc(r.error_message || "") : ""}</div>`; return; }
    es.forEach(e => {
      const el = $(`<div class="card"><div class="t">${esc(e.name || e.title || "رویداد")}</div><div class="s">${e.time_start_epoch ? toFaDigits(new Date(e.time_start_epoch * 1000).toLocaleString("fa-IR")) : (e.time_start ? toFaDigits(new Date(e.time_start).toLocaleString("fa-IR")) : "")}</div></div>`);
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
    <div class="house-select-wrap"><select id="rp-club" class="house-select">${opts}</select></div>
    <div class="sec-h"><span>ریپلیها</span></div><div id="rp-list"></div>`;
  const list = document.getElementById("rp-list");
  const load = async () => {
    const cid = Number(document.getElementById("rp-club").value);
    list.innerHTML = skeletonCards(3);
    const r = await api("get_replays?social_club_id=" + cid + "&page=1&page_size=30", null).catch(e => netFail(e, true));
    const rs = r.replays || [];
    list.innerHTML = "";
    if (!rs.length) { list.innerHTML = `<div class="note">ریپلیای برای این هاوس نبود${r.success === false ? " — " + esc(r.error_message || "") : ""}</div>`; return; }
    rs.forEach(rp => {
      const ch = rp.channel || rp.replay || rp;
      const el = replayCard(rp);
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
  document.getElementById("rp-club").onchange = load;
  load();
}
async function topicScreen(topic) {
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
  if (!chans.length) cb.innerHTML = `<div class="note">اتاق مرتبطی پیدا نشد${chs.success === false ? " — " + esc(chs.error_message || "") : ""}</div>`;
  else chans.slice(0, 15).forEach(c => {
    const el = $(`<div class="card" style="cursor:pointer"><div class="t">${esc(c.topic || "اتاق")}</div><div class="s">${c.channel ? "کد: " + esc(c.channel) : ""}</div></div>`);
    el.onclick = () => roomScreen(String(c.channel));
    cb.appendChild(el);
  });
  const ub = document.getElementById("tp-users");
  if (!users.length) ub.innerHTML = `<div class="note">کسی پیدا نشد${us.success === false ? " — " + esc(us.error_message || "") : ""}</div>`;
  else users.slice(0, 25).forEach(u => ub.appendChild(userRow(u)));
  const clb = document.getElementById("tp-clubs");
  if (!clubs.length) clb.innerHTML = `<div class="note">هاوسی پیدا نشد${cs.success === false ? " — " + esc(cs.error_message || "") : ""}</div>`;
  else clubs.slice(0, 25).forEach(c => {
    const el = $(`<div class="row-cell" style="display:flex;gap:8px;align-items:center;cursor:pointer"><div style="flex:1"><div class="t">${esc(c.name || "")}</div><div class="s">${toFaDigits(c.num_members ?? 0)} عضو</div></div><button class="mini">مشاهده</button></div>`);
    el.onclick = () => clubScreen(String(c.social_club_id || c.club_id || c.slug || c.name));
    clb.appendChild(el);
  });
}
function userRow(u) {
  const el = $(`<div class="row-cell" data-uid="${esc(u.user_id)}">${avatarHtml(u, 40)}<div style="flex:1;min-width:0"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username || "")} · ${toFaDigits(u.num_followers ?? 0)} دنبالکننده</div></div><span class="fb-slot"></span><button class="mini">نمایه</button></div>`);
  appendFollowBtn(el.querySelector(".fb-slot"), u);
  el.querySelector(".mini:not([data-f])").onclick = () => profileScreen(u.user_id);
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
    if (diff < 86400 && d.getDate() === now.getDate()) return d.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
    if (diff < 172800) return "دیروز";
    return d.toLocaleDateString("fa-IR", { month: "short", day: "numeric" });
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
    const el = $(`<div class="row-cell dm-nc-row" style="display:flex;gap:8px;align-items:center">${avatarHtml(u, 36)}<div style="flex:1;cursor:pointer"><div class="t">${esc(name)}</div><div class="s">${esc(u.username ? "@" + u.username : "")}</div></div><button class="mini">انتخاب</button></div>`);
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
  render(topbar("چتها") + `<div class="page"><div class="sec-h"><span>گفتگوها</span></div>${skeletonCards(5)}<div class="sec-h"><span>درخواستهای گفتگو</span></div>${skeletonCards(2)}</div>` + tabs("chats"));
  wireTabs();
  window._chatsRefresh = load;
  const page = document.querySelector(".page");
  async function load() {
    const cr0 = await loadGuard(page, () => api("get_conversations", {}), () => { chatsScreen(); }).catch(e => netFail(e, true));
    const dr = await api("get_dm_conversation_requests", {}).catch(e => netFail(e, true));
    const chats = (cr0.conversations || []).filter(c => !c.is_archived);
    const reqs = dr.conversations || [];
    updateChatBadge(chats, reqs);
    /* درخواست تازه فقط وقتی درخواستی هست «دیدهشده» ثبت میشود؛ بدون conversation_id خطای Conversation id میدهد */
    if (reqs.length && reqs[0].conversation_id) api("mark_dm_conversation_request_as_seen", { conversation_id: reqs[0].conversation_id }).catch(e => netFail(e, true));
    let html = `<button class="btn" id="ch-new"><span class="new-chat-ic">＋</span>گفتگوی تازه</button>
      <div class="sec-h"><span>گفتگوها — ${toFaDigits(chats.length)}</span></div>`;
    if (!chats.length && cr0.success !== false) html += `<div class="note dm-empty">هنوز گفتگویی نداری — از «گفتگوی تازه» یا پروفایل هر کاربر شروع کن</div>`;
    if (cr0.success === false) html += `<div class="note">فهرست گفتگوها بارگذاری نشد — کشیدن پایین یا ورود دوباره امتحان کن</div>`;
    html += `<div id="ch-list"></div>`;
    html += `<div class="sec-h"><span>درخواستهای گفتگو — ${toFaDigits(dr.new_dm_requests_count ?? reqs.length)}</span></div>`;
    if (!reqs.length) html += `<div class="note dm-empty">درخواستی باز نیست</div>`;
    html += `<div id="dm-reqs"></div>`;
    page.innerHTML = html;
    const listBox = document.getElementById("ch-list");
    chats.forEach(c => listBox.appendChild(dmConvCard(c, false)));
    const reqBox = document.getElementById("dm-reqs");
    reqs.forEach(c => reqBox.appendChild(dmConvCard(c, true)));
    document.getElementById("ch-new").onclick = newChatComposer;
    /* فیبل R3 — ورودی پنل DM گروهی (ماژول مستقل house-admin.js) */
    if (window.HA) {
      const grpBtn = document.createElement("button"); grpBtn.className = "btn gray"; grpBtn.style.marginTop = "8px"; grpBtn.textContent = "پنل گفتگوی گروهی";
      grpBtn.onclick = () => HA.openGroupDm({ refresh: () => { if (window._chatsRefresh) window._chatsRefresh(); else chatsScreen(); } });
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
  const put = (id, users) => { const b = document.getElementById(id); (users || []).slice(0, 15).forEach(u => b.appendChild(userRow(u))); if (!(users || []).length) b.innerHTML = `<div class="note">کسی نیست</div>`; };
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
/* ── اتاق کامل ── */
async function roomScreen(code) {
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
  const isRoomMod = !!(selfU && selfU.is_moderator) || !!(joinResp && joinResp.is_club_admin) || !!(cap.can_mute_speakers || cap.can_end_room || cap.can_edit_room_title || cap.can_remove_speakers);
  S.users = ch.users || [];
  S.isRoomMod = isRoomMod;
  S.emojiOptions = ch.emoji_reaction_options || joinResp.emoji_reaction_options || null;
  S.roomTopic = ch.topic || code;
  /* سازندهٔ اتاق فقط از پاسخ واقعی — بج «میزبان» از همین شناسه */
  S.roomCreatorId = ch.creator_profile_id || ch.creator_user_id || joinResp.creator_profile_id || null;
  render(topbar(ch.topic || code, "بازگشت", () => { homeScreen(); }) + `
    <div class="page room-page">
      <div class="room-cols">
        <div class="rc-stage">
          <div class="card"><div class="t">${esc(ch.topic || "")}</div>
            <div class="s" id="rc-counts">…</div></div>
          ${isRoomMod ? '<div class="sec-h"><span>روی صحنه</span><a class="link" id="mod-tools">ابزار مدیریت</a></div>' : '<div class="sec-h"><span>روی صحنه</span></div>'}
          <div class="grid" id="speakers"></div>
        </div>
        <div class="rc-side">
          <div class="sec-h"><span>فقط گوش میدهند</span></div>
          <div class="grid" id="listeners"></div>
          <button class="btn sm" id="b-rinvite" style="width:100%;margin-top:8px">دعوت دوستان به اتاق</button>
          <div class="sec-h"><span>نظرسنجی</span></div>
          <div id="poll"><div class="note">—</div></div>
          <div class="sec-h"><span>دستهای بالا</span></div>
          <div id="hands"><div class="note">—</div></div>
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
            <div class="chat-bar lc-bar"><input id="lc-in" placeholder="کامنت…" maxlength="280"><button class="send-btn" id="lc-go" aria-label="ارسال">↑</button></div>
          </div>
          <div class="sec-h"><span>واکنشها</span></div>
          <div class="rx-wrap"><div class="row" id="reactions"></div></div>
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
      if (btn) btn.textContent = raiseNext ? "پایین دست" : "دست";
      toast(raiseNext ? "دستت بالا رفت — در انتظار مدیر" : "دستت پایین آمد");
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
  tools.innerHTML =
    `<button class="rd-act" id="b-mute" aria-label="قطع صدا">${micSvg}<span class="rd-l">صدا</span></button>` +
    `<button class="rd-act" id="b-hand" aria-label="دست">${handSvg}<span class="rd-l">دست</span></button>` +
    `<button class="rd-leave" id="b-leave">خروج</button>` +
    (isRoomMod ? `<button class="rd-act" id="b-mod" aria-label="ابزار مدیریت">${modSvg}<span class="rd-l">مدیریت</span></button>` : "");
  document.body.appendChild(tools);
  document.getElementById("b-mute").onclick = () => setRoomAudioMuted(!(S._audioMuted === true));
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
  if (bm) bm.onclick = () => (window.RoomMod ? RoomMod.open() : modSheet());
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
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      if (S._actx) { try { S._actx.resume(); } catch (e) {} }
      if (S._bgAudio) { try { S._bgAudio.play(); } catch (e) {} }
      (S._blockedAudio || []).forEach(t => { try { t.play(); } catch (e) {} }); S._blockedAudio = [];
      try { if ("mediaSession" in navigator && S._bgAudio && !S._bgAudio.paused) navigator.mediaSession.playbackState = "playing"; } catch (e) {}
      diagDraw("AUD: بازگشت به تب — پخش ادامه یافت");
    }
  });
  document.getElementById("b-leave").onclick = async () => {
    const lr = await api("leave_channel", { channel: code }).catch(e => netFail(e, true));
    if (lr.success === false) toast("خروج از اتاق ثبت نشد — " + (lr.error_message || "ناموفق"));
    S.roomCode = ""; S.roomTopic = "";
    try { localStorage.removeItem("ch_room"); localStorage.removeItem("ch_room_t"); } catch (e) {} /* خروج واقعی = کلید بازیابی هم پاک شود */
    if (window.Realtime) Realtime.leaveRoom();
    if (S.roomTimer) clearInterval(S.roomTimer);
    if (S.pingTimer) { clearInterval(S.pingTimer); S.pingTimer = null; } /* پینگ اتاق نباید پس از خروج ادامه یابد */
    if (S.agora) { try { S.agora.leave(); } catch (e) {} S.agora = null; }
    teardownRoomAudio();
    updateMiniPlayer();
    homeScreen();
  };
  const lcGo = document.getElementById("lc-go");
  const lcSend = async () => {
    const mi = document.getElementById("lc-in"); const t = mi ? mi.value.trim() : ""; if (!t) return;
    if (lcGo) lcGo.disabled = true;
    const r = await api("send_channel_message", { channel: code, message: t });
    if (r.success) { if (document.getElementById("lc-in")) document.getElementById("lc-in").value = ""; loadLiveComments(true); }
    else toast("ارسال نشد — کمی بعد دوباره تلاش کن");
    if (lcGo) lcGo.disabled = false;
  };
  if (lcGo) lcGo.onclick = lcSend;
  const lcIn = document.getElementById("lc-in");
  if (lcIn) lcIn.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); lcSend(); } };
  startLiveComments(code);
  if (window.Realtime) Realtime.joinRoom(S.roomCode, S.roomChannelId); /* subscribe channel.{cid} + channel_user.{cid}.{uid} — لحظهای */
  const mt = document.getElementById("mod-tools");
  /* R2: اتصال به RoomMod (roommod.js) — فالبک modSheet */
  if (mt) mt.onclick = () => (window.RoomMod ? RoomMod.open() : modSheet);
  if (!S.pingTimer && code) S.pingTimer = setInterval(() => api("active_ping", { channel: S.roomCode }).catch(e => netFail(e, true)), 30000);
  const oc = document.getElementById("open-chat");
  if (oc) oc.onclick = () => chatSheet();
  loadPoll(); loadHands(); loadReactions();
  roomEnterFx();
  if (S.roomTimer) clearInterval(S.roomTimer);
  S.roomTimer = setInterval(() => { if (window.Realtime && Realtime.isLive()) return; if (S.roomCode) refreshRoom(); }, 5000); /* لحظهای زنده → رفرش ۵ ثانیهای لازم نیست؛ رویداد room_event خودش refreshRoom میزند */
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
    const prev = (S._lastRx || {})[k];
    if (prev && prev.e === u.channel_emoji && now - prev.t < 4000) return; /* همان واکنش قبلی */
    if (prev && prev.t && now - prev.t < 2500) return; /* دیبانس بین دو پول */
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
      b.onclick = async () => { const r = await api("emoji_reaction", { channel: code, emoji: e }); if (r.success) spawnFloatReaction(e); toast(r.success ? "واکنش فرستاده شد" : (faSrvErr(r.error_message) || "واکنش فرستاده نشد")); };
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
    toast("اتاق دیگر در دسترس نیست — از خانه وارد اتاق تازه شو");
    return;
  }
  // پاسخ get_channel فیلدها را در سطح ریشه میدهد؛ گاهی channel آبجکت است گاهی کد رشته
  const c = (g.channel && Array.isArray(g.channel.users)) ? g.channel : g;
  if (Array.isArray(c.users)) { S.users = c.users; drawUsers(); trackIncomingReactions(c.users); }
  const ns = (c.users || []).filter(u => u.is_speaker || u.is_moderator).length;
  const nl = (c.users || []).length - ns;
  const el = document.getElementById("rc-counts");
  if (el) el.textContent = toFaDigits(`${ns} سخنران · ${nl} شنونده · ${c.num_all ?? ns + nl} نفر`);
  (c.active_speakers || []).forEach(u => S.speaking.add(String(u.user_id)));
  drawUsers();
  // شمارندهٔ کامنتها زنده حتی وقتی شیت بسته است
  api("get_channel_messages?channel=" + encodeURIComponent(S.roomCode)).then(r => {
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

function drawUsers() {
  const sp = S.users.filter(u => u.is_speaker || u.is_moderator || u.is_mod);
  const li = S.users.filter(u => !(u.is_speaker || u.is_moderator || u.is_mod));
  const spBox = document.getElementById("speakers"), liBox = document.getElementById("listeners");
  if (!spBox) return;
  const urow = (u, sz) => {
    const isHost = S.roomCreatorId != null && String(u.user_id) === String(S.roomCreatorId);
    const isMod = !!(u.is_moderator || u.is_mod || u.is_leader);
    const roleBadge = isHost ? '<span class="role-badge host">میزبان</span>' : isMod ? '<span class="role-badge mod">مدیر</span>' : "";
    return `<div class="user" data-uid="${u.user_id}">${avatarHtml(u, sz)}${u.channel_emoji ? `<span class="ureact">${u.channel_emoji}</span>` : ""}${roleBadge}${!isFollowedUser(u) ? `<button class="u-follow" data-fuid="${u.user_id}" title="دنبال کردن">+</button>` : ""}<div class="n">${esc(u.name || u.username)}</div></div>`;
  };
  spBox.innerHTML = sp.map(u => urow(u, 48)).join("") || `<div class="note">سخنرانی روی صحنه نیست</div>`;
  liBox.innerHTML = li.map(u => urow(u, 44)).join("") || `<div class="note">شنوندهای نیست</div>`;
  [...spBox.children, ...liBox.children].forEach(el => {
    el.onclick = () => userSheet(el.dataset.uid, sp.includes ? true : true);
    const fbtn = el.querySelector(".u-follow");
    if (fbtn) fbtn.onclick = async (ev) => {
      ev.stopPropagation();
      const r = await api("follow", { user_id: Number(fbtn.dataset.fuid) });
      if (r.success) toast("دنبال شد"); /* حذف نشان + خودکار در api hook (refreshFollowMarks) */
      else toast(r.error_message || "ناموفق");
    };
    let lp;
    let muted = false;
    el.ontouchstart = el.onmousedown = () => { muted = false; lp = setTimeout(async () => {
      if (!el.dataset.uid) return; muted = true;
      const r = await api("mute_speaker", { channel: S.roomCode, user_id: Number(el.dataset.uid) });
      toast(r.success ? "بی‌صدا شد" : (r.error_message || "بی‌صدا نشد — شاید این کاربر از اپ رسمی است")); }, 600); };
    el.ontouchend = el.onmouseup = () => clearTimeout(lp);
  });
}
/* ── فید کامنت زندهٔ اتاق به سبک کلابهاوس — بالای کف اتاق، رفرش جزئی فقط همین بخش ── */
function stopLiveComments() { if (S._lcTimer) { clearInterval(S._lcTimer); S._lcTimer = null; } }
function startLiveComments(code) {
  if (S._lcTimer) { clearInterval(S._lcTimer); S._lcTimer = null; }
  S._lcRendered = new Map(); /* message_id → عنصر رندرشده */
  S._lcCode = code;
  loadLiveComments(true);
  S._lcTimer = setInterval(() => {
    if (!document.getElementById("lc-feed") || !S.roomCode || S.roomCode !== S._lcCode) { clearInterval(S._lcTimer); S._lcTimer = null; return; }
    if (window.Realtime && Realtime.isLive()) return; /* پیام لحظهای از PubNub میآید */
    loadLiveComments();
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
      ${mine ? `<button class="lc-del" data-mid="${id}">حذف</button>` : ""}`;
    el.classList.add("in");
    seen.set(id, el);
    frag.appendChild(el);
  });
  box.appendChild(frag);
  box.querySelectorAll(".lc-del").forEach(b => {
    b.onclick = async (ev) => {
      ev.stopPropagation();
      const d = await api("delete_channel_message", { channel: S.roomCode, message_id: b.dataset.mid });
      if (d.success) { const el = b.closest(".lc-row"); if (el) { el.remove(); [...(S._lcRendered || new Map()).entries()].forEach(([k, e2]) => { if (e2 === el) S._lcRendered.delete(k); }); } }
      toast(d.success ? "حذف شد" : (d.error_message || "حذف نشد"));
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
  S._chatTimer = setInterval(() => { if (document.getElementById("msgs")) { if (window.Realtime && Realtime.isLive()) return; loadMessages(bcOn); } else { clearInterval(S._chatTimer); S._chatTimer = null; } }, 4000);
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
        const dismiss = S.isRoomMod ? `<button class="btn sm hdis" data-uid="${uid}">رد کردن</button>` : "";
        return `<div class="card"><div class="s">${nm}</div><button class="btn blue sm hacc" data-uid="${uid}">دعوت به صحنه</button>${dismiss}</div>`;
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
  const code = S.roomCode;
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet";
  sh.innerHTML = `<div class="opt" id="ms-stage">حالت صحنه: باز / درخواست / فقط دعوت</div><div class="opt" id="ms-inv">دعوت به صحنه </div><div class="opt" id="ms-poll">ساخت نظرسنجی اتاق</div><div class="opt" id="ms-mute">بی‌صدا کردن همه </div><div class="opt" id="ms-chat">روشن/خاموش چت اتاق</div><div class="opt" id="ms-links">لینکها و بنر</div><div class="opt" id="ms-share">اشتراکگذاری اتاق</div><div class="opt" id="ms-title">تغییر عنوان اتاق</div><div class="opt" id="ms-vis">خصوصی / عمومی کردن اتاق</div><div class="opt" id="ms-perm">ساخت لینک دائمی اتاق</div><div class="opt" id="ms-become">رفتن به صحنه</div><div class="opt" id="ms-game">رد کردن نوبت به گویندهٔ بعد</div><div class="opt" id="ms-banner">بنر اتاق </div><div class="opt" id="ms-checklink">بررسی لینک اتاق </div><div class="opt" id="ms-block">مسدود کردن کاربر در اتاق </div><div class="opt" id="ms-replayers">بازپخشکنندههای اتاق </div><div class="opt" id="ms-invexist">دعوت کاربر به اتاق موجود </div><div class="opt" id="ms-hand">تنظیم دست‌بلندی </div><div class="opt" id="ms-clips">خاموش کردن کلیپها </div><div class="opt" id="ms-dismsg">خاموش کردن چت </div><div class="opt" id="ms-killreplay">حذف بازپخش اتاق </div>`;
  document.body.appendChild(bg); document.body.appendChild(sh);
  bg.onclick = () => { bg.remove(); sh.remove(); };
  document.getElementById("ms-stage").onclick = () => {
    bg.click();
    const bg2 = document.createElement("div"); bg2.className = "sheet-bg";
    const sh2 = document.createElement("div"); sh2.className = "sheet";
    sh2.innerHTML = `<div class="opt" id="st-0">باز (همه بتوانند حرف بزنند)</div><div class="opt" id="st-1">فقط با دعوت مدیر</div><div class="opt" id="st-2">درخواست عضویت (دست بالا)</div>`;
    document.body.appendChild(bg2); document.body.appendChild(sh2);
    bg2.onclick = () => { bg2.remove(); sh2.remove(); };
    [0,1,2].forEach(v => document.getElementById("st-"+v).onclick = async () => {
      const r = await api("update_handraise_queue_setting", { channel: code, handraise_queue_setting: v });
      toast(r.success ? ["باز شد","فقط دعوت","درخواست عضویت"][v] + " — ثبت شد" : "ثبت نشد: " + (r.error_message || "")); bg2.click();
    });
  };
  document.getElementById("ms-chat").onclick = async () => {
    const on = await api("enable_channel_messages", { channel: code });
    toast(on.success ? "چت اتاق روشن شد" : (on.error_message || "روشن نشد")); bg.click();
  };
  document.getElementById("ms-mute").onclick = async () => { const r = await api("mute_all", { channel: code, user_id: Number(S.uid || 0) }); toast(r.success ? "همه بی‌صدا شدند" : (r.error_message || "ناموفق")); bg.click(); };
  document.getElementById("ms-poll").onclick = async () => {
      const r = await api("create_channel_user_poll", { channel: code, title: "نظرسنجی کلاب‌وب", options: ["بله", "نه"] });
      toast(r.success ? "نظرسنجی ساخته شد" : "ساخته نشد: " + (r.error_message || "")); bg.click(); };
  document.getElementById("ms-links").onclick = () => { toast("لینک اتاق: https://www.clubhouse.com/room/" + code); navigator.clipboard.writeText("https://www.clubhouse.com/room/" + code); bg.click(); };
  document.getElementById("ms-share").onclick = async () => {
    /* share_channel روی سرور وجود ندارد (پراب زنده 404) — اشتراکگذاری = کپی لینک اتاق؛ بدون ادعای ثبت سروری */
    const link = "https://www.clubhouse.com/room/" + code;
    try { navigator.clipboard.writeText(link); toast("لینک اتاق کپی شد — برای اشتراکگذاری بفرست"); }
    catch (e) { toast(link); }
    bg.click();
  };
  document.getElementById("ms-title").onclick = async () => { bg.click(); const t = prompt("عنوان تازهٔ اتاق:"); if (!t) return; const r = await api("set_channel_title", { title: t, channel: code }); toast(r.success !== false ? "عنوان عوض شد" : "ثبت نشد: " + (r.error_message || "")); if (r.success !== false) { S.roomTopic = t; document.querySelector(".topbar span").textContent = t; } };
  document.getElementById("ms-vis").onclick = () => {
    bg.click();
    const bg2 = document.createElement("div"); bg2.className = "sheet-bg";
    const sh2 = document.createElement("div"); sh2.className = "sheet";
    sh2.innerHTML = `<div class="opt" id="vis-priv">خصوصی کردن اتاق</div><div class="opt" id="vis-pub">عمومی کردن اتاق</div>`;
    document.body.appendChild(bg2); document.body.appendChild(sh2);
    bg2.onclick = () => { bg2.remove(); sh2.remove(); };
    document.getElementById("vis-priv").onclick = async () => { const r = await api("make_channel_private", { channel: code, channel_id: S.roomChannelId }); toast(r.success !== false ? "اتاق خصوصی شد" : "ثبت نشد: " + (r.error_message || "")); bg2.click(); };
    document.getElementById("vis-pub").onclick = async () => { const r = await api("make_channel_public", { channel: code, channel_id: S.roomChannelId }); toast(r.success !== false ? "اتاق عمومی شد" : "ثبت نشد: " + (r.error_message || "")); bg2.click(); };
  };
  document.getElementById("ms-perm").onclick = async () => {
    const r = await api("create_permalink", { name: S.roomTopic || code, channel: code });
    const link = r.permalink || r.url || (r.success !== false ? "https://www.clubhouse.com/room/" + code : null);
    if (link) { navigator.clipboard.writeText(link); toast("لینک دائمی کپی شد"); } else toast("ساخت لینک نشد: " + (r.error_message || ""));
    bg.click();
  };
  document.getElementById("ms-become").onclick = async () => { const r = await api("become_speaker", { channel: code }); toast(r.success !== false ? "به صحنه رفتی" : "نشد: " + (r.error_message || "")); bg.click(); };
  document.getElementById("ms-game").onclick = async () => { const r = await api("channel_advance_game", { channel: code, channel_id: S.roomChannelId }); toast(r.success !== false ? "نوبت رد شد" : "رد نشد: " + (r.error_message || "")); bg.click(); };
  document.getElementById("ms-banner").onclick = async () => { bg.click(); const b = prompt("متن بنر اتاق:"); if (!b) return; const r = await api("set_channel_banner", { channel: code, banner: b }); toast(r.success !== false ? "بنر ثبت شد" : "ثبت نشد: " + (r.error_message || "")); };
  document.getElementById("ms-checklink").onclick = async () => { const r = await api("check_channel_link", { channel: code }); toast(r.success !== false ? "وضعیت لینک بررسی شد" + (r.exists === false ? " — لینکی نیست" : "") : "بررسی نشد: " + (r.error_message || "")); bg.click(); };
  document.getElementById("ms-block").onclick = async () => { bg.click(); const u = prompt("شناسهٔ کاربر برای مسدود کردن در اتاق:"); if (!u) return; const r = await api("block_from_channel", { channel: code, user_id: Number(toEnDigits(u)) }); toast(r.success !== false ? "در اتاق مسدود شد" : "نشده: " + (r.error_message || "")); refreshRoom(); };
  document.getElementById("ms-replayers").onclick = async () => {
    const r = await api("get_channel_replayers?channel=" + encodeURIComponent(code), null).catch(e => netFail(e, true));
    const list = r.replayers || r.users || [];
    if ((list || []).length) toast(toFaDigits(list.length) + " بازپخشکننده: " + list.slice(0, 5).map(u => u.name || u.username || u.user_id).join("، "));
    else toast("بازپخشکنندهای نیست" + (r.success === false ? " (" + (r.error_message || "") + ")" : ""));
    bg.click();
  };
  document.getElementById("ms-invexist").onclick = async () => {
    bg.click();
    const u = prompt("شناسهٔ کاربر برای دعوت به این اتاق:");
    if (!u) return;
    const r = await api("invite_to_existing_channel", { channel: code, user_id: Number(toEnDigits(u)) });
    toast(r.success !== false ? "دعوت ثبت شد" : "ثبت نشد: " + (r.error_message || ""));
  };
  document.getElementById("ms-hand").onclick = () => { bg.click();
    /* تنظیم واقعی دستبلندی = update_handraise_queue_setting (پراب زنده 200؛ change_handraise_settings روی سرور 404 است) */
    const bg2 = document.createElement("div"); bg2.className = "sheet-bg";
    const sh2 = document.createElement("div"); sh2.className = "sheet";
    sh2.innerHTML = `<div class="opt" id="hs-0">دستبلندی باز — همه میتوانند دست بدهند</div><div class="opt" id="hs-1">فقط با دعوت مدیر</div><div class="opt" id="hs-2">درخواست — مدیر تأیید میکند</div>`;
    document.body.appendChild(bg2); document.body.appendChild(sh2);
    bg2.onclick = () => { bg2.remove(); sh2.remove(); };
    [0,1,2].forEach(v => document.getElementById("hs-"+v).onclick = async () => {
      const r = await api("update_handraise_queue_setting", { channel: code, handraise_queue_setting: v });
      toast(r.success !== false ? ["دستبلندی باز شد","فقط با دعوت مدیر شد","حالت درخواست شد"][v] : (faSrvErr(r.error_message) || "ثبت نشد"));
      bg2.click();
    });
  };
  document.getElementById("ms-clips").onclick = async () => { const r = await api("disable_channel_clips", { channel: code }); toast(r.success !== false ? "کلیپهای اتاق خاموش شد" : "ثبت نشد: " + (r.error_message || "")); bg.click(); };
  document.getElementById("ms-dismsg").onclick = async () => { const r = await api("disable_channel_messages", { channel: code }); toast(r.success !== false ? "چت اتاق خاموش شد" : "ثبت نشد: " + (r.error_message || "")); bg.click(); };
  document.getElementById("ms-killreplay").onclick = async () => { const r = await api("disable_replay", { channel: code }); toast(r.success !== false ? "بازپخش اتاق حذف شد" : "ثبت نشد: " + (r.error_message || "")); bg.click(); };
  /* ── عملیات تکمیلی اتاق (نشست ۶) ── */
  const mkOpt = (label, fn) => { const o = document.createElement("div"); o.className = "opt"; o.textContent = label; o.onclick = fn; sh.appendChild(o); };
  mkOpt("افزودن لینک به اتاق ", async () => { bg.click(); const l = prompt("لینک برای افزودن به اتاق:"); if (!l) return; const r = await api("add_channel_link", { channel: code, link: l }); toast(r.success !== false ? "لینک اضافه شد" : (r.error_message || "ناموفق")); });
  mkOpt("برداشتن لینک اتاق ", async () => { bg.click(); const r = await api("remove_channel_link", { channel: code }); toast(r.success !== false ? "لینک برداشته شد" : (r.error_message || "ناموفق")); });
  mkOpt("تبدیل به اتاق اجتماعی ", async () => { bg.click(); const r = await api("make_channel_social", { channel: code, channel_id: S.roomChannelId }); toast(r.success !== false ? "اتاق اجتماعی شد" : (r.error_message || "ناموفق")); });
  mkOpt("نوار چت اتاق ", async () => { bg.click(); const r = await api("get_chat_bar", { channel: code }).catch(e => netFail(e, true)); const ms = r.messages || r.chat_bar || []; toast(ms.length ? toFaDigits(ms.length) + " پیام در نوار چت" : "نوار چت خالی بود" + (r.success === false ? " (" + (r.error_message || "") + ")" : "")); });
  mkOpt("واکنش گیف به اتاق ", async () => { bg.click(); const g = prompt("آدرس گیف (url):"); if (!g) return; const r = await api("gif_reaction", { channel: code, gif_url: g }); toast(r.success !== false ? "گیف فرستاده شد" : (r.error_message || "ناموفق")); });
  mkOpt("لغو دعوت گوینده ", async () => { bg.click(); const u = prompt("شناسهٔ گوینده:"); if (!u) return; const r = await api("uninvite_speaker", { channel: code, user_id: Number(toEnDigits(u)) }); toast(r.success !== false ? "دعوت لغو شد" : (r.error_message || "ناموفق")); refreshRoom(); });
  mkOpt("برداشتن عضو از اتاق ", async () => { bg.click(); const u = prompt("شناسهٔ عضو:"); if (!u) return; const r = await api("remove_chat_member", { channel: code, user_id: Number(toEnDigits(u)) }); toast(r.success !== false ? "عضو برداشته شد" : (r.error_message || "ناموفق")); refreshRoom(); }, true);
}
async function userSheet(uid) {
  const r = await api("get_profile", { user_id: Number(uid) });
  const up = r.user_profile || {};
  const bg = document.createElement("div"); bg.className = "sheet-bg";
  const sh = document.createElement("div"); sh.className = "sheet";
  const rid = "react-grid-" + Date.now();
  const um = userAudioMuted(uid);
  sh.innerHTML = `<div class="opt" id="us-prof">نمایهٔ ${esc(up.name || uid)}</div><div class="opt" id="us-follow">دنبال کردن</div><div class="opt" id="us-wave">ویو بفرست</div>${S.roomCode ? `<div class="opt" id="us-locmute">${um ? "وصل کردن صدای این کاربر (محلی)" : "قطع صدای این کاربر (محلی)"}</div><div class="opt" id="us-mod">بیصدا کردن بهعنوان مدیر</div>` : ""}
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
    if (wr.success !== false) toast(okMsg + " — ثبت شد (next_sequence " + toFaDigits(wr.next_sequence ?? 0) + ")");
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

function setRoomAudioMuted(m) {
  S._audioMuted = m;
  try { if (S._bgAudio) S._bgAudio.muted = m; } catch (e) {}
  try { if (S._actx) (m ? S._actx.suspend() : S._actx.resume()); } catch (e) {}
  ((S.agora && S.agora.remoteUsers) || []).forEach(u => {
    const t = u.audioTrack;
    if (t && typeof t.setEnabled === "function") { try { t.setEnabled(!m); } catch (e) {} }
  });
  const b = document.getElementById("b-mute");
  if (b) { b.classList.toggle("rd-off", !!m); b.setAttribute("aria-label", m ? "وصل صدا" : "قطع صدا"); }
  toast(m ? "صدای اتاق قطع شد" : "صدای اتاق وصل شد");
}
function setPerUserAudioMuted(uid, m) {
  const u = ((S.agora && S.agora.remoteUsers) || []).find(x => String(x.uid) === String(uid));
  if (!u || !u.audioTrack) { toast("ترک صدای این کاربر پیدا نشد — شاید روی صحنه نیست"); return null; }
  const t = u.audioTrack;
  try { if (typeof t.setEnabled === "function") t.setEnabled(!m); } catch (e) {}
  try { if (m && t.stop) t.stop(); } catch (e) {}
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
function teardownRoomAudio() {
  S._autoAudioCode = "";
  S._blockedAudio = [];
  S._audioAttached = new Set();
  if (S._bgAudio) { try { S._bgAudio.pause(); S._bgAudio.srcObject = null; S._bgAudio.remove(); } catch (e) {} S._bgAudio = null; S._bgStream = null; }
  if (S._actx) { try { S._actx.suspend(); } catch (e) {} }
}
/* attach یکتای ترک صوتی ریموت: per-uid dedupe (S._audioAttached)؛ اگر استریم پسزمینه
   بین راه پرید (ورود دوم/ریفرش)، همان uid یکبار reattach میشود نه چندبار — شاهد کارفرما:
   «صدای کاربر X وصل شد» ×۵ برای یک uid یعنی attach دوبل و منبع صدا دوبل/مرده */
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
      try { mediaSessionArm(); } catch (e) {}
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
    await S.agora.setClientRole("audience");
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
      const onVol = (vols) => {
        const list = (Array.isArray(vols) ? vols : (vols && vols.list) || []);
        const now = new Set(); const levels = {};
        list.forEach(v => {
          const vol = v.volume ?? (v.level ?? 0) * 100;
          if (vol >= 5) { const k = String(v.uid); now.add(k); levels[k] = Math.min(1, Math.max(.1, vol / 100)); }
        });
        /* پالس حجمی: مقدار --vol مستقیم روی آواتارها — بدون رندر مجدد در هر تیک */
        document.querySelectorAll("#speakers .user, #listeners .user").forEach(el => {
          const a = el.querySelector(".avatar"); if (!a) return;
          const lv = levels[el.dataset.uid != null ? String(el.dataset.uid) : ""];
          if (lv != null) { a.classList.add("speaking"); a.style.setProperty("--vol", lv.toFixed(2)); }
          else { a.classList.remove("speaking"); a.style.removeProperty("--vol"); }
        });
        if ([...now].join() !== [...S.speaking].join()) { S.speaking = now; drawUsers(); }
      };
      S.agora.on("volume-indicator", onVol);
      S.agora.on("audio-volume", onVol);
    } catch (e) { diagDraw("AGORA: volume indicator نبود — " + e.message); }
    /* بازیابی خودکار اتصال: وسط اتاق اگر آگورا قطع شد، با backoff 2/5/10 ثانیه از safeRejoin دوباره وصل شو */
    S.agora.on("connection-state-change", (cur, old) => {
      diagDraw("AGORA: state " + old + " → " + cur);
      if (cur === "DISCONNECTED" && S.roomCode === code) safeRejoin(code);
      updateMiniPlayer();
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

/* ── پروفایل کامل ── */

async function othersProfileScreen(uid) {
  render(topbar("پروفایل", "بازگشت", homeScreen) + `<div class="page"><div id="page-loading">${skeletonCards(5)}</div></div>`);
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
  const mutual = up.mutual_follows || [];
  const clubs = up.social_clubs || up.clubs || [];
  const bioLinks = up.bio_links || [];
  const folBtn = `<button class="btn" id="op-follow"></button>`;
  const waveBtn = up.can_wave === true ? `<button class="btn gray" id="op-wave">سلام (ویو)</button>` : "";
  page.innerHTML = `
    <div class="card" style="text-align:center">
      <div style="display:flex;justify-content:center">${avatarHtml(up, 84)}</div>
      <div class="t" style="margin-top:8px">${esc(up.name || "")} ${up.is_verified ? '<span class="pill" style="font-size:10px">تأییدشده</span>' : ""} ${up.is_public_figure ? '<span class="pill" style="font-size:10px">شخصیت عمومی</span>' : ""}</div>
      <div class="s">${esc(up.username || "")}</div>
      ${up.has_protected_profile ? '<div class="s">پروفایل محافظتشده</div>' : ""}
      ${up.bio ? `<div class="s" style="white-space:pre-wrap;margin-top:6px">${esc(up.bio)}</div>` : ""}
      ${bioLinks.length ? `<div class="s">${bioLinks.map(l => `<a class="link" href="${esc(l.url || l)}" target="_blank">${esc((l.title || l.url || l).slice(0, 40))}</a>`).join(" · ")}</div>` : ""}
      <div class="s" style="margin-top:6px">
        <a class="link" id="op-fol">${toFaDigits(up.num_followers ?? 0)} دنبالکننده</a> · <a class="link" id="op-fog">${toFaDigits(up.num_following ?? 0)} دنبالشده</a> · ${toFaDigits(up.num_cofollows ?? 0)} مشترک
      </div>
      ${up.url ? `<div class="s">لینک: <a class="link" href="${esc(up.url)}" target="_blank">${esc(up.url)}</a></div>` : ""}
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
  const drawF = () => { fb.textContent = opFollowing ? "دنبالنشدن" : (up.follow_status === "requested" ? "درخواست داده شد" : "دنبال کردن"); };
  drawF();
  fb.onclick = async () => {
    const r = await api(opFollowing ? "unfollow" : "follow", { user_id: uid });
    if (r.success !== false) { opFollowing = !opFollowing; up.follow_status = r.follow_status || (opFollowing ? "following" : "not_following"); drawF(); toast(opFollowing ? "دنبال شد" : "برداشته شد"); }
    else toast(r.error_message || "ناموفق");
  };
  const wb = document.getElementById("op-wave");
  if (wb) wb.onclick = async () => { /* بدنهٔ واقعی پرابشده: {to_user_profile_id, wave_id, source} — بدنهٔ قبلی {user_id} خطای 400 میداد */ const r = await api("send_wave", { to_user_profile_id: Number(uid), wave_id: "👋", source: 19 }); toast(r.error_message == null ? "سلام فرستاده شد" : (faSrvErr(r.error_message) || "ویو ارسال نشد")); };
  /* دکمهٔ مدیر فقط داخل userSheet اتاق معنا دارد؛ اینجا نه bg داریم نه س-sheet */
  document.getElementById("op-fol").onclick = () => peopleListScreen("get_followers", "دنبالکنندهها", uid);
  document.getElementById("op-fog").onclick = () => peopleListScreen("get_following", "دنبالشدهها", uid);
  /* چرخهٔ کشف: هاوسها + دنیای او */
  const netBox = document.createElement("div");
  const page2 = document.querySelector(".page");
  page2.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>دنیای این کاربر — چرخهٔ کشف</span></div>`);
  page2.appendChild(netBox);
  (async () => {
    try {
      const clubs = await api("get_user_social_clubs", { user_id: Number(uid) }).catch(e => netFail(e, true));
      const list = clubs.clubs || clubs.social_clubs || [];
      if (list.length) {
        netBox.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>هاوسهای او</span></div>`);
        list.slice(0, 8).forEach(cl => {
          const el = $(`<div class="card" style="display:flex;gap:10px;align-items:center;cursor:pointer"><div style="flex:1"><div class="t">${esc(cl.name || "")}</div><div class="s">${esc(cl.subtitle || toFaDigits(cl.num_members ?? 0) + " عضو")}</div></div><button class="mini">عضویت</button></div>`);
          el.onclick = () => clubScreen(cl.social_club_id || cl.slug || cl.club_id);
          const fb = el.querySelector("button");
          fb.onclick = async (ev) => { ev.stopPropagation(); const r2 = await api("join_social_club", { social_club_id: String(cl.social_club_id || cl.club_id || cl.id || "") }).catch(e => netFail(e, true)); toast(r2.success !== false ? "عضو هاوس شدی" : (faSrvErr(r2.error_message) || "عضویت ناموفق")); if (r2.success !== false) { fb.textContent = "عضو شدی"; fb.disabled = true; } };
          netBox.appendChild(el);
        });
      }
      const sug = await api("get_suggested_follows_all", {}).catch(e => netFail(e, true));
      const sgu = (sug.users || []).filter(x => String(x.user_id) !== String(uid));
      if (sgu.length) {
        netBox.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>افراد تازه برای کشف</span></div>`);
        sgu.slice(0, 6).forEach(u => {
          const el = $(`<div class="card" style="display:flex;gap:10px;align-items:center">${avatarHtml(u, 40)}<div style="flex:1;cursor:pointer"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username || "")} · ${toFaDigits(u.num_followers ?? 0)} دنبالکننده</div></div></div>`);
          el.onclick = () => profileScreen(u.user_id);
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
  if (up.username) opBtn("اشتراکگذاری نمایه", () => { const l = "https://www.clubhouse.com/@" + up.username; try { navigator.clipboard.writeText(l); toast("لینک نمایه کپی شد"); } catch (e) { toast(l); } });

}
function mutualListScreen(list) {
  render(topbar("مشترکها", "بازگشت", homeScreen) + `<div class="page"></div>`);
  const page = document.querySelector(".page");
  if (!list.length) page.innerHTML = `<div class="note">کسی نیست</div>`;
  list.forEach(u => { const el = userRow(u); const b = el.querySelector("[data-f]"); b.textContent = "نمایه"; b.onclick = () => profileScreen(u.user_id); page.appendChild(el); });
}

async function profileScreen(uid) {
  if (!uid && S.uid) uid = Number(S.uid);
  if (uid && String(uid) !== String(S.uid)) return othersProfileScreen(uid);
  render(topbar("پروفایل", "خانه", homeScreen) + `<div class="page"><div id="page-loading">${skeletonCards(5)}</div></div>` + tabs("profile"));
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
  page.innerHTML = `
    <div class="card" style="display:flex;gap:12px;align-items:center">${avatarHtml(up, 64)}
      <div><div class="t">${esc(up.name || "")}</div><div class="s">${esc(up.username || "")}</div>
      ${(up.bio_short || up.bio) ? `<div class="s" style="max-width:220px">${esc(up.bio_short || up.bio)}</div>` : ""}
      <div class="s"><a class="link" id="pf-fol">${up.num_followers ?? 0} دنبالکننده</a> · <a class="link" id="pf-fog">${up.num_following ?? 0} دنبالشده</a></div>
      <div class="s">${up.time_joined ? "عضویت: " + toFaDigits(new Date(up.time_joined).toLocaleDateString("fa-IR")) : ""} ${up.instagram_username ? " · اینستاگرام: " + esc(up.instagram_username) : ""} ${up.twitter_username ? " · توییتر: " + esc(up.twitter_username) : ""}</div>
      <div class="s">${(up.topics || []).slice(0, 5).map(t => esc(t.name || "")).join("، ")}</div></div></div>
    <div>${(typeof up.num_gold === "number" ? `<span class="pill"><b>${esc(String(up.num_gold))}</b> <span>طلا</span></span>` : "")}
    ${(typeof up.karma === "number" ? `<span class="pill"><b>${esc(String(up.karma))}</b> <span>کارما</span></span>` : "")}
      ${waves.length ? `<span class="pill" id="pf-waves" style="cursor:pointer"><b>${esc(String(waves.length))}</b> <span>ویو</span></span>` : ""}</div>
    ${isMe ? "" : `<button class="btn" id="pf-follow"></button>`}
    <div class="sec-h"><span>هاوسها</span></div><div class="row" id="houses"></div>
    <div class="sec-h"><span>فید پروفایل</span></div><div id="pfeed"></div>
    <div class="sec-h"><span>نظرسنجیها</span></div><div id="polls"></div>
    <div class="sec-h"><span>پخشهای مجدد</span></div><div id="reps"></div>
    <div class="sec-h"><span>ذخیره‌شدهها</span></div><div id="saved"></div>
    ${isMe ? '<button class="btn gray" id="acc-set">تنظیمات حساب</button>' : ""}`;
  if (!isMe) {
    const fb = document.getElementById("pf-follow");
    let pfFollowing = up.follow_status === "following" || followStore.has(uid);
    const drawF = () => { fb.textContent = pfFollowing ? "دنبالنشدن" : (up.follow_status === "requested" ? "درخواست داده شد" : "دنبال کردن"); };
    drawF();
    fb.onclick = async () => {
      const r = await api(pfFollowing ? "unfollow" : "follow", { user_id: uid });
      if (r.success) { pfFollowing = !pfFollowing; up.follow_status = r.follow_status || (pfFollowing ? "following" : "not_following"); drawF(); toast(pfFollowing ? "دنبال شد" : "برداشته شد"); } else toast(r.error_message || "ناموفق");
    };
  }
  document.getElementById("pf-fol").onclick = () => peopleListScreen("get_followers", "دنبالکنندهها", uid);
  document.getElementById("pf-fog").onclick = () => peopleListScreen("get_following", "دنبالشدهها", uid);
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
    const el = $(`<div class="rp-sheet-user">${avatarHtml(u, 40)}<div style="flex:1;min-width:0"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username || "")} · ${toFaDigits(u.num_followers ?? 0)} دنبالکننده</div></div><span class="fb-slot"></span></div>`);
    appendFollowBtn(el.querySelector(".fb-slot"), u);
    el.onclick = () => { bg.remove(); profileScreen(u.user_id); };
    list.appendChild(el);
  });
}
/* ── فیبل توسعهٔ ۳: اشتراکگذاری لینک ریپلی (کپی + ثبت share واقعی) ── */
async function replayShare(code) {
  const l = "https://www.clubhouse.com/room/" + code;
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
  el.onclick = () => joinReplay(src, src === r ? null : r);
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
    const r = resumed ? S._replayJoin : await api("join_replay_channel", { channel: code, channel_id: chEff.channel_id, reason: "listen" });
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
      if (s.user_id) el.onclick = () => profileScreen(s.user_id);
      spBox.appendChild(el);
    });
    /* ── پخش صدا: HLS — سافاری بومی، بقیه با hls.js؛ رسانه از پراکسی خودمان میگذرد ── */
    const m3u8 = r.audio_m3u8_url || "";
    const uuid = (m3u8.match(/uuid_key=([^&]+)/) || [])[1] || "";
    let audio = S._replayAudio;
    if (!resumed || !audio) {
      audio = new Audio(); audio.preload = "none";
      const errBox = document.getElementById("rp-err");
      const rpFail = () => { if (errBox) { errBox.style.display = ""; errBox.textContent = "پخش صوتی ریپلی در این دستگاه یا شبکه در دسترس نشد — اتصال رسانه از سمت سرور ریپلی برقرار نشد؛ متادیتا و گویندهها پایین صفحه نمایش داده میشوند"; } };
      if (!uuid) { rpFail(); }
      else if (audio.canPlayType("application/vnd.apple.mpegurl")) { audio.src = "/rp/" + uuid; }
      else if (window.Hls && window.Hls.isSupported()) {
        const hls = new window.Hls(); hls.loadSource("/rp/" + uuid); hls.attachMedia(audio);
        hls.on(window.Hls.Events.ERROR, (e, d) => { if (d.fatal) rpFail(); });
      } else rpFail();
      audio.onerror = rpFail;
      audio.addEventListener("play", () => updateMiniPlayer());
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
        if (audio.paused) { await audio.play(); ico.innerHTML = IC_PAUSE; }
        else { audio.pause(); ico.innerHTML = IC_PLAY; }
      } catch (e) { rpFail(); }
    };
    if (S._pingTimer) clearInterval(S._pingTimer);
    S._pingTimer = setInterval(() => api("replay_active_ping", { channel: code, current_playback_offset: Math.round(audio.currentTime || 0) }).catch(e => netFail(e, true)), 30000);
    /* ── عملیات: ذخیره/برداشتن + شیت عملیات؛ حذف فقط با فلگ سرور ── */
    const acts = document.getElementById("rp-acts");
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
  })();
}
/* خروج کامل از نشست ریپلی (توقف صدا + پینگ + پاکسازی حالت و کلیدهای localStorage) — فقط از دکمهٔ صریح صدا زده میشود */
function leaveReplayAll() {
  const rp = S._replay;
  if (S._pingTimer) { clearInterval(S._pingTimer); S._pingTimer = null; }
  if (rp && S._replayAudio) { try { S._replayAudio.pause(); S._replayAudio.removeAttribute("src"); } catch (e) {} }
  S._replay = null; S._replayJoin = null; S._replayCtx = null; S._replayAudio = null;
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
function setSubShell(title, bodyHtml) {
  render(topbar(title, "بازگشت", () => settingsScreen()) + `<div class="page">${bodyHtml}</div>`);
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
    const rows = [
      ["نامکاربری", r0.username],
      ["اینستاگرام", r0.instagram_username],
      ["توییتر", r0.twitter_username],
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
  const orig = {
    name: up.name || "",
    bio: up.bio || up.bio_short || "",
    username: up.username || (r0 && r0.username) || "",
    instagram_username: up.instagram_username || (r0 && r0.instagram_username) || "",
    twitter_username: up.twitter_username || (r0 && r0.twitter_username) || "",
    photo_url: up.photo_url || ""
  };
  /* endpoint واقعی هر فیلد — هر کدام جدا ذخیره میشوند، بعد از ذخیره با get_profile تأیید میشوند */
  const FIELDS = [
    { id: "name", key: "name", ep: "update_name", sec: "id", label: "نام نمایشی", ph: "نام تو", max: 50 },
    { id: "bio", key: "bio", ep: "update_bio", sec: "id", label: "بیو (معرفی)", ph: "چند جمله دربارهٔ خودت", ta: true, max: 160, counter: true },
    { id: "username", key: "username", ep: "update_username", sec: "un", label: "نام‌کاربری", ph: "مثلاً ali_karimi", re: /^[A-Za-z0-9._]{2,30}$/, ltr: true,
      hint: "فقط حروف لاتین، عدد، نقطه و زیرخط — ۲ تا ۳۰ نویسه، بدون @. سرور نام‌کاربری را فقط یکبار میپذیرد." },
    { id: "instagram_username", key: "instagram_username", ep: "update_instagram_username", sec: "soc", label: "اینستاگرام", ph: "شناسهٔ اینستاگرام", re: /^[A-Za-z0-9._]{1,30}$/, ltr: true, hint: "بدون @ — مثلاً my.account" },
    { id: "twitter_username", key: "twitter_username", ep: "update_twitter_username", sec: "soc", label: "توییتر", ph: "شناسهٔ توییتر", re: /^[A-Za-z0-9_]{1,15}$/, ltr: true, hint: "بدون @ — حداکثر ۱۵ نویسه" },
  ];
  const SECS = { id: "هویت", un: "نام‌کاربری", soc: "شبکه‌های اجتماعی" };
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
    <div class="card ed-card">
      <div class="ed-card-t">تنظیمات تکمیلی</div>
      <div id="ed-ex"></div>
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
  const saveOne = async (f) => {
    const el = document.getElementById("ed-" + f.id);
    const v = el.value.trim();
    const bad = validate(f, v);
    if (bad) { setStatus(f.id, bad, "err"); return false; }
    setStatus(f.id, "در حال ذخیره…", "wait");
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
  /* ── تنظیمات تکمیلی پروفایل با مودال iOS (prompt خام ممنوع) ── */
  const exBox = document.getElementById("ed-ex");
  const exBtn = (label, fn) => { const b = document.createElement("button"); b.className = "btn sm"; b.textContent = label; b.onclick = fn; exBox.appendChild(b); return b; };
  const run3 = async (ep, body, ok) => { const r = await api(ep, body); toast(r.success !== false ? ok : (mapSrv(r.error_message) || "ثبت نشد — چند لحظه بعد دوباره امتحان کن")); return r; };
  const yn = (label, ep, key) => exBtn(label, () => uiAsk(label + " — ۱ روشن، ۰ خاموش:", (v) => { if (v === null) return; run3(ep, { [key]: toEnDigits(String(v)) === "1" }, label + " ثبت شد"); }, { num: true }));
  exBtn("افزودن موضوع تازه", () => uiAsk("موضوع تازه:", (t) => run3("add_user_topic", { topic: t }, "موضوع اضافه شد")));
  exBtn("برداشتن موضوع من", () => uiAsk("شناسهٔ موضوع:", (t) => run3("remove_user_topic", { topic: t }, "موضوع برداشته شد")));
  exBtn("موضوع کاربری را ست کن", () => uiAsk("موضوع تازه:", (t) => run3("update_user_topic", { topic: t }, "موضوع ثبت شد")));
  exBtn("موقعیت خودکار", async () => uiAsk("جستجوی موقعیت:", async (q) => {
    const r = await api("autocomplete_location", { query: q }).catch(e => netFail(e, true));
    const ls = r.locations || r.results || [];
    toast(ls.length ? toFaDigits(ls.length) + " موقعیت: " + ls.slice(0, 3).map(l => l.name || l.description || "").join("، ") : "موقعیتی نبود");
  }));
  yn("وضعیت حساس", "update_nsfw_status", "nsfw");
  yn("اجازهٔ دنبال شدن", "update_is_follow_allowed", "is_follow_allowed");
  yn("جامعه باشد", "update_is_community", "is_community");
  yn("درخواست عضویت", "update_is_ask_to_join_allowed", "is_ask_to_join_allowed");
  yn("عضویت باز", "update_is_membership_open", "is_membership_open");
  yn("عضویت خصوصی", "update_is_membership_private", "is_membership_private");
}

async function peopleListScreen(ep, title, uid) {
  render(topbar(title, "بازگشت", () => profileScreen(uid)) + `<div class="page"><div id="page-loading">${skeletonCards(5)}</div></div>`);
  let people = [];
  let honestNote = "";
  if (ep === "get_following" && String(uid) === String(S.uid)) {
    /* get_following روی upstream 404 قطعی است (GET و POST هر دو) — مسیر واقعی: me{return_following_ids:true} + get_profile */
    const meR = await api("me", { return_following_ids: true }).catch(e => netFail(e, true));
    const ids = (meR && meR.following_ids) || [];
    if (ids.length) {
      const profs = await Promise.all(ids.map(id => api("get_profile", { user_id: Number(id) }).catch(() => null)));
      people = profs.filter(p => p && p.user_profile).map(p => p.user_profile);
    }
  } else if (ep === "get_following") {
    /* سرور کلابهاوس فهرست دنبالشدههای کاربران دیگر را نمیدهد — فقط عدد واقعی پروفایل، حالت خالی صادقانه */
    const pr = await api("get_profile", { user_id: Number(uid) }).catch(e => netFail(e, true));
    const n = pr && pr.user_profile ? pr.user_profile.num_following : null;
    honestNote = n != null ? `${toFaDigits(n)} دنبالشده دارد — اما سرور کلابهاوس فهرستشان را نمیفرستد` : "فهرست دنبالشدهها از سرور در دسترس نیست";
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
    const el = $(`<div class="card" style="display:flex;gap:10px;align-items:center">${avatarHtml(u, 40)}<div style="flex:1;cursor:pointer;min-width:0"><div class="t">${esc(u.name || "")}</div><div class="s">${esc(u.username || "")} · ${toFaDigits(u.num_followers ?? 0)} دنبالکننده${mutual && !followed ? " · <span style=\"color:var(--blue);font-weight:600\">همچنین تو را دنبال میکند</span>" : ""}</div></div></div>`);
    el.onclick = () => profileScreen(u.user_id);
    const fb = document.createElement("button"); fb.className = "mini"; fb.dataset.fuid = u.user_id;
    const drawB = () => { fb.textContent = followed ? "دنبالنشدن" : (mutual ? "فالو متقابل" : "دنبال کردن"); fb.classList.toggle("on", followed); };
    drawB();
    fb.onclick = async (ev) => {
      ev.stopPropagation();
      const willFollow = !followed;
      const r2 = await api(willFollow ? "follow" : "unfollow", { user_id: Number(u.user_id) }).catch(e => netFail(e, true));
      if (r2.success !== false) {
        followed = willFollow;
        followStore.mark(u.user_id, willFollow);
        toast(willFollow ? (mutual ? "فالو متقابل شد — او هم تو را دنبال میکند" : "دنبال شد: " + (u.name || "")) : "از دنبال کردن برداشته شد");
        drawB();
      } else toast("ناموفق — " + (r2.error_message || ""));
    };
    el.appendChild(fb);
    page.appendChild(el);
  });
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
  const badgeClr = isAdmin ? "var(--blue)" : isMember || isLeader ? "var(--green)" : "#8e8e93";
  const hero = $(`<div class="card" style="overflow:hidden;border-radius:20px">
    <div style="display:flex;align-items:center;gap:12px">
      <div style="width:64px;height:64px;border-radius:18px;overflow:hidden;flex:none;background:#2c2c30;display:flex;align-items:center;justify-content:center;color:#fff;font-size:26px;font-weight:700">${c.photo_url ? `<img src="${esc(c.photo_url)}" style="width:100%;height:100%;object-fit:cover" onerror="this.remove()">` : esc((c.name || "?")[0])}</div>
      <div style="flex:1;min-width:0">
        <div class="t" style="font-size:19px;font-weight:800">${esc(c.name || String(id))}</div>
        <div style="margin-top:4px;display:inline-block;padding:3px 10px;border-radius:12px;font-size:12px;font-weight:700;color:#fff;background:${badgeClr}">${badgeTxt}</div>
      </div>
    </div>
    <div class="s" style="margin-top:10px;white-space:pre-line">${esc(c.description || "توضیحی ثبت نشده")}</div>
    <div style="display:flex;gap:14px;margin-top:10px;flex-wrap:wrap">
      ${(Number(c.num_members ?? c.num_followers ?? 0) ? `<div><div class="t" style="font-size:20px;font-weight:800" id="hh-count">۰</div><div class="s">عضو</div></div>` : "")}
      ${(Number(c.num_live_channels ?? 0) ? `<div><div class="t" style="font-size:20px;font-weight:800">${toFaDigits(c.num_live_channels ?? 0)}</div><div class="s">اتاق زنده</div></div>` : "")}
      ${((c.rules || []).length ? `<div><div class="t" style="font-size:20px;font-weight:800">${toFaDigits((c.rules || []).length)}</div><div class="s">قاعده</div></div>` : "")}
    </div>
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
    tpRooms.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>اتاقهای زندهٔ هاوس</span></div>`);
    liveRooms.slice(0, 10).forEach(x => {
      const ch = x.channel;
      const el = $(`<div class="card" style="cursor:pointer"><div class="t">${esc(ch.topic || ch.privacy_settings?.display_text || "اتاق زنده")}</div><div class="s">${toFaDigits(ch.num_all ?? ch.num_speakers ?? 0)} نفر · ${esc(ch.privacy_settings?.display_text || "")}</div><button class="mini">ورود</button></div>`);
      el.onclick = () => roomScreen(ch.channel);
      tpRooms.appendChild(el);
    });
  } else {
    tpRooms.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>اتاقهای زندهٔ هاوس</span></div><div class="note">الان اتاق زنده‌ای در این هاوس نیست</div>`);
  }
  /* ── تب ریپلیها: get_replays با social_club_id (۵ تای اول + شیت ریپلایرها + اشتراکگذاری)؛
     «همهٔ بازپخشها» → صفحهٔ جدا با صفحه‌بندی کرسر واقعی (houseReplaysScreen) ── */
  {
    tpRep.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>ریپلیهای هاوس</span></div><div id="tp-rep-list">${skeletonCards(2)}</div>`);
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
      lb.appendChild(more);
    }).catch(e => { const lb = document.getElementById("tp-rep-list"); if (lb) lb.innerHTML = `<div class="note">ریپلیها لود نشد — چند لحظه بعد دوباره امتحان کن</div>`; });
  }
  /* ── قواعد در کارت شیشهای ── */
  if ((c.rules || []).length) {
    tpRooms.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>قواعد هاوس</span></div><div class="card" style="background:var(--bg-2,#eef0f4);backdrop-filter:blur(12px);border-radius:18px">${(c.rules || []).map((x, i) => `<div style="display:flex;gap:8px;padding:8px 0${i ? ";border-top:1px solid rgba(0,0,0,.08)" : ""}"><span style="color:var(--blue);font-weight:800">${toFaDigits(i + 1)}</span><span class="s" style="flex:1">${esc(typeof x === "string" ? x : (x.rule || x.text || ""))}</span></div>`).join("")}</div>`);
  }
  if (c.website) tpRooms.insertAdjacentHTML("beforeend", `<div class="card"><div class="s">وبسایت: <a href="${esc(c.website)}" target="_blank" rel="noopener">${esc(c.website)}</a></div></div>`);
  /* ── بخش غیروعضو: کارت عضویت میرود تب «انتظار»؛ اعضا/رویدادها صادقانه پنهان میمانند ── */
  if (!isMember) {
    tpWait.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>عضویت</span></div><div class="card" id="nm-card"></div>`);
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
        jb.onclick = async () => { const rr = await api("join_social_club", { social_club_id: scId }).catch(e => netFail(e, true)); toast(rr.success !== false ? "عضو هاوس شدی" : (rr.error_message || "عضویت ناموفق")); if (rr.success !== false) clubScreen(id); };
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
      mem.slice(0, 60).forEach(u => {
        const role = u.is_founder ? "بنیانگذار" : (u.is_admin ? "مدیر" : (u.is_leader ? "سرگروه" : ""));
        const el = $(`<div style="display:flex;gap:10px;align-items:center;padding:8px 0;cursor:pointer;border-top:1px solid rgba(0,0,0,.06)">
          ${avatarHtml(u, 40)}
          <div style="flex:1;min-width:0"><div class="t">${esc(u.name || "")}${role ? ` <span style="font-size:11px;padding:2px 8px;border-radius:10px;background:var(--blue);color:#fff;font-weight:700">${role}</span>` : ""}</div>
          <div class="s">${esc(u.username || "")} · ${toFaDigits(u.num_followers ?? 0)} دنبالکننده</div></div>
          <button class="mini" data-f>دنبال</button></div>`);
        el.onclick = () => profileScreen(u.user_id);
        const fb = el.querySelector("[data-f]");
        fb.onclick = async (ev) => { ev.stopPropagation(); const rr = await api("follow", { user_id: Number(u.user_id) }).catch(e => netFail(e, true)); toast(rr.success !== false ? "دنبال شد: " + (u.name || "") : "ناموفق — " + (rr.error_message || "")); if (rr.success !== false) { fb.textContent = "دنبالشده"; fb.disabled = true; fb.style.opacity = ".5"; } };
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
        const rb = document.createElement("button"); rb.className = "mini"; rb.textContent = "واکنش"; rb.onclick = async () => { const rr = await api("send_social_club_message_emoji_reaction", { message_id: mid, emoji: "❤️" }); toast(rr.success !== false ? "واکنش ثبت شد" : (rr.error_message || "ناموفق")); };
        const tb = document.createElement("button"); tb.className = "mini"; tb.textContent = "پاسخ"; tb.onclick = () => uiAsk("متن پاسخ", t => { if (!t) return; api("send_social_club_threaded_message", { message_id: mid, text: t }).then(rr => { toast(rr.success !== false ? "پاسخ فرستاده شد" : (rr.error_message || "ناموفق")); }); });
        row.append(rb, tb);
        if (perms.can_delete_message || isAdmin) { const db = document.createElement("button"); db.className = "mini"; db.style.opacity = ".7"; db.textContent = "حذف"; db.onclick = async () => { const rr = await api("delete_social_club_message", { message_id: mid }); toast(rr.success !== false ? "پیام حذف شد" : (rr.error_message || "ناموفق")); if (rr.success !== false) loadMsgs(); }; row.append(db); }
        el.appendChild(row); msgsBox.appendChild(el);
      });
      if (ms.length) api("update_last_read_social_club_message", { social_club_id: scId, message_id: ms[0].message_id || ms[0].id }).catch(e => netFail(e, true));
    };
    loadMsgs();
    /* فرستادن پیام — فقط وقتی دسترسی چت هست  */
    if (perms.can_send_chat) {
      const bar = $(`<div style="display:flex;gap:6px;margin:6px 0"><input id="sc-msg" placeholder="پیام به هاوس" style="flex:1"><button class="btn sm" id="sc-send">فرستادن</button></div>`);
      msgsBox.after(bar);
      bar.querySelector("#sc-send").onclick = async () => {
        const t = document.getElementById("sc-msg").value.trim();
        if (!t) return toast("خالی است");
        const rr = await api("send_social_club_message", { social_club_id: scId, text: t });
        toast(rr.success !== false ? "پیام فرستاده شد" : (rr.error_message || "ناموفق"));
        if (rr.success !== false) { document.getElementById("sc-msg").value = ""; loadMsgs(); }
      };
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
    mkBtn("ورود به لانژ", () => run("join_social_club_lounge", { social_club_id: scId }, "وارد لانژ شدی"));
    mkBtn("اتاق دورهٔای", () => run("join_social_club_recurring_room", { social_club_id: scId }, "درخواست ورود به اتاق دورهٔای رفت"));
    mkBtn("سنجاق کردن", () => run("pin_social_club", { social_club_id: scId, pinned: true }, "هاوس سنجاق شد"));
    if (!isCreator) mkBtn("خروج از هاوس", async () => { const ok = await iosModal("خروج از هاوس", "از این هاوس خارج شوی؟", [{ t: "خروج", k: "red" }, "انصراف"]); if (ok !== "خروج") return; const rr = await run("leave_social_club", { social_club_id: scId }, "خارج شدی"); if (rr.success !== false) clubScreen(id); });
    /* دنبال کردن هاوس پدر (کلوپ) */
    if (clubId) {
      mkBtn("دنبال کردن کلوپ", async () => { const rr = await api("follow_club", { club_id: clubId }).catch(e => netFail(e, true)); toast(rr.success !== false ? "کلوپ دنبال شد" : (rr.error_message || "ناموفق")); });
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
    if (window.HA) mkA("پنل مدیریت هاوس", () => HA.openHouseAdmin({ scId, name: c.name || "", description: c.description || "", photoUrl: c.photo_url || "", perms, isCreator, selfUid: S.uid, refresh: () => clubScreen(id) }));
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
    mkA("نامزدیهای عضویت", async () => { const rr = await api("get_club_nominations", { social_club_id: scId }).catch(e => netFail(e, true)); const ns = rr.nominations || []; toast(ns.length ? toFaDigits(ns.length) + " نامزدی: " + ns.slice(0, 5).map(n => (n.user_profile || {}).name || n.nomination_id).join("، ") : "نامزدیای نیست"); });
    mkA("پذیرش نامزدی", async () => { const n = await askNum("شناسهٔ نامزدی:"); if (n) run("approve_club_nomination", { nomination_id: n }, "نامزدی پذیرفته شد"); });
    mkA("رد نامزدی", async () => { const n = await askNum("شناسهٔ نامزدی:"); if (n) run("reject_club_nomination", { nomination_id: n }, "نامزدی رد شد"); });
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
      us.forEach(u => {
        const p = u.user_profile || u;
        const uid2 = p.user_id || u.user_id;
        const el = $(`<div style="display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid rgba(0,0,0,.06)">
          ${avatarHtml(p, 40)}
          <div style="flex:1;min-width:0"><div class="t">${esc(p.name || "")}</div><div class="s">${esc(p.username || "")} · ${toFaDigits(p.num_followers ?? 0)} دنبالکننده</div></div>
          <button class="mini" data-a>پذیرش</button><button class="mini" data-r style="opacity:.7">رد</button></div>`);
        el.style.cursor = "pointer";
        el.onclick = (ev) => { if (ev.target.tagName !== "BUTTON") profileScreen(uid2); };
        el.querySelector("[data-a]").onclick = async () => { const g = await api("approve_social_club_waitlist_user", { social_club_id: scId, user_profile_id: uid2, source: 1 }).catch(e => netFail(e, true)); toast(g.success !== false ? "پذیرفته شد: " + (p.name || "") : (g.error_message || "ناموفق")); if (g.success !== false) { el.remove(); if (!box.querySelector("[data-a]")) box.innerHTML = `<div class="note">لیست انتظار خالی شد</div>`; } };
        el.querySelector("[data-r]").onclick = async () => { const g = await api("ignore_social_club_waitlist_user", { social_club_id: scId, user_profile_id: uid2, source: 1 }).catch(e => netFail(e, true)); toast(g.success !== false ? "رد شد: " + (p.name || "") : (g.error_message || "ناموفق")); if (g.success !== false) { el.remove(); if (!box.querySelector("[data-a]")) box.innerHTML = `<div class="note">لیست انتظار خالی شد</div>`; } };
        box.appendChild(el);
      });
    }).catch(e => { const box = document.getElementById("wl-box"); if (box) box.innerHTML = `<div class="note">لیست انتظار لود نشد — چند لحظه بعد دوباره امتحان کن</div>`; });
  } else if (isMember) {
    tpWait.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>لیست انتظار</span></div><div class="card"><div class="s">مدیریت لیست انتظار فقط برای سازنده/مدیر هاوس باز است</div></div>`);
  }
  /* ── اطلاعات عمومی: لینک و وضعیت انتظار من ── */
  tpWait.insertAdjacentHTML("beforeend", `<div class="sec-h"><span>اطلاعات</span></div><div id="info-acts" style="display:flex;flex-wrap:wrap;gap:6px"></div>`);
  const inf = document.getElementById("info-acts");
  const mkI = (label, fn) => { const b = document.createElement("button"); b.className = "mini"; b.textContent = label; b.onclick = fn; inf.appendChild(b); };
  mkI("لینک هاوس", async () => { const rr = await api("get_social_club_link", { social_club_id: scId }).catch(e => netFail(e, true)); const l = rr.link || rr.social_club_link || c.share_url; toast(l ? "لینک: " + String(l).slice(0, 90) : "لینکی نبود"); if (l && navigator.clipboard) navigator.clipboard.writeText(String(l)).catch(e => netFail(e, true)); });
  mkI("وضعیت انتظار من", async () => { const rr = await api("check_waitlist_status", { social_club_id: scId }).catch(e => netFail(e, true)); const on = rr.on_waitlist ?? rr.on_waitlist ?? null; toast(on == null ? (rr.success === false ? esc(rr.error_message || "پاسخی نبود") : "وضعیتی برگردانده نشد") : (on ? "در لیست انتظار هستی" : "در لیست انتظار نیستی")); });
}

/* ── عیب‌یابی ── */
async function diagScreen() {
  render(topbar("گزارش عیب‌یابی", "بازگشت", () => S.token ? homeScreen() : loginScreen()) + `
    <div class="page"><button class="btn gray" id="d-refresh">بروزرسانی</button><button class="btn gray" id="d-upd">بررسی بروزرسانی برنامه </button><div class="diagbox" id="d-box">در حال دریافت…</div></div>` + tabs("diag"));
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
  render(`${topbar("ورود با کد پیامکی")}<div class="page">
    <div class="card"><div class="s">کد به ${esc(pn)} ارسال شد</div></div>
    <input id="o-code" placeholder="کد ۶ رقمی"><button class="btn" id="o-go2">ورود</button>
    <button class="btn gray" id="o-resend">ارسال مجدد</button></div>`);
  document.getElementById("o-go2").onclick = async () => {
    const c = document.getElementById("o-code").value.trim();
    const r = await api("complete_phone_number_auth", { verification_code: c, phone_number: pn });
    const tok = r.auth_token || r.access_token;
    if (tok) { S.token = tok; localStorage.setItem("ch_token", tok); S.uid = String(r.user_profile?.user_id || ""); localStorage.setItem("ch_uid", S.uid); followStore.syncFromServer(true); homeScreen(); }
    else loginScreen("کد پذیرفته نشد: " + (faSrvErr(r.error_message) || friendlyApiErr(0, r.error_message || "") || "چند لحظه بعد دوباره امتحان کن"));
  };
  document.getElementById("o-resend").onclick = async () => { await api("resend_phone_number_auth", { phone_number: pn }); toast("کد دوباره ارسال شد"); };
}

/* شروع */
if (S.token) {
  api("record_action_trails", { action_trails: [{ action: "app_open", time_created: Date.now() }] }).catch(e => netFail(e, true));
  /* سینک اولیهٔ فالواستور با لیست واقعی دنبالشدههای سرور */
  followStore.syncFromServer(true);
  homeScreen();
  /* بازگشت خودکار به اتاق پس از هر رفرش — رفرش داخلی اتاق را از دست نمیدهد */
  const savedRoom = (() => { try { return localStorage.getItem("ch_room"); } catch (e) { return null; } })();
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
    }
  }
} else loginScreen();

/* ── رفرش داخلی SPA: هر صفحه بهصورت درونبرنامهای با اسکلت تازه میشود؛ اتاق هرگز رفرش کلی نمیشود و صدا نمیافتد ── */
(function () {
  const origRender = render;
  window.render = function (html) {
    const st = (new Error()).stack || "";
    const m = st.split("\n").map(l => l.trim().match(/^at\s+([A-Za-z_$][\w$]*)\s*\(/)).filter(x => x && !["render","HTMLDivElement.appendChild","Array.forEach"].includes(x[1]));
    if (m && m[0] && window[m[0][1]]) S._curScreen = m[0][1];
    return origRender(html);
  };
  setInterval(() => {
    try {
      if (document.hidden) return;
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

/* ادامهٔ پخش پسزمینه با نخستین لمس کاربر — سیاست autoplay کروم */
document.addEventListener("pointerdown", () => {
  try {
    if (S._bgAudio && S._bgAudio.paused) S._bgAudio.play().then(() => mediaSessionArm()).catch(e => netFail(e, true));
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
