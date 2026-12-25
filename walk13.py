# -*- coding: utf-8 -*-
"""آزمون بصری دکمهٔ فالو متقابل در peopleListScreen با دیتای واقعی سرچ (بدون فالو واقعی)."""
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
        page.on("pageerror", lambda e: errs.append(str(e)[:200]))
        await page.goto(BASE)
        await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.removeItem('ch_room');")
        await page.goto(BASE); await page.wait_for_timeout(4000)
        r = await page.evaluate("""(async () => {
          const sr = await api('search', {query:'a', limit_to_object_types:['UserProfile'], limit:8});
          const us = (sr.items||[]).map(i=>i.user).filter(u=>u && u.user_id!=null);
          if (!us.length) return {rows:0, note:'no-data'};
          const _api = api;
          window.api = async (ep, body) => {
            if (typeof ep === 'string' && ep.startsWith('get_followers')) return {users: us, success: true};
            return _api(ep, body);
          };
          await peopleListScreen('get_followers', 'آزمون فالو', Number(S.uid));
          window.api = _api;
          return {rows: document.querySelectorAll('.page .card').length,
                  btns: Array.from(document.querySelectorAll('.page .mini')).slice(0,5).map(x=>x.textContent)};
        })()""")
        print(json.dumps({"test": r, "errors": errs[:5]}, ensure_ascii=False, indent=1))
        await page.screenshot(path="shots/f4-followers-btns.png")
        await b.close()

asyncio.run(main())
