# -*- coding: utf-8 -*-
"""اسکرین: بخش ۷تایی سرشناسان خانه + صفحهٔ topCreatorsAll + فیلترها"""
import asyncio
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');location.reload()")
        await pg.wait_for_load_state("networkidle")
        await pg.wait_for_timeout(3000)
        # بخش سرشناسان در خانه — اسکرول تا دیده شود
        await pg.evaluate("document.getElementById('pinned-creators')?.scrollIntoView({block:'center'})")
        await pg.wait_for_timeout(2500)
        n = await pg.evaluate("document.querySelectorAll('#pinned-creators .creator-card').length")
        btn = await pg.evaluate("!!document.querySelector('#pinned-creators .tc-allbtn')")
        print("home cards:", n, "allBtn:", btn)
        await pg.screenshot(path="shots/tca_home_section.png")
        # صفحهٔ کامل
        await pg.evaluate("typeof topCreatorsAll==='function' && topCreatorsAll()")
        await pg.wait_for_timeout(3000)
        c1 = await pg.evaluate("document.querySelectorAll('#tca-list .tca-row').length")
        cnt = await pg.evaluate("document.getElementById('tca-count')?.textContent")
        print("tca rows:", c1, "count:", cnt)
        await pg.screenshot(path="shots/tca_page_top.png")
        # فیلتر دنبالشدهها (حالت خالی صادقانه)
        await pg.evaluate("[...document.querySelectorAll('#tca-chips .snap-chip')].find(b=>b.textContent==='دنبالشدهها')?.click()")
        await pg.wait_for_timeout(600)
        emp = await pg.evaluate("document.getElementById('tca-list')?.textContent.trim().slice(0,80)")
        print("followed empty:", emp)
        await pg.screenshot(path="shots/tca_filter_followed.png")
        # سرچ درونصفحهای
        await pg.evaluate("[...document.querySelectorAll('#tca-chips .snap-chip')].find(b=>b.textContent==='همه')?.click()")
        await pg.fill("#tca-q", "jacob")
        await pg.wait_for_timeout(900)
        rows = await pg.evaluate("document.querySelectorAll('#tca-list .tca-row').length")
        print("search jacob rows:", rows)
        await pg.screenshot(path="shots/tca_search.png")
        print("pageerrors:", errs[:3])
        await b.close()
asyncio.run(main())
