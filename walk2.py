# -*- coding: utf-8 -*-
"""گشت دوم: فعالیت/پروفایل/تنظیمات/هاوس/اتاق + ثبت URLهای خطادار"""
import asyncio, json, re
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
DID = open("/tmp/ch_agent_did").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome"
EN = re.compile(r"[A-Za-z]{3,}")

async def main():
    out = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        page = await ctx.new_page()
        bad, errors = [], []
        page.on("pageerror", lambda e: errors.append(str(e)[:300]))
        page.on("response", lambda r: bad.append(f"{r.status} {r.url}") if r.status >= 400 else None)
        await page.goto(BASE)
        await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.setItem('ch_did','{DID}');")
        await page.goto(BASE); await page.wait_for_timeout(4000)

        async def snap(name):
            await page.wait_for_timeout(2500)
            await page.screenshot(path=f"shots/w2-{name}.png")
            txt = await page.inner_text("body")
            toasts = await page.evaluate("Array.from(document.querySelectorAll('.toast')).map(t=>t.textContent)")
            out.append({"page": name, "title": await page.title(), "toasts": toasts,
                        "english": sorted(set(EN.findall(txt)))[:50], "bad": bad[-6:], "err": errors[-3:]})
            bad.clear()

        await page.evaluate("activitiesScreen()"); await snap("activity")
        await page.evaluate("profileScreen(Number(localStorage.getItem('ch_uid')))"); await snap("profile")
        await page.evaluate("settingsScreen()"); await snap("settings")
        await page.evaluate("diagScreen()"); await snap("diag")
        # هاوس: کلیک اولین کارت هاوس در خانه
        await page.evaluate("homeScreen()"); await page.wait_for_timeout(2500)
        club = await page.query_selector("[data-club-id], .club-line, .card[data-scid]")
        if club is None:
            # جستجوی هر المان با onclick به clubScreen — از متن دکمه مشاهده در کاوش
            await page.evaluate("exploreScreen()"); await page.wait_for_timeout(2000)
            club = await page.query_selector(".row-cell")
        if club:
            await club.click(); await snap("house")
        # اتاق لایو: از خانه اولین دکمه ورود
        await page.evaluate("homeScreen()"); await page.wait_for_timeout(2500)
        join = await page.query_selector(".card button, .btn")
        if join:
            await join.click(); await page.wait_for_timeout(4000)
            await snap("room")
        print(json.dumps(out, ensure_ascii=False, indent=1))
        await browser.close()

asyncio.run(main())
