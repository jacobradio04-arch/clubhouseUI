# -*- coding: utf-8 -*-
"""اثبات ناوبری اتاق/ریپلی به سبک کلابهاوس: بازگشت ≠ خروج، پیل/قرص، خروج صریح، بازیابی رفرش.
اتاق شبیهسازی join موک (api و joinAudio استاب)؛ ریپلی با join_replay_channel موک."""
import asyncio, json, os
from playwright.async_api import async_playwright
BASE = "http://127.0.0.1:3210"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
BUST = "1797830300"

MOCK = """(async () => {
  window._calls = {};
  const real = api;
  window.api = async (ep, body) => {
    const k = String(ep).split('?')[0];
    window._calls[k] = (window._calls[k] || 0) + 1;
    if (k === 'join_channel') return { success: true, channel_id: 123, topic: 'اتاق آزمون ناوبری',
      users: [{ user_id: Number('%UID%'), name: 'من', is_moderator: true }], emoji_reaction_options: [] };
    if (k === 'get_channel') return { success: true, channel_id: 123, topic: 'اتاق آزمون ناوبری',
      users: [{ user_id: Number('%UID%'), name: 'من', is_moderator: true }] };
    if (k === 'get_channel_messages') return { success: true, messages: [], num_messages: 0 };
    if (k === 'leave_channel') return { success: true };
    if (k === 'active_ping' || k === 'replay_active_ping') return { success: true };
    if (k === 'join_replay_channel') return { success: true,
      audio_m3u8_url: 'https://replay-audio.clubhouseapi.com/v/x/playlist.m3u8?uuid_key=mockuuid0000',
      primary_speaker_list_url: '',
      source_channel: { topic: 'ریپلی آزمون ناوبری', social_club: { name: 'هاوس آزمون' } },
      all_primary_speaker_user_profiles: [], num_ever: 3 };
    return real(ep, body);
  };
  window.joinAudio = async (code, token, manual) => { S.agora = { connectionState: 'CONNECTED', leave: async () => { S.agora = null; } }; };
})()""".replace("%UID%", UID)

