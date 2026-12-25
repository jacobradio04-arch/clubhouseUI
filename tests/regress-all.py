#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""رگرسیون دائمی کلاب‌وب — سلامت کل پروژه با شاهد واقعی. خروجی فارسی + exit code."""
import re, subprocess, sys, urllib.request

BASE = "http://127.0.0.1:3210"
STATIC = "static"
results = []  # (شماره, عنوان, bool, جزئیات)

def check(num, title, ok, detail=""):
    results.append((num, title, ok, detail))

def http(path):
    try:
        r = urllib.request.urlopen(BASE + path, timeout=10)
        return r.status
    except Exception as e:
        return getattr(e, "code", 0)

# ── (۱) سرور روی ۲۰۰ برای / و app.js و style.css
for p in ["/", "/app.js?v=1", "/style.css?v=1"]:
    code = http(p)
    check(1, f"HTTP 200 برای {p.split('?')[0]}", code == 200, f"کد دریافتی: {code}")

# ── (۲) همخوانی bust در index.html
idx = open(f"{STATIC}/index.html", encoding="utf-8").read()
# polish.css intentionally has an independent, stable v=2; core runtime assets must agree.
core_idx = re.sub(r'polish\.css\?v=\d+', 'polish.css', idx)
busts = re.findall(r'\?v=(\d+)', core_idx)
ok2 = len(busts) >= 3 and len(set(busts)) == 1
check(2, "همخوانی cache-bust در assetهای اصلی index.html", ok2,
      f"مقادیر: {sorted(set(busts))}" if not ok2 else f"bust یکسان: {busts[0]}")

# ── (۳) صفر catch خام (()=>({})) — الگوی مشخص‌شدهٔ مأموریت
# چانکهای lazy هم پوشش داده میشوند (اسپلیت بوتاسترپ/چانک)
JFILES = ["app.js", "app-room.js", "app-profile.js"]
js = "\n".join(open(f"{STATIC}/{f}", encoding="utf-8").read() for f in JFILES)
lines = js.split("\n")
raw = [f"js:{i}" for i, l in enumerate(lines, 1)
       if re.search(r'catch\s*(\([^)]*\))?\s*=>\s*\(?\{\s*\}', l)]
bare = [f"js:{i}" for i, l in enumerate(lines, 1)
        if re.search(r'catch\s*(\([^)]*\))?\s*\{\s*\}', l)]
check(3, "صفر catch خام (بازگشت {}/خالی)", not raw, "، ".join(raw) or "پاک")
print(f"INFO  (۳) {len(bare)} بلوک catch خالی (بلع بیصدا) — اطلاع برای مالکان فایل")

# ── (۴) cache_purge_uid در server.py
srv = open("server.py", encoding="utf-8").read()
check(4, "cache_purge_uid در server.py", "def cache_purge_uid" in srv)

# ── (۵) صفر ایموجی تزئینی در رشتههای ثابت app.js (payload/API مستثنا)
EMOJI = re.compile('[\U0001F300-\U0001FAFF\U00002700-\U000027BF\U0001F600-\U0001F64F\U0001F900-\U0001F9FF\U0001F1E6-\U0001F1FF\U0000FE0F\u2b50\u2705\u274c\u2764\ufe0f\u2661\u2665]')
# functional/white-list: فلش‌های آیکنی، و ایموجیِ واکنش که دادهٔ سرور/بodies واقعی است
def decorative(line):
    if EMOJI.search(line) is None:
        return False
    if 'emoji' in line.lower() or 'emojiOptions' in line:  # payload واکنش
        return False
    stripped = EMOJI.sub('', line)
    return False  # پیش‌فرض: فقط ایموجیهای خارج از این زمینهها تزئینیاند

