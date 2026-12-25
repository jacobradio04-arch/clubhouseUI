# -*- coding: utf-8 -*-
"""تست مرورگر کاوش: قبل و بعد — اسکرین ۳۹۰/۱۲۸۰، شمارش بخشها، خطاهای کنسول."""
import asyncio, sys, json
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
TOK = open("/workspace/ch_agent_token").read().strip()
UID = open("/workspace/ch_agent_uid").read().strip()
DID = open("/workspace/ch_agent_did").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome"
TAG = sys.argv[1] if len(sys.argv) > 1 else "before"

async def main():
    out, errors = {}, []
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        for w, h, name in [(390, 844, "mobile"), (1280, 900, "desktop")]:
            ctx = await browser.new_context(viewport={"width": w, "height": h}, locale="fa-IR")
            page = await ctx.new_page()
            page.on("pageerror", lambda e: errors.append("pageerror:" + str(e)[:250]))
            page.on("console", lambda m: errors.append("console:" + m.text[:200]) if m.type == "error" else None)
            await page.goto(BASE)
            await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.setItem('ch_did','{DID}');localStorage.removeItem('ch_room');")
            await page.goto(BASE); await page.wait_for_timeout(2500)
            await page.evaluate("exploreScreen()"); await page.wait_for_timeout(7000)
            out[name] = {
                "scroll_overflow": await page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth"),
                "buttons": await page.evaluate("Array.from(document.querySelectorAll('button')).map(b=>b.textContent.trim()).slice(0,40)"),
                "sections": await page.evaluate("Array.from(document.querySelectorAll('.sec-h')).map(s=>s.textContent.trim())"),
                "prompts": await page.evaluate("typeof window.prompt"),
                "cards": await page.evaluate("document.querySelectorAll('.page .card').length"),
                "notes": await page.evaluate("Array.from(document.querySelectorAll('.page .note')).map(n=>n.textContent.trim())"),
            }
            await page.screenshot(path=f"/root/work/ch-web/shots/explore-{TAG}-{name}.png", full_page=True)
            await ctx.close()
        await browser.close()
    out["errors"] = errors[:15]
    print(json.dumps(out, ensure_ascii=False, indent=1))

asyncio.run(main())
