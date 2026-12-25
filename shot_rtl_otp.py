# Playwright mobile 390px screenshots of email-code OTP stage2, before/after RTL fix, dark+light
import os, time, json, sys
from playwright.sync_api import sync_playwright

OUT = "/root/clubweb-study/snap16b/ch-web/shots/rtl-otp"
os.makedirs(OUT, exist_ok=True)
EMAIL = "juser1@jacobradio.cv"

SITES = {
    "before": "http://127.0.0.1:3299/index.html",
    "after": "http://127.0.0.1:3210/index.html",
}

def open_email_auth(page):
    page.evaluate("loginScreen()")
    page.wait_for_timeout(300)
    page.evaluate("emailAuthScreen()")
    page.wait_for_timeout(300)
    # force stage2 with a long email without sending a real request
    page.evaluate("""() => {
      document.getElementById('ea-stage1').style.display='none';
      document.getElementById('ea-stage2').style.display='';
      const em = document.getElementById('ea-em');
      if (em) em.textContent = 'juser1@jacobradio.cv';
    }""")
    page.wait_for_timeout(400)

results = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    for tag, url in SITES.items():
        for theme in ("dark", "light"):
            ctx = b.new_context(viewport={"width": 390, "height": 844},
                                device_scale_factor=2, is_mobile=True, has_touch=True)
            pg = ctx.new_page()
            pg.goto(url, wait_until="load")
            pg.evaluate(f"t => setTheme(t), '{theme}'") if False else None
            pg.evaluate(f"setTheme('{theme}')")
            pg.reload(wait_until="load")
            pg.wait_for_timeout(500)
            open_email_auth(pg)
            f = f"{OUT}/{tag}-{theme}-email-code.png"
            pg.screenshot(path=f, full_page=False)
            # measure: does the sent-line overflow its card?
            m = pg.evaluate("""() => {
              const box = document.querySelector('.auth-code-sent');
              const card = box && box.closest('.card');
              if (!box || !card) return null;
              const br = card.getBoundingClientRect(), r = box.getBoundingClientRect();
              const em = document.getElementById('ea-em');
              return {overflows: r.left < br.left - 1 || r.right > br.right + 1,
                      boxW: Math.round(r.width), cardW: Math.round(br.width),
                      emDir: em ? getComputedStyle(em).direction : null,
                      emLine: em ? Math.round(em.getBoundingClientRect().top - r.top) : null};
            }""")
            # OTP boxes direction check
            otp = pg.evaluate("""() => {
              const b = document.querySelector('.otp-box');
              if (!b) return null;
              const s = getComputedStyle(b);
              return {dir: s.direction, align: s.textAlign};
            }""")
            results[f"{tag}-{theme}"] = {"shot": f, "measure": m, "otp": otp}
            ctx.close()
    b.close()
print(json.dumps(results, ensure_ascii=False, indent=1))
