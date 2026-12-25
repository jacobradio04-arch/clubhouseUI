# -*- coding: utf-8 -*-
"""auth — بستر مستقل تأیید ایمیل و احراز هویت مرحلهای کلاب‌وب.

ماژول مستقل از پراکسی کلابهاوس: endpointهای /auth/* را سرور (server.py) به
handle() میسپارد. افزودن قابلیت آینده (بازیابی رمز، دو-مرحلهای، ثبتنام با
تلفن) فقط یعنی افزودن روتر جدید در ROUTES — چیزی در server.py تغییر نمیکند.

ذخیرهٔ کدها: auth-codes.json در مسیر runtime و خارج از کنترل نسخه (JSON ساده،
با lock). SMTP: اگر فایل email.env کنار server.py باشد (SMTP_HOST/SMTP_PORT/
SMTP_USER/SMTP_PASS/SMTP_FROM) ایمیل واقعی ارسال می‌شود؛ بدون پیکربندی SMTP
ارسال کد fail-closed است و کد تأیید نه در لاگ و نه در مخزن ذخیره نمی‌شود.
"""
import json, os, re, secrets, smtplib, threading, time
from email.message import EmailMessage

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # ریشهٔ ریپو ch-web
STORE_PATH = os.path.join(HERE, "auth-codes.json")
ENV_PATH = os.path.join(HERE, "email.env")

CODE_TTL = 600          # انقضای کد: ۱۰ دقیقه
RESEND_AFTER = 60       # فاصلهٔ ارسال مجدد: ۶۰ ثانیه
MAX_SEND_PER_HOUR = 5   # سقف ارسال کد در ساعت برای هر ایمیل
MAX_VERIFY_TRIES = 5    # سقف تلاش تأیید هر کد
EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$")
STORE_LOCK = threading.Lock()
SERVER_DOWN_MSG = "ورود موقتاً در دسترس نیست"

# ── تبدیل ارقام فارسی/عربی ↔ لاتین در مرز API (هر ورودی کاربر نرمال میشود) ──
_FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹"
_AR_DIGITS = "٠١٢٣٤٥٦٧٨٩"

def _fa2en(s):
    """ارقام فارسی/عربی → لاتین؛ در مرز API روی هر ورودی عددی اعمال میشود."""
    s = str(s or "")
    for i, ch in enumerate(_FA_DIGITS):
        s = s.replace(ch, str(i))
    for i, ch in enumerate(_AR_DIGITS):
        s = s.replace(ch, str(i))
    return s

def _norm_phone(cc, num):
    """کد کشور و شماره را نرمال میکند: بدون + ، بدون صفر آغازین. خروجی (cc, num) یا None."""
    cc = _fa2en(cc).strip().lstrip("+").lstrip("0") or "98"
    num = _fa2en(num).strip().replace(" ", "").replace("-", "")
    num = num.lstrip("0")
    if not (cc.isdigit() and 1 <= len(cc) <= 4):
        return None
    if not (num.isdigit() and 4 <= len(num) <= 14):
        return None
    return cc, num

def _load_env():
    """فایل email.env خارج از کد؛ کلیدها فقط همینجا خوانده میشوند."""
    out = {}
    try:
        with open(ENV_PATH, encoding="utf-8") as f:
            for ln in f:
                ln = ln.strip()
                if not ln or ln.startswith("#") or "=" not in ln: continue
                k, v = ln.split("=", 1)
                out[k.strip()] = v.strip()
    except OSError:
        pass
    out.setdefault("SMTP_PORT", "587")
    return out

def _load_store():
    try:
        with open(STORE_PATH, encoding="utf-8") as f:
            d = json.load(f)
        return d if isinstance(d, dict) else {}
    except (OSError, ValueError):
        return {}

def _save_store(d):
    tmp = STORE_PATH + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(json.dumps(d, ensure_ascii=False))
    os.replace(tmp, STORE_PATH)

def _prune(d, now):
    """پاکسازی منقضیها و رکوردهای ارسال قدیمی (فراخوانی داخل lock)."""
    for em in list(d.keys()):
        rec = d[em]
        if rec.get("code_exp", 0) and rec["code_exp"] < now:
            rec.pop("code", None); rec.pop("code_exp", None); rec.pop("tries", None)
        rec["sends"] = [t for t in rec.get("sends", []) if now - t < 3600]
        if not rec.get("code") and not rec.get("sends") and rec.get("verified") is None:
            del d[em]
        elif not rec.get("sends") and "verified" not in rec and not rec.get("code"):
            del d[em]

def _smtp_send(to, code):
    env = _load_env()
    host, user, pw = env.get("SMTP_HOST", ""), env.get("SMTP_USER", ""), env.get("SMTP_PASS", "")
    if not (host and user and pw):
        return False  # حالت تست — کد در لاگ سرور ثبت میشود
    msg = EmailMessage()
    msg["Subject"] = "کد تأیید کلاب‌وب"
    msg["From"] = env.get("SMTP_FROM", user)
    msg["To"] = to
    msg.set_content(f"کد تأیید ورود به کلاب‌وب:\n\n{code}\n\nاین کد تا ۱۰ دقیقه معتبر است.")
    try:
        with smtplib.SMTP(host, int(env.get("SMTP_PORT", "587")), timeout=20) as s:
            s.starttls()
            s.login(user, pw)
            s.send_message(msg)
        return True
    except Exception:
        return False

