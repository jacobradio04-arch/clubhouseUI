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
        code = await pg.evaluate("""(async()=>{const j=await api('get_recent_channels_speakers?page_size=10',null,{quiet:true});const c=(j.channels||j.recent_channels||[]).find(c=>c&&c.channel);return c?c.channel:null})()""")
        print("live channel:", code)
        if code:
            ok = await pg.evaluate(f"resolveChLink('https://www.clubhouse.com/i/x/{code}')")
            await pg.wait_for_timeout(4000)
            onRoom = await pg.evaluate("!!document.getElementById('room-dock')||!!document.querySelector('.room-stage')||window.S.roomChannel===arguments_hint" if False else "(()=>({room: window.S && (S.roomChannel||S.channel||null), dock: !!document.querySelector('#room-dock,.room-dock,.rt-state')}))()")
            print("resolved:", ok, "state:", json.dumps(onRoom))
            await pg.screenshot(path="shots/inv_live_room_open.png")
            await pg.evaluate("typeof leaveRoom==='function' && leaveRoom()")
        await b.close()
asyncio.run(main())
