import asyncio, json
from playwright.async_api import async_playwright
BASE="http://127.0.0.1:3210"; TOK=open("/tmp/ch_agent_token").read().strip(); UID=open("/tmp/ch_agent_uid").read().strip()
EXE="/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        pg = await (await b.new_context(viewport={"width":390,"height":844}, locale="fa-IR")).new_page()
        reqs=[]
        def on_resp(r):
            if "/api/follow" in r.url or "/api/unfollow" in r.url: reqs.append((r.url.split("/api/")[-1], r.status))
        pg.on("response", on_resp)
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');location.reload()")
        await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(4000)
        await pg.evaluate("topCreatorsAll()"); await pg.wait_for_timeout(8000)
        # یک ردیف دنبالنشده از پیشنهاد سرور
        t = await pg.evaluate("(()=>{const b=[...document.querySelectorAll('#tca-list .fb-follow')].find(x=>x.textContent==='دنبال');if(!b)return null;const row=b.closest('.tca-row');return {uid:b.dataset.fuid,name:row.querySelector('.set-t').textContent.trim()}})()")
        print("target:", json.dumps(t, ensure_ascii=False))
        # کلیک فالو (toggle واقعی)
        await pg.evaluate("(()=>{[...document.querySelectorAll('#tca-list .fb-follow')].find(x=>x.textContent==='دنبال').click()})()")
        await pg.wait_for_timeout(4000)
        after = await pg.evaluate("(()=>{const b=[...document.querySelectorAll('#tca-list .fb-follow')].find(x=>x.dataset.fuid==='%s');return b?b.textContent:'gone'})()"%t["uid"])
        store = await pg.evaluate("window.followStore ? followStore.has('%s') : 'n/a'"%t["uid"])
        print("after follow:", after, "| followStore.has:", store, "| net:", reqs)
        # بازگردانی: آنفالو
        reqs.clear()
        await pg.evaluate("(()=>{[...document.querySelectorAll('#tca-list .fb-follow')].find(x=>x.dataset.fuid==='%s').click()})()"%t["uid"])
        await pg.wait_for_timeout(4000)
        after2 = await pg.evaluate("(()=>{const b=[...document.querySelectorAll('#tca-list .fb-follow')].find(x=>x.dataset.fuid==='%s');return b?b.textContent:'gone'})()"%t["uid"])
        store2 = await pg.evaluate("followStore.has('%s')"%t["uid"])
        print("after unfollow:", after2, "| followStore.has:", store2, "| net:", reqs)
        await pg.screenshot(path="shots/tca_follow_test.png")
        await b.close()
asyncio.run(main())
