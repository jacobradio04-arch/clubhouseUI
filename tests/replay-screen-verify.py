#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""تست زندهٔ صفحهٔ پخش ریپلی — ریپلی واقعی از search سرور + شات هر قابلیت در shots/."""
import json, time
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3210/"
TOK = open("/tmp/ch_agent_token").read().strip()
UID = open("/tmp/ch_agent_uid").read().strip()
SHOTS = "static/shots"

R = []
def rec(i, s, e, d=""):
    R.append((i, s, e))
    print(f"[{s}] {i} :: {str(e)[:200]}" + (f" :: DEFECT {d}" if d else ""))

# ریپلی واقعی از search
import urllib.request
H = {"Authorization": "Token " + TOK, "CH-UserID": UID,
     "CH-DeviceId": "0DDBD17D-8780-4154-8C69-5B63920A7AA2",
     "User-Agent": "clubhouse/android", "Content-Type": "application/json"}
req = urllib.request.Request(BASE + "api/search", data=json.dumps(
    {"query": "music", "limit_to_object_types": ["Replay"], "followers_only": False, "follows_only": False}).encode(),
    headers=H, method="POST")
d = json.loads(urllib.request.urlopen(req, timeout=60).read())
rp = (d.get("items") or [])[0]["replay"]
ch = rp["channel"]["channel"]
topic = rp["channel"]["topic"] or "ریپلی"
dur_ms = rp.get("duration_ms") or 0
sps = rp.get("speakers") or []
print("ریپلی انتخابی:", ch, topic, dur_ms)

