# -*- coding: utf-8 -*-
"""اثبات شفافسازی حالت بارگذاری با تأخیر شبکهٔ واقعی (route interception):
۱) اسکلتون + نشانی «بارگذاری…»  ۲) تایماوت ۱۰ ثانیه → «موقتاً در دسترس نیست — تلاش دوباره»
۳) نشانی/تایماوت داخل مودال کامنتها  ۴) نشانی روی صفحهٔ دوستان."""
import asyncio
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"

async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path=EXE, headless=True)
        pg = await br.new_page(viewport={"width": 390, "height": 780})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script(f"""
          localStorage.setItem('ch_token', '{TOK}');
          localStorage.setItem('ch_uid', '{UID}');
        """)
        delay = {"ep": None, "ms": 0}  # مسیر فعال تأخیر
        async def route_handler(route):
            u = route.request.url
            if delay["ep"] and delay["ep"] in u:
                await asyncio.sleep(delay["ms"])
            await route.continue_()
        await pg.route("**/api/*", route_handler)

        # (۱) فید با تأخیر شبکهٔ ۳ ثانیه (رفرش بخشی): نشانی «بارگذاری…» بالای اسکلتها
        await pg.goto(f"{BASE}/index.html")
        await pg.wait_for_timeout(2000)
        delay["ep"], delay["ms"] = "get_feed_v3", 3.0
        await pg.evaluate("setTimeout(() => window._homeRefreshFeed(), 0);")
        await pg.wait_for_selector("#feed .load-hint", timeout=8000)
        hint = (await pg.inner_text("#feed .load-hint")).strip()
        n_skel = await pg.eval_on_selector_all("#feed .skel", "els => els.length")
        await pg.eval_on_selector("#feed", "el => el.scrollIntoView({block: 'center'})")
        await pg.screenshot(path="shots/load_hint_feed.png")
        print("FEED_HINT:", repr(hint), "| skel cards:", n_skel)
        anim = await pg.eval_on_selector("#feed .load-hint", "el => getComputedStyle(el).animationName")
        print("PULSE_ANIM:", anim)
        await pg.wait_for_selector("#feed .load-hint", state="detached", timeout=8000)
        print("HINT_CLEARED: بله — بعد از رسیدن پاسخ حذف شد")
        delay["ep"], delay["ms"] = None, 0

        # (۲) تایماوت: پاسخ بعد از ۱۲ ثانیه → اسکلت بیپایان ممنوع، بعد از ۱۰ ثانیه حالت خطا
        delay["ep"], delay["ms"] = "get_feed_v3", 12.0
        await pg.evaluate("setTimeout(() => window._homeRefreshFeed(), 0);")
        await pg.wait_for_selector(".load-fail", timeout=12000)
        fail_txt = (await pg.inner_text(".load-fail .lf-t")).strip()
        has_retry = await pg.eval_on_selector(".load-fail .load-retry", "el => !!el")
        await pg.screenshot(path="shots/load_timeout_feed.png")
        print("TIMEOUT:", repr(fail_txt), "| retry btn:", has_retry)
        delay["ep"], delay["ms"] = "get_feed_v3", 1.0
        await pg.click(".load-fail .load-retry")
        await pg.wait_for_function("!document.querySelector('.load-fail') && !document.querySelector('#feed .load-hint')", timeout=15000)
        print("RETRY: کار کرد — فید دوباره رندر شد")
        delay["ep"], delay["ms"] = None, 0

        # (۳) مودال کامنتها: نشانی داخل مودال + تایماوت داخل مودال
        delay["ep"], delay["ms"] = "get_channel_messages", 2.0
        await pg.evaluate("S.roomCode = 'demo-room'; chatSheet();")
        await pg.wait_for_selector(".chat-sheet #msgs .load-hint", timeout=8000)
        m_hint = (await pg.inner_text(".chat-sheet #msgs .load-hint")).strip()
        await pg.screenshot(path="shots/load_hint_comments.png")
        print("MODAL_HINT:", repr(m_hint))
        await pg.wait_for_selector(".chat-sheet #msgs .load-hint", state="detached", timeout=8000)
        print("MODAL_HINT_CLEARED: بله")
        await pg.evaluate("document.querySelector('.sheet-bg').click();")
        delay["ep"], delay["ms"] = "get_channel_messages", 12.0
        await pg.evaluate("chatSheet();")
        await pg.wait_for_selector(".chat-sheet .load-fail", timeout=14000)
        m_fail = (await pg.inner_text(".chat-sheet .load-fail .lf-t")).strip()
        await pg.screenshot(path="shots/load_timeout_comments.png")
        print("MODAL_TIMEOUT:", repr(m_fail))
        await pg.evaluate("document.querySelector('.sheet-bg').click();")
        delay["ep"], delay["ms"] = None, 0

        # (۴) صفحهٔ دوستان: نشانی روی اسکلتون صفحهٔ کامل
        delay["ep"], delay["ms"] = "get_suggested_follows_all", 1.5
        await pg.evaluate("setTimeout(() => friendsScreen(), 0);")
        await pg.wait_for_selector(".page .load-hint", timeout=8000)
        f_hint = (await pg.inner_text(".page .load-hint")).strip()
        await pg.screenshot(path="shots/load_hint_friends.png")
        print("FRIENDS_HINT:", repr(f_hint))

        print("PAGEERRORS:", errs if errs else "هیچ")
        await br.close()

asyncio.run(main())
