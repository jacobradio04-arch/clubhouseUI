#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""تست رأیگیری A/B مناظره + لاگ نوبتها در UI اتاق (هارنس: کد واقعی app-room.js + سرور واقعی endpoint خودمان).
هیچ mockی در کد محصول نمیرود؛ فقط join_channel/get_channel ساختگی میشوند (توکنهای زنده مردهاند)."""
import json, os, re
from playwright.sync_api import sync_playwright

REPO = "/root/clubweb-study/snap16b/ch-web"
os.makedirs(f"{REPO}/static/shots", exist_ok=True)
pageerrors, results = [], {}

U = lambda i, n, **kw: dict({"user_id": i, "name": n, "photo_url": "", "username": "u" + str(i)}, **kw)
ROOM = {
    "success": True, "channel_id": "MOCKROOM", "creator_profile_id": 101,
    "user_profile_id": 900, "user_capabilities": {}, "token": "1mocktoken",
    "topic": "مناظرهٔ نمونه: گزینهٔ A یا B", "users": [
        U(101, "میزبان اتاق", is_speaker=True, is_moderator=True, is_muted=True),
        U(104, "گویندهٔ فعال", is_speaker=True),
        U(900, "شنوندهٔ خودم", is_speaker=False),
    ],
    "num_all": 3, "emoji_reaction_options": ["🙌"],
}
MSGS = {"success": True, "num_messages": 1, "messages": [
    {"message_id": "1", "message": "پیام هارنس", "user_profile": U(104, "گویندهٔ فعال")}]}

def mock_api(name):
    if name in ("join_channel", "get_channel"): return ROOM
    if name.startswith("get_channel_messages"): return MSGS
    if name == "me": return {"success": True, "user_profile": U(900, "شنوندهٔ خودم"), "following_ids": []}
    return {"success": True}

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=swiftshader"])
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: pageerrors.append(str(e)))
    def route(r):
        url = r.request.url
        if "download.agora.io" in url or "cdn.jsdelivr.net" in url:
            r.abort(); return
        if "/debate/vote" in url or "/debate/log" in url:
            r.continue_(); return  # endpoint واقعی خودمان روی سرور ۳۲۱۰
        if "/api/" in url:
            r.fulfill(json=mock_api(url.split("/api/")[1].split("?")[0])); return
        r.continue_()
    ctx.route("**/*", route)
    pg.goto("http://127.0.0.1:3210/")
    pg.evaluate("localStorage.setItem('ch_token','harnesstoken');localStorage.setItem('ch_uid','900')")
    pg.goto("http://127.0.0.1:3210/")
    pg.wait_for_timeout(1200)
    pg.evaluate("window.__chunkLoad('app-room.js').then(()=>roomScreen('MOCKROOM'))")
    pg.wait_for_timeout(2500)
    # ۱) پنلهای رأی و لاگ رندر شدهاند؟
    results["panels"] = pg.evaluate("!!document.getElementById('dv-tgl') && !!document.getElementById('dlog-tgl')")
    # ۲) باز کردن رأیگیری و رأی به A
    pg.click("#dv-tgl"); pg.wait_for_timeout(600)
    results["acts_visible"] = pg.evaluate("document.getElementById('dv-acts').style.display !== 'none'")
    pg.click("#dv-a"); pg.wait_for_timeout(700)
    results["vote_result"] = pg.evaluate("document.getElementById('dv-leg').textContent")
    results["toast_a"] = pg.evaluate("(document.querySelector('.toast:last-of-type')||{textContent:''}).textContent")
    # ۳) تغییر رأی به B و درصد
    pg.click("#dv-b"); pg.wait_for_timeout(700)
    results["vote_after_change"] = pg.evaluate("document.getElementById('dv-leg').textContent")
    results["fill_width"] = pg.evaluate("document.getElementById('dv-fill').style.width")
    pg.screenshot(path=f"{REPO}/static/shots/debate-vote-mobile.png", full_page=True)
    # ۴) لاگ نوبتها
    pg.click("#dlog-tgl"); pg.wait_for_timeout(600)
    results["log_rendered"] = pg.evaluate("(() => { const t = (document.getElementById('dlog-list')||{textContent:''}).textContent; return t.includes('گویندهٔ الف') && t.includes('۰:۰۶'); })()")
    pg.screenshot(path=f"{REPO}/static/shots/debate-log-mobile.png", full_page=True)
    b.close()
print("PAGEERRORS:", json.dumps(pageerrors, ensure_ascii=False))
print(json.dumps(results, ensure_ascii=False, indent=1))
