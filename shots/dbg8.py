import json, glob, os
from playwright.sync_api import sync_playwright
toks = sorted(glob.glob('/root/reprobe/tok_*.json'), key=os.path.getmtime)
t1 = json.load(open(toks[0]))
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844})
    pg=ctx.new_page()
    pg.goto('http://127.0.0.1:3210/', wait_until='domcontentloaded')
    pg.evaluate(f"localStorage.setItem('ch_token','{t1['auth_token']}');localStorage.setItem('ch_uid','{str(t1['user_id'])}');")
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(3000)
    out = pg.evaluate("(()=>{S._searchRes={q:'club',cats:[{k:'house',l:'H',list:[{social_club_id:'1',name:'X',num_members:5}]}]};const sr=S._searchRes;const c=sr.cats.find(x=>x.k==='house');const list=(c.list||[]).slice(0,40);setSubShell(c.l,'<div class=\"set-card\" id=\"scat-list\"></div>',null);const lb=document.getElementById('scat-list');const before=!!lb;list.forEach(x=>{const el=searchCatRow('house',x);if(el)lb.appendChild(el);});return {before, children:lb.children.length, inDoc:document.body.contains(lb), htmlLen:lb.innerHTML.length}})()")
    print(out)
    b.close()
