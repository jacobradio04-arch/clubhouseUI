#!/usr/bin/env python3
import asyncio, json
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
TOK = json.load(open("/root/reprobe/tok_72931940.json"))
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width":390,"height":844})
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:400]))
        await pg.goto(BASE)
        await pg.wait_for_timeout(400)
        await pg.evaluate(f"localStorage.setItem('ch_token',{json.dumps(TOK['auth_token'])});localStorage.setItem('ch_uid',{json.dumps(TOK['user_id'])})")
        await pg.goto(BASE + "/?v=tour")
        await pg.wait_for_timeout(4000)
        for fn in ["homeScreen()","exploreScreen()","chatsScreen()","notificationsScreen()","notifSettingsScreen()","replaysScreen()","myClubsScreen()","eventsScreen()","friendsScreen()"]:
            n = len(errs)
            try: await pg.evaluate(fn)
            except Exception as e: print("eval err", fn, str(e)[:100])
            await pg.wait_for_timeout(2200)
            if len(errs) > n: print("ERR after", fn, errs[-1][:200])
        print("total:", len(errs))
        await b.close()
asyncio.run(main())
