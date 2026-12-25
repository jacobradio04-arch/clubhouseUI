# Audit stage 6: profile «عضویت» line on another user, then regress run separately.
import json, time
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:3210/"
TOK = json.load(open("/root/reprobe/tok_1945367026.json"))
R = []
def rec(i, s, e, d=""):
    R.append({"item": i, "status": s, "evidence": str(e)[:800], "defect": d})
    print(f"[{s}] {i} :: {str(e)[:300]}" + (f" :: DEFECT {d}" if d else ""))

with sync_playwright() as pw:
    b = pw.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR", is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    pg.set_viewport_size({"width": 390, "height": 844})
    pg.add_init_script(f"localStorage.setItem('ch_token','{TOK['auth_token']}'); localStorage.setItem('ch_uid','{TOK['user_id']}');")
    pg.goto(BASE + "?nocache=" + str(int(time.time()*1000)))
    pg.wait_for_load_state("domcontentloaded")
    pg.wait_for_timeout(4000)
    # find another uid from سرشناسان page
    uid = pg.evaluate("""() => {
      const el = document.querySelector('[data-uid]');
      return el ? el.getAttribute('data-uid') : null;
    }""")
    if not uid:
        pg.evaluate("topCreatorsAll()")
        pg.wait_for_timeout(6000)
        uid = pg.evaluate("() => { const el = document.querySelector('[data-uid]'); return el ? el.getAttribute('data-uid') : null; }")
    rec("8-uid", "CHECK", f"test uid: {uid}")
    if uid:
        pg.evaluate(f"profileScreen('{uid}')")
        pg.wait_for_timeout(8000)
        d = pg.evaluate("""() => {
          const t = document.getElementById('app').textContent || '';
          const m = t.match(/عضویت[^\\n]{0,60}/);
          const greg = /\\b(19|20)\\d\\d[-\\/]\\d\\d?\\b/.test(t);
          const faM = /(فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند)/.test(t);
          return {line: m ? m[0].trim().slice(0,50) : null, hasFaMonth: faM, hasGregorian: greg};
        }""")
        pg.screenshot(path="shots/audit-profile-mobile.png")
        rec(f"8-profile-other", "CHECK", json.dumps(d, ensure_ascii=False))
    ctx.close()
    b.close()
json.dump(R, open("audit-results-6.json", "w"), ensure_ascii=False, indent=1)
print("DONE stage6")
