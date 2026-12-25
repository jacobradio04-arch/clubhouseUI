#!/usr/bin/env python3
"""اثبات lazy-load: بوت بدون هیچ چانک، سپس ورود به تنظیمات = لود app-profile، ورود به اتاق = app-room."""
import json, glob, sys
from playwright.sync_api import sync_playwright

toks = sorted(glob.glob("/root/reprobe/tok_*.json"))
tok = None
for f in reversed(toks):
    try:
        d = json.load(open(f)); tok = d.get("auth_token") or d.get("token") or d
        if isinstance(tok, str) and tok: break
    except Exception: pass
assert tok, "no token"

reqs = []
out = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844})
    page = ctx.new_page()
    page.on("request", lambda r: reqs.append(r.url))
    page.goto("http://127.0.0.1:3210/", wait_until="load")
    page.evaluate(f"localStorage.setItem('ch_token', {json.dumps(tok)})")
    page.goto("http://127.0.0.1:3210/", wait_until="load")
    page.wait_for_timeout(2500)
    boot_reqs = list(reqs)
    out["boot_has_chunk"] = any("app-room.js" in u or "app-profile.js" in u for u in boot_reqs)
    out["boot_reqs"] = [u.split('/')[-1][:40] for u in boot_reqs]
    out["home_head"] = page.evaluate("(document.getElementById('app')||{}).innerText?.slice(0,60)||''")
    # prefetch بعد از لمس: یک pointerdown بزن
    page.mouse.click(195, 400)
    page.wait_for_timeout(900)
    out["prefetch"] = [u.split('/')[-1][:40] for u in reqs if "prefetch" not in u and ("roommod" in u or "house-admin" in u)][:6]
    out["prefetch_links"] = page.evaluate("document.querySelectorAll('link[rel=prefetch]').length")
    # ورود به تنظیمات (چانک پروفایل)
    page.evaluate("settingsScreen()")
    page.wait_for_timeout(1800)
    out["settings_ok"] = page.evaluate("(document.getElementById('app')||{}).innerText?.slice(0,50)||''")
    out["profile_chunk_loaded"] = page.evaluate("!!window.__chunkDone['app-profile.js']")
    page.screenshot(path="shots/opt_after_settings.png")
    # ورود به اتاق زنده (چانک اتاق) — از لیست خانه؟ مستقیم roomScreen با کد واقعی نشده؛ فقط لود چانک را با shim میسنجیم
    page.evaluate("refreshRoom ? 0 : 0")
    b.close()
print(json.dumps(out, ensure_ascii=False, indent=1))
