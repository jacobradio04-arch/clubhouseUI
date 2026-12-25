/* ── jalali.js — helper سراسری تاریخ شمسی (window.Jalali) ──
   الگوریتم تبدیل گregorین→شمسی مطابق jalaali-js (Behrooz Nikoosokhan / MIT).
   همهٔ تاریخهای سراسری پرشین کلاب از این helper رندر میشوند؛ تاریخ میلادی خام نمایش داده نمیشود. */
(function () {
  "use strict";
  var breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210,
    1637, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];

  function jalCal(jy) {
    var bl = breaks.length, gy = jy + 621, leapJ = -14, jp = breaks[0], jm, jump, leap, n, i;
    if (jy < jp || jy >= breaks[bl - 1]) throw new Error("Jalali year out of range: " + jy);
    for (i = 1; i < bl; i += 1) {
      jm = breaks[i];
      jump = jm - jp;
      if (jy < jm) break;
      leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
      jp = jm;
    }
    n = jy - jp;
    leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
    var leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    var march = 20 + leapJ - leapG;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;
    return { leap: leap, gy: gy, march: march };
  }

  function g2d(gy, gm, gd) {
    var d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4)
      + div(153 * mod(gm + 9, 12) + 2, 5)
      + gd - 34840408;
    d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
    return d;
  }

  function d2g(jdn) {
    var j = 4 * jdn + 139361631;
    j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
    var i = div(mod(j, 1461), 4) * 5 + 308;
    var gd = div(mod(i, 153), 5) + 1;
    var gm = mod(div(i, 153), 12) + 1;
    var gx = div(gm, 10) + j - 183;
    return { gy: div(j, 1461), gm: gm, gd: gd };
  }

  function div(a, b) { return ~~(a / b); }
  function mod(a, b) { return a - ~~(a / b) * b; }

  function toJalaali(date) {
    var gy = date.getFullYear(), gm = date.getMonth() + 1, gd = date.getDate();
    var d = g2d(gy, gm, gd);
    var jy = gy - 621;
    var r = jalCal(jy);
    var jdn1f = g2d(gy, 3, r.march);
    var jd, jm, k;
    k = d - jdn1f;
    if (k >= 0) {
      if (k <= 185) {
        jm = 1 + div(k, 31);
        jd = mod(k, 31) + 1;
        return { jy: jy, jm: jm, jd: jd };
      } else { k -= 186; }
    } else {
      jy -= 1;
      k += 179;
      if (r.leap === 1) k += 1;
    }
    jm = 7 + div(k, 30);
    jd = mod(k, 30) + 1;
    return { jy: jy, jm: jm, jd: jd };
  }

  var MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
    "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
  var WEEKDAYS = ["یکشنبه", "دوشنبه", "سهشنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];

  function faDigits(x) { return String(x).replace(/[0-9]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹"[d]; }); }
  function p2(n) { return n < 10 ? "0" + n : "" + n; }

  function asDate(x) {
    if (x instanceof Date) return x;
    if (typeof x === "number") return new Date(x < 1e12 ? x * 1000 : x);
    if (typeof x === "string") { var d = new Date(x); return isNaN(d.getTime()) ? null : d; }
    return null;
  }

  var Jalali = {
    MONTHS: MONTHS,
    WEEKDAYS: WEEKDAYS,
    toFaDigits: faDigits,
    toJalaali: function (x) {
      var d = asDate(x);
      if (!d) return null;
      return toJalaali(d);
    },
    /* «۱۸/۱۰/۱۴۰۵» */
    dmy: function (x) {
      var j = this.toJalaali(x);
      if (!j) return "";
      return faDigits(j.jd + "/" + j.jm + "/" + j.jy);
    },
    /* «۱۸ دی ۱۴۰۵» */
    long: function (x) {
      var d = asDate(x);
      if (!d) return "";
      var j = toJalaali(d);
      return faDigits(j.jd + " " + MONTHS[j.jm - 1] + " " + j.jy);
    },
    /* «جمعه ۱۸ دی ۱۴۰۵» */
    weekday: function (x) {
      var d = asDate(x);
      if (!d) return "";
      return WEEKDAYS[d.getDay()] + " " + this.long(d);
    },
    /* «۱۸ دی ۱۴۰۵، ساعت ۱۴:۳۰» */
    longTime: function (x) {
      var d = asDate(x);
      if (!d) return "";
      return this.long(d) + "، ساعت " + faDigits(p2(d.getHours()) + ":" + p2(d.getMinutes()));
    },
    /* «۱۴:۳۰» */
    time: function (x) {
      var d = asDate(x);
      if (!d) return "";
      return faDigits(p2(d.getHours()) + ":" + p2(d.getMinutes()));
    },
    /* «۲ ساعت پیش» / «۳ روز پیش» / «همین حالا» */
    rel: function (x) {
      var d = asDate(x);
      if (!d) return "";
      var diff = (Date.now() - d.getTime()) / 1000;
      if (!isFinite(diff)) return "";
      if (diff < 0) diff = 0;
      if (diff < 60) return "همین حالا";
      if (diff < 3600) return faDigits(Math.floor(diff / 60)) + " دقیقه پیش";
      if (diff < 86400) return faDigits(Math.floor(diff / 3600)) + " ساعت پیش";
      if (diff < 2592000) return faDigits(Math.floor(diff / 86400)) + " روز پیش";
      return this.long(d);
    },
    /* فاصلهٔ تا آینده: «۳ روز و ۴ ساعت» */
    until: function (x) {
      var d = asDate(x);
      if (!d) return "";
      var diff = (d.getTime() - Date.now()) / 1000;
      if (!isFinite(diff)) return "";
      if (diff <= 0) return "همین حالا";
      var dd = Math.floor(diff / 86400), hh = Math.floor((diff % 86400) / 3600), mm = Math.floor((diff % 3600) / 60);
      if (dd > 0) return faDigits(dd) + " روز و " + faDigits(hh) + " ساعت";
      if (hh > 0) return faDigits(hh) + " ساعت و " + faDigits(mm) + " دقیقه";
      return faDigits(Math.max(mm, 1)) + " دقیقه";
    }
  };
  window.Jalali = Jalali;
})();
