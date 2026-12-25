import json, glob, asyncio, sys
sys.path.insert(0, ".")
from playwright.async_api import async_playwright

async def main():
    tok = json.load(open(sorted(glob.glob("/root/reprobe/tok_*.json"))[0]))
    token = tok.get("auth_token") or tok.get("token")
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 390, "height": 844})
        pg = await ctx.new_page()
        await pg.goto("http://127.0.0.1:3210/")
        await pg.evaluate(f"localStorage.setItem('ch_token', {json.dumps(token)})")
        await pg.goto("http://127.0.0.1:3210/")
        await pg.wait_for_timeout(9000)
        await pg.screenshot(path="shots/imgfix-home.png")
        # evidence: proxied images loaded?
        ev = await pg.evaluate("""() => {
          const imgs = [...document.querySelectorAll('img')];
          return { total: imgs.length, proxied: imgs.filter(i=>i.src.includes('/img-proxy/')).length,
                   directCF: imgs.filter(i=>i.src.includes('cloudfront')).length,
                   loaded: imgs.filter(i=>i.complete && i.naturalWidth > 0).length,
                   broken: imgs.filter(i=>i.complete && i.naturalWidth === 0).length };
        }""")
        print("HOME-EVIDENCE", json.dumps(ev))
        # profile screen (avatar)
        await pg.evaluate("typeof profileScreen === 'function' && profileScreen()")
        await pg.wait_for_timeout(6000)
        await pg.screenshot(path="shots/imgfix-profile.png")
        ev2 = await pg.evaluate("""() => {
          const imgs = [...document.querySelectorAll('img')];
          return { total: imgs.length, proxied: imgs.filter(i=>i.src.includes('/img-proxy/')).length,
                   loaded: imgs.filter(i=>i.complete && i.naturalWidth > 0).length,
                   broken: imgs.filter(i=>i.complete && i.naturalWidth === 0).length,
                   fbk: document.querySelectorAll('.img-fbk').length };
        }""")
        print("PROFILE-EVIDENCE", json.dumps(ev2))
        # error-fallback proof: force imgFail on a fake img
        fb = await pg.evaluate("""() => {
          const t = document.createElement('img');
          t.style.width='60px'; t.style.height='60px';
          t.src = 'https://d14u0p1qkech25.cloudfront.net/nonexistent_xyz_test';
          document.body.appendChild(t);
          return new Promise(r => t.onerror = () => { try { imgFail(t); } catch(e) { r('ERR '+e); return; }
            r('fallback=' + (document.querySelector('.img-fbk') ? 'span-gradient-ok' : 'none')); });
        }""")
        print("FALLBACK-EVIDENCE", fb)
        await b.close()

asyncio.run(main())
