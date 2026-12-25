# -*- coding: utf-8 -*-
"""پراب نهایی: ساختار فیلد پیام + واریانتهای start/end/since/message_id."""
import json, time, urllib.request, urllib.parse, urllib.error

BASE = "http://127.0.0.1:3210/api/"
TOK = open("/workspace/ch_agent_token").read().strip()
UID = open("/workspace/ch_agent_uid").read().strip()

def call(ep, qs=None, body=None):
    url = BASE + ep + (("?" + "&".join(f"{k}={urllib.parse.quote(str(v))}" for k, v in qs.items())) if qs else "")
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None, method="POST")
    req.add_header("Content-Type", "application/json")
    req.add_header("X-CH-Token", TOK); req.add_header("X-CH-UID", UID)
    try:
        return json.loads(urllib.request.urlopen(req, timeout=25).read().decode())
    except urllib.error.HTTPError as e:
        return {"_status": e.code}
    except Exception as e:
        return {"_err": str(e)[:200]}

code = "mJEEVjqo"
call("join_channel", body={"channel": code})
r1 = {}
for _ in range(5):
    time.sleep(3)
    r1 = call("get_channel_messages", qs={"channel": code})
    if r1.get("messages"): break
msgs = r1.get("messages") or []
CUR = r1.get("next_cursor")
print("n:", len(msgs), "num_messages:", r1.get("num_messages"), "cursor:", CUR)
if msgs:
    print("msg keys:", sorted(msgs[0].keys()))
    for m in msgs[:2]:
        print({k: m.get(k) for k in ("message_id", "time", "time_created", "created_at", "timestamp", "cursor", "sort_key") if k in m})

seen1 = set(m.get("message_id") for m in msgs)
tt = int(CUR)
tests = [
    {"end": str(tt - 1)},
    {"start": str(tt)},
    {"since": str(tt)},
    {"message_id": msgs[-1].get("message_id") if msgs else ""},
    {"before_message_id": msgs[0].get("message_id") if msgs else ""},
    {"cursor": str(tt), "source": "19"},
    {"cursor": str(tt), "backchannel": "true"},
    {"cursor": str(tt), "limit": "200"},
]
for v in tests:
    time.sleep(2.5)
    r = call("get_channel_messages", qs={"channel": code, **v})
    if r.get("_status") or r.get("_err"):
        print(v, "->", r.get("_status") or r.get("_err")); continue
    ids = set(m.get("message_id") for m in (r.get("messages") or []))
    print(v, "-> n:", len(ids), "NEW:", len(ids - seen1), "next:", r.get("next_cursor"))
