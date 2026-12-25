#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""فیبل R3 — اثبات هدلس مسیر UI → endpoint + اسکرین پنلها.
هیچ پاسخی جعل نمیشود: درخواست واقعی از UI گرفته میشود و پاسخ واقعی سرور (۴۰۱ قفل احراز) ثبت میگردد."""
import asyncio, json, re, sys
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
OUT = "shots/r3"

async def main():
    import os
    os.makedirs(OUT, exist_ok=True)
    fired = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        page = await ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)[:200]))
        page.on("request", lambda r: fired.append({"url": r.url.split("3210")[-1], "method": r.method}) if "/api/" in r.url and "house-admin" not in r.url else None)
        await page.goto(BASE)
        await page.evaluate("localStorage.setItem('ch_token','ac32aec23b2aa6162b704ec528ad14d4fdd99704');localStorage.setItem('ch_uid','1945367026');")
        await page.goto(BASE + "/?v=1798000000")
        await page.wait_for_timeout(2500)
        # خط پایه: خطاهای اپ خودش بدون باز کردن پنلها (توکن نامعتبر رفتار شناختهشدهٔ اپ است)
        base_errs = list(errors); errors.clear()
        print("خطاهای پایهٔ اپ (توکن نامعتبر، قبل از پنل):", base_errs or "هیچ")

        # ── اثبات ۱: پنل DM گروهی → کلیک «خواندن فهرست چتها» → درخواست GET get_chats
        await page.evaluate("HA.openGroupDm({})")
        await page.wait_for_timeout(400)
        await page.screenshot(path=OUT + "-dm-panel.png")
        await page.evaluate("Array.from(document.querySelectorAll('.ha-btn')).filter(b=>b.textContent.includes('فهرست چتها'))[0].click()")
        await page.wait_for_timeout(2500)
        await page.screenshot(path=OUT + "-dm-loading-state.png")
        st = await page.evaluate("(() => { const els = document.querySelectorAll('.ha-state'); return els.length ? els[els.length-1].textContent : ''; })()")
        print("DM حالت پس از کنش:", st[:120])

        # ── اثبات ۲: پنل مدیر هاوس → کلیک نمایش اعضا → POST get_social_club_members
        await page.evaluate("document.querySelectorAll('.sheet-bg,.sheet,.ha-modal-bg').forEach(e=>e.remove())")
        await page.evaluate("HA.openHouseAdmin({scId:'0', name:'هاوس آزمایشی', description:'', photoUrl:'', perms:{is_club_admin:true, can_add_members:true, can_remove_club_member:true}, selfUid:'1'})")
        await page.wait_for_timeout(400)
        await page.screenshot(path=OUT + "-house-panel.png")
        await page.evaluate("Array.from(document.querySelectorAll('.ha-btn')).filter(b=>b.textContent.includes('نمایش فهرست اعضا'))[0].click()")
        await page.wait_for_timeout(2500)
        st2 = await page.evaluate("document.querySelectorAll('.ha-state')[1] ? document.querySelectorAll('.ha-state')[1].textContent : ''")
        print("هاوس حالت پس از کنش:", st2[:120])
        await page.screenshot(path=OUT + "-house-state.png")

        # دکمههای مرده باید غیرفعال باشند
        dead = await page.evaluate("Array.from(document.querySelectorAll('.ha-btn[disabled]')).map(b=>b.textContent)")
        print("دکمههای مردهٔ غیرفعال:", dead)
        await browser.close()

    hits = [f for f in fired if "get_chats" in f["url"] or "get_social_club_members" in f["url"]]
    print("درخواستهای واقعی UI → endpoint:")
    for f in hits: print("  ", f["method"], f["url"])
    ok = (any("get_chats" in f["url"] for f in hits) and any("get_social_club_members" in f["url"] for f in hits))
    print("خطاهای صفحه در پنلها:", errors or "هیچ")
    print("اثبات مسیر UI→endpoint:", "سبز" if ok and not errors else "قرمز")
    json.dump({"fired": hits, "errors": errors, "ok": bool(ok and not errors)}, open("tests/r3_ui_proof.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    sys.exit(0 if ok and not errors else 1)

asyncio.run(main())
