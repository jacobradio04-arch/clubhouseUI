# Audit stage 3: longer waits, room open path, home 7-card counts, rt pill long fade. Read-only.
import json, time
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:3210/"
TOK = json.load(open("/root/reprobe/tok_1945367026.json"))
R = []
def rec(i, s, e, d=""):
    R.append({"item": i, "status": s, "evidence": str(e)[:800], "defect": d})
    print(f"[{s}] {i} :: {str(e)[:280]}" + (f" :: DEFECT {d}" if d else ""))

def newpage(ctx, W, H):
    pg = ctx.new_page()
    pg.set_viewport_size({"width": W, "height": H})
    pg.add_init_script(f"localStorage.setItem('ch_token','{TOK['auth_token']}'); localStorage.setItem('ch_uid','{TOK['user_id']}');")
    return pg

def boot(pg):
    pg.goto(BASE + "?nocache=" + str(int(time.time()*1000)))
    pg.wait_for_load_state("domcontentloaded")
    pg.wait_for_timeout(1500)

with sync_playwright() as pw:
    b = pw.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR", is_mobile=True, has_touch=True)
    pg = newpage(ctx, 390, 844)
    boot(pg)

    # home sections: count cards per section (7 rule)
    pg.wait_for_timeout(6000)
    home = pg.evaluate("""() => {
      const sec = (id) => { const el = document.getElementById(id); if (!el) return null;
        return el.querySelectorAll('.card,.row-cell,.snap-card,[class*=club-line]').length; };
      return {rcs: sec('rcs')||document.querySelectorAll('.snap-row .snap-card').length, pinned: sec('pinned-creators'), houses: sec('disc-houses'), sched: sec('sched')||document.querySelectorAll('.ev-row > *').length, feedCards: document.querySelectorAll('#feed .card').length};
    }""")
    rec("3-home-7", "CHECK", json.dumps(home))

    # open live room like a user: find clickable live room card, tap it
    room_card = pg.evaluate("""() => {
      const els = [...document.querySelectorAll('#app [data-code], #app .snap-card, #app .card')];
      for (const e of els) {
        if (/زنده|لایو|LIVE/.test(e.textContent) && e.querySelector('[class*=room], [class*=topic], .t')) {
          return {cls: e.className.toString().slice(0,40), txt: e.textContent.trim().slice(0,60)};
        }
      }
      return null;
    }""")
    # actually click the first live room card (row has roomScreen bound)
    try:
        pg.locator(".snap-card").first.click(timeout=4000)
        pg.wait_for_timeout(5000)
        in_room = pg.evaluate("""() => {
          const t = (document.getElementById('app')||{}).textContent || '';
          return {topic: t.slice(0,100), hasStage: !!document.querySelector('[class*=stage]'), hasChat: !!document.querySelector('[id*=bc-],[id*=chat],[id*=msgs]'), hasFoot: [...document.querySelectorAll('#app button')].length};
        }""")
        pg.screenshot(path="shots/audit-room-open-mobile.png")
        rec("10-room-open", "CHECK", json.dumps(in_room, ensure_ascii=False)[:400])
    except Exception as e:
        rec("10-room-open", "YELLOW", f"click fail: {str(e)[:150]}", "کارت اتاق زنده از فید خانه باز نشد")

    # dedicated pages with 12s wait
    for fn in ["topCreatorsAll", "popularHousesAll", "liveSpeakersAll", "liveRoomsAll"]:
        pg.evaluate(f"{fn}()")
        pg.wait_for_timeout(12000)
        info = pg.evaluate("""() => {
          const app = document.getElementById('app')||document.body;
          const cards = app.querySelectorAll('.card,.row-cell,.snap-card,.rc-grid > *').length;
          const countEl = (app.querySelector('#tca-count, .note[id*=count], [id*=count]')||{}).textContent || '';
          const more = [...app.querySelectorAll('button')].some(b=>/نمایش بیشتر|بعدی/.test(b.textContent||''));
          const skel = app.querySelectorAll('[class*=skel]').length;
          const rows = app.querySelectorAll('.row-cell, .set-row, [class*=house], [class*=cell]').length;
          return {cards, rows, countEl: countEl.slice(0,80), more, skel};
        }""")
        pg.screenshot(path=f"shots/audit-{fn}-mobile2.png")
        rec(f"3-{fn}-wait12", "CHECK", json.dumps(info, ensure_ascii=False))

    # rt pill: monitor for 15s after boot on a fresh page
    pg2 = newpage(ctx, 390, 844)
    boot(pg2)
    ops = []
    for i in range(6):
        pg2.wait_for_timeout(2500)
        st = pg2.evaluate("""() => { const el = document.getElementById('rt-state'); return el ? {cls: el.className, op: getComputedStyle(el).opacity, txt: el.textContent.slice(0,40)} : {absent:true}; }""")
        ops.append(st)
    rec("7-rt-long", "CHECK", json.dumps(ops, ensure_ascii=False)[:600])

    # follow buttons existence + text check on سرشناسان page
    pg.evaluate("topCreatorsAll()")
    pg.wait_for_timeout(8000)
    fb = pg.evaluate("""() => [...document.querySelectorAll('.fb-follow, [class*=follow] button, button[class*=follow]')].map(b=>({t:b.textContent.trim().slice(0,12), cls:b.className.toString().slice(0,25)})).slice(0,10)""")
    rec("5-follow-btns", "CHECK", json.dumps(fb, ensure_ascii=False)[:400])
    ctx.close()
    b.close()

json.dump(R, open("audit-results-3.json", "w"), ensure_ascii=False, indent=1)
print("DONE stage3")
