import asyncio, json
from playwright.async_api import async_playwright
BASE="http://127.0.0.1:3210"
tok=json.load(open('/root/reprobe/tok_110170018.json'))
T,U=tok['auth_token'],tok['user_id']
EXE="/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        pg = await (await b.new_context(viewport={"width":390,"height":844}, locale="fa-IR")).new_page()
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{T}');localStorage.setItem('ch_uid','{U}');localStorage.removeItem('ch_room');localStorage.removeItem('ch_room_t');location.reload()")
        await pg.wait_for_timeout(6000)
        await pg.evaluate("clubScreen('1106414745')")
        await pg.wait_for_timeout(5000)
        await pg.evaluate("[...document.querySelectorAll('.sc-tab')].find(b=>b.dataset.t==='tp-mem')?.click()")
        await pg.wait_for_timeout(4000)
        html = await pg.evaluate("document.getElementById('tp-mem')?.innerHTML.slice(0,600)")
        print("tp-mem:", html)
        await b.close()
asyncio.run(main())
