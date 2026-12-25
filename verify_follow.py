# -*- coding: utf-8 -*-
"""اثبات هدلس باگ فالو: وضعیت واقعی سرور در همهٔ ردیفها — دنبالشده/آنفالو/فالو مجدد.
واقعی: بدون موک برای follow/unfollow/me — فقط یک چرخهٔ آنفالو/فالو مجدد روی یک کاربر واقعی."""
import asyncio, json
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
BUST = "1797831001"

async def main():
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        pg = await ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(BASE + "/static/index.html?v=" + BUST)
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}'); localStorage.setItem('ch_uid','{UID}')")
        await pg.goto(BASE + "/static/index.html?v=" + BUST)
        await pg.wait_for_timeout(3500)
        # 1) سینک فالواستور با سرور
        st = await pg.evaluate("() => ({synced: followStore.synced, n: followStore.set.size})")
        out["sync"] = st
        assert st["synced"] is True and st["n"] > 0, "فالواستور سینک نشد"
        # 2) صفحهٔ دوستان — ردیفهای userRow با وضعیت واقعی سرور رندر میشوند؛
        #    ردیف آزمون: userRow برای یک کاربر واقعی فالوشده (با فلگ follows_me سرور اگر باشد)
        tgt = await pg.evaluate("""async () => {
          const id = Number([...followStore.set][0]);
          const pr = await api('get_profile', {user_id: id}, {quiet:true}).catch(()=>null);
          const u = pr && pr.user_profile ? pr.user_profile : {user_id: id, name: 'کاربر آزمون'};
          const host = document.createElement('div'); host.id='probe-row'; document.body.appendChild(host);
          host.appendChild(userRow(u));
          const b = host.querySelector('.fb-follow');
          return {id: String(id), text: b.textContent, followed: b.dataset.followed,
                  follows_me: u.follows_me === true, badge: (host.querySelector('.fb-back')||{}).textContent || null};
        }""")
        out["probe_row"] = tgt
        assert tgt["followed"] == "1" and tgt["text"] == "دنبالشده", "ردیف کاربر واقعی فالوشده حالت دنبال نشده نشان میدهد"
        target = {"id": tgt["id"], "text": tgt["text"]}
        if tgt["follows_me"] and not tgt["badge"]:
            raise AssertionError("بج متقابل برای کسی که ما را دنبال کرده رندر نشد")
        # 3) آنفالو با endpoint واقعی روی همان کاربر
        await pg.evaluate("""(id) => { document.querySelector('.fb-follow[data-fuid="'+id+'"]').click(); }""", target["id"])
        await pg.wait_for_timeout(2500)
        after_unf = await pg.evaluate("""(id) => { const b=document.querySelector('.fb-follow[data-fuid="'+id+'"]'); return {text: b.textContent, followed: b.dataset.followed, inStore: followStore.has(id)}; }""", target["id"])
        out["after_unfollow"] = after_unf
        assert after_unf["followed"] == "0" and after_unf["inStore"] is False and after_unf["text"] == "دنبال", "آنفالو وضعیت را درست نکرد"
        # 4) فالو مجدد
        await pg.evaluate("""(id) => { document.querySelector('.fb-follow[data-fuid="'+id+'"]').click(); }""", target["id"])
        await pg.wait_for_timeout(2500)
        after_ref = await pg.evaluate("""(id) => { const b=document.querySelector('.fb-follow[data-fuid="'+id+'"]'); return {text: b.textContent, followed: b.dataset.followed, inStore: followStore.has(id)}; }""", target["id"])
        out["after_refollow"] = after_ref
        assert after_ref["followed"] == "1" and after_ref["inStore"] is True and after_ref["text"] == "دنبالشده", "فالو مجدد وضعیت را درست نکرد"
        # 5) بج متقابل: پروفایل کسی که follows_me دارد (از لیست متقابلهای سرور)
        mut = await pg.evaluate("""async () => {
          const r = await api('get_mutual_follows', {user_id: Number(S.uid)}, {quiet:true}).catch(()=>null);
          const u = r && (r.following || r.users || r.mutual_follows || []).find(x => x && x.user_id && x.follows_me);
          return u ? {id: String(u.user_id), follows_me: u.follows_me} : null;
        }""")
        out["mutual_probe"] = mut
        if mut:
            await pg.evaluate("friendsScreen()")
            await pg.wait_for_timeout(3000)
            badge = await pg.evaluate("""(id) => {
              const row = [...document.querySelectorAll('.row-cell,.card')].find(c => c.querySelector('.fb-follow[data-fuid="'+id+'"]'));
              if (!row) return null;
              return {badge: (row.querySelector('.fb-back')||{}).textContent || null, btn: row.querySelector('.fb-follow[data-fuid="'+id+'"]').textContent};
            }""", mut["id"])
            out["mutual_badge"] = badge
            if badge: assert badge["badge"] == "متقابل", "بج متقابل رندر نشد"
        await pg.screenshot(path="shots/verify_follow_state.png", full_page=True)
        assert not errs, "pageerror: " + "; ".join(errs[:3])
        await b.close()
    print(json.dumps(out, ensure_ascii=False, indent=1))
    print("PROOF_OK")

asyncio.run(main())
