# اثبات دو فیکس: (۱) خانهٔ 503 → حالت صادقانه + تلاش مجدد (توکن میماند) (۲) ردیف توکن نشست با کپی
import asyncio, json, sys
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
TOK = "proof-token-abcdef1234567890xyz"

async def main():
    ev = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 390, "height": 844},
                                  permissions=["clipboard-read", "clipboard-write"])
        page = await ctx.new_page()
        async def stub503(route):
            await route.fulfill(status=503, content_type="text/html", body="Application temporarily unavailable")
        await page.route("**/api/**", stub503)
        await page.goto(BASE)
        await page.evaluate(f"localStorage.setItem('ch_token','{TOK}'); localStorage.setItem('ch_uid','123')")
        await page.goto(BASE + "/?nocache=1")
        await page.wait_for_timeout(3000)
        # (۱) صفحهٔ خانه نباید سفید/خالی باشد — پیام صادقانه + تلاش مجدد + اسکلتون
        ev["home_title"] = await page.title()
        body_txt = await page.inner_text("body")
        ev["honest_msg"] = "سرور کلابهاوس موقتاً پاسخ نمیدهد" in body_txt
        ev["retry_btn"] = await page.locator(".load-retry").count()
        ev["skeletons"] = await page.locator(".skel").count()
        ev["empty_hall_shown"] = "سالن خالی است" in body_txt
        ev["token_kept"] = await page.evaluate("localStorage.getItem('ch_token')") == TOK
        # تلاش مجدد → اسکلتون/حالت بارگذاری
        rb = page.locator(".load-retry").first
        if await rb.count():
            await rb.click()
            await page.wait_for_timeout(600)
            ev["retry_shows_loading"] = (await page.locator(".load-hint, .skel").count()) > 0
        await page.screenshot(path="shots/tokenfix-home-503.png")
        # (۲) منو آواتار → ردیف توکن نشست → شیت ماسک/نمایش/کپی
        av = page.locator("#top-av")
        ev["avatar_present"] = await av.count() > 0
        if ev["avatar_present"]:
            await av.click()
            await page.wait_for_timeout(600)
            tok_row = page.locator("#am-token")
            ev["token_row"] = await tok_row.count()
            await tok_row.click()
            await page.wait_for_timeout(600)
            ev["warning_text"] = "توکن مثل رمز است — به کسی نده" in (await page.inner_text(".modal.tok-modal"))
            vis = await page.inner_text("#tok-val")
            ev["masked_default"] = "••••••••" in vis and TOK not in vis
            await page.locator(".modal.tok-modal button", has_text="نمایش توکن").click()
            await page.wait_for_timeout(300)
            vis2 = await page.inner_text("#tok-val")
            ev["show_full"] = TOK in vis2
            ev["toggle_label"] = await page.locator(".modal.tok-modal button", has_text="مخفی کن").count() > 0
            await page.locator(".modal.tok-modal button", has_text="کپی توکن").click()
            await page.wait_for_timeout(600)
            ev["clipboard"] = await page.evaluate("navigator.clipboard.readText()")
            ev["copy_ok"] = ev["clipboard"] == TOK
            await page.screenshot(path="shots/tokenfix-sheet.png")
        await b.close()
    print(json.dumps(ev, ensure_ascii=False, indent=1))
    need = ["honest_msg", "retry_btn", "token_kept", "token_row", "warning_text", "masked_default", "show_full", "copy_ok"]
    fails = [k for k in need if not ev.get(k)]
    print("RESULT:", "ALL-GREEN" if not fails else "FAIL:" + ",".join(fails))

asyncio.run(main())
