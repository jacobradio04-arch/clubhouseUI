import json, glob, os
from playwright.sync_api import sync_playwright
toks = sorted(glob.glob('/root/reprobe/tok_*.json'), key=os.path.getmtime)
t1 = json.load(open(toks[0]))
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844})
    pg=ctx.new_page()
    pg.goto('http://127.0.0.1:3210/', wait_until='domcontentloaded')
    pg.evaluate(f"localStorage.setItem('ch_token','{t1['auth_token']}');localStorage.setItem('ch_uid','{str(t1['user_id'])}');localStorage.removeItem('ch_room');")
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(3000)
    pg.evaluate("window.__errs=[];window.addEventListener('error',e=>window.__errs.push('E:'+e.message));window.addEventListener('unhandledrejection',e=>window.__errs.push('R:'+String(e.reason&&e.reason.message||e.reason)));")
    pg.evaluate("exploreScreen()"); pg.wait_for_timeout(2500)
    pg.evaluate("window.__errs=[];")
    pg.fill('#q','club'); pg.keyboard.press('Enter'); pg.wait_for_timeout(6000)
    print('errs:', pg.evaluate("window.__errs"))
    print('res:', pg.evaluate("document.getElementById('res') && document.getElementById('res').textContent.slice(0,150)"))
    print('subpage:', pg.evaluate("document.querySelectorAll('#scat-list .set-row').length"))
    print('sr:', pg.evaluate("JSON.stringify(S._searchRes||null).slice(0,120)"))
    b.close()
