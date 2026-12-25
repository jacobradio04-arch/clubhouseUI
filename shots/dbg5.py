import json, glob, os
from playwright.sync_api import sync_playwright
toks = sorted(glob.glob('/root/reprobe/tok_*.json'), key=os.path.getmtime)
t1 = json.load(open(toks[0]))
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844})
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:3210/', wait_until='domcontentloaded')
    pg.evaluate(f"localStorage.setItem('ch_token','{t1['auth_token']}');localStorage.setItem('ch_uid','{str(t1['user_id'])}');localStorage.removeItem('ch_room');localStorage.removeItem('ch_replay');")
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(3000)
    out = pg.evaluate("(async()=>{S._searchRes={q:'club',cats:[{k:'house',l:'هاوسها',list:[{social_club_id:'1106414745',name:'X',num_members:5}]}]};searchCatScreen('house');await new Promise(r=>setTimeout(r,600));return {rows:document.querySelectorAll('#scat-list .set-row').length, gh:document.querySelector('.set-gh')&&document.querySelector('.set-gh').textContent, title:document.querySelector('.top-title')&&document.querySelector('.top-title').textContent}})()")
    print('manual subpage:', out)
    pg.screenshot(path='/root/clubweb-study/snap16b/ch-web/shots/05b-search-subpage-manual.png')
    print('errs:', errs[:5])
    b.close()
