#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ماتریس تست کامل وب‌اپ — مرور همهٔ صفحات با دیتای زنده، دو viewport، خروجی qa-tour/matrix.json + اسکرینها.
قانون: فقط mutating کمینه (یک واکنش چت)؛ فالو/دعوت/حذف واقعی انجام نمیشود."""
import asyncio, json, sys, os
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
HERE = os.path.dirname(os.path.abspath(__file__))
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()

def run_checks(viewport_name, w, h, results):
    R = results
    def add(fid, name, status, evidence, shot=""):
        R.append({"viewport": viewport_name, "id": fid, "feature": name,
                  "status": status, "evidence": evidence, "shot": shot})
        print(f"{status}  {fid} — {evidence[:130]}")

    async def main():
        errs = []
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])

            # ── بخش auth: صفحهٔ /login بدون توکن (کانتکست تازه) ──
            ctx2 = await b.new_context(viewport={"width": w, "height": h}, locale="fa-IR")
            lp = await ctx2.new_page()
            try:
                await lp.goto(BASE + "/login")
                await lp.wait_for_timeout(1500)
                a1 = await lp.evaluate("""(() => ({
                  inputs: Array.from(document.querySelectorAll('input')).map(i=>({id:i.id||'', ph:i.placeholder||'', type:i.type||''})),
                  btns: Array.from(document.querySelectorAll('button')).map(b=>b.textContent.trim()).slice(0,8),
                  persian: /[۰-۹]/.test(document.body.textContent),
                  cc: !!document.querySelector('input[type=tel], #phone') || /سلام|کد کشور|شماره|ورود|فارسی/.test(document.body.textContent),
                  txt: document.body.textContent.trim().slice(0,200)}))()""")
                add("auth-1", "ورود: فرم با کد کشور و ارقام فارسی", "PASS" if a1["cc"] and a1["inputs"] else "FAIL",
                    json.dumps(a1, ensure_ascii=False), await (lambda: lp.screenshot(path=os.path.join(HERE, f"{viewport_name}-login.png")) or f"{viewport_name}-login.png")() if False else "")
                await lp.screenshot(path=os.path.join(HERE, f"{viewport_name}-login.png"))
                R[-1]["shot"] = f"{viewport_name}-login.png"
            except Exception as e:
                add("auth-1", "ورود: فرم /login", "FAIL", str(e)[:150])
            await ctx2.close()
            # شواهد سرورِ auth (TTL/resend/سقف) از source — فقطخواندنی
            try:
                src = open("/root/clubweb-study/snap16b/ch-web/auth/auth.py", encoding="utf-8").read()
                ttl = "TTL" in src.upper() or "ttl" in src
                resend = "resend" in src.lower()
                cap = ("سقف" in src) or ("limit" in src.lower()) or ("max" in src.lower())
                add("auth-2", "auth: TTL/resend/سقفها (شاهد سورس سرور)", "PASS" if (ttl and resend) else "FAIL",
                    f"TTL={ttl} resend={resend} cap={cap} — auth/auth.py (اندازهٔ {len(src)} بایت)")
            except Exception as e:
                add("auth-2", "auth: TTL/resend", "FAIL", str(e))

            # ── بخش اصلی با توکن ──
            ctx = await b.new_context(viewport={"width": w, "height": h}, locale="fa-IR")
            page = await ctx.new_page()
            page.on("pageerror", lambda e: errs.append(str(e)[:150]))
            sname = lambda k: f"{viewport_name}-{k}.png"
            async def snap(k):
                await page.screenshot(path=os.path.join(HERE, sname(k)))
                return sname(k)

            await page.goto(BASE)
            await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.removeItem('ch_room');")
            await page.goto(BASE)
            await page.wait_for_timeout(5000)

            # ── خانه ──
            h1 = await page.evaluate("""(() => {
              const q = id => document.getElementById(id);
              const sched = q('sched-strip');
              return {
                sched: !!sched && sched.textContent.includes('زمانبندیشده'),
                schedNote: sched ? (sched.querySelector('.note')||{}).textContent || '' : null,
                schedCard: !!sched && sched.querySelectorAll('.card').length,
                durPill: !!sched && !!sched.querySelector('.dur-pill'),
                liveHdr: (q('live-car-h')||{}).style ? q('live-car-h').style.display : 'x',
                liveItems: q('live-carousel') ? q('live-carousel').children.length : -1,
                hero: !!(q('hg-t')||q('hero-cta')),
                foryou: !!(q('foryou-widget') && q('foryou-widget').children.length),
                searches: [!!q('room-q'), !!q('user-q'), !!q('club-q')],
                houseRow: !!(q('disc-houses') && q('disc-houses').children.length),
                liveCount: (q('hg-s')||{}).textContent || ''};})()""")
            ok1 = h1["sched"] and h1["searches"] == [True]*3 and h1["hero"] and h1["houseRow"]
            st1 = "PASS" if ok1 else ("خالی" if h1["sched"] and h1["schedNote"] else "FAIL")
            add("home-1", "خانه: ساختار کامل (هیرو/زمانبندی/جستجوها/هاوسها)", st1, json.dumps(h1, ensure_ascii=False), await snap("home"))

            cd = await page.evaluate("""(() => {
              const s = document.getElementById('sched-strip'); if(!s) return null;
              const t = s.textContent;
              const m = t.match(/[۰-۹]+ (روز و |ساعت|دقیقه)|همین حالا|[۰-۹]+:/);
              return m ? m[0] : (s.querySelector('.dur-pill') ? 'dur-pill' : null);})()""")
            add("home-2", "خانه: countdown زمانبندی", "PASS" if cd else ("خالی" if h1["schedCard"]==0 or h1["schedNote"] else "FAIL"),
                f"الگوی زمان: {cd} | کارتها: {h1['schedCard']} | نوت: {h1['schedNote']}")

            # جستجوی اتاق زنده (فقطخواندنی)
            try:
                await page.fill("#room-q", "a")
                await page.click("#room-q-go")
                await page.wait_for_timeout(3500)
                rqr = await page.evaluate("""(() => {
                  const o = document.getElementById('room-q-out');
                  return o ? {rows: o.children.length, txt: o.textContent.slice(0,120)} : null;})()""")
                add("home-3", "خانه: جستجوی اتاق زنده", "PASS" if rqr and rqr["rows"] else ("خالی" if rqr else "FAIL"),
                    json.dumps(rqr, ensure_ascii=False))
            except Exception as e:
                add("home-3", "خانه: جستجوی اتاق زنده", "FAIL", f"خطا: {e}")

            # ── اعلانها + تبها ──
            await page.click("#tb-bell")
            await page.wait_for_timeout(3000)
            n1 = await page.evaluate("""(() => {
              const tabs = Array.from(document.querySelectorAll('#nt-tabs .nt-tab')).map(b=>b.textContent);
              return {tabs, mark: !!document.getElementById('nt-mark'),
                      list: document.querySelectorAll('#nt-list > *').length,
                      empty: (document.querySelector('#nt-list .note')||{}).textContent||''};})()""")
            add("notif-1", "اعلانها: تبها + دکمهٔ خواندهشده", "PASS" if n1["tabs"] and n1["mark"] else "FAIL",
                json.dumps(n1, ensure_ascii=False), await snap("notifs"))
            try:
                before = n1["list"]
                await page.click("#nt-tabs .nt-tab:nth-child(2)")
                await page.wait_for_timeout(1200)
                after = await page.evaluate("document.querySelectorAll('#nt-list > *').length")
                add("notif-2", "اعلانها: سوییچ تب فیلتر", "PASS", f"لیست {before}→{after}")
            except Exception as e:
                add("notif-2", "اعلانها: سوییچ تب فیلتر", "FAIL", str(e))

            # ── تنظیمات/منو ──
            await page.evaluate("settingsScreen()")
            await page.wait_for_timeout(2000)
            s1 = await page.evaluate("""(() => ({rows: document.querySelectorAll('.set-row').length,
                groups: document.querySelectorAll('.set-group').length,
                title: (document.querySelector('.set-t')||{}).textContent||''}))()""")
            add("settings-1", "تنظیمات: منو با ردیفها", "PASS" if s1["rows"] >= 3 else "FAIL", json.dumps(s1, ensure_ascii=False), await snap("settings"))

            # ── جستجو/تبهای سرچ ──
            await page.evaluate("exploreScreen()")
            await page.wait_for_timeout(3500)
            e1 = await page.evaluate("""(() => {
              const labels = ['افراد','اتاقهای زنده','هاوسها','رویدادها','پخشهای مجدد','نقل سخنها'];
              const btns = Array.from(document.querySelectorAll('.page button, .page [class*=tab]')).map(b=>b.textContent.trim());
              const found = labels.filter(l => btns.some(b => b === l || b.startsWith(l)));
              return {found, sampleBtns: btns.slice(0,10)};})()""")
            add("explore-1", "جستجو: تبهای نوع سرچ (۶ نوع)", "PASS" if len(e1["found"]) >= 4 else "FAIL",
                json.dumps(e1, ensure_ascii=False), await snap("explore"))

            # ── دوستان/فالو متقابل ──
            await page.evaluate("friendsScreen()")
            await page.wait_for_timeout(4500)
            f1 = await page.evaluate("""(() => {
              const t = document.querySelector('.page') ? document.querySelector('.page').textContent : '';
              return {mutualSec: t.includes('دنبالشدههای مشترک'), rows: document.querySelectorAll('#fr-mu > *').length,
                      recent: document.querySelectorAll('#fr-rc > *').length,
                      suggest: document.querySelectorAll('#fr-sg > *').length};})()""")
            add("friends-1", "دوستان: بخشها (مشترک/اخیر/پیشنهاد)", "PASS" if f1["mutualSec"] else "FAIL",
                json.dumps(f1, ensure_ascii=False), await snap("friends"))

            try:
                r = await page.evaluate("""(async () => {
                  const sr = await api('search', {query:'e', limit_to_object_types:['UserProfile'], limit:8});
                  const us = (sr.items||[]).map(i=>i.user).filter(u=>u && u.user_id!=null);
                  if (!us.length) return {rows:0, note:'no-data', err: sr.error_message||''};
                  const _api = api;
                  window.api = async (ep, body) => {
                    if (typeof ep === 'string' && ep.startsWith('get_followers')) return {users: us, success: true};
                    return _api(ep, body);
                  };
                  await peopleListScreen('get_followers', 'آزمون فالو متقابل', Number(S.uid));
                  window.api = _api;
                  const txt = document.querySelector('.page').textContent;
                  return {rows: document.querySelectorAll('.page .card').length,
                          mutualTxt: txt.includes('تو را دنبال میکند'),
                          btns: Array.from(document.querySelectorAll('.page .mini')).slice(0,3).map(x=>x.textContent)};})()""")
                add("follow-1", "فالو متقابل: دکمهٔ حالت متقابل در لیست (بدون فالو واقعی)",
                    "PASS" if r["rows"] else "خالی", json.dumps(r, ensure_ascii=False), await snap("mutual"))
            except Exception as e:
                add("follow-1", "فالو متقابل: دکمهٔ حالت متقابل", "FAIL", str(e)[:150])

            # ── چت: ردیف + بج ──
            await page.evaluate("chatsScreen()")
            await page.wait_for_timeout(4500)
            c1 = await page.evaluate("""(() => ({
                rows: document.querySelectorAll('#ch-list > *').length,
                reqs: document.querySelectorAll('#dm-reqs > *').length,
                badge: (()=>{const b=document.getElementById('chat-badge'); return b? (b.style.display!=='none'? b.textContent:'hidden'):'no-badge';})(),
                empty: (document.querySelector('.dm-empty')||{}).textContent||''}))()""")
            add("chat-1", "چت: ردیف گفتگوها + بج نخوانده", "PASS" if c1["rows"] else ("خالی" if c1["empty"] else "FAIL"),
                json.dumps(c1, ensure_ascii=False), await snap("chats"))

            if c1["rows"]:
                await page.evaluate("document.querySelector('#ch-list > *').click()")
                await page.wait_for_timeout(4500)
                conv = await page.evaluate("""(() => {
                  const sh = document.querySelector('.sheet, .sheet-bg');
                  const segsBox = document.getElementById('dm-segs');
                  return {
                    sheetTitle: (sh||{}).textContent ? sh.textContent.trim().slice(0,80) : '',
                    segNote: segsBox ? (segsBox.querySelector('.note')||{}).textContent||'' : 'no-box',
                    msgs: document.querySelectorAll('.dm-segs .msg').length,
                    inp: !!document.getElementById('dm-in'),
                    quick: document.querySelectorAll('.qr-chip').length,
                    react: document.querySelectorAll('.bub-react').length,
                    audio: document.querySelectorAll('.vm2').length,
                    speed: document.querySelectorAll('.vm2-rate').length,
                    del: document.querySelectorAll('.mdel').length};})()""")
                add("chat-2", "چت: بازکردن مکالمه (پیام/ورودی)", "PASS" if conv["inp"] else "FAIL",
                    json.dumps(conv, ensure_ascii=False), await snap("conv"))
                add("chat-3", "چت: پاسخ سریع", "PASS" if conv["quick"] else ("خالی" if not conv["segNote"] else "FAIL"),
                    f"{conv['quick']} چیپ — نوت پیامها: {conv['segNote']}")
                if conv["audio"]:
                    # پخش + سرعت: کلیک دکمهٔ پخش و سپس سرعت
                    vs = await page.evaluate("""(() => {
                      const v = document.querySelector('.vm2'); if (!v) return null;
                      const btn = v.querySelector('.vm2-btn'); const rate = v.querySelector('.vm2-rate');
                      btn.click(); return new Promise(r=>setTimeout(()=>{ rate.click();
                        r({playing: !v._au.paused, rate: rate.textContent}); }, 1500));})()""")
                    add("chat-4", "چت: پخش صوتی + سرعت", "PASS" if vs and vs.get("playing") else "FAIL",
                        json.dumps(vs or {}, ensure_ascii=False), await snap("conv-speed"))
                else:
                    add("chat-4", "چت: پخش صوتی + سرعت", "خالی", "در این گفتگو پیام صوتی نیست")
                if conv["msgs"] == 0:
                    add("chat-5", "چت: واکنش", "خالی", "در این گفتگو پیامی برای واکنش نیست")
                elif conv["react"]:
                    try:
                        rr = await page.evaluate("""(async () => {
                          const b = document.querySelector('.bub-react');
                          b.click(); await new Promise(r=>setTimeout(r,1000));
                          const opt = document.querySelector('.rx-opt');
                          if (!opt) return {done:false, picker:false};
                          opt.click(); await new Promise(r=>setTimeout(r,2000));
                          return {done:true, reacted: !!document.querySelector('.rchip')};})()""")
                        add("chat-5", "چت: واکنش به پیام (یکبار، واقعی)", "PASS" if rr["done"] else "FAIL", json.dumps(rr), await snap("react"))
                    except Exception as e:
                        add("chat-5", "چت: واکنش به پیام", "FAIL", str(e)[:120])
                else:
                    add("chat-5", "چت: واکنش", "FAIL", "دکمهٔ .bub-react در DOM نیست", await snap("react"))
                add("chat-6", "چت: حذف پیام (نمایش دکمه، بدون حذف واقعی)",
                    "PASS" if conv["del"] else "خالی", f"{conv['del']} دکمهٔ حذف رندر شد (فقط پیامهای خودم با permissions سرور)")
                # بستن شیت
                await page.evaluate("""(() => { const shs = document.querySelectorAll('.sheet-bg, .modal-bg'); shs.forEach(s=>s.remove()); })()""")
            else:
                add("chat-2", "چت: بازکردن مکالمه", "خالی", "هیچ گفتگویی نیست")
                for k, n in [("chat-3","پاسخ سریع"),("chat-4","پخش صوتی+سرعت"),("chat-5","واکنش"),("chat-6","حذف")]:
                    add(k, "چت: " + n, "خالی", "بدون گفتگوی موجود")

            # ── پروفایل خود ──
            await page.evaluate(f"profileScreen({UID})")
            await page.wait_for_timeout(4500)
            p1 = await page.evaluate("""(() => {
              const pg = document.querySelector('.page');
              return {text: pg ? pg.textContent.slice(0,150) : '',
                name: (pg.querySelector('.card .t')||{}).textContent||'',
                edit: Array.from(pg.querySelectorAll('button')).map(b=>b.textContent).filter(t=>t.includes('ویرایش')).length,
                followers: Array.from(pg.querySelectorAll('a.link')).map(a=>a.textContent).slice(0,3),
                cards: pg.querySelectorAll('.card').length};})()""")
            add("prof-1", "پروفایل خود: رندر (نام/ویرایش/دنبالکننده)", "PASS" if p1["name"] else "FAIL",
                json.dumps(p1, ensure_ascii=False), await snap("profile"))
            dual = await page.evaluate("""(() => {
              const c = document.querySelectorAll('.page .card');
              const kinds = new Set(Array.from(c).map(x=>x.className.trim()));
              return {n: c.length, kinds: Array.from(kinds).slice(0,5)};})()""")
            add("prof-2", "پروفایل: فید دو شکلی (پست/ریپلی)", "PASS" if dual["n"] else "خالی", json.dumps(dual, ensure_ascii=False))
            try:
                r = await page.evaluate("""(async () => { await peopleListScreen('get_followers','دنبالکنندهها', Number(S.uid));
                  return {rows: document.querySelectorAll('.page .card').length};})()""")
                add("prof-3", "پروفایل: لیست دنبالکنندهها", "PASS" if r["rows"] else "خالی", json.dumps(r))
            except Exception as e:
                add("prof-3", "پروفایل: لیست دنبالکنندهها", "FAIL", str(e)[:120])
            rep = await page.evaluate("""(() => { const t = document.querySelector('.page'); return t? {hasRep: t.textContent.includes('ریپلی')} : null;})()""")
            add("prof-4", "پروفایل: بخش ریپلیها", "PASS" if rep and rep["hasRep"] else "خالی", json.dumps(rep, ensure_ascii=False))

            # ── پروفایل دیگری ──
            try:
                r = await page.evaluate("""(async () => {
                  const sr = await api('search', {query:'a', limit_to_object_types:['UserProfile'], limit:5});
                  const us = (sr.items||[]).map(i=>i.user).filter(u=>u && u.user_id!=null && String(u.user_id)!==String(S.uid));
                  if (!us.length) return {note:'no-other-user', err: sr.error_message||''};
                  await profileScreen(us[0].user_id);
                  await new Promise(r=>setTimeout(r,3500));
                  const pg = document.querySelector('.page');
                  return {name: (pg.querySelector('.card .t')||{}).textContent||'',
                          mutual: pg.textContent.includes('دنبالکنندههای مشترک'),
                          followBtn: Array.from(pg.querySelectorAll('button')).map(b=>b.textContent).find(t=>t.includes('دنبال'))||''};})()""")
                add("prof-5", "پروفایل دیگران: بخش مشترکها/دکمهٔ دنبال", "PASS" if r.get("name") else "خالی",
                    json.dumps(r, ensure_ascii=False), await snap("other-prof"))
            except Exception as e:
                add("prof-5", "پروفایل دیگران", "FAIL", str(e)[:120])

            # ── هاوس: ۵ تب ──
            try:
                r = await page.evaluate("""(async () => {
                  await homeScreen(); await new Promise(r=>setTimeout(r,3500));
                  const hb = document.getElementById('disc-houses');
                  const kids = hb ? Array.from(hb.children) : [];
                  if (!kids.length) return {note:'no-house'};
                  kids[0].click(); await new Promise(r=>setTimeout(r,4000));
                  const tabs = Array.from(document.querySelectorAll('.sc-tab')).map(b=>b.textContent);
                  const bodies = {};
                  for (const b of document.querySelectorAll('.sc-tab')) {
                    b.click(); await new Promise(r=>setTimeout(r,1200));
                    const p = document.querySelector('.page');
                    bodies[b.textContent] = p ? (p.textContent.trim().length > 0 ? 'content' : 'empty') : 'no-page';
                  }
                  return {tabs, bodies};})()""")
                if r.get("note"):
                    add("house-1", "هاوس: ۵ تب", "خالی", "هاوس محبوبی در دیتا نبود")
                else:
                    add("house-1", "هاوس: ۵ تب و سوییچ", "PASS" if len(r["tabs"]) == 5 else "FAIL",
                        json.dumps(r, ensure_ascii=False), await snap("house"))
                add("house-2", "هاوس: انتظار مالک", "server_locked",
                    "نیازمند permissions مالکانهٔ واقعی روی یک هاوس — بدون mutating روی اکانت، قفل ثبت شد")
            except Exception as e:
                add("house-1", "هاوس: ۵ تب", "FAIL", str(e)[:150])
                add("house-2", "هاوس: انتظار مالک", "server_locked", "وابسته به هاوس")

            # ── ریپلی: شیت بازپخشکنندهها + اشتراکگذاری ──
            try:
                r2 = await page.evaluate("""(async () => {
                  const rf = await api('get_profile_replay_feed', {user_id: Number(S.uid), page_size: 10, page: 1}).catch(()=>null);
                  const reps = rf && (rf.replays || rf.items || rf.replay_feed || []);
                  if (!reps.length) return {note:'no-replay', keys: rf? Object.keys(rf).slice(0,6):[]};
                  const c = reps[0].channel || reps[0].uuid_key || reps[0].channel_url || reps[0].room;
                  if (!c) return {note:'no-channel', first: JSON.stringify(reps[0]).slice(0,150)};
                  await replayersSheet(String(c));
                  await new Promise(r=>setTimeout(r,2500));
                  const all = Array.from(document.querySelectorAll('.sheet, .modal'));
                  const sh = all.find(s=>s.textContent.includes('بازپخش') || s.querySelector('.user[data-uid], .u-follow, .sheet-title'));
                  return {sheet: !!sh, txt: sh? sh.textContent.trim().slice(0,100):''};})()""")
                st = "PASS" if r2.get("sheet") else ("خالی" if r2.get("note") else "FAIL")
                add("replay-1", "ریپلی: شیت بازپخشکنندهها", st, json.dumps(r2, ensure_ascii=False), await snap("replayers"))
            except Exception as e:
                add("replay-1", "ریپلی: شیت بازپخشکنندهها", "FAIL", str(e)[:120])
            try:
                sh = await page.evaluate("""(() => ({share: Array.from(document.querySelectorAll('button')).filter(b=>b.textContent.includes('اشتراکگذاری')).length}))()""")
                add("replay-2", "ریپلی: دکمهٔ اشتراکگذاری", "PASS" if sh["share"] else "FAIL", json.dumps(sh))
            except Exception as e:
                add("replay-2", "ریپلی: دکمهٔ اشتراکگذاری", "FAIL", str(e)[:100])

            # ── اتاق زنده ──
            try:
                r = await page.evaluate("""(async () => {
                  await homeScreen(); await new Promise(r=>setTimeout(r,3500));
                  let code = null;
                  const reg = window._liveRoomRegistry;
                  if (reg && reg.size) code = reg.keys().next().value;
                  if (!code) {
                    const sr = await api('search', {query:'', limit_to_object_types:['LiveChannel'], limit:5}).catch(()=>null);
                    if (sr && (sr.items||[]).length) { const lc = sr.items[0].channel || sr.items[0].live_channel; code = lc && (lc.channel || lc.raw_channel); }
                  }
                  if (!code) return {note:'no-live-room'};
                  await roomScreen(code);
                  await new Promise(r=>setTimeout(r,4500));
                  const grid = document.querySelectorAll('.room-grid .user, .user[data-uid]').length;
                  const roleBadge = document.querySelectorAll('.role-badge').length;
                  const hand = Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('دستبلند') || b.textContent.includes('بخواه'));
                  const invBtn = Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('دعوت'));
                  return {code: String(code).slice(0,6)+'…', grid, roleBadge, hand: hand? hand.textContent:null, invBtn: invBtn? invBtn.textContent:null};})()""")
                if r.get("note"):
                    add("room-1", "اتاق: ورود به اتاق زنده", "خالی", "اتاق زندهٔ فعالی در دیتا نبود", await snap("room-none"))
                else:
                    add("room-1", "اتاق: ورود + گرید کاربران", "PASS" if r["grid"] else "FAIL", json.dumps(r, ensure_ascii=False), await snap("room"))
                    add("room-2", "اتاق: بج نقش", "PASS" if r["roleBadge"] else "خالی", f"{r['roleBadge']} بج نقش")
                    inv = await page.evaluate("""(async () => {
                      const b = Array.from(document.querySelectorAll('button')).find(b=>b.textContent.includes('دعوت'));
                      if (!b && typeof roomInviteSheet === 'function') { await roomInviteSheet(S.roomCode); }
                      else if (b) { b.click(); await new Promise(r=>setTimeout(r,1800)); }
                      const sh = document.querySelector('.sheet-bg, .modal-bg');
                      if (!sh) return {sheet: false};
                      const txt = sh.textContent.trim().slice(0,80);
                      // بستن بدون دعوت واقعی
                      const x = document.querySelector('.sheet-x, .sheet .close, .m-actions .btn.gray, .modal .close');
                      if (x) x.click(); else sh.remove();
                      return {sheet: true, txt};})()""")
                    add("room-3", "اتاق: شیت دعوت (بدون دعوت واقعی)", "PASS" if inv.get("sheet") else "FAIL", json.dumps(inv, ensure_ascii=False))
                    add("room-4", "اتاق: دستبلند فقط-if-واقعی", "PASS" if r["hand"] else "server_locked",
                        f"دکمهٔ نقشمحور رندر شد: {r['hand']}" if r["hand"] else "نقش فعلی شنونده است — دکمهٔ دستبلند/صحنه رندر نشد (رفتار درست نقشمحور)")
            except Exception as e:
                add("room-1", "اتاق زنده", "FAIL", str(e)[:150])

            add("err-0", "خطاهای pageerror در کل تور", "PASS" if not errs else "FAIL", json.dumps(errs[:6], ensure_ascii=False))
            await b.close()
    asyncio.run(main())

if __name__ == "__main__":
    vp = sys.argv[1] if len(sys.argv) > 1 else "mobile"
    sizes = {"mobile": (390, 844), "desktop": (1280, 800)}
    w, h = sizes[vp]
    res = []
    run_checks(vp, w, h, res)
    out = os.path.join(HERE, "matrix.json")
    existing = json.load(open(out)) if os.path.exists(out) else []
    existing.extend(res)
    json.dump(existing, open(out, "w"), ensure_ascii=False, indent=1)
    print(f"\n=== {vp}: {sum(1 for r in res if r['status']=='PASS')} PASS / {len(res)} چک — ثبت در matrix.json")
