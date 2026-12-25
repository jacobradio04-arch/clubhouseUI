# -*- coding: utf-8 -*-
"""پراب صفحهبندی get_channel_messages — واریانتها، تکبهتک، بدون بمباران."""
import json, time, urllib.request

BASE = "http://127.0.0.1:3210/api/"
TOK = open("/workspace/ch_agent_token").read().strip()
UID = open("/workspace/ch_agent_uid").read().strip()

def call(ep, qs=None, body=None):
    url = BASE + ep + (("?" + "&".join(f"{k}={urllib.parse.quote(str(v))}" for k, v in qs.items())) if qs else "")
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, method="POST")
    req.add_header("Content-Type", "application/json")
    req.add_header("X-CH-Token", TOK); req.add_header("X-CH-UID", UID)
    try:
        r = urllib.request.urlopen(req, timeout=30)
        return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return {"_status": e.code, "_body": e.read().decode()[:300]}
    except Exception as e:
        return {"_err": str(e)[:200]}

import urllib.parse

# ۱) پیدا کردن یک اتاق زنده با کامنت
feed = call("get_feed_v3", body={})
chans = []
for it in (feed.get("items") or []):
    c = it.get("channel") or {}
    if c.get("channel") and not c.get("is_replay"):
        chans.append((c["channel"], c.get("num_users"), c.get("topic")))
print("live:", chans[:8])

if not chans:
    print("no live channel"); raise SystemExit

code = chans[0][0]
print("USING", code); print("join:", str(call("join_channel", body={"channel": code}))[:80])

def show(tag, r):
    msgs = r.get("messages") or []
    keys = sorted(k for k in r.keys() if k not in ("messages",))
    ids = [m.get("message_id") or m.get("id") for m in msgs]
    print(f"--- {tag}: n={len(msgs)} keys={keys} first={ids[:1]} last={ids[-1:]} success={r.get('success')} err={r.get("error_message") or r.get("_status") or r.get("_err")} body={str(r.get("_body"))[:150]}")

# ۲) پایه
r0 = call("get_channel_messages", qs={"channel": code})
show("base", r0)
time.sleep(2)

base_ids = set((m.get("message_id") or m.get("id")) for m in (r0.get("messages") or []))
first_id = (r0.get("messages") or [{}])[0].get("message_id") or (r0.get("messages") or [{}])[0].get("id")

variants = [
    {"channel": code, "page_size": 100},
    {"channel": code, "limit": 100},
    {"channel": code, "count": 100},
    {"channel": code, "page": 2, "page_size": 50},
    {"channel": code, "offset": 20},
    {"channel": code, "before": first_id},
    {"channel": code, "paging": 2},
    {"channel": code, "backchannel": "true"},
    {"channel": code, "source": "backchannel"},
    {"channel": code, "cursor": "1"},
]
for v in variants:
    time.sleep(2)
    r = call("get_channel_messages", qs=v)
    show(json.dumps(v, ensure_ascii=False)[:120], r)
    new = set((m.get("message_id") or m.get("id")) for m in (r.get("messages") or [])) - base_ids
    if new:
        print("   NEW ids:", len(new))
