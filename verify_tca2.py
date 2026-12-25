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
        await pg.evaluate("topCreatorsAll()")
        for i in range(14):
            await pg.wait_for_timeout(4000)
            if i % 2 == 0: await pg.evaluate("document.getElementById('tca-sentinel').scrollIntoView()")
            d = await pg.evaluate("(()=>{const s=window._tcaState;return {rows:document.querySelectorAll('#tca-list .tca-row').length,pool:s.pool.length,drawn:s.drawn,done:s.done,blocks:s.blockIdx,busy:s.busy,more:document.getElementById('tca-more').textContent.replace(/\\s+/g,' ').slice(0,70),cnt:document.getElementById('tca-count').textContent.slice(0,50)}})()")
            print(i, json.dumps(d, ensure_ascii=False))
            if d["done"]: break
        await pg.screenshot(path="shots/tca_page_bottom.png")
        await b.close()
asyncio.run(main())
