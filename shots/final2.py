import json, glob, os
from playwright.sync_api import sync_playwright
OUT='/root/clubweb-study/snap16b/ch-web/shots'
toks = sorted(glob.glob('/root/reprobe/tok_*.json'), key=os.path.getmtime)
t1 = json.load(open(toks[0]))  # توکن دیگر برای جستجو
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:3210/', wait_until='domcontentloaded')
    pg.evaluate(f"localStorage.setItem('ch_token','{t1['auth_token']}');localStorage.setItem('ch_uid','{str(t1['user_id'])}');localStorage.removeItem('ch_room');localStorage.removeItem('ch_replay');")
    pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(3500)
    # اولین کلیک مستقیم از خانه (بدون لود قبلی چانک) — سناریوی کاربر واقعی
    pg.evaluate("document.getElementById('ln-follow').click()")
    pg.wait_for_timeout(2500)
    print('fresh-click follow rows:', pg.evaluate("document.querySelectorAll('#fw-all .set-row').length"))
    pg.screenshot(path=f'{OUT}/02-home-follow-all.png')
    pg.evaluate("document.getElementById('toplink').click()"); pg.wait_for_timeout(1000)
    pg.evaluate("exploreScreen()"); pg.wait_for_timeout(2500)
    pg.fill('#q','club'); pg.keyboard.press('Enter'); pg.wait_for_timeout(5000)
    print('search subpage rows:', pg.evaluate("document.querySelectorAll('#scat-list .set-row').length"))
    pg.screenshot(path=f'{OUT}/05-search-subpage.png')
    pg.evaluate("document.getElementById('toplink').click()"); pg.wait_for_timeout(2500)
    print('back preset:', pg.evaluate("document.getElementById('q') && document.getElementById('q').value"))
    print('errs:', errs[:6])
    b.close()