async def main():
    out = {}
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: errs.append(str(e)[:160]))
        await page.goto(BASE)
        await page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');"
                            "localStorage.removeItem('ch_room');localStorage.removeItem('ch_room_t');"
                            "localStorage.removeItem('ch_replay');localStorage.removeItem('ch_replay_t');")
        await page.goto(BASE)
        await page.wait_for_timeout(4000)
        await page.evaluate(MOCK)

        # ── مسیر اتاق: ورود ──
        await page.evaluate("roomScreen('TESTROOM')")
        await page.wait_for_timeout(2500)
        out["room_enter"] = await page.evaluate("""() => ({
          onRoom: !!document.getElementById('speakers'),
          code: S.roomCode,
          ping: !!S.pingTimer,
          agora: S.agora ? S.agora.connectionState : null,
          dock: !!document.getElementById('b-leave')})""")

        # ── بازگشت (دکمهٔ بالای صفحه) — نباید خروج باشد ──
        await page.click("#toplink")
        await page.wait_for_timeout(2600)
        pings0 = await page.evaluate("window._calls['active_ping'] || 0")
        await page.wait_for_timeout(2100)
        pings1 = await page.evaluate("window._calls['active_ping'] || 0")
        out["after_back"] = await page.evaluate("""() => ({
          screen: S._curScreen, onRoom: !!document.getElementById('speakers'),
          code: S.roomCode, ping: !!S.pingTimer,
          agora: S.agora ? S.agora.connectionState : null,
          pillMode: (document.getElementById('room-pill')||{}).dataset ? document.getElementById('room-pill').dataset.mode : null,
          pillLeave: (document.querySelector('#room-pill .rp-leave')||{}).textContent || null,
          mini: !!document.getElementById('mini-player'),
          leaveCalls: window._calls['leave_channel'] || 0})""")
        out["after_back"]["pingAdvances"] = pings1 > pings0
        await page.screenshot(path="shots/w15-back-pill.png")

        # ── برگشت به اتاق از پیل — بدون قطع صدا (joinAudio دوباره زده نشود) ──
        j0 = await page.evaluate("window._calls['join_channel'] || 0")
        await page.click("#room-pill .rp-info")
        await page.wait_for_timeout(2200)
        out["reenter_via_pill"] = await page.evaluate("""() => ({
          onRoom: !!document.getElementById('speakers'),
          code: S.roomCode,
          agora: S.agora ? S.agora.connectionState : null,
          pillHidden: !document.getElementById('room-pill')})""")

        # ── خروج صریح از اتاق (دکمهٔ داک) — تخلیهٔ کامل ──
        await page.click("#b-leave")
        await page.wait_for_timeout(1800)
        out["after_exit"] = await page.evaluate("""() => ({
          code: S.roomCode, ping: !!S.pingTimer, agora: S.agora,
          lsRoom: localStorage.getItem('ch_room'),
          pill: !!document.getElementById('room-pill'),
          mini: !!document.getElementById('mini-player'),
          leaveCalls: window._calls['leave_channel'] || 0,
          onHome: S._curScreen})""")

        # ── مسیر ریپلی: ورود، بازگشت ادامهٔ پخش، خروج صریح ──
        await page.evaluate("joinReplay({ channel: 'REPLAYX1', channel_id: 99 })")
        await page.wait_for_timeout(2200)
        out["replay_enter"] = await page.evaluate("""() => ({
          onReplay: !!document.querySelector('.rp-player'),
          st: !!S._replay && S._replay.code,
          ls: localStorage.getItem('ch_replay'),
          exitBtn: Array.from(document.querySelectorAll('#rp-acts .mini')).some(b => b.textContent === 'خروج از ریپلی')})""")
        # پخش موک: عنصر Audio را به پخششدگی میرسانیم
        await page.evaluate("""() => { const a = S._replayAudio;
          a.play = () => Promise.resolve();
          Object.defineProperty(a, 'paused', { get: () => false }); }""")
        await page.click("#toplink")  # بازگشت از ریپلی — نباید پخش را ببندد
        await page.wait_for_timeout(2600)
        out["replay_after_back"] = await page.evaluate("""() => ({
          screen: S._curScreen, stillPlaying: !!(S._replay && S._replayAudio && !S._replayAudio.paused),
          rpPing: !!S._pingTimer,
          mini: !!document.getElementById('mini-player'),
          miniMode: (document.getElementById('mini-player')||{textContent:''}).textContent.includes('ریپلی'),
          pillMode: (document.getElementById('room-pill')||null) ? document.getElementById('room-pill').dataset.mode : null})""")
        await page.screenshot(path="shots/w15-replay-pill.png")
        # خروج صریح از پیل ریپلی
        dbg = await page.evaluate("() => ({pill: !!document.getElementById('room-pill'), ov: !!document.querySelector('.sheet, .sheet-bg, .modal-bg'), rp: !!S._replay, paused: S._replay && S._replay.audio ? S._replay.audio.paused : null})")
        print("DBG_PILL", json.dumps(dbg, ensure_ascii=False))
        await page.click("#room-pill .rp-leave")
        await page.wait_for_timeout(1200)
        out["replay_after_exit"] = await page.evaluate("""() => ({
          st: S._replay, rpPing: !!S._pingTimer, ls: localStorage.getItem('ch_replay'),
          mini: !!document.getElementById('mini-player'), pill: !!document.getElementById('room-pill')})""")

        # ── بازیابی پس از رفرش واقعی: کلید تازهٔ ch_replay داخل صفحهٔ دیگر ──
        await page.evaluate("""() => { localStorage.setItem('ch_replay','REPLAYX1');
          localStorage.setItem('ch_replay_t', String(Date.now())); }""")
        await page.reload()
        await page.wait_for_timeout(7000)
        out["refresh_restore"] = await page.evaluate("""() => ({
          onReplayPage: !!document.querySelector('.rp-player'),
          bodyHint: (document.body.innerText||'').includes('بازپخش') || (document.body.innerText||'').includes('ریپلی'),
          curScreen: S._curScreen || null,
          lsT: !!localStorage.getItem('ch_replay_t')})""")
        await page.screenshot(path="shots/w15-restore.png")
        out["pageErrors"] = errs[:5]
        print(json.dumps(out, ensure_ascii=False, indent=1))
        await b.close()

asyncio.run(main())
