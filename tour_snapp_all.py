#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""گشت اسنپیسازی: همهٔ صفحات در دو پالت (آبی/سبز) + اسکرین + شمارش pageerror."""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:3210"
EXE = "/root/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome"
OUT = sys.argv[1] if len(sys.argv) > 1 else "shots/snapp-all"
TAG = sys.argv[2] if len(sys.argv) > 2 else "before"
os.makedirs(OUT, exist_ok=True)
TOK = json.load(open("/root/reprobe/tok_72931940.json"))
UID = TOK["user_id"]

PAGES = [
    ("home", "homeScreen()"),
    ("explore", "exploreScreen()"),
    ("chats", "chatsScreen()"),
    ("notifications", "notificationsScreen()"),
    ("notifset", "notifSettingsScreen()"),
    ("replays", "replaysScreen()"),
    ("myclubs", "myClubsScreen()"),
    ("events", "eventsScreen()"),
    ("friends", "friendsScreen()"),
    ("topic", "topicScreen()"),
]

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE, args=["--no-sandbox"])
        for pal in ("a", "b"):
            ctx = await b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR")
            pg = await ctx.new_page()
            pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            await pg.add_init_script("window.addEventListener('error',e=>{window.__errs=(window.__errs||[]).concat((e.error&&e.error.stack)||e.message+' (no stack)')});window.addEventListener('unhandledrejection',e=>{window.__errs=(window.__errs||[]).concat('REJ: '+((e.reason&&e.reason.stack)||e.reason))});")
            await pg.goto(BASE)
            await pg.wait_for_timeout(400)
            await pg.evaluate(f"localStorage.setItem('ch_token',{json.dumps(TOK['auth_token'])});localStorage.setItem('ch_uid',{json.dumps(UID)});localStorage.setItem('ch_palette','{pal}');localStorage.setItem('ch_theme','light');")
            await pg.goto(BASE + "/?v=tour")
            await pg.wait_for_timeout(3500)
            house_id = None
            try:
                house_id = await pg.evaluate("""(async () => {
                  for (const q of ['music','the','a']) {
                    try { const r = await api('search', {query:q, limit_to_object_types:['SocialClub']});
                      const it = (r.items||[]).find(i=>i.social_club && (i.social_club.social_club_id||i.social_club.social_club_slug));
                      if (it) return String(it.social_club.social_club_id || it.social_club.social_club_slug);
                    } catch(e) {}
                  }
                  return null;
                })()""")
            except Exception as e:
                print("house probe:", str(e)[:120])
            other_uid = None
            try:
                other_uid = await pg.evaluate("""(async () => {
                  const r = await api('get_recent_channels_speakers', {});
                  return (r.users||[]).map(u=>u.user_id||u.user_profile?.user_id).find(Boolean) || null;
                })()""")
            except Exception as e:
                print("uid probe:", str(e)[:120])
            await pg.evaluate("homeScreen()")
            await pg.wait_for_timeout(1500)
            for key, fn in PAGES:
                try:
                    await pg.evaluate(fn)
                    await pg.wait_for_timeout(2500)
                    await pg.screenshot(path=os.path.join(OUT, f"{TAG}-{pal}-{key}.png"))
                    print("shot", pal, key)
                except Exception as e:
                    print("ERR", pal, key, str(e)[:150])
            # صفحههای شناسهدار
            for key, expr in [("house", f"typeof clubScreen==='function'&&clubScreen({json.dumps(house_id)})"),
                              ("otherprof", f"typeof othersProfileScreen==='function'&&othersProfileScreen({json.dumps(other_uid)})"),
                              ("profile", "typeof profileScreen==='function'&&profileScreen()")]:
                try:
                    ok = await pg.evaluate(f"(async()=>{{ {expr}; return 'ok';}})()")
                    await pg.wait_for_timeout(2800)
                    await pg.screenshot(path=os.path.join(OUT, f"{TAG}-{pal}-{key}.png"))
                    print("shot", pal, key, ok)
                except Exception as e:
                    print("ERR", pal, key, str(e)[:150])
            # شیت اعلان (زنگ) — کلیک واقعی
            try:
                await pg.evaluate("homeScreen()")
                await pg.wait_for_timeout(1200)
                await pg.evaluate("document.getElementById('tb-bell').click()")
                await pg.wait_for_timeout(1800)
                await pg.screenshot(path=os.path.join(OUT, f"{TAG}-{pal}-notifsheet.png"))
                print("shot", pal, "notifsheet")
                st = await pg.evaluate("window.__errs||[]")
                for e in st: errs.append("STACK: " + str(e)[:600])
            except Exception as e:
                print("ERR notifsheet", pal, str(e)[:150])
            try:
                st = await pg.evaluate("window.__errs||[]")
                for e in st: errs.append("STACK: " + str(e)[:800])
            except Exception: pass
            await ctx.close()
        await b.close()
    print("PAGEERRORS:", len(errs))
    for e in errs[:10]:
        print(" -", e)
asyncio.run(main())
