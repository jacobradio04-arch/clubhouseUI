import json, time, sys
from playwright.sync_api import sync_playwright

TOK = json.load(open("/root/reprobe/tok_1945367026.json"))["auth_token"]
BASE = "http://127.0.0.1:3210"
OUT = "/root/clubweb-study/snap16b/ch-web/static/shots"
UR = "1945367026"

def shoot(page, name):
    page.screenshot(path=f"{OUT}/{name}.png", full_page=False)
    print("shot:", name)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                        locale="fa-IR")
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append("console:"+m.text) if m.type == "error" else None)
    page.goto(BASE, wait_until="networkidle")
    page.evaluate(f"localStorage.setItem('ch_token','{TOK}');localStorage.setItem('ch_uid','{UR}')")
    page.reload(wait_until="networkidle")
    time.sleep(2)

    # 1) settings (comparison shot, same session)
    page.evaluate("settingsScreen && settingsScreen()")
    time.sleep(1); shoot(page, "tree-settings-cmp")

    # 2) profile -> followers subpage (tree subShell with tabs)
    page.evaluate("profileScreen()")
    time.sleep(3)
    shoot(page, "tree-profile")
    page.evaluate("profileListsScreen && profileListsScreen('followers', 1945367026)")
    time.sleep(3)
    shoot(page, "tree-profile-followers")
    page.evaluate("profileListsScreen('houses', 1945367026)")
    time.sleep(3)
    shoot(page, "tree-profile-houses")
    page.evaluate("profileListsScreen('replays', 1945367026)")
    time.sleep(3)
    shoot(page, "tree-profile-replays")

    # 3) activities with iOS tabs
    page.evaluate("activitiesScreen()")
    time.sleep(3)
    shoot(page, "tree-activities")
    # tap a tab
    page.evaluate("document.querySelector('#act-seg .seg-b[data-c=follow]') && document.querySelector('#act-seg .seg-b[data-c=follow]').click()")
    time.sleep(1); shoot(page, "tree-activities-tab")

    # 4) chats list + thread sheet
    page.evaluate("chatsScreen()")
    time.sleep(3)
    shoot(page, "tree-chats")
    has_conv = page.evaluate("document.querySelectorAll('#ch-list .conv-row').length")
    if has_conv:
        page.evaluate("document.querySelector('#ch-list .conv-row').click()")
        time.sleep(3)
        shoot(page, "tree-chat-thread")
        page.evaluate("document.querySelector('.dm-sheet .sheet-bg') && document.querySelector('.dm-sheet ~ .sheet-bg').click()")
        time.sleep(1)

    # 5) diag subpage
    page.evaluate("diagScreen()")
    time.sleep(2)
    shoot(page, "tree-diag")

    # back navigation proof: from diag back -> home
    page.evaluate("document.getElementById('toplink') && document.getElementById('toplink').click()")
    time.sleep(1)
    print("after-back title:", page.evaluate("document.querySelector('.top-title') ? document.querySelector('.top-title').textContent : ''"))

    print("JS errors:", errors[:10])
    b.close()
