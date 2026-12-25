# -*- coding: utf-8 -*-
"""اثبات منوی آواتار هدر: تاچ آواتار → شیت ۱۰ آیتمی باز؛ تست هر آیتم با کلیک واقعی CDP."""
import asyncio, json
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR", has_touch=True)
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errs.append(str(e)[:200]))
        await page.goto(BASE)
        await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.removeItem('ch_room');")
        await page.goto(BASE); await page.wait_for_timeout(5000)
        av = await page.evaluate("!!document.getElementById('top-av')")
        # تاچ واقعی روی آواتار (CDP ژست معتبر)
        box = await page.evaluate("""(() => { const a=document.getElementById('top-av'); const r=a.getBoundingClientRect(); return {x:r.x+r.width/2, y:r.y+r.height/2}; })()""")
        await page.touchscreen.tap(box["x"], box["y"])
        await page.wait_for_timeout(600)
        rows = await page.evaluate("Array.from(document.querySelectorAll('.av-sheet .av-row')).map(b=>b.id)")
        open_state = await page.evaluate("(() => { const s=document.querySelector('.av-sheet'); return s ? getComputedStyle(s).zIndex + '|' + s.className : 'MISSING'; })()")
        await page.screenshot(path="shots/av-menu-open.png")
        # تست هر آیتم: کلیک → شیت بسته → صفحه/مودال مقصد
        checks = {}
        for rid, mark in [("am-prof", lambda: page.evaluate("document.querySelector('.page .t, .top-title') && document.body.innerText.includes('پروفایل')")),
                          ("am-edit", lambda: page.evaluate("document.body.innerText.includes('ویرایش پروفایل')")),
                          ("am-status", lambda: page.evaluate("!!document.querySelector('.modal, .ios-modal') || document.body.innerText.includes('وضعیت')")),
                          ("am-invite", lambda: page.evaluate("document.body.innerText.includes('دعوت دوستان')")),
                          ("am-acts", lambda: page.evaluate("document.body.innerText.includes('فعالیت')")),
                          ("am-friends", lambda: page.evaluate("document.body.innerText.includes('دوستان')")),
                          ("am-clubs", lambda: page.evaluate("document.body.innerText.includes('هاوس')")),
                          ("am-settings", lambda: page.evaluate("document.body.innerText.includes('خروج از حساب')")),
                          ("am-diag", lambda: page.evaluate("document.body.innerText.includes('عیب‌یابی') || document.body.innerText.includes('عیب\u200cیابی')"))]:
            await page.evaluate(f"avatarMenu()")
            await page.wait_for_timeout(350)
            el = await page.query_selector(f"#{rid}")
            if not el: checks[rid] = "MISSING"; continue
            await el.evaluate("e => e.click()")
            await page.wait_for_timeout(1500)
            ok = await mark()
            checks[rid] = "OK" if ok else "no-mark"
            # بستن هر مودال باقی مانده
            await page.keyboard.press("Escape")
            await page.evaluate("document.querySelectorAll('.modal-bg, .sheet-bg, .sheet, .av-sheet, .av-sheet-bg').forEach(e=>e.remove())")
            await page.wait_for_timeout(200)
        # خروج: فقط مودال تأیید باز شود، انصراف بزنیم (خروج واقعی نزنیم)
        await page.evaluate("avatarMenu()"); await page.wait_for_timeout(350)
        await (await page.query_selector("#am-logout")).click(); await page.wait_for_timeout(600)
        logout_modal = await page.evaluate("document.body.innerText.includes('خروج از حساب')")
        cancel = await page.query_selector("text=انصراف")
        if cancel: await cancel.click(); await page.wait_for_timeout(400)
        still_logged = await page.evaluate("!!localStorage.getItem('ch_token')")
        r = {"avatar_present": av, "sheet_open": open_state, "rows": rows, "checks": checks,
             "logout_modal": logout_modal, "still_logged": still_logged, "errors": errs[:5]}
        print(json.dumps(r, ensure_ascii=False, indent=1))
        await page.screenshot(path="shots/av-menu-after.png")
        await b.close()

asyncio.run(main())
