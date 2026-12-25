#!/usr/bin/env python3
import json, subprocess, sys, time
from playwright.sync_api import sync_playwright
sys.path.insert(0, "/root/clubweb-study/snap16b/ch-web")
exec(open("/root/clubweb-study/snap16b/ch-web/measure_poll.py").read().split("def main()")[0].replace('#!/usr/bin/env python3',''))

with sync_playwright() as pw:
    b = pw.chromium.launch(headless=True, args=["--no-sandbox"])
    ctx = b.new_context()
    ctx.add_init_script(INIT_ROOM)
    pg = ctx.new_page()
    pg.on("console", lambda m: print("CON:", m.type, m.text[:200]))
    pg.on("pageerror", lambda e: print("PAGEERR:", str(e)[:300]))
    pg.goto(BASE_URL[False] + "/", timeout=30000)
    pg.wait_for_timeout(3000)
    print("hidden=", pg.evaluate("document.hidden"))
    print("body:", pg.evaluate("document.body.innerText.slice(0,300)").replace("\n", " | ")[:300])
    print("mode:", pg.evaluate("window.SmartPoll && SmartPoll.mode()"))
    r = wait_virtual_5min(pg)
    print("5min:", json.dumps(r))
    print("stats:", pg.evaluate("window.SmartPoll && SmartPoll.stats()"))
    b.close()
