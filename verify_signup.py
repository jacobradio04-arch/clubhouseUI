# اثبات هدلس جریان ثبتنام وباپ: پاسخ «اکانت تازه» استاب میشود و فرم + کاملسازی + ورود به اپ چک میشود
import asyncio, json, time
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
PN = "+15550107777"
CODE = "654321"

async def main():
    res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 390, "height": 844})
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)))

        sent_bodies = []
        async def handler(route):
            req = route.request
            if "complete_phone_number_auth" in req.url:
                body = req.post_data or ""
                sent_bodies.append(body)
                if "name_on_signup" in body:
                    try: j = json.loads(body)
                    except Exception: j = {}
                    if j.get("username") == "takenname":
                        await route.fulfill(json={"success": False, "error_message": "This username is already taken."})
                    else:
                        await route.fulfill(json={"success": True, "auth_token": "STUB_TOKEN_xyz",
                                                  "user_profile": {"user_id": 999001, "name": j.get("name_on_signup", "")}})
                elif "000000" in body:
                    # کد غلط برای اکانت موجود: مسیر قدیمی (is_verified:false) باید در فرم ورود بماند
                    await route.fulfill(json={"success": True, "is_verified": False, "number_of_attempts_remaining": 4})
                else:
                    # شمارهٔ تازه: بدون توکن + نشانگر signup
                    await route.fulfill(json={"success": False, "error_message": "name_on_signup is required.",
                                              "is_new_user": True})
            elif "start_phone_number_auth" in req.url:
                await route.fulfill(json={"success": True, "is_blocked": False, "num_digits": 6})
            else:
                await route.continue_()

        await pg.route("**/api/*", handler)
        await pg.goto(BASE, wait_until="domcontentloaded")
        await pg.evaluate("localStorage.clear()")
        await pg.reload(wait_until="domcontentloaded")
        await pg.wait_for_timeout(1200)

        # ورود با کد پیامکی
        await pg.get_by_text("ورود با کد پیامکی").first.click()
        await pg.fill("#o-phone", PN)
        await pg.click("#o-go")
        await pg.wait_for_timeout(400)
        res["otp2_open"] = await pg.locator("#o-code").count() == 1

        # ۱) کد غلط: نباید فرم ثبتنام باز شود
        await pg.fill("#o-code", "000000")
        await pg.click("#o-go2")
        await pg.wait_for_timeout(500)
        res["wrong_code_no_signup_form"] = await pg.locator("#s-name").count() == 0

        # مسیر OTP از اول (wrong-code به صفحهٔ ورود برگشت)
        await pg.get_by_text("ورود با کد پیامکی").first.click()
        await pg.fill("#o-phone", PN)
        await pg.click("#o-go")
        await pg.wait_for_timeout(400)

        # ۲) شمارهٔ تازه: فرم ثبتنام باز میشود
        await pg.fill("#o-code", CODE)
        await pg.click("#o-go2")
        await pg.wait_for_timeout(600)
        res["signup_form_shown"] = await pg.locator("#s-name").count() == 1
        await pg.screenshot(path="shots/signup-form.png")

        # ۳) اعتبارسنجی سمت کلاینت: یوزرنیم فارسی رد شود
        await pg.fill("#s-name", "کاربر آزمایشی")
        await pg.fill("#s-user", "یوزرنیم فارسی")
        await pg.click("#s-go")
        await pg.wait_for_timeout(300)
        res["client_username_reject"] = await pg.locator("#s-name").count() == 1

        # ۴) یوزرنیم تکراری: پیام فارسی صادقانه
        await pg.fill("#s-user", "takenname")
        await pg.click("#s-go")
        await pg.wait_for_timeout(700)
        res["dup_username_kept_form"] = await pg.locator("#s-name").count() == 1
        res["dup_username_toast_fa"] = "یوزرنیم قبلاً گرفته شده" in (await pg.locator(".toast").last.text_content() or "")
        await pg.screenshot(path="shots/signup-dup-toast.png")

        # ۵) کاملسازی درست: توکن + ورود به خانه
        await pg.fill("#s-user", "newwebuser")
        await pg.fill("#s-photo", "https://example.com/a.jpg")
        await pg.click("#s-go")
        await pg.wait_for_timeout(900)
        res["token_saved"] = await pg.evaluate("localStorage.getItem('ch_token')") == "STUB_TOKEN_xyz"
        res["entered_home"] = await pg.evaluate("typeof S !== 'undefined' && !!document.querySelector('.page')")
        res["page_errors"] = errors
        last = json.loads(sent_bodies[-1]) if sent_bodies and sent_bodies[-1].startswith("{") else {}
        res["last_complete_body_keys"] = sorted(last.keys())
        res["has_name_on_signup_username_photo"] = all(k in last for k in ("name_on_signup", "username", "photo_url"))
        print(json.dumps(res, ensure_ascii=False, indent=1))
        await b.close()

asyncio.run(main())
