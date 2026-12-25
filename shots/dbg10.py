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
    print(pg.evaluate("searchCatScreen.toString().slice(0,1200)"))
    print('---')
    print(pg.evaluate("typeof searchCatRow"))
    b.close()
