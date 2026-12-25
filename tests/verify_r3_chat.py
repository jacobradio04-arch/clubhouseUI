#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""اثبات هدلس R3 — چت و تعامل اتاق: شیت ریاکشن، حالت دست، صف دستها، قرص پیام تازه، بجها، انیمیشن ورود.
همهٔ APIها موک — صفر mutate به upstream. حداقل ۶ اسکرین + صفر pageerror."""
import asyncio, json, sys, os
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
OUT = os.path.join(os.path.dirname(__file__), "..", "static", "shots")
os.makedirs(OUT, exist_ok=True)
calls = []
errors = []

def mock_join():
    return {"success": True, "channel_id": 999,
            "channel": {"channel": "mockroom", "channel_id": 999, "topic": "اتاق آزمون چت و تعامل",
                        "creator_profile_id": 111,
                        "emoji_reaction_options": ["👏", "❤️", "😂", "😮", "👍", "🔥"],
                        "users": [
                            {"user_id": 111, "name": "خودم", "username": "me", "is_moderator": False},
                            {"user_id": 222, "name": "میزبان اتاق", "username": "host", "is_speaker": True},
                            {"user_id": 333, "name": "مدیر دوم", "username": "mod2", "is_speaker": True, "is_moderator": True},
                            {"user_id": 444, "name": "شنونده یک", "username": "listener1"},
                        ]},
            "user_profile_id": 111,
            "user_capabilities": {}}

MOCK_MSGS = {"success": True, "num_messages": 27, "messages": [
    {"message_id": 1, "message": "سلام به همه — اتاق خیلی خوبی است", "user_profile": {"user_id": 222, "name": "میزبان اتاق"}},
    {"message_id": 2, "message": "مدیر اینجا هستم، سوالها را بپرسید", "user_profile": {"user_id": 333, "name": "مدیر دوم"}},
    {"message_id": 3, "message": "کامنت خودم برای تست", "user_profile": {"user_id": 111, "name": "خودم"}},
    {"message_id": 4, "message": "من هم فقط گوش میدهم و کامنت میدهم", "user_profile": {"user_id": 444, "name": "شنونده یک"}},
]}

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=EXE, headless=True)
        page = await browser.new_page(viewport={"width": 1280, "height": 900})
        page.on("pageerror", lambda e: errors.append(str(e)))

        async def router(route):
            req = route.request
            ep = req.url.split("/api/")[-1].split("?")[0]
            body = {}
            if req.method == "POST" and req.post_data:
                try: body = json.loads(req.post_data)
                except Exception: body = {}
            calls.append((ep, req.method, body))
            if ep == "join_channel":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps(mock_join()))
            if ep == "get_channel":
                ch = mock_join()["channel"]; ch["channel"] = "mockroom"
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "channel": ch}))
            if ep == "get_channel_messages":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps(MOCK_MSGS))
            if ep == "get_handraise_queue":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "handraises": [
                    {"user_profile": {"user_id": 111, "name": "خودم"}},
                    {"user_profile": {"user_id": 444, "name": "شنونده یک"}},
                ]}))
            if ep == "become_speaker":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True}))
            if ep == "emoji_reaction":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True}))
            if ep == "get_channel_user_poll":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": False, "error_message": "no poll"}))
            if ep == "active_ping":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True}))
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True}))

        await page.route("**/api/**", router)
        await page.goto(BASE + "/login")
        await page.evaluate("localStorage.setItem('ch_token','mocktoken'); localStorage.setItem('ch_uid','111'); localStorage.setItem('ch_did','MOCK-DID')")
        await page.goto(BASE)
        await page.evaluate("roomScreen('mockroom')")
        await page.wait_for_timeout(1800)

        ok = []
        def chk(name, cond): ok.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name)
        async def shot(name):
            await page.screenshot(path=os.path.join(OUT, name))
            print("SHOT " + name)

        # ۱) فید چت: بج مدیر / روی صحنه / حباب من
        chk("فید: ۴ ردیف کامنت رندر شد", await page.evaluate("document.querySelectorAll('#lc-feed .lc-row').length >= 4"))
        chk("بج «مدیر» روی کامنت مدیر", await page.evaluate("!!document.querySelector('#lc-feed .lc-row.mod .lc-badge')"))
        chk("بج «روی صحنه» روی کامنت گوینده", await page.evaluate("!!document.querySelector('#lc-feed .lc-row.spk .lc-badge')"))
        chk("کامنت خودم کلاس mine دارد", await page.evaluate("!!document.querySelector('#lc-feed .lc-row.mine')"))
        chk("شمارندهٔ واقعی پیام = ۲۷", await page.evaluate("(document.getElementById('lc-count').textContent||'').includes('۲۷')"))
        await shot("r3_chat_feed.png")

        # ۲) داک: دکمهٔ واکنش + هدف لمسی ≥44px
        chk("دکمهٔ واکنش در داک", await page.evaluate("!!document.getElementById('b-react')"))
        dims = await page.evaluate("(()=>{const b=document.getElementById('b-react');const r=b.getBoundingClientRect();return [r.width,r.height];})()")
        chk("هدف لمسی دکمهٔ واکنش ≥44px", dims[0] >= 44 and dims[1] >= 44)
        await shot("r3_dock.png")

        # ۳) شیت ریاکشن از دادهٔ واقعی سرور
        await page.click("#b-react")
        await page.wait_for_timeout(400)
        chk("شیت ریاکشن باز شد", await page.evaluate("!!document.querySelector('.rd-sheet')"))
        chk("۶ گزینهٔ ایموجی از سرور در شیت", await page.evaluate("document.querySelectorAll('.rd-pop-emo').length === 6"))
        await shot("r3_reaction_sheet.png")
        await page.evaluate("document.querySelectorAll('.rd-pop-emo')[0].click()")
        await page.wait_for_timeout(400)
        chk("emoji_reaction POST با بدنهٔ درست", any(c[0] == "emoji_reaction" and c[2].get("emoji") == "👏" and c[2].get("channel") == "mockroom" for c in calls))
        chk("ریاکشن شناور بعد از ارسال", await page.evaluate("document.querySelectorAll('.rx-float-item').length >= 1"))
        await shot("r3_float_reaction.png")
        # شیت خودش پس از ارسال موفق بسته میشود — نیازی به کلیک بستن نیست
        chk("شیت پس از ارسال موفق بسته شد", await page.evaluate("!document.querySelector('.rd-sheet')"))

        # ۴) دست بلندکردن: حالت طلایی + موقعیت واقعی صف
        await page.click("#b-hand")
        await page.wait_for_timeout(600)
        chk("دکمهٔ دست حالت rd-hand-up گرفت", await page.evaluate("document.getElementById('b-hand').classList.contains('rd-hand-up')"))
        chk("become_speaker با raise_hands=true", any(c[0] == "become_speaker" and c[2].get("raise_hands") is True for c in calls))
        toasts = await page.evaluate("(()=>{const t=document.querySelectorAll('.toast');return t.length?t[t.length-1].innerText:'';})()")
        chk("تُست موقعیت واقعی صف (نفر ۱)", "نفر ۱" in toasts)
        await shot("r3_hand_raised.png")

        # ۵) صف دستها: ردیف «دست تو» + دکمهٔ دعوت برای دیگران
        chk("ردیف «دست تو» در صف", await page.evaluate("!!document.querySelector('#hands .card.hand-mine')"))
        chk("دکمهٔ دعوت به صحنه فقط مدیر میبیند (غیرمدیر: بدون hacc)", await page.evaluate("!document.querySelector('#hands .hacc')"))
        await shot("r3_hand_queue.png")

        # ۶) قرص «جدید»: فید باید قابل اسکرول شود (۸ ردیف موقت آزمون) → بالا → قرص میآید؛ لمس = پرش به ته
        await page.evaluate("(()=>{const f=document.getElementById('lc-feed'); for(let i=0;i<8;i++){const d=document.createElement('div'); d.className='lc-row in'; d.innerHTML='<div class=\"lc-body\"><div class=\"lc-name\">تست پرکننده</div><div class=\"lc-text\">ردیف آزمون برای اسکرول</div></div>'; f.appendChild(d);} })()")
        await page.evaluate("(()=>{const f=document.getElementById('lc-feed'); f.scrollTop=0; f.dispatchEvent(new Event('scroll'));})()")
        await page.wait_for_timeout(200)
        chk("قرص «جدید» هنگام دوری از ته دیده شد", await page.evaluate("document.getElementById('lc-new').style.display !== 'none'"))
        await shot("r3_new_pill.png")
        await page.click("#lc-new")
        await page.wait_for_timeout(300)
        at_bottom = await page.evaluate("(()=>{const f=document.getElementById('lc-feed'); return f.scrollHeight-f.scrollTop-f.clientHeight < 40;})()")
        chk("لمس قرص = پرش به ته فید", at_bottom)
        await shot("r3_bottom_lock.png")

        # ۷) دکمهٔ دست پایین
        await page.click("#b-hand")
        await page.wait_for_timeout(400)
        chk("دکمهٔ دست به حالت عادی برگشت", await page.evaluate("!document.getElementById('b-hand').classList.contains('rd-hand-up')"))

        # صفر pageerror
        chk("صفر pageerror در کل گردش", len(errors) == 0)
        if errors: print("PAGEERRORS:", errors)

        npass = sum(1 for _, c in ok if c)
        print(f"SUMMARY {npass}/{len(ok)} pass")
        await browser.close()
        return 0 if npass == len(ok) else 1

sys.exit(asyncio.run(main()))