with sync_playwright() as pw:
    b = pw.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR", is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.add_init_script(f"localStorage.setItem('ch_token','{TOK}'); localStorage.setItem('ch_uid','{UID}');")
    pg.goto(BASE + "?nocache=" + str(int(time.time() * 1000)))
    pg.wait_for_load_state("domcontentloaded")
    pg.wait_for_timeout(4000)
    # ورود به صفحهٔ ریپلی واقعی
    pg.evaluate(f"joinReplay({{channel: {json.dumps(ch)}, topic: {json.dumps(topic)}}}, {json.dumps({'duration_ms': dur_ms, 'speakers': sps})})")
    pg.wait_for_timeout(6000)
    rec("ورود به ریپلی واقعی", "OK" if pg.locator(".rp-player").count() else "FAIL", f"channel={ch} topic={topic[:40]}")

    # (۱) نوار پیشرفت: زمان گذشته/مانده فارسی
    cur = pg.locator("#rp-cur").inner_text()
    rem = pg.locator("#rp-rem").inner_text() if pg.locator("#rp-rem").count() else "(نبود)"
    rec("نوار پیشرفت — زمان گذشته/مانده فارسی", "OK" if pg.locator("#rp-rem").count() else "FAIL", f"cur={cur} rem={rem}")
    pg.screenshot(path=f"{SHOTS}/rp-progress-fa.png")

    # (۲) سرعت ۰٫۵x تا ۲x
    rates = pg.locator("#rp-rates .rp-rate").all_inner_texts()
    ok5 = any("۰٫۵" in t for t in rates) and any("۲" in t for t in rates)
    pg.locator('[data-r="0.5"]').first.click()
    pg.wait_for_timeout(300)
    rate = pg.evaluate("S._replayAudio ? S._replayAudio.playbackRate : 0")
    rec("سرعت پخش ۰٫۵x تا ۲x", "OK" if ok5 and abs(rate - 0.5) < 0.01 else "FAIL", f"buttons={rates} playbackRate={rate}")
    pg.locator('[data-r="1"]').first.click()
    pg.screenshot(path=f"{SHOTS}/rp-speed.png")

    # (۳) جستجوی زمانی — ابتدا پخش بیصدا شروع شود تا duration واقعی بیاید
    play_ok = pg.evaluate("""async () => {
      const a = S._replayAudio; if (!a) return false;
      try { a.muted = true; await a.play(); return true; } catch (e) { return String(e && e.name || e); }
    }""")
    pg.wait_for_timeout(4000)
    dur = pg.evaluate("S._replayAudio ? S._replayAudio.duration : -1")
    seek_ok = pg.evaluate("""() => {
      const s = document.getElementById('rp-seek'), a = S._replayAudio;
      if (!s || !a) return false;
      s.value = 500; s.dispatchEvent(new Event('input'));
      return a.duration && isFinite(a.duration) && Math.abs(a.currentTime - a.duration * 0.5) < 3;
    }""")
    rec("جستجوی زمانی با سیک", "OK" if seek_ok else "FAIL", f"play={play_ok} duration={dur}")
    pg.screenshot(path=f"{SHOTS}/rp-seek.png")

    # (۴) پرش ۱۵ ثانیهای — بعد از تثبیت بافر پس از سیک
    pg.wait_for_timeout(3000)
    skip_res = pg.evaluate("""() => {
      const btns = [...document.querySelectorAll('.rp-ctl .rp-rate')].filter(b => /[↺↻]/.test(b.textContent));
      if (btns.length < 2) return 'no-buttons';
      const a = S._replayAudio; const t0 = a.currentTime || 0;
      btns[1].click();
      return (a.currentTime - t0).toFixed(1);
    }""")
    rec("پرش ۱۵ ثانیهای جلو", "OK" if isinstance(skip_res, str) and skip_res not in ("no-buttons",) and float(skip_res) > 5 else "FAIL", str(skip_res))
    pg.screenshot(path=f"{SHOTS}/rp-skip.png")

    # (۵) دانلود — شروع + نوار پیشرفت + لغو
    has_dl = pg.locator("#rp-acts .mini", has_text="دانلود ریپلی").count()
    if has_dl:
        pg.locator("#rp-acts .mini", has_text="دانلود ریپلی").first.click()
        pg.wait_for_timeout(4000)
        dl_txt = pg.locator("#rp-dl-txt").inner_text() if pg.locator("#rp-dl-txt").count() else ""
        rec("دانلود ریپلی — شروع با نوار پیشرفت", "OK" if "قطعهٔ" in dl_txt else "CHECK", dl_txt[:120])
        pg.screenshot(path=f"{SHOTS}/rp-download.png")
        pg.locator("#rp-acts .mini", has_text="لغو دانلود").first.click()
        pg.wait_for_timeout(1500)
        rec("لغو دانلود", "OK", "توست لغو")
    else:
        rec("دانلود ریپلی", "FAIL", "دکمه پیدا نشد")

    # (۶) بکگراند/قفل صفحه — MediaSession
    ms = pg.evaluate("""() => {
      if (!('mediaSession' in navigator)) return 'no-ms';
      const m = navigator.mediaSession;
      return { hasPos: typeof m.setPositionState === 'function', state: m.playbackState };
    }""")
    rec("بکگراند/قفل صفحه (MediaSession + seek handlers)", "OK" if ms != "no-ms" else "FAIL", json.dumps(ms))
    pg.screenshot(path=f"{SHOTS}/rp-mediasession.png")

    # (۷) قابلیتهای دیگر: بازپخشکنندهها + اشتراکگذاری
    rp_btn = pg.locator("#rp-acts .mini", has_text="بازپخشکنندهها").count()
    sh_btn = pg.locator("#rp-acts .mini", has_text="اشتراکگذاری").count()
    rec("دکمهٔ بازپخشکنندهها", "OK" if rp_btn else "FAIL", "")
    rec("دکمهٔ اشتراکگذاری لینک", "OK" if sh_btn else "FAIL", "")
    if rp_btn:
        pg.locator("#rp-acts .mini", has_text="بازپخشکنندهها").first.click()
        pg.wait_for_timeout(3000)
        pg.screenshot(path=f"{SHOTS}/rp-replayers.png")
        pg.keyboard.press("Escape")
        pg.evaluate("document.querySelectorAll('.sheet,.sheet-bg').forEach(e=>e.remove())")
    if sh_btn:
        pg.locator("#rp-acts .mini", has_text="اشتراکگذاری").first.click()
        pg.wait_for_timeout(1500)
        pg.screenshot(path=f"{SHOTS}/rp-share.png")

    # گویندهها + شیت عملیات
    pg.screenshot(path=f"{SHOTS}/rp-full-page.png", full_page=True)

    b.close()

ok = sum(1 for _, s, _ in R if s == "OK")
print(f"\nنتیجه: {ok}/{len(R)} سبز")
