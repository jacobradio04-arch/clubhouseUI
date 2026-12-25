# اثبات پسزمینهٔ صدا: visibilitychange مصنوعی روی صفحات واقعی وباپ + keep-alive
import asyncio, json, glob
from playwright.async_api import async_playwright

async def main():
    tok = json.load(open(sorted(glob.glob('/root/reprobe/tok_*.json'))[0]))
    token = tok.get('auth_token') or tok.get('token') or list(tok.values())[0]
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page()
        await pg.goto('http://127.0.0.1:3210/?v=1798200007', wait_until='load')
        await pg.wait_for_timeout(2500)
        # توکن + ساخت صدای واقعی روی صفحات واقعی: اتاق (S._bgAudio با MediaStream از AudioContext) + ریپلی (عنصر Audio)
        r = await pg.evaluate('''async (token) => {
          localStorage.setItem('ch_token', token);
          // از S سراسری اسکریپت استفاده میشود
          S._actx = new (window.AudioContext || window.webkitAudioContext)();
          await S._actx.resume();
          // صدای اتاق: MediaStream واقعی (همان مسیر Agora → MediaStreamTrack → element)
          const osc = S._actx.createOscillator(); const dst = S._actx.createMediaStreamDestination();
          osc.connect(dst); osc.start();
          S._bgAudio = document.createElement('audio'); S._bgAudio.autoplay = true; S._bgAudio.muted = true;
          S._bgAudio.srcObject = dst.stream; document.body.appendChild(S._bgAudio);
          await S._bgAudio.play();
          // صدای ریپلی: عنصر Audio با حلقهٔ سکوت واقعی (data URI)
          const N = 44100, buf = new Int16Array(N).fill(0);
          let wav = 'RIII'; // ساختن wav دستی
          const view = new DataView(new ArrayBuffer(44 + buf.length*2));
          const w = (o,s) => { for (let i=0;i<s.length;i++) view.setUint8(o+i, s.charCodeAt(i)); };
          w(0,'RIFF'); view.setUint32(4,36+buf.length*2,true); w(8,'WAVEfmt ');
          view.setUint32(16,16,true); view.setUint16(20,1,true); view.setUint16(22,1,true);
          view.setUint32(24,44100,true); view.setUint32(28,88200,true); view.setUint16(32,2,true); view.setUint16(34,16,true);
          w(36,'data'); view.setUint32(40,buf.length*2,true);
          for (let i=0;i<buf.length;i++) view.setInt16(44+i*2,0,true);
          const url = URL.createObjectURL(new Blob([view], {type:'audio/wav'}));
          S._replayAudio = new Audio(url); S._replayAudio.loop = true; S._replayAudio.muted = true;
          await S._replayAudio.play();
          const state = () => ({
            bgPlaying: S._bgAudio && !S._bgAudio.paused,
            rpPlaying: S._replayAudio && !S._replayAudio.paused,
            actx: S._actx.state,
            kaOn: !!S._kaTimer
          });
          return state();
        }''', token)
        print('پیش از پسزمینه:', json.dumps(r, ensure_ascii=False))
        # visibilitychange مصنوعی hidden
        r2 = await pg.evaluate('''() => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
          document.dispatchEvent(new Event('visibilitychange'));
          return { kaOn: !!S._kaTimer };
        }''')
        print('بعد از hidden:', json.dumps(r2, ensure_ascii=False))
        await pg.wait_for_timeout(4000)
        # شبیهسازی suspend سیستمعامل: هر دو عنصر pause و ctx suspend میشوند — keep-alive باید احیا کند
        r3 = await pg.evaluate('''() => {
          S._bgAudio.pause(); S._replayAudio.pause();
          try { S._actx.suspend(); } catch (e) {}
          return 'سیموله شد';
        }''')
        print(r3)
        await pg.wait_for_timeout(4500)  # یک تیک keep-alive (۳ ثانیه) بگذرد
        r4 = await pg.evaluate('''() => {
          return { bgPlaying: !S._bgAudio.paused, rpPlaying: !S._replayAudio.paused, actx: S._actx.state };
        }''')
        print('در پسزمینه بعد از تیک keep-alive:', json.dumps(r4, ensure_ascii=False))
        # بازگشت به جلو
        r5 = await pg.evaluate('''() => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
          document.dispatchEvent(new Event('visibilitychange'));
          return { kaOn: !!S._kaTimer };
        }''')
        print('بعد از visible:', json.dumps(r5, ensure_ascii=False))
        r6 = await pg.evaluate('''() => {
          return { bgPlaying: !S._bgAudio.paused, rpPlaying: !S._replayAudio.paused, actx: S._actx.state,
                   diag: (window.diagBuf || []).slice(-6) };
        }''')
        print('نهایی:', json.dumps(r6, ensure_ascii=False))
        ok = r4['bgPlaying'] and r4['rpPlaying'] and r6['bgPlaying'] and r6['rpPlaying'] and r6['actx'] == 'running'
        print('نتیجه:', 'سبز — صدا در پسزمینه قطع نشد' if ok else 'قرمز')
        await b.close()
        raise SystemExit(0 if ok else 1)

asyncio.run(main())
