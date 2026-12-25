# Audit stage 5: precise content-edge banner check, header avatar gap, profile date, discovery endpoint wiring. Read-only.
import json, time
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:3210/"
TOK = json.load(open("/root/reprobe/tok_1945367026.json"))
R = []
def rec(i, s, e, d=""):
    R.append({"item": i, "status": s, "evidence": str(e)[:800], "defect": d})
    print(f"[{s}] {i} :: {str(e)[:300]}" + (f" :: DEFECT {d}" if d else ""))

def newpage(ctx, W, H):
    pg = ctx.new_page()
    pg.set_viewport_size({"width": W, "height": H})
    pg.add_init_script(f"localStorage.setItem('ch_token','{TOK['auth_token']}'); localStorage.setItem('ch_uid','{TOK['user_id']}');")
    return pg

with sync_playwright() as pw:
    b = pw.chromium.launch()
    for wname, W, H in [("mobile", 390, 844), ("desktop", 1280, 800)]:
        ctx = b.new_context(viewport={"width": W, "height": H}, locale="fa-IR", is_mobile=(W==390), has_touch=(W==390))
        pg = newpage(ctx, W, H)
        pg.goto(BASE + "?nocache=" + str(int(time.time()*1000)))
        pg.wait_for_load_state("domcontentloaded")
        pg.wait_for_timeout(5000)

        # precise: image rect vs TEXT CONTENT box (rect + padding stripped)
        ov = pg.evaluate("""() => {
          const img = document.querySelector('.db-img'); const out = [];
          for (const sel of ['.db-t', '.db-s']) {
            const t = document.querySelector(sel); if (!t || !img) continue;
            const cs = getComputedStyle(t);
            const r = t.getBoundingClientRect();
            const irl = img.getBoundingClientRect();
            const rtl = document.documentElement.dir || 'rtl';
            // content box in LTR coords
            const cLeft = r.left + parseFloat(cs.paddingLeft), cRight = r.right - parseFloat(cs.paddingRight);
            const inter = !(irl.right <= cLeft+1 || irl.left >= cRight-1 || irl.bottom <= r.top || irl.top >= r.bottom);
            out.push({sel, dir: rtl, textContentL: Math.round(cLeft), textContentR: Math.round(cRight), imgL: Math.round(irl.left), imgR: Math.round(irl.right), contentOverlap: inter});
          }
          return out;
        }""")
        bad = [o for o in ov if o.get('contentOverlap')]
        rec(f"2-overlap-precise-{wname}", "GREEN" if not bad else "RED", json.dumps(ov),
            "" if not bad else "عکس بنر روی متن میافتد")

        # header avatar gap precisely
        av = pg.evaluate("""() => {
          const img = document.querySelector('.topbar img, header img, .top-acts img, img[src*=avatar], [class*=top] .avatar, [class*=top] img');
          if (!img) return {absent:true};
          const r = img.getBoundingClientRect();
          const icons = [...document.querySelectorAll('.top-ic')].map(e=>e.getBoundingClientRect());
          const nearest = icons.length ? Math.max(...icons.map(ic => r.left - ic.right)) : null;
          return {cls: img.className?.toString()||img.parentElement.className.toString().slice(0,20), avatarL: Math.round(r.left), w: Math.round(r.width), gapToNearestIcon: nearest===null?null:Math.round(nearest)};
        }""")
        rec(f"6-avatar-{wname}", "CHECK", json.dumps(av))

        # profile date (open via avatar menu path)
        try:
            pg.evaluate(f"profileScreen('{TOK['user_id']}')")
            pg.wait_for_timeout(7000)
            d = pg.evaluate("""() => {
              const t = document.getElementById('app').textContent || '';
              const m = t.match(/عضویت[^\\n]{0,50}/);
              return {line: m ? m[0].trim() : null};
            }""")
            rec(f"8-profile2-{wname}", "CHECK", json.dumps(d, ensure_ascii=False))
        except Exception as e:
            rec(f"8-profile2-{wname}", "YELLOW", str(e)[:120])
        ctx.close()

    # item 11: discovery banner endpoint wiring + honest empty states
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR", is_mobile=True, has_touch=True)
    pg = newpage(ctx, 390, 844)
    pg.goto(BASE + "?nocache=" + str(int(time.time()*1000)))
    pg.wait_for_load_state("domcontentloaded")
    pg.wait_for_timeout(4000)
    reqs = pg.evaluate("""() => performance.getEntriesByType('resource').map(r=>r.name).filter(n=>n.includes('/api/')).map(n=>n.split('/api/')[1].split('?')[0])""")
    disc = [r for r in reqs if 'discover' in r.lower()]
    rec("11-discovery-endpoint", "CHECK", f"discovery endpoints requested: {set(disc)} | total api calls boot: {len(set(reqs))}")
    ctx.close()
    b.close()
json.dump(R, open("audit-results-5.json", "w"), ensure_ascii=False, indent=1)
print("DONE stage5")
