# walkthrough snap-style pages + screenshots
import json, pathlib, time
from playwright.sync_api import sync_playwright
tok = json.load(open('/root/reprobe/tok_1945367026.json'))['auth_token']
uid = '1945367026'
out = pathlib.Path('shots/snapp'); out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    b = pw.chromium.launch()
    pg = b.new_page(viewport={'width':390,'height':844})
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto('http://127.0.0.1:3210/')
    pg.evaluate(f"localStorage.setItem('ch_token',{json.dumps(tok)});localStorage.setItem('ch_uid',{json.dumps(uid)})")
    pg.reload(); pg.wait_for_timeout(3500)
    # home boot check
    print('home:', pg.evaluate("document.querySelector('.tab.on')?.textContent||''"))
    def shot(name):
        pg.screenshot(path=str(out/f'{name}.png'), full_page=False)
        print('shot', name)
    def go(fn, name, wait=3500):
        pg.evaluate(fn); pg.wait_for_timeout(wait); shot(name)
        return pg.evaluate("document.querySelector('.page')?.className||''")
    print(go("exploreScreen()", '01-explore'))
    # chip interaction proof
    pg.click('.snap-chip:nth-child(3)'); pg.wait_for_timeout(400)
    print('chip on:', pg.evaluate("document.querySelectorAll('.snap-chip.on').length"))
    print('chip outline:', pg.evaluate("getComputedStyle(document.querySelector('.snap-chip')).borderStyle"))
    pg.click('.snap-chip:nth-child(3)'); pg.wait_for_timeout(300)
    # search run
    pg.fill('#q','jacob'); pg.click('#q-go'); pg.wait_for_timeout(3000); shot('01b-explore-search')
    print('chips visible:', pg.evaluate("!!document.querySelector('.snap-chip')"))
    print(go("clubScreen('1560030224')", '02-house'))
    print('hero grad:', pg.evaluate("getComputedStyle(document.querySelector('.snap-hero')).backgroundImage.slice(0,80)"))
    print('hrow:', pg.evaluate("(() => { const r=document.querySelector('.snap-hrow'); if(!r) return 'none'; return r.scrollWidth>0 ? 'w'+r.scrollWidth : 'empty'; })()"))
    pg.evaluate("document.querySelectorAll('.sc-tab')[3].click()"); pg.wait_for_timeout(2500); shot('02b-house-replays')
    print('rep hrow children:', pg.evaluate("document.getElementById('tp-rep-list')?.children.length"))
    print(go("replaysScreen()", '03-replays', 4000))
    print('rp cards:', pg.evaluate("document.getElementById('rp-list')?.children.length"))
    print(go("profileScreen()", '04-profile', 4500))
    print('banner grad:', pg.evaluate("!!document.querySelector('.snap-banner') && getComputedStyle(document.querySelector('.snap-banner')).backgroundImage.includes('linear-gradient')"))
    print('badges:', pg.evaluate("document.querySelectorAll('.snap-badges .pill').length"))
    print(go("chatsScreen()", '05-chats', 3500))
    print('unread badge css:', pg.evaluate("!!document.querySelector('.unread-badge') || 'no-badge-data'"))
    print('pageerrors:', errors[:5])
    b.close()
