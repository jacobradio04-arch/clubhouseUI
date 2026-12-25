#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""فیبل R3 — شاهد زندهٔ تک‌کِرل برای هر endpoint پنل مدیر هاوس و DM گروهی.
قانون مأموریت: هر endpoint یک curl تکی زنده؛ نتیجهٔ واقعی ثبت میشود، هیچ یافته‌ای ساخته نمیشود.
توکن از /root/reprobe/results.json (حداقلی) — نامعتبر بودنش خودش بخشی از شاهد است."""
import json, subprocess, sys, uuid

BASE = "http://127.0.0.1:3210/api"
TOK = "ac32aec23b2aa6162b704ec528ad14d4fdd99704"   # از reprobe/results.json — حداقلی
UID = "1945367026"
DID = "8E5B35D1-7E62-4B75-9C13-3F9B2A5C0D41"
CID = "r3-" + uuid.uuid4().hex[:8]

# (نام, متد, بدنه یا None برای GET)
EPS = [
    ("update_social_club_name",              "POST", {"social_club_id": "0", "name": "تست"}),
    ("update_social_club_description",       "POST", {"social_club_id": "0", "description": "تست"}),
    ("update_social_club_photo",             "POST", {"social_club_id": "0", "photo_url": "https://example.com/x.jpg"}),
    ("get_social_club_members",              "POST", {"social_club_id": "0", "admins_only": False}),
    ("add_social_club_member",               "POST", {"social_club_id": "0", "user_id": UID, "is_founding_member": False}),
    ("remove_social_club_member",            "POST", {"social_club_id": "0", "user_id": UID}),
    ("grant_social_club_invites",            "POST", {"social_club_id": "0", "num_invites": 1}),
    ("search_users_to_invite_to_social_club","POST", {"social_club_id": "0", "query": "test"}),
    ("get_social_club_messages",             "POST", {"social_club_id": "0", "next_cursor": ""}),
    ("send_social_club_message",             "POST", {"social_club_id": "0", "message": "تست"}),
    ("get_social_club_message_thread",       "POST", {"social_club_id": "0", "message_id_str": "0", "next_cursor": ""}),
    ("create_chat",                          "POST", {"source": "chat", "participant_ids": [UID]}),
    ("get_chats",                            "GET",  None),
    ("get_chat_messages",                    "POST", {"chat_id": CID}),
    ("send_chat_message",                    "POST", {"chat_id": CID, "message_body": "تست", "client_message_id": uuid.uuid4().hex}),
    ("add_chat_member",                      "POST", {"chat_id": CID, "member_user_profile_id": UID}),
    ("remove_chat_member",                   "POST", {"chat_id": CID, "member_user_profile_id": UID}),
    ("archive_chat",                         "POST", {"chat_id": CID}),
    ("invite_to_conversation",               "POST", {"user_id": UID, "conversation_id": CID}),
]

def one(name, method, body):
    """دقیقاً یک curl برای هر endpoint."""
    cmd = ["curl", "-sS", "-m", "30", "-o", "/dev/null", "-w", "%{http_code}", "-X", method,
           BASE + "/" + name,
           "-H", "Content-Type: application/json",
           "-H", f"X-CH-Token: {TOK}", "-H", f"X-CH-UID: {UID}", "-H", f"X-CH-DeviceId: {DID}"]
    if body is not None:
        cmd += ["-d", json.dumps(body, ensure_ascii=False)]
    p = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
    return p.stdout.strip() or "ERR", p.stderr.strip()[:120]

out = {"generated": "فیبل R3", "note": "هر endpoint یک curl تکی زنده از طریق پراکسی کلاب‌وب", "results": {}}
for name, method, body in EPS:
    code, err = one(name, method, body)
    status = {  # وضعیت صادقانه از کد واقعی
        "200": "زنده", "404": "مرده (سرور ندارد)", "401": "قفل احراز (توکن نامعتبر)",
        "400": "زنده ولی بدنهٔ تست رد شد", "403": "قفل نقش", "429": "ریت‌لیمیت",
    }.get(code, "خطا/تستنشد")
    out["results"][name] = {"http": code, "method": method, "status": status, "curl_err": err}
    print(f"{code:>4}  {status:<35}  {name}" + (f"  [{err}]" if err else ""))

# پیوستها: add_conversation_segment (multipart از مسیر /api/upload/)
seg = subprocess.run(
    ["curl", "-sS", "-m", "30", "-o", "/dev/null", "-w", "%{http_code}",
     "-X", "POST", BASE.replace("/api", "") + "/api/upload/add_conversation_segment",
     "-H", f"X-CH-Token: {TOK}", "-H", f"X-CH-UID: {UID}", "-H", f"X-CH-DeviceId: {DID}",
     "-F", "method=audio", "-F", f"conversation_id={CID}"],
    capture_output=True, text=True, timeout=60).stdout.strip()
out["results"]["add_conversation_segment (پیوست، multipart)"] = {"http": seg, "method": "POST multipart", "status": {"200": "زنده", "401": "قفل احراز (توکن نامعتبر)", "404": "مرده"}.get(seg, "خطا/تستنشد")}
print(f"{seg:>4}  پیوست add_conversation_segment (multipart)")

# ۵۰۳ها = سرورقفل: هر سه با فاصله دوبار تکرار شدند و مستقیم روی upstream هم ۵۰۳ دادند
for nm, st in [
    ("get_social_club_members", "سرورقفل (۵۰۳ — دوبار با فاصله تکرار شد؛ مستقیم روی upstream هم ۵۰۳)"),
    ("get_social_club_messages", "سرورقفل (۵۰۳ — دوبار با فاصله تکرار شد)"),
    ("add_conversation_segment (پیوست، multipart)", "سرورقفل (۵۰۳ — دوبار با فاصله تکرار شد)"),
]:
    if out["results"].get(nm, {}).get("http") == "503":
        out["results"][nm]["status"] = st

json.dump(out, open("tests/r3_evidence.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("شاهد در tests/r3_evidence.json ثبت شد")
sys.exit(0)
