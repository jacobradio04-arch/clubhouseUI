# -*- coding: utf-8 -*-
"""گشت همهٔ صفحات کلاب‌وب با playwright: کنسول/توست/متن انگلیسی/عنوان/اسکرین"""
import asyncio, json, re, sys
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
DID = open("/tmp/ch_agent_did").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome"

EN = re.compile(r"[A-Za-z]{3,}")
PAGES = ["خانه", "کاوش", "چت", "فعالیت", "پروفایل", "تنظیمات"]

async def main():
    findings = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        page = await ctx.new_page()
        logs, errors = [], []
        page.on("console", lambda m: logs.append((m.type, m.text[:200])))
        page.on("pageerror", lambda e: errors.append(str(e)[:300]))
        page.on("response", lambda r: logs.append(("HTTP", f"{r.status} {r.url[-60:]}")) if r.status >= 400 else None)
        # seed storage
        await page.goto(BASE)
        await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.setItem('ch_did','{DID}');")
        await page.goto(BASE)
        await page.wait_for_timeout(4000)

        async def snap(name):
            await page.screenshot(path=f"shots/walk-{name}.png")
            title = await page.title()
            txt = await page.inner_text("body")
            en = sorted(set(m.group(0) for m in EN.finditer(txt)))
            toasts = await page.evaluate("Array.from(document.querySelectorAll('.toast')).map(t=>t.textContent)")
            findings.append({"page": name, "title": title, "english": en, "toasts": toasts,
                             "err": errors[-3:], "logtail": [l for l in logs[-15:]]})

        await snap("home")
        # کلیک هر تب در tabbar
        tab_ids = await page.evaluate("Array.from(document.querySelectorAll('[id^=t-]')).map(b=>b.id)")
        for tid in tab_ids:
            el = await page.query_selector(f"#{tid}")
            if el:
                await el.click(); await page.wait_for_timeout(2500)
                name = tid[2:] or tid
                await snap(name)
        # شات‌های جداگانه صفحات معین
        for want in ["t-home", "t-explore", "t-chat", "t-activity", "t-profile", "t-settings"]:
            pass
        print(json.dumps({"findings": findings, "tab_ids": tab_ids}, ensure_ascii=False, indent=1))
        await browser.close()

asyncio.run(main())