def _resp(status, payload):
    return status, payload

def _find(email):
    """ایمیل را نرمال کن و رکوردش را برگردان — تطبیق بدون حس به حروف."""
    return email.strip().lower()

def _code_send(email, now, log):
    with STORE_LOCK:
        d = _load_store()
        _prune(d, now)
        rec = d.setdefault(email, {})
        if len(rec.get("sends", [])) >= MAX_SEND_PER_HOUR:
            return _resp(429, {"success": False, "error_message": "تعداد کدهای ارسالی زیاد است — یک ساعت دیگر امتحان کن"})
        if rec.get("last_send", 0) and now - rec["last_send"] < RESEND_AFTER:
            wait = int(RESEND_AFTER - (now - rec["last_send"]))
            return _resp(429, {"success": False, "error_message": f"کد تازه {wait} ثانیه دیگر قابل ارسال است", "wait": wait})
        code = f"{secrets.randbelow(1000000):06d}"
        rec["code"], rec["code_exp"], rec["tries"] = code, now + CODE_TTL, 0
        rec.setdefault("sends", []).append(now)
        rec["last_send"] = now
        _save_store(d)
    sent = _smtp_send(email, code)
    if not sent:
        # Fail closed: never report a successful OTP send when no delivery channel exists.
        with STORE_LOCK:
            d = _load_store()
            rec = d.get(email, {})
            rec.pop("code", None)
            rec.pop("code_exp", None)
            rec.pop("tries", None)
            _save_store(d)
        log("ارسال کد تأیید ناموفق بود؛ سرویس ایمیل پیکربندی نشده یا در دسترس نیست")
        return _resp(503, {"success": False, "error_message": "ارسال کد تأیید فعلاً در دسترس نیست"})
    return _resp(200, {"success": True, "resend_after": RESEND_AFTER, "test_mode": False})

def _code_verify(email, code, now):
    code = str(code or "").strip()
    with STORE_LOCK:
        d = _load_store()
        _prune(d, now)
        rec = d.get(email, {})
        if not rec.get("code") or rec.get("code_exp", 0) < now:
            return _resp(400, {"success": False, "error_message": "کد منقضی شده است — کد جدید بگیر"})
        if rec["tries"] >= MAX_VERIFY_TRIES:
            rec.pop("code", None); rec.pop("code_exp", None)
            _save_store(d)
            return _resp(429, {"success": False, "error_message": "تلاشهای نادرست زیاد بود — کد جدید بگیر"})
        if code != rec["code"]:
            rec["tries"] = rec.get("tries", 0) + 1
            _save_store(d)
            left = MAX_VERIFY_TRIES - rec["tries"]
            return _resp(400, {"success": False, "error_message": "کد نادرست است" + (f" — {left} تلاش باقی مانده" if left > 0 else "")})
        rec.pop("code", None); rec.pop("code_exp", None); rec.pop("tries", None)
        rec["verified"] = True
        rec["verified_at"] = now
        _save_store(d)
    return _resp(200, {"success": True, "verified": True, "email": email})

def handle(path, body, log):
    """نقطهٔ ورود endpointهای /auth/* — هر روتر یک کلید در ROUTES.

    هر خطای غیرمنتظرهٔ سرور به پیام فارسی ثابت برمیگردد؛ هرگز JSON خام یا
    stacktrace به کاربر نمیرسد.
    """
    try:
        return _route(path, body if isinstance(body, dict) else {}, log)
    except Exception as e:
        log(f"auth خطای داخلی {path}: {type(e).__name__}: {e}")
        return _resp(500, {"success": False, "error_message": SERVER_DOWN_MSG})

def _route(path, body, log):
    action = path.split("?")[0].strip("/").replace("auth/", "", 1)
    # مرز API: ارقام فارسی هر فیلد عددی به لاتین تبدیل میشود
    if action == "request-code":
        ident, err = _identity(body)
        if err:
            return err
        return _code_send(ident, time.time(), log)
    if action == "verify":
        ident, err = _identity(body)
        if err:
            return err
        code = _fa2en(str(body.get("code") or "")).strip()
        if not code:
            return _resp(400, {"success": False, "error_message": "کد ۶ رقمی را کامل وارد کن"})
        return _code_verify(ident, code, time.time())
    if action == "status":
        ident, err = _identity(body)
        if err:
            return err
        now = time.time()
        rec = _load_store().get(ident, {})
        return _resp(200, {"success": True, "verified": rec.get("verified") is True and rec.get("code") is None})
    return _resp(404, {"success": False, "error_message": "این مسیر auth در دسترس نیست"})

