# -*- coding: utf-8 -*-
"""فیل توسعهٔ ۴ — تست مرورگر واقعی: اتاق زندهٔ واقعی (بج نقش، شیت دعوت، کامنت)، پروفایل و فالوورها."""
import asyncio, json
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
DID = "8E5B35D1-7E62-4B75-9C13-3F9B2A5C0D41"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"

async def main():
    out, errors = {}, []
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errors.append("pageerror:" + str(e)[:200]))
        await page.goto(BASE)
        await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.setItem('ch_did','{DID}');localStorage.removeItem('ch_room');")
        await page.goto(BASE); await page.wait_for_timeout(4500)
        out["bust"] = await page.evaluate("Array.from(document.scripts).map(s=>s.src).match ? document.scripts[document.scripts.length-1].src : ''")
        code = await page.evaluate("""api('search', {query:'music', limit_to_object_types:['LiveChannel'], limit:10})
            .then(r => { const it = (r.items||[]).find(i => i.channel && i.channel.channel); return it ? it.channel.channel : null; })""")
        out["room"] = code
        if code:
            await page.evaluate(f"roomScreen('{code}')"); await page.wait_for_timeout(6000)
            out["rc_counts"] = await page.evaluate("document.getElementById('rc-counts')?.textContent")
            out["speakers_rows"] = await page.evaluate("document.querySelectorAll('#speakers .user').length")
            out["listeners_rows"] = await page.evaluate("document.querySelectorAll('#listeners .user').length")
            out["role_badges"] = await page.evaluate("Array.from(document.querySelectorAll('.role-badge')).map(b=>b.textContent)")
            out["invite_btn"] = await page.evaluate("!!document.getElementById('b-rinvite')")
            await page.evaluate("roomInviteSheet(S.roomCode)"); await page.wait_for_timeout(4000)
            out["invite_rows"] = await page.evaluate("document.querySelectorAll('#rinv-list .rinv-row').length")
            out["invite_head"] = await page.evaluate("(document.getElementById('rinv-list')?.innerText||'').slice(0,90)")
            out["invite_title"] = await page.evaluate("document.querySelector('.sheet-title')?.textContent")
            await page.screenshot(path="shots/f4-room-invite.png")
            await page.evaluate("(() => { const b=document.querySelector('.sheet-bg'); if(b) b.click(); })()")
            await page.evaluate("homeScreen()"); await page.wait_for_timeout(1200)
        else:
            out["room"] = "no-live-room"
        # پروفایل خودم → ویرایش (پیشنمایش عکس)
        await page.evaluate("profileScreen(Number(S.uid))"); await page.wait_for_timeout(4000)
        await page.evaluate("accountSettings()"); await page.wait_for_timeout(3500)
        out["ed_fields"] = await page.evaluate("['ed-name','ed-bio','ed-un','ed-photo','ed-photo-prev','sv-photo','sv-full'].map(i=>!!document.getElementById(i))")
        await page.evaluate("(() => { const i=document.getElementById('ed-photo'); i.value='https://d14u0p1qkech25.cloudfront.net/1945367026_b924658d-72db-4132-b2a6-d8b442877c64_thumbnail_250x250'; i.dispatchEvent(new Event('input')); })()")
        await page.wait_for_timeout(1500)
        out["photo_prev_visible"] = await page.evaluate("(() => { const i=document.getElementById('ed-photo-prev'); return i && i.src && i.style.visibility !== 'hidden'; })()")
        await page.screenshot(path="shots/f4-profile-edit.png")
        # فالوورها (خالی صادقانه) + رندر دکمهٔ فالو در لیست پر
        await page.evaluate('peopleListScreen("get_followers", "دنبالکنندهها", Number(S.uid))'); await page.wait_for_timeout(4000)
        out["followers_note"] = await page.evaluate("document.querySelector('.page .note')?.textContent")
        await page.evaluate('peopleListScreen("get_followers", "دنبالکنندهها", Number(S.uid))')
        await page.wait_for_timeout(4000)
        out["people_rows"] = await page.evaluate("document.querySelectorAll('.page .card').length")
        out["people_btns"] = await page.evaluate("Array.from(document.querySelectorAll('.page .mini')).slice(0,5).map(b=>b.textContent)")
        await page.screenshot(path="shots/f4-followers.png")
        out["errors"] = errors[:8]
        print(json.dumps(out, ensure_ascii=False, indent=1))
        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
