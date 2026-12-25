# -*- coding: utf-8 -*-
"""تست زندهٔ صفحهٔ «گویندههای زندهٔ جهانی»: بخش ۷تایی خانه + صفحهٔ کامل، فیلتر، مرتبسازی، صفحهٔ دوم واقعی، pageerror."""
import asyncio, json, os
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
OUT = "shots"

async def main():
    errs = []
    res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        pg = await ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        await pg.goto(f"{BASE}/?nc={os.urandom(4).hex()}", wait_until="domcontentloaded")
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}')")
        await pg.goto(f"{BASE}/?nc={os.urandom(4).hex()}", wait_until="domcontentloaded")
        await pg.wait_for_timeout(6000)
        # بخش خانه: تعداد کارتها در userQOut
        home = await pg.evaluate("""(() => {
          const box = document.getElementById('userq') || document.querySelector('#userqOut') ;
          const out = document.querySelectorAll('.card');
          const btns = [...document.querySelectorAll('button')].map(b=>b.textContent.trim());
          return {cards: out.length, btns: btns.filter(t=>t.includes('همه'))};
        })()""")
        # پیداکردن ظرف پیشنهاد گوینده از متن نوت
        sec = await pg.evaluate("""(() => {
          const notes = [...document.querySelectorAll('.note')];
          const n = notes.find(x => x.textContent.includes('زندهاند'));
          if (!n) return null;
          let box = n.parentElement;
          const cards = [...box.querySelectorAll(':scope > .card')];
          const allBtn = [...box.querySelectorAll('button')].find(b=>b.textContent.includes('همه را ببین'));
          return {n: cards.length, hasBtn: !!allBtn};
        })()""")
        res["home_section"] = sec
        os.makedirs(OUT, exist_ok=True)
        await pg.screenshot(path=f"{OUT}/lsa_home7.png")
        if sec and sec.get("hasBtn"):
            await pg.evaluate("""(() => {
              const notes = [...document.querySelectorAll('.note')];
              const n = notes.find(x => x.textContent.includes('زندهاند'));
              [...n.parentElement.querySelectorAll('button')].find(b=>b.textContent.includes('همه را ببین')).click();
            })()""")
        else:
            await pg.evaluate("liveSpeakersAll()")
        await pg.wait_for_timeout(3500)
        st1 = await pg.evaluate("""(() => {
          const l = document.getElementById('lsa-list');
          return {cards: l ? l.children.length : -1,
                  count: (document.getElementById('lsa-count')||{}).textContent || '',
                  page: !!document.getElementById('lsa-page')};
        })()""")
        res["page_first"] = st1
        await pg.screenshot(path=f"{OUT}/lsa_page_top.png")
        # مرتبسازی بر اساس نام
        await pg.evaluate("(() => { const s=[...document.querySelectorAll('.snap-chip.sel')][0]; s.value='name'; s.dispatchEvent(new Event('change')); })()")
        await pg.wait_for_timeout(400)
        sortedNames = await pg.evaluate("[...document.querySelectorAll('#lsa-list .set-t')].map(e=>e.textContent.trim()).slice(0,5)")
        res["sorted_names"] = sortedNames
        # سرچ درونصفحهای
        await pg.fill("#lsa-q", "a")
        await pg.wait_for_timeout(900)
        res["search"] = await pg.evaluate("""(() => ({cards: document.getElementById('lsa-list').children.length,
            count: document.getElementById('lsa-count').textContent}))()""")
        await pg.screenshot(path=f"{OUT}/lsa_search.png")
        await pg.fill("#lsa-q", "")
        await pg.wait_for_timeout(600)
        # فیلتر وضعیت
        await pg.evaluate("(() => { [...document.querySelectorAll('#lsa-chips button')].find(b=>b.textContent.includes('دارای اتاق زنده')).click(); })()")
        await pg.wait_for_timeout(1500)
        res["live_filter"] = await pg.evaluate("""(() => ({cards: document.getElementById('lsa-list').children.length,
            note: document.getElementById('lsa-list').textContent.slice(0,120),
            count: document.getElementById('lsa-count').textContent}))()""")
        await pg.screenshot(path=f"{OUT}/lsa_livefilter.png")
        await pg.evaluate("(() => { [...document.querySelectorAll('#lsa-chips button')].find(b=>b.textContent.trim()==='همه').click(); })()")
        await pg.wait_for_timeout(400)
        # دکمهٔ نمایش بیشتر → صفحهٔ دوم واقعی
        res["more_btn"] = await pg.evaluate("(() => { const b=document.getElementById('lsa-morebtn'); if(!b) return null; b.click(); return b.textContent.trim(); })()")
        await pg.wait_for_timeout(4000)
        res["page_second"] = await pg.evaluate("""(() => ({cards: document.getElementById('lsa-list').children.length,
            count: document.getElementById('lsa-count').textContent,
            more: (document.getElementById('lsa-more')||{}).textContent || ''}))()""")
        # بازگشت به خانه و ورود دوم (استیت تازه)
        await pg.evaluate("homeScreen()")
        await pg.wait_for_timeout(3000)
        res["home_again"] = await pg.evaluate("""(() => {
          const notes = [...document.querySelectorAll('.note')];
          const n = notes.find(x => x.textContent.includes('زندهاند'));
          if (!n) return null;
          const cards = [...n.parentElement.querySelectorAll(':scope > .card')];
          return {n: cards.length};
        })()""")
        await b.close()
    res["pageerrors"] = errs
    print(json.dumps(res, ensure_ascii=False, indent=1))

asyncio.run(main())
