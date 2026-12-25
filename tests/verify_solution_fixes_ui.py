import asyncio, json, os, glob
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
EXE = (glob.glob("/root/.cache/ms-playwright/chromium-*/chrome-linux64/chrome") or glob.glob("/root/.cache/ms-playwright/chromium-*/chrome-linux/chrome"))[0]

async def main():
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        # ── (۳) error-injection: پاسخ ۵۰۳ با هدر X-CH-Error-Class و بدنهٔ HTML خام ──
        # صفحهٔ اول را باز کن و توکن را ست کن
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.setItem('ch_onboarded','1');location.reload()")
        await pg.wait_for_load_state("domcontentloaded")
        await pg.wait_for_timeout(8000)
        out["compat"] = await pg.evaluate("fetch('/api/compat').then(r=>r.json()).then(j=>({n:j.endpoints.length, dead:j.endpoints.filter(e=>e.verdict==='dead').map(e=>e.endpoint)}))")
        out["deadSet"] = await pg.evaluate("window.CH_DEAD_404 ? Array.from(CH_DEAD_404.set) : null")
        # SRV-RAW toast mapping (نگاشت فارسی دقیق)
        await pg.evaluate("toast('Invalid token.')")
        await pg.wait_for_timeout(400)
        out["srvraw_toast_1"] = await pg.evaluate("document.querySelector('.toast')?.textContent")
        await pg.evaluate("toast('Is pinned is required.')")
        await pg.wait_for_timeout(400)
        out["srvraw_toast_2"] = await pg.evaluate("document.querySelector('.toast')?.textContent")
        # ── error-injection واقعی: استاب ۵۰۳ روی endpoint دلخواه، پاسخ HTML خام ──
        async def handle(route):
            await route.fulfill(status=503, headers={"X-CH-Error-Class": "upstream_unavailable", "Content-Type": "text/html"}, body="<html><body>503 Service Unavailable</body></html>")
        await pg.route("**/api/get_social_club_messages*", handle)
        out["srvraw_503"] = await pg.evaluate("window.__qaApi('get_social_club_messages', {social_club_id: 1}).then(r=>r.error_message)")
        await pg.unroute("**/api/get_social_club_messages*")
        # ── گارد logout: ۴۰۱ جعلی روی endpoint، ولی /api/me سالم (۲۰۰) → نشست باید بماند ──
        async def h401(route):
            await route.fulfill(status=401, headers={"Content-Type": "application/json"}, body=json.dumps({"success": False, "error_message": "Invalid token."}))
        before = await pg.evaluate("!!localStorage.getItem('ch_token')")
        await pg.route("**/api/get_profile*", h401)
        r401 = await pg.evaluate("window.__qaApi('get_profile', {user_id: Number(S.uid)}).then(r=>({em:r.error_message, tr:!!r._transient_401, probe:r._session_probe}))")
        await pg.unroute("**/api/get_profile*")
        after = await pg.evaluate("!!localStorage.getItem('ch_token')")
        out["session_guard"] = {"before": before, "after": after, "resp": r401}
        # ── DEAD_404: endpoint مردهٔ رجیستری ۴۰۴ → پیام صادقانه ──
        async def h404(route):
            await route.fulfill(status=404, headers={"Content-Type": "application/json"}, body=json.dumps({"success": False}))
        await pg.route("**/api/follow_club*", h404)
        out["dead_404"] = await pg.evaluate("window.__qaApi('follow_club', {social_club_id: 1}).then(r=>({em:r.error_message, dead:!!r._dead_404}))")
        await pg.unroute("**/api/follow_club*")
        # ── پروفایل خودم: خط عضویت ──
        await pg.evaluate("location.hash='#profile'; if(typeof profileScreen==='function') profileScreen();")
        await pg.wait_for_timeout(6000)
        out["profile"] = await pg.evaluate("(() => { const t=(document.querySelector('.page')||{}).textContent||''; return {hasJoin:t.includes('عضویت:'), join:(t.match(/عضویت: [^\\n]+/)||[''])[0].trim(), head:t.trim().slice(0,80)}; })()")
        await pg.screenshot(path="shots/sol-profile-own.png")
        # ── خانه ──
        await pg.evaluate("location.hash=''; if(typeof homeScreen==='function') homeScreen();")
        await pg.wait_for_timeout(4000)
        await pg.screenshot(path="shots/sol-home.png")
        # جستجوی «۰ دنبالکننده»/«۰ عضو» جعلی در متن رندرشدهٔ خانه
        out["fake_zero_home"] = await pg.evaluate("(() => { const t=document.body.textContent; return {zerofol:/۰ دنبال‌کننده/.test(t), zeromem:/۰ عضو/.test(t)}; })()")
        out["pageerrors"] = errs
        await b.close()
    print(json.dumps(out, ensure_ascii=False, indent=1))

asyncio.run(main())
