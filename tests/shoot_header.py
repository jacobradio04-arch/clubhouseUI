import json, sys, os
from playwright.sync_api import sync_playwright

REPO = "/root/clubweb-study/snap16b/ch-web"
TOK = json.load(open("/root/reprobe/tok_110170018.json"))
tag = sys.argv[1] if len(sys.argv) > 1 else "before"
os.makedirs(f"{REPO}/static/shots", exist_ok=True)
errors = []

with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=swiftshader"])
    for name, vw, vh in [("m", 390, 844), ("d", 1280, 900)]:
        ctx = b.new_context(viewport={"width": vw, "height": vh},
                            locale="fa-IR", device_scale_factor=2)
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto("http://127.0.0.1:3210/")
        pg.evaluate(f"localStorage.setItem('ch_token','{TOK['auth_token']}');localStorage.setItem('ch_uid','{TOK['user_id']}')")
        pg.goto("http://127.0.0.1:3210/")
        pg.wait_for_timeout(2500)
        pg.screenshot(path=f"{REPO}/static/shots/hdr-{tag}-{name}-home.png")
        # open avatar menu
        try:
            pg.click("#top-av, .top-av", timeout=3000)
            pg.wait_for_timeout(700)
            pg.screenshot(path=f"{REPO}/static/shots/hdr-{tag}-{name}-menu.png")
        except Exception as e:
            errors.append(f"menu-{name}: {e}")
        pg.close(); ctx.close()
    b.close()
print("ERRORS:", json.dumps(errors, ensure_ascii=False))
