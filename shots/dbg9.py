import json, glob, os
from playwright.sync_api import sync_playwright
toks = sorted(glob.glob('/root/reprobe/tok_*.json'), key=os.path.getmtime)
t1 = json.load(open(toks[0]))
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844})
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:3210/', wait_until='domcontentloaded')
    pg.evaluate(f"localStorage.setItem('ch_token','{t1['auth_token']}');localStorage.setItem('ch_uid','{str(t1['user_id'])}');")
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(3000)
    out = pg.evaluate("(async()=>{S._searchRes={q:'club',cats:[{k:'house',l:'H',list:[{social_club_id:'1',name:'X',num_members:5}]}]};searchCatScreen('house');await new Promise(r=>setTimeout(r,1500));const lb=document.getElementById('scat-list');return {exists:!!lb, children:lb?lb.children.length:-1, contains:lb?document.body.contains(lb):null, html:lb?lb.innerHTML.slice(0,200):null}})()")
    print('after real call:', out)
    out2 = pg.evaluate("(()=>{const lb=document.getElementById('scat-list');if(!lb)return 'no lb';const el=searchCatRow('house',{social_club_id:'1',name:'Y',num_members:3});lb.appendChild(el);return 'added:'+lb.children.length})()")
    print('manual append later:', out2)
    print('errs:', errs[:5])
    b.close()
