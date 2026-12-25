# -*- coding: utf-8 -*-
"""Verify AFTER fix: own profile pfeed shows replay card (not blank), empty/fail states honest; no stuck skeletons."""
import asyncio, json
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errs.append("PAGEERR: " + str(e)[:300]))
        await page.goto(BASE)
        await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.removeItem('ch_room');")
        await page.goto(BASE); await page.wait_for_timeout(3000)
        await page.evaluate(f"profileScreen({UID})")
        await page.wait_for_timeout(7000)
        st = await page.evaluate("""(() => ({
          skel: document.querySelectorAll('.card.skel').length,
          pfeedCards: document.querySelectorAll('#pfeed .replay-card').length,
          pfeedTxt: (document.getElementById('pfeed')||{}).textContent?.trim().slice(0,140)||'',
          pfeedHasBlankCard: [...document.querySelectorAll('#pfeed .card')].some(c=>!c.classList.contains('replay-card') && !c.textContent.trim()),
        }))()""")
        print("AFTER own:", json.dumps(st, ensure_ascii=False))
        # click the replay card → replay screen must open (not stuck skeleton)
        await page.evaluate("document.querySelector('#pfeed .replay-card').click()")
        await page.wait_for_timeout(8000)
        st2 = await page.evaluate("""(() => ({
          skel: document.querySelectorAll('.card.skel').length,
          isReplayScreen: !!document.querySelector('.page .room-head') || (document.querySelector('.page .t')||{}).textContent||'',
          note: (document.querySelector('.page .note')||{}).textContent||'',
        }))()""")
        print("AFTER click:", json.dumps(st2, ensure_ascii=False), "errs:", errs[:4])
        # simulated network failure: honest fallback (no endless skeleton)
        errs.clear()
        await page.evaluate(f"profileScreen({UID})")
        await page.wait_for_timeout(1500)
        await page.evaluate("""(() => { const of = window.fetch; window.fetch = () => Promise.reject(new TypeError('net down')); window.__of = of; })()""")
        await page.evaluate(f"profileScreen({UID})")
        await page.wait_for_timeout(6000)
        st3 = await page.evaluate("""(() => ({
          skel: document.querySelectorAll('.card.skel').length,
          notes: [...document.querySelectorAll('.page .note')].map(n=>n.textContent.trim().slice(0,80)),
        }))()""")
        print("AFTER netfail:", json.dumps(st3, ensure_ascii=False))
        await page.evaluate("window.fetch = window.__of")
        await b.close()
asyncio.run(main())
