#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""شات فیکس سرشناسان: دکمهٔ فالو مستقیم بجای «مشاهده» در کارتهای سرشناسان و پیشنهاد فالو."""
import json, sys
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:3210"
RAW = json.load(open("/root/reprobe/tokens-20261219.json"))
ACC = RAW if isinstance(RAW, list) else RAW.get("accounts", RAW)
TOK, UID = ACC[0]["token"], ACC[0]["uid"]
OUT = "/root/ch-web-live/shots/fix-creators-follow.png"

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR").new_page()
    pg.goto(BASE, wait_until="domcontentloaded")
    pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.setItem('ch_ob_done_{UID}','1')")
    pg.goto(BASE, wait_until="domcontentloaded")
    pg.wait_for_timeout(4000)
    st = pg.evaluate("""(() => {
      const pc = document.getElementById('pinned-creators');
      if (!pc) return {found:false};
      const cards = [...pc.querySelectorAll('.creator-card')];
      return {found:true, cards: cards.length,
        follows: cards.filter(c => c.querySelector('.fb-follow')).length,
        views: cards.filter(c => [...c.querySelectorAll('.mini')].some(m => m.textContent.trim()==='مشاهده' && !m.classList.contains('fb-follow'))).length,
        labels: cards.slice(0,3).map(c => (c.querySelector('.fb-follow')||{}).textContent)};
    })()""")
    print("state:", st)
    el = pg.query_selector("#pinned-creators")
    if el: el.screenshot(path=OUT)
    pg.screenshot(path=OUT.replace(".png", "-full.png"), full_page=False)
    b.close()
    ok = st["found"] and st["follows"] > 0 and st["views"] == 0
    print("PASS" if ok else "FAIL")
    sys.exit(0 if ok else 1)
