# Final quality audit — ch-web, real browser, mobile 390 & desktop 1280. Read-only.
import json, os, re, time, sys
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3210/"
TOK = json.load(open("/root/reprobe/tok_1945367026.json"))
RESULTS = []
os.makedirs("shots", exist_ok=True)

def rec(item, status, evidence, defect=""):
    RESULTS.append({"item": item, "status": status, "evidence": evidence, "defect": defect})
    print(f"[{status}] {item} :: {evidence}" + (f" :: DEFECT {defect}" if defect else ""))

def newpage(ctx, w, h, name):
    pg = ctx.new_page()
    pg.set_viewport_size({"width": w, "height": h})
    pg.add_init_script(f"localStorage.setItem('ch_token', '{TOK['auth_token']}'); localStorage.setItem('ch_uid', '{TOK['user_id']}');")
    return pg

def shot(pg, name):
    p = f"shots/audit-{name}.png"
    pg.screenshot(path=p, full_page=False)
    print("shot:", p)
    return p

def login_ready(pg, timeout=25000):
    pg.goto(BASE + "?nocache=" + str(int(time.time()*1000)))
    pg.wait_for_load_state("domcontentloaded")
    try:
        pg.wait_for_selector(".tab, #app .card, .topbar, [class*=top]", timeout=timeout)
    except Exception as e:
        print("wait home timeout:", e)
    pg.wait_for_timeout(2500)

