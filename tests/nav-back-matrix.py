#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ماتریس مسیر بازگشت (تست، نه دیتای محصول): توکنهای زنده مردهاند (401) پس همهٔ /api ها
mock میشود — کد واقعی app.js/app-profile.js/app-room.js رانده میشود و رفتار واقعی
دکمهٔ بازگشت داخل صفحه و history.back() مرورگر اندازهگیری میشود."""
import json, sys, os
from playwright.sync_api import sync_playwright

REPO = os.environ.get("PERSIANCLUB_ROOT", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
tag = sys.argv[1] if len(sys.argv) > 1 else "before"
U = lambda i, n, **kw: dict({"user_id": i, "name": n, "photo_url": "", "username": "u" + str(i)}, **kw)
CLUB = {"social_club_id": 555, "name": "هاوس هارنس", "num_members": 12, "num_followers": 30, "photo_url": ""}
ROOM = {"success": True, "channel_id": "MOCKROOM", "creator_profile_id": 101, "user_profile_id": 900,
        "user_capabilities": {}, "token": "1mocktoken", "topic": "موضوع اتاق هارنس",
        "users": [U(101, "میزبان", is_speaker=True, is_moderator=True), U(900, "خودم")],
        "active_speakers": [], "num_all": 2, "emoji_reaction_options": ["❤️"]}
MSGS = {"success": True, "num_messages": 1, "messages": [{"message_id": "1", "message": "پیام", "user_profile": U(101, "میزبان")}]}
API = {
    "me": {"success": True, "user_profile": U(900, "خودم", num_followers=5), "following_ids": [101]},
    "get_feed_v3": {"success": True, "items": []},
    "get_recent_channels_speakers": {"success": True, "users": [U(101, "کاربر الف", num_followers=10)]},
    "search": {"success": True, "items": []},
    "get_activities": {"success": True, "activities": []},
    "get_user_social_clubs": {"success": True, "social_clubs": [CLUB]},
    "get_social_club": {"success": True, "social_club": CLUB},
    "get_social_club_members": {"success": True, "users": [U(101, "عضو")]},
    "get_chats": {"success": True, "chats": []},
    "get_followers": {"success": True, "users": [U(101, "فالوور")]},
    "get_followers_ids": {"success": True, "users": []},
    "get_profile_replay_feed": {"success": True, "replays": []},
    "get_replays": {"success": True, "replays": []},
    "get_social_club_events": {"success": True, "events": []},
    "get_saved_replays": {"success": True, "replays": []},
    "join_channel": ROOM, "get_channel": ROOM,
    "get_channel_messages": MSGS,
    "get_handraise_queue": {"success": True, "handraises": []},
    "get_channel_replayers": {"success": True, "users": []},
    "active_ping": {"success": True},
    "get_account_settings": {"success": True, "settings": {}},
    "get_settings": {"success": True, "settings": {}},
    "get_language_preferences": {"success": True, "languages": []},
    "get_topic_feed": {"success": True, "items": []},
    "get_channel": ROOM,
}
def mock_api(ep):
    return API.get(ep, {"success": True})

SCREENS = [
    ("home", "homeScreen()"),
    ("explore", "exploreScreen()"),
    ("search_people", "searchCatScreen('people')"),
    ("notifications", "notificationsScreen()"),
    ("chats", "chatsScreen()"),
    ("friends", "friendsScreen()"),
    ("replays", "replaysScreen()"),
    ("myClubs", "myClubsScreen()"),
    ("events", "eventsScreen()"),
    ("liveRoomsAll", "liveRoomsAll()"),
    ("popularHousesAll", "popularHousesAll()"),
    ("settings", "settingsScreen()"),
    ("accountSettings", "accountSettings()"),
    ("privacy", "privacyScreen()"),
    ("lang", "langScreen()"),
    ("about", "aboutScreen()"),
    ("profile_me", "profileScreen(900)"),
    ("club", "clubScreen('555')"),
    ("topic", "topicScreen('music')"),
    ("peopleList", "peopleListScreen('get_followers','فالوورها')"),
    ("diag", "diagScreen()"),
    ("room", "roomScreen('MOCKROOM')"),
]

CUR = "() => (typeof S !== 'undefined' && S._curScreen) || null"
def snap(pg):
    try:
        tl = pg.evaluate("""(() => { const t = document.getElementById('toplink');
            return t ? {text: t.textContent.trim(), visible: !!(t.offsetWidth || t.offsetHeight)} : null; })()""")
    except Exception:
        tl = None
    return tl

out = []
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=swiftshader"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
    pg = ctx.new_page()
    perrs = []
    pg.on("pageerror", lambda e: perrs.append(str(e)[:200]))
    def goto(pgu, tries=4):
        for i in range(tries):
            try:
                pgu.goto("http://127.0.0.1:3210/", wait_until="domcontentloaded")
                return
            except Exception:
                pgu.wait_for_timeout(600)
        raise RuntimeError("goto failed")
    def route(r):
        url = r.request.url
        if "af-switcher.js" in url or "af-config.json" in url or "perf-guard.js" in url:
            r.abort(); return  # هارنس: سوییچر ضدفیلتر مسیر تست را جابهجا نمیکند
        if "download.agora.io" in url or "cdn.jsdelivr.net" in url:
            r.abort(); return
        if "/api/" in url:
            ep = url.split("/api/")[1].split("?")[0]
            r.fulfill(json=mock_api(ep)); return
        r.continue_()
    ctx.route("**/*", route)
    for label, call in SCREENS:
        goto(pg)
        pg.evaluate("localStorage.setItem('ch_token','harnesstoken');localStorage.setItem('ch_uid','900');sessionStorage.clear()")
        pg.wait_for_timeout(400)
        goto(pg)
        pg.wait_for_timeout(1200)
        row = {"screen": label, "boot": pg.evaluate(CUR)}
        # ۱) دکمهٔ بازگشت داخل صفحه
        try:
            pg.evaluate(f"window.__chunkLoad('app-room.js');window.__chunkLoad('app-profile.js');{call}")
            pg.wait_for_timeout(1600)
        except Exception as e:
            row["callErr"] = str(e)[:120]
        row["cur"] = pg.evaluate(CUR)
        tl = snap(pg)
        row["backBtn"] = tl
        try:
            pg.evaluate("(()=>{const p=document.querySelector('.page'); if(p) p.scrollTop=400;})()")
        except Exception:
            pass
        row["histDepthBefore"] = pg.evaluate("history.length")
        # لمس دکمهٔ بازگشت داخل صفحه
        if tl and tl.get("text") == "بازگشت" and tl.get("visible"):
            try:
                pg.evaluate("document.getElementById('toplink').click()")
                pg.wait_for_timeout(1400)
                row["inPageBackTo"] = pg.evaluate(CUR)
                row["inPageBackChanged"] = row["inPageBackTo"] not in (None, row["cur"])
            except Exception as e:
                row["inPageBackErr"] = str(e)[:120]
        else:
            row["inPageBackTo"] = "NO_BUTTON"
        # ۲) history.back() مرورگر — از نو وارد صفحه، بعد back
        goto(pg)
        pg.wait_for_timeout(800)
        try:
            pg.evaluate(f"window.__chunkLoad('app-room.js');window.__chunkLoad('app-profile.js');{call}")
            pg.wait_for_timeout(1400)
            pg.evaluate("history.back()")
            pg.wait_for_timeout(1400)
            row["histBackTo"] = pg.evaluate(CUR)
            row["histState"] = pg.evaluate("JSON.stringify(history.state)")
        except Exception as e:
            row["histBackErr"] = str(e)[:120]
        out.append(row)
        print("ROW", json.dumps(row, ensure_ascii=False))
    b.close()
out_path = os.path.join(os.path.dirname(__file__), f"back-matrix-{tag}.json")
json.dump({"tag": tag, "rows": out, "pageerrors": perrs}, open(out_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("PAGEERRORS", json.dumps(perrs, ensure_ascii=False))
print("SAVED", out_path)
