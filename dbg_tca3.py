import asyncio, json
from playwright.async_api import async_playwright
BASE="http://127.0.0.1:3210"; TOK=open("/tmp/ch_agent_token").read().strip(); UID=open("/tmp/ch_agent_uid").read().strip()
EXE="/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        pg = await (await b.new_context(viewport={"width":390,"height":844}, locale="fa-IR")).new_page()
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');location.reload()")
        await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(4000)
        await pg.evaluate("(()=>{const o=window.topCreatorsAll;window.__tcaN=0;window.topCreatorsAll=function(){window.__tcaN++;return o.apply(this,arguments)}})()")
        await pg.evaluate("topCreatorsAll()")
        for i in range(8):
            await pg.wait_for_timeout(4000)
            if i % 2 == 0: await pg.evaluate("document.getElementById('tca-sentinel')?.scrollIntoView()")
            d = await pg.evaluate("(()=>{const s=window._tcaState;return {n:window.__tcaN,page:!!document.getElementById('tca-page'),pool:s?s.pool.length:-1,drawn:s?s.drawn:-1,rows:document.querySelectorAll('#tca-list .tca-row').length}})()")
            print(i, json.dumps(d))
        await b.close()
asyncio.run(main())
