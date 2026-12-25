import asyncio, json
from playwright.async_api import async_playwright
BASE="http://127.0.0.1:3210"
tok=json.load(open('/root/reprobe/tok_110170018.json'))
TOK,UID=tok['auth_token'],tok['user_id']
EXE="/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width":390,"height":844}, locale="fa-IR")
        pg = await ctx.new_page()
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.removeItem('ch_room');localStorage.removeItem('ch_room_t');location.reload()")
        await pg.wait_for_timeout(6000)

        # ── تست ۱: پارس لینک دعوت (unit در صفحهٔ واقعی) ──
        r = await pg.evaluate("""(() => ({
          i:  !!parseChLink('https://www.clubhouse.com/i/جالیز/2OD29Xve'),
          iCode: parseChLink('https://www.clubhouse.com/i/جالیز/2OD29Xve')?.code,
          room: parseChLink('https://www.clubhouse.com/room/M4GJ70gW')?.code,
          chan: parseChLink('https://x.com/?channel=AbCd1234')?.code,
          own:  parseChLink('https://clubweb.cv/r/M4GJ70gW')?.code,
          raw:  parseChLink('M4GJ70gW')?.code,
          neg:  parseChLink('سلام دنیا'),
        }))()""")
        print("PARSE:", json.dumps(r, ensure_ascii=False))

        # ── تست ۲: resolve واقعی لینک کارفرما (جالیز/2OD29Xve) — اتاق منقضی → پیام فارسی صادقانه ──
        await pg.evaluate("resolveChLink('https://www.clubhouse.com/i/جالیز/2OD29Xve')")
        await pg.wait_for_timeout(3000)
        toast = await pg.evaluate("(()=>{const t=[...document.querySelectorAll('.toast')].map(x=>x.textContent);return t})()")
        print("TOAST after owner link:", json.dumps(toast, ensure_ascii=False))
        await pg.screenshot(path="shots/inv_owner_link_expired.png")
        # قدم بعد از توست: صفحهٔ خانه مانده باشد (نه اتاق توخالی)
        onHome = await pg.evaluate("!!document.getElementById('room-q')")
        print("stayed on home (honest):", onHome)

        # ── تست ۳: paste لینک در جستجوی اتاق → مسیر واقعی کاربر ──
        await pg.evaluate("""(() => { const q=document.getElementById('room-q'); q.value='https://www.clubhouse.com/i/جالیز/2OD29Xve'; })()""")
        await pg.evaluate("document.getElementById('room-q-go').click()")
        await pg.wait_for_timeout(3000)
        toast2 = await pg.evaluate("(()=>[...document.querySelectorAll('.toast')].map(x=>x.textContent))()")
        print("TOAST via search paste:", json.dumps(toast2, ensure_ascii=False))

        # ── تست ۴: لینک ?channel= در بوت URL وباپ ──
        await pg.goto(BASE + "/?channel=ZzTest999")
        await pg.wait_for_timeout(5000)
        toast3 = await pg.evaluate("(()=>[...document.querySelectorAll('.toast')].map(x=>x.textContent))()")
        print("TOAST boot ?channel:", json.dumps(toast3, ensure_ascii=False))

        # ── تست ۵: فالو از صفحهٔ هاوس ──
        clubs = json.loads(open('/tmp/clubs.json').read()) if False else None
        await pg.goto(BASE); await pg.wait_for_timeout(5000)
        scid = await pg.evaluate("""(async () => {
          const r = await api('get_user_social_clubs', {user_id: Number((localStorage.getItem('ch_uid')))}, {quiet:true});
          const l = (r.social_clubs || r.clubs || []);
          return l.length ? String(l[0].social_club_id || l[0].club_id) : null;
        })()""")
        print("my house:", scid)
        if scid:
            await pg.evaluate(f"clubScreen('{scid}')")
            await pg.wait_for_timeout(5000)
            # تب اعضا
            await pg.evaluate("[...document.querySelectorAll('.sc-tab')].find(b=>b.dataset.t==='tp-mem')?.click()")
            await pg.wait_for_timeout(4000)
            info = await pg.evaluate("""(() => {
              const rows=[...document.querySelectorAll('#tp-mem .hh-mrow')];
              return {rows: rows.length,
                followBtns: rows.map(r=>{const b=r.querySelector('.fb-follow');return b?{uid:b.dataset.fuid,label:b.textContent, followed:b.dataset.followed}:null}).filter(Boolean).slice(0,3)};
            })()""")
            print("MEMBERS:", json.dumps(info, ensure_ascii=False))
            await pg.evaluate("document.querySelector('#tp-mem').scrollIntoView()")
            await pg.screenshot(path="shots/house_members_follow.png")
            btn = info.get("followBtns") or []
            if btn:
                uid0 = btn[0]["uid"]
                # قبل از کلیک: آیا پروفایل باز میشد؟ کلیک روی دکمه
                await pg.evaluate(f"document.querySelector('#tp-mem .fb-follow[data-fuid=\\'{uid0}\\']').click()")
                await pg.wait_for_timeout(3000)
                st = await pg.evaluate(f"""(() => {{
                  const b=document.querySelector('#tp-mem .fb-follow[data-fuid=\\'{uid0}\\']');
                  const t=[...document.querySelectorAll('.toast')].map(x=>x.textContent);
                  return {{label: b?b.textContent:null, followed: b?b.dataset.followed:null, toasts:t,
                     stillInHouse: !!document.querySelector('#tp-mem'), onProfile: !!document.getElementById('op-page')||!!document.querySelector('.prof-hero')}};
                }})()""")
                print("AFTER FOLLOW:", json.dumps(st, ensure_ascii=False))
                await pg.screenshot(path="shots/house_follow_clicked.png")
                # revert (mutating حداقلی)
                await pg.evaluate(f"api('unfollow', {{user_id: Number('{uid0}')}})")
                await pg.wait_for_timeout(2000)
                chk = await pg.evaluate(f"(async()=>{{const r=await api('me',{{return_following_ids:true}},{{quiet:true}});return (r.following_ids||[]).includes(Number('{uid0}'))}})()")
                print("reverted (server):", chk)
            else:
                print("هیچ دکمهٔ فالو رندر نشد")
        await b.close()
asyncio.run(main())
