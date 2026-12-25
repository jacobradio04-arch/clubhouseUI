# -*- coding: utf-8 -*-
"""تست پخش ریپلی با کلیک واقعی (trusted) + یافتن منبع 404."""
import asyncio, json
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
DID = open("/tmp/ch_agent_did").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome"

async def main():
    out, errors, bad = {}, [], []
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errors.append(str(e)[:200]))
        page.on("response", lambda r: bad.append(f"{r.status} {r.url[:120]}") if r.status >= 400 else None)
        await page.goto(BASE)
        await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.setItem('ch_did','{DID}');localStorage.removeItem('ch_room');")
        await page.goto(BASE); await page.wait_for_timeout(3500)
        await page.evaluate("clubScreen('1106414745')"); await page.wait_for_timeout(4000)
        await page.evaluate("document.getElementById('hrp-row').click()"); await page.wait_for_timeout(4000)
        # کلیک واقعی روی کارت اول
        await page.evaluate("document.querySelector('#hrl-list .card').scrollIntoView({block:'center'})")
        await page.wait_for_timeout(400)
        await page.click("#hrl-list .card", position={"x": 100, "y": 20})
        await page.wait_for_timeout(5000)
        out["player_topic"] = await page.evaluate("document.querySelector('.page .card-room .t')?.textContent")
        # کلیک واقعی پخش (trusted)
        await page.evaluate("document.getElementById('rp-play').scrollIntoView({block:'center'})")
        await page.wait_for_timeout(500)
        await page.click("#rp-play")
        await page.wait_for_timeout(9000)
        t1 = await page.evaluate("document.getElementById('rp-cur')?.textContent")
        out["audio_state1"] = await page.evaluate("(() => { const a = window.__rpAudio || null; return a ? [a.paused, a.currentTime, a.readyState, a.error && a.error.code] : 'no-ref'; })()")
        await page.wait_for_timeout(5000)
        t2 = await page.evaluate("document.getElementById('rp-cur')?.textContent")
        out["progress"] = [t1, t2]
        out["err_box"] = await page.evaluate("(() => { const e = document.getElementById('rp-err'); return e && e.style.display !== 'none' ? e.textContent : null; })()")
        out["now_speaker"] = await page.evaluate("document.getElementById('rp-now')?.textContent")
        await page.screenshot(path="shots/hr-play.png")
        # seek واقعی
        await page.evaluate("(() => { const s = document.getElementById('rp-seek'); s.value = 500; s.dispatchEvent(new Event('input')); })()")
        await page.wait_for_timeout(3000)
        out["after_seek"] = await page.evaluate("document.getElementById('rp-cur')?.textContent")
        await browser.close()
    out["bad_responses"] = bad[:10]
    out["errors"] = errors
    print(json.dumps(out, ensure_ascii=False, indent=1))

asyncio.run(main())
