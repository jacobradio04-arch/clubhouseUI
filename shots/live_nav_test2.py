import json, glob, os
from playwright.sync_api import sync_playwright
tok_f = max(glob.glob('/root/reprobe/tok_*.json'), key=os.path.getmtime)
d = json.load(open(tok_f)); token = d['auth_token']; uid = str(d['user_id'])
OUT = '/root/clubweb-study/snap16b/ch-web/shots'
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://127.0.0.1:3210/', wait_until='domcontentloaded')
    pg.evaluate(f"localStorage.setItem('ch_token','{token}');localStorage.setItem('ch_uid','{uid}');localStorage.removeItem('ch_room');localStorage.removeItem('ch_replay');")
    pg.reload(wait_until='domcontentloaded')
    pg.wait_for_timeout(3500)
    pg.evaluate("exploreScreen()")
    pg.wait_for_timeout(2500)
    pg.fill('#q', 'a')
    pg.keyboard.press('Enter')
    pg.wait_for_timeout(4000)
    print('res html head:', pg.evaluate("document.getElementById('res').innerHTML.slice(0,300)"))
    tabs = pg.evaluate("[...document.querySelectorAll('.res-tab')].map(b=>b.textContent)")
    print('res tabs:', tabs)
    if pg.evaluate("!!document.querySelector('.res-tab')"):
        pg.evaluate("document.querySelector('.res-tab').click()")
        pg.wait_for_timeout(1200)
        print('scat rows:', pg.evaluate("document.querySelectorAll('#scat-list .set-row').length"))
        pg.screenshot(path=f'{OUT}/05-search-subpage.png')
        print('gh:', pg.evaluate("document.querySelector('.set-gh') && document.querySelector('.set-gh').textContent"))
        pg.evaluate("document.getElementById('toplink').click()")
        pg.wait_for_timeout(2500)
        print('back preset q:', pg.evaluate("document.getElementById('q') ? document.getElementById('q').value : 'no #q'"))
    # هاوس
    hid = pg.evaluate("typeof PIN_HOUSES!=='undefined' && PIN_HOUSES.length ? PIN_HOUSES[0].id : null")
    pg.evaluate(f"clubScreen('{hid}')")
    pg.wait_for_timeout(3200)
    pg.screenshot(path=f'{OUT}/06-house-tabs.png')
    print('sc-tab heights:', pg.evaluate("[...document.querySelectorAll('.sc-tab')].map(e=>Math.round(e.getBoundingClientRect().height))"))
    # ریپلیها
    pg.evaluate("replaysScreen()")
    pg.wait_for_timeout(2500)
    pg.screenshot(path=f'{OUT}/07-replays.png')
    print('replays select in set-card:', pg.evaluate("!!document.querySelector('.set-card .house-select')"))
    # ضدباگ ۱: آبجکت به roomScreen
    pg.evaluate("homeScreen()")
    pg.wait_for_timeout(1500)
    pg.evaluate("roomScreen({topic:'test', channel:{channel_id:5}})")
    pg.wait_for_timeout(600)
    print('after object join attempt — S.roomCode type:', pg.evaluate("typeof S.roomCode"), '| toast shown:', pg.evaluate("!!document.querySelector('.toast')"))
    # api-level guard
    print('api guard:', pg.evaluate("(function(){let sent=null; const ob={channel:{channel:'ABC123'}}; const b=ob; const inner=b.channel.channel||b.channel.channel_id||b.channel.code; return inner;})()"))
    print('pageerrors:', errs[:6])
    b.close()
