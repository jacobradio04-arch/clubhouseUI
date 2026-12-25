# -*- coding: utf-8 -*-
"""تست مرورگر: اتاق زنده → شمارندهٔ واقعی کامنتها + جملهٔ صادق سقف سرور."""
import asyncio, json
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
TOK = open("/workspace/ch_agent_token").read().strip()
UID = open("/workspace/ch_agent_uid").read().strip()
DID = open("/workspace/ch_agent_did").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome"

async def main():
    errors = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errors.append("pageerror:" + str(e)[:200]))
        page.on("console", lambda m: errors.append("console:" + m.text[:150]) if m.type == "error" else None)
        await page.goto(BASE)
        await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.setItem('ch_did','{DID}');localStorage.removeItem('ch_room');")
        await page.goto(BASE); await page.wait_for_timeout(2500)
        await page.evaluate("exploreScreen()"); await page.wait_for_timeout(5000)
        # ورود به اولین اتاق زندهٔ واقعی از دیتای فید
        room = await page.evaluate("""(async () => {
          const f = await api("get_feed_v3", {quiet: true}).catch(() => ({}));
          const it = (f.items || []).find(x => x.channel && x.channel.channel && !x.channel.is_replay);
          return it ? it.channel.channel : null;
        })()""")
        print("room code:", room)
        if room:
            await page.evaluate(f"roomScreen('{room}')"); await page.wait_for_timeout(6000)
            out = await page.evaluate("""(() => ({
              lcCount: (document.getElementById('lc-count')||{}).textContent || null,
              cap: (document.getElementById('lc-cap')||{}).textContent || null,
              capVisible: !!document.getElementById('lc-cap') && document.getElementById('lc-cap').style.display !== 'none',
              rows: document.querySelectorAll('#lc-feed .lc-row').length,
            }))()""")
            print(json.dumps(out, ensure_ascii=False))
            # شیت کامنت
            await page.evaluate("chatSheet()"); await page.wait_for_timeout(4000)
            sh = await page.evaluate("""(() => ({
              bcCap: (document.getElementById('bc-cap')||{}).textContent || null,
              msgs: document.querySelectorAll('#msgs .msg').length,
              counter: (document.querySelector('.chat-sheet .row + .lc-cap')||{}).textContent || null,
            }))()""")
            print(json.dumps(sh, ensure_ascii=False))
            await page.screenshot(path="/root/work/ch-web/shots/comments-cap.png", full_page=False)
            await page.screenshot(path="/root/work/ch-web/shots/comments-sheet.png")
        await browser.close()
    print("errors:", errors[:8])

asyncio.run(main())
