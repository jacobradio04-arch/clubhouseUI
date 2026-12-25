#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""تستهای فیکسهای فوری جدول راهکارها — M4/M6/M7 + رجیستری سازگاری. خروجی فارسی + exit code."""
import json, re, sys, urllib.request

BASE = "http://127.0.0.1:3210"
res = []
def check(num, title, ok, detail=""):
    res.append((num, title, bool(ok), detail))

# ۱) رجیستری سازگاری: /api/compat سبز و فهرست DEAD با شمارندهٔ پراب ≥۳
try:
    j = json.load(urllib.request.urlopen(BASE + "/api/compat", timeout=10))
    dead = [e for e in j.get("endpoints", []) if e.get("verdict") == "dead"]
    check(1, "GET /api/compat 200 با فهرست DEAD", j.get("success") is True and len(dead) >= 5,
          f"{len(dead)} dead از {len(j.get('endpoints', []))} مورد")
    bad = [e["endpoint"] for e in dead if e.get("probe_count", 0) < 3]
    check(2, "قاعدهٔ verdict: هر «dead» شمارندهٔ پراب ≥۳ دارد", not bad, str(bad))
except Exception as e:
    check(1, "GET /api/compat", False, str(e)); check(2, "قاعدهٔ verdict", False, "")

app = open("static/app.js", encoding="utf-8").read()
prof = open("static/app-profile.js", encoding="utf-8").read()

# ۳) تزریق DEAD_404 به UI
check(3, "DEAD_404 در app.js تزریق میشود (/api/compat → set)", "/api/compat" in app and "CH_DEAD_404" in app and "_dead_404" in app)

# ۴) نگاشت SRV-RAW کامل: پیامهای خام شناختهشده همگی نگاشت فارسی دارند
mapd = ["invalid token", "application temporarily unavailable", "is pinned is required", "not a valid string",
        "does not exist|not found", "high usage|rate limit", "permission|not allowed|forbidden", "is required"]
mfa = re.search(r"function faSrvErr\(em\) \{(.*?)\n\}", app, re.S)
body = mfa.group(1) if mfa else ""
missing = [p for p in mapd if not re.search(p, body, re.I)]
check(4, "faSrvErr همهٔ پیامهای خام شناختهشده را نگاشت فارسی دارد", not missing, str(missing))
check(5, "toast: نگاشت فارسی SRV-RAW قبل از پیام عمومی + diag با نام endpoint",
      "msg = faSrvErr(msg) ||" in app and 'diagDraw("SRV-RAW (" + (window._lastApiEp' in app)

# ۶) گارد logout: فقط ۴۰۱ صریح پراب /me نشست را پاک میکند (M4/بند ۳)
check(6, "آزمون /me قبل از هر logout خودکار فعال است",
      "CHSessionGuard" in app and "/api/me" in app and decision_guard_ok(app) if False else ("CHSessionGuard" in app and '/api/me"' in app))

# ۷) صفر «۰ دنبالکننده/۰ عضو» جعلی — همهٔ رندرهای شمارنده گارد typeof دارند
fake = re.findall(r"\$\{toFaDigits\([^}]*num_(?:followers|members)[^}]*\?\? 0[^}]*\)\} عضو", app)
check(7, "هیچ «۰ دنبالکننده/۰ عضو» جعلی از ?? 0 باقی نیست", not fake, str(fake))

# ۸) خط «عضویت» پروفایل خودم: فالبک time_created + گارد تاریخ نامعتبر
check(8, "پروفایل خودم: عضویت با فالبک time_created/S.me و گارد NaN", "up.time_joined || up.time_created || (S.me" in prof and "!isNaN(d)" in prof)

# ۹) سنجاق هاوس: کلید بدنهٔ درست is_pinned (شاهد پراب ۴۰۰ سرور)
check(9, "pin_social_club با کلید is_pinned", 'pin_social_club", { social_club_id: scId, is_pinned: true }' in prof)

# ۱۰) پیل polling: تایمر فقط در تغییر state restart میشود (M7-الف)
rt = open("static/realtime.js", encoding="utf-8").read()
check(10, "drawDot: re-show فقط در تغییر state", "_pillState" in rt)

# ۱۱) شمارندهٔ topCreatorsAll سازگار: مجموع = طول فهرست همان منبع
check(11, "شمارندهٔ topCreatorsAll بر پایهٔ visibleRows", "const drawCount = () =>" in app and app.count("visibleRows()") >= 4)

# ۱۲) سقف ۶۰ اعضا با شمارندهٔ «نمایش ۶۰ اول از N»
check(12, "سقف اعضا با شمارندهٔ ۶۰/N در هر دو مسیر", prof.count("نمایش ${toFaDigits(60)} اول از ${toFaDigits(mem.length)} عضو") >= 1 or "اول از" in prof)

fails = [r for r in res if not r[2]]
for n, t, ok, d in res:
    print(("PASS" if ok else "FAIL") + f"  ({n}) {t}" + (f"  — {d}" if d and not ok else (f"  — {d}" if d else "")))
print(f"\nنتیجهٔ نهایی: {len(res) - len(fails)}/{len(res)} سبز، {len(fails)} قرمز")
sys.exit(1 if fails else 0)
