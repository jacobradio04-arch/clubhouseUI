#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""تست زندهٔ نهایی: پالتها + اسلایدشو + ویجتهای خانه — اسکرین هر پالت دو viewport + دارک."""
import json, os
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3210"
TOK = json.load(open("/root/reprobe/tok_72931940.json"))
OUT = "/root/clubweb-study/snap16b/ch-web/static/shots/palettes"
os.makedirs(OUT, exist_ok=True)
ev = {}

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
    pg = ctx.new_page()
    tok, uid = TOK["auth_token"], TOK["user_id"]
    pg.goto(BASE, wait_until="domcontentloaded")
    pg.evaluate(f"localStorage.setItem('ch_token','{tok}');localStorage.setItem('ch_uid','{uid}')")
    pg.goto(BASE, wait_until="domcontentloaded")
    pg.wait_for_timeout(10000)
    ev["home_a_mobile"] = pg.evaluate("""() => ({
      palette: document.documentElement.dataset.palette,
      hs_slides: (window.HERO_SLIDES||[]).length,
      hs_rendered: !!document.querySelector('.hs-frame'),
      hs_dots: document.querySelectorAll('.hs-dot').length,
      disc_banner: (document.querySelector('.disc-banner .db-t')||{}).textContent || null,
      rcs_cards: document.querySelectorAll('#rcs-row .lr-card').length,
      rcs_live: document.querySelectorAll('#rcs-row .live-badge').length,
      ev_cards: document.querySelectorAll('#sched-strip .ev-card').length,
      feed_widgets: document.querySelectorAll('#foryou-widget .card-room').length })""")
    print("EV-A:", json.dumps(ev["home_a_mobile"], ensure_ascii=False))
    pg.screenshot(path=f"{OUT}/home-mobile-pal-a-light.png")

    # سوییچ از UI واقعی: تنظیمات ← زبان و ظاهر ← ردیف پالت
    def to_lang():
        g = pg.query_selector("#tb-gear")
        if g: g.click(); pg.wait_for_timeout(1600)
        l = pg.query_selector("#st-lang")
        if l: l.click(); pg.wait_for_timeout(1600)
    to_lang()
    pg.screenshot(path=f"{OUT}/settings-lang-palette-switcher.png")
    for pal in ["b", "c", "a"]:
        row = pg.query_selector(f'.pal-row[data-p="{pal}"]')
        if row: row.click(); pg.wait_for_timeout(600)
        got = pg.evaluate("() => [document.documentElement.dataset.palette, getComputedStyle(document.documentElement).getPropertyValue('--blue').trim()]")
        ev[f"switch_{pal}"] = {"clicked": bool(row), "palette": got[0], "blue": got[1]}
        print(f"EV-{pal}:", json.dumps(ev[f'switch_{pal}'], ensure_ascii=False))
    # دارک هر پالت (سوییچ پوسته در همان صفحه)
    for pal in ["a", "b", "c"]:
        pr = pg.query_selector(f'.pal-row[data-p="{pal}"]')
        if pr: pr.click(); pg.wait_for_timeout(400)
        t = pg.query_selector("#th-dark")
        if t: t.click(); pg.wait_for_timeout(500)
        d = pg.evaluate("() => [document.documentElement.dataset.palette, document.documentElement.dataset.theme, getComputedStyle(document.documentElement).getPropertyValue('--blue').trim()]")
        ev[f"dark_{pal}"] = {"palette": d[0], "theme": d[1], "blue": d[2]}
        print(f"EV-dark-{pal}:", json.dumps(ev[f'dark_{pal}'], ensure_ascii=False))
        pg.goto(BASE, wait_until="domcontentloaded"); pg.wait_for_timeout(8000)
        pg.screenshot(path=f"{OUT}/home-mobile-pal-{pal}-dark.png")
        pg.evaluate("() => document.querySelector('#tb-gear') && document.querySelector('#tb-gear').click()")
        pg.wait_for_timeout(1500)
        pg.evaluate("() => document.querySelector('#st-lang') && document.querySelector('#st-lang').click()")
        pg.wait_for_timeout(1400)

    # لایت: a/b/c در موبایل + سه پالت در دسکتاپ (همان context تا توکن بماند)
    for pal in ["a", "b", "c"]:
        pg.evaluate(f"try{{localStorage.setItem('ch_palette','{pal}');localStorage.setItem('ch_theme','light')}}catch(e){{}}")
        pg.goto(BASE, wait_until="domcontentloaded"); pg.wait_for_timeout(2500)
        pg.evaluate(f"() => {{ if (typeof setPalette === 'function') {{ setPalette('{pal}'); setTheme('light'); }} }}")
        pg.wait_for_timeout(7000)
        pg.screenshot(path=f"{OUT}/home-mobile-pal-{pal}-light.png")
    ev["home_c_mobile"] = pg.evaluate("() => ({palette: document.documentElement.dataset.palette, hs: !!document.querySelector('.hs-frame'), rcs: document.querySelectorAll('#rcs-row .lr-card').length, banner: !!(document.querySelector('.disc-banner'))})")
    print("EV-C:", json.dumps(ev["home_c_mobile"], ensure_ascii=False))
    dsk = ctx.new_page()
    dsk.set_viewport_size({"width": 1280, "height": 900})
    for pal in ["a", "b", "c"]:
        dsk.evaluate(f"() => {{ try{{localStorage.setItem('ch_palette','{pal}');localStorage.setItem('ch_theme','light')}}catch(e){{}} }}")
        dsk.goto(BASE, wait_until="domcontentloaded"); dsk.wait_for_timeout(2000)
        dsk.evaluate(f"() => {{ if (typeof setPalette === 'function') {{ setPalette('{pal}'); setTheme('light'); }} }}")
        dsk.wait_for_timeout(7000)
        dsk.screenshot(path=f"{OUT}/home-desktop-pal-{pal}-light.png")
    ev["desktop_a"] = dsk.evaluate("() => ({palette: document.documentElement.dataset.palette, hs: !!document.querySelector('.hs-frame'), rcs: document.querySelectorAll('#rcs-row .lr-card').length, banner: !!(document.querySelector('.disc-banner'))})")
    print("EV-DESK:", json.dumps(ev["desktop_a"], ensure_ascii=False))
    b.close()

json.dump(ev, open(f"{OUT}/evidence.json", "w"), ensure_ascii=False, indent=1)
print("SAVED")
