import asyncio, json, sys
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
TAG = sys.argv[1] if len(sys.argv) > 1 else "after"
PAGES = [("home", None), ("pha", "popularHousesAll()"), ("lsa", "liveSpeakersAll()"),
         ("tca", "topCreatorsAll()"), ("lra", "liveRoomsAll()")]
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
        await pg.wait_for_timeout(7000)
        out = {}
        for name, call in PAGES:
            if call:
                try:
                    await pg.evaluate(call)
                except Exception as e:
                    out[name] = {"err": str(e)}
                    continue
            await pg.wait_for_timeout(6000)
            await pg.screenshot(path=f"shots/{TAG}_{name}.png")
            out[name] = {"top": await pg.evaluate("document.querySelector('.topbar,.top-t')?.textContent?.trim()?.slice(0,40)")}
            if name != "home":
                await pg.evaluate("homeScreen()")
                await pg.wait_for_timeout(2000)
        print(json.dumps({"errs": errs[:3], "out": out}, ensure_ascii=False))
        await b.close()
asyncio.run(main())
