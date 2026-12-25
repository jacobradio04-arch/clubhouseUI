#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""اثبات زندهٔ فاز ۱ سرویس AI — زیرنویس ریپلی (پنل جمعشدنی):
(۱) پنل «زیرنویس ریپلی» روی یک ریپلی واقعی بلند (M4GJ70gW — پیشنمایش ۵ دقیقهٔ اول کششده) رندر میشود
(۲) خطهای متن با نام گوینده و زمان فارسی + بخش «چگونه کار میکند»
(۳) کلیک روی خط → پرش پخش به همان لحظه (currentTime واقعاً تغییر میکند)
(۴) ریپلی دوم متفاوت (کوتاه MKB9Od4e) هم مسیر تولید دارد — صف مشترک، پیام صادقانه
شاهد: توکن واقعی از /root/reprobe/tok_1945367026.json."""
import json
import sys
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3210"
DID = "8E5B35D1-7E62-4B75-9C13-3F9B2A5C0D41"
LONG, SHORT = "M4GJ70gW", "MKB9Od4e"
tok = json.load(open("/root/reprobe/tok_1945367026.json"))
TOK, UID = tok["auth_token"], str(tok["user_id"])
out = {}
ok = True

with sync_playwright() as p:
    b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    ctx = b.new_context(viewport={"width": 390, "height": 844})
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE)
    pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.setItem('ch_did','{DID}')")
    pg.goto(BASE)
    pg.wait_for_timeout(3500)

    # ── ریپلی بلند M4GJ70gW ──
    pg.evaluate(f"joinReplay({{channel:'{LONG}'}})")
    pg.wait_for_timeout(4500)
    out["panel_btn_long"] = pg.evaluate("!!document.getElementById('rp-stt-toggle')")
    if not out["panel_btn_long"]:
        ok = False
    pg.evaluate("document.getElementById('rp-stt-toggle').click()")
    pg.wait_for_timeout(3500)
    pg.evaluate("document.getElementById('rp-stt-toggle').click()")
    pg.wait_for_timeout(1500)
    pg.evaluate("document.getElementById('rp-stt-toggle').click()")
    pg.wait_for_timeout(3500)
    out["panel_msg_long"] = pg.evaluate("(document.getElementById('rp-stt-msg')||{}).textContent||''")
    out["panel_lines_long"] = pg.evaluate("[...document.querySelectorAll('.rp-stt-ln')].map(e=>e.textContent.slice(0,60))")
    out["panel_preview_full_btn"] = pg.evaluate("(()=>{const b=document.getElementById('rp-stt-full');return b? b.style.display!=='none' && b.textContent : null})()")
    # بخش چگونه کار میکند
    out["how_btn"] = pg.evaluate("!!document.getElementById('rp-stt-how')")
    pg.evaluate("document.getElementById('rp-stt-how').click()")
    pg.wait_for_timeout(300)
    out["how_text_shown"] = pg.evaluate("(document.getElementById('rp-stt-howbox')||{}).textContent||''" ).__len__() > 50
    pg.screenshot(path="static/shots/stt-panel-long.png")

    # ── پرش به لحظه: کلیک روی یک خط → currentTime عوض میشود ──
    t0 = pg.evaluate("(window._rpProbeAudio = (window._rpProbeAudio || (typeof S !== 'undefined' && S._replayAudio))) , S._replayAudio ? S._replayAudio.currentTime : -1")
    clicked = pg.evaluate("""(() => {
      const ln = document.querySelector('.rp-stt-ln');
      if (!ln) return null;
      ln.click();
      return Number(ln.dataset.start);
    })()""")
    pg.wait_for_timeout(1200)
    t1 = pg.evaluate("S._replayAudio ? S._replayAudio.currentTime : -1")
    out["jump_from"] = t0, out.get("t0") and None
    out["jump_clicked_start_ms"] = clicked
    out["jump_time_before"] = t0
    out["jump_time_after"] = t1
    out["jump_ok"] = bool(clicked) and t1 > 0 and abs(t1 - clicked / 1000) < 8
    if not out["jump_ok"]:
        ok = False
    pg.screenshot(path="static/shots/stt-jump.png")

    # ── ریپلی دوم متفاوت (کوتاه) — همان مسیر صف/کش ──
    pg.evaluate(f"joinReplay({{channel:'{SHORT}'}})")
    pg.wait_for_timeout(4500)
    out["panel_btn_short"] = pg.evaluate("!!document.getElementById('rp-stt-toggle')")
    if not out["panel_btn_short"]:
        ok = False
    pg.evaluate("document.getElementById('rp-stt-toggle').click()")
    pg.wait_for_timeout(3000)
    pg.evaluate("document.getElementById('rp-stt-toggle').click()")
    pg.wait_for_timeout(1500)
    pg.evaluate("document.getElementById('rp-stt-toggle').click()")
    pg.wait_for_timeout(3000)
    out["panel_msg_short"] = pg.evaluate("(document.getElementById('rp-stt-msg')||{}).textContent||''")
    out["panel_lines_short"] = pg.evaluate("[...document.querySelectorAll('.rp-stt-ln')].length")
    pg.screenshot(path="static/shots/stt-panel-short.png")

    out["pageerrors"] = errs
    if errs:
        ok = False
    b.close()

print(json.dumps(out, ensure_ascii=False, indent=1))
sys.exit(0 if ok else 1)
