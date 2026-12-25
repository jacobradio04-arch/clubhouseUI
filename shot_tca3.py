import asyncio, json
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
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');location.reload()")
        await pg.wait_for_load_state("networkidle")
        await pg.wait_for_timeout(8000)
        print("screen:", await pg.evaluate("document.querySelector('.topbar,.top-t,.login-title,#login-email')?.textContent?.trim()?.slice(0,40)"))
        pc = await pg.evaluate("!!document.getElementById('pinned-creators')")
        print("pinned-creators exists:", pc)
        print("pc html len:", await pg.evaluate("(document.getElementById('pinned-creators')||{innerHTML:''}).innerHTML.length"))
        await pg.evaluate("topCreatorsAll()")
        await pg.wait_for_timeout(6000)
        d = await pg.evaluate("(()=>{const s=window._tcaState;return {pool:s.pool.map(r=>String(r.u.user_id)+'/'+r.src), drawn:s.drawn, done:s.done, rows:document.querySelectorAll('#tca-list .tca-row').length, cnt:document.getElementById('tca-count').textContent}})()")
        print(json.dumps(d, ensure_ascii=False))
        await pg.screenshot(path="shots/tca_page_top.png")
        print("errs:", errs[:3])
        await b.close()
asyncio.run(main())
