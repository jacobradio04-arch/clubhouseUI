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
        await pg.evaluate("topCreatorsAll()"); await pg.wait_for_timeout(5000)
        for label in ["پیشنهاد سرور","دنبالشدهها","همه"]:
            r = await pg.evaluate("(l)=>{const b=[...document.querySelectorAll('#tca-chips .snap-chip')].find(x=>x.textContent.trim()===l);if(!b)return 'NOCHIP';b.click();return 'ok'}", label)
            await pg.wait_for_timeout(700)
            st = await pg.evaluate("(()=>{const s=window._tcaState;return {f:s.filter,rows:document.querySelectorAll('#tca-list .tca-row').length,cnt:document.getElementById('tca-count').textContent,note:document.getElementById('tca-list').textContent.replace(/\\s+/g,' ').slice(0,90)}})()")
            print(label, r, json.dumps(st, ensure_ascii=False))
            await pg.screenshot(path=f"shots/tca_f_{label}.png")
        await b.close()
asyncio.run(main())
