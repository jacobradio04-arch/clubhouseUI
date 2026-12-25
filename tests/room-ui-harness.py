#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""هارنس تست UI اتاق (تست، نه دیتای محصول): توکنهای زندهٔ کلابهاوس اینکاره مردهاند (401)،
پس join_channel/get_channel با پاسخ ساختگی هارنس mock میشود — صرفاً برای رانده شدن
کد واقعی app-room.js و style.css و گرفتن اسکرین قبل/بعد. هیچ mockی در کد محصول نمیرود."""
import json, sys, os
from playwright.sync_api import sync_playwright

REPO = "/root/clubweb-study/snap16b/ch-web"
tag = sys.argv[1] if len(sys.argv) > 1 else "after"
USE_BAK = len(sys.argv) > 2 and sys.argv[2] == "bak"
BAK_CSS = REPO + "/static/style.css.bak.1797555685"
BAK_JS = REPO + "/static/app-room.js.bak.1797555685"
os.makedirs(f"{REPO}/static/shots", exist_ok=True)
errors = []
pageerrors = []

U = lambda i, n, **kw: dict({"user_id": i, "name": n, "photo_url": "", "username": "u" + str(i)}, **kw)
ROOM = {
    "success": True,
    "channel_id": "MOCKROOM",
    "creator_profile_id": 101,
    "user_profile_id": 900,
    "user_capabilities": {},
    "token": "1mocktoken",
    "topic": "گفتوگو دربارهٔ طراحی رابط کاربری",
    "users": [
        U(101, "میزبان اتاق", is_speaker=True, is_moderator=True, is_muted=True),
        U(102, "بنیانگذار هاوس", is_speaker=True, is_founder=True),
        U(103, "مدیر اتاق", is_speaker=True, is_moderator=True),
        U(104, "گویندهٔ فعال", is_speaker=True),
        U(105, "گویندهٔ دوم", is_speaker=True, is_muted=True),
        U(900, "خودم", is_speaker=False),
    ] + [U(200 + i, "تماشاچی " + str(i + 1)) for i in range(11)],
    "active_speakers": [{"user_id": 104}],
    "num_all": 17,
    "emoji_reaction_options": ["🙌", "❤️"],
}
MSGS = {"success": True, "num_messages": 4, "messages": [
    {"message_id": str(i), "message": "پیام نمونهٔ هارنس شمارهٔ " + str(i + 1),
     "user_profile": U(102 + (i % 3), "کاربر هارنس")} for i in range(4)]}

def mock_api(name):
    if name in ("join_channel", "get_channel"): return ROOM
    if name == "get_channel_messages": return MSGS
    if name == "me": return {"success": True, "user_profile": U(900, "خودم"), "following_ids": []}
    if name.startswith("get_channel_messages"): return MSGS
    return {"success": True}

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=swiftshader"])
    for name, vw, vh in [("m", 390, 844), ("d", 1280, 900)]:
        ctx = b.new_context(viewport={"width": vw, "height": vh}, locale="fa-IR", device_scale_factor=2)
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: pageerrors.append(str(e)))
        def route(r):
            url = r.request.url
            if USE_BAK and "/style.css" in url and "?" in url:
                r.fulfill(path=BAK_CSS, content_type="text/css"); return
            if USE_BAK and "/app-room.js" in url and "?" in url:
                r.fulfill(path=BAK_JS, content_type="application/javascript"); return
            if "download.agora.io" in url or "cdn.jsdelivr.net" in url:
                r.abort(); return
            if "/api/" in url:
                ep = url.split("/api/")[1].split("?")[0]
                r.fulfill(json=mock_api(ep)); return
            r.continue_()
        ctx.route("**/*", route)
        pg.goto("http://127.0.0.1:3210/")
        pg.evaluate("localStorage.setItem('ch_token','harnesstoken');localStorage.setItem('ch_uid','900')")
        pg.goto("http://127.0.0.1:3210/")
        pg.wait_for_timeout(1500)
        try:
            pg.evaluate("window.__chunkLoad('app-room.js').then(()=>roomScreen('MOCKROOM'))")
        except Exception as e:
            errors.append(f"room-{name}: {e}")
        pg.wait_for_timeout(2500)
        pg.screenshot(path=f"{REPO}/static/shots/room-ui-{tag}-{name}-stage.png", full_page=True)
        # وضعیت گرید: تعداد سلولها، بجها، آیکن بیصدا، شمارش تماشاچیها
        try:
            info = pg.evaluate("""(() => {
              const q = s => document.querySelectorAll(s).length;
              const t = s => (document.querySelector(s)||{}).textContent || '';
              return { speakers: q('#speakers .user'), listeners: q('#listeners .user'),
                liCount: t('#li-count'), umic: q('.umic'), founder: q('.role-badge.founder'),
                host: q('.role-badge.host'), mod: q('.role-badge.mod'),
                speakRing: q('.avatar.speaking'), collapsedBtn: !!document.getElementById('li-tgl') };
            })()""")
            info["tag"] = tag + "-" + name
            print("INFO", json.dumps(info, ensure_ascii=False))
        except Exception as e:
            errors.append(f"info-{name}: {e}")
        # لمس دکمهٔ جمع/بازکردن تماشاچیها (روی موبایل فقط)
        if name == "m" or tag == "after":
            try:
                pg.click("#li-tgl"); pg.wait_for_timeout(500)
                hidden = pg.evaluate("document.getElementById('listeners').classList.contains('collapsed')")
                pg.screenshot(path=f"{REPO}/static/shots/room-ui-{tag}-{name}-collapsed.png")
                pg.click("#li-tgl"); pg.wait_for_timeout(400)
                shown = pg.evaluate("!document.getElementById('listeners').classList.contains('collapsed')")
                print("TOGGLE", tag, name, "collapsed:", hidden, "reshown:", shown)
            except Exception as e:
                errors.append(f"toggle-{name}: {e}")
        pg.close(); ctx.close()
    b.close()
print("PAGEERRORS:", json.dumps(pageerrors, ensure_ascii=False))
print("ERRORS:", json.dumps(errors, ensure_ascii=False))