def overlap_check(pg, sel, label):
    """Verify no absolutely-positioned node overlaps flowing text in a banner, at content edges."""
    return pg.evaluate("""(sel) => {
      const b = document.querySelector(sel); if (!b) return {absent:true};
      const bb = b.getBoundingClientRect();
      const els = [...b.querySelectorAll('*')];
      const issues = [];
      for (const e of els) {
        const cs = getComputedStyle(e);
        if (cs.position === 'absolute' || cs.position === 'fixed') {
          const r = e.getBoundingClientRect();
          for (const t of els) {
            if (t === e) continue;
            const tc = getComputedStyle(t);
            if ((tc.position !== 'absolute' && tc.position !== 'fixed') && !t.contains(e)) {
              const tr = t.getBoundingClientRect();
              if (tr.width && tr.height && r.left < tr.right - 2 && r.right > tr.left + 2 && r.top < tr.bottom - 2 && r.bottom > tr.top + 2)
                issues.push({abs: e.className?.toString().slice(0,40), over: (t.textContent||'').slice(0,40)});
            }
          }
        }
      }
      return {issues: issues.slice(0,5), rect: {w: bb.width, h: bb.height}};
    }""", sel)

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for wname, W, H in [("mobile", 390, 844), ("desktop", 1280, 800)]:
        ctx = browser.new_context(viewport={"width": W, "height": H}, locale="fa-IR", is_mobile=(W==390), has_touch=(W==390))
        pg = newpage(ctx, W, H, wname)
        login_ready(pg)

        # item 1+2: home order: discovery banner ABOVE live rooms, slideshow below live rooms
        order = pg.evaluate("""() => {
          const app = document.getElementById('app') || document.body;
          const find = (sel) => [...app.querySelectorAll(sel)][0];
          const banner = find('[class*=disc],[class*=banner],[class*=snap-banner],[class*=discover]');
          const slides = find('[class*=slide],[class*=hero],[class*=swiper]');
          const livemark = [...app.querySelectorAll('*')].find(e => /اتاقهای (زنده|لایو)|اتاق های زنده|لایو/.test(e.textContent||'') && e.children.length===0 && e.getBoundingClientRect().height<80);
          const tops = [];
          if (banner) tops.push(['banner', banner.getBoundingClientRect().top]);
          if (slides) tops.push(['slides', slides.getBoundingClientRect().top]);
          if (livemark) tops.push(['livetitle', livemark.getBoundingClientRect().top]);
          tops.sort((a,b)=>a[1]-b[1]);
          return {order: tops.map(t=>t[0])};
        }""")
        rec(f"2-{wname}", "CHECK", f"home order: {order}")

        # slideshow pure color check
        slides_info = pg.evaluate("""() => {
          const els = [...document.querySelectorAll('[class*=slide],[class*=hero-slide]')].filter(e => e.getBoundingClientRect().height > 50);
          return els.slice(0,8).map(e => {
            const kids = [...e.children].filter(c => c.getBoundingClientRect().height > 5);
            const cs = getComputedStyle(e);
            return {cls: e.className.toString().slice(0,50), bg: cs.backgroundColor, bgImg: cs.backgroundImage.slice(0,60), kids: kids.length, kidInfo: kids.map(k=>k.tagName+':'+(k.textContent||'').trim().slice(0,20)).slice(0,4)};
          });
        }""")
        rec(f"1-{wname}", "CHECK", f"slides: {json.dumps(slides_info, ensure_ascii=False)[:400]}")
        shot(pg, f"home-{wname}")

        # item 6: header avatar spacing
        av_sp = pg.evaluate("""() => {
          const av = document.querySelector('.topbar img, .topbar .avatar, [class*=top] img, [class*=top] .avatar');
          if (!av) return {absent:true};
          const cs = getComputedStyle(av.closest('button,a,div') || av);
          const rect = av.getBoundingClientRect();
          // measure gap to nearest sibling interactive element in the header row
          const row = av.closest('.topbar,[class*=top-],[class*=header]') || av.parentElement;
          const sibs = [...row.children].filter(c => c !== av.closest('button,a') && c.getBoundingClientRect().width>10);
          sibs.sort((a,b)=>a.getBoundingClientRect().left-b.getBoundingClientRect().left);
          let gap=null;
          for (const s of sibs) { const r=s.getBoundingClientRect(); if (r.right <= rect.left+1) gap = Math.max(gap||0, rect.left - r.right); }
          return {marStart: cs.marginInlineStart, gapPx: gap};
        }""")
        rec(f"6-{wname}", "CHECK", f"avatar spacing: {av_sp}")

        # item 12a: touch targets < 44px among buttons/links
        small = pg.evaluate("""() => {
          const out = [];
          for (const e of document.querySelectorAll('button, a, .chip, [role=button], .pill')) {
            const r = e.getBoundingClientRect();
            if (r.width && r.height && (r.height < 44 || r.width < 44)) {
              const cs = getComputedStyle(e);
              if (cs.pointerEvents === 'none') continue;
              out.push({t: (e.textContent||'').trim().slice(0,25), cls: e.className.toString().slice(0,35), w: Math.round(r.width), h: Math.round(r.height)});
            }
          }
          return out.slice(0,15);
        }""")
        rec(f"12-touch-{wname}", "CHECK", f"small targets: {json.dumps(small, ensure_ascii=False)[:500]}")

        # item 12b: decorative emoji in UI text
        emo = pg.evaluate("""() => {
          const re = /[\\u{1F300}-\\u{1FAFF}\\u{2600}-\\u{27BF}\\u{2B00}-\\u{2BFF}\\u{FE0F}]/u;
          const out = [];
          for (const e of document.querySelectorAll('#app *')) {
            if (e.children.length === 0 && e.textContent && re.test(e.textContent) && !e.closest('svg'))
              out.push({t: e.textContent.trim().slice(0,30), cls: e.className?.toString().slice(0,30)});
          }
          return out.slice(0,12);
        }""")
        rec(f"12-emoji-{wname}", "CHECK", f"emoji nodes: {json.dumps(emo, ensure_ascii=False)[:400]}")

        # item 8: dates Jalali in DOM (look for gregorian-ish patterns / Persian month names)
        dates = pg.evaluate("""() => {
          const faMonths = /(فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند)/;
          const greg = /\\b(19|20)\\d\\d[-\\/]\\d\\d?[-\\/]\\d\\d?\\b/;
          const nodes = [...document.querySelectorAll('#app *')].filter(e => e.children.length===0 && e.textContent);
          const g = nodes.filter(e => greg.test(e.textContent)).map(e=>e.textContent.trim().slice(0,40));
          const j = nodes.filter(e => faMonths.test(e.textContent)).length;
          return {gregorian: g.slice(0,5), jalaliCount: j};
        }""")
        rec(f"8-dates-{wname}", "CHECK", f"dates: {json.dumps(dates, ensure_ascii=False)[:300]}")

        # item 7: polling pill / rt-state fades
        rt = pg.evaluate("""() => {
          const el = document.querySelector('.rt-state, [class*=rt-state], [class*=rt-pill]');
          if (!el) return {absent:true};
          const cs = getComputedStyle(el);
          return {cls: el.className.toString(), opacity: cs.opacity, pointerEvents: cs.pointerEvents};
        }""")
        rec(f"7-rt-{wname}", "CHECK", f"rt pill: {json.dumps(rt, ensure_ascii=False)[:300]}")

        # item 3: home sections 7 cards + "همه را ببین" links
        secs = pg.evaluate("""() => {
          const out = [];
          for (const btn of [...document.querySelectorAll('#app a, #app button')]) {
            if (/همه را ببین|همهٔ/.test(btn.textContent||'')) out.push({t: btn.textContent.trim().slice(0,40), href: btn.getAttribute('href')||'', onclick: (btn.getAttribute('onclick')||'').slice(0,60)});
          }
          return out.slice(0,10);
        }""")
        rec(f"3-home-links-{wname}", "CHECK", f"see-all links: {json.dumps(secs, ensure_ascii=False)[:600]}")
        ctx.close()
    browser.close()

json.dump(RESULTS, open("audit-results-home.json", "w"), ensure_ascii=False, indent=1)
print("DONE stage1")
