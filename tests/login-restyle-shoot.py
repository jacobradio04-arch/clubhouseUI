# تست واقعی صفحهٔ ورود بازطراحی — playwright موبایل 390px، لایت + دارک
import asyncio, json
from playwright.async_api import async_playwright

URL = "http://127.0.0.1:3210/?lgtest=1"
OUT = "/root/clubweb-study/snap16b/ch-web/static/shots"

async def main():
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 390, "height": 844},
                                  is_mobile=True, has_touch=True,
                                  device_scale_factor=2,
                                  user_agent="Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36")
        pg = await ctx.new_page()
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)))
        await pg.goto(URL, wait_until="load", timeout=30000)
        await pg.evaluate("localStorage.removeItem('ch_token'); localStorage.removeItem('ch_uid')")
        await pg.goto(URL, wait_until="load")
        await pg.wait_for_selector("#lg-pane", timeout=10000)
        await pg.wait_for_timeout(600)
        # اندازهٔ فونت محاسبهشدهٔ دکمهٔ اصلی و inputها
        probe = await pg.evaluate("""() => {
          const gs = (sel) => { const el = document.querySelector(sel); return el ? parseFloat(getComputedStyle(el).fontSize) : null; };
          const h = (sel) => { const el = document.querySelector(sel); return el ? Math.round(el.getBoundingClientRect().height) : null; };
          return {
            go: gs('.lg-go'), num: gs('#f-num'), pass: gs('#f-pass'), seg: gs('.lg-seg-btn'),
            goH: getComputedStyle(document.querySelector('.lg-go')).height,
            inH: document.querySelector('#f-num') ? Math.round(document.querySelector('#f-num').getBoundingClientRect().height) : null,
            tsa: getComputedStyle(document.documentElement).webkitTextSizeAdjust || getComputedStyle(document.documentElement).textSizeAdjust,
            inTsa: document.querySelector('#f-num') ? getComputedStyle(document.querySelector('#f-num')).webkitTextSizeAdjust : null,
            overflowX: document.documentElement.scrollWidth <= window.innerWidth,
            segTab2: !!document.getElementById('lg-t-otp'),
          };
        }""")
        print("PROBE:", json.dumps(probe, ensure_ascii=False))
        await pg.screenshot(path=f"{OUT}/login-light.png")
        # تب OTP
        await pg.click("#lg-t-otp")
        await pg.wait_for_timeout(400)
        otp_ok = await pg.evaluate("() => !!document.getElementById('f-otp')")
        await pg.screenshot(path=f"{OUT}/login-otp-tab.png")
        await pg.click("#lg-t-pass")
        # دارک
        await pg.evaluate("document.documentElement.setAttribute('data-theme','dark')")
        await pg.wait_for_timeout(400)
        await pg.screenshot(path=f"{OUT}/login-dark.png")
        # بکاپ لایت (برای مقایسه)
        await pg.evaluate("document.documentElement.setAttribute('data-theme','light')")
        await pg.wait_for_timeout(200)
        print("RESULT:", json.dumps({"probe": probe, "otp_tab_works": otp_ok, "page_errors": errors}, ensure_ascii=False))
        await b.close()

asyncio.run(main())
