import asyncio, json
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        pg = await (await b.new_context(viewport={"width":390,"height":844}, locale="fa-IR")).new_page()
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');location.reload()")
        await pg.wait_for_load_state("networkidle")
        await pg.wait_for_timeout(24000)
        await pg.evaluate("document.getElementById('pinned-creators')?.scrollIntoView({block:'center'})")
        await pg.wait_for_timeout(1500)
        d = await pg.evaluate("(()=>{const pc=document.getElementById('pinned-creators');return {cards:pc.querySelectorAll('.creator-card').length, names:[...pc.querySelectorAll('.creator-card .t')].map(e=>e.textContent), btn:!!pc.querySelector('.tc-allbtn'), txt:pc.textContent.replace(/\\s+/g,' ').slice(0,160)}})()")
        print(json.dumps(d, ensure_ascii=False))
        await pg.screenshot(path="shots/tca_home_section.png")
        await pg.evaluate("topCreatorsAll()")
        await pg.wait_for_timeout(6000)
        d2 = await pg.evaluate("(()=>{const s=window._tcaState;return {rows:document.querySelectorAll('#tca-list .tca-row').length, cnt:document.getElementById('tca-count').textContent, btns:[...document.querySelectorAll('#tca-list .fb-follow')].slice(0,3).map(b=>b.textContent), first:[...document.querySelectorAll('#tca-list .set-t')].slice(0,4).map(e=>e.textContent.trim())}})()")
        print(json.dumps(d2, ensure_ascii=False))
        await pg.screenshot(path="shots/tca_page_top.png")
        # اسکرول بیپایان: تا ته
        await pg.evaluate("document.getElementById('tca-sentinel').scrollIntoView()")
        await pg.wait_for_timeout(3000)
        d3 = await pg.evaluate("(()=>{const s=window._tcaState;return {rows:document.querySelectorAll('#tca-list .tca-row').length, drawn:s.drawn, done:s.done, more:document.getElementById('tca-more').textContent.replace(/\\s+/g,' ').slice(0,80)}})()")
        print(json.dumps(d3, ensure_ascii=False))
        await pg.screenshot(path="shots/tca_page_bottom.png")
        # فیلتر پیشنهاد سرور
        await pg.evaluate("[...document.querySelectorAll('#tca-chips .snap-chip')].find(b=>b.textContent==='پیشنهاد سرور')?.click()")
        await pg.wait_for_timeout(800)
        print("srv filter:", await pg.evaluate("document.getElementById('tca-count').textContent"))
        await pg.screenshot(path="shots/tca_filter_srv.png")
        await pg.evaluate("[...document.querySelectorAll('#tca-chips .snap-chip')].find(b=>b.textContent==='دنبالشدهها')?.click()")
        await pg.wait_for_timeout(800)
        print("followed filter:", await pg.evaluate("document.getElementById('tca-list').textContent.replace(/\\s+/g,' ').slice(0,100)"))
        await b.close()
asyncio.run(main())
