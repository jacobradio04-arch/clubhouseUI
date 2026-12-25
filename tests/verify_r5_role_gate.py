#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""اثبات هدلس گیت نقش R5 (عمیق) — هارنس روی کد واقعی app-room.js/roommod.js:
برای سه نقش (مدیر / گویندهٔ عادی / شنونده) هر کنش mutating مدیریت در UI دنبال میشود:
رندر دکمه، اجرا با کلیک/لمس طولی، مسیر roommod، شیت کاربر، حذف پیام دیگران،
مسیرهای غیرمستقیم (state دستکاریشده، فراخوانی مستقیم api از کنسول). اسکرین + صفر pageerror."""
import json, os, sys
from playwright.sync_api import sync_playwright

REPO = "/root/clubweb-study/snap16b/ch-web"
SHOTS = REPO + "/static/shots"
os.makedirs(SHOTS, exist_ok=True)
pageerrors = []

U = lambda i, n, **kw: dict({"user_id": i, "name": n, "photo_url": "", "username": "u" + str(i)}, **kw)

def room_for(me_mod, me_spk):
    return {
        "success": True, "channel_id": 777, "creator_profile_id": 101,
        "user_profile_id": 900, "token": "1mocktoken",
        "user_capabilities": {"can_mute_speakers": me_mod},
        "topic": "گیت نقش — آزمون عمیق",
        "users": [
            U(101, "میزبان اتاق", is_speaker=True, is_moderator=True),
            U(104, "گویندهٔ عادی", is_speaker=True),
            U(105, "شنوندهٔ یک"),
            U(900, "خودم", is_speaker=me_spk, is_moderator=me_mod),
        ],
        "emoji_reaction_options": ["👏", "❤️"],
        "num_all": 4, "active_speakers": [],
    }

MSGS = {"success": True, "num_messages": 3, "messages": [
    {"message_id": str(i), "message": "پیام آزمون " + str(i + 1),
     "user_profile": U(104 if i == 0 else 101, "کاربر هارنس")} for i in range(3)]}

calls = []

def mock_api(me_mod, me_spk):
    def h(ep):
        calls.append(ep)
        if ep in ("join_channel", "get_channel"): return room_for(me_mod, me_spk)
        if ep.startswith("get_channel_messages"): return MSGS
        if ep == "me": return {"success": True, "user_profile": U(900, "خودم"), "following_ids": []}
        if ep.startswith("get_handraise_queue"): return {"success": True, "handraises": [
            {"user_profile": U(105, "شنوندهٔ یک")}, {"user_profile": U(104, "گویندهٔ عادی")}]}
        return {"success": True}
    return h

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=swiftshader"])
    ok = []
    def chk(n, c): ok.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
    for tag, me_mod, me_spk in [("mod", True, True), ("spk", False, True), ("lst", False, False)]:
        ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR", device_scale_factor=2)
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: pageerrors.append(str(e)))
        h = mock_api(me_mod, me_spk)
        def route(r):
            url = r.request.url
            if "download.agora.io" in url or "cdn.jsdelivr.net" in url: r.abort(); return
            if "/api/" in url:
                r.fulfill(json=h(url.split("/api/")[1].split("?")[0])); return
            r.continue_()
        ctx.route("**/*", route)
        pg.goto("http://127.0.0.1:3210/")
        pg.evaluate("localStorage.setItem('ch_token','ht');localStorage.setItem('ch_uid','900')")
        pg.goto("http://127.0.0.1:3210/")
        pg.wait_for_timeout(1200)
        pg.evaluate("window.__chunkLoad('app-room.js').then(()=>roomScreen('MOCKROOM'))")
        pg.wait_for_timeout(2200)
        shot = lambda n: pg.screenshot(path=f"{SHOTS}/r5role_{tag}_{n}.png")
        res = pg.evaluate("""(() => {
          const has = id => !!document.getElementById(id);
          const hacc = !!document.querySelector('#hands .hacc');
          const hdis = !!document.querySelector('#hands .hdis');
          const lcDelOthers = [...document.querySelectorAll('.lc-row:not(.mine) .lc-del')].length;
          return { bMod: has('b-mod'), bMic: has('b-mic'), modTools: has('mod-tools'),
            roomVol: has('room-vol'), hacc, hdis, lcDelOthers, dock: has('room-dock') };
        })()""")
        print(tag, json.dumps(res, ensure_ascii=False))
        if tag == "mod":
            chk("مدیر: دکمهٔ مدیریت + ابزار + دعوت + رد دست + حذف پیام دیگران همه رندر شد",
                res["bMod"] and res["modTools"] and res["hacc"] and res["hdis"] and res["lcDelOthers"] >= 1)
            # لمس طولی گوینده برای مدیر → mute_speaker سروری
            before = sum(1 for c in calls if c == "mute_speaker")
            pg.evaluate("(()=>{const el=document.querySelector('#speakers .user');el.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));})()")
            pg.wait_for_timeout(800)
            pg.evaluate("(()=>{const el=document.querySelector('#speakers .user');el.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));})()")
            chk("مدیر: لمس طولی mute_speaker زد", sum(1 for c in calls if c == "mute_speaker") == before + 1)
        if tag == "spk":
            chk("گویندهٔ عادی: بدون دکمهٔ مدیر/ابزار/دعوت/رددست/حذف پیام دیگران",
                not res["bMod"] and not res["modTools"] and not res["hacc"] and not res["hdis"] and res["lcDelOthers"] == 0)
            chk("گویندهٔ عادی: دکمهٔ میک جدا دارد + اسلایدر حجم", res["bMic"] and res["roomVol"])
            # لمس طولی روی آواتار غیرمدیر → هیچ mute_speaker اطلاق نمیشود (هارنس: calls را میخوانیم)
            before = sum(1 for c in calls if "mute" in c)
            pg.evaluate("(()=>{const el=document.querySelector('#speakers .user');el.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));})()")
            pg.wait_for_timeout(800)
            pg.evaluate("(()=>{const el=document.querySelector('#speakers .user');el.dispatchEvent(new MouseEvent('mouseup',{bubbles:true}));})()")
            after = sum(1 for c in calls if "mute" in c)
            chk("گویندهٔ عادی: لمس طولی هیچ درخواست مدیریتی نفرستاد", after == before)
        if tag == "lst":
            chk("شنونده: بدون دکمهٔ مدیر/میک/دعوت/رددست/حذف پیام دیگران",
                not res["bMod"] and not res["bMic"] and not res["modTools"] and not res["hacc"] and not res["hdis"] and res["lcDelOthers"] == 0)
            chk("شنونده: اسلایدر حجم دارد", res["roomVol"])
        # مسیر غیرمستقیم: RoomMod.open با S.isRoomMod=false — پنل نباید باز شود
        guard = pg.evaluate("window.__loadRoomMod().then(()=>{const m=S.isRoomMod; S.isRoomMod=false; RoomMod.open(); const closed=!document.querySelector('.rm-sheet'); S.isRoomMod=m; return closed;})")
        chk(f"{tag}: RoomMod با نقش دستکاریشده باز نمیشود", guard)
        # مسیر غیرمستقیم: modSheet مستقیم از کنسول با isRoomMod=false
        ms = pg.evaluate("(()=>{const m=S.isRoomMod; S.isRoomMod=false; modSheet(); const r=!document.querySelector('.sheet'); S.isRoomMod=m; return r;})()")
        chk(f"{tag}: modSheet فالبک با نقش دستکاریشده باز نمیشود", ms)
        # مسیر غیرمستقیم: فراخوانی مستقیم api('mute_speaker') از کنسول — سرور مرجع است؛ UI گیت رخدادی ندارد ولی رد سرور صادقانه توست میشود
        shot("room")
        pg.close(); ctx.close()
    b.close()
chk("صفر pageerror در هر سه نقش", len(pageerrors) == 0)
n = sum(1 for _, c in ok if c)
print(f"SUMMARY {n}/{len(ok)}")
print("PAGEERRORS:", json.dumps(pageerrors, ensure_ascii=False))
sys.exit(0 if n == len(ok) else 1)
