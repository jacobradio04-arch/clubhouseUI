#!/usr/bin/env python3
"""ch-web — وب‌اپ کلاب‌وب: پراکسی clubhouseapi با هدرهای CH-* + سرو استاتیک."""
import json, gzip, http.server, socketserver, urllib.request, urllib.parse as up, os, threading, time, re
import sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import auth.auth as authmod
import stt_service

UP = "https://www.clubhouseapi.com/api/"
STATIC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
LOG = []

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
DEAD_404 = {"get_events_for_user", "get_events", "get_all_events", "get_upcoming_events",
            # اندپوینتهای مردهٔ قطعی حسابرسی هاوس/پروفایل/تنظیمات/چت — پراب زندهٔ ۴۰۴، بدون ضربه به upstream
            "follow_club", "send_social_club_message", "send_social_club_threaded_message",
            "send_social_club_message_emoji_reaction", "delete_social_club_message",
            "update_last_read_social_club_message", "join_social_club_lounge",
            "join_social_club_recurring_room", "get_club_nominations", "check_waitlist_status"}
# پیام فارسی اختصاصی هر اندپوینت مرده (گیت صادقانه — قانون صداقت داده)
DEAD_MSG = {
    "get_events_for_user": "فهرست رویدادها در این سرویس کلابهاوس موجود نیست",
    "get_events": "فهرست رویدادها در این سرویس کلابهاوس موجود نیست",
    "get_all_events": "فهرست رویدادها در این سرویس کلابهاوس موجود نیست",
    "get_upcoming_events": "فهرست رویدادها در این سرویس کلابهاوس موجود نیست",
    "follow_club": "دنبال کردن هاوس روی سرور کلابهاوس موجود نیست — تنها مسیر عضویت، عضویت در هاوس است",
    "send_social_club_message": "فرستادن پیام در هاوس فعلاً روی سرور کلابهاوس در دسترس نیست",
    "send_social_club_threaded_message": "پاسخ زنجیرهای به پیامهاوس روی سرور کلابهاوس موجود نیست",
    "send_social_club_message_emoji_reaction": "واکنش به پیامهاوس روی سرور کلابهاوس موجود نیست",
    "delete_social_club_message": "حذف پیامهاوس روی سرور کلابهاوس موجود نیست",
    "update_last_read_social_club_message": "ثبت آخرین پیام خواندهشدهٔ هاوس روی سرور موجود نیست",
    "join_social_club_lounge": "لانژ هاوس روی سرور کلابهاوس موجود نیست",
    "join_social_club_recurring_room": "اتاق دورهٔای هاوس روی سرور کلابهاوس موجود نیست",
    "get_club_nominations": "نامزدیهای عضویت روی سرور کلابهاوس موجود نیست",
    "check_waitlist_status": "بررسی وضعیت لیست انتظار روی سرور کلابهاوس موجود نیست",
}
GET_ONLY = {
    "get_recent_channels_speakers", "get_language_preferences", "get_chats",
    "get_handraise_queue", "get_channel_replayers", "get_replays",
    "get_initiated_waves", "get_saved_replays", "get_received_waves",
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
}
CACHE = {}  # key=(ep_query, uid) → (t, code, raw_bytes)
CACHE_LOCK = threading.Lock()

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
PING_EPS = {"active_ping", "replay_active_ping", "record_action_trails"}

def cache_purge_uid(uid):
    """ابطال کامل کش همان کاربر بعد از هر عمل mutating موفق — هیچ پاسخ کهنهٔ
    فالو/عضویت/پروفایل/اعلان از کش برنمیگردد (باگ دکمهٔ کهنه در ریشه بسته میشود)"""
    with CACHE_LOCK:
        for k in [k for k in CACHE if k[1] == uid]:
            del CACHE[k]

def cache_stale_same_ep(ep_name, uid):
    """پاسخ کهنهٔ همان endpoint (هر کلیدی) — وقتی upstream 429 داد به جای خطا برمیگرداند"""
    with CACHE_LOCK:
        best = None
        for (k, v) in CACHE.items():
            if k[1] == uid and k[0].split("?")[0] == ep_name:
                if best is None or v[0] > CACHE[best][0]: best = k
        return CACHE[best] if best else None

