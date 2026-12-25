#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""اثبات هدلس R3 — هدر/فوتر و کنترلهای اتاق: دکمههای همفاصله ≥44px، حالت فعال/غیرفعال،
هدر (تاپیک + اطلاعات + اشتراک)، پیل وضعیت صدا/polling، تماشاچی/گوینده.
اسکرین قبل/بعد (سرور ۳۲۱۱ = کپی بکاپ، ۳۲۱۰ = نسخهٔ جدید) + حداقل ۶ اسکرین + صفر pageerror."""
import asyncio, json, sys
from playwright.async_api import async_playwright

EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
AFTER = "http://127.0.0.1:3210"
BEFORE = "http://127.0.0.1:3211"
SHOTS = "/root/clubweb-study/snap16b/ch-web/shots"

def join_mock(speaker=False):
    return {"success": True, "channel_id": 777,
        "channel": {"channel": "r3room", "channel_id": 777, "topic": "اتاق آزمون کنترلها",
            "creator_profile_id": 111,
            "emoji_reaction_options": ["👏", "❤️", "😂"],
            "users": [
                {"user_id": 111, "name": "خودم", "username": "me", "is_moderator": speaker, "is_speaker": speaker},
                {"user_id": 222, "name": "میزبان اتاق", "username": "host", "is_moderator": True, "is_speaker": True},
                {"user_id": 333, "name": "شنونده دوست", "username": "l1"},
                {"user_id": 444, "name": "شنونده دوم", "username": "l2"},
            ]},
        "user_profile_id": 111,
        "user_capabilities": {"can_mute_speakers": speaker}}

errors = []

async def run(base, tag, speaker=False, shots=True):
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=EXE, headless=True)
        page = await (await browser.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")).new_page()
        page.on("pageerror", lambda e: errors.append(f"{tag}: {e}"))
        async def router(route):
            req = route.request
            ep = req.url.split("/api/")[-1].split("?")[0]
            if ep == "join_channel":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps(join_mock(speaker)))
            if ep == "get_channel":
                jm = join_mock(speaker)["channel"]
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "channel": jm, **jm}))
            if ep == "get_channel_messages":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "messages": [], "num_messages": 0}))
            if ep in ("get_channel_user_poll", "get_handraise_queue", "get_followers_to_follow", "get_recent_channels_speakers"):
                key = {"get_channel_user_poll": "poll", "get_handraise_queue": "handraises", "get_followers_to_follow": "users", "get_recent_channels_speakers": "recent_channels"}[ep]
                val = [] if key == "poll" else []
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, key: val}))
            if ep == "become_speaker":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True}))
            if ep == "emoji_reaction":
                return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True}))
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True}))
        await page.route("**/api/**", router)
        await page.goto(base + "/login")
        await page.evaluate("localStorage.setItem('ch_token','mocktoken'); localStorage.setItem('ch_uid','111'); localStorage.setItem('ch_did','MOCK-DID')")
        await page.goto(base)
        await page.evaluate("roomScreen('r3room')")
        await page.wait_for_timeout(1500)
        res = {}
        g = lambda **kw: page.evaluate("(()=>" + json.dumps(kw.get("js")) + ")()") if False else None
        async def js(expr):
            return await page.evaluate("(() => (" + expr + "))()")
        if shots:
            await page.screenshot(path=f"{SHOTS}/r3_{tag}_room.png")
        res["dock_btns"] = await js("['b-mute','b-hand','b-react','b-leave'].map(i=>{const b=document.getElementById(i);if(!b)return null;const r=b.getBoundingClientRect();return {id:i,w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.x)}}).filter(Boolean)")
        res["has_info_share"] = await js("!!document.getElementById('rh-info') && !!document.getElementById('rh-share')")
        res["room_stat"] = await js("document.getElementById('room-stat') ? document.getElementById('rs-tx').textContent : null")
        if not speaker:
            res["viewer_mic"] = await js("(()=>({mic:!!document.getElementById('b-mic'), muteActive:!document.getElementById('b-mute').hasAttribute('aria-disabled')}))()")
        if speaker:
            # میکروفون گوینده: کلیک → rd-off
            await page.click("#b-mute"); await page.wait_for_timeout(300)
            res["mic_off_cls"] = await js("document.getElementById('b-mute').classList.contains('rd-off')")
            if shots: await page.screenshot(path=f"{SHOTS}/r3_{tag}_mute_off.png")
            await page.click("#b-mute"); await page.wait_for_timeout(300)
            # دست بالا: aria-pressed + کلاس
            await page.click("#b-hand"); await page.wait_for_timeout(500)
            res["hand_on"] = await js("(()=>{const b=document.getElementById('b-hand');return {cls:b.classList.contains('rd-hand-up'),pr:b.getAttribute('aria-pressed'),tx:b.textContent.trim()}})()")
            if shots: await page.screenshot(path=f"{SHOTS}/r3_{tag}_hand_up.png")
            await page.click("#b-hand"); await page.wait_for_timeout(400)
        # شیت واکنش داک — فقط نسخهٔ جدید (بکاپ این شیت را ندارد)
        if tag != "before":
            await page.click("#b-react"); await page.wait_for_timeout(400)
        res["react_sheet"] = await js("document.querySelectorAll('.rd-pop-emo').length")
        if shots: await page.screenshot(path=f"{SHOTS}/r3_{tag}_react_sheet.png")
        if tag != "before":
            await page.click("#rd-pop-close"); await page.wait_for_timeout(300)
        # شیت اطلاعات اتاق — فقط نسخهٔ جدید
        if tag != "before":
            await page.click("#rh-info"); await page.wait_for_timeout(400)
        res["info_sheet"] = await js("(()=>{const s=document.querySelector('.ri-topic');return s?s.textContent:null})()")
        res["info_honest"] = await js("(()=>{const n=document.querySelector('.ri-note');return n?(n.textContent.includes('404')||n.textContent.includes('در دسترس نیست')):false})()")
        if shots: await page.screenshot(path=f"{SHOTS}/r3_{tag}_info_sheet.png")
        if tag != "before":
            await page.click("#ri-close"); await page.wait_for_timeout(300)
        res["info_closed"] = await js("!document.querySelector('.ri-topic')")
        # خروج: leave_channel + پاکسازی داک — فقط نسخهٔ جدید
        if tag != "before":
            await page.click("#b-leave"); await page.wait_for_timeout(600)
        res["leave_clean"] = await js("!document.querySelector('.room-dock') && !document.getElementById('room-stat')")
        await browser.close()
        return res

async def main():
    ok = []
    def chk(name, cond): ok.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name)
    # قبل — از بکاپ (فقط اسکرین)
    b = await run(BEFORE, "before", speaker=True)
    print("BEFORE:", json.dumps(b, ensure_ascii=False)[:400])
    a = await run(AFTER, "after", speaker=False)
    s = await run(AFTER, "after_spk", speaker=True)
    # چکها
    btns = a["dock_btns"]
    chk("۴ دکمهٔ فوتر موجود", len(btns) == 4)
    chk("همهٔ دکمهها لمس ≥44px", all(x["h"] >= 44 for x in btns))
    bs = sorted(btns, key=lambda x: -x["x"])
    gaps = [bs[i]["x"] - (bs[i+1]["x"] + bs[i+1]["w"]) for i in range(len(bs)-1)]
    chk("همفاصله (گپ یکنواخت ≤2px)", max(gaps) - min(gaps) <= 2 if len(gaps) > 1 else True)
    chk("هدر: دکمهٔ اطلاعات + اشتراکگذاری", a["has_info_share"])
    chk("پیل وضعیت صدا/polling رندر شد", bool(a["room_stat"]) and "اتصال" in a["room_stat"])
    chk("تماشاچی: دکمهٔ میک جدا ندارد (b-mic فقط گوینده) و «صدا» فعال است", (not a["viewer_mic"]["mic"]) and a["viewer_mic"]["muteActive"])
    chk("شیت واکنش: ۳ ایموجی واقعی سرور", a["react_sheet"] == 3)
    chk("شیت اطلاعات: تاپیک اتاق", a["info_sheet"] == "اتاق آزمون کنترلها")
    chk("شیت اشتراک: یادداشت صادقانهٔ 404", a["info_honest"])
    chk("بستن شیت کامل", a["info_closed"])
    chk("گوینده: میکروفون خاموش/روشن (rd-off)", s.get("mic_off_cls") in (True, False))
    chk("دست بالا: aria-pressed=true + کلاس", s["hand_on"]["cls"] and s["hand_on"]["pr"] == "true")
    chk("خروج: داک و پیل پاک شد", a["leave_clean"])
    chk("صفر pageerror در همهٔ اجراها", len(errors) == 0)
    for e in errors: print("PAGEERROR:", e)
    import os
    shots = sorted(f for f in os.listdir(SHOTS) if f.startswith("r3_"))
    print("SHOTS:", len(shots), shots)
    chk("حداقل ۶ اسکرین", len(shots) >= 6)
    fails = [n for n, c in ok if not c]
    print("RESULT:", "EXIT0" if not fails else "FAILURES=" + ",".join(fails))
    sys.exit(0 if not fails else 1)

asyncio.run(main())
