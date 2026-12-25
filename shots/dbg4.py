import json, glob, os
from playwright.sync_api import sync_playwright
toks = sorted(glob.glob('/root/reprobe/tok_*.json'), key=os.path.getmtime)
t1 = json.load(open(toks[0]))
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844})
    pg=ctx.new_page(); reqs=[]
    pg.on('response', lambda r: reqs.append((r.url, r.status)) if '/api/' in r.url else None)
    pg.goto('http://127.0.0.1:3210/', wait_until='domcontentloaded')
    pg.evaluate(f"localStorage.setItem('ch_token','{t1['auth_token']}');localStorage.setItem('ch_uid','{str(t1['user_id'])}');localStorage.removeItem('ch_room');localStorage.removeItem('ch_replay');")
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(3000)
    out = pg.evaluate("(async()=>{const r=await searchBg({query:'club',limit_to_object_types:['UserProfile','SocialClub']});return JSON.stringify(r).slice(0,300)})()")
    print('direct searchBg:', out)
    pg.evaluate("exploreScreen()"); pg.wait_for_timeout(2500)
    pg.fill('#q','club'); pg.keyboard.press('Enter'); pg.wait_for_timeout(9000)
    print('subpage rows:', pg.evaluate("document.querySelectorAll('#scat-list .set-row').length"))
    print('res text:', pg.evaluate("document.getElementById('res') && document.getElementById('res').textContent.slice(0,150)"))
    pg.screenshot(path='/root/clubweb-study/snap16b/ch-web/shots/05-search-subpage.png')
    print([ (u.split('/api/')[1][:40], s) for u,s in reqs if 'search' in u ][-6:])
    b.close()
