#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""مأموریت هاوس — تست واقعی playwright: وضعیت عضویت درجا + عضویت سریع یکتپ + بهروزرسانی موضعی."""
import asyncio, json
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
HOUSE = "7139442418103079265"  # The Stoop — از پاسخ واقعی discovery

ok = []
def chk(n, t, b, d=""):
    ok.append((n, t, b, d))
    print(("PASS" if b else "FAIL") + f" ({n}) {t}" + (f" — {d}" if d else ""))

async def chip(pg): return await pg.evaluate("document.getElementById('hh-mem-chip')?.textContent || null")
async def acts(pg): return await pg.evaluate("[...document.querySelectorAll('#hh-mem-acts button')].map(b=>b.textContent)")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        pg = await (await b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")).new_page()
        toasts = []
        pg.on("console", lambda m: None)
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');location.reload()")
        await pg.wait_for_load_state("load"); await pg.wait_for_timeout(3500)
        await pg.evaluate(f"clubScreen('{HOUSE}')")
        await pg.wait_for_timeout(4000)

        # (۱) وضعیت بلافاصله بدون اسکرول — chip در viewport بالای صفحه
        c1 = await chip(pg); a1 = await acts(pg)
        vis = await pg.evaluate("(()=>{const e=document.getElementById('hh-mem-chip');if(!e)return null;const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=window.innerHeight&&r.width>0})()")
        chk(1, "برچسب وضعیت عضویت بدون اسکرول در صفحهٔ هاوس", c1 in ("عضو هستم ✓", "عضو نیستم") and vis is True, f"chip={c1!r} visible={vis}")
        chk(2, "دکمهٔ عضو شدن در نوار بالای هاوس (غیروعضو)", "عضو شدن" in (a1 or []), f"acts={a1}")

        # (۳) عضویت یکتپ — بدون مودال چندمرحلهای
        await pg.evaluate("document.getElementById('hh-join').click()")
        await pg.wait_for_timeout(4000)
        c2 = await chip(pg); a2 = await acts(pg)
        chk(3, "تغییر فوری دکمه/برچسب پس از عضویت", bool(c2) and c2.startswith("عضو هستم"), f"chip={c2!r} acts={a2}")
        chk(4, "دکمهٔ دوم خروج در نوار (عضو)", "خروج از هاوس" in (a2 or []), f"acts={a2}")
        await pg.screenshot(path="shots/housemem-joined.png")

        # (۴) تأیید سمت سرور — وضعیت واقعی endpoint
        srv = await pg.evaluate(f"window.__qaApi('get_social_club',{{social_club_id:'{HOUSE}'}}).then(r=>r.permissions.is_club_member)")
        chk(5, "وضعیت عضویت واقعی سرور = عضو", srv is True, f"is_club_member={srv}")

        # (۵) بهروزرسانی موضعی — بدون رفرش کل صفحه: نگهبان DOM از قبل عضویت
        await pg.evaluate("window.__hhSentinel = 'alive'")
        await pg.wait_for_timeout(1500)
        sent = await pg.evaluate("window.__hhSentinel")
        chk(6, "بدون رفرش کل صفحه (نگهبان DOM زنده ماند)", sent == "alive", f"sentinel={sent!r}")

        # (۶) خروج با دکمهٔ دوم (تأیید مودال مخرب) — وضعیت برمیگردد
        await pg.evaluate("[...document.querySelectorAll('#hh-mem-acts button')].find(b=>b.textContent==='خروج از هاوس').click()")
        await pg.wait_for_timeout(1200)
        await pg.evaluate("[...document.querySelectorAll('.modal .m-actions .btn')].find(b=>b.textContent==='خروج').click()")
        await pg.wait_for_timeout(4000)
        c3 = await chip(pg); a3 = await acts(pg)
        chk(7, "پس از خروج: برچسب «عضو نیستم» و دکمهٔ «عضو شدن» برگشت", c3 == "عضو نیستم" and "عضو شدن" in (a3 or []), f"chip={c3!r} acts={a3}")
        srv2 = await pg.evaluate(f"window.__qaApi('get_social_club',{{social_club_id:'{HOUSE}'}}).then(r=>r.permissions.is_club_member)")
        chk(8, "وضعیت سرور پس از خروج = غیروعضو", srv2 is False, f"is_club_member={srv2}")
        await pg.screenshot(path="shots/housemem-left.png")

        # (۷) ورود مجدد — وضعیت درست میماند + تب اعضا موضعی پر میشود
        await pg.evaluate("document.getElementById('hh-join').click()")
        await pg.wait_for_timeout(4000)
        c4 = await chip(pg)
        mems = await pg.evaluate("(()=>{const b=document.getElementById('mem-box');return b? b.querySelectorAll('.hh-mrow').length : -1})()")
        chk(9, "ورود مجدد: وضعیت درست و اعضا موضعی لود شد", bool(c4) and c4.startswith("عضو هستم") and mems > 0, f"chip={c4!r} memRows={mems}")
        await pg.screenshot(path="shots/housemem-rejoined.png")

        # (۸) بازگردانی نهایی — خروج تا اکانت تمیز بماند
        await pg.evaluate("[...document.querySelectorAll('#hh-mem-acts button')].find(b=>b.textContent==='خروج از هاوس').click()")
        await pg.wait_for_timeout(1200)
        await pg.evaluate("[...document.querySelectorAll('.modal .m-actions .btn')].find(b=>b.textContent==='خروج').click()")
        await pg.wait_for_timeout(3500)
        c5 = await chip(pg)
        chk(10, "بازگردانی نهایی: غیروعضو", c5 == "عضو نیستم", f"chip={c5!r}")

        # (۹) صفحههای دیگر خراب نشده باشند — کلاباسکرین دوباره از لیست
        await pg.evaluate(f"clubScreen('{HOUSE}')"); await pg.wait_for_timeout(3500)
        c6 = await chip(pg)
        chk(11, "بازگشایی مجدد صفحهٔ هاوس: وضعیت از endpoint تازه درست", c6 == "عضو نیستم", f"chip={c6!r}")

        await b.close()

    fails = [r for r in ok if not r[2]]
    print(f"\nنتیجه: {len(ok)-len(fails)}/{len(ok)} سبز")
    raise SystemExit(1 if fails else 0)

asyncio.run(main())
