#!/usr/bin/env python3
"""ch-web — وب‌اپ کلاب‌وب: پراکسی clubhouseapi با هدرهای CH-* + سرو استاتیک."""
import json, gzip, hashlib, http.server, socketserver, urllib.request, urllib.parse as up, os, threading, time, re
import sys
import zlib
import uuid
import fcntl  # قفل فایل صف آرشیو
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import auth.auth as authmod
import stt_service
import stt_live
from upstream_compat import classify_http_status, classify_network_error
import dossier  # کارنامهٔ کاربر (فایبل): آرشیو حضور/میک/کامنت/ریپلی — فقطافزودنی
dossier.start_tap()  # تپ فعال هر ۶۰ ثانیه — فقط با CH_DOSSIER_TAP=1 روشن میشود

UP = os.environ.get("CH_UPSTREAM", "https://www.clubhouseapi.com/api/")  # additive: تهران با CH_UPSTREAM مسیر لبهٔ کلادفلر میگیرد
STATIC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
LOG = []

# Hard limits for inbound and upstream payloads.
MAX_JSON_BODY = 1024 * 1024
MAX_UPLOAD_BODY = 25 * 1024 * 1024
MAX_PROXY_RESPONSE = 4 * 1024 * 1024
MAX_IMAGE_RESPONSE = 8 * 1024 * 1024
MAX_REPLAY_RESPONSE = 32 * 1024 * 1024
MAX_RPDL_BODY = 512 * 1024 * 1024  # بدنهٔ حداکثر ریمکس دانلود ریپلی (TS چسبیده)

def _read_limited(stream, length, limit):
    if length < 0 or length > limit:
        raise ValueError('request body too large')
    data = stream.read(length) if length else b''
    if len(data) != length:
        raise ValueError('incomplete request body')
    return data

def _response_read_limited(response, limit):
    data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError('upstream response too large')
    return data

def _gzip_decompress_limited(data, limit):
    """Decompress one gzip member without allowing an oversized expanded body."""
    decoder = zlib.decompressobj(16 + zlib.MAX_WBITS)
    output = decoder.decompress(data, limit + 1)
    if len(output) > limit or decoder.unconsumed_tail:
        raise ValueError('decompressed upstream response too large')
    tail = decoder.flush()
    if len(output) + len(tail) > limit:
        raise ValueError('decompressed upstream response too large')
    if not decoder.eof:
        raise ValueError('incomplete gzip response')
    return output + tail

# ── DeviceId per-account (فیکس سیگنال تشخیص انبوهلاگین — tests/rea-clubhouse/07) ──
# در دکامپ (06 بند ۴) هیچ fingerprint سختافزاری وجود ندارد؛ تنها ردیاب دستگاهِ ارسالی،
# هدر CH-DeviceId است (UUID تصادفی ماندگار per-install). وباپ قبلاً آن را per-browser
# میفرستد (+ یک fallback هاردکد مشترک) پس همهٔ اکانتهای یک مرورگر با یک DeviceId
# دیده میشوند — دقیقاً سیگنال «همه از یک سیستم». فیکس امن (بدون جعل هویت واقعی):
# هر uid یک UUID تصادفی ماندگار خودش (ch-devices.json)؛ pre-auth → مقدار کلاینت یا UUID تازه.
DEVICES_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ch-devices.json")
_DEV_LOCK = threading.Lock()
try:
    with open(DEVICES_PATH) as _f: _DEVICES = json.load(_f)
except Exception:
    _DEVICES = {}

def _save_devices():
    try:
        tmp = DEVICES_PATH + ".tmp"
        with open(tmp, "w") as _f: _f.write(json.dumps(_DEVICES, indent=1))
        os.replace(tmp, DEVICES_PATH)
    except Exception as e:
        diag(f"devices save fail: {e}")

def ch_device_for(uid, client_did):
    """UUID ماندگار per-uid برای درخواستهای authed؛ pre-auth → مقدار کلاینت یا UUID تازهٔ هر درخواست."""
    u = str(uid or "").strip()
    if not u or u == "<0>" or not u.isdigit():
        return (client_did or "").strip() or str(uuid.uuid4()).upper()
    with _DEV_LOCK:
        d = _DEVICES.get(u)
        if not d:
            d = str(uuid.uuid4()).upper()
            _DEVICES[u] = d
            _save_devices()
        return d

_SESSIONS = {}  # CH-Session-Id per-uid — هر restart سرور تازه میشود (الگوی نشست اپ)
# ── دستهٔ ۲ اتاق (fible-room-games، پورت ۴۵۳۱): پروفایلینگ شنونده + بازی محلی + جنگ/مچآپ ──
# همهٔ اینها سرویس «خودی» هستند — هیچ endpoint معتبری برایشان در APK (کلابهاوس ۰.۱.۸) نیست:
# رشتههای دیکامپ APK (apk-work/analysis.json + api-code-only.txt) هیچ trivia/game/audience
# endpoint ندارد؛ پس بازی و جنگ کاملاً محلی ساخته میشوند و فقط از snapshotهای واقعی
# get_channel (که خود پراکسی از upstream میگیرد) تغذیه میشوند — هیچ وضعیتی جعل نمیشود.
def _rm_dir(ch): return os.path.join(os.path.dirname(os.path.abspath(__file__)), "stt-live", ch)

def _rm_load(ch, name, default):
    try:
        with open(os.path.join(_rm_dir(ch), name), encoding="utf-8") as f: return json.load(f)
    except Exception: return default

def _rm_save(ch, name, data):
    try:
        d = _rm_dir(ch); os.makedirs(d, exist_ok=True)
        tmp = os.path.join(d, name + ".tmp")
        with open(tmp, "w", encoding="utf-8") as f: json.dump(data, f, ensure_ascii=False)
        os.replace(tmp, os.path.join(d, name))
    except Exception as e: diag("rm save " + ch + "/" + name + " → " + str(e)[:120])

def prof_record(ch, users):
    """پروفایلینگ شنوندهها از snapshot واقعی get_channel — هر snapshot یک تیک زمانی است.
    seconds = جمع فاصلهٔ snapshotهای متوالی (گپ ≤۹۰s یعنی حضور پیوسته)؛
    گپ بزرگتر یعنی خروج/ورود مجدد → joins+1. اولین دیدهشدن first ثبت میشود."""
    if not re.match(r"^[A-Za-z0-9]{5,32}$", ch) or not isinstance(users, list): return
    now = int(time.time())
    prof = _rm_load(ch, "profile.json", {"uids": {}})
    uids = prof.setdefault("uids", {})
    for u in users:
        if not isinstance(u, dict): continue
        uid = str(u.get("user_id") or "")
        if not uid.isdigit(): continue
        rec = uids.get(uid)
        if not rec:
            rec = {"name": u.get("name") or u.get("username") or "", "first": now,
                   "last": now, "seconds": 0, "joins": 1, "seen": now}
            uids[uid] = rec
            continue
        if u.get("name") and not rec.get("name"): rec["name"] = u.get("name")
        prev = rec.get("seen") or 0
        if now - prev <= 90:
            rec["seconds"] = rec.get("seconds", 0) + min(now - prev, 90)
        else:
            rec["joins"] = rec.get("joins", 1) + 1
        rec["seen"] = rec["last"] = now
    _rm_save(ch, "profile.json", prof)

def prof_stats(ch):
    prof = _rm_load(ch, "profile.json", {"uids": {}})
    out = []
    for uid, r in prof.get("uids", {}).items():
        out.append({"uid": uid, "name": r.get("name") or "", "seconds": r.get("seconds", 0),
                    "joins": r.get("joins", 1), "first": r.get("first", 0), "last": r.get("last", 0)})
    out.sort(key=lambda x: (-x["seconds"], -x["joins"]))
    return out

# بانک سوال بازی محلی اتاق — فارسی عمومی؛ هیچ دادهٔ بیرونی صدا زده نمیشود
GAME_QUESTIONS = [
    {"q": "بزرگترین سیارهٔ منظومهٔ شمسی کدام است؟", "c": ["زمین", "مشتری", "زحل", "نپتون"], "a": 1},
    {"q": "شاهنامه چند بیت دارد؟", "c": ["حدود ۵۰ هزار", "حدود ۱۰ هزار", "حدود ۲۰ هزار", "حدود ۳۰ هزار"], "a": 0},
    {"q": "پایتخت ترکیه کدام شهر است؟", "c": ["استانبول", "ازمییر", "آنکارا", "آنتیالیا"], "a": 2},
    {"q": "کدام عنصر با نماد Fe شناخته میشود؟", "c": ["طلا", "نقره", "مس", "آهن"], "a": 3},
    {"q": "طولانیترین رود جهان کدام است؟", "c": ["آمازون", "نیل", "یانگتسه", "میسیسیپی"], "a": 1},
    {"q": "کدام عدد اول است؟", "c": ["۲۱", "۲۷", "۲۹", "۳۳"], "a": 2},
    {"q": "مولف دیوان حافظ کیست؟", "c": ["حافظ", "سعدی", "مولانا", "خیام"], "a": 0},
    {"q": "اوزون لایهٔ کدام گاز است؟", "c": ["O₂", "O₃", "CO₂", "N₂"], "a": 1},
    {"q": "دریای مازندران به کدام دریا معروف است؟", "c": ["خزر", "سیاه", "عمان", "سرخ"], "a": 0},
    {"q": "سریعترین حیوان خشکی کدام است؟", "c": ["شیر", "آهو", "یوزپلنگ", "اسب"], "a": 2},
    {"q": "کدام کشور پرجمعیتترین کشور جهان است؟", "c": ["چین", "هند", "آمریکا", "اندونزی"], "a": 1},
    {"q": "مولد برق چه انرژیای را به برق تبدیل میکند؟", "c": ["شیمیایی", "مکانیکی", "هستهای", "نوری"], "a": 1},
    {"q": "برج ایفل در کدام شهر است؟", "c": ["لندن", "بروکسل", "پاریس", "وین"], "a": 2},
    {"q": "حاصل ۱۲ × ۱۲ چند است؟", "c": ["۱۴۴", "۱۲۴", "۱۳۲", "۱۵۶"], "a": 0},
    {"q": "کدام یک از اینها سایت میراث جهانی یونسکو در ایران نیست؟", "c": ["تخت جمشید", "چغازنبیل", "ناگشتنهٔ نجف", "میدان نقش جهان"], "a": 2},
    {"q": "قلب انسان چند حفره دارد؟", "c": ["۲", "۳", "۴", "۵"], "a": 2},
    {"q": "نخستین مرد تاریخ که در المپیک سرعت دوید؟ (اسطورهای یونان)", "c": ["هراکلس", "کوروئیبوس", "آشیل", "تزئوس"], "a": 1},
    {"q": "کدام نرمافزار برای مدیریت پایگاهداده رابطهای است؟", "c": ["Photoshop", "MySQL", "Blender", "Figma"], "a": 1},
    {"q": "سنگ گرانبهاترین جهان کدام است؟", "c": ["طلا", "پلاتین", "الماس", "یاقوت"], "a": 2},
    {"q": "کدام عدد به ۱۰۰ نزدیکتر است؟", "c": ["۸۹", "۹۸", "۱۰۷", "۱۱۲"], "a": 1},
    {"q": "زبان رسمی برزیل چیست؟", "c": ["اسپانیایی", "پرتغالی", "انگلیسی", "فرانسوی"], "a": 1},
    {"q": "کدام سیاره از خورشید دورتر است؟", "c": ["مریخ", "زهره", "عطارد", "اورانوس"], "a": 3},
]

_ROOMGAME_VALID = re.compile(r"^[A-Za-z0-9]{5,32}$")

def room_game_state(ch):
    """وضعیت بازی — جواب سوال جاری فقط وقتی فاش شده (reveal) فرستاده میشود."""
    g = _rm_load(ch, "game.json", {})
    q = g.get("q")
    if isinstance(q, dict) and not q.get("revealed"):
        q = {k: q[k] for k in ("i", "text", "choices") if k in q}
    return {"success": True, "game": g, "question": q, "total": len(GAME_QUESTIONS)}

def room_game_action(ch, body):
    """اقدام بازی: start / answer / next / stop — نقشها با پرچمهای واقعی کلاینت (is_mod) گیت میشوند."""
    if not _ROOMGAME_VALID.match(ch): return {"success": False, "error_message": "کد اتاق نامعتبر است"}
    act = str(body.get("action") or "")
    uid = str(body.get("uid") or "")
    name = str(body.get("name") or "")[:60]
    g = _rm_load(ch, "game.json", {})
    if act == "start":
        if not body.get("is_mod"): return {"success": False, "error_message": "شروع بازی فقط برای مدیر اتاق است"}
        g = {"open": True, "idx": 0, "by": uid, "by_name": name, "scores": {},
             "q": {"i": 0, "text": GAME_QUESTIONS[0]["q"], "choices": GAME_QUESTIONS[0]["c"], "answer": GAME_QUESTIONS[0]["a"], "answers": {}, "revealed": False}}
        _rm_save(ch, "game.json", g)
        return {"success": True, "game": g}
    if act == "answer":
        q = g.get("q")
        if not g.get("open") or not isinstance(q, dict) or q.get("revealed"):
            return {"success": False, "error_message": "فعلاً سوالی برای پاسخ باز نیست"}
        if not uid: return {"success": False, "error_message": "برای پاسخ باید وارد شده باشی"}
        try: choice = int(body.get("choice"))
        except (TypeError, ValueError): return {"success": False, "error_message": "گزینهٔ نامعتبر"}
        if not (0 <= choice < len(q.get("choices", []))): return {"success": False, "error_message": "گزینهٔ نامعتبر"}
        ans = q.setdefault("answers", {})
        if uid in ans: return {"success": False, "error_message": "قبلاً پاسخ داده بودی"}
        ans[uid] = {"name": name, "choice": choice, "t": int(time.time())}
        if choice == q.get("answer"):
            sc = g.setdefault("scores", {}).setdefault(uid, {"name": name, "score": 0})
            sc["name"] = name or sc.get("name") or ""
            sc["score"] = sc.get("score", 0) + 1
        _rm_save(ch, "game.json", g)
        return {"success": True}
    if act == "next":
        if not body.get("is_mod"): return {"success": False, "error_message": "بردن به سوال بعد فقط برای مدیر اتاق است"}
        if not g.get("open"): return {"success": False, "error_message": "بازی باز نیست"}
        idx = int(g.get("idx") or 0) + 1
        if idx >= len(GAME_QUESTIONS):
            g["open"] = False; g["q"] = None; g["idx"] = idx
            _rm_save(ch, "game.json", g)
            return {"success": True, "finished": True, "scores": g.get("scores", {})}
        nq = GAME_QUESTIONS[idx]
        g["idx"] = idx
        g["q"] = {"i": idx, "text": nq["q"], "choices": nq["c"], "answer": nq["a"], "answers": {}, "revealed": False}
        _rm_save(ch, "game.json", g)
        return {"success": True}
    if act == "reveal":
        if not body.get("is_mod"): return {"success": False, "error_message": "فاش کردن جواب فقط برای مدیر اتاق است"}
        q = g.get("q")
        if isinstance(q, dict): q["revealed"] = True
        _rm_save(ch, "game.json", g)
        return {"success": True}
    if act == "stop":
        if not body.get("is_mod"): return {"success": False, "error_message": "پایان بازی فقط برای مدیر اتاق است"}
        g["open"] = False; g["q"] = None
        _rm_save(ch, "game.json", g)
        return {"success": True, "scores": g.get("scores", {})}
    return {"success": False, "error_message": "اقدام ناشناختهٔ بازی"}

def room_battle_state(ch):
    b = _rm_load(ch, "battle.json", {})
    return {"success": True, "battle": b}

