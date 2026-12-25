import asyncio
from playwright.async_api import async_playwright
BASE="http://127.0.0.1:3210"; TOK=open("/tmp/ch_agent_token").read().strip(); UID=open("/tmp/ch_agent_uid").read().strip()
EXE="/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        pg = await (await b.new_context(viewport={"width":390,"height":844}, locale="fa-IR")).new_page()
        code=[]
        pg.on("response", lambda r: code.append((r.url.split("/api/")[-1], r.status)) if "/api/unfollow" in r.url else None)
        await pg.goto(BASE)
        await pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');location.reload()")
        await pg.wait_for_load_state("networkidle"); await pg.wait_for_timeout(4000)
        r = await pg.evaluate("api('unfollow', {user_id: 1721659832}).then(x=>({s:x.success, e:x.error_message||null}))")
        print("unfollow result:", r, code)
        # تایید state واقعی سرور: following_ids نباید شامل 1721659832 باشد
        m = await pg.evaluate("api('me', {return_following_ids: true}).then(x=>{const ids=(x.following_ids||[]).map(String);return {has:ids.includes('1721659832'), n:ids.length}})")
        print("server following_ids check:", m)
        await b.close()
asyncio.run(main())
