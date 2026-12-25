#!/usr/bin/env python3
import asyncio, json
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
TOK = json.load(open("/root/reprobe/tok_72931940.json"))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        for attempt in range(3):
            ctx = await b.new_context(viewport={"width":390,"height":844})
            pg = await ctx.new_page()
            await pg.add_init_script("window.addEventListener('error',e=>{window.__errs=(window.__errs||[]).concat((e.error&&e.error.stack)||e.message+' (no stack)')});")
            await pg.goto(BASE)
            await pg.evaluate(f"localStorage.setItem('ch_token',{json.dumps(TOK['auth_token'])});localStorage.setItem('ch_uid',{json.dumps(TOK['user_id'])})")
            await pg.goto(BASE + f"/?v=t{attempt}")
            await pg.wait_for_timeout(1200)
            for fn in ["homeScreen()","notificationsScreen()","replaysScreen()","chatsScreen()","exploreScreen()","homeScreen()"]:
                try: await pg.evaluate(fn)
                except Exception: pass
                await pg.wait_for_timeout(900)
            errs = await pg.evaluate("window.__errs||[]")
            print(f"attempt {attempt}: {len(errs)}")
            for e in errs: print("----\n", e[:1500])
            await ctx.close()
        await b.close()
asyncio.run(main())