def diag(line):
    LOG.append(f"[{time.strftime('%H:%M:%S')}] {line}")
    del LOG[:-400]

class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-CH-Token")

    def _safe_write(self, data):
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_OPTIONS(self):
        self.send_response(204); self._cors(); self.end_headers()

    def do_GET(self):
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
                body = r.read()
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
        if self.path.startswith("/diag"):
            self.send_response(200); self.send_header("Content-Type", "application/json; charset=utf-8"); self._cors(); self.end_headers()
            self._safe_write(json.dumps(LOG, ensure_ascii=False).encode())
            return
        # GET /login — فرم ورود از authmod.render_login_form() (auth/auth.py)
        if self.path.lstrip("/").split("?")[0] == "login":
            body = authmod.render_login_form().encode("utf-8")
            self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store"); self.end_headers()
            self._safe_write(body)
            return
        if self.path.startswith("/api/"):
            return self._proxy(self.path[5:], None, "GET")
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
                self.send_response(502); self.send_header("Content-Type", "application/json; charset=utf-8"); self._cors(); self.end_headers()
                self._safe_write(json.dumps({"success": False, "error_message": "سرویس رونویسی موقتاً در دسترس نیست"}).encode())
            return
        if self.path.startswith("/resolve?"):
            import urllib.parse as up
            q = up.parse_qs(up.urlparse(self.path).query)
            url = (q.get("url") or [""])[0]
            code = ""
            try:
                html = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=30).read().decode("utf-8", "replace")
                m = re.search(r'"channel":"([A-Za-z0-9]+)"', html)
                code = m.group(1) if m else ""
            except Exception as e:
                code = ""
            self.send_response(200); self.send_header("Content-Type", "application/json; charset=utf-8"); self._cors(); self.end_headers()
            self._safe_write(json.dumps({"channel": code}).encode())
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
            host = self.headers.get("Host") or "localhost"
            ogimg = f"https://{host}/static/og.png" if host not in ("localhost",) else "/static/og.png"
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
                    "<script>try{localStorage.setItem('ch_deeplink',JSON.stringify({type:'" + t + "',id:'" + ident + "',t:Date.now()}))}catch(e){}location.replace('/');</script></html>")
            self._safe_write(page.encode())
            return
        name = self.path.lstrip("/").split("?")[0].split("#")[0]
        if not name:
            name = "index.html"
        p = os.path.join(STATIC, os.path.basename(name)) if name != "index.html" else os.path.join(STATIC, "index.html")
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
        # ── آپلود multipart گفتگو (پیام صوتی) — بدنهٔ raw با Content-Type مرکل خودش به upstream پاس میشود ──
        if self.path.startswith("/api/upload/"):
            ln = int(self.headers.get("Content-Length") or 0)
            raw = self.rfile.read(ln) if ln else b""
            ep = self.path[len("/api/upload/"):]
            diag(f"upload multipart {ep} حجم={len(raw)}")
            req = urllib.request.Request(UP + ep, data=raw, method="POST")
            req.add_header("Content-Type", self.headers.get("Content-Type") or "multipart/form-data")
            req.add_header("User-Agent", "clubhouse/android")
            req.add_header("CH-AppVersion", "0.1.8"); req.add_header("CH-AppBuild", "2576")
            req.add_header("CH-Locale", "en_US"); req.add_header("CH-Languages", "en-US;q=1")
            req.add_header("CH-DeviceId", self.headers.get("X-CH-DeviceId") or "8E5B35D1-7E62-4B75-9C13-3F9B2A5C0D41")
            req.add_header("CH-UserID", self.headers.get("X-CH-UID") or "<0>")
            tok = self.headers.get("X-CH-Token") or ""
            if tok: req.add_header("Authorization", f"Token {tok}")
            try:
                r = urllib.request.urlopen(req, timeout=60)
                body = r.read()
                if r.headers.get("Content-Encoding") == "gzip": body = gzip.decompress(body)
                if not is_json_bytes(body):
                    body = json.dumps({"success": False, "error_message": fa_upstream_msg(r.status)}).encode()
                diag(f"upload {ep} → {r.status}")
                self.send_response(r.status); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(body)
            except urllib.error.HTTPError as e:
                raw2 = e.read()
                try:
                    if e.headers.get("Content-Encoding") == "gzip": raw2 = gzip.decompress(raw2)
                except Exception: pass
                if not is_json_bytes(raw2):
                    raw2 = json.dumps({"success": False, "error_message": fa_upstream_msg(e.code)}).encode()
                diag(f"upload {ep} → {e.code}")
                self.send_response(e.code); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(raw2)
            except Exception as e:
                diag(f"upload {ep} → شکست: {e}")
                self.send_response(502); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8"); self.end_headers()
                self._safe_write(json.dumps({"success": False, "error_message": fa_upstream_msg(502)}).encode())
            return
        # ── endpointهای auth خودمان (/auth/…) — ماژول مستقل auth/auth.py، بیرون از پراکسی ──
        if self.path.startswith("/auth/"):
            ln = int(self.headers.get("Content-Length") or 0)
            raw = self.rfile.read(ln) if ln else b"{}"
            try: body = json.loads(raw.decode("utf-8", "replace"))
            except ValueError: body = {}
            status, payload = authmod.handle(self.path, body, diag)
            diag(f"auth {self.path.split('?')[0]} → {status}")
            self.send_response(status); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self._safe_write(json.dumps(payload, ensure_ascii=False).encode())
            return
        if not self.path.startswith("/api/"):
            # ── POST /stt/queue — صف رونویسی ریپلی (توکن درخواستدهنده برای join سمت سرور) ──
            if self.path.startswith("/stt/queue"):
                ln = int(self.headers.get("Content-Length") or 0)
                raw_stt = self.rfile.read(ln) if ln else b"{}"
                try: stt_body = json.loads(raw_stt.decode("utf-8", "replace"))
                except ValueError: stt_body = {}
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
            self.send_response(404); self.end_headers(); return
        ln = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(ln) if ln else b"{}"
        ep = self.path[5:]
        name = ep.split("?")[0]
        # endpointهای GET-فقط: با POST فرستاده شده باشند خودکار به GET با همان querystring تبدیل میشوند
        if name in GET_ONLY:
            diag(f"تبدیل POST→GET: {name}")
            return self._proxy(ep, None, "GET")
        return self._proxy(ep, body, "POST")

    def _proxy(self, ep, body, method, _retried=False):
        tok = self.headers.get("X-CH-Token") or ""
        uid = self.headers.get("X-CH-UID") or "<0>"
        url = UP + ep
        ep_name = ep.split("?")[0]
        # ── endpointهای مردهٔ گِیت (404 دوطرفه) — بدون ضربه به upstream، پاسخ ساختاریافته ──
        if ep_name in DEAD_404:
            diag(f"{ep} → dead-endpoint گِیت (بدون upstream)")
            dmsg = DEAD_MSG.get(ep_name, "این قابلیت روی سرور کلابهاوس موجود نیست")
            self.send_response(200); self._cors()
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self._safe_write(json.dumps({"success": False, "dead": True, "error_message": dmsg}).encode())
            return
        req = urllib.request.Request(url, data=body, method=method)
        req.add_header("Content-Type", "application/json")
        # هدرهای اپ اندروید کلاب‌وب — ترکیب تأییدشدهٔ لاگین (نسخهٔ قدیمی از گِیت ریسک رد نمی‌شود)
        req.add_header("User-Agent", "clubhouse/android")
        req.add_header("CH-AppVersion", "0.1.8"); req.add_header("CH-AppBuild", "2576")
        req.add_header("CH-Locale", "en_US"); req.add_header("CH-Languages", "en-US;q=1")
        req.add_header("CH-DeviceId", self.headers.get("X-CH-DeviceId") or "8E5B35D1-7E62-4B75-9C13-3F9B2A5C0D41")
        req.add_header("CH-UserID", uid)
        if tok: req.add_header("Authorization", f"Token {tok}")
        # ── کش فقط-خواندنی: درخواست تکراری در TTL به upstream نمی‌رسد (ضد ۴۲۹ برای همهٔ کاربران)
        ep_name = ep.split("?")[0]
        # کلید کش شامل بدنهٔ POST است — وگرنه همهٔ get_profile/user_idها یکی میشوند
        try: bkey = (body or b"").decode("utf-8", "replace")
        except Exception: bkey = ""
        ck = (ep, uid, bkey)
        ttl = CACHE_TTL.get(ep_name)
        if ttl:
            hit = cache_get(ck)
            if hit and time.time() - hit[0] < ttl:
                diag(f"کش {ep} → 200 (TTL {ttl}s)")
                self.send_response(200); self._cors()
                self.send_header("Content-Type", "application/json; charset=utf-8")
                self.send_header("X-Cache", "hit")
                self.end_headers(); self._safe_write(hit[2]); return
        t0 = time.time()
        try:
            r = urllib.request.urlopen(req, timeout=45)
            raw = r.read()
            if r.headers.get("Content-Encoding") == "gzip":
                raw = gzip.decompress(raw)
            code, ms, size = r.status, int((time.time()-t0)*1000), len(raw)
            # اعداد بزرگ (>15 رقم) را رشته کن تا JS دقت int را خراب نکند (social_club_id/event_id)
            try:
                raw = re.sub(rb'(:\s*)(\d{16,})\b', lambda m: m.group(1) + b'"' + m.group(2) + b'"', raw)
            except Exception:
                pass
            diag(f"{method} {ep} → {code} در {ms}ms حجم={size}")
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
            raw = e.read()
            try:
                if e.headers.get("Content-Encoding") == "gzip": raw = gzip.decompress(raw)
            except Exception: pass
            diag(f"{method} {ep} → {e.code}: {raw[:200].decode('utf-8', 'replace')}")
            # گارد JSON: بدنهٔ خطای غیرJSON (HTML کلودفلر/متن خام) → پوشتاژ فارسی؛ کاربر هرگز متن انگلیسی/HTML نمیبیند
            if not is_json_bytes(raw):
                raw = json.dumps({"success": False, "error_message": fa_upstream_msg(e.code)}).encode()
            # ضد ۴۲۹ و ضد خطای موقت سرور: پاسخ کش کهنهٔ همین endpoint برسان تا کاربر بلاک/خالی نشود
            if e.code in (429, 500, 502, 503, 504) and ttl:
                stale = cache_stale_same_ep(ep_name, uid)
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
            for k, v in (e.headers or {}).items():
                if k.lower() not in SKIP_RESP_HEADERS:
                    try: self.send_header(k, v)
                    except Exception: pass
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.end_headers()
            self._safe_write(raw if isinstance(raw, bytes) else raw.encode())
        except Exception as e:
            diag(f"{method} {ep} → شکست: {type(e).__name__}: {e}")
            # تایماوت/شکست شبکه هم کش کهنهٔ همین endpoint را برمیگرداند تا کاربر خالی نماند
            if ttl and not _retried:
                try:
                    stale = cache_stale_same_ep(ep_name, uid)
                    if stale:
                        diag(f"شکست → پاسخ کش کهنهٔ {ep_name}")
                        self.send_response(200); self._cors()
                        self.send_header("Content-Type", "application/json; charset=utf-8")
                        self.send_header("X-Cache", "stale-err")
                        self.end_headers(); self._safe_write(stale[2]); return
                except Exception: pass
            self.send_response(502); self.send_header("Content-Type", "application/json; charset=utf-8"); self._cors(); self.end_headers()
            self._safe_write(json.dumps({"success": False, "error_message": fa_upstream_msg(502)}).encode())

class S(socketserver.ThreadingTCPServer):
    allow_reuse_address = True

if __name__ == "__main__":
    diag("وب‌اپ راه افتاد")
    S(("0.0.0.0", 3210), H).serve_forever()
