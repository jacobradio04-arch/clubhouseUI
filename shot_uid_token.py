#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""شات شیت توکن نشست با User ID کنار توکن."""
import json
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3210"
RAW = json.load(open("/root/reprobe/tokens-20261219.json"))
ACC = RAW if isinstance(RAW, list) else RAW.get("accounts", RAW)
TOK = {"auth_token": ACC[0]["token"], "user_id": ACC[0]["uid"]}
OUT = "/root/ch-web-live/shots/uid-next-to-token-sheet.png"

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR").new_page()
    pg.goto(BASE, wait_until="domcontentloaded")
    pg.evaluate(f"localStorage.setItem('ch_token','{TOK['auth_token']}');localStorage.setItem('ch_uid','{TOK['user_id']}');localStorage.setItem('ch_ob_done_{TOK['user_id']}','1')")
    pg.goto(BASE, wait_until="domcontentloaded")
    pg.wait_for_timeout(4000)
    pg.evaluate("document.getElementById('top-av').click()")
    pg.wait_for_timeout(600)
    pg.evaluate("document.getElementById('am-token').click()")
    pg.wait_for_timeout(800)
    uid = pg.evaluate("(document.getElementById('tok-uid')||{}).textContent")
    print("uid rendered:", repr(uid))
    pg.screenshot(path=OUT)
    b.close()
