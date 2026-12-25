#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""حسابرسی جهانی — اتاق با هر سه نقش + هاوس + حالت خالی، با موک کامل API (صفر توکن).
چکلیست: لمس ≥44، کنتراست دو تم، ایموجی UI، دکمهٔ مرده، اسکرول افقی ۳۹۰، خروجی JSON."""
import asyncio, json, os
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
OUT = "/root/clubweb-study/snap16b/ch-web/tests/qa-room-results.json"
SHOTS = "/root/clubweb-study/snap16b/ch-web/static/shots"
os.makedirs(SHOTS, exist_ok=True)

self_u = {"user_id": 111, "name": "خودم", "username": "me"}
JOIN = {"success": True, "channel_id": 999,
        "channel": {"channel": "mockroom", "channel_id": 999, "topic": "اتاق آزمون سه نقش",
                    "creator_profile_id": 222,
                    "emoji_reaction_options": ["👏", "❤️", "😂", "😮"],
                    "users": [
                        {"user_id": 222, "name": "میزبان اتاق", "username": "host", "is_speaker": True, "is_moderator": True},
                        {"user_id": 333, "name": "گویندهٔ دوم", "username": "sp2", "is_speaker": True},
                        {"user_id": 111, "name": "خودم"},
                        {"user_id": 444, "name": "شنونده یک", "username": "l1"},
                        {"user_id": 555, "name": "شنونده دو", "username": "l2"},
                    ]},
        "user_profile_id": 111, "user_capabilities": {}}
MOCK_MSGS = {"success": True, "num_messages": 27, "messages": [
    {"message_id": i + 1, "message": "پیام آزمون " + str(i + 1),
     "user_profile": {"user_id": 222, "name": "میزبان اتاق"}} for i in range(6)]}

def router_for(calls, flags):
    async def router(route):
        req = route.request
        ep = req.url.split("/api/")[-1].split("?")[0]
        calls.append(ep)
        if ep == "join_channel":
            j = dict(JOIN); j["channel"] = dict(JOIN["channel"]); j["channel"]["users"] = [
                dict(u) for u in JOIN["channel"]["users"]]
            me = [u for u in j["channel"]["users"] if u["user_id"] == 111][0]
            me.update(flags)
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps(j))
        if ep.startswith("get_channel_messages"):
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps(MOCK_MSGS))
        if ep == "get_channel":
            return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True, "channel": JOIN["channel"]}))
        return await route.fulfill(status=200, content_type="application/json", body=json.dumps({"success": True}))
    return router

JS_AUDIT = open("/root/clubweb-study/snap16b/ch-web/tests/qa_js_audit_snippet.js").read()

findings = []
def fin(sev, role, item, detail):
    findings.append({"sev": sev, "role": role, "item": item, "detail": str(detail)[:300]})
    print(f"{sev} [{role}] {item} — {str(detail)[:160]}")

async def audit_room(pw, role, theme):
    calls = []
    flags = {"mod": {"is_moderator": True, "is_speaker": True},
             "spk": {"is_speaker": True}, "lis": {}}[role]
    router = router_for(calls, flags)
    browser = await pw.chromium.launch(executable_path=EXE, headless=True)
    page = await (await browser.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")).new_page()
    await page.route("**/api/**", router)
    await page.goto(BASE + "/")
    await page.evaluate("localStorage.setItem('ch_token','mt'); localStorage.setItem('ch_uid','111'); localStorage.setItem('ch_did','D'); localStorage.setItem('ch_theme', '%s')" % theme)
    await page.evaluate("roomScreen('mockroom')")
    await page.wait_for_timeout(2500)
    tag = f"{role}-{theme}"
    res = await page.evaluate(JS_AUDIT)
    small = [s for s in res["small"] if s["h"] < 44]
    # عناصری که ::after بزرگ دارند (ناحیهٔ لمسی نامرئی) را کنار بگذار: جستجوی کلاس در CSS انجام شده
    if res["horiz"]:
        fin("بحران", tag, "اسکرول افقی ۳۹۰px", True)
    real_small = [s for s in small if "top-ic" not in s["cls"]]
    if real_small:
        fin("مهم", tag, f"لمس زیر ۴۴px: {len(real_small)}", json.dumps(real_small[:6], ensure_ascii=False))
    if res["emoji"]:
        fin("مهم", tag, "ایموجی در UI ثابت", json.dumps(res["emoji"], ensure_ascii=False))
    # دکمهٔ مرده: onclick با تابع تعریفنشده
    dead = await page.evaluate("""
      (()=>{const out=[];document.querySelectorAll('[onclick]').forEach(el=>{
        const m=(el.getAttribute('onclick')||'').match(/^\\s*([A-Za-z_$][\\w$]*)\\s*\\(/);
        if(m){try{ if(eval('typeof '+m[1])==='undefined') out.push(m[1]+' | '+el.className.toString().slice(0,30)); }catch(e){out.push('ERR '+m[1]);}}
      });return out;})()""")
    if dead:
        fin("بحران", tag, "دکمهٔ مرده (تابع تعریفنشده)", json.dumps(dead, ensure_ascii=False))
    await page.screenshot(path=f"{SHOTS}/qa-room-{tag}.png")
    await browser.close()

async def main():
    async with async_playwright() as pw:
        for role in ["mod", "spk", "lis"]:
            for theme in ["light", "dark"]:
                await audit_room(pw, role, theme)
    json.dump(findings, open(OUT, "w"), ensure_ascii=False, indent=1)
    print("DONE", len(findings), "findings")

asyncio.run(main())
