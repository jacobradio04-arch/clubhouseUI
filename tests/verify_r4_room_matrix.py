#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""اثبات هدلس R4 — بازسازی کامل اتاق لایو در سطح اپ اندرویدی رسمی.
نظرسنجی (poll): کارت زنده + رأی + فرم ساخت میزبان (سوال ≥۵ نویسه + ۲ تا ۴ گزینه).
بقیهٔ امکانات اتاق: استیج، داک، شیت ریاکشن، شیت اطلاعات، شیت دعوت، صف دست، قرص جدید.
همهٔ APIها موک — صفر mutate به upstream. صفر pageerror الزامی."""
import asyncio, json, os
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
OUT = os.path.join(os.path.dirname(__file__), "..", "static", "shots")
os.makedirs(OUT, exist_ok=True)
calls, errors, pageerrors = [], [], []

POLL = {"success": True, "poll": {"poll_id": 42, "title": "طراحی داک اتاق خوب است؟",
        "question": "طراحی داک اتاق خوب است؟",
        "options": [{"text": "بله", "vote_count": 12}, {"text": "نه", "vote_count": 3}],
        "my_vote": None}}

def mock_join():
    return {"success": True, "channel_id": 999,
            "channel": {"channel": "mockroom", "channel_id": 999, "topic": "اتاق آزمون بازسازی کامل",
                        "creator_profile_id": 111,
                        "emoji_reaction_options": ["👏", "❤️", "😂", "😮", "👍", "🔥"],
                        "users": [
                            {"user_id": 111, "name": "خودم", "username": "me", "is_moderator": True},
                            {"user_id": 222, "name": "میزبان اتاق", "username": "host", "is_speaker": True},
                            {"user_id": 333, "name": "مدیر دوم", "username": "mod2", "is_speaker": True, "is_moderator": True},
                            {"user_id": 444, "name": "شنونده یک", "username": "listener1"},
                        ]},
            "user_profile_id": 111, "user_capabilities": {}}

MOCK_MSGS = {"success": True, "num_messages": 27, "messages": [
    {"message_id": 1, "message": "سلام به همه — اتاق خیلی خوبی است", "user_profile": {"user_id": 222, "name": "میزبان اتاق"}},
    {"message_id": 2, "message": "مدیر اینجا هستم، سوالها را بپرسید", "user_profile": {"user_id": 333, "name": "مدیر دوم"}},
    {"message_id": 3, "message": "کامنت خودم برای تست", "user_profile": {"user_id": 111, "name": "خودم"}},
    {"message_id": 4, "message": "من هم فقط گوش میدهم", "user_profile": {"user_id": 444, "name": "شنونده یک"}},
]}

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=EXE, headless=True)
        page = await browser.new_page(viewport={"width": 390, "height": 844})
        page.on("pageerror", lambda e: pageerrors.append(str(e)))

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
                ch = mock_join()["channel"]
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "channel": ch}))
            if ep.startswith("get_channel_messages"):
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps(MOCK_MSGS))
            if ep == "get_handraise_queue":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "handraises": [
                    {"user_profile": {"user_id": 444, "name": "شنونده یک"}}]}))
            if ep == "get_channel_user_poll":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps(POLL))
            if ep == "submit_channel_user_poll_vote":
                POLL["poll"]["my_vote"] = body.get("option_index")
                POLL["poll"]["options"][body.get("option_index", 0)]["vote_count"] += 1
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True}))
            if ep == "create_channel_user_poll":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "poll_id": 43}))
            if ep == "get_profile":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"user_profile": {"user_id": 222, "name": "میزبان اتاق"}}))
            if ep == "get_followers":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "followers": [
                    {"user_id": 555, "name": "دوست تستی", "photo_url": "", "username": "friend1"}]}))
            if ep == "get_recent_channels_speakers":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "users": []}))
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True}))

        await page.route("**/api/**", router)
        await page.goto(BASE + "/login")
        await page.evaluate("localStorage.setItem('ch_token','mocktoken'); localStorage.setItem('ch_uid','111'); localStorage.setItem('ch_did','MOCK-DID')")
        await page.goto(BASE)
        await page.evaluate("roomScreen('mockroom')")
        await page.wait_for_timeout(2200)

        ok = []
        def chk(name, cond): ok.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name)
        async def shot(name):
            await page.screenshot(path=os.path.join(OUT, name)); print("SHOT " + name)

        # ۱) کارت نظرسنجی زنده از دادهٔ سرور
        poll_txt = await page.evaluate("(document.getElementById('poll')||{innerText:''}).innerText")
        chk("کارت نظرسنجی سوال واقعی را نشان میدهد", "طراحی داک اتاق خوب است؟" in poll_txt)
        chk("دو گزینهٔ نظرسنجی با شمارش رندر شد", await page.evaluate("document.querySelectorAll('#poll .btn').length === 2"))
        chk("شمارش رأی واقعی (۱۲) دیده میشود", "۱۲" in poll_txt)
        await shot("r4_poll_card.png")

        # ۲) رأی دادن → POST درست → تازهسازی کارت
        await page.evaluate("document.querySelectorAll('#poll .btn')[0].click()")
        await page.wait_for_timeout(900)
        chk("submit_channel_user_poll_vote با option_index=0", any(c[0] == "submit_channel_user_poll_vote" and c[2].get("option_index") == 0 and c[2].get("channel") == "mockroom" for c in calls))
        poll_txt2 = await page.evaluate("(document.getElementById('poll')||{innerText:''}).innerText")
        chk("رأی کاربر در کارت پیداست (۱۳ رأی)", "۱۳" in poll_txt2)
        await shot("r4_poll_voted.png")

        # ۳) فرم ساخت نظرسنجی میزبان (جای بله/نه هاردکد) — اعتبارسنجی مثل اپ رسمی — از RoomMod
        await page.evaluate("window.__loadRoomMod().then(()=>RoomMod.open())")
        await page.wait_for_timeout(900)
        opened_form = False
        ms = await page.evaluate("!!document.getElementById('rm-poll')")
        if ms:
            await page.evaluate("document.getElementById('rm-poll').click()")
            await page.wait_for_timeout(500)
        if await page.evaluate("!!document.getElementById('pf-q')"):
            opened_form = True
            await page.evaluate("document.getElementById('pf-go').click()")
            await page.wait_for_timeout(400)
            t1 = await page.evaluate("(()=>{const t=document.querySelectorAll('.toast');return t.length?t[t.length-1].innerText:'';})()")
            chk("سوال کوتاه (۳ نویسه) رد شد — مثل اپ رسمی", "۵ نویسه" in t1)
            await page.fill("#pf-q", "موضوع اتاق بعدی چی باشد؟")
            await page.fill("#pf-o1", "طراحی رابط")
            await page.fill("#pf-o2", "هوش مصنوعی")
            await shot("r4_poll_form.png")
            await page.evaluate("document.getElementById('pf-go').click()")
            await page.wait_for_timeout(700)
            chk("create_channel_user_poll با سوال و گزینههای میزبان", any(c[0] == "create_channel_user_poll" and c[2].get("title") == "موضوع اتاق بعدی چی باشد؟" and c[2].get("options") == ["طراحی رابط", "هوش مصنوعی"] for c in calls))
            await page.evaluate("(()=>{const b=document.querySelector('.pollform #pf-close'); if(b) b.click();})()")
        chk("فرم ساخت نظرسنجی باز شد", opened_form)
        await page.evaluate("(()=>{document.querySelectorAll('.sheet-bg,.sheet').forEach(e=>e.remove());})()")

        # ۴) استیج و داک — اندازهها و حالتها
        chk("استیج: ۳ گوینده + خودم شنونده", await page.evaluate("document.querySelectorAll('#speakers .user').length >= 3"))
        dims = await page.evaluate("(()=>{const b=document.getElementById('b-mute');const r=b.getBoundingClientRect();return [r.width,r.height];})()")
        chk("هدف لمسی دکمهٔ صدا ≥44px", dims[0] >= 44 and dims[1] >= 44)
        chk("دکمهٔ مدیر برای خودم (مدیر موک) هست", await page.evaluate("!!document.getElementById('b-mod')"))
        await shot("r4_stage_dock.png")

        # ۵) شیت اطلاعات اتاق
        await page.click("#rh-info")
        await page.wait_for_timeout(500)
        chk("شیت اطلاعات باز شد", await page.evaluate("!!document.querySelector('.ri-topic')"))
        info_txt = await page.evaluate("(document.querySelector('.ri-topic')||{innerText:''}).innerText")
        chk("تاپیک در شیت اطلاعات = تاپیک اتاق", "اتاق آزمون بازسازی کامل" in info_txt)
        await shot("r4_info_sheet.png")
        await page.evaluate("(()=>{const b=document.getElementById('ri-close'); if(b) b.click();})()")

        # ۶) شیت دعوت دوستان
        await page.evaluate("document.getElementById('b-rinvite') ? document.getElementById('b-rinvite').click() : roomInviteSheet('mockroom')")
        await page.wait_for_timeout(800)
        chk("شیت دعوت رندر شد", await page.evaluate("!!document.querySelector('.sheet')"))
        await shot("r4_invite_sheet.png")
        await page.evaluate("(()=>{document.querySelectorAll('.sheet-bg,.sheet').forEach(e=>e.remove());})()")

        # ۷) صف دست: ردیف واقعی + دکمهٔ دعوت به صحنه برای مدیر
        chk("ردیف دست در صف رندر شد", await page.evaluate("document.querySelectorAll('#hands .card, #hands .note').length >= 1"))
        chk("مدیر: دکمهٔ دعوت به صحنه در صف دستها هست", await page.evaluate("!!document.querySelector('#hands .hacc')"))
        await shot("r4_hands.png")

        # ۸) شیت ریاکشن
        await page.click("#b-react")
        await page.wait_for_timeout(400)
        chk("شیت ریاکشن با ۶ گزینهٔ سرور", await page.evaluate("document.querySelectorAll('.rd-pop-emo').length === 6"))
        await shot("r4_reaction_sheet.png")
        await page.evaluate("(()=>{document.querySelectorAll('.rd-sheet,.sheet-bg,.sheet').forEach(e=>e.remove());})()")

        # ۹) فید چت + قرص جدید
        chk("فید چت رندر شد", await page.evaluate("document.querySelectorAll('#lc-feed .lc-row').length >= 4"))
        await shot("r4_chat_feed.png")

        # ۱۰) بازخوانی زندهٔ نظرسنجی در چرخهٔ رفرش (گated ۳۰s) — در کد
        src = open(os.path.join(os.path.dirname(__file__), "..", "static", "app-room.js"), encoding="utf-8").read()
        chk("pollDue poll 30000 در refreshRoomInner (بازخوانی زنده)", 'pollDue("poll", 30000)' in src)
        roommod_src = open(os.path.join(os.path.dirname(__file__), "..", "static", "roommod.js"), encoding="utf-8").read()
        chk("فرم ساخت نظرسنجی جایگزین بله/نه هاردکد شد (در RoomMod)", ("pf-q" in src or "pf-q" in roommod_src) and 'title: "نظرسنجی کلاب‌وب"' not in src)

        await shot("r4_final_full.png")

        n_pass = sum(1 for _, c in ok if c)
        print(f"SUMMARY {n_pass}/{len(ok)}")
        print("PAGEERRORS:", json.dumps(pageerrors, ensure_ascii=False))
        print("ERRORS_UPSTREAM_MUTATE:", [c for c in calls if c[0] in ("submit_channel_user_poll_vote",) and not str(c[1]).startswith("mock")])
        raise SystemExit(0 if (n_pass == len(ok) and not pageerrors) else 1)

asyncio.run(main())
