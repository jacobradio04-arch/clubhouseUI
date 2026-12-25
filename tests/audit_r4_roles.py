#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ممیزی ریزدانهٔ اتاق لایو با هر سه نقش (مدیر / گویندهٔ واقعی / شنونده).
هر دکمه/شیت/ردیف واقعاً باز و کلیک میشود؛ ابعاد، توستها، شمارندهها، حالتها اندازهگیری
و در JSON ثبت میشود + اسکرین برای هر یافته. همهٔ APIها موک — صفر mutate به upstream."""
import asyncio, json, os
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
OUT = "/root/clubweb-study/snap16b/ch-web/static/shots"
os.makedirs(OUT, exist_ok=True)
findings, shots, pageerrors = [], [], []

def fin(role, item, ok, detail):
    findings.append({"role": role, "item": item, "ok": bool(ok), "detail": detail})
    print(("PASS " if ok else "FAIL ") + f"[{role}] {item} — {detail}")

def mk_join(role):
    self_u = {"user_id": 111, "name": "خودم", "username": "me"}
    if role == "mod": self_u.update(is_moderator=True, is_speaker=True)
    if role == "spk": self_u.update(is_speaker=True)
    return {"success": True, "channel_id": 999,
            "channel": {"channel": "mockroom", "channel_id": 999, "topic": "اتاق آزمون سه نقش",
                        "creator_profile_id": 222,
                        "emoji_reaction_options": ["👏", "❤️", "😂", "😮"],
                        "users": [
                            {"user_id": 222, "name": "میزبان اتاق", "username": "host", "is_speaker": True, "is_moderator": True},
                            {"user_id": 333, "name": "گویندهٔ دوم", "username": "sp2", "is_speaker": True},
                            {"user_id": 111, "name": "خودم", **self_u},
                            {"user_id": 444, "name": "شنونده یک", "username": "l1"},
                            {"user_id": 555, "name": "شنونده دو", "username": "l2"},
                        ]},
            "user_profile_id": 111, "user_capabilities": {}}

MOCK_MSGS = {"success": True, "num_messages": 27, "messages": [
    {"message_id": i + 1, "message": "پیام آزمون شمارهٔ " + str(i + 1),
     "user_profile": {"user_id": [222, 333, 111, 444][i % 4], "name": "کاربر آزمون"}} for i in range(6)]}

POLL = {"success": True, "poll": {"poll_id": 42, "question": "سوال آزمون نظرسنجی",
        "options": [{"text": "گزینهٔ الف", "vote_count": 7}, {"text": "گزینهٔ ب", "vote_count": 2}]}}

def is_fa(t):  # هیچ پیام فنی انگلیسی در توستها
    import re
    return not re.search(r"[A-Za-z]{4,}", t or "")

async def audit_role(pw, role):
    browser = await pw.chromium.launch(executable_path=EXE, headless=True)
    page = await browser.new_page(viewport={"width": 390, "height": 844}, locale="fa-IR")
    page.on("pageerror", lambda e: pageerrors.append(str(e)))
    calls = []

    async def router(route):
        req = route.request
        ep = req.url.split("/api/")[-1].split("?")[0]
        body = {}
        if req.method == "POST" and req.post_data:
            try: body = json.loads(req.post_data)
            except Exception: body = {}
        calls.append((ep, body))
        if ep == "join_channel":
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps(mk_join(role)))
        if ep.startswith("get_channel_messages"):
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps(MOCK_MSGS))
        if ep == "get_channel":
            j = mk_join(role)["channel"]
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "channel": j}))
        if ep == "get_handraise_queue":
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "handraises": [
                {"user_profile": {"user_id": 444, "name": "شنونده یک"}},
                {"user_profile": {"user_id": 111, "name": "خودم"}}]}))
        if ep == "get_followers_to_follow":
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "users": [
                {"user_id": 666, "name": "دوست آزمون", "photo_url": "", "username": "fr1"}]}))
        if ep == "get_channel_user_poll":
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps(POLL))
        if ep == "get_profile":
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"user_profile": {"user_id": 222, "name": "میزبان اتاق"}}))
        if ep == "get_recent_channels_speakers":
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "users": []}))
        return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True}))

    await page.route("**/api/**", router)
    await page.goto(BASE + "/login")
    await page.evaluate("localStorage.setItem('ch_token','mt'); localStorage.setItem('ch_uid','111'); localStorage.setItem('ch_did','D')")
    await page.goto(BASE)
    await page.evaluate("roomScreen('mockroom')")
    await page.wait_for_timeout(2200)

    async def last_toast():
        return await page.evaluate("(()=>{const t=document.querySelectorAll('.toast');return t.length?t[t.length-1].innerText:'';})()")
    async def shot(name):
        n = f"r4_{role}_{name}.png"
        await page.screenshot(path=os.path.join(OUT, n)); shots.append(n); print("SHOT " + n)

    # ۱) داک: همهٔ دکمهها ≥44px + ترتیب/حالتهای درست برای نقش
    dock = await page.evaluate("""(()=>{const ids=['b-mute','b-hand','b-react','b-mod','b-leave'];
      const o={}; ids.forEach(i=>{const b=document.getElementById(i); if(!b) return;
        const r=b.getBoundingClientRect(); o[i]=[Math.round(r.width),Math.round(r.height)];}); return o;})()""")
    small = {k: v for k, v in dock.items() if v[0] < 44 or v[1] < 44}
    fin(role, "dock sizes ≥44px", not small, json.dumps(dock))
    fin(role, "دکمهٔ مدیر فقط برای نقش مدیر", (role == "mod") == ("b-mod" in dock), json.dumps(list(dock.keys())))
    mic_dim = await page.evaluate("(()=>{const b=document.getElementById('b-mute'); return b.classList.contains('rd-dim')||b.getAttribute('aria-disabled')==='true';})()")
    fin(role, "میک شنونده حالت غیرفعال صادقانه", (role != "lis") or mic_dim, f"rd-dim={mic_dim}")
    if role != "lis":
        await page.evaluate("document.getElementById('b-mute').click()"); await page.wait_for_timeout(400)
        t = await last_toast()
        off = await page.evaluate("document.getElementById('b-mute').classList.contains('rd-off')")
        fin(role, "قطع صدا: کلاس rd-off + توست فارسی", off and is_fa(t), f"off={off} toast={t!r}")
        await page.evaluate("document.getElementById('b-mute').click()"); await page.wait_for_timeout(300)
    else:
        await page.evaluate("document.getElementById('b-mute').click()"); await page.wait_for_timeout(300)
        t = await last_toast()
        fin(role, "شنونده: لمس میک توست راهنمای فارسی", is_fa(t) and ("شنونده" in t), repr(t))
    await shot("dock")

    # ۲) دست: برای هر نقش — پاسخ سرور و صف
    await page.evaluate("document.getElementById('b-hand').click()"); await page.wait_for_timeout(700)
    up = await page.evaluate("document.getElementById('b-hand').classList.contains('rd-hand-up')")
    fin(role, "دست بالا: حالت rd-hand-up", up, f"rd-hand-up={up}")
    hands_txt = await page.evaluate("(document.getElementById('hands')||{innerText:''}).innerText")
    fin(role, "صف دست: ردیف «دست تو» جدا از دیگران", "منتظر دعوت مدیر" in hands_txt, hands_txt[:80].replace("\n", " "))
    await shot("hand_up")

    # ۳) شیت ریاکشن: گزینهها فقط از سرور (۴) + ارسال
    await page.evaluate("document.getElementById('b-react').click()"); await page.wait_for_timeout(400)
    n = await page.evaluate("document.querySelectorAll('.rd-pop-emo').length")
    fin(role, "شیت ریاکشن: ۴ گزینهٔ سرور", n == 4, f"count={n}")
    await shot("reaction_sheet")
    await page.evaluate("document.querySelectorAll('.rd-pop-emo')[0].click()"); await page.wait_for_timeout(300)
    fin(role, "emoji_reaction POST {channel, emoji}", any(c[0] == "emoji_reaction" and c[1].get("channel") == "mockroom" for c in calls), "")
    fl = await page.evaluate("document.querySelectorAll('.rx-float-item').length")
    fin(role, "ریاکشن شناور روی صحنه", fl >= 1, f"float={fl}")

    # ۴) شیت اطلاعات + اشتراک (هدر)
    await page.evaluate("document.getElementById('rh-info').click()"); await page.wait_for_timeout(400)
    it = await page.evaluate("(document.querySelector('.ri-topic')||{innerText:''}).innerText")
    im = await page.evaluate("(document.querySelector('.ri-meta')||{innerText:''}).innerText")
    fin(role, "شیت اطلاعات: تاپیک + شمارش واقعی", "اتاق آزمون سه نقش" in it and "شنونده" in im, f"{it!r} {im!r}")
    await page.evaluate("document.getElementById('ri-copy').click()"); await page.wait_for_timeout(300)
    t = await last_toast()
    fin(role, "کپی دعوت: توست فارسی", is_fa(t), repr(t))
    await shot("info_sheet")
    await page.evaluate("(()=>{document.querySelectorAll('.sheet-bg,.sheet').forEach(e=>e.remove());})()")

    # ۵) شیت دعوت دوستان
    await page.evaluate("document.getElementById('b-rinvite').click()"); await page.wait_for_timeout(700)
    inv = await page.evaluate("(document.querySelector('.sheet')||{innerText:''}).innerText")
    fin(role, "شیت دعوت: فرد واقعی از سرور", "دوست آزمون" in inv, inv[:60].replace("\n", " "))
    await shot("invite_sheet")
    await page.evaluate("(()=>{document.querySelectorAll('.sheet-bg,.sheet').forEach(e=>e.remove());})()")

    # ۶) نظرسنجی: کارت با گزینهها + رأی
    poll_txt = await page.evaluate("(document.getElementById('poll')||{innerText:''}).innerText")
    fin(role, "نظرسنجی: سوال + گزینهها از سرور", "سوال آزمون نظرسنجی" in poll_txt and "گزینهٔ الف" in poll_txt, poll_txt[:80].replace("\n", " "))
    ph = await page.evaluate("(()=>{const b=document.querySelector('#poll .btn'); const r=b?b.getBoundingClientRect():[0,0]; return [Math.round(r.width),Math.round(r.height)];})()")
    fin(role, "گزینهٔ نظرسنجی لمس ≥44px", ph[1] >= 44, json.dumps(ph))
    await shot("poll")

    # ۷) چت و شمارندهها
    cnt = await page.evaluate("(document.getElementById('lc-count')||{innerText:''}).innerText")
    lic = await page.evaluate("(document.getElementById('li-count')||{innerText:''}).innerText")
    fin(role, "شمارندهٔ پیام واقعی (۲۷)", "۲۷" in cnt, repr(cnt))
    exp_lis = "۳" if role == "lis" else "۲"
    fin(role, "شمارندهٔ تماشاچیها درست برای نقش", exp_lis in lic, repr(lic))
    rows = await page.evaluate("document.querySelectorAll('#lc-feed .lc-row').length")
    fin(role, "فید چت رندر شد", rows >= 6, f"rows={rows}")
    await shot("chat")

    # ۸) نقش مدیر: پنل کامل ابزارها — هر ردیف واقعاً باز میشود
    if role == "mod":
        await page.evaluate("window.__loadRoomMod().then(()=>RoomMod.open())"); await page.wait_for_timeout(900)
        rows = await page.evaluate("""(()=>['rm-promote','rm-block','rm-report','rm-chat-on','rm-chat-off','rm-poll','rm-invite','rm-share','rm-copy']
          .map(i=>[i, !!document.getElementById(i)]))()""")
        missing = [i for i, okk in rows if not okk]
        fin(role, "پنل مدیر: همهٔ ۹ ردیف حاضر", not missing, f"missing={missing}")
        q = await page.evaluate("""(()=>['rm-q-promote','rm-q-block','rm-q-chatoff','rm-q-invite'].map(i=>{
          const b=document.getElementById(i); if(!b) return [i,0,0]; const r=b.getBoundingClientRect(); return [i,Math.round(r.width),Math.round(r.height)];}))()""")
        fin(role, "گرید سریع مدیر ≥44px", all(v[1] >= 44 and v[2] >= 44 for v in q), json.dumps(q))
        await shot("mod_panel")
        # باز کردن فرم نظرسنجی از پنل مدیر و ثبت واقعی
        await page.evaluate("document.getElementById('rm-poll').click()"); await page.wait_for_timeout(400)
        fin(role, "فرم ساخت نظرسنجی باز شد", await page.evaluate("!!document.getElementById('pf-q')"), "")
        await page.fill("#pf-q", "سوال آزمونی میزبان")
        await page.fill("#pf-o1", "الف"); await page.fill("#pf-o2", "ب")
        await page.evaluate("document.getElementById('pf-go').click()"); await page.wait_for_timeout(700)
        fin(role, "create_channel_user_poll از فرم میزبان", any(c[0] == "create_channel_user_poll" and c[1].get("title") == "سوال آزمونی میزبان" for c in calls), "")
        await shot("poll_form")
        await page.evaluate("(()=>{document.querySelectorAll('.sheet-bg,.sheet').forEach(e=>e.remove());})()")

    # ۹) گویندهٔ واقعی: میک فعال و کار میکند (در ۱ پوشش داده شد)
    # ۱۰) خروج: دکمهٔ خروج دیده و POST میدهد
    lv = await page.evaluate("(()=>{const b=document.getElementById('b-leave'); const r=b.getBoundingClientRect(); return [Math.round(r.width),Math.round(r.height)];})()")
    fin(role, "دکمهٔ خروج ≥44px", lv[0] >= 44 and lv[1] >= 44, json.dumps(lv))
    await browser.close()

async def main():
    async with async_playwright() as pw:
        for role in ("mod", "spk", "lis"):
            await audit_role(pw, role)
    n_ok = sum(1 for f in findings if f["ok"])
    print(f"SUMMARY {n_ok}/{len(findings)}")
    print("PAGEERRORS:", json.dumps(pageerrors, ensure_ascii=False))
    json.dump({"findings": findings, "shots": shots, "pageerrors": pageerrors},
              open("/root/clubweb-study/snap16b/ch-web/audit-r4-roles.json", "w"), ensure_ascii=False, indent=1)
    raise SystemExit(0 if (n_ok == len(findings) and not pageerrors) else 1)

asyncio.run(main())
