#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""اثبات مکانیزم فیکس کامنت دروناتاق با موک API (upstream واقعی موقتاً ۵۰۳):
   ورود اتاق → کلیک فاب کامنتها → .rc-feed باید node جابجاشده به #comments-host باشد و ردیفهای کامنت رندر شوند."""
import json, sys
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:3210"
RAW = json.load(open("/root/reprobe/tokens-20261219.json"))
ACC = RAW if isinstance(RAW, list) else RAW.get("accounts", RAW)
TOK, UID = ACC[0]["token"], ACC[0]["uid"]
MSGS = {"success": True, "messages": [
    {"message_id": 1, "message": "سلام به همه", "user_profile": {"user_id": 2054031946, "name": "Skeptic Tyson"}},
    {"message_id": 2, "message": "شب شعر نزدیک است", "user_profile": {"user_id": 42683222, "name": "Harry Potter"}},
], "num_messages": 2}
FEED = {"success": True, "items": [{"channel": {"channel": "TESTROOM123", "topic": "شب شعر و ترانه", "num_all": 2,
        "users": [{"user_id": 563650291, "name": "جیکوب المستشار"}]}}]}

def h(route):
    ep = route.request.url.split("/api/")[-1].split("?")[0]
    m = {"get_feed_v3": FEED, "get_channel_messages": MSGS,
         "me": {"success": True, "user_profile": {"user_id": int(UID), "name": "من"}, "following_ids": []}}
    body = m.get(ep, {"success": True} if ep in ("join_channel", "join") else {"success": False, "error_message": "MOCK"})
    route.fulfill(content_type="application/json", body=json.dumps(body))

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR").new_page()
    pg.route("**/api/**", h)
    pg.goto(BASE, wait_until="domcontentloaded")
    pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.setItem('ch_ob_done_{UID}','1')")
    pg.goto(BASE, wait_until="domcontentloaded")
    pg.wait_for_timeout(2500)
    pg.evaluate("roomScreen('TESTROOM123')")
    pg.wait_for_timeout(2500)
    st = pg.evaluate("""(() => {
      document.getElementById('b-comments').click();
      return new Promise(res => setTimeout(() => {
        const host = document.getElementById('comments-host');
        const ov = document.getElementById('comments-ov');
        const feed = host && host.querySelector('.rc-feed');
        const live = feed && feed.querySelector('.lc-feed#lc-feed');
        res({shown: ov && ov.classList.contains('show'),
             feedInHost: !!feed,
             feedIsLive: !!live,
             rows: live ? live.querySelectorAll('.lc-row').length : -1,
             sendBar: !!document.querySelector('.comments-host .lc-bar')});
      }, 800));
    })()""")
    print("state:", st)
    pg.screenshot(path="/root/ch-web-live/shots/fix-inroom-comments.png")
    b.close()
ok = st["shown"] and st["feedInHost"] and st["feedIsLive"] and st["rows"] == 2 and st["sendBar"]
print("PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)
