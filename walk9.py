# -*- coding: utf-8 -*-
"""پراب ریز cursor: page شمارنده، کاهش timetoken، ترکیبها."""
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

def ids(r): return [m.get("message_id") for m in (r.get("messages") or [])]

r1 = {"messages": []}
for _ in range(5):
    time.sleep(3)
    r1 = call("get_channel_messages", qs={"channel": code})
    if ids(r1): break
print("retry:", r1.get("_status"), r1.get("success"), len(ids(r1)))
CUR = r1.get("next_cursor"); page1 = ids(r1)
print("cursor:", CUR, "n1:", len(page1))

tt = int(CUR)
variants = []
for p in range(2, 6):
    variants.append({"cursor": CUR, "page": str(p)})
variants += [
    {"cursor": str(tt - 1)},
    {"cursor": str(tt - 100)},
    {"cursor": str(tt - 1000)},
]
seen1 = set(page1)
for v in variants:
    time.sleep(2.5)
    r = call("get_channel_messages", qs={"channel": code, **v})
    if r.get("_status") or r.get("_err"):
        print(v, "->", r.get("_status") or r.get("_err")); continue
    new = set(ids(r)) - seen1
    print(v, "-> n:", len(ids(r)), "NEW:", len(new), "next:", r.get("next_cursor"), "num:", r.get("num_messages"))
    seen1 |= new
    if new and r.get("next_cursor"):
        globals()["last_new_cursor"] = r["next_cursor"]
