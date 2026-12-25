# -*- coding: utf-8 -*-
"""تست زندهٔ شمسیسازی سراسری + دیسکاوری: بنر، ev-card، ویجتها، pageerror، عدم همپوشانی تیتر/عکس."""
import asyncio, os, re, sys, json
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
OUT = "shots"

async def main():
    errs, out = [], {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        for label, w, h in [("mob", 390, 844), ("desk", 1280, 900)]:
            ctx = await b.new_context(viewport={"width": w, "height": h}, locale="fa-IR")
            pg = await ctx.new_page()
            pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            await pg.goto(f"{BASE}/?nc={os.urandom(4).hex()}", wait_until="domcontentloaded")
            await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}')")
            await pg.goto(f"{BASE}/?nc={os.urandom(4).hex()}", wait_until="domcontentloaded")
            await pg.wait_for_timeout(7000)
            r = await pg.evaluate("""(() => {
              const res = { jalali: !!window.Jalali, bustOk: true };
              const b = document.querySelector('.disc-banner');
              if (b) {
                res.banner = { t: b.querySelector('.db-t')?.textContent, s: b.querySelector('.db-s')?.textContent,
                  chevW: getComputedStyle(b.querySelector('.db-chev')).fontWeight };
                const img = b.querySelector('.db-img');
                if (img) {
                  const i = img.getBoundingClientRect();
                  const textRect = (el) => { const rg = document.createRange(); rg.selectNodeContents(el); const rs = rg.getClientRects(); if (!rs.length) return null; return { left: Math.min(...[...rs].map(r => r.left)), right: Math.max(...[...rs].map(r => r.right)), top: Math.min(...[...rs].map(r => r.top)), bottom: Math.max(...[...rs].map(r => r.bottom)) }; };
                  const ov = (a, c) => a && a.right > c.left + 2 && a.left < c.right - 2 && a.top < c.bottom && a.bottom > c.top;
                  res.overlapTitle = ov(textRect(b.querySelector('.db-t')), i); res.overlapSub = ov(textRect(b.querySelector('.db-s')), i);
                }
              }
              res.jalaliProof = { long: window.Jalali.long(new Date()), rel: window.Jalali.rel(Math.floor(Date.now()/1000) - 7200), until: window.Jalali.until(Math.floor(Date.now()/1000) + 90000), dmy: window.Jalali.dmy(new Date()) };
              const ev = document.querySelector('.ev-card');
              if (ev) res.evCard = { sub: ev.querySelector('.ev-sub')?.textContent, date: ev.querySelector('.ev-date')?.textContent };
              const notes = [...document.querySelectorAll('.note, .s, .t')].map(x => x.textContent.trim()).filter(t => /[0-9]\s*(rooms|week)/i.test(t) || /[a-zA-Z]{4,}\s*\/\s*[a-zA-Z]{4,}/.test(t));
              res.engLeak = notes.slice(0, 5);
              res.hasJalaliText = /۱۴۰[۰-۹]/.test(document.body.textContent);
              res.sched = document.getElementById('sched-strip')?.textContent.slice(0, 120);
              return res;
            })""")
            out[label] = r
            # تب چتها: رندر واقعی تاریخ شمسی در DOM (dmTime → Jalali.long)
            try:
                await pg.evaluate("[...document.querySelectorAll('.bottomnav button, .tabbar button, nav button')][3]?.click()")
                await pg.wait_for_timeout(4000)
                out2 = await pg.evaluate("(() => { const t=document.body.textContent; return { jdate: (t.match(/[۰-۹]+ [آ-ی]+ ۱۴۰[۰-۹]/g)||[]).slice(0,4), rel: (t.match(/[۰-۹]+ (دقیقه|ساعت|روز) پیش/g)||[]).slice(0,3) }; })()")
            except Exception as e: out2 = {"err": str(e)[:100]}
            r["jalaliDates"] = out2
            await pg.screenshot(path=f"{OUT}/jalali-{label}.png", full_page=False)
            await ctx.close()
        await b.close()
    out["pageerrors"] = errs
    print(json.dumps(out, ensure_ascii=False, indent=1))
    ok = (not errs) and all(out[k].get("overlapTitle") is False for k in ("mob", "desk")) \
         and all(out[k].get("jalaliDates", {}).get("jdate") for k in ("mob", "desk")) \
         and all(not re.search(r'[0-9] (rooms|week)|rooms / week', json.dumps(out[k].get("banner", {}), ensure_ascii=False), re.I) for k in ("mob", "desk"))
    print("RESULT:", "PASS" if ok else "CHECK")
    sys.exit(0 if ok else 1)

asyncio.run(main())