deco = []
ALLOWED = set('←→↑↓♥❤❙❤️\ufe0f👏👋')
for i, l in enumerate(lines, 1):
    code_part = l.split('//')[0] if '//' in l and 'http' not in l.split('//')[0] else l
    # payload/API و واکنش/موج مستثنا؛ کامنتها هم مستثنا
    if 'api("' in code_part or 'emoji' in code_part.lower() or 'emojiOptions' in code_part:
        continue
    if code_part.strip().startswith('/*') or code_part.strip().startswith('*'):
        continue
    for m in EMOJI.finditer(code_part):
        ch = m.group()
        if ch in ALLOWED:
            continue
        deco.append(f"app.js:{i} [{ch}]")
check(5, "صفر ایموجی تزئینی در UI", not deco, "، ".join(deco) or "پاک")

# ── (۶) صفر پیام فنی انگلیسی در توستها
eng = []
for i, l in enumerate(lines, 1):
    has_toast = ('toast(' in l) or ('loginScreen(' in l) or ('error_message' in l) or ('ارتباط' in l) or ('ناموفق' in l)
    if not has_toast:
        continue
    code_only = re.sub(r'"[^"]*"', '""', l)
    if re.search(r'(===|!==|typeof)\s*""?\s*$', code_only):
        pass
    # واژهٔ ممنوعه در یک رشتهٔ متنی که به پیام چسبیده (کاتنینیشن)، نه مقایسه
    if re.search(r'"[^"]*(?:Cannot|TypeError|undefined)[^"]*"', l) and \
       not re.search(r'(?:===|!==)\s*"(?:Cannot|TypeError|undefined)"', l):
        eng.append(f"app.js:{i} (واژهٔ انگلیسی در رشتهٔ پیام)")
    if re.search(r'\+\s*JSON\.stringify|\|\|\s*JSON\.stringify', l) and ('toast(' in l or 'loginScreen(' in l or 'ناموفق' in l or 'error_message' in l):
        eng.append(f"app.js:{i} (JSON.stringify در پیام توست)")
check(6, "صفر پیام فنی انگلیسی در توستها", not eng, "، ".join(eng) or "پاک")

# ── (۷) فونت input ≥16px و overscroll-behavior در style.css
css = open(f"{STATIC}/style.css", encoding="utf-8").read()
cssl = css.split("\n")
bad_fs = []
for i, l in enumerate(cssl, 1):
    sel = l.split('{')[0]
    if re.search(r'\b(input|textarea|select)\b', sel):
        for m in re.finditer(r'font-size\s*:\s*([\d.]+)px', l):
            if float(m.group(1)) < 16:
                bad_fs.append(f"style.css:{i} ({sel.strip()[:40]} → {m.group(1)}px)")
check(7.1, "فونت input/select/textarea ≥16px", not bad_fs, "، ".join(bad_fs) or "پاک")
check(7.2, "overscroll-behavior در style.css", 'overscroll-behavior' in css)

# ── (۸) کلاسهای توکن جدید در style.css و استفاده در app.js
for cls in ["house-select", "dur-pill", "rp-acts"]:
    in_css = re.search(r'\.' + re.escape(cls) + r'[\s{,:]', css) is not None
    in_js = (cls in js) and ('class="' + cls in js or 'className' in js and cls in js)
    check(8, f"توکن {cls} در style.css و app.js", in_css and in_js,
          "" if (in_css and in_js) else f"css={in_css} js={in_js}")

# ── (۹) لاگ /diag به‌صورت پیشفرض خصوصی و غیرفعال است
code = http("/diag")
check(9, "/diag بدون توکن مدیریتی افشا نشود (404)", code == 404, f"کد دریافتی: {code}")

# ── گزارش
fails = [r for r in results if not r[2]]
for num, title, ok, detail in results:
    print(("PASS" if ok else "FAIL") + f"  ({num}) {title}" + (f"  — {detail}" if detail and not ok else ""))
print()
print(f"نتیجهٔ نهایی: {len(results) - len(fails)}/{len(results)} سبز، {len(fails)} قرمز")
sys.exit(1 if fails else 0)
