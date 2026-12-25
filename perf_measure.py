#!/usr/bin/env python3
"""اندازهگیری واقعی boot: زمان تا اولین رندر #app، تعداد/ترتیب درخواستها، بایت منتقلشده."""
import json, sys, time
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:3210/"
LABEL = sys.argv[1] if len(sys.argv) > 1 else "run"
OUT = sys.argv[2] if len(sys.argv) > 2 else None

reqs = []
def run():
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 390, "height": 844})
        page = ctx.new_page()
        t0 = time.time()
        page.on("request", lambda r: reqs.append({"t": round((time.time()-t0)*1000), "url": r.url[:140], "method": r.method}))
        sizes = {}
        page.on("response", lambda r: sizes.update({r.url: 0}))
        page.on("responsefinished", lambda r: None) if False else None
        # capture transfer size via CDP
        cdp = ctx.new_cdp_session(page)
        cdp.send("Network.enable")
        transferred = {}
        def on_load(ev):
            for m in ev.get("metrics", []):
                pass
        first_render = [None]
        ctx.add_init_script("""
            window.__firstRender = null;
            const mo = new MutationObserver(() => {
              const a = document.getElementById('app');
              if (a && a.innerHTML.trim().length > 40 && window.__firstRender === null) {
                window.__firstRender = performance.now();
              }
            });
            mo.observe(document.documentElement, {childList: true, subtree: true, characterData: true});
        """)
        cdp.on("Network.loadingFinished", lambda e: transferred.update({e.get("requestId", ""): e.get("encodedDataLength", 0)}))
        page.goto(URL, wait_until="load", timeout=30000)
        # صبر تا اولین رندر (یا حداکثر 15s)
        deadline = time.time() + 15
        while time.time() < deadline:
            fr = page.evaluate("() => { const a = document.getElementById('app'); return (a && a.innerHTML.trim().length > 40) ? performance.now() : null; }")
            if fr is not None:
                first_render[0] = fr
                break
            page.wait_for_timeout(100)
        # صبر تا settled (شبکه آرام)
        page.wait_for_timeout(2500)
        n = page.evaluate("document.querySelectorAll('#app *').length")
        txt = page.evaluate("(document.getElementById('app')||{}).innerText?.slice(0,80) || ''")
        b.close()
    return first_render[0], n, txt, sum(transferred.values())

fr, nodes, txt, tb = run()
total_bytes = tb
print(json.dumps({
    "label": LABEL,
    "first_render_ms": round(fr) if fr is not None else None,
    "app_nodes": nodes,
    "app_text_head": txt,
    "requests": len(reqs),
    "transferred_kb": round(total_bytes/1024, 1),
    "req_list": reqs[:40],
}, ensure_ascii=False, indent=1))
if OUT:
    open(OUT, "w").write(json.dumps({"first_render_ms": fr, "requests": reqs, "transferred_kb": total_bytes/1024}, ensure_ascii=False))
