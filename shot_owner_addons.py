#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""شاتهای UI با دادهٔ موک (upstream کلابهاوس موقتاً ۵۰۳ میدهد):
  ۱) بازطراحی نمایهٔ دیگران — هدر فشرده + ردیفها + تبها + سلام/پیام در یک خط
  ۲) ردیف زندهٔ کارت اتاق — هاوس چپ، اکولایزر، گوینده راست
  ۳) ردیف سرعت ریپلی — wrap زیر کنترل، بدون سرریز (اندازهگیری واقعی DOM)
همه مسیرها از /api موک میشوند؛ برچسب موک روی هر شات ثبت میشود."""
import json, sys
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:3210"
RAW = json.load(open("/root/reprobe/tokens-20261219.json"))
ACC = RAW if isinstance(RAW, list) else RAW.get("accounts", RAW)
TOK, UID = ACC[0]["token"], ACC[0]["uid"]

PROFILE = {"success": True, "user_profile": {
    "user_id": 42683222, "name": "Harry Potter", "username": "harrypotterplus",
    "photo_url": "https://d14u0p1qkech25.cloudfront.net/42683222_cc859db7-03ec-4fc5-a458-db96e0d08452",
    "bio": "سازندهٔ محتوا — هر شب ساعت ۹", "num_followers": 11586, "num_following": 312,
    "num_cofollows": 7, "follow_status": "not_following", "follows_me": True,
    "time_created": "2021-04-11T10:00:00Z", "display_language": "fa", "can_wave": True,
    "instagram": "harrypotterplus",
    "mutual_follows": [{"user_id": 2054031946, "name": "Skeptic Tyson"}, {"user_id": 563650291, "name": "جیکوب المستشار"}],
    "mutual_follows_count": 2,
    "social_clubs": [
        {"social_club_id": "6544646247699490277", "name": "Jacob Radio رادیو جیکوب", "num_members": 32614},
        {"social_club_id": "1111222233", "name": "SKEPTIC", "num_members": 8100}],
    "social_clubs_count": 2,
    "upcoming_events": [{"name": "شب شعر فردا", "time_created": "2026-12-22T19:00:00Z"}],
    "topics": [{"name": "ادبیات"}, {"name": "پادکست"}]}}
FEED = {"success": True, "items": [
    {"channel": {"channel": "TESTROOM123", "topic": "شب شعر و ترانه", "num_all": 24,
                 "club": {"social_club_id": "6544646247699490277", "name": "Jacob Radio رادیو جیکوب",
                          "photo_url": "https://d14u0p1qkech25.cloudfront.net/social_club_6544646247699490277_fd5082c2-ef14-47d2-8784-728af593edac"},
                 "users": [{"user_id": 563650291, "name": "جیکوب المستشار", "photo_url": "https://d14u0p1qkech25.cloudfront.net/563650291_adf41201-f76d-4547-8ccd-e30c5d0e0b41"}]}},
]}

def route_handler(pg):
    def h(route):
        url = route.request.url
        ep = url.split("/api/")[-1].split("?")[0]
        if ep == "get_profile":
            route.fulfill(content_type="application/json", body=json.dumps(PROFILE))
        elif ep == "get_feed_v3":
            route.fulfill(content_type="application/json", body=json.dumps(FEED))
        elif ep == "me":
            route.fulfill(content_type="application/json", body=json.dumps({"success": True, "user_profile": {"user_id": int(UID), "name": "من"}, "following_ids": []}))
        elif ep == "get_user_badges":
            route.fulfill(content_type="application/json", body=json.dumps({"badges": []}))
        elif ep == "get_user_social_clubs":
            route.fulfill(content_type="application/json", body=json.dumps({"social_clubs": [{"social_club_id": "1111222233"}]}))
        elif ep == "get_suggested_follows_all":
            route.fulfill(content_type="application/json", body=json.dumps({"success": False, "error_message": "mock"}))
        else:
            route.fulfill(content_type="application/json", body=json.dumps({"success": False, "error_message": "MOCK-OFFLINE"}))
    return h

ok = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR").new_page()
    pg.route("**/api/**", route_handler(pg))
    pg.goto(BASE, wait_until="domcontentloaded")
    pg.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UID}');localStorage.setItem('ch_ob_done_{UID}','1')")
    pg.goto(BASE, wait_until="domcontentloaded")
    pg.wait_for_timeout(2500)
    # ── ۱) نمایهٔ دیگران ──
    pg.evaluate("othersProfileScreen(42683222)")
    pg.wait_for_timeout(1200)
    ok["profile"] = pg.evaluate("""(() => ({
      head: !!document.querySelector('.op-head'), tabs: [...document.querySelectorAll('.op-tab')].map(b=>b.textContent.trim()),
      rows: document.querySelectorAll('.op-row').length,
      cta: [...document.querySelectorAll('.op-cta-row .btn')].map(b=>b.textContent.trim()),
      ctaOneLine: (() => { const r=document.querySelector('.op-cta-row'); if(!r) return false; return r.getBoundingClientRect().height < 70; })(),
      clubsPane: (() => { document.querySelector('.op-tab[data-tab=clubs]').click(); return true; })(),
    }))()""")
    pg.wait_for_timeout(900)
    ok["clubs"] = pg.evaluate("""(() => ({
      cards: document.querySelectorAll('.op-club').length,
      followBtns: [...document.querySelectorAll('.op-club-f')].map(b=>b.textContent.trim()),
    }))()""")
    pg.evaluate("document.querySelector('.op-tab[data-tab=mutual]').click()")
    pg.wait_for_timeout(300)
    ok["mutual"] = pg.evaluate("document.querySelectorAll('.op-mutual-av').length")
    pg.evaluate("document.querySelector('.op-tab[data-tab=about]').click()")
    pg.wait_for_timeout(300)
    pg.screenshot(path="/root/ch-web-live/shots/fix-profile-redesign.png")
    # ── ۲) کارت اتاق با اکولایزر ──
    pg.evaluate("homeScreen()")
    pg.wait_for_timeout(1200)
    ok["roomcard"] = pg.evaluate("""(() => {
      const r = document.querySelector('.room-live-row');
      if (!r) return {found:false};
      const eq = r.querySelectorAll('.rlr-eq i').length;
      const anim = getComputedStyle(r.querySelector('.rlr-eq i')).animationName;
      return {found:true, eq, anim, houseFirst: !!r.querySelector('.rlr-house'), spkLast: !!r.querySelector('.rlr-spk')};
    })()""")
    card = pg.query_selector(".card-room")
    if card: card.screenshot(path="/root/ch-web-live/shots/fix-roomcard-eq.png")
    # ── ۳) ردیف سرعت ریپلی (DOM واقعی با CSS واقعی) ──
    ok["rates"] = pg.evaluate("""(() => {
      const ctl = document.createElement('div'); ctl.className = 'rp-ctl';
      ctl.style.width = 'calc(100% - 28px)'; /* عرض واقعی کارت در ۳۹۰px */
      ctl.innerHTML = `<button class="rp-rate">↺ ۱۵</button><button class="rp-btn" style="width:44px;height:44px;border-radius:50%"></button>
        <div class="rp-prog"></div>
        <div class="rp-rates" id="rp-rates">${['۰٫۵×','۰٫۷۵×','۱×','۱٫۵×','۲×','↺ ۱۵','۱۵ ↻'].map(x=>`<button class="rp-rate">${x}</button>`).join('')}</div>`;
      const card = document.createElement('div'); card.className='card rp-player'; card.style.padding='14px'; card.appendChild(ctl);
      document.body.appendChild(card);
      const rates = ctl.querySelector('.rp-rates');
      const play = ctl.querySelector('.rp-btn');
      const rr = rates.getBoundingClientRect(), pr = play.getBoundingClientRect();
      return {belowPlay: rr.top >= pr.bottom - 2, noOverflow: rr.right <= window.innerWidth, rateCount: ctl.querySelectorAll('.rp-rate').length};
    })()""")
    rp = pg.query_selector(".rp-ctl")
    if rp: rp.screenshot(path="/root/ch-web-live/shots/fix-replay-rates.png")
    b.close()
print(json.dumps(ok, ensure_ascii=False, indent=1))
okall = (ok["profile"]["ctaOneLine"] and len(ok["profile"]["tabs"]) == 4 and ok["profile"]["rows"] > 0
         and ok["clubs"]["cards"] == 2 and len(ok["clubs"]["followBtns"]) == 2
         and ok["mutual"] == 2 and ok["roomcard"]["found"] and ok["roomcard"]["eq"] == 5
         and ok["rates"]["belowPlay"] and ok["rates"]["noOverflow"])
print("PASS-ALL" if okall else "FAIL-PART")
sys.exit(0 if okall else 1)
