#!/usr/bin/env python3
"""اثبات کاهش محدودیت سمت relay — upstream ساختگی، بدون هیچ توکن واقعی و بدون ضربه به کلابهاوس.
۱) دو درخواست پشتسرهم → دومی کش  ۲) 429 → backoff 45s و بدون ضربهٔ دوم به upstream
۳) صف جهانی: فاصلهٔ ≥350ms بین درخواستهای متوالی  ۴) /stats و /healthz متریک دارند."""
import json, os, sys, time, threading, http.server, socketserver, urllib.request

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sys.path.insert(0, BASE)

UP_HITS = []          # زمان هر ضربهٔ upstream + مسیر
UP_429_PATH = "/api/always_429"

class MockUp(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def _send(self, code, payload):
        b = json.dumps(payload).encode()
        self.send_response(code); self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
    def do_GET(self):
        UP_HITS.append((time.time(), self.path))
        if self.path.startswith(UP_429_PATH):
            self._send(429, {"success": False, "error_message": "mock 429"})
        else:
            self._send(200, {"success": True, "data": "ok", "t": time.time()})
    do_POST = do_GET

class TS(socketserver.ThreadingTCPServer): allow_reuse_address = True

up = TS(("127.0.0.1", 0), MockUp)
UP_PORT = up.server_address[1]
threading.Thread(target=up.serve_forever, daemon=True).start()

os.environ["CH_UPSTREAM"] = f"http://127.0.0.1:{UP_PORT}/api/"
os.environ["CH_PORT"] = "3299"
os.environ["CH_BACKOFF_S"] = "45"
os.environ["CH_MIN_INTERVAL"] = "0.35"
import importlib
srv = importlib.import_module("server")
threading.Thread(target=lambda: srv.S(("127.0.0.1", 3299), srv.H).serve_forever(), daemon=True).start()
time.sleep(0.5)

def call(path, method="GET", headers=None):
    req = urllib.request.Request(f"http://127.0.0.1:3299{path}", method=method,
                                 headers=headers or {"X-CH-Token": "mocktok", "X-CH-UID": "u1"})
    try:
        r = urllib.request.urlopen(req, timeout=15)
        return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()

ok = []
def check(name, cond):
    ok.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name)

# ── ۱: کش GET اطلاعاتی — دو درخواست پشتسرهم، دومی از کش ──
c1 = call("/api/get_discovery_feed")
n1 = len(UP_HITS)
c2 = call("/api/get_discovery_feed")
n2 = len(UP_HITS)
check("دو درخواست پشتسرهم → دومی کش (upstream ثابت ماند)", n1 == n2 == 1)
check("هدر X-Cache: hit روی دومی", c2[1].get("X-Cache") == "hit")
check("پاسخ دومی 200 و JSON درست", c2[0] == 200 and json.loads(c2[1 + 1].decode())["success"] is True)

# ── ۲: 429 → backoff: درخواست دوم upstream را صدا نمیزند ──
c3 = call("/api/always_429")
check("اولین always_429 → کد 429 صادقانه از upstream", c3[0] == 429)
n_before = len(UP_HITS)
c4 = call("/api/always_429")
check("درخواست در دورهٔ backoff → upstream صدا نشد", len(UP_HITS) == n_before)
check("در دورهٔ backoff پاسخ 200 صادقانه (rate_limited) نه خطای خام", c4[0] == 200 and json.loads(c4[2].decode()).get("rate_limited") is True)

# ── ۳: صف جهانی — چهار درخواست همزمان متفاوت (بدون کش) → فاصلهٔ upstream ≥ 0.3s ──
UP_HITS.clear()
ths = [threading.Thread(target=call, args=(f"/api/var_test_{i}",)) for i in range(4)]
[t.start() for t in ths]; [t.join() for t in ths]
times = [t for t, p in UP_HITS if "var_test" in p]
gaps = [round(b - a, 3) for a, b in zip(times, times[1:])]
check(f"فاصلهٔ متوالی upstream ≥0.3s (فاصله‌ها={gaps})", len(times) == 4 and all(g >= 0.30 for g in gaps))

# ── ۴: متریک در /stats و /healthz ──
s = call("/stats")
st = json.loads(s[2].decode())
check("/stats 200 و شمارندههای 200/429 دارد", s[0] == 200 and "up_200" in st and "up_429" in st)
check("/stats تعداد ضربهٔ upstream را درست شمرده", st.get("up_200", 0) >= 5 and st.get("up_429", 0) >= 1)
check("/stats cache_hit ثبت شده", st.get("cache_hit", 0) >= 1)
check("/stats backoff_served ثبت شده", st.get("backoff_served", 0) >= 1)
h = call("/healthz")
hj = json.loads(h[2].decode())
check("/healthz ok:true حفظ شده + stats دارد", h[0] == 200 and hj.get("ok") is True and "stats" in hj)

print()
red = [n for n, c in ok if not c]
print(f"نتیجهٔ نهایی: {len(ok) - len(red)}/{len(ok)} سبز، {len(red)} قرمز")
up.shutdown()
sys.exit(1 if red else 0)
