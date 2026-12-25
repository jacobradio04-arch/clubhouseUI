#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""شات دکمهٔ «آرشیو» روی صفحهٔ ریپلی — join موک (بدون پراب upstream) + دکمهٔ آرشیو واقعی."""
import json
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3210"
OUT = "/root/ch-web-live/shots/archive-button.png"
JOIN = {
    "success": True, "channel": "TEST01",
    "topic": "آرشیو — تست نمایش دکمه",
    "source_channel": {"channel": "TEST01", "topic": "آرشیو — تست نمایش دکمه",
                       "social_club": {"social_club_id": 1, "name": "هاوس تست", "photo_url": None}},
    "audio_m3u8_url": "https://www.clubhouseapi.com/api/get_replay_playlist?uuid_key=00000000-0000-0000-0000-000000000000",
    "duration_ms": 960000, "users": [], "speaker_transitions": None,
}
STUB = """
window.__realFetch = window.fetch;
window.fetch = async (u, o) => {
  const s = String(u);
  if (s.indexOf('/api/join_replay_channel') !== -1) return new Response(JSON.stringify(__JOIN), {status: 200, headers: {'Content-Type': 'application/json'}});
  if (s.indexOf('/api/replay_active_ping') !== -1) return new Response(JSON.stringify({success: true}), {status: 200, headers: {'Content-Type': 'application/json'}});
  if (s.indexOf('/rp/00000000') !== -1) return new Response('#EXTM3U\\n', {status: 200});
  if (s.indexOf('/ra/') !== -1) return new Response('{}', {status: 200, headers: {'Content-Type': 'application/json'}});
  return __realFetch(u, o);
};
"""

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR").new_page()
    pg.goto(BASE, wait_until="domcontentloaded")
    pg.evaluate("localStorage.setItem('ch_token','stub-token');localStorage.setItem('ch_uid','123')")
    pg.evaluate("window.__JOIN = " + json.dumps(JOIN))
    pg.goto(BASE, wait_until="domcontentloaded")
    pg.wait_for_timeout(4000)
    pg.evaluate(STUB)
    pg.evaluate("(async () => { await __chunkLoad('app-profile.js'); joinReplay({channel: 'TEST01', topic: 'آرشیو — تست نمایش دکمه'}, null); })()")
    pg.wait_for_timeout(3000)
    ok = pg.evaluate("!!Array.from(document.querySelectorAll('#rp-acts button')).find(x => x.textContent === 'آرشیو')")
    print("archive button rendered:", ok)
    pg.evaluate("Array.from(document.querySelectorAll('#rp-acts button')).find(x => x.textContent === 'آرشیو').click()")
    pg.wait_for_timeout(1200)
    toast = pg.evaluate("(document.querySelector('.toast')||{textContent:''}).textContent")
    print("toast after enqueue:", toast)
    pg.screenshot(path=OUT)
    b.close()
print("saved", OUT)
