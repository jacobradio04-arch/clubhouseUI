/* ── سوییچر خودکار دامنهٔ ضدفیلتر (لایهٔ ۳) — af-switcher.js ──
 * در بوت: اگر دامنهٔ فعلی جواب نداد (فیلتر/down)، از لیست دامنههای پشتیبان
 * (static/af-config.json؛ fallback داخلی اگر کانفیگ خوانده نشد) اولین دامنهٔ زنده
 * پیدا میشود و رابط به همان مسیر منتقل میشود. آخرین fallback: سرور تهران (http).
 * دکمهٔ دستی «دامنهٔ پشتیبان» هم در تنظیمات ← زبان و ظاهر تزریق میشود.
 */
(function () {
  "use strict";
  var INLINE = ["https://localhosts.cv", "https://mirror.clubweb.cv"];
  var TEHRAN = "http://188.213.198.222";
  var HEALTH = "/af/health";
  var TIMEOUT = 8000; // از ایران لاتنسی بالاست — ۴ ثانیه خیلی تنگ بود و سوییچ اشتباه میساخت
  var RETRY = 2; // دو کوشش قبل از محکوم کردن مبدأ
  var K_TRIED = "ch_af_tried"; // مبداهای امتحانشده در همین زنجیرهٔ سوییچ (sessionStorage)

  function tried() { try { return JSON.parse(sessionStorage.getItem(K_TRIED) || "[]"); } catch (e) { return []; } }
  function markTried(o) { var t = tried(); if (t.indexOf(o) < 0) { t.push(o); sessionStorage.setItem(K_TRIED, JSON.stringify(t)); } }
  (function initChain() { // اگر با پارامتر af_from وارد شدیم، مبدأ قبلی را ثبت کن
    var m = location.search.match(/[?&]af_from=([^&]+)/);
    if (m) { try { markTried(decodeURIComponent(m[1])); } catch (e) {} }
  })();

  function probeOrigin(origin, timeout) {
    return new Promise(function (resolve) {
      var done = false;
      var ctrl = (typeof AbortController !== "undefined") ? new AbortController() : null;
      var t = setTimeout(function () { if (!done) { done = true; resolve(false); if (ctrl) ctrl.abort(); } }, timeout || TIMEOUT);
      fetch(origin + HEALTH + "?_af=" + Date.now(), {
        method: "GET", cache: "no-store", signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        if (done) return; done = true; clearTimeout(t);
        resolve(r.ok);
      }).catch(function () { if (!done) { done = true; clearTimeout(t); resolve(false); } });
    });
  }

  function loadConfig() {
    return fetch("/static/af-config.json?_af=" + Date.now(), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cfg) {
        if (cfg && Array.isArray(cfg.domains) && cfg.domains.length) return cfg;
        return { domains: INLINE, tehran: TEHRAN };
      })
      .catch(function () { return { domains: INLINE, tehran: TEHRAN }; });
  }

  function go(url, prevOrigin) {
    try { markTried(prevOrigin || location.origin); } catch (e) {}
    var u = new URL(url);
    if (u.origin !== location.origin) {
      u.searchParams.set("af_from", location.origin); // URLSearchParams خودش انکود میکند
    }
    location.replace(u.toString());
  }

  function candidateOk(c) {
    // دامنهٔ تهران http نیست که از صفحهٔ https بشود fetch کرد (mixed content) — فقط ناوبری سطح بالا
    return c.indexOf("https://") === 0 && tried().indexOf(c) < 0;
  }

  async function bootSwitch() {
    // دو کوشش روی مبدأ فعلی — فقط اگر هر دو مرد، سوییچ کن
    var alive = await probeOrigin(location.origin);
    if (!alive) alive = await probeOrigin(location.origin);
    if (alive) return; // دامنهٔ اصلی سالم است — هیچکاری
    var cfg = await loadConfig();
    var list = cfg.domains.filter(function (c) { return c !== location.origin; });
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (!candidateOk(c)) continue;
      var ok = await probeOrigin(c);
      if (ok) { go(c); return; }
    }
    // آخرین fallback: تهران — ناوبری سطح بالا (تنها راه قانونی از صفحهٔ https به http)
    if (cfg.tehran && cfg.tehran !== location.origin && tried().indexOf(cfg.tehran) < 0) {
      go(cfg.tehran);
      return;
    }
    // هیچ مسیری زنده نشد — پیام صادقانه روی اسکلتون
    var app = document.getElementById("app");
    if (app) app.insertAdjacentHTML("afterbegin",
      '<div class="card" style="margin:12px"><b>اتصال برقرار نشد</b><div class="note" style="padding:4px">هیچکدام از دامنههای پرشین کلاب از این دستگاه در دسترس نیست. چند لحظه بعد دوباره تلاش کنید یا اپ را ببندید و باز کنید.</div><button class="btn sm" onclick="location.reload()">تلاش دوباره</button></div>');
  }
  // روی ناوبری کامل جدید زنجیره را ریست کن (tab جدید یا refresh بعد از موفقیت)
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) return;
  });

  /* ── رابط دستی در تنظیمات: تزریق «اتصال و دامنهٔ پشتیبان» به صفحهٔ زبان و ظاهر ── */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); }
  function statusLabel(ok) { return ok ? '<span style="color:var(--green,#0ABF7E)">زنده</span>' : '<span style="color:var(--red,#FF3B30)">پاسخ نمیدهد</span>'; }

  async function injectSettings() {
    var themeRow = document.getElementById("th-light");
    if (!themeRow || !themeRow.isConnected || document.getElementById("af-group")) return;
    var group = themeRow.closest(".set-group");
    if (!group) return;
    var cfg = await loadConfig();
    var rows = [location.origin].concat(cfg.domains.filter(function (d) { return d !== location.origin; }));
    if (document.getElementById("af-group")) return; // دوبار چک: بعد از await هم
    var wrap = document.createElement("div");
    wrap.className = "set-group"; wrap.id = "af-group";
    wrap.innerHTML = '<div class="set-gh">اتصال و دامنهٔ پشتیبان</div><div class="set-card">' +
      rows.map(function (d, i) {
        var cur = d === location.origin;
        return '<div class="set-row static" data-d="' + esc(d) + '">' +
          '<div class="set-txt"><div class="set-t">' + esc(d.replace(/^https?:\/\//, "")) + (cur ? " (دامنهٔ فعلی)" : "") + '</div>' +
          '<div class="set-s af-st">بررسی…</div></div>' +
          (cur ? "" : '<button class="btn sm af-go">انتقال</button>') + '</div>';
      }).join("") + "</div>" +
      '<div class="note" style="padding:0 4px">اگر دامنهٔ اصلی در ایران باز نشد، برنامه بهطور خودکار به دامنهٔ پشتیبان میرود. با دکمهٔ «انتقال» میتوانید دستی هم عوض کنید.</div>';
    group.parentNode.insertBefore(wrap, group.nextSibling);
    wrap.querySelectorAll(".af-go").forEach(function (b) {
      b.onclick = function () { go(b.closest(".set-row").dataset.d); };
    });
    rows.forEach(function (d) {
      var row = wrap.querySelector('[data-d="' + d + '"] .af-st');
      if (!row) return;
      if (d.indexOf("https://") !== 0) { row.innerHTML = '<span style="color:var(--orange,#FF9500)">مستقیم روی IP — آخرین fallback</span>'; return; }
      probeOrigin(d).then(function (ok) { row.innerHTML = statusLabel(ok); });
    });
  }

  new MutationObserver(function () { try { injectSettings(); } catch (e) {} })
    .observe(document.getElementById("app") || document.body, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", injectSettings);

  window.AFSwitcher = { bootSwitch: bootSwitch, probeOrigin: probeOrigin, loadConfig: loadConfig, go: go };
  // بوت: بعد از لود شدن اولیه بررسی کن (تا بار اصلی برنامه اول شروع شود)
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { setTimeout(bootSwitch, 400); });
  } else {
    setTimeout(bootSwitch, 400);
  }
})();
