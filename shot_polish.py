# -*- coding: utf-8 -*-
"""اسکرین ثبتی از خانه/کاوش/هاوس/ریپلی — python3 shot_polish.py <prefix>"""
import sys, asyncio
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
PRE = sys.argv[1] if len(sys.argv) > 1 else "shot"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        pg = await ctx.new_page()
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');location.reload()")
        await pg.wait_for_load_state("networkidle")
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path=f"shots/{PRE}_home.png", full_page=False)
        # کاوش
        try:
            await pg.evaluate("typeof go==='function'&&go('explore')")
            await pg.wait_for_timeout(1800)
            await pg.screenshot(path=f"shots/{PRE}_explore.png")
        except Exception as e:
            print("explore fail", e)
        # هاوس: اولین کارت هاوس
        try:
            await pg.evaluate("typeof go==='function'&&go('houses')")
            await pg.wait_for_timeout(1800)
            await pg.screenshot(path=f"shots/{PRE}_houses.png")
            await pg.evaluate("document.querySelector('.house,.house-card,.card-room')?.click()")
            await pg.wait_for_timeout(2000)
            await pg.screenshot(path=f"shots/{PRE}_house.png")
        except Exception as e:
            print("house fail", e)
        # ریپلی
        try:
            await pg.evaluate("typeof go==='function'&&go('replays')")
            await pg.wait_for_timeout(1800)
            await pg.screenshot(path=f"shots/{PRE}_replays.png")
        except Exception as e:
            print("replays fail", e)
        await b.close()
        print("done", PRE)

asyncio.run(main())
