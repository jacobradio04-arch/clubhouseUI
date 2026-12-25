import asyncio, json
from playwright.async_api import async_playwright
BASE="http://127.0.0.1:3210"
tok=json.load(open('/root/reprobe/tok_110170018.json'))
T,U=tok['auth_token'],tok['user_id']
EXE="/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        pg = await (await b.new_context(viewport={"width":390,"height":844}, locale="fa-IR")).new_page()
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{T}');localStorage.setItem('ch_uid','{U}');localStorage.removeItem('ch_room');localStorage.removeItem('ch_room_t');location.reload()")
        await pg.wait_for_timeout(6000)
        await pg.evaluate("clubScreen('1106414745')")
        await pg.wait_for_timeout(5000)
        await pg.evaluate("[...document.querySelectorAll('.sc-tab')].find(b=>b.dataset.t==='tp-mem')?.click()")
        await pg.wait_for_timeout(4000)
        info = await pg.evaluate("""(() => {
          const rows=[...document.querySelectorAll('#mem-box > div')];
          const btns=[...document.querySelectorAll('#mem-box .fb-follow')];
          return {rows: rows.length, btns: btns.length,
            sample: btns.slice(0,3).map(b=>({uid:b.dataset.fuid,label:b.textContent,followed:b.dataset.followed}))};
        })()""")
        print("MEMBERS:", json.dumps(info, ensure_ascii=False))
        await pg.evaluate("document.getElementById('mem-box').scrollIntoView()")
        await pg.wait_for_timeout(500)
        await pg.screenshot(path="shots/house_members_follow.png")
        btns = info.get("sample") or []
        if btns:
            uid0 = btns[0]["uid"]
            await pg.evaluate(f"document.querySelector('#mem-box .fb-follow[data-fuid=\"{uid0}\"]').click()")
            await pg.wait_for_timeout(3500)
            st = await pg.evaluate(f"""(() => {{
              const b=document.querySelector('#mem-box .fb-follow[data-fuid="{uid0}"]');
              const t=[...document.querySelectorAll('.toast')].map(x=>x.textContent);
              return {{label:b?b.textContent:null, followed:b?b.dataset.followed:null, toasts:t,
                 stayedInHouse: !!document.getElementById('mem-box'), onProfile: !!document.getElementById('op-page')}};
            }})()""")
            print("AFTER FOLLOW TAP:", json.dumps(st, ensure_ascii=False))
            await pg.screenshot(path="shots/house_follow_clicked.png")
            # اثبات سرور
            srv = await pg.evaluate(f"(async()=>{{const r=await api('me',{{return_following_ids:true}},{{quiet:true}});return {{ids:(r.following_ids||[]).map(String), has:(r.following_ids||[]).includes(Number('{uid0}'))}}}})()")
            print("SERVER following_ids:", json.dumps(srv))
            # revert
            await pg.evaluate(f"api('unfollow', {{user_id: Number('{uid0}')}})")
            await pg.wait_for_timeout(2500)
            chk = await pg.evaluate(f"(async()=>{{const r=await api('me',{{return_following_ids:true}},{{quiet:true}});return (r.following_ids||[]).includes(Number('{uid0}'))}})()")
            print("reverted (server):", chk)
            # status دکمه بعد از revert رفرش صفحه — رندر دوباره اعضا
        else:
            print("NO follow buttons rendered")
        await b.close()
asyncio.run(main())
