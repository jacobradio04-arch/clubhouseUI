import asyncio, json
from playwright.async_api import async_playwright
BASE="http://127.0.0.1:3210"; TOK=open("/tmp/ch_agent_token").read().strip(); UID=open("/tmp/ch_agent_uid").read().strip()
EXE="/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
FAKE_CH = {
  "topic": "اتاق تست زیرنویس زنده — فاز ۲",
  "users": [
    {"user_id": 111111, "name": "گویندهٔ اول", "is_speaker": True, "photo": "https://dummy/left.png"},
    {"user_id": 222222, "name": "گویندهٔ دوم", "is_speaker": True, "photo": ""},
    {"user_id": 999999, "name": "تماشاچی نمونه", "is_speaker": False, "photo": ""},
  ],
}
JOIN = {"user_profile_id": 999999, "user_capabilities": {}}
LINES = [
  {"i":1,"uid":"111111","name":"گویندهٔ اول","t":1797591500,"text":"سلام به همهٔ دوستان، خوش اومدید به اتاق امشب"},
  {"i":2,"uid":"222222","name":"گویندهٔ دوم","t":1797591512,"text":"ممنون، موضوع امشب بررسی ساختار اقتصادیه"},
  {"i":3,"uid":"111111","name":"گویندهٔ اول","t":1797591524,"text":"از زوایای مختلف این موضوع رو بررسی میکنیم"},
]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        for theme in ("light","dark"):
            pg = await (await b.new_context(viewport={"width":390,"height":844}, locale="fa-IR")).new_page()
            await pg.goto(BASE)
            await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');location.reload()")
            await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(5000)
            r = await pg.evaluate(f"""(() => {{
              if (typeof drawRoom !== 'function') return 'drawRoom missing';
              S.roomCode = 'LIVECAPTEST01'; S.roomChannelId='LIVECAPTEST01'; S.uid='999999';
              S.users = {json.dumps(FAKE_CH['users'])}; S.me = {{name:'تماشاچی نمونه', photo:''}};
              S._isSpeaker = false; S.isRoomMod = false;
              drawRoom({json.dumps(FAKE_CH, ensure_ascii=False)}, null, {json.dumps(JOIN, ensure_ascii=False)});
              return 'drawn';
            }})()""")
            await pg.wait_for_timeout(1500)
            # پنل باز شود (کلیک واقعی)
            await pg.evaluate("document.getElementById('cap-tgl').click()")
            await pg.wait_for_timeout(400)
            await pg.evaluate(f"capRenderLines({json.dumps(LINES, ensure_ascii=False)}, {{}})")
            await pg.evaluate("document.querySelectorAll('#cap-users .cap-u')[0]?.classList.add('on')")
            await pg.evaluate("document.getElementById('cap-lines').scrollTop=99999")
            await pg.evaluate("document.getElementById('cap-body').scrollIntoView({block:'center'})")
            await pg.wait_for_timeout(800)
            info = await pg.evaluate("(()=>({open:document.getElementById('cap-body').style.display, lines:document.querySelectorAll('#cap-lines .cap-line').length, users:document.querySelectorAll('#cap-users .cap-u').length, state:document.getElementById('cap-state').textContent}))()")
            print(theme, json.dumps(info, ensure_ascii=False))
            await pg.screenshot(path=f"shots/cap-panel-{theme}.png", full_page=False)
            await pg.close()
        await b.close()
asyncio.run(main())
