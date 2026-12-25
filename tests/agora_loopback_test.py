#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""تست قطعی loopback آگورا از سندباکس (egress خارج از ایران):
مرورگر ۱ (گوینده، توکن اکانت ۲ — 780017883) به کانال آگورا join میشود، ترک ساختگی سینوسی
از AudioContext میسازد و publish میکند؛ مرورگر ۲ (شنونده) همان کانال را میشنود و
remoteUser.audioTrack.getVolumeLevel را ۵ ثانیه میخواند. نتیجه: سطح > 0 ⇒ زنجیرهٔ ارسال سالم
(مشکل مالک = شبکهٔ ایران/UDP)؛ سطح = 0 ⇒ مشکل سمت ما. لاگ کامل publish هم گرفته میشود."""
import asyncio, json
from playwright.async_api import async_playwright

APPID = "938de3e8055e42b281bb8c6f69c21f78"
CH = "LOOPBACK" + str(int(__import__("time").time()))[-6:]
SDK = "https://download.agora.io/sdk/release/AgoraRTC_N-4.20.0.js"

JOIN_PAGE = """<html><body>loopback</body></html>"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(headless=True, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
        results = {}
        async def make_ctx(label):
            ctx = await b.new_context(viewport={"width": 500, "height": 400})
            pg = await ctx.new_page()
            await pg.set_content(JOIN_PAGE)
            await pg.add_script_tag(url="https://download.agora.io/sdk/release/AgoraRTC_N-4.20.0.js")
            return pg
        pgS = await make_ctx("speaker")
        pgL = await make_ctx("listener")

        # ── گوینده: join + ترک سینوسی از AudioContext (بدون میک واقعی) ──
        res_s = await pgS.evaluate("""async () => {
          const log = [];
          const A = window.AgoraRTC;
          const cli = A.createClient({mode:"live", codec:"vp8"});
          await cli.setClientRole("host");
          let uid;
          try { uid = await cli.join("938de3e8055e42b281bb8c6f69c21f78", """ + json.dumps(CH) + """, null, 780017883); }
          catch (e1) { log.push("join with uid failed: " + e1.message); return {ok:false, log}; }
          log.push("joined host uid=780017883");
          const actx = new AudioContext();
          const oscN = actx.createOscillator();
          oscN.frequency.value = 440;
          const dest = actx.createMediaStreamDestination();
          oscN.connect(dest);
          oscN.start();
          const track = await A.createCustomAudioTrack({mediaStreamTrack: dest.stream.getAudioTracks()[0]});
          await cli.publish([track]);
          log.push("published synthetic 440Hz track");
          return {ok:true, log};
        }""")
        print("SPEAKER:", json.dumps(res_pgl, ensure_ascii=False) if False else json.dumps(res_s, ensure_ascii=False)[:800])

        # ── شنونده: join audience بدون توکن، subscribe، سطح صدا ۵ ثانیه ──
        res_l = await pgL.evaluate("""async () => {
          const log = [];
          const A = window.AgoraRTC;
          const cli = A.createClient({mode:"live", codec:"vp8"});
          await cli.setClientRole("audience");
          await cli.join("938de3e8055e42b281bb8c6f69c21f78", %s, null, 99001);
          let levels = [];
          const volOf = () => new Promise(res => {
            let max = 0;
            const t0 = Date.now();
            const tick = () => {
              const us = cli.remoteUsers || [];
              let m = 0;
              us.forEach(u => { try { const l = u.audioTrack ? u.audioTrack.getVolumeLevel() : 0; if (l > m) m = l; } catch (e) {} });
              max = Math.max(max, m);
              if (Date.now() - t0 < 5000) setTimeout(tick, 200); else res({max: max, users: us.length});
            };
            tick();
          });
          const sub = async (user) => { try { await cli.subscribe(user, "audio"); } catch (e) {} };
          cli.on("user-published", sub);
          return await volOf();
        }""" % json.dumps(CH))
        print("LISTENER 5s:", json.dumps(res_l, ensure_ascii=False)[:300])
        print("VERDICT:", "SEND-CHAIN OK (سطح > 0 — مشکل = شبکه ایران/UDP)" if isinstance(res_l, dict) and res_l.get("max",0) > 0 else "LEVEL 0 — مشکل سمت ما")
        await pgS.evaluate("0")
asyncio.run(main())
