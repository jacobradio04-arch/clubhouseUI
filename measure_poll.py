#!/usr/bin/env python3
# اندازهگیری نرخ درخواست در شبیهسازی ۵ دقیقه (شتاب ۶۰x) — قبل/بعد از SmartPoll
# fetch درون صفحه استاب میشود (هیچ درخواست واقعی به سرور کلابهاوس نمیرود — بدون مصرف توکن)
import json, subprocess, sys, time, shutil, os, re
from playwright.sync_api import sync_playwright

REPO = "/root/clubweb-study/snap16b/ch-web"
BASE_URL = {True: "http://127.0.0.1:3211", False: "http://127.0.0.1:3210"}

def start_before_server():
    d = "/tmp/poll_before"
    shutil.rmtree(d, ignore_errors=True)
    shutil.copytree(REPO + "/static", d + "/static")
    shutil.copy(REPO + "/server.py", d + "/server.py")
    shutil.copytree(REPO + "/auth", d + "/auth", ignore=shutil.ignore_patterns("__pycache__"))
    for f in os.listdir(REPO):
        if f.endswith(".json") and ("codes" in f or "audit" in f):
            shutil.copy(REPO + "/" + f, d + "/" + f)
    shutil.copy(REPO + "/backups/ts_1797547452/app.js", d + "/static/app.js")
    s = open(d + "/server.py", encoding="utf-8").read().replace("3210", "3211")
    open(d + "/server.py", "w", encoding="utf-8").write(s)
    p = subprocess.Popen([sys.executable, d + "/server.py"], cwd=d)
    for _ in range(30):
        time.sleep(0.5)
        try:
            import urllib.request
            if urllib.request.urlopen("http://127.0.0.1:3211/", timeout=2).status == 200:
                return p
        except Exception:
            pass
    raise RuntimeError("before-server up نشد")

INIT = """
(() => {
  const ACC = 60, T0 = Date.now();
  const orig = Date.now.bind(Date);
  Date.now = () => T0 + Math.round((orig() - T0) * ACC);
  const si = window.setInterval.bind(window), st = window.setTimeout.bind(window);
  window.setInterval = (f, d, ...a) => si(f, Math.max(40, Math.round((d||0)/ACC)), ...a);
  window.setTimeout = (f, d, ...a) => (typeof d === 'number' ? st(f, Math.max(30, Math.round(d/ACC)), ...a) : st(f, d, ...a));
  window.__reqs = [];
  const of_ = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = (u, o) => {
    const url = typeof u === 'string' ? u : (u && u.url) || '';
    const m = (o && o.method) || (u && u.method) || 'GET';
    const ep = String(url).replace('/api/', '').split('?')[0];
    window.__reqs.push(ep + '|' + m);
    return Promise.resolve(new Response(JSON.stringify({success: true}), {status: 200, headers: {'Content-Type': 'application/json'}}));
  };
  localStorage.setItem('ch_token', 'tok_sim');
  localStorage.setItem('ch_uid', '12345');
  localStorage.setItem('ch_room_t', String(Date.now()));
})();
"""

INIT_ROOM = INIT + "localStorage.setItem('ch_room', 'STUDY1');"
INIT_ACT = """
window.__keepAlive = setInterval(() => {
  document.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true}));
}, 15000); /* فعالیت هر ۱۵ ثانیهٔ مجازی — حالت خانهٔ فعال */
"""

def wait_virtual_5min(page):
    return page.evaluate("""(() => new Promise(res => {
      const t0 = Date.now(), i0 = window.__reqs.length;
      const iv = setInterval(() => {
        if (Date.now() - t0 >= 300000) {
          const reqs = window.__reqs.slice(i0);
          const byEp = {};
          reqs.forEach(r => byEp[r.split('|')[0]] = (byEp[r.split('|')[0]] || 0) + 1);
          clearInterval(iv);
          res({n: reqs.length, byEp: byEp, mode: (window.SmartPoll && window.SmartPoll.mode ? window.SmartPoll.mode() : 'n/a')});
        }
      }, 60);
    }))()""")

def run_scenario(pw, base, room, act, hidden):
    b = pw.chromium.launch(headless=True, args=["--no-sandbox"])
    ctx = b.new_context()
    init = INIT_ROOM if room else INIT
    if act: init += INIT_ACT
    ctx.add_init_script(init)
    pg = ctx.new_page()
    pg.goto(base + "/", timeout=30000)
    pg.wait_for_timeout(2500)  # بوت (۱۵۰ ثانیهٔ مجازی)
    if hidden:
        pg.evaluate("Object.defineProperty(document, 'hidden', {get: () => true}); Object.defineProperty(document, 'visibilityState', {get: () => 'hidden'});")
    r = wait_virtual_5min(pg)
    b.close()
    return r

def main():
    before_srv = start_before_server()
    res = {}
    try:
        with sync_playwright() as pw:
            for label, (room, act, hidden) in {
                "room_active": (True, True, False),
                "home_active": (False, True, False),
                "home_idle": (False, False, False),
                "room_hidden_tab": (True, False, True),
            }.items():
                res[label] = {
                    "before": run_scenario(pw, BASE_URL[True], room, act, hidden),
                    "after": run_scenario(pw, BASE_URL[False], room, act, hidden),
                }
                print(label, json.dumps(res[label], ensure_ascii=False))
    finally:
        before_srv.terminate()
    print("=== SUMMARY ===")
    print(json.dumps(res, ensure_ascii=False, indent=1))

main()
