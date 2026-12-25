/* پرشین کلاب — اسلایدشو هیرو صفحهٔ اصلی (DESIGN-SNAPP §۳)
   کارفرما فقط آرایهٔ زیر را عوض میکند: هر آیتم { img, title, href? } — بدون عکس = گرادیان + متن.
   آرایهٔ خالی = کل بلوک رندر نمیشود (بدون بنر خالی). دادهٔ متن از این آرایهٔ ثابت است نه سرور. */
window.HERO_SLIDES = [
  /* کارفرما: فقط رنگ خالص — بدون عکس، بدون برچسب، بدون متن */
  { bg: "#007AFF" },
  { bg: "#0ABF7E" },
  { bg: "#FF9500" },
  { bg: "#6B4EFF" },
  { bg: "#FF3B5C" },
  { bg: "#00B8D9" }
];
(function () {
  "use strict";
  var IDX = 0, TIMER = null;
  /* گیت لمسی نقاط اسلایدشو: نقطهٔ ۷px دیده میشود ولی ناحیهٔ لمس ≥44px است (::after شفاف، بدون تغییر ظاهر) */
  if (!window._hsHitCss) {
    window._hsHitCss = true;
    var st = document.createElement("style");
    st.textContent = ".hs-dot{position:relative}.hs-dot::after{content:\"\";position:absolute;inset:-19px}"; /* 7px + 19×2 = 45px ≥44 */
    document.head.appendChild(st);
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function trackX(host, i) {
    /* RTL: اسلاید ایندکس ۰ سمت راست — ترنزیشن فقط transform */
    var w = host.clientWidth || 0;
    return w * i;
  }
  function go(host, i) {
    var slides = window.HERO_SLIDES || [];
    if (!slides.length) return;
    IDX = (i + slides.length) % slides.length;
    var tr = host.querySelector(".hs-track");
    if (tr) tr.style.transform = "translateX(" + trackX(host, IDX) + "px)";
    Array.prototype.forEach.call(host.querySelectorAll(".hs-dot"), function (d, k) {
      d.classList.toggle("on", k === IDX);
    });
  }
  function restartAutoplay(host) {
    if (TIMER) { clearInterval(TIMER); TIMER = null; }
    /* توقف در تب پسزمینه — با visibilitychange هماهنگ */
    if (document.hidden) return;
    TIMER = setInterval(function () {
      if (document.hidden || !host.isConnected) { if (TIMER) { clearInterval(TIMER); TIMER = null; } return; }
      go(host, IDX + 1);
    }, 5000);
  }
  window.renderHeroSlides = function (containerId) {
    var host = document.getElementById(containerId || "hero-slideshow");
    if (!host || !host.isConnected) return;
    var slides = window.HERO_SLIDES || [];
    if (!slides.length) { host.innerHTML = ""; return; }
    var html = '<div class="hs-frame"><div class="hs-track" role="group" aria-label="اسلایدشو">';
    slides.forEach(function (s, i) {
      html += '<div class="hs-slide"' + (i === 0 ? "" : ' aria-hidden="true"') + (s.bg ? ' style="background:' + esc(s.bg) + '"' : "") + '>';
      if (s.img) html += '<img src="' + esc(s.img) + '" alt="" draggable="false">';
      if (s.wm) html += '<span class="hs-wm">' + esc(s.wm) + "</span>";
      if (s.title) html += '<div class="hs-cap">' + esc(s.title) + "</div>";
      if (s.href) html += '<a href="' + esc(s.href) + '" aria-label="باز کردن"></a>';
      html += "</div>";
    });
    html += '</div></div><div class="hs-dots">';
    slides.forEach(function (s, i) {
      html += '<button class="hs-dot' + (i === 0 ? " on" : "") + '" data-i="' + i + '" aria-label="اسلاید ' + (i + 1) + '"></button>';
    });
    html += "</div>";
    host.innerHTML = html;
    /* سِوایپ لمسی RTL — آستانهٔ ۴۰px، pointer events */
    var sx = null, sy = null;
    var frame = host.querySelector(".hs-frame");
    if (frame) {
      frame.style.touchAction = "pan-y";
      frame.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; });
      frame.addEventListener("pointerup", function (e) {
        if (sx == null) return;
        var dx = e.clientX - sx, dy = e.clientY - sy;
        sx = null;
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
        go(host, IDX + (dx > 0 ? 1 : -1)); /* RTL: کشیدن به راست = اسلاید بعدی */
        restartAutoplay(host); /* پس از تعامل کاربر autoplay از همان لحظه ریست شود */
      });
    }
    Array.prototype.forEach.call(host.querySelectorAll(".hs-dot"), function (d) {
      d.addEventListener("click", function () { go(host, Number(d.dataset.i) || 0); restartAutoplay(host); });
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { if (TIMER) { clearInterval(TIMER); TIMER = null; } }
      else restartAutoplay(host);
    });
    go(host, 0);
    restartAutoplay(host);
  };
})();