def room_battle_action(ch, body):
    """جنگ/مچآپ محلی — دو گوینده روبهرو، تماشاچیها رأی میدهند. APK هیچ endpoint جنگ
    ندارد؛ همهچیز از snapshotهای خودمان + رأی صادقانهٔ کلاینتها میآید."""
    if not _ROOMGAME_VALID.match(ch): return {"success": False, "error_message": "کد اتاق نامعتبر است"}
    act = str(body.get("action") or "")
    uid = str(body.get("uid") or "")
    name = str(body.get("name") or "")[:60]
    b = _rm_load(ch, "battle.json", {})
    if act == "open":
        if not body.get("is_mod"): return {"success": False, "error_message": "شروع جنگ فقط برای مدیر اتاق است"}
        a_uid = str(body.get("a_uid") or ""); b_uid = str(body.get("b_uid") or "")
        if not a_uid.isdigit() or not b_uid.isdigit() or a_uid == b_uid:
            return {"success": False, "error_message": "دو گویندهٔ متفاوت انتخاب کن"}
        b = {"open": True, "t": int(time.time()), "by": uid, "by_name": name,
             "a": {"uid": a_uid, "name": str(body.get("a_name") or "")[:60], "votes": []},
             "b": {"uid": b_uid, "name": str(body.get("b_name") or "")[:60], "votes": []}}
        _rm_save(ch, "battle.json", b)
        return {"success": True, "battle": b}
    if act == "vote":
        if not b.get("open"): return {"success": False, "error_message": "جنگ فعالی برای رأی نیست"}
        if not uid: return {"success": False, "error_message": "برای رأی باید وارد شده باشی"}
        side = "a" if str(body.get("side")).lower() == "a" else ("b" if str(body.get("side")).lower() == "b" else "")
        if side not in ("a", "b"): return {"success": False, "error_message": "طرف رأی نامعتبر است"}
        for s in ("a", "b"):
            arr = b[s].setdefault("votes", [])
            if uid in arr: arr.remove(uid)
        b[side]["votes"].append(uid)
        _rm_save(ch, "battle.json", b)
        return {"success": True}
    if act == "close":
        if not body.get("is_mod"): return {"success": False, "error_message": "بستن جنگ فقط برای مدیر اتاق است"}
        b["open"] = False
        _rm_save(ch, "battle.json", b)
        return {"success": True, "battle": b}
    return {"success": False, "error_message": "اقدام ناشناختهٔ جنگ"}

def _room_local_json(self, out, code=200):
    self.send_response(code); self._cors()
    self.send_header("Content-Type", "application/json; charset=utf-8")
    self.send_header("Cache-Control", "no-store"); self.end_headers()
    self._safe_write(json.dumps(out, ensure_ascii=False).encode())


def ch_session_for(uid):
    u = str(uid or "").strip()
    if not u or u == "<0>" or not u.isdigit(): return None
    s = _SESSIONS.get(u)
    if not s:
        s = str(uuid.uuid4()).upper()
        _SESSIONS[u] = s
    return s

# ══ رسانهٔ خودی: کلیپ ریپلی / ضبط اتاق لایو / ریاستریم RTMP (fible-clip-rtmp — فقطافزودنی) ══
# همهٔ خروجیها روی دیسک تهران زیر media/ ذخیره میشوند؛ کتابخانهٔ کلیپها در media/clips.json است.
import subprocess, signal as _signal
MEDIA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "media")
CLIPS_DIR = os.path.join(MEDIA_DIR, "clips")
REC_DIR = os.path.join(MEDIA_DIR, "recordings")
MEDIA_TMP = os.path.join(MEDIA_DIR, "tmp")
RTMP_CFG_PATH = os.path.join(MEDIA_DIR, "rtmp.json")
LIB_PATH = os.path.join(MEDIA_DIR, "clips.json")
REC_PATH = os.path.join(MEDIA_DIR, "rec.json")
for _d in (MEDIA_DIR, CLIPS_DIR, REC_DIR, MEDIA_TMP):
    try: os.makedirs(_d, exist_ok=True)
    except Exception as e: print(f"[media] dir {_d} → {e}", flush=True)  # diag هنوز تعریف نشده
CLIP_MAX_SECONDS = 900          # حداکثر طول هر کلیپ ۱۵ دقیقه
REC_MAX_SECONDS = int(os.environ.get("CH_REC_MAX_SECONDS", "21600"))  # ضبط حداکثر ۶ ساعت
MEDIA_LOCK = threading.Lock()
CLIP_JOBS = {}                  # id → {state, name, fmt, err, url, size, step, t}
RTMP_PROC = [None]              # یک ریاستریم فعال — {"p": Popen, "src": str, "id": str, "t": float}
REC_PROC = [None]               # یک ضبط فعال — {"p": Popen, "id": str, "src": str, "channel": str, "file": str, "t": float}

def _media_json(path, default=None):
    try:
        with open(path, encoding="utf-8") as f: return json.load(f)
    except Exception:
        return default

def _media_json_save(path, obj):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f: json.dump(obj, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)

def _lib_load():
    return _media_json(LIB_PATH, []) or []

def _lib_save(lib):
    _media_json_save(LIB_PATH, lib[-2000:])

def _rtmp_dest():
    c = _media_json(RTMP_CFG_PATH, {}) or {}
    u = str(c.get("url") or "").strip()
    return u if re.match(r"^rtmps?://\S+$", u) else ""

def _diag_token_ok(self, supplied):
    """گارد توکن ادمین رسانه — همان الگوی /stats؛ بدون CH_DIAG_TOKEN هیچ کنشی باز نیست."""
    import hmac
    expected = os.environ.get("CH_DIAG_TOKEN", "")
    return bool(expected) and hmac.compare_digest(str(supplied or ""), expected)

# ── فاز ۱ خط تولید آرشیو — صف روی origin (سندباکس)؛ تهران فقط relay میکند، هیچ ترنسکدی روی تهران ──
ARCH_DIR = "/root/archive-daemon"
ARCH_QUEUE = os.path.join(ARCH_DIR, "queue.jsonl")
ARCH_LOCK = os.path.join(ARCH_DIR, "queue.lock")
ARCH_UUIDMAP = os.path.join(ARCH_DIR, "uuid-map.json")

def _archive_gate_ok(self):
    """گارد /archive — با توکن تشخیصی پیکربندی شده فقط با X-Diag-Token؛ بدون آن باز (فاز ۱، مانند rpmp3)."""
    expected = os.environ.get("CH_DIAG_TOKEN", "")
    if not expected:
        return True
    import hmac
    return hmac.compare_digest(str(self.headers.get("X-Diag-Token") or ""), expected)

def _archive_upstream_relay(self):
    """در حالت edge (تهران): درخواست /archive/* به origin (سندباکس) فرستاده میشود — صف روی سندباکس است."""
    base = os.environ.get("CH_UPSTREAM", "")
    if not base:
        return None
    if base.endswith("api/"):
        base = base[:-4]
    req = urllib.request.Request(base + self.path, method=self.command)
    for h in ("Content-Type", "X-Diag-Token"):
        if self.headers.get(h):
            req.add_header(h, self.headers.get(h))
    if self.command == "POST":
        ln = int(self.headers.get("Content-Length") or 0)
        req.data = self.rfile.read(ln) if ln else b""
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read(1 << 20)
    except urllib.error.HTTPError as e:
        return e.code, e.read(1 << 20)
    except Exception as e:
        diag("archive relay fail → " + str(e)[:120])
        return 502, json.dumps({"success": False, "error_message": "رلهٔ آرشیو به origin ناموفق بود"}).encode()

def _archive_enqueue(body):
    """ثبت رکورد در فایل صف — هیچ پردازشی اینجا انجام نمیشود."""
    os.makedirs(ARCH_DIR, exist_ok=True)
    ch = re.sub(r"[^A-Za-z0-9-]", "", str(body.get("channel") or ""))[:32]
    if not ch:
        return 400, {"success": False, "error_message": "کد اتاق/ریپلی لازم است"}
    uk = str(body.get("uuid_key") or "").strip()
    if uk and not re.match(r"^[A-Za-z0-9-]{8,64}$", uk):
        uk = ""
    with open(ARCH_LOCK, "a+") as lf:
        fcntl.flock(lf, fcntl.LOCK_EX)
        # تکراری؟ همین channel در صف فعال یا کاتالوگ
        active = set()
        try:
            with open(ARCH_QUEUE, "r", encoding="utf-8") as f:
                for ln in f:
                    try:
                        o = json.loads(ln)
                        if isinstance(o, dict) and o.get("status") not in ("done", "failed"):
                            active.add(o.get("channel"))
                    except ValueError:
                        pass
        except FileNotFoundError:
            pass
        if ch in active:
            return 200, {"success": True, "duplicate": True, "message": "این ریپلی از قبل در صف آرشیو است"}
        item = {"id": uuid.uuid4().hex[:16], "channel": ch, "uuid_key": uk,
                "topic": str(body.get("topic") or "")[:160],
                "room": str(body.get("room") or ch)[:80],
                "status": "queued", "t": int(time.time())}
        with open(ARCH_QUEUE, "a", encoding="utf-8") as f:
            f.write(json.dumps(item, ensure_ascii=False) + "\n")
    diag("archive enqueue " + ch + " uuid=" + ("yes" if uk else "no"))
    return 200, {"success": True, "message": "در صف آرشیو ثبت شد — شبانه توسط دیمن پردازش میشود", "id": item["id"]}

def _archive_status():
    try:
        with open(ARCH_QUEUE, "r", encoding="utf-8") as f:
            items = [json.loads(x) for x in f.read().splitlines() if x.strip()]
    except FileNotFoundError:
        items = []
    n_done = 0
    n_files = 0
    bytes_total = 0
    try:
        with open(os.path.join(ARCH_DIR, "catalog.jsonl"), "r", encoding="utf-8") as f:
            for ln in f:
                try:
                    o = json.loads(ln)
                    if o.get("status") == "uploaded":
                        n_files += 1; bytes_total += int(o.get("size") or 0)
                except ValueError:
                    pass
    except FileNotFoundError:
        pass
    n_done = sum(1 for i in items if i.get("status") == "done")
    return {"success": True, "daemon_dir": ARCH_DIR, "queue": items,
            "counts": {"queued": sum(1 for i in items if i.get("status") == "queued"),
                       "waiting_token": sum(1 for i in items if i.get("status") == "waiting_token"),
                       "done": n_done, "failed": sum(1 for i in items if i.get("status") == "failed"),
                       "uploaded_files": n_files, "uploaded_bytes": bytes_total}}

def _archive_uuid_tap(ep_name, raw):
    """تپ join_replay_channel: uuid_key و topic هر ریپلی بازشده در نقشهٔ آرشیو ثبت میشود."""
    if ep_name != "join_replay_channel" or not raw:
        return
    try:
        j = json.loads(raw.decode("utf-8", "replace") if isinstance(raw, bytes) else raw)
        uk = (re.search(r"uuid_key=([^&]+)", str(j.get("audio_m3u8_url") or "")) or [None, None])[1]
        ch = str(j.get("channel") or (j.get("source_channel") or {}).get("channel") or "")
        if not (uk and ch):
            return
        os.makedirs(ARCH_DIR, exist_ok=True)
        try:
            with open(ARCH_UUIDMAP, "r", encoding="utf-8") as f:
                mp = json.load(f)
        except Exception:
            mp = {}
        if mp.get(ch) != uk:
            mp[ch] = uk
            tmp = ARCH_UUIDMAP + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(mp, f)
            os.replace(tmp, ARCH_UUIDMAP)
            diag("archive uuid-map " + ch)
    except Exception as e:
        diag("archive uuid tap → " + str(e)[:120])

def _kill_proc(entry):
    if not entry or not entry.get("p"): return
    p = entry["p"]
    try:
        p.terminate()
        p.wait(timeout=10)
    except Exception:
        try: p.kill()
        except Exception: pass

def _media_status():
    lib = _lib_load()
    rr, rp = REC_PROC[0], RTMP_PROC[0]
    return {
        "success": True,
        "rtmp_dest": _rtmp_dest(),
        "rtmp_running": bool(rp and rp.get("p") and rp["p"].poll() is None),
        "rtmp_src": (rp or {}).get("src", ""),
        "rec": ({"id": rr["id"], "channel": rr.get("channel", ""), "src": rr.get("src", ""),
                 "seconds": int(time.time() - rr.get("t", time.time()))} if rr and rr.get("p") and rr["p"].poll() is None else None),
        "rec_max_seconds": REC_MAX_SECONDS,
        "clip_max_seconds": CLIP_MAX_SECONDS,
        "clips": [{"id": c.get("id"), "name": c.get("name"), "fmt": c.get("fmt"), "url": c.get("url"),
                   "size": c.get("size"), "seconds": c.get("seconds"), "src": c.get("src"),
                   "channel": c.get("channel"), "t": c.get("t")} for c in reversed(lib[-100:])],
    }

def _finalize_recording(entry, mark_failed=True):
    """پایان ضبط: فرایند بسته، MP3 ساخته و به کتابخانهٔ ریپلیهای داخلی اضافه میشود."""
    _kill_proc(entry)
    src_f = (entry or {}).get("file") or ""
    if not src_f or not os.path.isfile(src_f) or os.path.getsize(src_f) < 4096:
        if mark_failed: diag("rec finalize → فایل ناقص، ثبت نشد")
        return None
    cid = str(uuid.uuid4()).replace("-", "")[:16]
    out = os.path.join(CLIPS_DIR, cid + ".mp3")
    r = subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", src_f,
                        "-vn", "-codec:a", "libmp3lame", "-b:a", "128k", out],
                       capture_output=True, timeout=1800)
    dur = 0
    try:
        pr = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                             "-of", "default=nw=1:nk=1", out], capture_output=True, timeout=60)
        dur = int(float(pr.stdout.decode().strip() or 0))
    except Exception:
        pass
    if r.returncode != 0 or not os.path.getsize(out):
        diag("rec finalize ffmpeg → " + (r.stderr.decode(errors="replace")[-200:] or "?"))
        return None
    ch = str((entry or {}).get("channel") or "")
    entry_lib = {"id": cid, "name": ("ضبط اتاق " + (ch or ""))[:120] or "ضبط اتاق", "fmt": "mp3",
                 "url": "/clips/" + cid + ".mp3", "size": os.path.getsize(out), "seconds": dur,
                 "src": "recording", "channel": ch, "t": int(time.time())}
    with MEDIA_LOCK:
        lib = _lib_load(); lib.append(entry_lib); _lib_save(lib)
    try: os.remove(src_f)
    except Exception: pass
    diag(f"rec finalized {ch} → {cid}.mp3 ({entry_lib['size']} B)")
    return entry_lib

def _recover_media():
    """بعد از restart سرور: ضبطهای ناتمام (pid مرده) جمعبندی و ریاستریمهای مرده پاک میشوند."""
    try:
        old = _media_json(REC_PATH, None)
        if old and old.get("file"):
            _finalize_recording(old, mark_failed=True)
        try: os.remove(REC_PATH)
        except Exception: pass
    except Exception as e:
        diag(f"media recover rec → {e}")
    _kill_proc(RTMP_PROC[0]); RTMP_PROC[0] = None
    _kill_proc(REC_PROC[0]); REC_PROC[0] = None

def _clip_worker(jid, uuid_key, start, end, fmt, name):
    """کلیپسازی ریپلی با ffmpeg سمت سرور: پلیلیست HLS → دانلود قطعههای بازه → برش → MP3/MP4."""
    cat = os.path.join(MEDIA_TMP, jid + ".ts")
    try:
        url = "https://www.clubhouseapi.com/api/get_replay_playlist?uuid_key=" + uuid_key
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        pl = _response_read_limited(urllib.request.urlopen(req, timeout=60), MAX_REPLAY_RESPONSE).decode("utf-8", "replace")
        segs, off, dur = [], 0.0, None
        for ln in pl.splitlines():
            ln = ln.strip()
            m = re.match(r"^#EXTINF:([\d.]+)", ln)
            if m:
                dur = float(m.group(1)); continue
            if dur is not None and ln and not ln.startswith("#"):
                p = re.sub(r"^https?:/+replay-audio\.clubhouseapi\.com/", "", ln)
                segs.append((off, dur, p)); off += dur; dur = None
        if not segs: raise ValueError("پلیلیست ریپلی قطعهای نداشت")
        total = segs[-1][0] + segs[-1][1]
        end = min(end, total) if total > 0 else end
        start = max(0.0, start)
        if end - start < 1 or end - start > CLIP_MAX_SECONDS:
            raise ValueError("بازهٔ کلیپ باید بین ۱ ثانیه و ۱۵ دقیقه باشد")
        sel = [s for s in segs if s[0] + s[1] > start and s[0] < end]
        if not sel: raise ValueError("هیچ قطعهای در بازهٔ انتخابی نیست")
        got = 0
        with open(cat, "wb") as f:
            for i, (o, d, p) in enumerate(sel):
                CLIP_JOBS[jid]["step"] = [i + 1, len(sel)]
                rq = urllib.request.Request("https://replay-audio.clubhouseapi.com/" + p.lstrip("/"),
                                            headers={"User-Agent": "Mozilla/5.0"})
                data = _response_read_limited(urllib.request.urlopen(rq, timeout=60), MAX_REPLAY_RESPONSE)
                got += len(data)
                if got > 400 * 1024 * 1024: raise ValueError("حجم کلیپ بیش از حد مجاز")
                f.write(data)
        ext = "mp3" if fmt == "mp3" else "mp4"
        out = os.path.join(CLIPS_DIR, jid + "." + ext)
        args = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                "-ss", ("%.3f" % max(0.0, start - sel[0][0])), "-i", cat,
                "-t", ("%.3f" % (end - start)), "-vn"]
        if fmt == "mp3": args += ["-codec:a", "libmp3lame", "-b:a", "128k", "-f", "mp3"]
        else: args += ["-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"]
        args += [out]
        r = subprocess.run(args, capture_output=True, timeout=900)
        if r.returncode != 0 or not os.path.isfile(out) or not os.path.getsize(out):
            raise ValueError("ffmpeg: " + (r.stderr.decode(errors="replace")[-200:] or "خروجی خالی"))
        try: os.remove(cat)
        except Exception: pass
        entry = {"id": jid, "name": (name or "کلیپ")[:120], "fmt": ext, "url": "/clips/" + jid + "." + ext,
                 "size": os.path.getsize(out), "seconds": int(end - start), "src": "replay", "channel": "", "t": int(time.time())}
        with MEDIA_LOCK:
            lib = _lib_load(); lib.append(entry); _lib_save(lib)
        CLIP_JOBS[jid].update(state="done", url=entry["url"], size=entry["size"])
        diag(f"rpclip {jid} {fmt} {entry['seconds']}s → {entry['size']} B")
    except Exception as e:
        try: os.remove(cat)
        except Exception: pass
        CLIP_JOBS[jid].update(state="fail", err=str(e)[:300])
        diag(f"rpclip {jid} fail → {str(e)[:160]}")

