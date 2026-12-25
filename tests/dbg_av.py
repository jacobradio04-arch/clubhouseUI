import json
from playwright.sync_api import sync_playwright
TOK = json.load(open("/tmp/tok.json"))
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR").new_page()
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: errors.append("console:" + m.text) if m.type == "error" else None)
    pg.goto("http://127.0.0.1:3210/")
    pg.evaluate(f"localStorage.setItem('ch_token','{TOK['auth_token']}');localStorage.setItem('ch_uid','{TOK['user_id']}')")
    pg.goto("http://127.0.0.1:3210/")
    pg.wait_for_timeout(3000)
    print("topbar html:", pg.evaluate("document.querySelector('.topbar')?.outerHTML?.slice(0,600)"))
    print("S.me:", pg.evaluate("JSON.stringify(window.S && S.me ? {name:S.me.name, photo_url:(S.me.photo_url||'').slice(0,80), username:S.me.username} : null)"))
    print("me api:", pg.evaluate("api('me',{}).then(r=>JSON.stringify(r).slice(0,200))"))
    pg.wait_for_timeout(2500)
    print("after me, S.me:", pg.evaluate("window.S&&S.me?S.me.name:null"))
    print("ERRORS:", errors[:10])
    b.close()
