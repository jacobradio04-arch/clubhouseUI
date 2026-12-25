#!/usr/bin/env python3
# پراب SRV-RAW: ریشهیابی Invalid request در get_channel_messages — از تهران (egress سالم)
# قید: بین فراخوانیها ≥۶۰s؛ 429/403/503 → خروج فوری (۱۰ دقیقه توقف بیرونی).
import json, time, urllib.request, sys

TOKDIR = "/root/reprobe"
accounts = []
for f in ("tokens-20261219.json", "tokens-20261219b.json"):
    try:
        accounts += json.load(open("/root/reprobe/" + f))["accounts"]
    except Exception:
        pass
tok = accounts[0]["token"]
UP = "https://www.clubhouseapi.com/api/"
MASK = lambda s: (str(s)[:3] + "…" + str(s)[-3:]) if s else s

def call(ep, body, note):
    data = json.dumps(body).encode()
    req = urllib.request.Request(UP + ep + "/", data=data, method="POST")
    req.add_header("Content-Type", "application/json")
    req.add_header("Authorization", "Token " + tok)
    req.add_header("User-Agent", "clubhouse/4.53 (iPhone; iOS 17.0)")
    t0 = time.time()
    try:
        r = urllib.request.urlopen(req, timeout=20)
        code, raw = r.status, r.read()[:600]
    except urllib.error.HTTPError as e:
        code, raw = e.code, e.read()[:600]
    except Exception as e:
        code, raw = -1, str(e).encode()[:200]
    out = {"note": note, "body": body, "http": code,
           "resp": raw.decode("utf-8", "replace")[:400]}
    print(json.dumps({"note": note, "http": code,
                      "resp_head": raw.decode("utf-8", "replace")[:300]}, ensure_ascii=False))
    return code, raw

def main():
    out = []
    # ۱) فید کشف — کد اتاق زنده
    code, raw = call("get_discovery_feed", {"page": 1, "page_size": 20}, "discovery_feed")
    out.append(("discovery", code, raw[:300]))
    if code != 200:
        print("FEED-FAIL", code); return
    d = json.loads(raw)
    chans = d.get("channels") or d.get("results") or []
    live = None
    if isinstance(chans, list):
        for ch in chans:
            c = ch.get("channel") or ch
            if (c.get("channel_id") or c.get("name") or c.get("channel")):
                live = c; break
    if not live:
        print("NO-LIVE-ROOM"); print(json.dumps(out)); return
    code_room = live.get("channel") or live.get("name")
    chan_id = live.get("channel_id")
    print("LIVE-ROOM:", code_room, "channel_id:", chan_id)
    open("/root/ch-web-live/tests/srvraw-room.json", "w").write(
        json.dumps({"code": code_room, "channel_id": chan_id, "t": time.time()}))
    time.sleep(62)  # قید فاصلهٔ پراب
    # ۲) شکل پارامتر channel=<کد>
    c1, r1 = call("get_channel_messages", {"channel": code_room}, "channel=code")
    if c1 != 200:
        time.sleep(62)
        c2, r2 = call("get_channel_messages", {"channel_id": chan_id}, "channel_id=id")
        if c2 != 200:
            time.sleep(62)
            c3, r3 = call("get_channel_messages", {"channel": str(chan_id)}, "channel=numeric-id")
    print("DONE")

main()
