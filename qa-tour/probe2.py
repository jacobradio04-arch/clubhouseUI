#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""پراب هدفمند موارد ابهامدار ماتریس: پروفایل خود، مکالمهٔ دارای پیام (واکنش/صوت/حذف)، اتاق زنده، سرچ."""
import asyncio, json, os
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
HERE = os.path.dirname(os.path.abspath(__file__))
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()

async def main():
    out = {}
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errs.append(str(e)[:150]))
        await page.goto(BASE)
        await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.removeItem('ch_room');")
        await page.goto(BASE)
        await page.wait_for_timeout(5000)

        # 1) پروفایل خود — مستقیم
        out["me_api"] = await page.evaluate(f"(async () => {{ const r = await api('get_profile', {{user_id: {UID}}}); return {{success: r.success!==false, name: (r.user_profile||{{}}).name, uid: String((r.user_profile||{{}}).user_id)}};}})()")
        await page.evaluate(f"profileScreen({UID})")
        await page.wait_for_timeout(5000)
        out["prof_own"] = await page.evaluate(f"""(() => {{
          const pg = document.querySelector('.page');
          return {{name: (pg.querySelector('.card .t')||{{}}).textContent||'',
                  btns: Array.from(pg.querySelectorAll('button')).map(b=>b.textContent).slice(0,8),
                  cards: pg.querySelectorAll('.card').length,
                  isOwn: pg.textContent.includes('ویرایش')}};}})()""")
        await page.screenshot(path=os.path.join(HERE, "mobile-prof-own-2.png"))

        # 2) مکالمهها: بازکردن یکییکی تا پیام پیدا شود
        await page.evaluate("chatsScreen()")
        await page.wait_for_timeout(4500)
        convs = await page.evaluate("""(() => Array.from(document.querySelectorAll('#ch-list .conv-row, #ch-list > *')).map(r=>r.textContent.slice(0,60)))()""")
        out["conv_rows"] = convs
        found = {}
        for i in range(len(convs)):
            await page.evaluate("chatsScreen()")
            await page.wait_for_timeout(3000)
            await page.evaluate(f"document.querySelectorAll('#ch-list > *')[{i}].click()")
            await page.wait_for_timeout(4000)
            st = await page.evaluate("""(() => ({
                msgs: document.querySelectorAll('.dm-segs .msg').length,
                audio: document.querySelectorAll('.vm2').length,
                rate: document.querySelectorAll('.vm2-rate').length,
                react: document.querySelectorAll('.bub-react').length,
                del: document.querySelectorAll('.mdel').length,
                quick: document.querySelectorAll('.qr-chip').length,
                note: (document.querySelector('#dm-segs .note')||{}).textContent||''}))()""")
            found[f"conv{i}"] = st
            if st["msgs"] > 0:
                # واکنش یکبار واقعی روی اولین پیام
                rr = await page.evaluate("""(async () => {
                  const b = document.querySelector('.bub-react');
                  if (!b) return {done:false, why:'no-btn'};
                  b.click(); await new Promise(r=>setTimeout(r,1000));
                  const opt = document.querySelector('.rx-opt');
                  if (!opt) return {done:false, why:'no-picker'};
                  opt.click(); await new Promise(r=>setTimeout(r,2000));
                  return {done:true, reacted: !!document.querySelector('.rchip')};})()""")
                found["reaction"] = rr
                # پخش صوتی + سرعت اگر هست
                if st["audio"]:
                    vs = await page.evaluate("""(() => { const v = document.querySelector('.vm2'); if(!v) return null;
                      v.querySelector('.vm2-btn').click();
                      return new Promise(r=>setTimeout(()=>{ const rt = v.querySelector('.vm2-rate'); rt.click();
                        r({playing: !v._au.paused, rateTxt: rt.textContent}); }, 1800));})()""")
                    found["voice"] = vs
                await page.screenshot(path=os.path.join(HERE, "mobile-conv-msgs.png"))
                break
        out["convs_probe"] = found
        # بستن شیت
        await page.evaluate("document.querySelectorAll('.sheet-bg, .modal-bg, .rx-picker').forEach(s=>s.remove())")

        # 3) اتاق زنده از فید discovery (دیتای واقعی)
        out["live"] = await page.evaluate("""(async () => {
          const fd = await api('get_discovery_feed', {}).catch(e=>({success:false, err:String(e).slice(0,80)}));
          const chs = fd.channels || fd.items || [];
          return {success: fd.success!==false, n: chs.length,
                  first: chs[0] ? {channel: chs[0].channel, topic: chs[0].topic, num: chs[0].num_all} : null};})()""")

        # 4) سرچ کاربر (برای فالو متقابل/پروفایل دیگران)
        await page.wait_for_timeout(3000)
        out["search"] = await page.evaluate("""(async () => {
          const sr = await api('search', {query:'a', limit_to_object_types:['UserProfile'], limit:5}).catch(e=>({success:false}));
          const us = (sr.items||[]).map(i=>i.user).filter(u=>u && u.user_id!=null && String(u.user_id)!==String(S.uid));
          if (!us.length) return {n:0, err: sr.error_message||''};
          await profileScreen(us[0].user_id);
          await new Promise(r=>setTimeout(r,3500));
          const pg = document.querySelector('.page');
          return {n: us.length, name: (pg.querySelector('.card .t')||{}).textContent||'',
                  mutual: pg.textContent.includes('دنبالکنندههای مشترک'),
                  followBtn: Array.from(pg.querySelectorAll('button')).map(b=>b.textContent).find(t=>t.includes('دنبال'))||''};})()""")

        # 5) ایونتها (countdown) دوباره
        out["events"] = await page.evaluate("""(async () => {
          const r = await api('get_events_for_user', {user_id: Number(S.uid), page_size: 15, page: 1}, {quiet: true}).catch(e=>({success:false}));
          return {success: r.success!==false, err: r.error_message||'', n: (r.events||[]).length};})()""")

        out["pageerrs"] = errs[:5]
        await b.close()
    print(json.dumps(out, ensure_ascii=False, indent=1))

asyncio.run(main())
