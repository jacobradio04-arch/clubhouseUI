import json, time, os
from playwright.sync_api import sync_playwright

TOK = open("/tmp/ch_agent_token").read().strip()
OUT = "shots/af"

def run():
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")

        # ── سناریو ۱: دامنهٔ اصلی زنده → هیچ سوییچی
        pg = ctx.new_page()
        pg.goto("https://clubweb.cv/", wait_until="domcontentloaded", timeout=30000)
        try: pg.add_style_tag(content="*{animation:none!important;transition:none!important}")
        except Exception: pass
        time.sleep(3)
        pg.add_style_tag(content="*{animation:none!important;transition:none!important}"); pg.screenshot(timeout=8000, path=f"{OUT}/s1-primary-healthy.png")
        print("S1 origin:", pg.url, "| af_tried:", pg.evaluate("sessionStorage.getItem('ch_af_tried')"))

        # ── سناریو ۲: قطع دامنهٔ اصلی → انتقال خودکار به mirror
        pg2 = ctx.new_page()
        def block_main(route):
            u = route.request.url
            if u.startswith("https://clubweb.cv/af/health"):
                return route.abort()
            return route.continue_()
        pg2.route("**/af/health*", block_main)
        pg2.goto("https://clubweb.cv/?sim=maindown", wait_until="domcontentloaded", timeout=30000)
        try: pg.add_style_tag(content="*{animation:none!important;transition:none!important}")
        except Exception: pass
        try:
            pg2.wait_for_url("**mirror.clubweb.cv**", timeout=15000)
            print("S2 redirected to:", pg2.url)
            time.sleep(4)
            pg2.screenshot(timeout=8000, path=f"{OUT}/s2-failover-to-mirror.png")
            print("S2 final:", pg2.url)
        except Exception as e:
            pg2.screenshot(timeout=8000, path=f"{OUT}/s2-FAIL.png")
            print("S2 FAIL:", e, "url:", pg2.url)

        # ── سناریو ۳: قطع همزمان اصلی و mirror → تهران
        pg3 = ctx.new_page()
        def block_all(route):
            u = route.request.url
            if "/af/health" in u and "188.213.198.222" not in u:
                return route.abort()
            return route.continue_()
        pg3.route("**/af/health*", block_all)
        pg3.goto("https://mirror.clubweb.cv/?sim=bothdown", wait_until="domcontentloaded", timeout=30000)
        try: pg.add_style_tag(content="*{animation:none!important;transition:none!important}")
        except Exception: pass
        try:
            pg3.wait_for_url("**188.213.198.222:3210**", timeout=20000)
            print("S3 redirected to:", pg3.url)
            time.sleep(4)
            pg3.screenshot(timeout=8000, path=f"{OUT}/s3-failover-to-tehran.png")
            print("S3 final:", pg3.url, "| title:", pg3.title())
        except Exception as e:
            pg3.screenshot(timeout=8000, path=f"{OUT}/s3-FAIL.png")
            print("S3 FAIL:", e, "url:", pg3.url)

        # ── سناریو ۴: رابط دستی «دامنهٔ پشتیبان» در تنظیمات
        pg4 = ctx.new_page()
        pg4.goto("https://mirror.clubweb.cv/", wait_until="domcontentloaded", timeout=30000)
        try: pg.add_style_tag(content="*{animation:none!important;transition:none!important}")
        except Exception: pass
        pg4.evaluate("t => localStorage.setItem('ch_token', t)", TOK)
        pg4.reload(wait_until="domcontentloaded")
        time.sleep(4)
        # ورود به تنظیمات: دکمهٔ gear در topbar یا منوی آواتار
        for sel in ["#tb-gear", "#tb-settings", ".top-acts [data-a='settings']"]:
            el = pg4.query_selector(sel)
            if el:
                el.click(); break
        else:
            pg4.evaluate("() => { if (typeof settingsScreen==='function') settingsScreen(); }")
        time.sleep(2)
        pg4.screenshot(timeout=8000, path=f"{OUT}/s4-settings-root.png")
        pg4.evaluate("() => { if (typeof langScreen==='function') langScreen(); }")
        time.sleep(3)
        pg4.screenshot(timeout=8000, path=f"{OUT}/s4-domains-sheet.png")
        rows = pg4.evaluate("() => Array.from(document.querySelectorAll('#af-group .set-row')).map(r=>r.innerText.replace(/\\n/g,' | '))")
        print("S4 af-group rows:", json.dumps(rows, ensure_ascii=False))
        b.close()

run()
