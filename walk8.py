# -*- coding: utf-8 -*-
"""پراب cursor-loop واقعی get_channel_messages: تا آخرین پیام، بدون همپوشانی."""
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
        return {"_status": e.code, "_body": e.read().decode()[:200]}
    except Exception as e:
        return {"_err": str(e)[:200]}

feed = call("get_feed_v3", body={})
code = None
for it in (feed.get("items") or []):
    c = it.get("channel") or {}
    if c.get("channel") and not c.get("is_replay"):
        code = c["channel"]; break
if not code:
    print("no live channel"); raise SystemExit
print("USING", code)
j = call("join_channel", body={"channel": code})
print("join:", j.get("success"), str(j.get("_status")))

seen, pages = [], []
cursor, page_no = None, 0
for _ in range(25):
    time.sleep(2.5)
    qs = {"channel": code}
    if cursor: qs["cursor"] = cursor
    r = call("get_channel_messages", qs=qs)
    msgs = r.get("messages") or []
    ids = [m.get("message_id") for m in msgs]
    pages.append({"page": page_no + 1, "cursor_in": cursor, "n": len(msgs), "next": r.get("next_cursor"), "num_messages": r.get("num_messages")})
    seen.extend(ids)
    cursor = r.get("next_cursor")
    page_no += 1
    if not msgs or not cursor:
        break
total = r.get("num_messages")
uniq = set(seen)
print("pages:", json.dumps(pages, ensure_ascii=False))
print(f"fetched={len(seen)} unique={len(uniq)} overlap={len(seen)-len(uniq)} server_num_messages={total} success={r.get('success')}")
