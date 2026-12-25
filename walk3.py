# -*- coding: utf-8 -*-
"""گشت سوم: ممیزی واکنشگرایی اتاق در ۴ عرض + پالس/ریاکشن شناور/ورود هندسی"""
import asyncio, json, re
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
DID = open("/tmp/ch_agent_did").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1228/chrome-linux64/chrome"
W = [320, 390, 768, 1280]

async def main():
    out = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        for w in W:
            ctx = await browser.new_context(viewport={"width": w, "height": 900}, locale="fa-IR")
            page = await ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)[:200]))
            await page.goto(BASE)
            await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.setItem('ch_did','{DID}');localStorage.removeItem('ch_room');")
            await page.goto(BASE); await page.wait_for_timeout(4000)
            # پیدا کردن اتاق زندهٔ واقعی: از خانه، اولین کارت اتاق (دکمهٔ ورود) — مسیر واقعی کاربر
            await page.evaluate("homeScreen()"); await page.wait_for_timeout(3500)
            code = await page.evaluate("""() => {
              const b = Array.from(document.querySelectorAll('.card-room .join-btn'));
              const el = b.find(x => x.closest('.card-room'));
              if (el) { el.click(); return 'clicked'; }
              const t = document.querySelector('.card-room .t, .card-room .topic');
              if (t) { t.click(); return 'clicked'; }
              return null;
            }""")
            if code == 'clicked':
                await page.wait_for_timeout(4000)
                code = await page.evaluate("() => S.roomCode || null")
            rec = {"width": w, "room": code, "errors": errors}
            if code:
                await page.evaluate(f"roomScreen('{code}')")
                await page.wait_for_timeout(3000)
                rec.update(await page.evaluate("""() => {
                  const d = document.documentElement, b = document.body;
                  const clipped = [];
                  document.querySelectorAll('.page *').forEach(el => {
                    const r = el.getBoundingClientRect();
                    if (r.width > 0 && (r.right > d.clientWidth + 1 || r.left < -1) && !el.closest('.rx-float,.room-enter-fx'))
                      clipped.push(el.className + '|' + Math.round(r.right));
                  });
                  return {
                    roomWide: b.classList.contains('room-wide'),
                    hscroll: d.scrollWidth > d.clientWidth,
                    scrollW: d.scrollWidth, clientW: d.clientWidth,
                    appW: document.getElementById('app').getBoundingClientRect().width,
                    twoCol: getComputedStyle(document.querySelector('.room-cols') || b).gridTemplateColumns,
                    clipped: clipped.slice(0, 6),
                    speakers: document.querySelectorAll('#speakers .user').length,
                    listeners: document.querySelectorAll('#listeners .user').length,
                    enterFx: !!document.querySelector('.room-enter-fx'),
                    rxF: !!document.getElementById('rx-float'),
                  };
                }"""))
                # تست پالس و ریاکشن شناور بهصورت مصنوعی از مسیر واقعی کد
                await page.evaluate("""() => {
                  const a = document.querySelector('#speakers .avatar');
                  if (a) { a.classList.add('speaking'); a.style.setProperty('--vol','0.8'); }
                  if (typeof spawnFloatReaction === 'function' && Array.isArray(S.emojiOptions) && S.emojiOptions.length) spawnFloatReaction(S.emojiOptions[0]);
                  else if (typeof spawnFloatReaction === 'function') spawnFloatReaction('👏');
                }""")
                await page.wait_for_timeout(500)
                rec["pulse"] = await page.evaluate("() => { const a = document.querySelector('#speakers .avatar.speaking'); return a ? getComputedStyle(a).animationName : null; }")
                rec["floatRx"] = await page.evaluate("() => { const f = document.querySelector('.rx-float-item'); return f ? getComputedStyle(f).animationName : null; }")
                await page.screenshot(path=f"shots/w3-room-{w}.png", full_page=False)
            rec["errors2"] = errors
            out.append(rec)
            await ctx.close()
        await browser.close()
    print(json.dumps(out, ensure_ascii=False, indent=1))

asyncio.run(main())
