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
    out = pg.evaluate("(()=>{try{const el=searchCatRow('house',{social_club_id:'1',name:'X',num_members:5});return el ? (el.outerHTML ? 'el:'+el.outerHTML.slice(0,120) : 'non-element:'+typeof el+':'+String(el).slice(0,120)) : 'null'}catch(e){return 'ERR:'+e.message}})()")
    print('searchCatRow:', out)
    out2 = pg.evaluate("(()=>{try{const lb=document.createElement('div');const el=searchCatRow('user',{user_id:1,name:'A',username:'a',num_followers:2});lb.appendChild(el);return 'ok:'+lb.innerHTML.slice(0,100)}catch(e){return 'ERR:'+e.message}})()")
    print('append user row:', out2)
    b.close()