# صفحهٔ ادمین رسانه — تنظیم مقصد RTMP، کنترل ریاستریم/ضبط، فهرست کلیپها (گارد توکن در /admin)
_ADMIN_HTML = """<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>ادمین رسانه — کلاب‌وب</title>
<style>body{font-family:sans-serif;background:#f2f2f7;color:#222;max-width:760px;margin:0 auto;padding:16px}
h2{font-size:18px;margin:18px 0 8px}input{width:100%;box-sizing:border-box;padding:8px;border:1px solid #ccd;border-radius:8px;font-size:14px}
button{padding:8px 14px;border:0;border-radius:8px;background:#3a7dfd;color:#fff;font-size:14px;margin:4px 2px;cursor:pointer}
button.stop{background:#d33}.card{background:#fff;border-radius:12px;padding:12px;margin:8px 0;box-shadow:0 1px 3px #0002}
.clip{display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid #eee;font-size:13px}
#msg{padding:8px;border-radius:8px;background:#e8f0fe;margin:8px 0;display:none}.st{font-size:12px;color:#556}</style></head><body>
<h1>ادمین رسانه</h1><div id="msg"></div>
<div class="card"><h2>مقصد RTMP</h2><input id="rtmp" placeholder="rtmp://… یا rtmps://…"><br>
<button onclick="op('save_rtmp',{url:document.getElementById('rtmp').value})">ذخیرهٔ مقصد</button>
<button onclick="op('rtmp_start',{src:document.getElementById('src').value})">شروع ریاستریم</button>
<button class="stop" onclick="op('rtmp_stop')">توقف ریاستریم</button>
<span class="st" id="rtmpst"></span></div>
<div class="card"><h2>ضبط اتاق لایو</h2><input id="src" placeholder="URL استریم منبع (http/https)"><br>
<input id="ch" placeholder="کد اتاق (اختیاری)" style="margin-top:6px"><br>
<button onclick="op('rec_start',{src:document.getElementById('src').value,channel:document.getElementById('ch').value})">شروع ضبط</button>
<button class="stop" onclick="op('rec_stop')">توقف و تبدیل به ریپلی داخلی</button>
<span class="st" id="recst"></span></div>
<div class="card"><h2>کلیپها و ضبطها</h2><div id="clips"></div></div>
<script>
const T = new URLSearchParams(location.search).get("t") || "";
function show(m, bad){ const el=document.getElementById('msg'); el.style.display='block'; el.textContent=m; el.style.background=bad?'#fde8e8':'#e8f0fe'; }
async function op(o, body){ const r = await fetch('/admin/op?t='+encodeURIComponent(T),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({op:o},body||{}))});
 if(r.status===404){show('توکن ادمین نامعتبر است',true);return;} const j=await r.json(); show(j.message||j.error_message||'', j.success===false); load(); }
async function load(){ const r=await fetch('/admin/status?t='+encodeURIComponent(T)); if(r.status===404){show('توکن ادمین نامعتبر است',true);return;}
 const j=await r.json(); document.getElementById('rtmp').value=j.rtmp_dest||'';
 document.getElementById('rtmpst').textContent=j.rtmp_running?'● ریاستریم فعال':'○ ریاستریم خاموش';
 document.getElementById('recst').textContent=j.rec?('● ضبط فعال — اتاق '+(j.rec.channel||'')+' — '+Math.floor(j.rec.seconds/60)+' دقیقه'):'○ ضبطی فعال نیست';
 const c=document.getElementById('clips'); c.innerHTML='';
 (j.clips||[]).forEach(x=>{ const d=document.createElement('div'); d.className='clip';
  d.innerHTML='<div style="flex:1"><b>'+x.name+'</b> <span class="st">('+x.fmt+' · '+Math.round(x.seconds/60)+' دقیقه · '+Math.round((x.size||0)/1024)+'KB)</span></div>';
  const a=document.createElement('a'); a.href=x.url; a.textContent='پخش'; a.target='_blank'; d.appendChild(a);
  const a2=document.createElement('a'); a2.href=x.url+'?dl=1'; a2.textContent='دانلود'; a2.download=''; d.appendChild(a2);
  const a3=document.createElement('a'); a3.href=x.url; a3.textContent='اشتراک'; a3.onclick=(e)=>{e.preventDefault();navigator.clipboard.writeText(location.origin+x.url);show('لینک کلیپ کپی شد');}; d.appendChild(a3);
  c.appendChild(d); });
 if(!(j.clips||[]).length) c.textContent='— خالی —'; }
load(); setInterval(load, 5000);
</script></body></html>"""



# endpointهایی که در upstream فقط GET هستند — پراب‌شده (POST → 405): کلاینت اگر با POST بفرستد
# سرور خودکار به GET با همان querystring تبدیل میکند. get_following در گِیت فعلی وجود ندارد (404 دوطرفه).
# endpointهایی که در این گِیت واقعاً وجود ندارند — پراب زندهٔ ۱۴۰۵/۰۹/۲۸: POST و GET هر دو 404 «Not found»
# (بدنهٔ درست {user_id, page_size, page} هم 404). درخواست به upstream نمیرود؛ پاسخ ساختاریافتهٔ dead:true
# تا کلاینت حالت خالی صادقانه بسازد نه خطای همیشگی «پاسخ معتبر نبود».
# پراب مجدد ۱۴۰۵/۱۲/۱۸ با توکن ایجنت: این چهار نام + get_events_for_club + ۱۳ variant نامی دیگر،
# POST و GET، با بدنهٔ {user_id,page_size,page}/{page_size,page,is_filtered:true}/{club_id}/بدون بدنه،
# و CH-AppBuildهای 2576/3000/4800 → همه 404 خام upstream. تنها endpoint زندهٔ رویداد:
# get_social_club_events POST {social_club_id} → 200 {success,events:[]} (برای هر ۴ هاوس عضو خالی؛
# search هم limit_to_object_types:"events" را choice نامعتبر میداند → کاتالوگ رویداد در این گِیت نیست).
GET_ONLY = {
    "get_recent_channels_speakers", "get_language_preferences", "get_chats",
    "get_handraise_queue", "get_channel_replayers", "get_replays",
    "get_initiated_waves", "get_saved_replays", "get_received_waves",
    "get_channel_reactions",  # افزودنی (fible-clip-rtmp): ریاکشن ریپلی — خوانندهٔ APK
    "get_channel_messages", "get_followers", "get_following",
}
# هدرهای upstream که به کلاینت پاس داده میشوند (همه بهجز hop-by-hop و طول/انکودینگ که خودمان میسازیم)
SKIP_RESP_HEADERS = {"content-encoding", "content-length", "transfer-encoding", "connection", "server", "date"}

# پیامهای فارسی کوتاه برای پاسخهای نامعتبر upstream (HTML/تایماوت/۵۰۲) — جلوی توست پارسفیل کلاینت
def fa_upstream_msg(code):
    if code and code >= 500: return "سرور موقتاً خطا داد — چند لحظه بعد دوباره امتحان کن"
    if code == 429: return "سرور موقتاً محدود کرده — چند دقیقه دیگر دوباره امتحان کن"
    return "پاسخ سرور معتبر نبود — چند لحظه بعد دوباره امتحان کن"

def is_json_bytes(raw):
    if not isinstance(raw, bytes): return False
    s = raw.lstrip()[:1]
    return s in (b"{", b"[")

# ── لایهٔ ضد محدودیت (کارفرما: کاربر نباید بلاک شود) ──
# کش پاسخ endpointهای فقط-خواندنی per-user: درخواستهای تکراری به upstream نمیرود
CACHE_TTL = {
    "get_social_club_members": 300, "get_social_club": 300, "get_profile": 120,
    "get_user_social_clubs": 300, "get_user_badges": 600, "get_discovery_feed": 60,
    "search": 120, "get_language_preferences": 600, "get_account_settings": 300,
    "get_suggested_follows_all": 120, "get_recent_channels_speakers": 60,
    "get_social_club_events": 300, "get_social_club_messages": 120,
    # بکچنل/DM — فقطخواندنی؛ TTL کوتاه تا فلیکر 503 میانبار سرور به کاربر نرسد
    "get_conversations": 30, "get_dm_conversation_requests": 30, "get_conversation": 15,
    # نقاط polling هوشمند — hit در TTL بار upstream را در حالت فالبک polling کاهش میدهد
    # (بعد از هر mutation کش همان کاربر ابطال میشود، پس وضعیت بعد از کنش همان کاربر کهنه نمیماند)
    "get_channel": 6, "get_channel_messages": 8, "get_activities": 45,
    # افزودنی (کاهش محدودیت سمت relay): فید و GETهای اطلاعاتی دیگر با TTL 45-60s
    "get_feed_v3": 45, "get_followers": 60, "get_social_club_waitlist": 60,
    "get_channel_replayers": 45, "get_initiated_waves": 60, "get_received_waves": 60,
    "get_channel_reactions": 30,  # افزودنی: ریاکشن ریپلی (fible-clip-rtmp)
}
CACHE = {}  # key=(ep_query, uid, method, body) → (t, code, raw_bytes)
CACHE_LOCK = threading.Lock()

# ── فیبل درگاه web_listener — ثبت نشست شنوندهٔ وب (مالکیت فیبل «شنیدن بدون ورود») ──
# سه‌گانهٔ رسمی وب: web_listener_join/<code>/ + web_listener_active_ping/ + web_listener_leave/
# سرور فقط دفترچهٔ نشست per-uid نگه میدارد (TTL ۹۰ثانیه، تمدید با پینگ)؛ پاسخ واقعی upstream
# دستنخورده به کلاینت میرسد — هیچ وضعیتی جعل نمیشود؛ GET /api/web_listener/state صادقانه گزارش میدهد.
WL_TTL = 90
WL_UP = os.environ.get("CH_WEB_UPSTREAM", "https://www.clubhouseapi.com/web_api/")  # پایهٔ رسمی درگاه شنوندهٔ وب
WL_SESSIONS = {}  # uid → {"channel": code, "session_id": uuid, "t": last_seen, "state": "active|failed|left", "http": کد آخرین پاسخ}
WL_LOCK = threading.Lock()
# ── سشن وب رسمی (کوکی سشن clubhouse.com) — بخش REA web_listener ──
# وب رسمی با کوکی سشن + X-CSRFToken میرود (سند 01-web-official بند ۳). کوکیها یکبار با لاگین وب
# واقعی ساخته میشوند و از طریق POST /api/web_listener/session (با گارد X-Diag-Token) تزریق میشوند.
WL_WEB_SESSION_FILE = os.environ.get("CH_WEB_SESSION_FILE",
                                     os.path.join(os.path.dirname(os.path.abspath(__file__)), "web-session.json"))

def wl_web_session():
    """کوکیهای سشن وب تزریقشده — هیچ ساخت/جعل کوکی انجام نمیشود؛ فقط آنچه واقعاً از لاگین وب رسیده."""
    try:
        with open(WL_WEB_SESSION_FILE, "r", encoding="utf-8") as f:
            d = json.loads(f.read() or "{}")
        ck = d.get("cookies") or ""
        if isinstance(ck, dict):
            ck = "; ".join(f"{k}={v}" for k, v in ck.items())
        return {"cookies": str(ck), "csrf": str(d.get("csrf") or ""), "t": d.get("t") or 0}
    except Exception:
        return {"cookies": "", "csrf": "", "t": 0}

def wl_web_session_save(cookies, csrf):
    if isinstance(cookies, dict):
        cookies = "; ".join(f"{k}={v}" for k, v in cookies.items())
    tmp = {"cookies": cookies, "csrf": csrf, "t": time.time()}
    with open(WL_WEB_SESSION_FILE, "w", encoding="utf-8") as f:
        f.write(json.dumps(tmp, ensure_ascii=False))
    os.chmod(WL_WEB_SESSION_FILE, 0o600)
    return tmp

def wl_gc():
    now = time.time()
    with WL_LOCK:
        for k in [k for k, v in WL_SESSIONS.items() if now - v.get("t", 0) > WL_TTL]:
            WL_SESSIONS.pop(k, None)

def wl_record(uid, channel, sid, state, http):
    with WL_LOCK:
        WL_SESSIONS[uid] = {"channel": channel, "session_id": sid, "t": time.time(),
                            "state": state, "http": http}

def wl_get(uid):
    wl_gc()
    with WL_LOCK:
        v = WL_SESSIONS.get(uid)
        return dict(v) if v else None

def wl_state_all():
    wl_gc()
    with WL_LOCK:
        return {u: dict(v) for u, v in WL_SESSIONS.items()}

def cache_key(ep, uid, method, body):
    """Stable cache identity; method and request body must never be conflated."""
    return (ep, uid, str(method or "GET").upper(), body or b"")

def cache_get(key):
    with CACHE_LOCK:
        v = CACHE.get(key)
        return v if v else None

def cache_put(key, code, raw):
    with CACHE_LOCK:
        CACHE[key] = (time.time(), code, raw)
        if len(CACHE) > 500:
            for k in sorted(CACHE, key=lambda k: CACHE[k][0])[:200]:
                del CACHE[k]

# endpointهای پینگ/ثبت تلمتری — mutating حساب نمیشوند و کش را باطل نمیکنند
PING_EPS = {"active_ping", "replay_active_ping", "record_action_trails", "get_discovery_feed"}  # read-only: تپ کارنامه کش را نمی‌زند

def cache_purge_uid(uid):
    """ابطال کامل کش همان کاربر بعد از هر عمل mutating موفق — هیچ پاسخ کهنهٔ
    فالو/عضویت/پروفایل/اعلان از کش برنمیگردد (باگ دکمهٔ کهنه در ریشه بسته میشود)"""
    with CACHE_LOCK:
        for k in [k for k in CACHE if k[1] == uid]:
            del CACHE[k]

def cache_stale_exact(key):
    """Return stale data only for the exact user, endpoint, method and request body."""
    return cache_get(key)

# /resolve only fetches public Clubhouse share pages. Never accept arbitrary URLs.
_RESOLVE_ALLOWED_HOSTS = frozenset({"clubhouse.com", "www.clubhouse.com"})
_RESOLVE_MAX_BYTES = 2 * 1024 * 1024

def _valid_resolve_url(value):
    try:
        parsed = up.urlsplit(str(value or "").strip())
        host = (parsed.hostname or "").lower().rstrip(".")
        return (parsed.scheme.lower() == "https" and host in _RESOLVE_ALLOWED_HOSTS
                and parsed.username is None and parsed.password is None
                and parsed.port in (None, 443) and not parsed.fragment
                and len(str(value)) <= 2048)
    except (ValueError, TypeError):
        return False

