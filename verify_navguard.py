import json, asyncio, os
from playwright.async_api import async_playwright
TOK = json.load(open('/root/reprobe/tok_72931940.json'))
TOK = TOK.get('auth_token') or TOK.get('token') or list(TOK.values())[0]
SH='shots/navguard'; os.makedirs(SH, exist_ok=True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width':390,'height':844})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('http://127.0.0.1:3210/')
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}'); localStorage.setItem('ch_uid','72931940');")
        await pg.reload(); await pg.wait_for_timeout(3500)
        title = lambda: pg.evaluate("() => (document.querySelector('.topbar, .sub-shell .sh-t, .subhead')?.textContent||document.body.firstElementChild?.textContent||'').slice(0,35)")

        # ── Bug1: پروفایل خود → «دنبالشدهها» ──
        await pg.evaluate("() => profileScreen()")
        try: await pg.wait_for_selector('#pf-fog', timeout=9000)
        except: pass
        print('pf-fog:', await pg.evaluate("() => { const e=document.getElementById('pf-fog'); if(!e) return 'MISSING'; e.click(); return 'clicked'; }"))
        await pg.wait_for_timeout(6000)
        rows = await pg.evaluate("() => document.querySelectorAll('#pl-body .set-row').length")
        note = await pg.evaluate("() => document.querySelector('#pl-body .note')?.textContent || ''")
        fb = await pg.evaluate("() => [...document.querySelectorAll('#pl-body .fb-follow')].slice(0,3).map(b=>b.textContent)")
        print(f"following-tab rows={rows} note={note[:60]!r} fb={fb}")
        await pg.screenshot(path=f'{SH}/following-page.png')

        # ── Bug2: TCA — follow state sticks + 7 sequential no-jump ──
        await pg.evaluate("() => topCreatorsAll()")
        await pg.wait_for_timeout(3200)
        for _ in range(3):
            n = await pg.evaluate("() => document.querySelectorAll('#tca-list .fb-follow').length")
            if n >= 7: break
            await pg.evaluate("() => document.getElementById('tca-morebtn')?.click()")
            await pg.wait_for_timeout(1500)
        n = await pg.evaluate("() => document.querySelectorAll('#tca-list .fb-follow').length")
        print('tca buttons:', n)
        # explicit follow-state stick check
        stick = await pg.evaluate("""() => { const b=[...document.querySelectorAll('#tca-list .fb-follow')].find(x=>x.dataset.followed!=='1'); if(!b) return 'none-unfollowed'; const id=b.dataset.fuid; b.click(); return id; }""")
        await pg.wait_for_timeout(3600)
        lbl = await pg.evaluate(f"""() => {{ const b=[...document.querySelectorAll('#tca-list .fb-follow')].find(x=>x.dataset.fuid=='{stick}'); return b?b.textContent:'gone'; }}""")
        print(f'stick-check id={stick} label-after-3.6s={lbl!r} (expect دنبالشده)')
        jumps=0
        for i in range(min(7, n)):
            before_t = await title()
            await pg.evaluate(f"() => document.querySelectorAll('#tca-list .fb-follow')[{i}].click()")
            await pg.wait_for_timeout(1100)
            after_t = await title()
            if before_t != after_t: jumps += 1; print(f'follow#{i+1} JUMP!! {after_t}')
        print(f'7-sequential: jumps={jumps}')
        await pg.screenshot(path=f'{SH}/after-7-follows.png')

        # row tap navigates; back returns to list
        await pg.evaluate("() => document.querySelector('#tca-list .tca-row .set-t').click()")
        await pg.wait_for_timeout(2500)
        t2 = await title(); print('row tap →', t2)
        await pg.evaluate("() => document.getElementById('toplink')?.click()")
        await pg.wait_for_timeout(3000)
        t3 = await title(); print('back →', t3)
        await pg.screenshot(path=f'{SH}/back-to-tca.png')

        # deep scroll keep
        await pg.evaluate("() => window.scrollTo(0, document.body.scrollHeight)")
        await pg.wait_for_timeout(400)
        s1 = await pg.evaluate("() => window.scrollY")
        await pg.evaluate("() => { const b=[...document.querySelectorAll('#tca-list .fb-follow')].find(x=>x.dataset.followed!=='1'); if(b) b.click(); }")
        await pg.wait_for_timeout(1200)
        s2 = await pg.evaluate("() => window.scrollY")
        print(f'deep-scroll: before={s1} after={s2} -> {"KEEP" if abs(s1-s2)<40 else "LOST"}')
        print('pageerrors:', errs[:5] if errs else 'none')
        await b.close()
asyncio.run(main())
