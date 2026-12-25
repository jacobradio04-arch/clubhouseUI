# اثبات هدلس سهفیکس: نگهدارندهٔ پسزمینه (hidden ۳۰ ثانیهای) + سقف ۳ زیرنویس + ضداسپم توست
import asyncio, json
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        pg = await b.new_page()
        await pg.goto('http://127.0.0.1:3210/', wait_until='load')
        await pg.wait_for_timeout(2500)
        r = await pg.evaluate('''async () => {
          window.__toasts = []; const t = toast;
          window.toast = m => { __toasts.push(String(m)); t(String(m)); };
          S._actx = new (window.AudioContext || window.webkitAudioContext)();
          await S._actx.resume();
          // نگهدارندهٔ اتاق واقعی روی صفحهٔ واقعی وباپ (بدون توکن — فقط مسیر نگهدارنده)
          roomKeeperArm("اتاق تست نگهدارنده", "هاوس تست");
          await __chunkLoad('app-room.js');
          await new Promise(r => setTimeout(r, 300));
          return {
            keeper: !!(S._roomKeeper && !S._roomKeeper.paused),
            ms: navigator.mediaSession.playbackState,
            msTitle: (navigator.mediaSession.metadata || {}).title || ""
          };
        }''')
        print('۱) نگهدارنده پس از arm:', json.dumps(r, ensure_ascii=False))
        # شبیهسازی freeze سیستمعامل: pause + suspend سپس hidden فوری
        r2 = await pg.evaluate('''() => {
          S._roomKeeper.pause(); try { S._actx.suspend(); } catch (e) {}
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
          document.dispatchEvent(new Event('visibilitychange'));
          return { resumedWithinTick: !S._roomKeeper.paused, actx: S._actx.state };
        }''')
        await pg.wait_for_timeout(600)
        r3 = await pg.evaluate('''() => ({
          keeper: !!(S._roomKeeper && !S._roomKeeper.paused),
          actx: S._actx.state,
          kaTimer: !!S._kaTimer,
          ms: navigator.mediaSession.playbackState
        })''')
        print('۲) بعد از hidden فوری:', json.dumps(r2, ensure_ascii=False), '→ پس از ۰.۶ث:', json.dumps(r3, ensure_ascii=False))
        # hidden ۳۰ ثانیهای کامل: نگهدارنده باید ادامه بدهد
        for i in range(6):
            await pg.evaluate('''() => { if (S._roomKeeper.paused) S._roomKeeper.pause(); try { S._actx.suspend(); } catch (e) {} }''')
            await pg.wait_for_timeout(5000)
            st = await pg.evaluate('''() => ({
              t: Math.round(performance.now()/1000),
              keeper: !!(S._roomKeeper && !S._roomKeeper.paused),
              actx: S._actx.state, ms: navigator.mediaSession.playbackState })''')
            print('   hidden', st['t'], 'ثانیه:', json.dumps(st, ensure_ascii=False))
        # سقف ۳ زیرنویس: تپ گویندهٔ چهارم روشن نشود + توست راهنما
        r4 = await pg.evaluate('''() => {
          __toasts.length = 0;
          S._cap = { on: {}, rec: {}, q: [], busy: {}, since: 0, pending: 0, err: false };
          for (let i = 1; i <= 4; i++) capToggleUser(String(1000 + i), "گویندهٔ " + i, "", null);
          return { onCount: capOnCount(), toasts: [...__toasts], onKeys: Object.keys(S._cap.on) };
        }''')
        print('۳) سقف زیرنویس:', json.dumps(r4, ensure_ascii=False))
        # ضداسپم: دو خطای همنوع → فقط یک توست، شمارندهٔ پنل بالا میرود
        r5 = await pg.evaluate('''() => {
          __toasts.length = 0;
          capErr("send", "ارسال چانک زیرنویس ناموفق بود — این قطعه رد شد");
          capErr("send", "ارسال چانک زیرنویس ناموفق بود — این قطعه رد شد");
          capErr("send", "ارسال چانک زیرنویس ناموفق بود — این قطعه رد شد");
          return { toasts: __toasts.length, errN: S._cap.errN, state: capStateTxt() };
        }''')
        print('۴) ضداسپم توست:', json.dumps(r5, ensure_ascii=False))
        await b.close()

asyncio.run(main())
