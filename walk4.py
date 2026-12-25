# -*- coding: utf-8 -*-
"""تست مرورگر واقعی: هاوس → دکمهٔ لیست بازپخشها → صفحهٔ جدا → اسکرول اینفینیت → پخش ریپلی."""
import asyncio, json
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
DID = open("/tmp/ch_agent_did").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome"
CLUB = "1106414745"  # Clubhouse HQ — پراب: ۱۹۹+۶۶ ریپلی واقعی

async def main():
    out, errors = {}, []
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)[:300]))
        page.on("console", lambda m: errors.append("console:" + m.text[:200]) if m.type == "error" else None)
        await page.goto(BASE)
        await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.setItem('ch_did','{DID}');localStorage.removeItem('ch_room');")
        await page.goto(BASE); await page.wait_for_timeout(4000)
        out["bust"] = await page.evaluate("Array.from(document.scripts).map(s=>s.src).join(',')")
        # مسیر واقعی کاربر: clubScreen (همان که از کلیک کارت هاوس صدا میشود)
        await page.evaluate(f"clubScreen('{CLUB}')"); await page.wait_for_timeout(4500)
        out["club_title"] = await page.evaluate("document.querySelector('.page .t')?.textContent")
        btn = await page.evaluate("(() => { const b = document.getElementById('hrp-row'); if (b) { b.click(); return true; } return false; })()")
        out["replays_button"] = btn
        await page.wait_for_timeout(4000)
        out["replays_page_title"] = await page.evaluate("document.querySelector('.page .sec-h span')?.textContent")
        counts = [await page.evaluate("document.getElementById('hrl-list')?.childElementCount || 0")]
        out["end_note"] = None
        for i in range(16):
            await page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            await page.wait_for_timeout(1000)
            counts.append(await page.evaluate("document.getElementById('hrl-list')?.childElementCount || 0"))
            foot = await page.evaluate("document.getElementById('hrl-more')?.textContent?.trim() || null")
            if foot:
                out["end_note"] = foot
                break
        out["scroll_counts"] = counts
        out["unique_cards"] = await page.evaluate("(() => { const s = new Set(); document.querySelectorAll('#hrl-list .card').forEach(c => s.add(c.outerHTML.slice(0, 300))); return s.size; })()")
        # پخش: کلیک واقعی اولین کارت
        await page.evaluate("window.__t0 = performance.now();")
        await page.evaluate("(() => { const c = document.querySelector('#hrl-list .card'); c.scrollIntoView({block:'center'}); setTimeout(() => c.click(), 300); })()")
        await page.wait_for_timeout(5000)
        out["player_topic"] = await page.evaluate("document.querySelector('.page .card-room .t')?.textContent")
        out["has_play_btn"] = await page.evaluate("!!document.getElementById('rp-play')")
        # شمار درخواستهای رسانه از پراکسی خودمان
        reqs = []
        page.on("request", lambda r: reqs.append(r.url))
        await page.evaluate("document.getElementById('rp-play').scrollIntoView({block:'center'})")
        await page.wait_for_timeout(400)
        await page.evaluate("document.getElementById('rp-play').click()")
        await page.wait_for_timeout(8000)
        out["media_urls_sample"] = [u for u in reqs if "/rp/" in u or "/ra/" in u][:5]
        out["play_label"] = await page.evaluate("document.getElementById('rp-play')?.textContent")
        t1 = await page.evaluate("document.getElementById('rp-cur')?.textContent")
        await page.wait_for_timeout(4000)
        t2 = await page.evaluate("document.getElementById('rp-cur')?.textContent")
        out["progress"] = [t1, t2]
        out["err_box"] = await page.evaluate("(() => { const e = document.getElementById('rp-err'); return e && e.style.display !== 'none' ? e.textContent : null; })()")
        await page.screenshot(path="shots/hr-player.png")
        await browser.close()
    out["errors"] = errors
    print(json.dumps(out, ensure_ascii=False, indent=1))

asyncio.run(main())
