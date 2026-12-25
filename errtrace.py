import json
from playwright.sync_api import sync_playwright
tok = json.load(open('/root/reprobe/tok_1945367026.json'))['auth_token']
with sync_playwright() as pw:
    b = pw.chromium.launch(); pg = b.new_page(viewport={'width':390,'height':844})
    errs=[]
    pg.on('pageerror', lambda e: errs.append(e.stack or str(e)))
    pg.goto('http://127.0.0.1:3210/')
    pg.evaluate(f"localStorage.setItem('ch_token',{json.dumps(tok)});localStorage.setItem('ch_uid','1945367026')")
    pg.reload(); pg.wait_for_timeout(3500)
    for fn in ["exploreScreen()","clubScreen('1560030224')","replaysScreen()","profileScreen()","chatsScreen()"]:
        n=len(errs); pg.evaluate(fn); pg.wait_for_timeout(3500)
        print('---', fn, 'new errs:', len(errs)-n)
        for e in errs[n:]: print(e.split('\n')[:4])
    b.close()
