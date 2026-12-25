#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""اثبات هدلس R2 (ابزار مدیر اتاق — roommod.js): موک join_channel با is_moderator،
شبیهسازی کلیک UI تا رسیدن مسیر به endpointها + اسکرین پنل مدیر."""
import asyncio, json, sys
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
calls = []  # (endpoint, method, body)

def mock_join():
    return {"success": True, "channel_id": 999,
            "channel": {"channel": "mockroom", "channel_id": 999, "topic": "اتاق آزمون مدیر",
                        "creator_profile_id": 111,
                        "users": [
                            {"user_id": 111, "name": "خودم", "username": "me", "is_moderator": True},
                            {"user_id": 222, "name": "کاربر دوم", "username": "second", "is_moderator": False},
                            {"user_id": 333, "name": "کاربر سوم", "username": "third", "is_moderator": False},
                        ]},
            "user_profile_id": 111,
            "user_capabilities": {"can_mute_speakers": True}}

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=EXE, headless=True)
        page = await browser.new_page(viewport={"width": 1280, "height": 900})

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
            if ep == "get_followers":
                return await route.fulfill(status=200, content_type="application/json",
                    body=json.dumps({"success": True, "followers": [{"user_id": 444, "name": "دوست یک", "username": "friend1"}, {"user_id": 555, "name": "دوست دو", "username": "friend2"}]}))
            if ep == "get_recent_channels_speakers":
                return await route.fulfill(status=200, content_type="application/json",
                    body=json.dumps({"success": True, "recent_channels": [{"channel": "rc1", "speakers": [{"user_id": 666, "name": "گویندهٔ اخیر", "username": "speaker"}]}]}))
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True}))

        await page.route("**/api/**", router)
        await page.goto(BASE + "/login")
        await page.evaluate("localStorage.setItem('ch_token','mocktoken'); localStorage.setItem('ch_uid','111'); localStorage.setItem('ch_did','MOCK-DID')")
        await page.goto(BASE)
        await page.evaluate("roomScreen('mockroom')")
        await page.wait_for_timeout(1200)

        ok = []
        def chk(name, cond): ok.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name)
        async def last_toast():
            return await page.evaluate("(()=>{const t=document.querySelectorAll('.toast');return t.length?t[t.length-1].innerText:''})()")
        async def sheet_open():
            return await page.evaluate("!!document.querySelector('.rm-sheet')")

        # دکمهٔ مدیریت فقط برای is_moderator واقعی → باید باشد
        chk("دکمهٔ مدیریت برای مدیر واقعی", await page.evaluate("!!document.getElementById('b-mod') && S.isRoomMod === true"))
        chk("roommod.js لود شد و RoomMod موجود", await page.evaluate("window.__loadRoomMod().then(() => !!window.RoomMod && !!document.querySelector('script[src*=roommod]') || document.querySelectorAll('script[src*=roommod],link[href*=roommod]').length >= 1)"))
        # گارد غیرمدیر
        chk("گارد غیرمدیر: RoomMod بدون isRoomMod باز نمیکند", await page.evaluate("(()=>{S.isRoomMod=false; RoomMod.open(); const r=!document.querySelector('.rm-sheet'); S.isRoomMod=true; return r;})()"))
        await page.click("#b-mod")
        await page.wait_for_timeout(300)
        chk("پنل مدیر باز شد", await sheet_open())
        for tid in ["rm-promote", "rm-block", "rm-report", "rm-chat-on", "rm-chat-off", "rm-invite", "rm-share", "rm-copy"]:
            chk("پنل: " + tid, await page.evaluate(f"!!document.getElementById('{tid}')"))
        chk("ردیفهای مرده غیرفعال صادقانه (rm-dead + بدون call)", await page.evaluate("document.getElementById('rm-report').classList.contains('rm-dead') && document.getElementById('rm-share').classList.contains('rm-dead')"))
        chk("گرید دسترسی سریع یکلمسی + دکمهٔ بستن مشخص", await page.evaluate("['rm-q-promote','rm-q-block','rm-q-chatoff','rm-q-invite','rm-x'].every(i=>!!document.getElementById(i))"))
        await page.screenshot(path="shots/r2_mod_panel.png")

        # گزارش مورد / اشتراکگذاری — غیرفعال صادقانه با پیام فارسی، بدون call
        n0 = len([c for c in calls if c[0] in ("report_incident", "share_channel")])
        await page.click("#rm-report"); await page.wait_for_timeout(400)
        t1 = await last_toast()
        n1 = len([c for c in calls if c[0] in ("report_incident", "share_channel")])
        chk("report_incident غیرفعال با پیام فارسی (بدون call)", "در دسترس نیست" in t1 and n1 == n0)
        await page.click("#rm-share"); await page.wait_for_timeout(400)
        t2 = await last_toast()
        n2 = len([c for c in calls if c[0] in ("report_incident", "share_channel")])
        chk("share_channel غیرفعال با پیام فارسی (بدون call)", "در دسترس نیست" in t2 and n2 == n0)

        # ارتقا: کلیک → picker → انتخاب کاربر دوم → POST make_moderator
        await page.click("#rm-promote"); await page.wait_for_timeout(300)
        opts = await page.evaluate("[...document.querySelectorAll('#rm-ul .rm-person')].map(e=>e.dataset.uid)")
        chk("picker ارتقا کاربران اتاق را میآورد", "222" in opts and "333" in opts and "111" not in opts)
        await page.screenshot(path="shots/r2_pick_user.png")
        await page.click("#rm-ul .rm-person[data-uid='222']"); await page.wait_for_timeout(300)
        chk("POST make_moderator از مسیر UI", any(c[0] == "make_moderator" and c[2].get("user_id") == 222 for c in calls))
        await page.click("#rm-p-close"); await page.wait_for_timeout(200)  # شیت وضعیت ارتقا بسته شود

        # بلاک با مودال تأیید
        await page.click("#b-mod"); await page.wait_for_timeout(200)
        await page.click("#rm-block"); await page.wait_for_timeout(300)
        await page.click("#rm-ul .rm-person[data-uid='333']"); await page.wait_for_timeout(300)
        chk("مودال تأیید بلاک", await page.evaluate("!!document.getElementById('rm-yes')"))
        await page.click("#rm-yes"); await page.wait_for_timeout(300)
        chk("POST block_from_channel بعد از تأیید", any(c[0] == "block_from_channel" and c[2].get("user_id") == 333 for c in calls))
        await page.click("#rm-no"); await page.wait_for_timeout(200)  # بستن مودال تأیید پس از ثبت

        # قطع/وصل چت
        await page.click("#b-mod"); await page.wait_for_timeout(200)
        await page.click("#rm-chat-off"); await page.wait_for_timeout(300)
        chk("POST disable_channel_messages", any(c[0] == "disable_channel_messages" and c[2].get("channel") == "mockroom" for c in calls))
        st = await page.evaluate("document.getElementById('rm-status').innerText")
        chk("وضعیت عملیات داخل پنل ثبت شد", "قطع" in st)
        await page.click("#rm-close"); await page.wait_for_timeout(200)  # پنل بسته شود
        await page.click("#b-mod"); await page.wait_for_timeout(200)
        await page.click("#rm-chat-on"); await page.wait_for_timeout(300)
        chk("POST enable_channel_messages", any(c[0] == "enable_channel_messages" for c in calls))
        await page.click("#rm-x"); await page.wait_for_timeout(200)  # بستن با دکمهٔ ✕

        # دعوت: picker از دوستان + اخیر → invite_to_existing_channel
        await page.click("#b-mod"); await page.wait_for_timeout(200)
        await page.click("#rm-invite"); await page.wait_for_timeout(600)
        inv = await page.evaluate("document.getElementById('rm-iv') ? document.getElementById('rm-iv').innerText : ''")
        chk("picker دعوت از دوستان/اخیر", "دوست یک" in inv and "گویندهٔ اخیر" in inv)
        await page.screenshot(path="shots/r2_invite_picker.png")
        await page.click("#rm-iv .rm-person[data-uid='444']"); await page.wait_for_timeout(300)
        chk("POST invite_to_existing_channel", any(c[0] == "invite_to_existing_channel" and c[2].get("user_id") == 444 and c[2].get("channel") == "mockroom" for c in calls))
        await page.click("#rm-iv-close"); await page.wait_for_timeout(200)  # شیت دعوت باز میماند تا دعوت بیشتر؛ اینجا بسته شود

        # کپی لینک (هدلس: خواندن کلیپبورد در headless ناپایدار است — نوشتن استاب میشود)
        await page.click("#b-mod"); await page.wait_for_timeout(200)
        await page.context.grant_permissions(["clipboard-read", "clipboard-write"])
        await page.evaluate("window.__clip=''; navigator.clipboard.writeText = (t) => { window.__clip = String(t); return Promise.resolve(); }")
        await page.click("#rm-copy"); await page.wait_for_timeout(300)
        clip = await page.evaluate("window.__clip || ''")
        expected = await page.evaluate("roomLink('mockroom')")
        chk("کپی لینک اتاق", clip == expected)

        await browser.close()
        fails = [n for n, c in ok if not c]
        print("\nنتیجه: %d/%d سبز" % (len(ok) - len(fails), len(ok)))
        sys.exit(1 if fails else 0)

asyncio.run(main())