_TOKEN_UID = {}  # token → (ts, uid)
_TOKEN_UID_LOCK = threading.Lock()
TOKEN_UID_TTL = float(os.environ.get("CH_TOKEN_UID_TTL", "600"))
def authed_uid(headers):
    """از توکن، با پرسوجوی /api/me به upstream شناسهٔ واقعی را میگیرد؛ توکن نامعتبر/نبود = None."""
    tok = headers.get("X-CH-Token") or ""
    if not tok:
        a = headers.get("Authorization") or ""
        tok = a[6:].strip() if a.lower().startswith("token ") else ""
    if not tok: return None
    now = time.time()
    with _TOKEN_UID_LOCK:
        hit = _TOKEN_UID.get(tok)
        if hit and now - hit[0] < TOKEN_UID_TTL: return hit[1]
        cached_uid = hit[1] if hit else None
    try:
        req = urllib.request.Request(UP + "me", data=json.dumps({"return_following_ids": False}).encode(), method="POST")
        req.add_header("Content-Type", "application/json")
        req.add_header("User-Agent", "clubhouse/android/1039613 (Android 13; API 33)")
        req.add_header("CH-AppVersion", "26.12.08"); req.add_header("CH-AppBuild", "1039613")
        req.add_header("CH-Locale", "en_US"); req.add_header("CH-Languages", "en-US;q=1")
        req.add_header("CH-DeviceId", ch_device_for("", ""))
        req.add_header("CH-UserID", headers.get("X-CH-UID") or "<0>")
        req.add_header("Authorization", f"Token {tok}")
        r = urllib.request.urlopen(req, timeout=10)
        d = json.loads(r.read().decode("utf-8", "replace"))
        uid = str((d.get("user_profile") or {}).get("user_id") or "")
        if not uid: return None
        with _TOKEN_UID_LOCK:
            _TOKEN_UID[tok] = (now, uid)
            if len(_TOKEN_UID) > 2000: _TOKEN_UID.clear()
        return uid
    except Exception:
        # upstream موقتاً قطع است: برای توکنی که اخیراً معتبر بوده ( grace ۲۴h ) نشست را نگه میداریم؛
        # توکن بدون سابقهٔ تأیید = fail closed
        if cached_uid and now - hit[0] < 86400:
            return cached_uid
        return None

# (۳) قفل رأیگیری — نوشتن votes.json اتمیک (read-modify-write داخل یک قفل سراسری)
# RLock چون _debate_vote خودش با قفل، متد locked را صدا میزند
_VOTE_LOCK = threading.RLock()

# (۴) سقف بدنهٔ درخواستها (۴۱۳)
BODY_LIMIT_JSON = int(os.environ.get("CH_BODY_JSON", str(2 * 1024 * 1024)))
BODY_LIMIT_UPLOAD = int(os.environ.get("CH_BODY_UPLOAD", str(30 * 1024 * 1024)))
BODY_LIMIT_AUDIO = int(os.environ.get("CH_BODY_AUDIO", str(12 * 1024 * 1024)))

# (۵) /resolve: اجازهنامهٔ سخت دامنه + منع IP خصوصی/loopback/link-local
RESOLVE_ALLOW_HOSTS = {"www.clubhouse.com", "clubhouse.com"}
RESOLVE_MAX_BYTES = 2 * 1024 * 1024


class _ResolveRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not _valid_resolve_url(newurl):
            raise urllib.error.HTTPError(req.full_url, code, "blocked redirect target", headers, fp)
        return super().redirect_request(req, fp, code, msg, headers, newurl)

def _fetch_resolve_page(url):
    if not _valid_resolve_url(url):
        raise ValueError("unsupported resolve URL")
    opener = urllib.request.build_opener(_ResolveRedirectHandler())
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with opener.open(req, timeout=12) as response:
        raw = response.read(_RESOLVE_MAX_BYTES + 1)
    if len(raw) > _RESOLVE_MAX_BYTES:
        raise ValueError("resolve response too large")
    return raw.decode("utf-8", "replace")

def diag(line):
    LOG.append(f"[{time.strftime('%H:%M:%S')}] {line}")
    del LOG[:-400]

# ── افزودنی: کاهش محدودیت سمت relay (کارفرما: محدودیتها به حداقل برسد) ──
# (۱) صف جهانی: بین هر دو درخواست متوالی به upstream حداقل CH_MIN_INTERVAL ثانیه فاصله
#     — الگوی burst حذف میشود؛ اسلات از زمان صفشدن رزرو میشود نه زمان شلیک (ضد همزمانی).
#     timeout کوتاه: اگر نوبت بیش از CH_QUEUE_MAX_WAIT دور باشد، منتظر نمیمانیم (درخواست فعلی رد نمیشود).
RATE_MIN_INTERVAL = float(os.environ.get("CH_MIN_INTERVAL", "0.35"))
RATE_QUEUE_MAX_WAIT = float(os.environ.get("CH_QUEUE_MAX_WAIT", "3.0"))
_RATE_LOCK = threading.Lock()
_RATE_NEXT = [0.0]

def rate_gate():
    """اسلات بعدی را رزرو میکند و تا آن زمان (با سقف کوتاه) میخوابد — همیشه قبل از urlopen صدا زده شود."""
    with _RATE_LOCK:
        now = time.time()
        target = max(now, _RATE_NEXT[0])
        if target - now > RATE_QUEUE_MAX_WAIT:
            target = now  # صف خیلی طولانی: درخواست بدون انتظار میرود، صف برای بقیه جلو نمیافتد
        _RATE_NEXT[0] = target + RATE_MIN_INTERVAL
        wait = target - now
    if wait > 0:
        time.sleep(wait)

# (۳) backoff هر endpoint: روی 429/503 برای BACKOFF_S ثانیه upstream اصلاً صدا زده نمیشود
#     — تکرار درخواست throttle را تمدید میکند؛ پاسخ کش کهنه/پیام صادقانه بهجایش.
BACKOFF_S = int(os.environ.get("CH_BACKOFF_S", "45"))
BACKOFF = {}  # (uid, ep_name) → until_ts; one account's 429 must not throttle other accounts.
BACKOFF_LOCK = threading.Lock()

def in_backoff(ep_name, uid):
    key = (str(uid or "<0>"), ep_name)
    with BACKOFF_LOCK:
        return time.time() < BACKOFF.get(key, 0.0)

def set_backoff(ep_name, uid):
    key = (str(uid or "<0>"), ep_name)
    with BACKOFF_LOCK:
        BACKOFF[key] = time.time() + BACKOFF_S

# (۵) متریک داخلی: شمارندهٔ پاسخها — در /stats و /healthz برای اندازهگیری اثر بهبود
METRICS = {"up_200": 0, "up_429": 0, "up_503": 0, "up_5xx": 0, "up_err": 0,
           "cache_hit": 0, "stale_served": 0, "backoff_served": 0, "rate_waited": 0}
METRICS_LOCK = threading.Lock()


# ── Compatibility Registry (سند 08) — ثبت مشاهدهٔ هر endpoint+method و verdict با قاعدهٔ ≥۳ پراب ──
REGISTRY = {}  # (ep_name, method) → {"observations": [(t, status, ok)], "first": t, "last": t}
REG_LOCK = threading.Lock()
REG_WINDOW_S = float(os.environ.get("CH_REG_WINDOW", "1800"))  # پنجرهٔ 30 دقیقه

def registry_record(ep_name, method, status):
    try:
        now = time.time()
        ok = 200 <= status < 300
        with REG_LOCK:
            r = REGISTRY.setdefault((ep_name, str(method).upper()), {"observations": [], "first": now, "last": now})
            r["observations"].append((now, int(status), ok))
            r["last"] = now
            # سقف: فقط ۶۰ مشاهدهٔ آخر هر endpoint
            if len(r["observations"]) > 60: r["observations"] = r["observations"][-60:]
    except Exception: pass

def registry_snapshot():
    """خروجی صادقانه: هیچ status لحظهای verdict نیست؛ dead فقط با ≥۳ پراب شکست در پنجره و بدون هیچ موفقیت."""
    now = time.time()
    out = []
    with REG_LOCK:
        for (ep, meth), r in REGISTRY.items():
            obs = [(t, st, ok) for (t, st, ok) in r["observations"] if now - t <= REG_WINDOW_S]
            if not obs: continue
            wins = sum(1 for _,_,ok in obs if ok)
            fails = len(obs) - wins
            if wins == 0 and fails >= 3: verdict = "dead-per-evidence"
            elif wins and fails: verdict = "flaky"
            elif wins: verdict = "healthy"
            else: verdict = "observed-once"
            last_st = obs[-1][1]
            out.append({"endpoint": ep, "method": meth, "verdict": verdict,
                        "ok": wins, "fail": fails, "probes": len(obs),
                        "last_status": last_st, "last_seen": int(r["last"])})
    out.sort(key=lambda x: (-x["probes"], x["endpoint"]))
    return {"generated_at": int(now), "window_s": REG_WINDOW_S,
            "rule": "dead-per-evidence فقط با ≥۳ پراب شکست و صفر موفقیت در پنجره؛ 503/5xx لحظهای هرگز مرگ نیست",
            "entries": out}

def metric(key):
    with METRICS_LOCK:
        METRICS[key] = METRICS.get(key, 0) + 1

def metrics_snapshot():
    with METRICS_LOCK:
        m = dict(METRICS)
    with BACKOFF_LOCK:
        now = time.time()
        # Aggregate by endpoint only; never expose account IDs through the public health metrics.
        backoff_eps = {}
        for (uid, ep_name), until in BACKOFF.items():
            if until > now:
                backoff_eps[ep_name] = max(backoff_eps.get(ep_name, 0), round(until - now))
        m["backoff_eps"] = backoff_eps
    m["rate_min_interval"] = RATE_MIN_INTERVAL
    return m

def _dossier_tap(ep_name, ep, raw, uid):
    """کارنامهٔ کاربر — تپ پراکسی: از پاسخ موفق get_channel/get_channel_messages/get_profile_replay_feed
    رویدادهای حضور/سخنرانی/میک/کامنت/ریپلی آرشیو میشود. هرگز پاسخ کلاینت را تغییر نمیدهد."""
    try:
        raw = raw if isinstance(raw, bytes) else raw.encode()
        if not is_json_bytes(raw):
            return
        q = up.parse_qs(up.urlsplit("/?" + ep.split("?", 1)[1]).query) if "?" in ep else {}
        j = json.loads(raw)
        if ep_name == "get_channel":
            c = j.get("channel") if isinstance(j.get("channel"), dict) else j
            users = c.get("users") if isinstance(c, dict) else None
            if users:
                dossier.record_channel_snapshot((q.get("channel") or [""])[0], users)
        elif ep_name == "get_channel_messages":
            msgs = j.get("messages") if isinstance(j.get("messages"), list) else (j.get("channel_messages") if isinstance(j.get("channel_messages"), list) else None)
            if msgs:
                dossier.record_messages((q.get("channel") or [""])[0], msgs)
        elif ep_name == "get_profile_replay_feed" and isinstance(j.get("replays"), list):
            dossier.record_replay_feed(uid, j["replays"])
        elif ep_name == "get_discovery_feed":
            chans = j.get("channels") or j.get("results") or []
            dossier.record_discovery_snapshot(chans)
    except Exception:
        pass

