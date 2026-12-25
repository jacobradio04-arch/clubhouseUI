#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""پراب واقعی SRV-RAW get_channel_messages — از تهران روی لایهٔ زندهٔ خودش (localhost:3210)
که همان مسیر production است (تهران → تونل → relay اصلی → upstream clubhouseapi).
سه شکل پارامتر: GET channel=<کد>، POST channel=<کد>، POST channel=<channel_id عددی>.
قید: بین فراخوانیها ≥۶۰s؛ 429/403/503 → خروج فوری (توقف ۱۰ دقیقه بیرونی)."""
import json, time, urllib.request

BASE = "http://127.0.0.1:3210/api/"
TOKDIR = "/root/reprobe"
accounts = json.load(open("/root/reprobe/tokens-20261219.json"))["accounts"] \
         + json.load(open("/root/reprobe/tokens-20261219b.json"))["accounts"]
tok = next(a["token"] for a in accounts if a.get("uid") == "1945367026")  # توکن فعال تپ کارنامه (.dossier-token)
UID = "1945367026"
ROOM = "xevQOQWd"  # کد اتاق زندهٔ امروز (stt-live، ۱۴۰۵/۰۹/۲۹ ۱۹:۳۰)
ROOM_CODE = ROOM
CHAN_ID = None
try:
    CHAN_ID = json.load(open("/root/srvraw-room.json"))["channel_id"]
except Exception:
    CHAN_ID = None

def call(method, ep, body, note):
    data = json.dumps(body).encode() if body else None
    req = urllib.request.Request(BASE + ep, data=data, method=method)
    req.add_header("X-CH-Token", tok)
    req.add_header("X-CH-UID", UID)
    if body is not None: req.add_header("Content-Type", "application/json")
    try:
        r = urllib.request.urlopen(req, timeout=50)
        code, raw = r.status, r.read()
        xcache = r.headers.get("X-Cache") or ""
    except urllib.error.HTTPError as e:
        code, raw = e.code, e.read()[:800]
        xcache = e.headers.get("X-Cache", "")
    except Exception as e:
        code, raw = -1, str(e).encode()[:300]
        xcache = ""
    try:
        xcache = r.headers.get("X-Cache") or ""  # noqa
    except Exception:
        xcache = ""
    txt = raw.decode("utf-8", "replace")
    print(json.dumps({"note": note, "http": code, "x-cache": xcache,
                      "resp_head": txt[:250]}, ensure_ascii=False), flush=True)
    return code, raw

def spaced(method, ep, body, note):
    time.sleep(62)  # قید فاصلهٔ پراب
    c, raw = call(method, ep, body, note)
    # backlog تکلایدی تهران گاهی E111 میدهد — چند بار کوتاه دوباره، نه توقف
    for _ in range(5):
        if c != -1: break
        time.sleep(6)
        c, raw = call(method, ep, body, note)
    if c in (429, 403, 503) or c == -1:
        print("PAUSE-10MIN on http", c, flush=True)
        return None
    return raw

# ۱) get_channel برای گرفتن channel_id واقعی
r1 = None
for _ in range(8):  # فراخوانی اول هم مشمول ریترای E111
    c0, raw0 = call("GET", "get_channel?channel=" + ROOM_CODE, None, "get_channel code")
    if c0 != -1: break
    time.sleep(6)
if c0 == -1:
    print("PAUSE-10MIN on E111", flush=True); print("DONE", flush=True); raise SystemExit
c, raw = c0, raw0
if c == 200:
    try:
        d = json.loads(raw)
        CHAN_ID = (d.get("channel") or {}).get("channel_id") or d.get("channel_id")
        print("channel_id:", CHAN_ID, flush=True)
        json.dump({"code": ROOM_CODE, "channel_id": CHAN_ID, "t": time.time()},
                  open("/root/srvraw-room.json", "w"))
    except Exception as e:
        print("parse fail", e, flush=True)

r1 = spaced("GET", "get_channel_messages?channel=" + ROOM_CODE, None, "GET channel=code")
r2 = r3 = r4 = None
if r1 is not None:
    r2 = spaced("POST", "get_channel_messages", {"channel": ROOM_CODE}, "POST channel=code")
if r1 is not None and CHAN_ID:
    r3 = spaced("POST", "get_channel_messages", {"channel": str(CHAN_ID)}, "POST channel=numeric-id")
if r1 is not None and r2 is not None and r3 is not None:
    r4 = spaced("POST", "get_channel_messages", {"channel_id": CHAN_ID}, "POST channel_id=numeric-id")
print("DONE", flush=True)
