import json, glob, os
from playwright.sync_api import sync_playwright
OUT='/root/clubweb-study/snap16b/ch-web/shots'
# دو توکن: تازهترین برای عمومی، توکن دیگر برای جستجو (تازترین محدود شده)
toks = sorted(glob.glob('/root/reprobe/tok_*.json'), key=os.path.getmtime)
def run(tok, uid, tag, search=False):
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)
        pg = ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('http://127.0.0.1:3210/', wait_until='domcontentloaded')
        pg.evaluate(f"localStorage.setItem('ch_token','{tok}');localStorage.setItem('ch_uid','{uid}');localStorage.removeItem('ch_room');localStorage.removeItem('ch_replay');")
        pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(3500)
        if search:
            pg.evaluate("exploreScreen()"); pg.wait_for_timeout(2500)
            pg.fill('#q','club'); pg.keyboard.press('Enter'); pg.wait_for_timeout(4500)
            n = pg.evaluate("document.querySelectorAll('#scat-list .set-row').length")
            tabs = pg.evaluate("[...document.querySelectorAll('.res-tab')].map(b=>b.textContent)")
            print(tag, 'search tabs:', tabs, 'subpage rows:', n)
            if n:
                pg.screenshot(path=f'{OUT}/05-search-subpage.png')
                pg.evaluate("document.getElementById('toplink').click()"); pg.wait_for_timeout(2500)
                print(tag, 'back preset:', pg.evaluate("document.getElementById('q') && document.getElementById('q').value"))
            else:
                print(tag, 'search note:', pg.evaluate("document.getElementById('res') && document.getElementById('res').textContent.slice(0,120)"))
            print(tag, 'errs:', errs[:4]); b.close(); return
        pg.evaluate("document.getElementById('ln-follow').click()"); pg.wait_for_timeout(2200)
        pg.screenshot(path=f'{OUT}/02-home-follow-all.png')
        print(tag, 'follow rows:', pg.evaluate("document.querySelectorAll('#fw-all .set-row').length"))
        pg.evaluate("document.getElementById('toplink').click()"); pg.wait_for_timeout(1000)
        pg.evaluate("document.getElementById('ln-houses').click()"); pg.wait_for_timeout(2200)
        pg.screenshot(path=f'{OUT}/03-home-houses-all.png')
        print(tag, 'house rows:', pg.evaluate("document.querySelectorAll('#hs-all .set-row').length"))
        pg.evaluate("document.getElementById('toplink').click()"); pg.wait_for_timeout(900)
        pg.evaluate("settingsScreen()"); pg.wait_for_timeout(900)
        pg.screenshot(path=f'{OUT}/04-settings-compare.png')
        pg.evaluate("replaysScreen()"); pg.wait_for_timeout(2600)
        pg.screenshot(path=f'{OUT}/07-replays.png')
        print(tag, 'replays select in set-card:', pg.evaluate("!!document.querySelector('.set-card .house-select')"))
        hid = pg.evaluate("typeof PIN_HOUSES!=='undefined' && PIN_HOUSES.length ? PIN_HOUSES[0].id : null")
        pg.evaluate(f"clubScreen('{hid}')"); pg.wait_for_timeout(3200)
        pg.screenshot(path=f'{OUT}/06-house-tabs.png')
        print(tag, 'sc-tabs 44px:', pg.evaluate("[...document.querySelectorAll('.sc-tab')].every(e=>e.getBoundingClientRect().height>=43)"))
        pg.evaluate("homeScreen()"); pg.wait_for_timeout(1500)
        pg.evaluate("roomScreen({topic:'x', channel:{channel_id:5}})"); pg.wait_for_timeout(700)
        print(tag, 'object-join guard toast:', pg.evaluate("!!document.querySelector('.toast')"), '| screen is home:', pg.evaluate("!!document.getElementById('feed')"))
        print(tag, 'errs:', errs[:4]); b.close()
t0 = json.load(open(toks[-1])); run(t0['auth_token'], str(t0['user_id']), 'A')
t1 = json.load(open(toks[0])); run(t1['auth_token'], str(t1['user_id']), 'B', search=True)
