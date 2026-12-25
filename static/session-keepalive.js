/* session-keepalive.js — نشست همیشه‌زندهٔ پرشین کلاب (کپی فایبل: پورت ۴۵۳۴)
   الگو: کلادِک/Clubdesk — نشست را با تایمر زنده نگه میدارد. طبق REA (tests/rea-clubhouse/06):
   - APK اندروید هیچ refresh endpoint و هیچ تایمر refresh ندارد؛ auth_token فقط سرور صادر میکند.
   - Clubdesk فیلد refresh_token را در پاسخ لاگین ذخیره میکند ولی هرگز استفاده نمیکند.
   پس استراتژی این ماژول:
   ۱) keepalive دوره‌ای با همان توکن فعلی (پراب سبک me/) = تمدید زودهنگام نشست + لاگ کامل.
   ۲) اگر refresh_token در پاسخ لاگین موجود بود ذخیره (ch_refresh_token) و در ۴۰۱ تأییدی
      یک‌بار POST /api/refresh_token امتحان میشود؛ نتیجه (موفق یا نبودِ endpoint) لاگ میشود.
   ۳) هنگام لود، توکن ذخیره‌شده اعتبارسنجی میشود (پراب me/)؛ ۴۰۱ تأییدی → تلاش refresh.
   تایمر: صف setTimeout زنجیرهای (بدون هم‌پوشانی tick) + backoff در خطا + فوری روی visibilitychange.
   لاگ: حلقه در حافظه window.__chKeepAliveLog (۲۰۰ آخری) + POST /keepalive-log به سرور (JSONL). */
