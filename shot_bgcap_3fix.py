# اسکرین اثبات: پنل زیرنویس با شمارندهٔ خطا + توست راهنمای سقف ۳ زیرنویس (توابع واقعی)
import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        pg = await b.new_page(viewport={'width': 390, 'height': 844})
        await pg.goto('http://127.0.0.1:3210/', wait_until='load')
        await pg.wait_for_timeout(2000)
        await pg.evaluate('''async () => {
          await __chunkLoad('app-room.js');
          document.body.innerHTML = `
            <div style="font-family:-apple-system,sans-serif;max-width:390px;margin:0 auto;padding:12px;direction:rtl">
              <div class="note" style="margin:8px 0">پنل زیرنویس زندهٔ اتاق — شبیهسازی با توابع واقعی app-room.js</div>
              <div id="cap-state" style="font-size:13px;color:#667;margin:6px 0">خاموش</div>
              <div id="cap-users"></div>
            </div>`;
          S._cap = { on: {}, rec: {}, q: [], busy: {}, since: 0, pending: 0, err: false };
          window.__toasts = []; const t = toast;
          window.toast = m => { __toasts.push(String(m)); t(String(m)); };
          const users = [["1001","گویندهٔ الف"],["1002","گویندهٔ ب"],["1003","گویندهٔ پ"],["1004","گویندهٔ ت"],["1005","گویندهٔ ث"]];
          document.getElementById("cap-users").innerHTML = users.map(u =>
            `<button class="cap-u" data-uid="${u[0]}" data-name="${u[1]}" style="display:flex;align-items:center;gap:8px;padding:10px;border:0;border-bottom:1px solid #eee;background:none;font-size:16px;width:100%">${u[1]}</button>`).join("");
          document.querySelectorAll("#cap-users .cap-u").forEach(b => { b.onclick = () => capToggleUser(b.dataset.uid, b.dataset.name, "", b); });
        }''')
        # ۳ گوینده روشن، تپ نفر چهارم و پنجم → توست راهنما، روشن نمیشود
        for uid, name in [("1001","الف"),("1002","ب"),("1003","پ"),("1004","ت"),("1005","ث")]:
            await pg.evaluate('([u,n]) => { document.querySelector(`.cap-u[data-uid="${u}"]`).click(); }', [uid, name])
            await pg.wait_for_timeout(300)
        await pg.evaluate('''() => {
          capErr("track", "ترک صوتی این گوینده پیدا نشد — زیرنویسش روشن ماند ولی فعلاً چیزی ضبط نمیشود");
          capErr("track", "ترک صوتی این گوینده پیدا نشد — زیرنویسش روشن ماند ولی فعلاً چیزی ضبط نمیشود");
          capPaintState();
          return { state: document.getElementById("cap-state").textContent, toasts: __toasts, on: capOnCount() };
        }''')
        print(await pg.evaluate('() => ({ state: document.getElementById("cap-state").textContent, toasts: __toasts, on: capOnCount() })'))
        await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/bgcap-fix-toast.png')
        await b.close()

asyncio.run(main())
