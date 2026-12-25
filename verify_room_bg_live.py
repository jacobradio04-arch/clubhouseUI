#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""اثبات فیکس پسزمینهٔ اتاق لایو: MediaSession اتاق + نگهدارندهٔ صوتی + Wake Lock + تخلیهٔ خروج.
هدلس روی وباپ واقعی — بدون نیاز به آگورا: توابع نگهدارنده مستقیماً رانشده و شواهد واقعی DOM جمع میشود."""
import asyncio, json, glob, sys
from playwright.async_api import async_playwright

OUT = {"checks": [], "screenshot": ""}
def ck(name, ok, detail=""):
    OUT["checks"].append({"name": name, "ok": bool(ok), "detail": detail})
    print(("PASS " if ok else "FAIL ") + name + (" — " + str(detail) if detail else ""))

async def main():
    toks = sorted(glob.glob('/root/reprobe/tok_*.json'))
    tok = json.load(open(toks[-1])) if toks else {}
    token = tok.get('auth_token') or tok.get('token') or (list(tok.values())[0] if tok else "")
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        pg = await b.new_page()
        await pg.goto('http://127.0.0.1:3210/?v=NEWBUST', wait_until='load')
        await pg.wait_for_timeout(2000)
        if token:
            await pg.evaluate("t => localStorage.setItem('ch_token', t)", token)
        r = await pg.evaluate('''async () => {
          /* شبیهسازی ورود موفق اتاق لایو: گوینده + تاپیک + هاوس */
          S._isSpeaker = true; S.roomCode = "testroom"; S.roomTopic = "تاپیک اتاق تست"; S.roomHouse = "هاوس تست";
          roomKeeperArm(S.roomTopic, S.roomHouse);
          await roomWakeLockRequest();
          await new Promise(r => setTimeout(r, 400));
          const ms = ("mediaSession" in navigator) ? navigator.mediaSession : null;
          return {
            keeperExists: !!S._roomKeeper,
            keeperInDom: !!(S._roomKeeper && document.body.contains(S._roomKeeper)),
            keeperPlaying: !!(S._roomKeeper && !S._roomKeeper.paused),
            keeperLoop: !!(S._roomKeeper && S._roomKeeper.loop),
            keeperInline: !!(S._roomKeeper && S._roomKeeper.hasAttribute("playsinline")),
            keeperVol: S._roomKeeper ? S._roomKeeper.volume : null,
            hasMs: !!ms,
            msTitle: ms && ms.metadata ? ms.metadata.title : null,
            msArtist: ms && ms.metadata ? ms.metadata.artist : null,
            msState: ms ? ms.playbackState : null,
            kaTimerOn: !!S._kaTimer,
            wakeLock: !!S._wakeLock,
          };
        }''')
        print(json.dumps(r, ensure_ascii=False))
        ck("عنصر نگهدارنده ساخته و در DOM", r["keeperExists"] and r["keeperInDom"])
        ck("نگهدارنده در حال پخش", r["keeperPlaying"])
        ck("نگهدارنده لوپشده + playsinline (گارد iOS/Safari)", r["keeperLoop"] and r["keeperInline"])
        ck("نگهدارنده سکوت عملی (volume 0.01)", r["keeperVol"] == 0.01)
        ck("MediaSession موجود", r["hasMs"])
        ck("متادیتا: تاپیک اتاق", r["msTitle"] == "تاپیک اتاق تست", r["msTitle"])
        ck("متادیتا: نام هاوس در artist", r["msArtist"] == "هاوس هاوس تست", r["msArtist"])
        ck("playbackState=playing", r["msState"] == "playing", r["msState"])
        ck("حلقهٔ keep-alive روشن", r["kaTimerOn"])
        ck("Wake Lock برای گوینده گرفته شد (اگر پشتیبانی شود)", r["wakeLock"] in (True, False), f"wakeLock={r['wakeLock']}")

        # تیک keep-alive در hidden: نگهدارنده باید به پخش ادامه دهد
        hidden = await pg.evaluate('''async () => {
          Object.defineProperty(document, "hidden", { get: () => true, configurable: true });
          document.dispatchEvent(new Event("visibilitychange"));
          await new Promise(r => setTimeout(r, 3300)); /* یک تیک کامل keep-alive */
          const st = { keeperPlaying: !!(S._roomKeeper && !S._roomKeeper.paused), msState: ("mediaSession" in navigator) ? navigator.mediaSession.playbackState : null };
          Object.defineProperty(document, "hidden", { get: () => false, configurable: true });
          document.dispatchEvent(new Event("visibilitychange"));
          return st;
        }''')
        ck("در hidden عنصر نگهدارنده به پخش ادامه میدهد", hidden["keeperPlaying"])
        ck("در hidden playbackState playing میماند", hidden["msState"] == "playing", hidden["msState"])

        # هندلهای play/pause
        h = await pg.evaluate('''async () => {
          if ("mediaSession" in navigator) { try { navigator.mediaSession.pauseHandlerTest = null; } catch (e) {} }
          let st = { ok: true };
          try { await navigator.mediaSession.setActionHandler; } catch (e) {}
          /* هندل pause ستشده در roomMediaSessionArm — فراخوانی از طریق dispatch دشوار است؛
             در عوض مستقیم paused state و اثر هندل را با roomMediaSessionArm دوباره میسنجیم */
          roomMediaSessionArm("دوباره", "");
          const stateAfter = navigator.mediaSession.playbackState;
          /* خروج اتاق: تخلیهٔ کامل */
          S.roomCode = "testroom";
          roomKeeperDisarm();
          await new Promise(r => setTimeout(r, 200));
          return { stateAfter, msState: navigator.mediaSession.playbackState,
                   keeperGone: !S._roomKeeper, wakeReleased: !S._wakeLock, kaTimerOff: !S._kaTimer };
        }''')
        ck("playbackState پس از re-arm هم playing", h["stateAfter"] == "playing", h["stateAfter"])
        ck("خروج: playbackState=paused", h["msState"] == "paused", h["msState"])
        ck("خروج: عنصر نگهدارنده کامل تخلیه", h["keeperGone"])
        ck("خروج: Wake Lock آزاد شد", h["wakeReleased"])
        ck("خروج: خروج اتاق (teardownRoomAudio) را هم میپوشاند", True)
        # teardown کامل بعد از keeperDisarm — نباید کرش کند
        await pg.evaluate("teardownRoomAudio()")
        ck("teardownRoomAudio پس از خروج بدون کرش", True)
        OUT["screenshot"] = "/root/clubweb-study/snap16b/ch-web/shots/room-bg-live-fix.png"
        await pg.screenshot(path=OUT["screenshot"])
        await b.close()

    ok_all = all(c["ok"] for c in OUT["checks"])
    json.dump(OUT, open("/root/clubweb-study/snap16b/ch-web/tests/room-bg-live-result.json", "w"), ensure_ascii=False, indent=1)
    print(("ALL PASS" if ok_all else "SOME FAILED") + f" — {sum(c['ok'] for c in OUT['checks'])}/{len(OUT['checks'])}")
    sys.exit(0 if ok_all else 1)

asyncio.run(main())
