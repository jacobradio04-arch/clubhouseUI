# Audit stage 4: banner overlap geometry, avatar header spacing, touch-target parents, profile dates. Read-only.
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

        # item 2: banner geometry — badge above title, text not overlapping image at content edges
        bn = pg.evaluate("""() => {
          const b = document.querySelector('[class*=db-], [class*=banner]');
          if (!b) return {absent:true};
          const bb = b.getBoundingClientRect();
          const badge = b.querySelector('[class*=badge],[class*=db-b]');
          const title = b.querySelector('[class*=title],[class*=db-t],h1,h2,h3,strong');
          const img = b.querySelector('img');
          const out = {hasBadge: !!badge, hasTitle: !!title, hasImg: !!img};
          if (badge && title) {
            const br = badge.getBoundingClientRect(), tr = title.getBoundingClientRect();
            out.badgeAboveTitle = br.bottom <= tr.top + 2;
          }
          // content-edge overlap: absolute elements vs flowing text
          const issues = [];
          for (const e of b.querySelectorAll('*')) {
            const cs = getComputedStyle(e);
            if (cs.position === 'absolute') {
              const r = e.getBoundingClientRect();
              for (const t of b.querySelectorAll('*')) {
                if (t === e || t.contains(e)) continue;
                const tc = getComputedStyle(t);
                if (tc.position !== 'absolute') {
                  const tr = t.getBoundingClientRect();
                  if (tr.width && tr.height && r.left < tr.right-1 && r.right > tr.left+1 && r.top < tr.bottom-1 && r.bottom > tr.top+1)
                    issues.push({abs: e.className?.toString().slice(0,30), over: (t.textContent||'').trim().slice(0,30)});
                }
              }
            }
          }
          out.overlaps = issues.slice(0,4);
          out.rect = {w: Math.round(bb.width), h: Math.round(bb.height)};
          return out;
        }""")
        rec(f"2-banner-{wname}", "CHECK", json.dumps(bn, ensure_ascii=False)[:500])

        # item 6: header avatar geometry vs icon cluster
        hdr = pg.evaluate("""() => {
          const row = document.querySelector('.topbar, [class*=top-bar], [class*=topbar]');
          if (!row) return {absent:true, html: document.querySelector('header')?.className};
          const kids = [...row.querySelectorAll('*')].filter(e => /avatar|top-ic|top-act/.test(e.className?.toString()||'') && e.getBoundingClientRect().width>5);
          const rs = kids.map(e => ({cls: e.className.toString().slice(0,20), x: Math.round(e.getBoundingClientRect().left), w: Math.round(e.getBoundingClientRect().width)}));
          rs.sort((a,b)=>a.x-b.x);
          const gaps = rs.slice(1).map((r,i)=>r.x - (rs[i].x + rs[i].w));
          return {elems: rs.slice(0,6), gaps};
        }""")
        rec(f"6-header-{wname}", "CHECK", json.dumps(hdr, ensure_ascii=False)[:500])

        # item 12: touch targets — check parent button size for small visuals
        touch = pg.evaluate("""() => {
          const small = [];
          for (const e of document.querySelectorAll('#app button, #app a, #app [role=button]')) {
            const r = e.getBoundingClientRect();
            const cs = getComputedStyle(e);
            if (cs.pointerEvents==='none') continue;
            const eff = Math.min(r.width||999, r.height||999);
            if (eff > 0 && eff < 44) small.push({t:(e.textContent||e.getAttribute('aria-label')||'').trim().slice(0,20), cls:e.className.toString().slice(0,25), w:Math.round(r.width), h:Math.round(r.height)});
          }
          return small.slice(0,12);
        }""")
        rec(f"12-touch2-{wname}", "CHECK", json.dumps(touch, ensure_ascii=False)[:600])

        # item 8: profile page dates
        uid = TOK['user_id']
        try:
            pg.evaluate(f"profileScreen({uid})")
            pg.wait_for_timeout(6000)
            dates = pg.evaluate("""() => {
              const t = document.getElementById('app').textContent;
              const m = t.match(/عضویت[^\\n]{0,40}/);
              const faM = /(فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند)/.test(m ? m[0] : '');
              return {joinLine: m ? m[0] : null, isJalali: faM};
            }""")
            rec(f"8-profile-{wname}", "CHECK", json.dumps(dates, ensure_ascii=False))
        except Exception as e:
            rec(f"8-profile-{wname}", "YELLOW", f"profileScreen fail: {str(e)[:120]}")
        ctx.close()
    b.close()
json.dump(R, open("audit-results-4.json", "w"), ensure_ascii=False, indent=1)
print("DONE stage4")
