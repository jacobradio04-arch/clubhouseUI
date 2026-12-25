#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""اثبات زندهٔ مأموریت ریپلیها:
(۱) صفحهٔ ریپلیهای هاوس پر است (رفع باگ Number() شناسهٔ ۱۹رقمی هاوس — توست «ریپلیای برای این هاوس نبود»)
(۲) تب ریپلیهای clubScreen پر است
(۳) پخش واقعی یک ریپلی پیش میرود (زمان پخش از ۰:۰۰ جلو میرود)
(۴) دانلود ریپلی: نوار پیشرفت فارسی واقعاً پر میشود + لغو کار میکند
شاهد: توکن واقعی از /root/reprobe/tok_1945367026.json (توکن قدیمی هاردکد تستهای قبلی «Invalid token» میداد)."""
import json, subprocess, sys
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3210"
TOK_A = "eaa7b536636f6c588c3c86f869cc35ded672da20"; UID_A = "1945367026"
TOK_B = TOK_A; UID_B = UID_A
DID = "8E5B35D1-7E62-4B75-9C13-3F9B2A5C0D41"
JACOB = "6544646247699490277"
out = {}

def set_auth(pg, tok, uid):
    pg.evaluate(f"localStorage.setItem('ch_token','{tok}');localStorage.setItem('ch_uid','{uid}');localStorage.setItem('ch_did','{DID}')")

with sync_playwright() as p:
    b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    ctx = b.new_context(viewport={"width": 390, "height": 844})
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE)
    set_auth(pg, TOK_A, UID_A)
    pg.goto(BASE)
    pg.wait_for_timeout(4000)

    # ── (۱) replaysScreen: هاوس جیکوب رادیو — تا ظاهر شدن سلکت/کارتها تلاش مجدد ──
    filled1 = False
    for attempt in range(3):
        pg.evaluate("replaysScreen()")
        pg.wait_for_timeout(3000)
        if pg.evaluate("!!document.getElementById('rp-club')"):
            pg.select_option("#rp-club", JACOB)
            pg.wait_for_timeout(4000)
            cards = pg.evaluate("[...document.querySelectorAll('#rp-list .card')].length")
            if cards > 0:
                filled1 = True
                out["replaysScreen_cards"] = cards
                out["replaysScreen_note"] = None
                pg.screenshot(path="static/shots/replay-house-list.png")
                break
    out["replaysScreen_filled"] = filled1
    if not filled1:
        out["replaysScreen_note"] = pg.evaluate("(document.querySelector('#rp-list .note')||{}).textContent || null")

    # ── (۲) clubScreen تب ریپلیها ──
    filled2 = False
    for attempt in range(2):
        pg.evaluate(f"clubScreen('{JACOB}')")
        pg.wait_for_timeout(3500)
        pg.evaluate("[...document.querySelectorAll('.sc-tab')].find(b=>b.dataset.t==='tp-rep').click()")
        pg.wait_for_timeout(4000)
        rep_cards = pg.evaluate("[...document.querySelectorAll('#tp-rep-list .card')].length")
        if rep_cards > 0:
            filled2 = True
            out["clubScreen_replay_cards"] = rep_cards
            pg.screenshot(path="static/shots/replay-club-tab.png")
            break
    out["clubScreen_filled"] = filled2

    # ── (۳)+(۴) پخش واقعی + دانلود — حساب سالم (join_replay_channel تrottleشده روی حساب A) ──
    set_auth(pg, TOK_B, UID_B)
    pg.goto(BASE)
    pg.wait_for_timeout(4000)
    player = False
    for attempt in range(3):
        pg.evaluate("joinReplay({channel:'M4GJ70gW', duration_ms:13294229, topic:'اثبات پخش'})")
        pg.wait_for_timeout(5000)
        player = pg.evaluate("!!document.querySelector('.rp-player')")
        if player: break
        pg.wait_for_timeout(8000)
    out["join_attempts"] = attempt + 1
    out["player_card"] = player
    out["dl_button"] = pg.evaluate("[...document.querySelectorAll('button')].some(b=>b.textContent==='دانلود ریپلی')")
    if player:
        pg.evaluate("document.getElementById('rp-play').click()")
        pg.wait_for_timeout(8000)
        t1 = pg.evaluate("document.getElementById('rp-cur').textContent")
        out["playback_time"] = t1
        out["playing"] = t1 not in ("", "۰:۰۰", None)
        pg.screenshot(path="static/shots/replay-playing.png")
        # دانلود: شروع → پیشرفت واقعی → لغو
        pg.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='دانلود ریپلی').click()")
        pg.wait_for_timeout(9000)
        dl_txt = pg.evaluate("(document.getElementById('rp-dl-txt')||{}).textContent || null")
        dl_w = pg.evaluate("parseFloat((document.getElementById('rp-dl-bar')||{style:{}}).style.width) || 0")
        out["download_progress_text"] = dl_txt
        out["download_bar_width"] = dl_w
        out["download_progressing"] = bool(dl_txt) and dl_w > 0
        pg.screenshot(path="static/shots/replay-download-progress.png")
        pg.evaluate("[...document.querySelectorAll('button')].find(b=>b.textContent==='لغو دانلود').click()")
        pg.wait_for_timeout(2000)
        out["download_cancelled"] = pg.evaluate("[...document.querySelectorAll('button')].some(b=>b.textContent==='دانلود ریپلی')")
    out["page_errors"] = errs
    ctx.close(); b.close()

print(json.dumps(out, ensure_ascii=False, indent=1))
ok = out.get("replaysScreen_filled") and out.get("clubScreen_filled") and out.get("player_card") and out.get("playing") and out.get("download_progressing") and out.get("download_cancelled") and not errs
print("نتیجهٔ نهایی:", "سبز" if ok else "قرمز")
sys.exit(0 if ok else 1)
