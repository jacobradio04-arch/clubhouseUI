import asyncio, json
from playwright.async_api import async_playwright
BASE="http://127.0.0.1:3210"; TOK=open("/tmp/ch_agent_token").read().strip(); UID=open("/tmp/ch_agent_uid").read().strip()
EXE="/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
# revert CSS override = «before» on the same live page
BEFORE=".mini{min-height:0!important}.snap-chip::after{display:none!important}"

MEAS = """(()=>{
  const out={mini:[],chips:[]};
  document.querySelectorAll('.mini').forEach(el=>{
    const cs=getComputedStyle(el), r=el.getBoundingClientRect();
    if(r.width===0)return;
    out.mini.push({h:Math.round(r.height), cs:cs.minHeight, cls:el.className.slice(0,30), txt:el.textContent.trim().slice(0,12)});
  });
  document.querySelectorAll('.snap-chip').forEach(el=>{
    const r=el.getBoundingClientRect(), cs=getComputedStyle(el,'::after');
    // hit area = visual expanded by ::after inset
    const hit = cs.position!=='static' ? {w: Math.round(r.width+8), h: Math.round(r.height+8)} : {w:Math.round(r.width), h:Math.round(r.height)};
    out.chips.push({h:Math.round(r.height), hitH:hit.h, hitW:hit.w, after:getComputedStyle(el,'::after').content, txt:el.textContent.trim().slice(0,10)});
  });
  return out;
})()"""

async def snap(pg, name):
    await pg.screenshot(path=f"/root/clubweb-study/snap16b/ch-web/shots/touchfix_{name}.png")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        pg = await (await b.new_context(viewport={"width":390,"height":844}, locale="fa-IR")).new_page()
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');location.reload()")
        await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(4000)

        for label, opener, chipsel in [("tca","topCreatorsAll()","#tca-chips"),("lra","liveRoomsAll()","#lra-chips")]:
            await pg.evaluate(opener); await pg.wait_for_timeout(5000)
            # BEFORE measurement: revert the two fixes via injected style
            await pg.evaluate("()=>{const s=document.createElement('style');s.id='rev';s.textContent='.mini{min-height:0!important}.snap-chip::after{content:none!important}';document.head.appendChild(s)}")
            before = await pg.evaluate(MEAS)
            await snap(pg, f"before_{label}")
            # remove override -> AFTER
            await pg.evaluate("()=>{const s=document.getElementById('rev');if(s)s.remove()}")
            aft = await pg.evaluate(MEAS)
            await snap(pg, f"after_{label}")
            print(f"== {label} ==")
            print("BEFORE minis:", json.dumps(before["mini"][:6], ensure_ascii=False))
            print("AFTER  minis:", json.dumps(aft["mini"][:6], ensure_ascii=False))
            print("BEFORE chips:", json.dumps(before["chips"][:5], ensure_ascii=False))
            print("AFTER  chips:", json.dumps(aft["chips"][:5], ensure_ascii=False))
            # navigation back to home for second screen
            await pg.evaluate("homeScreen()"); await pg.wait_for_timeout(1500)
        await b.close()
asyncio.run(main())
