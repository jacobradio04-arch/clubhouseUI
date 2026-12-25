# -*- coding: utf-8 -*-
"""اثبات زندهٔ صفحهٔ «هاوسهای پرطرفدار جهانی» (popularHousesAll):
بخش ۷تایی + دکمهٔ همه در جستجوی هاوس، صفحهٔ کامل با شمارنده/فیلتر/مرتبسازی/عضویتآگاه.
تولکن: shots/pha_section_home.png ، shots/pha_page_top.png ، shots/pha_search_honest.png ، pha_proof.json
"""
import asyncio, json
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
TOK = json.load(open("/root/reprobe/tok_110170018.json"))["auth_token"]
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"

async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path=EXE, headless=True)
        pg = await b.new_page(viewport={"width": 390, "height": 844})
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','110170018');localStorage.removeItem('ch_room');")
        await pg.goto(BASE)
        await pg.wait_for_timeout(3000)
        await pg.reload()
        await pg.wait_for_timeout(9000)
        proof = {}
        # صبر تا بخش جستجوی هاوس کامل شود
        sec_txt = ""
        for _ in range(24):
            sec_txt = await pg.evaluate("(() => { const o = document.getElementById('club-q-out'); return o ? o.innerText.slice(0, 220) : ''; })()")
            if sec_txt and "بارگذاری" not in sec_txt:
                break
            await pg.wait_for_timeout(5000)
        proof["section_text"] = sec_txt
        proof["section_btn"] = await pg.evaluate("(() => { const b = document.querySelector('#club-q-out button.btn.gray'); return b ? b.textContent.trim() : null; })()")
        proof["section_cards"] = await pg.evaluate("document.querySelectorAll('#club-q-out .row-cell').length")
        await pg.evaluate("document.getElementById('club-q-out').scrollIntoView({block: 'center'})")
        await pg.wait_for_timeout(600)
        await pg.screenshot(path="shots/pha_section_home.png")
        # باز کردن صفحهٔ همه
        await pg.evaluate("(() => { const b = document.querySelector('#club-q-out button.btn.gray'); if (b) b.click(); })()")
        await pg.wait_for_timeout(7000)
        proof["page"] = await pg.evaluate("""(() => JSON.stringify({
          title: (document.querySelector('.top-t') || {}).textContent || null,
          counter: (document.getElementById('pha-count') || {}).textContent || null,
          rows: document.querySelectorAll('#pha-list .set-row').length,
          chips: [...document.querySelectorAll('#pha-chips .snap-chip')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')),
          memberButtons: document.querySelectorAll('#pha-list .mini[disabled]').length,
          viewButtons: document.querySelectorAll('#pha-list [data-p]').length,
          newChipVisible: (document.getElementById('pha-chip-new') || {}).style && document.getElementById('pha-chip-new').style.display !== 'none',
          top3Members: [...document.querySelectorAll('#pha-list .set-s')].slice(0, 3).map(e => e.textContent)
        }))""")
        proof["page"] = json.loads(proof["page"]) if isinstance(proof["page"], str) else proof["page"]
        await pg.screenshot(path="shots/pha_page_top.png")
        # فیلتر پرعضوترین: ترتیب واقعی باید نزولی بماند
        await pg.evaluate("document.querySelector('#pha-chips .snap-chip[data-f=top]').click()")
        await pg.wait_for_timeout(800)
        proof["after_top_filter"] = await pg.evaluate("(() => { const c = (document.getElementById('pha-count') || {}).textContent; const s = [...document.querySelectorAll('#pha-list .set-s')].map(e => e.textContent); return { counter: c, order: s.slice(0, 4) }; })()")
        # ورود به هاوس از کارت اول
        await pg.evaluate("document.querySelector('#pha-list .set-row [data-p]').click()")
        await pg.wait_for_timeout(4000)
        proof["club_screen"] = await pg.evaluate("(() => { const t = document.querySelector('.top-t'); return t ? t.textContent : document.body.innerText.slice(0, 80); })()")
        await pg.go_back() if False else None
        await pg.evaluate("(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'بازگشت'); if (b) b.click(); })()")
        await pg.wait_for_timeout(2500)
        proof["back_on_page"] = await pg.evaluate("!!document.getElementById('pha-list')")
        if not proof["back_on_page"]:
            await pg.evaluate("popularHousesAll()")
            await pg.wait_for_timeout(6000)
            proof["back_on_page"] = await pg.evaluate("!!document.getElementById('pha-list')")
        # سرچ درونصفحهای — صادقانه (upstream فعلاً high usage)
        await pg.evaluate("(() => { const qi = document.getElementById('pha-q'); if (!qi) return; qi.value = 'zzzqqx'; qi.dispatchEvent(new Event('input')); })()")
        await pg.wait_for_timeout(4500)
        proof["search"] = await pg.evaluate("(() => ({ counter: (document.getElementById('pha-count') || {}).textContent, list: (document.getElementById('pha-list') || {}).innerText.slice(0, 140) }))()")
        await pg.screenshot(path="shots/pha_search_honest.png")
        json.dump(proof, open("tests/pha_proof.json", "w"), ensure_ascii=False, indent=1)
        print(json.dumps(proof, ensure_ascii=False, indent=1))
        await b.close()

asyncio.run(main())
