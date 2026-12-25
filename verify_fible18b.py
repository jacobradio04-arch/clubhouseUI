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
        await pg.wait_for_timeout(12000)
        proof = {}
        proof["home_live"] = await pg.evaluate("""(() => JSON.stringify({
          cards: document.querySelectorAll('#live-carousel .live-card').length,
          cnt: (document.getElementById('live-car-cnt')||{}).textContent || null
        }))()""")
        # refresh mid-page persistence
        await pg.evaluate("exploreScreen()")
        await pg.wait_for_timeout(2000)
        await pg.reload()
        await pg.wait_for_load_state("networkidle")
        await pg.wait_for_timeout(9000)
        proof["restore_top"] = await pg.evaluate("""(() => { const t = document.querySelector('.top-t,.topbar'); const ss = sessionStorage.getItem('ch_last_screen'); return JSON.stringify({ top: t ? t.textContent.trim().slice(0,40) : null, ss }); })()""")
        # PHA with generous waits
        await pg.evaluate("homeScreen()")
        await pg.wait_for_timeout(3000)
        await pg.evaluate("popularHousesAll()")
        await pg.wait_for_timeout(16000)
        proof["pha"] = await pg.evaluate("""(() => JSON.stringify({
          rows: document.querySelectorAll('#pha-list .set-row').length,
          cnt: (document.getElementById('pha-count')||{}).textContent,
          joinBtns: document.querySelectorAll('#pha-list [data-hf]').length,
          names: [...document.querySelectorAll('#pha-list .set-t')].slice(0,4).map(e=>e.textContent.trim())
        }))()""")
        ok = await pg.evaluate("(() => { const b = document.querySelector('#pha-list [data-hf]'); if (b) b.click(); return !!b; })()")
        await pg.wait_for_timeout(700)
        proof["pha_modal"] = await pg.evaluate("(() => { const m = document.querySelector('.modal'); return m ? m.innerText.replace(/\\n/g,' | ').slice(0, 100) : null; })()")
        await pg.evaluate("(() => { const b = [...document.querySelectorAll('.modal .btn')].find(x => x.textContent.trim()==='انصراف'); if (b) b.click(); })()")
        await pg.wait_for_timeout(400)
        proof["pha_modal_closed"] = await pg.evaluate("document.querySelectorAll('.modal').length")
        await pg.screenshot(path="shots/after_pha_join_modal.png")
        # LRA with more patience
        await pg.evaluate("liveRoomsAll()")
        await pg.wait_for_timeout(15000)
        proof["lra"] = await pg.evaluate("""(() => JSON.stringify({
          cnt: (document.getElementById('lra-count')||{}).textContent,
          rows: document.querySelectorAll('#lra-list .lr-card').length
        }))()""")
        print(json.dumps({"errs": errs[:3], "proof": proof}, ensure_ascii=False, indent=1))
        await b.close()
asyncio.run(main())
