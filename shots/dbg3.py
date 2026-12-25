import json, glob, os
from playwright.sync_api import sync_playwright
tok_f = max(glob.glob('/root/reprobe/tok_*.json'), key=os.path.getmtime)
d = json.load(open(tok_f)); token = d['auth_token']; uid = str(d['user_id'])
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width':390,'height':844})
    pg = ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:3210/', wait_until='domcontentloaded')
    pg.evaluate(f"localStorage.setItem('ch_token','{token}');localStorage.setItem('ch_uid','{uid}');localStorage.removeItem('ch_room');localStorage.removeItem('ch_replay');")
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(3000)
    print('clubs:', pg.evaluate("api('get_user_social_clubs',{user_id:Number(S.uid)}).then(r=>JSON.stringify(r).slice(0,200))"))
    print('search:', pg.evaluate("searchBg({query:'club',limit_to_object_types:['UserProfile']}).then(r=>JSON.stringify(r).slice(0,200))"))
    pg.wait_for_timeout(3000)
    pg.evaluate("exploreScreen()"); pg.wait_for_timeout(2500)
    r = pg.evaluate("(async()=>{const inp=document.getElementById('q');inp.value='club';document.getElementById('q-go').click();await new Promise(r=>setTimeout(r,4000));return {res:document.getElementById('res').innerHTML.slice(0,200), tabs:[...document.querySelectorAll('.res-tab')].length}})()")
    print('after click:', r)
    print('errs:', errs[:6])
    b.close()
