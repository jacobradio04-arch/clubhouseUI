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
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.removeItem('ch_room');location.reload()")
        await pg.wait_for_load_state("networkidle")
        await pg.wait_for_timeout(7000)
        proof = {}
        # 1. home live rooms row (generic fallback beyond 3 pinned houses)
        proof["home_live"] = await pg.evaluate("""(() => JSON.stringify({
          cards: document.querySelectorAll('#live-carousel .live-card').length,
          cnt: (document.getElementById('live-car-cnt')||{}).textContent || null,
          speakers: document.querySelectorAll('.card .creator-card, [id*=speaker] .card').length,
          note: (document.getElementById('club-q-out')||{innerText:''}).innerText.slice(0,120)
        }))()""")
        # 2. popularHousesAll: seeded from search + join modal (cancel — no mutation)
        await pg.evaluate("popularHousesAll()")
        await pg.wait_for_timeout(7000)
        proof["pha"] = await pg.evaluate("""(() => JSON.stringify({
          rows: document.querySelectorAll('#pha-list .set-row').length,
          cnt: (document.getElementById('pha-count')||{}).textContent,
          joinBtns: document.querySelectorAll('#pha-list [data-hf]').length,
          memberBtns: [...document.querySelectorAll('#pha-list .mini')].filter(b=>b.disabled).length
        }))()""")
        hf = await pg.evaluate("(() => { const b = document.querySelector('#pha-list [data-hf]'); if (b) b.click(); return !!b; })()")
        await pg.wait_for_timeout(700)
        proof["pha_modal"] = await pg.evaluate("""(() => { const m = document.querySelector('.modal'); return m ? m.innerText.slice(0, 80) : null; })()""")
        await pg.evaluate("(() => { const b = [...document.querySelectorAll('.modal .btn')].find(x => x.textContent.trim()==='انصراف'); if (b) b.click(); })()")
        await pg.wait_for_timeout(400)
        proof["pha_modal_closed"] = await pg.evaluate("document.querySelectorAll('.modal').length")
        # 3. liveSpeakersAll: unified counter
        await pg.evaluate("liveSpeakersAll()")
        await pg.wait_for_timeout(8000)
        proof["lsa"] = await pg.evaluate("""(() => { const s = window._lsaState; return JSON.stringify({
          rows: document.querySelectorAll('#lsa-list .lsa-row').length,
          cnt: (document.getElementById('lsa-count')||{}).textContent,
          usersLen: s ? s.users.length : null,
          liveSet: (window._lsaLive && window._lsaLive.set.size) || 0
        }); })()""")
        # 4. liveRoomsAll: block-count phrasing
        await pg.evaluate("liveRoomsAll()")
        await pg.wait_for_timeout(9000)
        proof["lra"] = await pg.evaluate("""(() => JSON.stringify({
          cnt: (document.getElementById('lra-count')||{}).textContent,
          rows: document.querySelectorAll('#lra-list .lr-card').length
        }))()""")
        # 5. Agora raw error mapped in toast()
        await pg.evaluate("toast('AgoraRTCError CAN_NOT_GET_GATEWAY_SERVER: operation aborted')")
        await pg.wait_for_timeout(300)
        proof["toast_agora"] = await pg.evaluate("(() => { const t = document.querySelector('.toast'); return t ? t.textContent : null; })()")
        # 6. online listener: dispatch event → refetch toast
        await pg.evaluate("window.dispatchEvent(new Event('online'))")
        await pg.wait_for_timeout(1200)
        proof["online_toast"] = await pg.evaluate("(() => { const t = document.querySelector('.toast'); return t ? t.textContent : null; })()")
        # 7. deeplink broken room code → honest Persian, no raw Agora
        await pg.evaluate("localStorage.setItem('ch_deeplink', JSON.stringify({type:'r', id:'zzzzz9', t: Date.now()}))")
        await pg.evaluate("consumeDeeplink()")
        await pg.wait_for_timeout(2500)
        proof["deeplink"] = await pg.evaluate("""(() => JSON.stringify({
          screen: window.S ? window.S._curScreen : null,
          roomCode: window.S ? window.S.roomCode : null,
          toast: (document.querySelector('.toast')||{textContent:null}).textContent
        }))()""")
        await pg.evaluate("homeScreen()")
        await pg.wait_for_timeout(1500)
        # 8. refresh mid-page → same sub-screen restored
        await pg.evaluate("exploreScreen()")
        await pg.wait_for_timeout(1500)
        await pg.reload()
        await pg.wait_for_load_state("networkidle")
        await pg.wait_for_timeout(6000)
        proof["restore"] = await pg.evaluate("window.S ? window.S._curScreen : null")
        print(json.dumps({"errs": errs[:3], "proof": proof}, ensure_ascii=False, indent=1))
        await b.close()
asyncio.run(main())
