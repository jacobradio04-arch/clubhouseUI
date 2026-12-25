#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""تست واقعی playwright برای «زمانسنج سخنرانان» (مناظره فاز ۱).
هارنس mock فقط لایهٔ api را میبندد (توکنهای زنده اینکاره مردهاند)؛ کد محصول
app-room.js/style.css واقعی لود میشود و تایمرها با زمان واقعی مرورگر میشمارند.
دو ترک مصنوعی A/B مثل تست زیرنویس: رویدادهای volume-indicator با roomOnVolume تزریق میشوند."""
import json, sys, urllib.request
from playwright.sync_api import sync_playwright

REPO = "/root/clubweb-study/snap16b/ch-web"
BASE = "http://127.0.0.1:3210"
ok, fail = [], []
def check(name, cond, extra=""):
    (ok if cond else fail).append((name, extra))
    print(("PASS " if cond else "FAIL ") + name + (" — " + str(extra) if extra and not cond else ""))

U = lambda i, n, **kw: dict({"user_id": i, "name": n, "photo_url": "", "username": "u" + str(i)}, **kw)
ROOM = {"success": True, "channel_id": "MOCKROOM", "creator_profile_id": 101, "user_profile_id": 900,
        "user_capabilities": {}, "token": "1mocktoken", "topic": "مناظرهٔ تست زمانسنج",
        "users": [U(101, "میزبان", is_speaker=True, is_moderator=True),
                  U(104, "گویندهٔ الف", is_speaker=True), U(105, "گویندهٔ ب", is_speaker=True),
                  U(900, "خودم", is_speaker=True, is_moderator=True)],
        "num_all": 4, "emoji_reaction_options": ["👏"]}
HANDS = {"success": True, "handraises": [{"user_profile": U(105, "گویندهٔ ب")}]}
MSGS = {"success": True, "num_messages": 0, "messages": []}
muted_calls = []

def mock_api(name):
    if name in ("join_channel", "get_channel"): return ROOM
    if name.startswith("get_handraise_queue"): return HANDS
    if name.startswith("get_channel_messages"): return MSGS
    if name == "mute_speaker":
        muted_calls.append(1)
        return {"success": True}
    if name == "me": return {"success": True, "user_profile": U(900, "خودم"), "following_ids": []}
    return {"success": True}

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 900}, locale="fa-IR")
    pg = ctx.new_page()
    perr = []
    pg.on("pageerror", lambda e: perr.append(str(e)))
    def route(r):
        url = r.request.url
        if "download.agora.io" in url or "cdn.jsdelivr.net" in url: r.abort(); return
        if "/api/" in url:
            ep = url.split("/api/")[1].split("?")[0]
            r.fulfill(json=mock_api(ep)); return
        r.continue_()
    ctx.route("**/*", route)
    pg.goto(BASE)
    pg.evaluate("localStorage.setItem('ch_token','h');localStorage.setItem('ch_uid','900')")
    pg.goto(BASE); pg.wait_for_timeout(1200)
    pg.evaluate("window.__chunkLoad('app-room.js').then(()=>roomScreen('MOCKROOM'))")
    pg.wait_for_timeout(2500)

    # ۱) پنل فقط برای مدیر/گوینده رندر شده و جمعشدنی است
    check("پنل زمانسنج برای مدیر رندر شد", pg.evaluate("!!document.getElementById('dbt-body')"))
    pg.click("#dbt-tgl"); pg.wait_for_timeout(300)
    check("پنل باز شد", pg.evaluate("document.getElementById('dbt-body').style.display==='block'"))

    # ۲) نوبت گویندهٔ الف باز میشود؛ تایمر تجمعی با زمان واقعی میشمارد
    pg.evaluate("roomOnVolume([{uid:104, volume:60}])")
    pg.wait_for_timeout(3100)
    cum_a = pg.evaluate("S.dbt.cum['104']||0")
    check("تایمر تجمعی الف ≈ ۳ ثانیه", 2 <= cum_a <= 5, cum_a)
    check("نوبت جاری = الف", pg.evaluate("S.dbt.turn && S.dbt.turn.uid==='104'"))
    remain = pg.evaluate("S.dbt.turn.remain")
    check("شمارش معکوس از سقف کم میشود", 50 <= remain <= 59, remain)

    # ۳) تعویض گوینده A→B: تایمر تجمعی هر دو مستقل
    pg.evaluate("roomOnVolume([{uid:105, volume:60}])")
    pg.wait_for_timeout(3100)
    cum_b = pg.evaluate("S.dbt.cum['105']||0")
    cum_a2 = pg.evaluate("S.dbt.cum['104']||0")
    check("تایمر تجمعی ب ≈ ۳ ثانیه", 2 <= cum_b <= 5, cum_b)
    check("الف حین صحبت ب رشد نکرد", cum_a2 <= cum_a + 2, (cum_a, cum_a2))

    # ۴) هشدار ۱۰ ثانیهٔ آخر: باقیمانده دستی به زیر ۱۰ برده میشود و ردیف قرمز میشود
    pg.evaluate("S.dbt.turn.remain=12; roomOnVolume([{uid:104, volume:60}])")
    pg.wait_for_timeout(300)
    check("زیر ۱۰ ثانیه هنوز قرمز نیست", pg.evaluate("!document.querySelector('#dbt-rows .dbt-row.warn')"))
    pg.wait_for_timeout(2500)
    check("در ۱۰ ثانیهٔ آخر رنگ هشدار", pg.evaluate("!!document.querySelector('#dbt-rows .dbt-row.warn')"))

    # ۵) پایان نوبت: یک mute_speaker، بدون حلقه؛ لاگ «سخنران X — …»
    pg.click("#dbt-end"); pg.wait_for_timeout(1200)
    check("دقیقاً یک mute_speaker زده شد", len(muted_calls) == 1, muted_calls)
    check("نوبت بسته شد", pg.evaluate("!S.dbt.turn"))
    log_txt = pg.evaluate("document.getElementById('dbt-log').textContent")
    check("لاگ نوبت تمامشده ثبت شد", "سخنران گویندهٔ الف" in log_txt and "۰:۰" in log_txt, log_txt[:60])

    # ۶) نوبت بعدی از صف دستهای بالا
    pg.click("#dbt-next"); pg.wait_for_timeout(1200)
    check("نوبت بعدی = گویندهٔ ب از صف دست", pg.evaluate("S.dbt.turn && S.dbt.turn.uid==='105'"))

    # ۷) دانلود گزارش سمت کلاینت
    pg.click("#dbt-dl"); pg.wait_for_timeout(400)
    dl = pg.evaluate("window.__dbtLastDownload||''")
    check("فایل گزارش کلاینت با لاگ نوبتها", "سخنران گویندهٔ الف" in dl and "جمع زمان هر گوینده" in dl)

    # ۸) persist سمت سرور — endpoint فقط-افزودنی واقعی (بدون mock)
    body = json.dumps({"channel": "MOCKROOM", "uid": "105", "name": "گویندهٔ ب", "dur_s": 7, "by": "mod"}).encode()
    req = urllib.request.Request(BASE + "/debate/log", data=body, headers={"Content-Type": "application/json"})
    saved = json.loads(urllib.request.urlopen(req, timeout=10).read())
    check("POST /debate/log سمت سرور ذخیره کرد", saved.get("saved") is True, saved)
    lines = json.loads(urllib.request.urlopen(BASE + "/debate/log?channel=MOCKROOM", timeout=10).read()).get("lines", [])
    check("GET /debate/log لاگ ذخیرهشده را برمیگرداند", any(l.get("uid") == "105" and l.get("dur_s") == 7 for l in lines), lines)

    pg.screenshot(path=REPO + "/static/shots/debate-timer-panel.png", full_page=True)

    # ۹) تخلیهٔ کامل در خروج از اتاق (leak صفر)
    pg.evaluate("dbtStopAll()")
    check("dbtStopAll تایمر را کشت و نوبت را صفر کرد",
          pg.evaluate("S.dbt.timer===null && S.dbt.turn===null"))

    check("صفر خطای pageerror", not perr, perr)
    b.close()

with open(REPO + "/tests/debate-test-result.json", "w") as f:
    json.dump({"pass": len(ok), "fail": len(fail), "failed": [x[0] for x in fail]}, f, ensure_ascii=False)
print(f"\nنتیجهٔ زمانسنج مناظره: {len(ok)}/{len(ok)+len(fail)} سبز، {len(fail)} قرمز")
sys.exit(1 if fail else 0)