(function (root) {
  "use strict";
  const LOG_MAX = 200;
  const logBuf = [];
  let started = false;
  let timer = null;
  let stopped = false;
  let lastOk = 0;          // آخرین پراب موفق (ms epoch)
  let refreshTried = false; // refresh_token فقط یک‌بار در هر نشست صفحه امتحان میشود
  let refreshAvailable = null; // null=نامشخص، true/false=نتیجهٔ امتحان endpoint

  function log(ev, status, note) {
    const e = { t: new Date().toISOString(), ev, status: status == null ? null : status, note: note || "" };
    logBuf.push(e);
    if (logBuf.length > LOG_MAX) logBuf.shift();
    try { if (root.console && console.info) console.info("[keepalive]", ev, status || "", note || ""); } catch (err) {}
    try {
      fetch("/keepalive-log", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.assign({ ev, status: e.status, note: e.note }, creds())) }).catch(() => {});
    } catch (err) {}
    return e;
  }
  function creds() {
    let token = "", uid = "";
    try { token = (root.S && root.S.token) || localStorage.getItem("ch_token") || ""; } catch (e) {}
    try { uid = (root.S && root.S.uid) || localStorage.getItem("ch_uid") || ""; } catch (e) {}
    return { uid: String(uid || "") };
  }
  function authHeaders() {
    let token = "", uid = "", did = "";
    try { token = (root.S && root.S.token) || localStorage.getItem("ch_token") || ""; } catch (e) {}
    try { uid = (root.S && root.S.uid) || localStorage.getItem("ch_uid") || ""; } catch (e) {}
    try { did = (root.S && root.S.deviceId) || ""; } catch (e) {}
    return { "Content-Type": "application/json", "X-CH-Token": token, "X-CH-UID": uid || "<0>", "X-CH-DeviceId": did };
  }
  /* پراب سبک me/ — فقط-خواندنی؛ معیار سلامت نشست و تمدید زودهنگام با همان توکن */
  async function probe() {
    try {
      const r = await fetch("/api/me", { method: "POST", headers: authHeaders(),
        body: JSON.stringify({ return_following_ids: false }) });
      return r.status;
    } catch (e) { return 0; } /* شبکه: ۰ = نامشخص، نشست دستنخورده میماند */
  }
  /* تلاش refresh از endpoint رسمی APK — فقط اگر refresh_token ذخیره شده باشد.
     نتیجهٔ نبود endpoint (۴۰۴) یک‌بار لاگ و ثبت میشود تا دیگر تلاش نشود. */
  async function tryRefresh() {
    let rt = "";
    try { rt = localStorage.getItem("ch_refresh_token") || ""; } catch (e) {}
    if (!rt) { log("refresh_skipped", null, "no refresh_token stored"); return null; }
    if (refreshTried && refreshAvailable === false) return null;
    refreshTried = true;
    let status = 0, tok = null;
    try {
      const r = await fetch("/api/refresh_token", { method: "POST", headers: authHeaders(),
        body: JSON.stringify({ refresh_token: rt }) });
      status = r.status;
      if (r.ok) {
        const j = await r.json().catch(() => ({}));
        tok = j.auth_token || j.access_token || j.token || null;
        if (tok) {
          try {
            localStorage.setItem("ch_token", tok);
            if (j.refresh_token) localStorage.setItem("ch_refresh_token", j.refresh_token);
          } catch (e) {}
          if (root.S) root.S.token = tok;
          log("refresh_ok", status, "token rotated");
          return tok;
        }
      }
    } catch (e) { status = 0; }
    if (status === 404) { refreshAvailable = false; log("refresh_no_endpoint", 404, "APK has no refresh endpoint (REA 06-§3) — keepalive-only mode"); }
    else log("refresh_failed", status, "kept current token");
    return null;
  }
  /* اعتبارسنجی توکن ذخیره‌شده هنگام لود — ۴۰۱ تأییدی → تلاش refresh قبل از لاگین */
  async function bootValidate() {
    let token = "";
    try { token = (root.S && root.S.token) || localStorage.getItem("ch_token") || ""; } catch (e) {}
    if (!token) { log("boot_no_token", null, ""); return { valid: false, hadToken: false }; }
    const st = await probe();
    if (st === 200) {
      try { localStorage.setItem("ch_session_validated_at", String(Date.now())); } catch (e) {}
      log("boot_valid", 200, "");
      lastOk = Date.now();
      return { valid: true, hadToken: true };
    }
    if (st === 401) {
      log("boot_401", 401, "stored token rejected — trying refresh");
      const nt = await tryRefresh();
      if (nt) { const st2 = await probe(); if (st2 === 200) { log("boot_recovered", st2, "via refresh_token"); return { valid: true, hadToken: true, refreshed: true }; } }
      log("boot_invalid", st, "session needs re-login");
      return { valid: false, hadToken: true };
    }
    log("boot_uncertain", st, "non-authoritative — session preserved");
    return { valid: null, hadToken: true };
  }
  function intervalMs() {
    let v = 0;
    try { v = parseInt(localStorage.getItem("ch_ka_interval_ms") || "", 10); } catch (e) {}
    if (isFinite(v) && v >= 5000) return v;           /* هوک تست */
    return 5 * 60 * 1000;                              /* پیشفرض: هر ۵ دقیقه */
  }
  /* tick — پراب؛ خطاها با backoff (۵s، ۱۵s، ۳۰s) تلاش مجدد؛ ۴۰۱ تأییدی → refresh */
  async function tick(retryN) {
    if (stopped) return;
    const n = retryN || 0;
    const st = await probe();
    if (st === 200) {
      lastOk = Date.now();
      try { localStorage.setItem("ch_session_validated_at", String(Date.now())); } catch (e) {}
      log("keepalive_ok", 200, "");
      schedule(intervalMs());
      return;
    }
    if (st === 401) {
      log("keepalive_401", 401, "probing refresh");
      const nt = await tryRefresh();
      if (nt) { const st2 = await probe(); if (st2 === 200) { lastOk = Date.now(); log("keepalive_recovered", st2, "token rotated"); schedule(intervalMs()); return; } }
      log("keepalive_dead", st, "handing to app 401 flow");
      schedule(intervalMs());
      return;
    }
    /* 0/5xx/429: گذرا — backoff و تلاش مجدد؛ نشست هرگز روی نامشخص پاک نمیشود */
    const delays = [5000, 15000, 30000];
    if (n < delays.length) { log("keepalive_retry", st, "attempt " + (n + 1)); schedule(delays[n], n + 1); }
    else { log("keepalive_giveup_round", st, "back to normal cadence"); schedule(intervalMs(), 0); }
  }
  function schedule(delay, retryN) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { tick(retryN); }, delay);
  }
  /* start — صف تایمری زنجیرهای؛ روی visibilitychange اگر خیلی گذشته باشد فوری tick */
  function start(opts) {
    if (started || stopped) return { started, intervalMs: intervalMs() };
    started = true;
    log("keepalive_start", null, "interval=" + intervalMs() + "ms");
    schedule((opts && opts.firstDelayMs) || Math.min(30000, intervalMs()));
    try {
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && Date.now() - lastOk > intervalMs() && !timer) tick(0);
      });
    } catch (e) {}
    return { started: true, intervalMs: intervalMs() };
  }
  function stop() { stopped = true; if (timer) clearTimeout(timer); log("keepalive_stop", null, ""); }

  root.CHKeepAlive = Object.freeze({
    start, stop, probe, tryRefresh, bootValidate, tick,
    logBuf: () => logBuf.slice(),
    state: () => ({ started, stopped, lastOk, refreshAvailable, intervalMs: intervalMs() }),
    _test: { setNow: (ms) => { lastOk = ms; } }
  });
  if (typeof module !== "undefined" && module.exports) module.exports = root.CHKeepAlive;
})(typeof window !== "undefined" ? window : globalThis);
