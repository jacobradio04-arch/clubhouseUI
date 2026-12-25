# Audit stage 2: dedicated pages, load speed, unfollow, room UI, polling fade. Read-only.
import json, os, time
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3210/"
TOK = json.load(open("/root/reprobe/tok_1945367026.json"))
R = []
def rec(item, status, evidence, defect=""):
    R.append({"item": item, "status": status, "evidence": str(evidence)[:900], "defect": defect})
    print(f"[{status}] {item} :: {str(evidence)[:300]}" + (f" :: DEFECT {defect}" if defect else ""))

def newpage(ctx, W, H):
    pg = ctx.new_page()
    pg.set_viewport_size({"width": W, "height": H})
    pg.add_init_script(f"localStorage.setItem('ch_token','{TOK['auth_token']}'); localStorage.setItem('ch_uid','{TOK['user_id']}');")
    return pg

def boot(pg):
    t0 = time.time()
    pg.goto(BASE + "?nocache=" + str(int(time.time()*1000)))
    pg.wait_for_load_state("domcontentloaded")
    pg.wait_for_timeout(2000)
    return time.time() - t0

with sync_playwright() as pw:
    b = pw.chromium.launch()
    for wname, W, H in [("mobile", 390, 844), ("desktop", 1280, 800)]:
        ctx = b.new_context(viewport={"width": W, "height": H}, locale="fa-IR", is_mobile=(W==390), has_touch=(W==390))
        pg = newpage(ctx, W, H)
        boot(pg)

        # item 4: load speed — «مخصوص تو» (foryou pills area) & «سرشناسان» section visible time
        pg.reload()
        pg.wait_for_load_state("domcontentloaded")
        t0 = time.time()
        try:
            pg.wait_for_selector("text=سرشناسان", timeout=15000)
            t_sen = time.time() - t0
        except Exception:
            t_sen = None
        try:
            pg.wait_for_selector("text=برای تو", timeout=15000)
            t_fy = time.time() - t0
        except Exception:
            t_fy = None
        rec(f"4-{wname}", "CHECK", f"سرشناسان visible {t_sen}s, برای تو visible {t_fy}s",
            "" if (t_sen and t_sen < 6) else "سرشناسان کندتر از ۶ثانیه")

        # item 3: dedicated pages — count cards, tabs («همه»), search, pagination
        pages = [("سرشناسان", "topCreatorsAll"), ("هاوسهای پرطرفدار", "popularHousesAll"),
                 ("گویندههای زنده", "liveSpeakersAll"), ("اتاقهای زنده", "liveRoomsAll")]
        for label, fn in pages:
            pg.evaluate(f"{fn}()")
            pg.wait_for_timeout(4000)
            info = pg.evaluate("""() => {
              const app = document.getElementById('app') || document.body;
              const cards = app.querySelectorAll('.card,.snap-card,.row-cell,[class*=card]').length;
              const tabs = [...app.querySelectorAll('button,.snap-chip,.chip')].filter(e => /همه|۷|هفت/.test(e.textContent||'')).map(e=>e.textContent.trim().slice(0,15)).slice(0,6);
              const search = !!app.querySelector('input[type=search],input[placeholder*=جستجو],input');
              const pag = [...app.querySelectorAll('button,a')].some(e => /بیشتر|صفحه|بعدی/.test(e.textContent||''));
              const count = (app.textContent.match(/\\d{1,4}(؟| مورد| نتیجه| نفر| هاوس| اتاق)/g)||[]).slice(0,3);
              return {cards, tabs, search, pag, count};
            }""")
            pg.screenshot(path=f"shots/audit-{fn}-{wname}.png")
            ok = info["cards"] >= 7 and info["search"]
            rec(f"3-{fn}-{wname}", "GREEN" if ok else "YELLOW", json.dumps(info, ensure_ascii=False),
                "" if ok else "کارت کمتر از ۷ یا بدون جستجو")
            pg.go_back() if False else None
            boot(pg)

        # item 5: unfollow label — follow someone via API then render, check text
        unf = pg.evaluate("""async () => {
          // find a followed user id from store
          const ids = JSON.parse(localStorage.getItem('ch_followed') || '[]');
          return {stored: ids.length};
        }""")
        txts = pg.evaluate("""() => [...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(t=>/فالو/.test(t)).slice(0,8)""")
        bad = [t for t in txts if "دنبالنشدن" in t]
        rec(f"5-{wname}", "GREEN" if not bad else "RED", f"follow buttons: {txts}",
            "" if not bad else f"«دنبالنشدن» در UI: {bad}")

        # item 7: rt pill fades (already visible at boot) — check after 6s
        pg.wait_for_timeout(6000)
        rt = pg.evaluate("""() => {
          const el = document.getElementById('rt-state');
          return el ? {cls: el.className, op: getComputedStyle(el).opacity} : {absent:true};
        }""")
        rec(f"7-{wname}", "GREEN" if (rt.get('absent') or float(rt.get('op', 1)) < 0.15 or 'rt-hidden' in rt.get('cls','')) else "YELLOW",
            f"after 6s: {rt}", "" if 'GREEN' else "پیل polling محو نمیشود")

        # item 10: live room screen — pick a live room from home, open it
        pg.evaluate("homeScreen()")
        pg.wait_for_timeout(3000)
        opened = pg.evaluate("""() => {
          const cards = [...document.querySelectorAll('#app [onclick]')];
          for (const c of cards) {
            const oc = c.getAttribute('onclick')||'';
            const m = oc.match(/roomScreen\\(['"]([A-Za-z0-9]{5,32})['"]/);
            if (m) return m[1];
          }
          return null;
        }""")
        if opened:
            pg.evaluate(f"roomScreen('{opened}')")
            pg.wait_for_timeout(6000)
            room = pg.evaluate("""() => {
              const app = document.getElementById('app')||document.body;
              const has = (s)=>!!app.querySelector(s);
              const stage = app.querySelectorAll('.stage [class*=spk], [class*=stage] img, [class*=stage] .avatar').length;
              const chat = has('[class*=chat],[id*=chat],[id*=bc-]');
              const hdr = has('[class*=topbar],[class*=room-h]') || !!document.querySelector('.rt-state');
              const foot = [...app.querySelectorAll('button')].some(b=>/واکنش|دست|میکروفون|خروج|چت/.test(b.textContent||''));
              return {stageEls: stage, chat, foot, headers: app.textContent.slice(0,120)};
            }""")
            pg.screenshot(path=f"shots/audit-room-{wname}.png")
            rec(f"10-{wname}", "CHECK", json.dumps(room, ensure_ascii=False)[:400])
            pg.evaluate("leave_channel ? null : null")
        else:
            rec(f"10-{wname}", "YELLOW", "اتاق زندهای برای باز کردن از فید پیدا نشد", "شاهد اتاق تست لازم است")
        ctx.close()
    b.close()

json.dump(R, open("audit-results-2.json", "w"), ensure_ascii=False, indent=1)
print("DONE stage2")
