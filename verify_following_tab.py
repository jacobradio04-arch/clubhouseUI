import json, asyncio
from playwright.async_api import async_playwright
TOK = json.load(open('/root/reprobe/tok_72931940.json'))
TOK = TOK.get('auth_token') or TOK.get('token') or list(TOK.values())[0]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width':390,'height':844})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://127.0.0.1:3210/')
        await pg.evaluate("(t) => { localStorage.setItem('ch_token', t); localStorage.setItem('ch_uid','72931940'); }", TOK)
        await pg.reload(); await pg.wait_for_timeout(3500)
        await pg.evaluate("() => profileScreen()")
        clicked = False
        for _ in range(30):
            ok = await pg.evaluate("() => { const e = document.getElementById('pf-fog'); if (e) { e.click(); return true; } return false; }")
            if ok: clicked = True; break
            await pg.wait_for_timeout(1000)
        print('pf-fog clicked:', clicked)
        await pg.wait_for_timeout(22000)
        rows = await pg.evaluate("() => document.querySelectorAll('#pl-body .set-row').length")
        note = await pg.evaluate("() => [...document.querySelectorAll('#pl-body .note')].map(n => n.textContent).join(' | ').slice(0,140)")
        fb = await pg.evaluate("() => [...document.querySelectorAll('#pl-body .fb-follow')].slice(0,3).map(b => b.textContent)")
        print('following rows:', rows, '| note:', note, '| fb:', fb)
        await pg.screenshot(path='shots/navguard/following-page.png')
        print('pageerrors:', errs[:3] if errs else 'none')
        await b.close()
asyncio.run(main())
