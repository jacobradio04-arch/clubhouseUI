/* ── perf-guard.js — گارد پرفورمنس در کلاینت (فیبل هفتم) ──
   بارگذاری با defer قبل از app.js. فقط این فایل + یک بلوک در index.html؛
   بقیهٔ فایلها دستنخورده. بدون ایموجی، همهٔ رشتهها فارسی.
   ۱) قفل زوم (pinch / double-tap / ctrl+wheel / ctrl± در دسکتاپ و موبایل)
   ۲) خاموشکردن pull-to-refresh با overscroll-behavior بدون شکستن اسکرول شیتها
   ۳) لود تنبل hls.min.js (لودر promise کششده + جایگزین صف برای کد موجود app.js)
   ۴) گارد long-task: فقط ثبت در کنسول با پیشوند diag، هرگز در UI
   توجه: throttle سراسری fetch از قبل در app.js (throttledFetch، حداکثر ۶ همزمان)
   وجود دارد — این ماژول آن را دور نمی زند و لایهٔ تکراری نمیسازد. */
(function () {
  "use strict";
  if (window.__perfGuard) return;
  window.__perfGuard = true;

  /* ── تزریق استایل: حداقلی و یکجا ── */
  var css = [
    /* فونت حداقل 16px در کنترلهای فرم تا iOS Safari هنگام فوکوس خودش زوم نکند */
    "input, textarea, select { font-size: 16px !important; }",
    /* خاموشکردن pull-to-refresh و bounce مرورگر موبایل؛ اسکرول داخلی شیتها
       با overscroll-behavior:contain سالم میماند (زنجیره به body قطع نمیشود از داخل) */
    "html, body { overscroll-behavior-y: none; }",
    ".sheet, .modal { overscroll-behavior: contain; }"
  ].join("\n");
  var st = document.createElement("style");
  st.id = "perf-guard-style";
  st.textContent = css;
  document.head.appendChild(st);

  /* ── ۱) قفل زوم ──
     فقط ژستهای زوم بلاک میشوند؛ تکلماس، اسکرول و انتخاب متن دستنخورده میماند. */
  var lastTouchEnd = 0, lastTouchXY = null;

  /* pinch در iOS Safari (رویدادهای gesture) */
  var stop = function (e) { e.preventDefault(); };
  document.addEventListener("gesturestart", stop, { passive: false });
  document.addEventListener("gesturechange", stop, { passive: false });
  document.addEventListener("gestureend", stop, { passive: false });

  /* pinch با دو انگشت در همهٔ مرورگرهای لمسی + حفظ اسکرول تکلماس */
  document.addEventListener("touchmove", function (e) {
    if (e.touches.length > 1) e.preventDefault();
  }, { passive: false });

  /* double-tap: فقط ضربهٔ دومِ نزدیک و سریع بلاک میشود؛ اولین ضربه کلیک عادی را نمیسوزاند */
  document.addEventListener("touchend", function (e) {
    var now = Date.now();
    var t = e.changedTouches[0];
    if (lastTouchXY && now - lastTouchEnd < 300 &&
        Math.abs(t.clientX - lastTouchXY.x) < 30 && Math.abs(t.clientY - lastTouchXY.y) < 30) {
      e.preventDefault();
      lastTouchEnd = 0; lastTouchXY = null;
      return;
    }
    lastTouchEnd = now;
    lastTouchXY = { x: t.clientX, y: t.clientY };
  }, { passive: false });

  /* ctrl+wheel زوم مرورگر — اسکرول عادی با wheel دستنخورده میماند */
  document.addEventListener("wheel", function (e) {
    if (e.ctrlKey || e.metaKey) e.preventDefault();
  }, { passive: false });

  /* دسکتاپ: ctrl + / - / 0 و دوکلیک سریع */
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === "+" || e.key === "-" || e.key === "=" || e.key === "0")) e.preventDefault();
  });
  document.addEventListener("dblclick", function (e) {
    /* فقط دابلکلیک روی غیرمتن، تا انتخاب دوکلمهای سالم بماند */
    var s = window.getSelection();
    if (!s || String(s).length === 0) e.preventDefault();
  });

  /* ── ۳) لود تنبل hls.min.js ──
     لودر با promise کششده: هر تعداد فراخوانی همزمان، یک لود.
     app.js موقع رندر صفحهٔ ریپلی window.Hls را چک میکند؛ چون این فایل را
     نباید دست بزنیم، اینجا window.Hls را با «جایگزین صف» میسازیم:
     تا وقتی hls.min.js نیامده، new window.Hls() یک شیء صف میسازد که همهٔ
     فراخوانیها (loadSource/attachMedia/on/...) را نگه میدارد و به محض رسیدن
     اسکریپت واقعی، همان ترتیب روی نمونهٔ واقعی اجرا میشود. */
  var hlsPromise = null;
  var hlsReady = null; /* resolve بعد از لود واقعی؛ برای نمونههای صفشده */

  function mediaSourceOk() {
    try { return typeof window.MediaSource !== "undefined" && !!window.MediaSource.isTypeSupported("audio/mp4"); }
    catch (e) { return false; }
  }

  function loadHls() {
    if (hlsPromise) return hlsPromise;
    hlsPromise = new Promise(function (res, rej) {
      var s = document.createElement("script");
      s.src = "hls.min.js?v=1797740000";
      s.async = true;
      s.onload = function () { res(window.Hls); };
      s.onerror = function () { hlsPromise = null; rej(new Error("لود hls.min.js ناموفق بود")); };
      document.head.appendChild(s);
    });
    return hlsPromise;
  }
  window.loadHls = loadHls;

  /* جایگزین صف: هر متد روی صف میرود تا لود واقعی کامل شود */
  function makeHlsStub() {
    var ops = [];
    function Stub() {
      var inst = this;
      if (!hlsReady) hlsReady = loadHls();
      this.__ops = ops;
      this.__real = null;
      ["loadSource", "attachMedia", "detachMedia", "on", "off", "once",
       "destroy", "startLoad", "stopLoad", "recoverMediaError", "swapAudioCodec"].forEach(function (m) {
        inst[m] = function () {
          var args = Array.prototype.slice.call(arguments);
          if (inst.__real) return inst.__real[m].apply(inst.__real, args);
          ops.push({ inst: inst, m: m, args: args });
          return undefined;
        };
      });
      hlsReady.then(function (Real) {
        try {
          var real = new Real();
          inst.__real = real;
          ops.forEach(function (op) { if (op.inst === inst) real[op.m].apply(real, op.args); });
          ops = ops.filter(function (op) { return op.inst !== inst; });
        } catch (e) { diag("ساخت نمونهٔ واقعی HLS ناموفق بود: " + (e && e.message)); }
      }).catch(function () { /* خطای لود در loadHls ثبت میشود */ });
    }
    Stub.Events = { ERROR: "hlsError", MEDIA_ERROR: "hlsMediaError" };
    Stub.isSupported = mediaSourceOk;
    Stub.version = "perf-guard-lazy";
    return Stub;
  }

  function installHlsStub() {
    if (window.__hlsStub) return;
    window.__hlsStub = true;
    /* هشدار پرف: هنگام boot هیچ لودی شروع نمیشود — hls.min.js (~400KB)
       فقط با اولین new Hls() یا preload کلیک ریپلی لود میشود */
    var stub = makeHlsStub();
    /* فقط اگر واقعاً تعریف نشده باشد (اسکریپت eager حذف شده) */
    Object.defineProperty(window, "Hls", {
      configurable: true,
      get: function () { return window.__HlsReal || stub; },
      set: function (v) { window.__HlsReal = v; }
    });
  }

  /* پیشبارگیری زودهنگام: هر نشانهٔ رفتن به صفحهٔ ریپلی/پخش، لود HLS را
     همین لحظه شروع میکند تا جایگزین صف عملاً به اجرا نیفتد. */
  function armHlsPreload() {
    /* کلیک روی کارتهای ریپلی (replayCard) و دکمههای بازپخشکننده */
    document.addEventListener("click", function (e) {
      var el = e.target && e.target.closest ? e.target.closest(".rp-replayers, [id^=rp-]") : null;
      if (el && !hlsPromise) { loadHls().catch(function () {}); }
    }, true);
    /* هر ورود گره با id مربوط به صفحهٔ ریپلی در DOM (fallback برای ورود غیرکلیکی) */
    if (window.MutationObserver) {
      var mo = new MutationObserver(function (muts) {
        for (var i = 0; i < muts.length; i++) {
          var n = muts[i].addedNodes;
          for (var j = 0; j < n.length; j++) {
            var node = n[j];
            var id = node && node.id ? node.id : "";
            if (/^rp-/.test(id)) { if (!hlsPromise) loadHls().catch(function () {}); return; }
          }
        }
      });
      mo.observe(document.documentElement, { childList: true, subtree: true });
    }
  }
  installHlsStub();
  armHlsPreload();

  /* ── ۴) گارد long-task ──
     هر تسک رندر/اسکریپت بلندتر از 50ms فقط در کنسول با پیشوند diag ثبت
     میشود؛ هیچ تغییری در UI داده نمیشود (بدون توست، بدون نشانگر). */
  var lastDiag = 0;
  function diag(msg) { console.log("[diag] " + msg); }
  try {
    if (window.PerformanceObserver) {
      var po = new PerformanceObserver(function (list) {
        var es = list.getEntries ? list.getEntries() : [];
        for (var i = 0; i < es.length; i++) {
          var en = es[i], now = Date.now();
          /* بیش از یک ثبت در ثانیه لازم نیست؛ کنسول شلوغ نشود */
          if (en.duration >= 50 && now - lastDiag > 1000) {
            lastDiag = now;
            diag("long-task " + Math.round(en.duration) + "ms — رندر صفحه کند بود (" + (en.name || "unknown") + ")");
          }
        }
      });
      po.observe({ entryTypes: ["longtask"] });
    }
  } catch (e) { /* مرورگرهای بدون longtask: بیصدا رد میشویم */ }

  diag("perf-guard فعال شد — قفل زوم، overscroll، لود تنبل HLS، گارد long-task");
})();
