import asyncio, json
from playwright.async_api import async_playwright

TOK = open("/tmp/ch_agent_token").read().strip()

async def main():
    out = {}
    async with async_playwright() as pw:
        b = await pw.chromium.launch()
        ctx = await b.new_context(viewport={"width": 390, "height": 844})
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:3210/")
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','1945367026');localStorage.removeItem('ch_room');")
        # home-2: ویجت زمانبندی
        await pg.reload(); await pg.wait_for_timeout(4000)
        sched = await pg.evaluate("() => { const b=document.getElementById('sched-strip'); return b ? b.innerText.replace(/\\n/g,' | ') : '(بدون ویجت)'; }")
        out["home-2 sched"] = sched
        # prof-1b: شبیهسازی شکست get_profile (۴۲۹) — route intercept
        async def block_profile(route):
            await route.fulfill(status=200, content_type="application/json",
                body=json.dumps({"success": False, "error_message": "سرور کلابهاوس این اکانت را موقتاً محدود کرده (۴۲۹) — چند دقیقه دیگر دوباره امتحان کن"}))
        await pg.route("**/api/get_profile", block_profile)
        await pg.evaluate("profileScreen(1945367026)")
        await pg.wait_for_timeout(1500)
        out["prof-1b fail-state"] = await pg.evaluate("""() => ({
            note: (document.querySelector('.page .note')||{}).textContent || '',
            retry: !!document.getElementById('pf-retry'),
            followBtn: !!document.getElementById('pf-follow'),
            accSet: !!document.getElementById('acc-set'),
        })""")
        # تلاش دوباره با پاسخ واقعی: رفرش کامل (کش سمت کلاینت get_profile شکست اول را نگه میدارد)
        await pg.unroute("**/api/get_profile")
        await pg.reload(); await pg.wait_for_timeout(3000)
        await pg.evaluate("profileScreen(1945367026)")
        await pg.wait_for_timeout(3500)
        out["prof-1b retry-real"] = await pg.evaluate("""() => ({
            name: (document.querySelector('.page .t')||{}).textContent || '',
            followBtn: !!document.getElementById('pf-follow'),
            accSet: !!document.getElementById('acc-set'),
            note: (document.querySelector('.page .note')||{}).textContent || '',
        })""")
        await pg.screenshot(path="qa-tour/prof1b-home2-fixed.png")
        out["pageerrors"] = errs
        await b.close()
    print(json.dumps(out, ensure_ascii=False, indent=1))

asyncio.run(main())