def _identity(body):
    """شناسهٔ ورود: شمارهٔ تلفن (country_code + phone) یا ایمیل — نرمالشده.

    خروجی (شناسهٔ کلید فروشگاه, None) یا (None, پاسخ خطای فارسی).
    """
    phone = str(body.get("phone") or "").strip()
    cc = str(body.get("country_code") or body.get("cc") or "98")
    if phone:
        norm = _norm_phone(cc, phone)
        if not norm:
            return None, _resp(400, {"success": False, "error_message": "شمارهٔ موبایل معتبر نیست"})
        return f"phone:{norm[0]}{norm[1]}", None
    email = _find(str(body.get("email") or ""))
    if not EMAIL_RE.match(email):
        return None, _resp(400, {"success": False, "error_message": "ایمیل یا شمارهٔ موبایل معتبر نیست"})
    return email, None

# ── نقشهٔ روترها برای فیبلهای بعدی (سند: /workspace/auth-architecture.md) ──
ROUTES = {
    "request-code": "ارسال کد تأیید ۶ رقمی به ایمیل یا شماره (بدنه: {email} یا {country_code, phone})",
    "verify": "تأیید کد (بدنه: {email, code} یا {country_code, phone, code})",
    "status": "پرسوجوی وضعیت تأیید (بدنه: {email} یا {country_code, phone})",
}

# ── فرم ورود مینیمال (فقط HTML/JS همین بخش) — server.py آن را از render_login_form() سرو میکند ──
_LOGIN_HTML = """<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ورود به کلاب‌وب</title>
<style>
body{font-family:-apple-system,Vazirmatn,sans-serif;background:#0b0b0f;color:#eee;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0}
.card{background:#17171d;border-radius:18px;padding:28px;width:min(340px,90vw)}
h1{font-size:19px;margin:0 0 18px}
.row{display:flex;gap:8px;margin-bottom:12px}
input{background:#23232b;border:1px solid #33333d;border-radius:12px;color:#eee;padding:12px;font-size:16px;width:100%;box-sizing:border-box}
#cc{max-width:84px;text-align:center}
button{width:100%;padding:13px;border:0;border-radius:14px;background:#0a84ff;color:#fff;font-size:16px;margin-top:6px}
#msg{min-height:20px;font-size:14px;color:#ff6b6b;margin-top:10px}
</style></head><body><div class="card">
<h1>ورود به کلاب‌وب</h1>
<form id="f">
<div class="row">
<input id="cc" inputmode="numeric" value="98" placeholder="۹۸">
<input id="phone" inputmode="tel" placeholder="شمارهٔ موبایل بدون صفر اول">
</div>
<input id="code" inputmode="numeric" placeholder="کد ۶ رقمی" style="display:none">
<button id="btn">دریافت کد</button>
</form><div id="msg"></div></div>
<script>
/* تبدیل ارقام فارسی/عربی → لاتین در مرز UI (قبل از ارسال) */
function fa2en(s){return String(s||'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));}
const $=id=>document.getElementById(id);
const msg=t=>{$('msg').textContent=t||'';};
/* گارد ۴۰۱: هر پاسخ ۴۰۱ یعنی نشست مرده — توکن پاک و برگشت تمیز به همین صفحهٔ ورود */
function auth401(){try{localStorage.removeItem('ch_token');sessionStorage.removeItem('ch_token');}catch(e){}
  if(!location.pathname.endsWith('/login')&&!location.pathname.endsWith('/auth/login'))location.assign('/login');}
async function post(ep,body){const r=await fetch('/auth/'+ep,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(r.status===401){auth401();return{success:false,error_message:'نشست منقضی شد — دوباره وارد شو'};}
 try{return await r.json();}catch(e){return{success:false,error_message:'ورود موقتاً در دسترس نیست'};}}
let ident=null,stage='request';
$('f').addEventListener('submit',async ev=>{ev.preventDefault();msg('');
 const cc=fa2en($('cc').value).replace(/^\\++|^0+/,'')||'98';
 const phone=fa2en($('phone').value).replace(/^0+/,'').replace(/[\\s-]/g,'');
 if(stage==='request'){
   const r=await post('request-code',{country_code:cc,phone:phone});
   if(!r.success)return msg(r.error_message||'ورود موقتاً در دسترس نیست');
   ident={country_code:cc,phone:phone};stage='verify';
   $('code').style.display='block';$('phone').disabled=true;$('cc').disabled=true;
   $('btn').textContent='تأیید کد';msg('کد ارسال شد — ۶ رقمی را وارد کن');
 }else{
   const code=fa2en($('code').value).trim();
   if(!/^\\d{6}$/.test(code))return msg('کد ۶ رقمی را کامل وارد کن');
   const r=await post('verify',Object.assign({},ident,{code:code}));
   if(!r.success)return msg(r.error_message||'ورود موقتاً در دسترس نیست');
   msg('ورود موفق — در حال بازگشت…');
   try{localStorage.setItem('ch_login_verified','1');}catch(e){}
   setTimeout(()=>location.assign('/'),900);
 }});
</script></body></html>"""

def render_login_form():
    """HTML فرم ورود را برمیگرداند — server.py با Content-Type: text/html سروشکند."""
    return _LOGIN_HTML
