import json, glob, os, time
from playwright.sync_api import sync_playwright
toks = sorted(glob.glob('/root/reprobe/tok_*.json'), key=os.path.getmtime)
t1 = json.load(open(toks[0]))
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844})
    pg=ctx.new_page()
    pg.goto('http://127.0.0.1:3210/', wait_until='domcontentloaded')
    pg.evaluate(f"localStorage.setItem('ch_token','{t1['auth_token']}');localStorage.setItem('ch_uid','{str(t1['user_id'])}');")
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(3000)
    pg.evaluate('exploreScreen()'); pg.wait_for_timeout(2500)
    print('handler has _searchRes:', pg.evaluate("document.getElementById('q-go').onclick.toString().includes('_searchRes')"))
    t=time.time()
    out = pg.evaluate("(async()=>{const t0=Date.now();const r=await searchBg({query:'club',limit_to_object_types:['UserProfile','SocialClub']});return {ms:Date.now()-t0, n:(r.items||[]).length, ok:r.success!==false}})()")
    print('direct searchBg:', out, 'wall:', round(time.time()-t,1))
    print('searchBg src head:', pg.evaluate("searchBg.toString().slice(0,700)"))
    b.close()
