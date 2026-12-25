# -*- coding: utf-8 -*-
"""اسکرین ثبتی صفحهٔ ریپلی فیکسشده: joinReplay با ریپلی واقعی سرور + اسکرول از بالای کارت."""
import asyncio, json
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errs.append(str(e)[:200]))
        await page.goto(BASE)
        await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.removeItem('ch_room');")
        await page.goto(BASE); await page.wait_for_timeout(3500)
        r = await page.evaluate("""(async () => {
          const srcs = [];
          const sv = await api('get_saved_replays', null).catch(e => ({success:false}));
          (sv.replays || []).forEach(x => srcs.push(x));
          if (!srcs.length) {
            const pf = await api('get_profile_replay_feed', { user_id: Number(S.uid) }).catch(e => ({success:false}));
            (pf.replays || []).forEach(x => srcs.push(x));
          }
          if (!srcs.length) {
            const sr = await api('search', {query:'a', limit_to_object_types:['SocialClub'], limit:5}).catch(e => ({}));
            for (const it of (sr.items || []).slice(0, 3)) {
              const cl = it.social_club || {}; if (!cl.social_club_id) continue;
              const gr = await api('get_replays?social_club_id=' + cl.social_club_id + '&page=1&page_size=10', null).catch(e => ({}));
              (gr.replays || []).forEach(x => srcs.push(x));
              if (srcs.length) break;
            }
          }
          return {n: srcs.length, first: srcs[0] ? (srcs[0].channel || (srcs[0].replay && srcs[0].replay.channel) || srcs[0]) : null,
                  raw0: JSON.parse(JSON.stringify(srcs[0] || null))};
        })()""")
        print("replay-source:", json.dumps({"n": r["n"]}, ensure_ascii=False))
        if not r["n"]:
            print(json.dumps({"note": "هیچ ریپلی واقعی از سرور در دسترس نبود"}, ensure_ascii=False))
            await b.close(); return
        raw = json.dumps(r["raw0"], ensure_ascii=False)
        js = "(async () => { const meta = " + raw + "; joinReplay(meta, meta); })()"
        await page.evaluate(js)
        await page.wait_for_timeout(3500)
        info = await page.evaluate("""() => ({
          player: !!document.getElementById('rp-player'),
          cls: document.querySelector('.rp-player') ? document.querySelector('.rp-player').className : '',
          title: (document.querySelector('.rp-title')||{}).textContent || '',
          times: [(document.getElementById('rp-cur')||{}).textContent, (document.getElementById('rp-dur')||{}).textContent],
          rates: Array.from(document.querySelectorAll('.rp-rate')).map(x => x.textContent + (x.classList.contains('on') ? '*' : '')),
          scrollY: window.scrollY,
          pageTopGap: (document.querySelector('.rp-player') ? document.querySelector('.rp-player').getBoundingClientRect().top : null),
          speakers: document.querySelectorAll('#rp-sps .card').length
        })""")
        print(json.dumps(info, ensure_ascii=False, indent=1))
        await page.screenshot(path="shots/rp-player-fixed.png")
        await b.close()
    print("pageerrors:", errs[:3])

asyncio.run(main())