class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def end_headers(self):
        # Browser-side defense in depth. These headers are safe for the app's
        # current same-origin architecture and do not interfere with WebRTC.
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Permissions-Policy", "camera=(), geolocation=(), microphone=(self)")
        super().end_headers()

    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-CH-Token, X-Diag-Token")
        self.send_header("Access-Control-Expose-Headers", "X-Cache, X-CH-Error-Class, Retry-After")

    def _safe_write(self, data):
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _read_request_body(self, limit):
        try:
            length = int(self.headers.get("Content-Length") or 0)
            return _read_limited(self.rfile, length, limit)
        except (ValueError, OverflowError):
            self.send_response(413); self._cors(); self.end_headers()
            return None

    def _debate_vote(self, ch, body):
        # Serialize read-modify-write and reads per process so concurrent votes cannot overwrite each other.
        with _VOTE_LOCK:
            return self._debate_vote_locked(ch, body)

    def _debate_vote_locked(self, ch, body):
        """رأیگیری A/B مناظره — فایل stt-live/<channel>/votes.json؛ هر uid یک رأی، تغییر رأی آزاد."""
        ok_ch = bool(re.match(r"^[A-Za-z0-9]{5,32}$", ch))
        path_v = os.path.join("stt-live", ch, "votes.json") if ok_ch else ""
        if self.command == "GET":
            vuid = authed_uid(self.headers)
            if not vuid:
                self.send_response(401); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(json.dumps({"success": False, "auth_required": True,
                                             "error_message": "برای دیدن رأیها باید با حساب خود وارد شده باشی"}).encode())
                return
            out = {"success": ok_ch, "a": 0, "b": 0, "total": 0, "pa": 0, "pb": 0, "mine": ""}
            if ok_ch:
                try:
                    with open(path_v, encoding="utf-8") as f:
                        votes = json.load(f)
                    a = votes.get("a", {}); b = votes.get("b", {})
                    out["a"] = len(a); out["b"] = len(b)
                    tot = out["a"] + out["b"]
                    out["total"] = tot
                    if tot:
                        out["pa"] = int(round(out["a"] * 100 / tot))
                        out["pb"] = 100 - out["pa"]
                    mine = str(self.headers.get("X-CH-UID") or "")
                    if mine in a: out["mine"] = "a"
                    elif mine in b: out["mine"] = "b"
                except FileNotFoundError: pass
                except Exception as e:
                    diag("vote read " + ch + " → " + str(e)[:120])
        elif not ok_ch:
            out = {"success": False, "error_message": "کد اتاق نامعتبر است"}
        else:
            side = str(body.get("side") or "").lower()
            if side not in ("a", "b"):
                out = {"success": False, "error_message": "گزینهٔ رأی باید a یا b باشد"}
            else:
                try:
                    os.makedirs(os.path.dirname(path_v), exist_ok=True)
                    votes = {"a": {}, "b": {}}
                    try:
                        with open(path_v, encoding="utf-8") as f:
                            old = json.load(f)
                        if isinstance(old, dict):
                            votes["a"] = old.get("a", {}) if isinstance(old.get("a", {}), dict) else {}
                            votes["b"] = old.get("b", {}) if isinstance(old.get("b", {}), dict) else {}
                    except Exception: pass
                    # uid فقط از توکن معتبر — X-CH-UID/body.uid جعلپذیر است (حفرهٔ ممیزی)
                    uid = str(authed_uid(self.headers) or "")
                    if not uid:
                        self.send_response(401); self._cors()
                        self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                        self._safe_write(json.dumps({"success": False, "auth_required": True,
                                                     "error_message": "برای رأیدادن باید با حساب خود وارد شده باشی — نشست معتبر پیدا نشد"}).encode())
                        return
                    if True:
                        votes["a"].pop(uid, None); votes["b"].pop(uid, None)
                        votes[side][uid] = {"name": str(body.get("name") or ""), "t": int(time.time())}
                        with open(path_v, "w", encoding="utf-8") as f:
                            json.dump(votes, f, ensure_ascii=False)
                        a, b = len(votes["a"]), len(votes["b"])
                        tot = a + b
                        out = {"success": True, "a": a, "b": b, "total": tot, "mine": side,
                               "pa": int(round(a * 100 / tot)) if tot else 0,
                               "pb": (100 - int(round(a * 100 / tot))) if tot else 0}
                        diag("vote " + ch + " → " + side)
                except Exception as e:
                    diag("vote write " + ch + " → " + str(e)[:120])
                    out = {"success": False, "error_message": "ثبت رأی موقتاً ممکن نشد"}
        self.send_response(200); self._cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store"); self.end_headers()
        self._safe_write(json.dumps(out, ensure_ascii=False).encode())

    def do_OPTIONS(self):
        self.send_response(204); self._cors(); self.end_headers()

    def do_GET(self):
        # ── پراکسی تصویر /img-proxy/<path> — فقط دامنهٔ کلودفرانت کلابهاوس، پارامتر فقط hash/path (بدون SSRF) ──
        # کش دیسکی ساده با max-age؛ ریشهٔ مشکل: کلودفرانت برای مرورگر کاربر ایرانی باز نمیشود ولی از سرور ما سبز است
        mip = re.match(r"^/img-proxy/([A-Za-z0-9._/-]+)$", self.path.split("?")[0])
        if mip:
            rel = mip.group(1).lstrip("/")
            if ".." in rel:
                self.send_response(400); self.end_headers(); return
            url = "https://d14u0p1qkech25.cloudfront.net/" + rel
            cdir = "img-cache"
            os.makedirs(cdir, exist_ok=True)
            key = hashlib.sha1(rel.encode()).hexdigest()
            cpath = os.path.join(cdir, key)
            ctype = "image/jpeg" if rel.endswith((".jpg", ".jpeg")) else ("image/png" if rel.endswith(".png") else "image/webp" if rel.endswith(".webp") else "binary/octet-stream")
            body = None
            if os.path.exists(cpath):
                age = time.time() - os.path.getmtime(cpath)
                if age < 7 * 86400:
                    with open(cpath, "rb") as f: body = _response_read_limited(f, MAX_IMAGE_RESPONSE)
            if body is None:
                try:
                    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
                    r = urllib.request.urlopen(req, timeout=10)
                    body = _response_read_limited(r, MAX_IMAGE_RESPONSE)
                    if r.status == 200 and body:
                        with open(cpath + ".tmp", "wb") as f: f.write(body)
                        os.replace(cpath + ".tmp", cpath)
                except Exception as e:
                    # fallback: کلادفرانت برای مسیرهای _thumbnail_ ایندکس‌شده 403 میدهد؛ نسخهٔ کامل همان تصویر 200 است
                    base_rel = re.sub(r"_thumbnail_\d*$", "", rel)
                    if base_rel != rel:
                        try:
                            req = urllib.request.Request("https://d14u0p1qkech25.cloudfront.net/" + base_rel, headers={"User-Agent": "Mozilla/5.0"})
                            r = urllib.request.urlopen(req, timeout=10)
                            body = _response_read_limited(r, MAX_IMAGE_RESPONSE)
                            if r.status == 200 and body:
                                with open(cpath + ".tmp", "wb") as f: f.write(body)
                                os.replace(cpath + ".tmp", cpath)
                        except Exception:
                            pass
                    if body is None:
                        diag("img-proxy " + rel[:80] + " → " + str(e)[:120])
                        self.send_response(502); self.send_header("Content-Type", "text/plain; charset=utf-8"); self.end_headers()
                        self._safe_write("تصویر در دسترس نیست".encode()); return
            if not body:
                self.send_response(502); self.end_headers(); return
            self.send_response(200); self._cors()
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "public, max-age=604800, immutable")
            self.end_headers()
            self.wfile.write(body)
            return
        # ── ریپلی: پاس‌خام رسانهٔ HLS — پلیلیست (/rp/<uuid_key>) و قطعههای صدا (/ra/…) ──
        # این مسیرها JSON نیستند و از گارد JSON پراکسی نمیگذرند؛ فایل صوتی جریانی است.
        # هاوسهای مجاز فقط دامنههای ریپلی کلابهاوساند (پراکسی باز نمیشود).
        mrp = re.match(r"^/rp/([A-Za-z0-9-]{8,64})$", self.path)
        mra = re.match(r"^/ra/([^?#]+)(\?[^?#]*)?$", self.path)
        if mrp or mra:
            # نرمالسازی /ra/: مشتری گاهی URL کامل میفرستد (بعد از /ra/) — فقط مسیر پس از دامنهٔ ریپلی معتبر است
            raw = (mra.group(1) or "") if mra else ""
            raw = re.sub(r"^https?:/+replay-audio\.clubhouseapi\.com/", "", raw)
            raw = re.sub(r"^https?:/+[^/]+/", "", raw) if raw.startswith("http") else raw
            raw = re.sub(r"^/+", "", raw)
            url = ("https://www.clubhouseapi.com/api/get_replay_playlist?uuid_key=" + mrp.group(1)) if mrp \
                else ("https://replay-audio.clubhouseapi.com/" + raw + (mra.group(2) or ""))
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
                r = urllib.request.urlopen(req, timeout=60)
                body = _response_read_limited(r, MAX_REPLAY_RESPONSE)
                if mrp:
                    # خطهای پلیلیست: قطعههای ts به مسیر پراکسی خودمان بازنویسی میشوند
                    lines = []
                    for ln in body.decode("utf-8", "replace").splitlines():
                        if ln.startswith("https://replay-audio.clubhouseapi.com/"):
                            ln = "/ra/" + ln[len("https://replay-audio.clubhouseapi.com/"):]
                        lines.append(ln)
                    body = "\n".join(lines).encode()
                    self.send_response(200); self.send_header("Content-Type", "application/vnd.apple.mpegurl")
                else:
                    self.send_response(200); self.send_header("Content-Type", "binary/octet-stream")
                self.send_header("Content-Length", str(len(body)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(body)
            except Exception as e:
                diag("replay-media " + self.path.split("?")[0] + " → " + str(e)[:120])
                self.send_response(502); self.send_header("Content-Type", "text/plain; charset=utf-8"); self.end_headers()
                self.wfile.write("خطا در دریافت رسانهٔ ریپلی".encode())
            return
        # GET /archive/status — وضعیت صف و کاتالوگ آرشیو (همان گارد /archive)
        if self.path.split("?")[0] == "/archive/status":
            if not _archive_gate_ok(self):
                self.send_response(404); self._cors(); self.end_headers(); return
            relay = _archive_upstream_relay(self)
            if relay is not None:
                code_a, raw_a = relay
                self.send_response(code_a); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Cache-Control", "no-store"); self.end_headers()
                self._safe_write(raw_a); return
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(json.dumps(_archive_status(), ensure_ascii=False).encode())
            return
        # GET /stats — دادهٔ عملیاتی فقط با توکن تشخیصی خصوصی.
        if self.path.split("?")[0] == "/stats":
            expected = os.environ.get("CH_DIAG_TOKEN", "")
            supplied = self.headers.get("X-Diag-Token", "")
            import hmac
            if not expected or not hmac.compare_digest(supplied, expected):
                self.send_response(404); self.send_header("Cache-Control", "no-store"); self.end_headers(); return
            self.send_response(200); self.send_header("Content-Type", "application/json; charset=utf-8")
            self._cors(); self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(json.dumps(metrics_snapshot(), ensure_ascii=False).encode())
            return
        # GET /registry — Compatibility Registry (سند 08): وضعیت مشاهدهشدهٔ endpointها با verdict قاعدهمند؛ همان گارد توکن.
        if self.path.split("?", 1)[0] == "/registry":
            expected = os.environ.get("CH_DIAG_TOKEN", "")
            supplied = self.headers.get("X-Diag-Token", "")
            import hmac
            if not expected or not hmac.compare_digest(supplied, expected):
                self.send_response(404); self.send_header("Cache-Control", "no-store"); self.end_headers(); return
            self.send_response(200); self.send_header("Content-Type", "application/json; charset=utf-8")
            self._cors(); self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(json.dumps(registry_snapshot(), ensure_ascii=False).encode())
            return
        if self.path.split("?", 1)[0] == "/diag":
            # Logs may contain operational metadata. Disable unless a private token is configured.
            expected = os.environ.get("CH_DIAG_TOKEN", "")
            supplied = self.headers.get("X-Diag-Token", "")
            import hmac
            if not expected or not hmac.compare_digest(supplied, expected):
                self.send_response(404); self.send_header("Cache-Control", "no-store"); self.end_headers(); return
            self.send_response(200); self.send_header("Content-Type", "application/json; charset=utf-8"); self._cors()
            self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(json.dumps(LOG, ensure_ascii=False).encode())
            return
        # GET /dossier/<uid> — صفحهٔ کارنامهٔ کاربر (فایبل) + GET /dossier/api?user_id=&period=
        md = re.match(r"^/dossier/(\d{1,20})$", self.path.split("?")[0])
        if md:
            body = open(os.path.join(STATIC, "app-dossier.html"), "rb").read()
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(body)
            return
        if self.path.split("?")[0] == "/dossier/api":
            # گیت واقعی: کارنامهٔ دادهٔ رفتاری است — فقط با توکن معتبر upstream (پرسوجوی /me)
            # و فقط برای کارنامهٔ خود کاربر واردشده باز میشود؛ بیرون = 403.
            auid = authed_uid(self.headers)
            if not auid:
                self.send_response(401); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(json.dumps({"success": False, "error_message": "برای دیدن کارنامه اول در کلاب‌وب وارد شو"}).encode())
                return
            import urllib.parse as _upd
            q_d = _upd.parse_qs(_upd.urlparse(self.path).query)
            uid_d = str((q_d.get("user_id") or [""])[0]).strip() or auid
            per_d = str((q_d.get("period") or ["7"])[0]).strip()
            if uid_d != auid:
                self.send_response(403); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(json.dumps({"success": False, "error_message": "کارنامهٔ کاربر دیگر برای همه باز نیست"}).encode())
                return
            out = dossier.api(uid_d, per_d)
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(json.dumps(out, ensure_ascii=False).encode())
            return
        # GET /af/health — endpoint سبک سلامت برای سوییچر ضدفیلتر (افزودنی؛ سبکترین پاسخ ممکن)
        if self.path.split("?")[0] in ("/af/health", "/healthz"):  # /healthz هم همان endpoint سلامت است (بوت‌استرپ کلاینت)
            # افزودنی: متریک داخلی داخل healthz — ok:true حفظ شده، فیلدهای تازه فقطافزودنی
            body = json.dumps({"ok": True}, ensure_ascii=False).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self._cors()
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self._safe_write(body)
            return
        # GET /login — فرم ورود از authmod.render_login_form() (auth/auth.py)
        if self.path.lstrip("/").split("?")[0] == "login":
            body = authmod.render_login_form().encode("utf-8")
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(body)
            return
        if self.path.startswith("/api/web_listener/"):
            return self._wl_gateway(None)  # فیبل: GET فقط state
                # ── دستهٔ ۲ اتاق (fible-room-games): مسیرهای محلی — آمار شنونده، بازی، جنگ ──
        if self.path.startswith("/roomstats"):
            q_s = up.parse_qs(up.urlparse(self.path).query)
            ch_s = str((q_s.get("channel") or [""])[0]).strip()
            out = {"success": _ROOMGAME_VALID.match(ch_s) is not None,
                   "stats": prof_stats(ch_s) if _ROOMGAME_VALID.match(ch_s) else []}
            return _room_local_json(self, out)
        if self.path.startswith("/roomgame?") or self.path == "/roomgame":
            q_g = up.parse_qs(up.urlparse(self.path).query)
            ch_g = str((q_g.get("channel") or [""])[0]).strip()
            return _room_local_json(self, room_game_state(ch_g))
        if self.path.startswith("/roombattle?") or self.path == "/roombattle":
            q_b = up.parse_qs(up.urlparse(self.path).query)
            ch_b = str((q_b.get("channel") or [""])[0]).strip()
            return _room_local_json(self, room_battle_state(ch_b))
        # ── Compatibility Registry (M6): فهرست مرکزی endpointهای مرده — تزریق DEAD_404 به UI ──
        if self.path.split("?")[0] == "/api/compat":
            try:
                with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "compat_registry.json"), encoding="utf-8") as f:
                    reg = json.load(f)
                body = json.dumps({"success": True, "updated": reg.get("updated", ""), "endpoints": reg.get("endpoints", [])}, ensure_ascii=False).encode()
                self.send_response(200); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Cache-Control", "max-age=300")
                self.send_header("Content-Length", str(len(body))); self.end_headers()
                self._safe_write(body)
            except Exception as e:
                self.send_response(200); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(json.dumps({"success": False, "endpoints": []}).encode())
            return
        if self.path.startswith("/api/"):
            return self._proxy(self.path[5:], None, "GET")
        # ── رسانهٔ خودی (fible-clip-rtmp) — کتابخانهٔ کلیپها + سرو فایل + وضعیت ادمین ──
        if self.path.split("?")[0] == "/clips":
            st = _media_status()
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
            self._safe_write(json.dumps(st, ensure_ascii=False).encode())
            return
        mcf = re.match(r"^/clips/([A-Za-z0-9._-]{1,120})$", self.path.split("?")[0])
        if mcf:
            fn = mcf.group(1)
            if ".." in fn or fn.startswith("."):
                self.send_response(404); self.end_headers(); return
            p = os.path.join(CLIPS_DIR, fn)
            if not os.path.isfile(p):
                self.send_response(404); self.send_header("Content-Type", "text/plain; charset=utf-8"); self.end_headers()
                self._safe_write("کلیپ پیدا نشد".encode()); return
            ctype = "audio/mpeg" if fn.endswith(".mp3") else ("video/mp4" if fn.endswith(".mp4") else "application/octet-stream")
            dl = "dl=1" in self.path
            body = open(p, "rb").read()
            self.send_response(200); self._cors()
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Accept-Ranges", "none")
            if dl:
                import urllib.parse as _upd2
                self.send_header("Content-Disposition", "attachment; filename*=UTF-8''" + _upd2.quote(fn))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)
            return
        if self.path.split("?")[0] == "/clipjob":
            import urllib.parse as _upc
            q_c = _upc.parse_qs(_upc.urlparse(self.path).query)
            jid = str((q_c.get("id") or [""])[0]).strip()
            if not re.fullmatch(r"[A-Za-z0-9-]{4,32}", jid) or jid not in CLIP_JOBS:
                self.send_response(404); self.send_header("Content-Type", "application/json; charset=utf-8"); self._cors(); self.end_headers()
                self._safe_write(json.dumps({"success": False, "error_message": "کار کلیپ پیدا نشد"}).encode()); return
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
            self._safe_write(json.dumps({"success": True, **CLIP_JOBS[jid]}, ensure_ascii=False).encode())
            return
        # GET /admin — UI ادمین رسانه (تنظیم مقصد RTMP، ریاستریم، ضبط، فهرست کلیپها)؛ گارد توکن تشخیصی
        if self.path.split("?")[0] == "/admin":
            import urllib.parse as _upa
            q_a = _upa.parse_qs(_upa.urlparse(self.path).query)
            if not _diag_token_ok(self, (q_a.get("t") or [""])[0]):
                self.send_response(404); self.end_headers(); return
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(_ADMIN_HTML.encode())
            return
        if self.path.split("?")[0] == "/admin/status":
            import urllib.parse as _ups
            q_s = _ups.parse_qs(_ups.urlparse(self.path).query)
            if not _diag_token_ok(self, (q_s.get("t") or [""])[0]):
                self.send_response(404); self.end_headers(); return
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
            self._safe_write(json.dumps(_media_status(), ensure_ascii=False).encode())
            return
        # GET /debate/log?channel= — خواندن لاگ نوبتهای زمانسنج مناظره
        if self.path.startswith("/debate/log"):
            import urllib.parse as _upd
            q_d = _upd.parse_qs(_upd.urlparse(self.path).query)
            ch_d = str((q_d.get("channel") or [""])[0]).strip()
            ok_d = bool(re.match(r"^[A-Za-z0-9]{5,32}$", ch_d))
            out = {"success": ok_d, "lines": []}
            if ok_d:
                try:
                    with open(os.path.join("stt-live", ch_d, "debate.jsonl"), encoding="utf-8") as f:
                        out["lines"] = [json.loads(l) for l in f if l.strip()][-500:]
                except FileNotFoundError: pass
                except Exception as e:
                    diag("debate read " + ch_d + " → " + str(e)[:120])
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(json.dumps(out, ensure_ascii=False).encode())
            return
        # ── GET /debate/vote?channel= — شمارش زندهٔ رأی A/B تماشاچیها ──
        if self.path.startswith("/debate/vote"):
            import urllib.parse as _upv
            q_v = _upv.parse_qs(_upv.urlparse(self.path).query)
            ch_v = str((q_v.get("channel") or [""])[0]).strip()
            self._debate_vote(ch_v, {})
            return
        # ── GET /roomlink?channel= — لینک معرفیشدهٔ مدیر اتاق (سرویس خودی) ──
        if self.path.startswith("/roomlink"):
            import urllib.parse as _upl
            q_l = _upl.parse_qs(_upl.urlparse(self.path).query)
            ch_l = str((q_l.get("channel") or [""])[0]).strip()
            out = {"success": False, "url": ""}
            if re.match(r"^[A-Za-z0-9]{5,32}$", ch_l):
                try:
                    with open(os.path.join("stt-live", ch_l, "roomlink.json"), encoding="utf-8") as f:
                        d = json.load(f)
                    out = {"success": True, "url": str(d.get("url") or ""), "by": str(d.get("uid") or ""), "t": d.get("t") or 0}
                except (FileNotFoundError, ValueError): pass
                except Exception as e:
                    diag("roomlink read " + ch_l + " → " + str(e)[:120])
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(json.dumps(out, ensure_ascii=False).encode())
            return
        # ── سرویس رونویسی ریپلی (/stt/…) — بدون عبور از پراکسی upstream؛ توکن درخواستدهنده ──
        if self.path.startswith("/stt/"):
            try:
                import urllib.parse as _up
                q = _up.parse_qs(_up.urlparse(self.path).query)
                ep = self.path[5:].split("?")[0]
                if ep == "status":
                    out = stt_service.status((q.get("channel") or [""])[0])
                elif ep == "transcript":
                    out = stt_service.transcript((q.get("channel") or [""])[0])
                elif ep == "live/lines":
                    out = stt_live.lines((q.get("channel") or [""])[0],
                                         int((q.get("since") or ["0"])[0] or 0))
                else:
                    out = {"success": False, "error_message": "درخواست رونویسی ناشناخته"}
                    self.send_response(404)
                    self.send_header("Content-Type", "application/json; charset=utf-8"); self._cors(); self.end_headers()
                    self._safe_write(json.dumps(out).encode())
                    return
                self.send_response(200); self.send_header("Content-Type", "application/json; charset=utf-8"); self._cors(); self.end_headers()
                self._safe_write(json.dumps(out, ensure_ascii=False).encode())
            except Exception as e:
                diag("stt GET " + self.path.split("?")[0] + " → " + str(e)[:120])
                self.send_response(502); self._cors()
                self.send_header("X-CH-Error-Class", classify_network_error(e))
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(json.dumps({"success": False, "error_message": "سرویس رونویسی موقتاً در دسترس نیست"}).encode())
            return
        if self.path.startswith("/resolve?"):
            q = up.parse_qs(up.urlsplit(self.path).query)
            target = (q.get("url") or [""])[0]
            code = ""
            status = 200
            try:
                html = _fetch_resolve_page(target)
                m = re.search(r'"channel":"([A-Za-z0-9]+)"', html)
                code = m.group(1) if m else ""
            except ValueError:
                status = 400
            except Exception as e:
                diag("resolve rejected/failed: " + type(e).__name__)
                status = 502
            self.send_response(status); self.send_header("Content-Type", "application/json; charset=utf-8"); self._cors()
            self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(json.dumps({"channel": code, "success": status == 200}).encode())
            return
        # ── مسیرهای عمومی کلاب‌وب (بدون login): /r/<کد> اتاق · /h/<id> هاوس · /u/<id> پروفایل ──
        # صفحهٔ کوچکی سرو میشود که نوع و شناسه را در localStorage میگذارد و به وباپ میرود؛
        # وباپ پس از login مصرف میکند (اتاق = join بعد از login).
        mdp = re.match(r"^/(r|h|u)/([A-Za-z0-9_-]{3,64})$", self.path.split("?")[0])
        if mdp:
            t, ident = mdp.group(1), mdp.group(2)
            # OGP فارسی برای اشتراکگذاری در پیامرسانها: تیتر/توضیح + عکس مطلق از هدر Host
            ogt = {"r": "ورود به اتاق زنده در کلاب‌وب",
                   "h": "هاوس در کلاب‌وب",
                   "u": "نمایه کاربر در کلاب‌وب"}[t]
            ogd = {"r": "این لینک اتاق زنده را مستقیم در کلاب‌وب باز میکند — بدون VPN",
                   "h": "این لینک صفحهٔ هاوس را در کلاب‌وب باز میکند — بدون VPN",
                   "u": "این لینک نمایهٔ کاربر را در کلاب‌وب باز میکند — بدون VPN"}[t]
            host = (self.headers.get("Host") or "").strip()
            # Host is untrusted input; never interpolate arbitrary bytes into an HTML attribute.
            safe_host = host if re.fullmatch(r"[A-Za-z0-9.-]{1,253}(?::[0-9]{1,5})?", host) else ""
            ogimg = f"https://{safe_host}/static/og.png" if safe_host and safe_host != "localhost" else "/static/og.png"
            # alias → شکل canonical جدید (فاز ۱ روتر URL): لینک پخششدهٔ قدیمی سرجای خودش میماند (OGP دستنخورده)
            # ولی کاربر به مسیر واقعی وباپ میرود؛ ch_deeplink هم نوشته میشود (سازگاری با نسخهٔ قدیمی صفحه)
            cano = {"r": "/room/", "h": "/house/", "u": "/user/"}[t] + ident
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store"); self.end_headers()
            page = ("<!doctype html><html lang=\"fa\" dir=\"rtl\"><head><meta charset=\"utf-8\">"
                    "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">"
                    "<meta property=\"og:title\" content=\"" + ogt + "\">"
                    "<meta property=\"og:description\" content=\"" + ogd + "\">"
                    "<meta property=\"og:image\" content=\"" + ogimg + "\">"
                    "<meta property=\"og:site_name\" content=\"کلاب‌وب\">"
                    "<meta name=\"theme-color\" content=\"#F2F2F7\">"
                    "<title>" + ogt + "</title></head><body style=\"background:#f2f2f7;font-family:sans-serif;color:#333;text-align:center;padding-top:40vh\">در حال باز کردن کلاب‌وب…</body>"
                    "<script>try{localStorage.setItem('ch_deeplink',JSON.stringify({type:'" + t + "',id:'" + ident + "',t:Date.now()}))}catch(e){}location.replace('" + cano + "');</script></html>")
            self._safe_write(page.encode())
            return
        name = self.path.lstrip("/").split("?")[0].split("#")[0]
        # ── SPA fallback (فاز ۱ روتر URL): مسیرهای اصلی وباپ → index.html (بدون OGP)؛
        # روتر کلاینت (ROUTE_TABLE در app.js) مسیر را میفهمد. nginx دستنخورده است.
        # مسیرهای کوتاه /r /h /u بالاتر با OGP خودشان سرو میشوند — هرگز به این شاخه نمیروند.
        SPA_PREFIXES = ("/room/", "/house/", "/user/", "/replay/", "/live", "/chats", "/friends",
                        "/notifications", "/activities", "/explore/", "/topic/", "/events",
                        "/my-houses", "/replays", "/settings", "/login")
        _spa = self.path.split("?")[0].split("#")[0]
        if _spa != "/" and _spa.startswith(SPA_PREFIXES):
            name = "index.html"
        if not name:
            name = "index.html"
        # فایلهای استاتیک تودرتو (مثل /img/logo-96.jpg) — مسیر نسبی امن بدون traversal
        _rel = name.lstrip("/") if name != "index.html" else "index.html"
        if name == "index.html":
            p = os.path.join(STATIC, "index.html")
        else:
            _cand = os.path.realpath(os.path.join(STATIC, _rel))
            p = _cand if _cand.startswith(os.path.realpath(STATIC) + os.sep) else ""
        if os.path.isfile(p):
            ct = {"html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8"}.get(name.rsplit(".", 1)[-1], "application/octet-stream")
            body = open(p, "rb").read()
            self.send_response(200); self.send_header("Content-Type", ct)
            has_bust = "v=" in (self.path.split("?", 1)[1] if "?" in self.path else "")
            if name == "index.html" or not has_bust:
                # HTML و فایل بدون bust همیشه تازه؛ فایل bustدار (js/css/کتابخانه) کش طولانی‌مدت چون bust نسخه را عوض میکند
                self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
                self.send_header("Pragma", "no-cache")
            else:
                self.send_header("Cache-Control", "public, max-age=31536000, immutable")
            # فشردهسازی: app.js/hls.min.js متنی و بزرگاند — بدون gzip بیش از ~1.2MB منتقل میشد
            if "gzip" in (self.headers.get("Accept-Encoding") or "") and ct.endswith(("javascript; charset=utf-8", "css; charset=utf-8")):
                body = gzip.compress(body, 6)
                self.send_header("Content-Encoding", "gzip")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            self.send_response(404); self.end_headers(); self.wfile.write(b"404")

    def do_POST(self):
        # ── موقت REA-delivery: آپلود تصویر اسکرینشات با گارد توکن diag — پس از ارسال حذف میشود ──
        if self.path == "/diag-upload":
            tok = (self.headers.get("X-Diag-Token") or "")
            if not _diag_token_ok(self, tok):
                self.send_response(403); self.send_header("Content-Length", "0"); self.end_headers(); return
            try:
                ln = int(self.headers.get("Content-Length") or 0)
                if ln <= 0 or ln > 2 * 1024 * 1024:
                    raise ValueError("bad size")
                raw = _read_limited(self.rfile, ln, 2 * 1024 * 1024)
                name = (self.headers.get("X-File-Name") or "shot.png")
                if not re.fullmatch(r"[A-Za-z0-9._-]{1,64}", name):
                    raise ValueError("bad name")
                if not (name.endswith(".png") or name.endswith(".jpg")):
                    raise ValueError("bad ext")
                d = os.path.join(STATIC, "shots")
                os.makedirs(d, exist_ok=True)
                open(os.path.join(d, name), "wb").write(raw)
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len('{"ok":true}')))
                self.end_headers(); self.wfile.write(b'{"ok":true}')
            except Exception as e:
                msg = ('{"ok":false,"err":"' + str(e)[:60] + '"}').encode()
                self.send_response(400); self.send_header("Content-Length", str(len(msg))); self.end_headers(); self.wfile.write(msg)
            return
        # ── آپلود multipart گفتگو (پیام صوتی) — بدنهٔ raw با Content-Type مرکل خودش به upstream پاس میشود ──
        if self.path.startswith("/api/upload/"):
            try:
                ln = int(self.headers.get("Content-Length") or 0)
                raw = _read_limited(self.rfile, ln, MAX_UPLOAD_BODY)
            except (ValueError, OverflowError):
                self.send_response(413); self._cors(); self.end_headers(); return
            ep = self.path[len("/api/upload/"):]
            diag(f"upload multipart {ep} حجم={len(raw)}")
            req = urllib.request.Request(UP + ep, data=raw, method="POST")
            req.add_header("Content-Type", self.headers.get("Content-Type") or "multipart/form-data")
            req.add_header("User-Agent", "clubhouse/android/1039613 (Android 13; API 33)")
            req.add_header("CH-AppVersion", "26.12.08"); req.add_header("CH-AppBuild", "1039613")
            req.add_header("CH-Locale", "en_US"); req.add_header("CH-Languages", "en-US;q=1")
            req.add_header("CH-DeviceId", ch_device_for(self.headers.get("X-CH-UID") or "", self.headers.get("X-CH-DeviceId")))
            req.add_header("CH-UserID", self.headers.get("X-CH-UID") or "<0>")
            sess = ch_session_for(self.headers.get("X-CH-UID") or "")
            if sess: req.add_header("CH-Session-Id", sess)
            tok = self.headers.get("X-CH-Token") or ""
            if tok: req.add_header("Authorization", f"Token {tok}")
            try:
                r = urllib.request.urlopen(req, timeout=60)
                body = _response_read_limited(r, MAX_PROXY_RESPONSE)
                if r.headers.get("Content-Encoding") == "gzip": body = _gzip_decompress_limited(body, MAX_PROXY_RESPONSE)
                if not is_json_bytes(body):
                    body = json.dumps({"success": False, "error_message": fa_upstream_msg(r.status)}).encode()
                diag(f"upload {ep} → {r.status}")
                self.send_response(r.status); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(body)
            except urllib.error.HTTPError as e:
                raw2 = e.read(MAX_PROXY_RESPONSE + 1)
                if len(raw2) > MAX_PROXY_RESPONSE: raw2 = b""
                try:
                    if e.headers.get("Content-Encoding") == "gzip": raw2 = _gzip_decompress_limited(raw2, MAX_PROXY_RESPONSE)
                except Exception: pass
                if not is_json_bytes(raw2):
                    raw2 = json.dumps({"success": False, "error_message": fa_upstream_msg(e.code)}).encode()
                diag(f"upload {ep} → {e.code}")
                self.send_response(e.code); self._cors()
                self.send_header("X-CH-Error-Class", classify_http_status(e.code))
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(raw2)
            except Exception as e:
                diag(f"upload {ep} → شکست: {e}")
                self.send_response(502); self._cors()
                self.send_header("X-CH-Error-Class", classify_network_error(e))
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(json.dumps({"success": False, "error_message": fa_upstream_msg(502)}).encode())
            return
        # ── endpointهای auth خودمان (/auth/…) — ماژول مستقل auth/auth.py، بیرون از پراکسی ──
        if self.path.startswith("/auth/"):
            raw = self._read_request_body(MAX_JSON_BODY)
            if raw is None: return
            try: body = json.loads(raw.decode("utf-8", "replace"))
            except ValueError: body = {}
            status, payload = authmod.handle(self.path, body, diag)
            diag(f"auth {self.path.split('?')[0]} → {status}")
            self.send_response(status); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self._safe_write(json.dumps(payload, ensure_ascii=False).encode())
            return
        # ── POST /archive/enqueue — ثبت در صف آرشیو (فاز ۱: فقط رکورد؛ هیچ ترنسکدی روی این سرور) ──
        if self.path.split("?")[0] == "/archive/enqueue":
            if not _archive_gate_ok(self):
                self.send_response(404); self._cors(); self.end_headers(); return
            relay = _archive_upstream_relay(self)
            if relay is not None:
                code_a, raw_a = relay
                self.send_response(code_a); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("Cache-Control", "no-store"); self.end_headers()
                self._safe_write(raw_a); return
            raw_a = self._read_request_body(MAX_JSON_BODY)
            if raw_a is None: return
            try: body_a = json.loads(raw_a.decode("utf-8", "replace"))
            except ValueError: body_a = {}
            if not isinstance(body_a, dict): body_a = {}
            code_a, payload_a = _archive_enqueue(body_a)
            self.send_response(code_a); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(json.dumps(payload_a, ensure_ascii=False).encode())
            return
        if not self.path.startswith("/api/"):
            # ── POST /stt/live — چانک صوتی لایو هر گوینده → صف مشترک رونویسی ──
        # ── POST /keepalive-log — لاگ نشست همیشه‌زندهٔ کلاینت (فقط-افزودنی در keepalive.log) ──
            if self.path.startswith("/keepalive-log"):
                try:
                    ka_body = json.loads(self._read_request_body(8192) or b"{}")
                except ValueError:
                    ka_body = {}
                if isinstance(ka_body, dict):
                    rec = {"t": time.time(),
                           "ev": str(ka_body.get("ev") or "")[:40],
                           "status": ka_body.get("status"),
                           "uid": str(ka_body.get("uid") or "")[:16],
                           "note": str(ka_body.get("note") or "")[:120]}
                    try:
                        with open("keepalive.log", "a", encoding="utf-8") as f:
                            f.write(json.dumps(rec, ensure_ascii=False) + "\n")
                        diag("keepalive " + rec["ev"] + " " + str(rec["status"]) + " uid=" + rec["uid"])
                    except OSError as e:
                        diag("keepalive log write fail: " + str(e)[:120])
                self.send_response(204); self._cors(); self.end_headers()
                return
            if self.path.startswith("/stt/live"):
                raw_l = self._read_request_body(8 * 1024 * 1024)
                if raw_l is None: return
                try: live_body = json.loads(raw_l.decode("utf-8", "replace"))
                except ValueError: live_body = {}
                if not isinstance(live_body, dict): live_body = {}
                if self.path.startswith("/stt/live/end"):
                    out = stt_live.end(live_body.get("channel") or "")
                else:
                    out = stt_live.submit(live_body.get("channel") or "",
                                          live_body.get("uid") or "",
                                          live_body.get("name") or "",
                                          live_body.get("audio") or "",
                                          live_body.get("fmt") or "webm")
                diag(f"stt live {live_body.get('channel')} → queued={out.get('queued')}")
                self.send_response(200); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(json.dumps(out, ensure_ascii=False).encode())
                return
            # ── POST /stt/queue — صف رونویسی ریپلی (توکن درخواستدهنده برای join سمت سرور) ──
            if self.path.startswith("/stt/queue"):
                raw_stt = self._read_request_body(MAX_JSON_BODY)
                if raw_stt is None: return
                try: stt_body = json.loads(raw_stt.decode("utf-8", "replace"))
                except ValueError: stt_body = {}
                if not isinstance(stt_body, dict): stt_body = {}
                tok = self.headers.get("X-CH-Token") or ""
                out = stt_service.enqueue(stt_body.get("channel") or "", tok,
                                          self.headers.get("X-CH-UID") or "<0>",
                                          stt_body.get("dur_ms") or 0,
                                          bool(stt_body.get("full")))
                diag(f"stt queue {stt_body.get('channel')} → {out.get('state')}")
                self.send_response(200); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(json.dumps(out, ensure_ascii=False).encode())
                return
            # ── POST /rpclip — کلیپسازی ریپلی با ffmpeg سمت سرور (fible-clip-rtmp) ──
            # بدنه: {uuid_key, start, end, fmt: mp3|mp4, name} → کار پسزمینه؛ وضعیت با GET /clipjob?id=
            if self.path.startswith("/rpclip"):
                raw_cl = self._read_request_body(MAX_JSON_BODY)
                if raw_cl is None: return
                try: cl_body = json.loads(raw_cl.decode("utf-8", "replace"))
                except ValueError: cl_body = {}
                if not isinstance(cl_body, dict): cl_body = {}
                ukey = str(cl_body.get("uuid_key") or "").strip()
                if not re.fullmatch(r"[A-Za-z0-9-]{8,64}", ukey):
                    self.send_response(200); self._cors()
                    self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                    self._safe_write(json.dumps({"success": False, "error_message": "شناسهٔ پلیلیست ریپلی نامعتبر است"}).encode())
                    return
                try:
                    start = float(cl_body.get("start") or 0); end = float(cl_body.get("end") or 0)
                except (TypeError, ValueError):
                    start, end = 0.0, 0.0
                fmt = cl_body.get("fmt") if cl_body.get("fmt") in ("mp3", "mp4") else "mp3"
                name = re.sub(r'[\\/:*?"<>|\r\n]', " ", str(cl_body.get("name") or "کلیپ")).strip()[:120] or "کلیپ"
                if end - start < 1 or end - start > CLIP_MAX_SECONDS:
                    self.send_response(200); self._cors()
                    self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                    self._safe_write(json.dumps({"success": False, "error_message": "بازهٔ کلیپ باید بین ۱ ثانیه و ۱۵ دقیقه باشد"}).encode())
                    return
                jid = str(uuid.uuid4()).replace("-", "")[:16]
                CLIP_JOBS[jid] = {"state": "run", "name": name, "fmt": fmt, "err": "", "url": "", "size": 0, "step": [0, 0], "t": int(time.time())}
                threading.Thread(target=_clip_worker, args=(jid, ukey, start, end, fmt, name), daemon=True).start()
                diag(f"rpclip start {jid} {start:.0f}-{end:.0f}s {fmt}")
                self.send_response(200); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(json.dumps({"success": True, "id": jid}).encode())
                return
            # ── POST /admin/op — کنشهای ادمین رسانه: ذخیرهٔ مقصد RTMP، ریاستریم، ضبط (گارد توکن) ──
            if self.path.startswith("/admin/op"):
                import urllib.parse as _upo
                q_o = _upo.parse_qs(_upo.urlparse(self.path).query)
                if not _diag_token_ok(self, (q_o.get("t") or [""])[0]):
                    self.send_response(404); self.end_headers(); return
                raw_op = self._read_request_body(MAX_JSON_BODY)
                if raw_op is None: return
                try: op_body = json.loads(raw_op.decode("utf-8", "replace"))
                except ValueError: op_body = {}
                if not isinstance(op_body, dict): op_body = {}
                op = str(op_body.get("op") or "")
                out = {"success": False, "error_message": "کنش ناشناخته"}
                try:
                    if op == "save_rtmp":
                        u = str(op_body.get("url") or "").strip()
                        if re.match(r"^rtmps?://[A-Za-z0-9._~:/?#\[\]@!$&'()*+,;=%-]+$", u):
                            _media_json_save(RTMP_CFG_PATH, {"url": u, "t": int(time.time())})
                            out = {"success": True, "message": "مقصد RTMP ذخیره شد"}
                        else:
                            out = {"success": False, "error_message": "آدرس باید با rtmp:// یا rtmps:// شروع شود"}
                    elif op == "rtmp_start":
                        dest = _rtmp_dest()
                        if not dest: out = {"success": False, "error_message": "اول مقصد RTMP را ذخیره کن"}
                        elif RTMP_PROC[0] and RTMP_PROC[0].get("p") and RTMP_PROC[0]["p"].poll() is None:
                            out = {"success": False, "error_message": "یک ریاستریم فعال است — اول متوقفش کن"}
                        else:
                            src = str(op_body.get("src") or "").strip()
                            if not src:
                                rr = REC_PROC[0]
                                if rr and rr.get("file") and os.path.isfile(rr["file"]): src = rr["file"]
                            if not src:
                                out = {"success": False, "error_message": "منبع استریم بده یا یک ضبط فعال داشته باش"}
                            elif not (re.match(r"^https?://", src) or (os.path.isfile(src) and src.startswith(os.path.abspath(MEDIA_DIR)))):
                                out = {"success": False, "error_message": "منبع نامعتبر — URL استریم یا فایل ضبط خودی"}
                            else:
                                rp2 = subprocess.Popen(
                                    ["ffmpeg", "-hide_banner", "-loglevel", "error", "-re", "-i", src,
                                     "-c:a", "aac", "-b:a", "128k", "-f", "flv", dest],
                                    stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                                RTMP_PROC[0] = {"p": rp2, "src": src, "t": time.time()}
                                threading.Thread(target=lambda: (rp2.wait(), diag(f"rtmp exit rc={rp2.returncode}")), daemon=True).start()
                                diag(f"rtmp start → {dest} src={src[:60]}")
                                out = {"success": True, "message": "ریاستریم آغاز شد"}
                    elif op == "rtmp_stop":
                        if RTMP_PROC[0] and RTMP_PROC[0].get("p") and RTMP_PROC[0]["p"].poll() is None:
                            _kill_proc(RTMP_PROC[0]); RTMP_PROC[0] = None
                            out = {"success": True, "message": "ریاستریم متوقف شد"}
                        else:
                            out = {"success": True, "message": "ریاستریم فعالی نبود"}
                    elif op == "rec_start":
                        if REC_PROC[0] and REC_PROC[0].get("p") and REC_PROC[0]["p"].poll() is None:
                            out = {"success": False, "error_message": "یک ضبط فعال است — اول متوقفش کن"}
                        else:
                            src = str(op_body.get("src") or "").strip()
                            ch = re.sub(r"[^A-Za-z0-9-]", "", str(op_body.get("channel") or ""))[:32]
                            if not re.match(r"^https?://\S+$", src):
                                out = {"success": False, "error_message": "منبع ضبط باید یک URL استریم http(s) باشد"}
                            else:
                                rid = str(uuid.uuid4()).replace("-", "")[:16]
                                rec_f = os.path.join(REC_DIR, rid + ".m4a")
                                rp3 = subprocess.Popen(
                                    ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", src,
                                     "-t", str(REC_MAX_SECONDS), "-vn", "-c:a", "aac", "-b:a", "96k", rec_f],
                                    stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                                REC_PROC[0] = {"p": rp3, "id": rid, "src": src, "channel": ch, "file": rec_f, "t": time.time()}
                                _media_json_save(REC_PATH, {"id": rid, "src": src, "channel": ch, "file": rec_f, "t": time.time()})
                                diag(f"rec start {ch or rid} src={src[:60]} max={REC_MAX_SECONDS}s")
                                out = {"success": True, "message": "ضبط آغاز شد", "id": rid}
                    elif op == "rec_stop":
                        rr = REC_PROC[0]
                        if rr and rr.get("p") and rr["p"].poll() is None:
                            try: os.remove(REC_PATH)
                            except Exception: pass
                            ent = rr; REC_PROC[0] = None
                            res = _finalize_recording(ent)
                            out = {"success": True, "message": "ضبط تمام و به کلیپهای داخلی اضافه شد" if res else "ضبط تمام شد ولی فایل قابل تبدیل نبود", "clip": res}
                        else:
                            out = {"success": True, "message": "ضبط فعالی نبود"}
                except Exception as e:
                    diag(f"admin/op {op} → {str(e)[:160]}")
                    out = {"success": False, "error_message": "اجرای کنش ناموفق بود"}
                self.send_response(200); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(json.dumps(out, ensure_ascii=False).encode())
                return
            # ── POST /rpmp3?name=… — ریمکس قطعههای TS ریپلی به MP3 (ffmpeg سمت سرور، خروجی audio/mpeg) ──
        # بدنه: MPEG-TS چسبیده از مشتری (قطعههای /ra/)؛ خروجی: MP3 تکجریانی برای ذخیره در دستگاه.

        if self.path.startswith("/rpmp3"):
            # import محلی حذف شد — threading/subprocess سطح ماژول در دسترس است؛ ایمپورت محلی متغیر
            # محلی میساخت و همهٔ مسیرهای دیگر do_POST (مثل /rpclip) را UnboundLocalError می‌داد
            from urllib.parse import urlparse, parse_qs, quote
            _q = parse_qs(urlparse(self.path).query)
            raw_name = (_q.get("name") or ["ریپلی"])[0]
            safe_name = re.sub(r'[\\/:*?"<>|\r\n]', " ", raw_name).strip()[:120] or "ریپلی"
            try:
                ln = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                ln = 0
            if ln <= 0 or ln > MAX_RPDL_BODY:
                self.send_response(413); self._cors(); self.end_headers(); return
            try:
                p = subprocess.Popen(
                    ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", "pipe:0",
                     "-vn", "-codec:a", "libmp3lame", "-b:a", "128k", "-f", "mp3", "pipe:1"],
                    stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
            except Exception as e:
                diag("rpmp3 spawn → " + str(e)[:120])
                self.send_response(502); self._cors(); self.end_headers(); return
            out_buf = bytearray()
            out_done = threading.Event()
            def _drain():
                while True:
                    b = p.stdout.read(65536)
                    if not b: break
                    out_buf.extend(b)
                out_done.set()
            t = threading.Thread(target=_drain, daemon=True); t.start()
            sent = 0; pump_fail = False
            try:
                while sent < ln:
                    chunk = self.rfile.read(min(262144, ln - sent))
                    if not chunk: break
                    p.stdin.write(chunk); sent += len(chunk)
            except Exception:
                pump_fail = True
            finally:
                try: p.stdin.close()
                except Exception: pass
            out_done.wait(timeout=600); t.join(timeout=5)
            if pump_fail or p.returncode not in (0, None) or not len(out_buf):
                diag(f"rpmp3 remux fail rc={p.returncode} out={len(out_buf)}")
                self.send_response(502); self._cors(); self.end_headers(); return
            diag(f"rpmp3 {safe_name[:40]} → {len(out_buf)} bytes")
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "audio/mpeg")
            self.send_header("Content-Length", str(len(out_buf)))
            self.send_header("Content-Disposition", "attachment; filename*=UTF-8''" + quote(safe_name) + ".mp3")
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self._safe_write(bytes(out_buf))
            return
            # ── POST /debate/log — لاگ نوبتهای زمانسنج مناظره، فقط-افزودنی در stt-live/<channel>/debate.jsonl ──
        if self.path.startswith("/debate/log"):
            raw_d = self._read_request_body(MAX_JSON_BODY)
            if raw_d is None: return
            try: dbt_body = json.loads(raw_d.decode("utf-8", "replace"))
            except ValueError: dbt_body = {}
            if not isinstance(dbt_body, dict): dbt_body = {}
            ch_d = str(dbt_body.get("channel") or "").strip()
            ok_ch = bool(re.match(r"^[A-Za-z0-9]{5,32}$", ch_d))
            if self.command == "GET" or self.headers.get("X-DBT-READ") == "1":
                out = {"success": ok_ch, "lines": []}
                if ok_ch:
                    try:
                        with open(os.path.join("stt-live", ch_d, "debate.jsonl"), encoding="utf-8") as f:
                            out["lines"] = [json.loads(l) for l in f if l.strip()][-500:]
                    except FileNotFoundError: pass
                    except Exception as e:
                        diag("debate read " + ch_d + " → " + str(e)[:120])
            elif not ok_ch:
                out = {"success": False, "error_message": "کد اتاق نامعتبر است"}
            else:
                try:
                    d = os.path.join("stt-live", ch_d)
                    os.makedirs(d, exist_ok=True)
                    rec = {"t": int(time.time()), "uid": str(dbt_body.get("uid") or ""), "name": str(dbt_body.get("name") or ""),
                           "dur_s": dbt_body.get("dur_s") or 0, "by": str(dbt_body.get("by") or ""), "kind": str(dbt_body.get("kind") or "turn")}
                    with open(os.path.join(d, "debate.jsonl"), "a", encoding="utf-8") as f:
                        f.write(json.dumps(rec, ensure_ascii=False) + "\n")
                    out = {"success": True, "saved": True}
                except Exception as e:
                    diag("debate append " + ch_d + " → " + str(e)[:120])
                    out = {"success": False, "error_message": "ذخیرهٔ لاگ نوبتها موقتاً ممکن نشد"}
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
            self._safe_write(json.dumps(out, ensure_ascii=False).encode())
            return
        # ── POST /roomlink — ثبت/حذف لینک معرفی فقط توسط توکن معتبر (مدیر بودن سمت کلاینت چک میشود) ──
        if self.path.startswith("/roomlink"):
            raw_l = self._read_request_body(MAX_JSON_BODY)
            if raw_l is None: return
            try: rl_body = json.loads(raw_l.decode("utf-8", "replace"))
            except ValueError: rl_body = {}
            if not isinstance(rl_body, dict): rl_body = {}
            ch_l = str(rl_body.get("channel") or "").strip()
            url_l = str(rl_body.get("url") or "").strip()
            uid_l = authed_uid(self.headers)
            if not uid_l:
                out = {"success": False, "error_message": "برای گذاشتن لینک باید وارد حساب شده باشی"}
            elif not re.match(r"^[A-Za-z0-9]{5,32}$", ch_l):
                out = {"success": False, "error_message": "کد اتاق نامعتبر است"}
            elif url_l and not re.match(r"^https?://[^\s]{4,500}$", url_l):
                out = {"success": False, "error_message": "لینک باید با http/https شروع شود"}
            else:
                try:
                    d = os.path.join("stt-live", ch_l)
                    os.makedirs(d, exist_ok=True)
                    if url_l:
                        with open(os.path.join(d, "roomlink.json"), "w", encoding="utf-8") as f:
                            json.dump({"url": url_l, "uid": uid_l, "t": int(time.time())}, f, ensure_ascii=False)
                        out = {"success": True, "saved": True}
                    else:
                        try: os.remove(os.path.join(d, "roomlink.json"))
                        except FileNotFoundError: pass
                        out = {"success": True, "cleared": True}
                except Exception as e:
                    diag("roomlink write " + ch_l + " → " + str(e)[:120])
                    out = {"success": False, "error_message": "ذخیرهٔ لینک موقتاً ممکن نشد"}
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
            self._safe_write(json.dumps(out, ensure_ascii=False).encode())
            return
        # ── POST /debate/vote — رأی A/B شنونده (هر شناسه یک رأی، تغییر رأی آزاد) ──
        if self.path.startswith("/debate/vote"):
            raw_v = self._read_request_body(MAX_JSON_BODY)
            if raw_v is None: return
            try: v_body = json.loads(raw_v.decode("utf-8", "replace"))
            except ValueError: v_body = {}
            if not isinstance(v_body, dict): v_body = {}
            self._debate_vote(str(v_body.get("channel") or "").strip(), v_body)
            return
            self.send_response(404); self.end_headers(); return
        try:
            ln = int(self.headers.get("Content-Length") or 0)
            body = _read_limited(self.rfile, ln, MAX_JSON_BODY) if ln else b"{}"
        except (ValueError, OverflowError):
            self.send_response(413); self._cors(); self.end_headers(); return
        ep = self.path[5:]
        if self.path.startswith("/api/web_listener/"):
            try: wl_body = json.loads(body.decode("utf-8", "replace")) if body else {}
            except ValueError: wl_body = {}
            if not isinstance(wl_body, dict): wl_body = {}
            return self._wl_gateway(wl_body)  # فیبل: درگاه شنوندهٔ وب — قبل از پراکسی عمومی
                # ── دستهٔ ۲ اتاق (fible-room-games): اقدامهای بازی و جنگ — قبل از پراکسی عمومی ──
        if self.path.startswith("/roomgame") or self.path.startswith("/roombattle"):
            try: act_body = json.loads(body.decode("utf-8", "replace")) if body else {}
            except ValueError: act_body = {}
            if not isinstance(act_body, dict): act_body = {}
            ch_a = str(act_body.get("channel") or "").strip()
            is_game = self.path.startswith("/roomgame")
            out = (room_game_action if is_game else room_battle_action)(ch_a, act_body)
            return _room_local_json(self, out, 200)
        name = ep.split("?")[0]
        # endpointهای GET-فقط: با POST فرستاده شده باشند خودکار به GET با همان querystring تبدیل میشوند
        if name in GET_ONLY:
            diag(f"تبدیل POST→GET: {name}")
            return self._proxy(ep, None, "GET")
        return self._proxy(ep, body, "POST")

    def _proxy(self, ep, body, method, _retried=False, base=None):
        self._wl_status = 0  # فیبل: کد واقعی upstream برای درگاه web_listener ثبت میشود
        tok = self.headers.get("X-CH-Token") or ""
        # additive: زنجیرهٔ تهران→اصلی — وقتی تهران خودش Authorization: Token میفرستد، آن را بپذیر
        if not tok:
            auth = self.headers.get("Authorization") or ""
            tok = auth[6:].strip() if auth.lower().startswith("token ") else (auth.strip() if auth and not auth.lower().startswith(("bearer", "basic")) else "")
        uid = self.headers.get("X-CH-UID") or "<0>"
        url = (base + ep) if base else (UP + ep)  # فیبل: درگاه web_listener روی پایهٔ web_api/ وب
        ep_name = ep.split("?")[0]
        # Always let Clubhouse decide endpoint availability; do not shadow upstream 404/403.
        req = urllib.request.Request(url, data=body, method=method)
        req.add_header("Content-Type", "application/json")
        # هدرهای اپ اندروید کلاب‌وب — ترکیب تأییدشدهٔ لاگین (نسخهٔ قدیمی از گِیت ریسک رد نمی‌شود)
        req.add_header("User-Agent", "clubhouse/android/1039613 (Android 13; API 33)")
        req.add_header("CH-AppVersion", "26.12.08"); req.add_header("CH-AppBuild", "1039613")
        req.add_header("CH-Locale", "en_US"); req.add_header("CH-Languages", "en-US;q=1")
        # DeviceId per-account — سیگنال اصلی تشخیص انبوهلاگین (tests/rea-clubhouse/07):
        # درخواست authed → UUID ماندگار per-uid از ch-devices.json؛ pre-auth (لاگین) →
        # مقدار کلاینت (در وباپ per-تلاش تصادفی است) یا UUID تازه.
        req.add_header("CH-DeviceId", ch_device_for(uid, self.headers.get("X-CH-DeviceId")))
        req.add_header("CH-UserID", uid)
        sess = ch_session_for(uid)
        if sess: req.add_header("CH-Session-Id", sess)
        if tok: req.add_header("Authorization", f"Token {tok}")
        # ── REA web_listener: درخواست به پایهٔ web_api → هدرهای وب رسمی + سشن کوکیی در صورت وجود ──
        if base:
            req.add_header("CH-Web-AppVersion", "0.1.8")
            req.add_header("CH-Web-Version", "2026.12.20")
            ws = wl_web_session()
            if ws["cookies"]:
                req.add_header("Cookie", ws["cookies"])
            if ws["csrf"]:
                req.add_header("X-CSRFToken", ws["csrf"])
        # ── کش فقط-خواندنی: درخواست تکراری در TTL به upstream نمی‌رسد (ضد ۴۲۹ برای همهٔ کاربران)
        ep_name = ep.split("?")[0]
        # کلید کش شامل مسیر، کاربر، متد و بدنه است.
        ck = cache_key(ep, uid, method, body)
        ttl = CACHE_TTL.get(ep_name)
        if ttl:
            hit = cache_get(ck)
            if hit and time.time() - hit[0] < ttl:
                diag(f"کش {ep} → 200 (TTL {ttl}s)")
                metric("cache_hit")
                # کارنامهٔ کاربر: پاسخ کش هم نمای واقعی کاربر است — تپ میشود
                if ep_name in ("get_channel", "get_channel_messages", "get_profile_replay_feed"):
                    _dossier_tap(ep_name, ep, hit[2], uid)
                _archive_uuid_tap(ep_name, hit[2])  # تپ آرشیو: uuid_key ریپلی بازشده (از کش هم)
                self.send_response(200); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("X-Cache", "hit")
                self.end_headers(); self._safe_write(hit[2]); return
        # افزودنی: backoff — این endpoint اخیراً 429/503 خورده؛ برای 45s upstream اصلاً صدا زده نمیشود
        # (تکرار درخواست throttle را تمدید میکند). پاسخ کش کهنه یا پیام صادقانه فارسی.
        if in_backoff(ep_name, uid):
            stale = cache_stale_exact(ck)
            diag(f"{ep} → در دورهٔ backoff، بدون upstream")
            metric("backoff_served")
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            if stale:
                self.send_header("X-Cache", "backoff-stale")
                metric("stale_served")
                self.end_headers(); self._safe_write(stale[2]); return
            self.send_header("X-Cache", "backoff")
            self.end_headers()
            self._safe_write(json.dumps({"success": False, "rate_limited": True,
                                         "error_message": fa_upstream_msg(429)}).encode())
            return
        t0 = time.time()
        try:
            rate_gate()  # افزودنی: صف جهانی — حداقل فاصلهٔ 350ms بین درخواستهای upstream (ضد burst)
            metric("rate_waited")
            r = urllib.request.urlopen(req, timeout=45)
            raw = _response_read_limited(r, MAX_PROXY_RESPONSE)
            if r.headers.get("Content-Encoding") == "gzip":
                raw = _gzip_decompress_limited(raw, MAX_PROXY_RESPONSE)
            code, ms, size = r.status, int((time.time()-t0)*1000), len(raw)
            self._wl_status = code
            metric("up_200" if code == 200 else ("up_429" if code == 429 else ("up_503" if code == 503 else "up_5xx")))
            registry_record(ep_name, method, code)
            # اعداد بزرگ (>15 رقم) را رشته کن تا JS دقت int را خراب نکند (social_club_id/event_id)
            try:
                raw = re.sub(rb'(:\s*)(\d{16,})\b', lambda m: m.group(1) + b'"' + m.group(2) + b'"', raw)
            except Exception:
                pass
            diag(f"{method} {ep} → {code} در {ms}ms حجم={size}")
            # کارنامهٔ کاربر: تپ پاسخ موفق — فقط سه endpoint شناختهشده، سبک و بدون تغییر پاسخ
            if code == 200 and ep_name in ("get_channel", "get_channel_messages", "get_profile_replay_feed"):
                _dossier_tap(ep_name, ep, raw, uid)
            _archive_uuid_tap(ep_name, raw)  # تپ آرشیو: uuid_key ریپلی بازشده
            # گارد JSON: پاسخ غیرJSON upstream (صفحهٔ HTML کلودفلر/خطای متن) هرگز به کلاینت نمیرود
            if not is_json_bytes(raw):
                diag(f"{method} {ep} → پاسخ غیرJSON upstream — پوشش پیام فارسی")
                raw = json.dumps({"success": False, "error_message": fa_upstream_msg(code)}).encode()
            if code == 200 and ttl and is_json_bytes(raw):
                # پاسخهای خالی/کوچک (مثل get_recent_channels_speakers لحظهای خالی upstream) کش نمیشوند
                _too_small = ep_name == "get_recent_channels_speakers" and len(raw) < 500
                if not _too_small:
                    try: cache_put(ck, 200, raw)
                    except Exception: pass
            # ابطال کش بعد از هر عمل mutating موفق (فالو، join/leave هاوس، ویرایش پروفایل،
            # رأی نظرسنجی، اعلانها و…) — کل کش همان user خالی میشود؛ پینگها استثنا
            if method == "POST" and ep_name not in PING_EPS and code == 200:
                cache_purge_uid(uid)
                diag(f"ابطال کش {uid} بعد از {ep_name}")
            self.send_response(code); self._cors()
            # گذر کامل هدرهای upstream (rate-limit / Retry-After / …) تا کلاینت بداند کی صبر کند
            for k, v in r.headers.items():
                if k.lower() not in SKIP_RESP_HEADERS:
                    try: self.send_header(k, v)
                    except Exception: pass
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self.wfile.write(raw)
        except urllib.error.HTTPError as e:
            raw = e.read(MAX_PROXY_RESPONSE + 1)
            if len(raw) > MAX_PROXY_RESPONSE:
                raw = b""
            try:
                if e.headers.get("Content-Encoding") == "gzip": raw = _gzip_decompress_limited(raw, MAX_PROXY_RESPONSE)
            except Exception: pass
            diag(f"{method} {ep} → upstream HTTP {e.code}")
            self._wl_status = e.code
            metric("up_429" if e.code == 429 else ("up_503" if e.code == 503 else "up_5xx"))
            registry_record(ep_name, method, e.code)
            # افزودنی: backoff روی 429/503 — 45s این endpoint upstream نمیرود (تکرار throttle را تمدید میکند)
            if e.code in (429, 503):
                set_backoff(ep_name, uid)
                diag(f"backoff {BACKOFF_S}s برای {ep_name} (کد {e.code})")
            # گارد JSON: بدنهٔ خطای غیرJSON (HTML کلودفلر/متن خام) → پوشتاژ فارسی؛ کاربر هرگز متن انگلیسی/HTML نمیبیند
            if not is_json_bytes(raw):
                raw = json.dumps({"success": False, "error_message": fa_upstream_msg(e.code)}).encode()
            # ضد ۴۲۹ و ضد خطای موقت سرور: پاسخ کش کهنهٔ همین endpoint برسان تا کاربر بلاک/خالی نشود
            if e.code in (429, 500, 502, 503, 504) and ttl:
                stale = cache_stale_exact(ck)
                if stale:
                    diag(f"{e.code} → پاسخ کش کهنهٔ {ep_name}")
                    self.send_response(200); self._cors()
                    self.send_header("Content-Type", "application/json; charset=utf-8")
                    self.send_header("X-Cache", "stale-429")
                    self.end_headers(); self._safe_write(stale[2]); return
            # فالبک پویا: اگر upstream برای POST گفت 405 یعنی GET-فقط است — یک‌بار با GET همان querystring تلاش کن
            if e.code == 405 and method == "POST" and not _retried and ep.split("?")[0] not in GET_ONLY:
                name = ep.split("?")[0]
                if name not in GET_ONLY: GET_ONLY.add(name)
                diag(f"کشف خودکار GET-فقط: {name}")
                return self._proxy(ep, None, "GET", _retried=True)
            self.send_response(e.code); self._cors()
            self.send_header("X-CH-Error-Class", classify_http_status(e.code))
            for k, v in (e.headers or {}).items():
                if k.lower() not in SKIP_RESP_HEADERS:
                    try: self.send_header(k, v)
                    except Exception: pass
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self._safe_write(raw if isinstance(raw, bytes) else raw.encode())
        except Exception as e:
            diag(f"{method} {ep} → شکست: {type(e).__name__}: {e}")
            metric("up_err")
            # تایماوت/شکست شبکه هم کش کهنهٔ همین endpoint را برمیگرداند تا کاربر خالی نماند
            if ttl and not _retried:
                try:
                    stale = cache_stale_exact(ck)
                    if stale:
                        diag(f"شکست → پاسخ کش کهنهٔ {ep_name}")
                        self.send_response(200); self._cors()
                        self.send_header("Content-Type", "application/json; charset=utf-8")
                        self.send_header("X-Cache", "stale-err")
                        self.end_headers(); self._safe_write(stale[2]); return
                except Exception: pass
            self.send_response(502); self.send_header("Content-Type", "application/json; charset=utf-8"); self._cors(); self.end_headers()
            self._safe_write(json.dumps({"success": False, "error_message": fa_upstream_msg(502)}).encode())

    # ── فیبل درگاه web_listener — سه‌گانهٔ شنوندهٔ وب + وضعیت صادقانه ──
    # مسیرها: POST /api/web_listener/join|ping|leave , GET /api/web_listener/state
    # join/ping/leave دقیقاً همان درخواست را با ep رسمی upstream (web_listener_*) به _proxy میسپارند؛
    # پاسخ واقعی (۲۰۰/۴۰۱/۴۰۳/۵۰۳…) دستنخورده به کلاینت میرسد و فقط در دفترچه ثبت میشود.
    def _wl_gateway(self, body):
        route = self.path.split("?")[0].rstrip("/").rsplit("/", 1)[-1]
        code = str((body.get("channel") if isinstance(body, dict) else "") or "").strip()
        # REA: کد اتاق رسمی شامل نقطه هم هست (channel_id و کد پورمالینک) — فقط کاراکترهای امن مسیر
        code = code if re.match(r"^[A-Za-z0-9._-]{5,80}$", code) else ""
        tok = self.headers.get("X-CH-Token") or ""
        uid = self.headers.get("X-CH-UID") or "<0>"

        # ── تزریق/وضعیت سشن وب (گارد توکن تشخیصی) — REA web_listener ──
        if route == "session":
            import hmac as _hmac
            expected = os.environ.get("CH_DIAG_TOKEN", "")
            supplied = self.headers.get("X-Diag-Token", "")
            if not expected or not _hmac.compare_digest(supplied, expected):
                self.send_response(404); self._cors(); self.end_headers(); return
            if self.command == "POST" and isinstance(body, dict):
                ck = body.get("cookies") or {}
                cs = str(body.get("csrf") or "")
                if not ck:
                    self.send_response(400); self._cors()
                    self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                    self._safe_write(json.dumps({"success": False, "error_message": "کوکیهای سشن وب لازم است"}).encode())
                    return
                saved = wl_web_session_save(ck, cs)
                diag("WL web-session تزریق شد (csrf=%s)" % ("دارد" if cs else "ندارد"))
                out = {"success": True, "cookies_masked": len(str(saved["cookies"])), "csrf": bool(cs)}
            else:
                ws = wl_web_session()
                out = {"success": True, "web_session": {"present": bool(ws["cookies"]),
                       "cookies_masked": (str(ws["cookies"])[:8] + "…") if ws["cookies"] else "",
                       "csrf": bool(ws["csrf"]), "age_s": int(time.time() - ws["t"]) if ws["t"] else None}}
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(json.dumps(out, ensure_ascii=False).encode())
            return

        # GET /api/web_listener/state — دفترچهٔ نشستها؛ session_id ماسک میشود
        if self.command == "GET" or route == "state":
            masked = {}
            for u, v in wl_state_all().items():
                mv = dict(v)
                sid = str(mv.get("session_id") or "")
                mv["session_id"] = (sid[:6] + "…") if sid else ""
                masked[u] = mv
            out = {"success": True, "sessions": masked, "count": len(masked), "ttl": WL_TTL}
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(json.dumps(out, ensure_ascii=False).encode())
            return

        if not tok:
            self.send_response(401); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
            self._safe_write(json.dumps({"success": False, "error_message": "برای شنیدن بدون ورود باید وارد شده باشی"}).encode())
            return
        if not code:
            self.send_response(400); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
            self._safe_write(json.dumps({"success": False, "error_message": "کد اتاق نامعتبر است"}).encode())
            return

        cur = wl_get(uid)
        if route == "join":
            sid = uuid.uuid4().hex
            self._wl_status = 0
            self._proxy("web_listener_join/" + urllib.parse.quote(code, safe="") + "/", json.dumps({"session_id": sid}).encode(), "POST", base=WL_UP)
            st = self._wl_status or 0
            wl_record(uid, code, sid, "active" if st == 200 else "failed", st)
            diag(f"WL join uid={uid} ch={code} → upstream {st}")
        elif route == "ping":
            if not cur or cur.get("channel") != code:
                self.send_response(200); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(json.dumps({"success": False, "error_message": "نشست شنیدنی برای این اتاق ثبت نشده است"}).encode())
                return
            self._wl_status = 0
            self._proxy("web_listener_active_ping/", json.dumps({"channel": code, "session_id": cur["session_id"]}).encode(), "POST", base=WL_UP)
            st = self._wl_status or 0
            wl_record(uid, code, cur["session_id"], "active" if st == 200 else "failed", st)
            diag(f"WL ping uid={uid} ch={code} → upstream {st}")
        elif route == "leave":
            if cur and cur.get("channel") == code:
                self._wl_status = 0
                self._proxy("web_listener_leave/", json.dumps({"channel": code, "session_id": cur["session_id"]}).encode(), "POST", base=WL_UP)
                st = self._wl_status or 0
                wl_record(uid, code, cur["session_id"], "left", st)
                diag(f"WL leave uid={uid} ch={code} → upstream {st}")
            else:
                self.send_response(200); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(json.dumps({"success": True, "note": "نشستی برای این اتاق ثبت نشده بود"}).encode())
        else:
            self.send_response(404); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
            self._safe_write(json.dumps({"success": False, "error_message": "مسیر درگاه شنوندهٔ وب ناشناخته است"}).encode())

class S(socketserver.ThreadingTCPServer):
    allow_reuse_address = True

if __name__ == "__main__":
    diag("وب‌اپ راه افتاد")
    _recover_media()  # افزودنی: جمعبندی ضبط ناتمام قبل از شروع پذیرش درخواستها
    S(("0.0.0.0", int(os.environ.get("CH_PORT", "3210"))), H).serve_forever()  # additive: تهران روی CH_PORT=3211
