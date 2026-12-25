#!/usr/bin/env python3
import asyncio, json
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
TOK = json.load(open("/root/reprobe/tok_72931940.json"))
PAGES = ["homeScreen()","exploreScreen()","chatsScreen()","notificationsScreen()","notifSettingsScreen()","replaysScreen()","myClubsScreen()","eventsScreen()","friendsScreen()","topicScreen()"]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width":390,"height":844})
        pg = await ctx.new_page()
        await pg.add_init_script("window.addEventListener('error',e=>{window.__errs=(window.__errs||[]).concat((e.error&&e.error.stack)||e.message+' (no stack)')});")
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token',{json.dumps(TOK['auth_token'])});localStorage.setItem('ch_uid',{json.dumps(TOK['user_id'])});localStorage.setItem('ch_palette','a')")
        await pg.goto(BASE + "/?v=tour")
        await pg.wait_for_timeout(3500)
        for fn in PAGES:
            try: await pg.evaluate(fn)
            except Exception as e: print("evalerr", fn, str(e)[:120])
            await pg.wait_for_timeout(2500)
        errs = await pg.evaluate("window.__errs||[]")
        print("errs:", len(errs))
        for e in errs: print("----\n", str(e)[:1500])
        await b.close()
asyncio.run(main())
