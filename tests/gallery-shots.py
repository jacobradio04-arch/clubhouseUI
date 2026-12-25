#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""گالری اسکرین کامل وباپ — playwright موبایل 390×844.
حالت توکن: اگر یکی از توکنهای /root/reprobe/ زنده بود با API واقعی.
وگرنه هارنس داخلی: مسیر /api/* با دادهٔ ساختگی mock میشود (هیچ تغییری در کد محصول).
خروجی: static/shots/gallery/*.png + gallery.html
"""
import json, os, sys, glob, time, urllib.request, uuid

REPO = "/root/clubweb-study/snap16b/ch-web"
OUT = REPO + "/static/shots/gallery"
os.makedirs(OUT, exist_ok=True)

def pick_token():
    best = None
    for f in sorted(glob.glob("/root/reprobe/tok_*.json"), key=os.path.getmtime, reverse=True):
        d = json.load(open(f))
        tok = d.get("auth_token") or d.get("token") or ""
        uid = str(d.get("user_profile_id") or d.get("user_id") or d.get("uid") or "")
        if not tok:
            continue
        h = {"X-CH-Token": tok, "X-CH-UID": uid, "Content-Type": "application/json",
             "X-CH-AppVersion": "0.1.8", "X-CH-AppBuild": "2576",
             "X-CH-DeviceId": str(uuid.uuid4()), "X-CH-UserID": uid, "User-Agent": "clubhouse/android"}
        try:
            r = urllib.request.urlopen(urllib.request.Request(
                "http://127.0.0.1:3210/api/me", data=b"{}", headers=h), timeout=25)
            j = json.loads(r.read())
            if j.get("success"):
                up = j.get("user_profile") or {}
                return tok, uid, up.get("first_name", "?"), f
        except Exception:
            pass
        time.sleep(1)
    return None

def U(i, n, **kw):
    return dict({"user_id": i, "name": n, "photo_url": "", "username": "u" + str(i),
                 "first_name": n, "follower_count": 100 + (i % 40) * 37, "following_count": 80 + i % 30}, **kw)

CLUB = {"social_club_id": 5501, "name": "هاوس فناوری و استارتاپ", "description":
        "هاوس هفتگی دربارهٔ محصول، طراحی و استارتاپهای ایرانی. هر پنجشنبه اتاق زنده داریم.",
        "photo_url": "", "num_members": 1240, "num_followers": 2310,
        "permissions": {"is_club_member": True, "is_club_admin": False, "is_club_founder": False},
        "is_pinned": True}
REPLAY = {"channel": "RPLMOCK1", "topic": "پادکست دربارهٔ آیندهٔ هوش مصنوعی", "duration_ms": 1840000,
          "num_all": 23, "creator_profile_id": 101, "social_club_id": 5501,
          "createdAt": 1766000000, "welcome": None}

def mock_api(ep):
    """هارنس: پاسخهای ساختگی برای همهٔ endpointهای خواندنی UI (هیچکدام در کد محصول نمیرود)."""
    users = [U(101, "سارا محمدی", bio="محصول‌ساز | Twitter: sara_m | Instagram: sara.m",
               twitter_username="sara_m", instagram_username="sara.m", is_speaker=True, is_moderator=True),
             U(102, "امیر رضایی", bio="بنیانگذار هاوس فناوری", is_speaker=True, is_founder=True),
             U(103, "نگار حسینی", bio="طراح رابط کاربری", is_speaker=True),
             U(104, "حسین کریمی", bio="مهندس صدا", is_speaker=True),
             U(105, "مریم عبدی", bio="منتقد فناوری", is_speaker=True, is_muted=True)]
    ROOM = {"success": True, "channel_id": "MOCKROOM1", "channel": "MOCKROOM1",
            "creator_profile_id": 101, "user_profile_id": 900, "user_capabilities": {"is_moderator": True},
            "token": "1mocktoken", "topic": "گفتوگو دربارهٔ طراحی رابط کاربری موبایل",
            "users": users + [U(900, "خودم (توکن تست)", bio="حساب آزمایشی گالری",
                                twitter_username="me_test", instagram_username="me.test", is_speaker=True)] +
                    [U(200 + i, "تماشاچی " + str(i + 1)) for i in range(11)],
            "active_speakers": [{"user_id": 104}], "num_all": 17,
            "emoji_reaction_options": ["🙌", "❤️", "😂", "🔥", "👏"]}
    MSGS = {"success": True, "num_messages": 5, "messages": [
        {"message_id": str(i), "message": ["سلام به همه، اتاق شروع شد!",
            "نظرت دربارهٔ نسخهٔ جدید فید چیه؟", "زیرنویس زنده واقعا عالیه",
            "من از تب انتظار میانم 🙌", "آخرین بخش خیلی جذاب بود"][i],
         "user_profile": users[i % 5]} for i in range(5)]}
    search_items = ([{"object_type": "UserProfile", "user_profile": u} for u in users] +
        [{"object_type": "SocialClub", "social_club": CLUB},
         {"object_type": "LiveChannel", "channel": {"channel": "MOCKROOM1", "topic": "اتاق زندهٔ هفتگی — طراحی محصول",
            "creator_profile": users[0], "num_all": 17, "users": users[:4]}}] +
        [{"object_type": "Replay", "replay": dict(REPLAY)}])
    d = {
        "me": {"success": True, "user_profile": U(900, "خودم", bio="حساب آزمایشی گالری | Twitter: me_test | Instagram: me.test",
                 twitter_username="me_test", instagram_username="me.test", num_followers=214, num_following=186),
               "following_ids": [101, 102, 103]},
        "search": {"success": True, "items": search_items, "count": len(search_items)},
        "search_users": {"success": True, "users": users},
        "search_clubs": {"success": True, "social_clubs": [CLUB]},
        "get_suggested_follows_all": {"success": True, "users": users},
        "get_followers_to_follow": {"success": True, "users": users},
        "get_discovery_feed": {"success": True, "clubs": [CLUB, dict(CLUB, social_club_id=5502, name="هاوس تاریخ ایران", num_members=860)]},
        "get_recent_channels_speakers": {"success": True, "users": users[:4]},
        "get_feed_v": {"success": True, "items": []},
        "get_social_club_events": {"success": True, "events": [
            {"event_id": 9101, "event_hashid": "e9101", "name": "نشست هفتگی: آیندهٔ کلابهاوس فارسی", "time_start_epoch": 1766200000, "social_club": CLUB},
            {"event_id": 9102, "event_hashid": "e9102", "name": "دربهای باز استارتاپ", "time_start_epoch": 1766500000, "social_club": CLUB}]},
        "get_activities": {"success": True, "activities": [
            {"activity_id": 1, "type": 1, "is_unread": True, "created_at": 1766100000,
             "user_profile": users[0], "details": [{"avatar": {"thumbnails": []}}],
             "message": "added you.", "notif_type": "follow"},
            {"activity_id": 2, "type": 2, "is_unread": False, "created_at": 1766050000,
             "user_profile": users[1], "details": [{"avatar": {"thumbnails": []}}],
             "message": "دعوت شما را پذیرفت", "notif_type": "friend"}],
            "expand_activities": [{"activity_id": 3, "is_unread": True, "user_profile": users[2], "details": [], "message": "added you back.", "notif_type": "follow"}]},
        "get_profile": {"success": True, "user_profile": U(101, "سارا محمدی",
            bio="محصول‌ساز و مدرس | Twitter: sara_m | Instagram: sara.m",
            twitter_username="sara_m", instagram_username="sara.m", num_followers=8432, num_following=512,
            is_followed_by_me=True, follows_me=True)},
        "get_user_social_clubs": {"success": True, "clubs": [CLUB]},
        "get_social_club": {"success": True, "social_club": CLUB,
            "permissions": {"is_club_member": True, "is_club_admin": False, "is_club_founder": False, "can_view_member_list": True},
            "capabilities": {}},
        "get_social_club_members": {"success": True, "users": users + [U(300 + i, "عضو هاوس " + str(i + 1)) for i in range(9)]},
        "get_social_club_waitlist": {"success": True, "waitlist_users": [U(400 + i, "منتظر " + str(i + 1)) for i in range(5)]},
        "join_channel": ROOM, "get_channel": ROOM, "get_channel_messages": MSGS,
        "emoji_reaction_options": {"success": True, "emoji_reactions": ["🙌", "❤️", "😂", "🔥", "👏"]},
        "get_handraise_queue": {"success": True, "handraises": [
            {"user_profile": U(501, "در نوبت — علی"), "raised_hand_timestamp": 1766100000},
            {"user_profile": U(502, "در نوبت — زهرا"), "raised_hand_timestamp": 1766100500}]},
        "get_channel_user_poll": {"success": True, "poll": {
            "question": "کدام نسخهٔ فید را ترجیح میدهی؟", "my_vote": 0, "options": [
                {"text": "نسخهٔ الف — کارتی", "vote_count": 34},
                {"text": "نسخهٔ ب — فهرستی", "vote_count": 21}]}},
        "get_conversations": {"success": True, "conversations": [
            {"conversation_id": 8001, "users": [users[0], U(900, "خودم")],
             "preview_segment_text": "سلام، اتاق فردا یادت نره", "time_content_updated": 1766100000,
             "has_new_segments": True, "num_unread_segments": 2},
            {"conversation_id": 8002, "users": [users[2], U(900, "خودم")],
             "preview_segment_text": "ممنون از دعوتت 🙌", "time_content_updated": 1766090000}]},
        "get_conversation": {"success": True, "conversation": {"conversation_id": 8001, "users": [users[0], U(900, "خودم")],
            "segments": [{"segment_id": str(i), "user_text": ["سلام!", "فردا ساعت ۹ اتاق داریم", "حتما هستم", "عیب نداره، منتظرتم", "بعد از اتاق میام دایرکت"][i],
             "duration": 3400, "created_at": 1766099000 + i * 60000, "creator_user_profile": (users[0] if i % 2 == 0 else U(900, "خودم"))} for i in range(5)]}},
        "get_dm_conversation_requests": {"success": True, "requests": [
            {"conversation_id": 8100, "users": [users[3], U(900, "خودم")],
             "preview_segment_text": "سلام، میتونم سوال بپرسم؟", "time_content_updated": 1766080000}]},
        "get_replays": {"success": True, "replays": [dict(REPLAY), dict(REPLAY, channel="RPLMOCK2", topic="جلسهٔ پرسش و پاسخ محصول", duration_ms=900000)]},
        "get_profile_replay_feed": {"success": True, "replays": [{"replay": dict(REPLAY)}]},
        "get_saved_replays": {"success": True, "replays": []},
        "join_replay_channel": {"success": True, "audio_m3u8_url": "/rp/x.m3u8",
            "num_ever": 342, "can_save": True, "time_live_started": "2025-12-18T20:00:00Z",
            "time_live_ended": "2025-12-18T20:35:00Z",
            "all_primary_speaker_user_profiles": [{"user_id": 101, "name": "سارا محمدی", "photo_url": "", "username": "u101"}],
            "source_channel": {"channel": "RPLMOCK1", "topic": REPLAY["topic"], "channel_id": "RPLMOCK1",
            "social_club": {"name": "هاوس فناوری و استارتاپ", "photo_url": ""}},
            "duration_ms": REPLAY["duration_ms"], "num_all": REPLAY["num_all"]},
        "get_channel_replayers": {"success": True, "users": users[:3]},
        "get_followers": {"success": True, "users": users + [U(600 + i, "فالوور " + str(i + 1)) for i in range(8)], "count": 214},
        "get_mutual_follows": {"success": True, "users": users[:3]},
        "get_clubs": {"success": True, "clubs": [CLUB]},
        "get_user_badges": {"success": True, "badges": []},
        "get_account_settings": {"success": True, "user_settings": {"email": "test@example.com", "phone_number": "+98912xxxxxxx", "is_message_requests_enabled": True}},
        "get_settings": {"success": True},
        "get_language_preferences": {"success": True, "languages": ["fa"]},
        "get_blocked_users": {"success": True, "users": []},
        "get_received_waves": {"success": True, "waves": []},
        "get_initiated_waves": {"success": True, "waves": []},
        "get_profile_poll_feed": {"success": True, "polls": []},
        "get_profile_feed": {"success": True, "items": []},
        "check_for_update": {"success": True},
        "get_social_club_messages": {"success": True, "messages": []},
    }
    if ep in d:
        return d[ep]
    return {"success": True}

MODE = None
TOKEN = UID = None
SHOTS = []

def shot(pg, fname, wait=1.0):
    pg.wait_for_timeout(int(wait * 1000))
    path = OUT + "/" + fname + ".png"
    pg.screenshot(path=path)
    if fname not in SHOTS:
        SHOTS.append(fname)
    print("shot:", fname)

def run():
    global MODE, TOKEN, UID
    picked = pick_token()
    if picked:
        TOKEN, UID, name, f = picked
        MODE = "live"
        print(f"LIVE TOKEN: {f} — {name}")
    else:
        MODE = "harness"
        TOKEN, UID = "harness-token", "900"
        print("NO LIVE TOKEN — harness mode (mock API)")

    from playwright.sync_api import sync_playwright
    shots = SHOTS

    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-gl=swiftshader", "--no-sandbox"])
        ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="fa-IR",
                            device_scale_factor=2, is_mobile=True, has_touch=True,
                            user_agent="Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36")
        pg = ctx.new_page()
        if MODE == "harness":
            def route(r):
                url = r.request.url
                if "/api/" in url:
                    ep = url.split("/api/")[1].split("?")[0]
                    body = json.dumps(mock_api(ep))
                    r.fulfill(status=200, content_type="application/json", body=body)
                    return
                r.continue_()
            pg.route("**/*", route)
        pg.on("pageerror", lambda e: print("PAGEERR:", str(e)[:150]))

        # ── لاگین (روشن) ──
        pg.goto("http://127.0.0.1:3210/", wait_until="domcontentloaded")
        pg.wait_for_timeout(1200)
        pg.evaluate("loginScreen()")
        shot(pg, "01-ورود-روشن", 1.0)
        # ── لاگین (تیره) ──
        pg.evaluate("setTheme('dark'); loginScreen()")
        shot(pg, "02-ورود-تیره", 0.8)
        pg.evaluate("setTheme('light')")
        # ── ثبتنام ──
        pg.evaluate("otpSignup('09120000000','1234')")
        shot(pg, "03-ثبتنام", 0.8)

        # ── ورود با توکن ──
        pg.evaluate(f"localStorage.setItem('ch_token','{TOKEN}'); localStorage.setItem('ch_uid','{UID}')")
        pg.goto("http://127.0.0.1:3210/", wait_until="domcontentloaded")
        pg.wait_for_timeout(3500)  # خانه + سکشنها لود شوند
        shot(pg, "04-خانه-فید", 1.0)
        pg.evaluate("window.scrollTo(0, document.body.scrollHeight/3)")
        shot(pg, "05-خانه-فید-ادامه", 0.6)

        call(pg, "liveRoomsAll()", "06-اتاقهای-زنده")
        call(pg, "exploreScreen()", "07-جستجو-اکسپلور")
        call(pg, "notificationsScreen()", "08-اعلانها")
        call(pg, "profileScreen()", "09-پروفایل-خودم")
        call(pg, "othersProfileScreen(101)", "10-پروفایل-دیگران-سوشال")
        call(pg, "clubScreen(5501)", "11-هاوس-اعضا", 2.0)
        pg.evaluate("document.querySelector('.sc-tab[data-t=\"tp-mem\"]').click()")
        shot(pg, "11b-هاوس-لیست-اعضا", 1.5)
        pg.evaluate("document.querySelector('.sc-tab[data-t=\"tp-wait\"]').click()")
        shot(pg, "12-هاوس-تب-انتظار", 1.5)
        # نوار عضویت در هرو (همین صفحهٔ ۱۱) — اسکرول بالا
        pg.evaluate("window.scrollTo(0,0); document.querySelectorAll('.tabs .tab')[0]?.click()")
        shot(pg, "13-هاوس-نوار-عضویت", 1.2)

        # ── اتاق لایو ──
        pg.evaluate("roomScreen('MOCKROOM1')")
        pg.wait_for_timeout(4000)
        shot(pg, "14-اتاق-لایو-سخنرانها", 1.0)
        pg.evaluate("chatSheet()")
        shot(pg, "15-اتاق-چت-بکچنل", 1.2)
        pg.keyboard.press("Escape"); pg.evaluate("document.querySelector('.sheet-bg')?.click()")
        pg.wait_for_timeout(300)
        pg.evaluate("roomReactionSheet('MOCKROOM1')")
        shot(pg, "16-اتاق-واکنشها", 1.0)
        pg.evaluate("document.querySelector('.sheet-bg')?.click()"); pg.wait_for_timeout(300)
        # پنل زیرنویس زنده (پنل جمعشدنی زیر فید کامنتها)
        pg.evaluate("(()=>{const t=document.getElementById('cap-tgl');t&&t.click();const p=document.getElementById('cap-lines');p&&p.scrollIntoView({block:'center'})})()")
        shot(pg, "17-اتاق-زیرنویس-زنده", 1.0)
        # پنل زمانسنج مناظره
        pg.evaluate("(()=>{const t=document.getElementById('dbt-tgl');t&&t.click();const b=document.getElementById('dbt-body');b&&b.scrollIntoView({block:'center'})})()")
        shot(pg, "18-اتاق-زمانسنج-مناظره", 0.8)
        # لاگ نوبت
        pg.evaluate("(()=>{dbtLogAdd(104,'حسین کریمی',45);dbtLogAdd(101,'سارا محمدی',62);const l=document.getElementById('dbt-log');l&&(l.style.display='block',l.scrollIntoView({block:'center'}))})()")
        shot(pg, "19-اتاق-لاگ-نوبت", 0.8)
        # رأیگیری A/B
        pg.evaluate("(()=>{const p=document.getElementById('poll');p&&p.scrollIntoView({block:'center'})})()")
        shot(pg, "20-اتاق-رایگیری-AB", 0.8)
        pg.evaluate("leaveRoomAll(true)"); pg.wait_for_timeout(500)

        # ── ریپلی ──
        pg.evaluate("joinReplay({channel:'RPLMOCK1', topic:'پادکست دربارهٔ آیندهٔ هوش مصنوعی', duration_ms:1840000, num_all:23})")
        pg.wait_for_timeout(3000)
        shot(pg, "21-ریپلی-پخش", 1.0)
        pg.evaluate("leaveReplayAll()"); pg.wait_for_timeout(300)

        call(pg, "profileListsScreen('following')", "22-دنبالشدهها", 1.8)
        call(pg, "profileListsScreen('followers')", "23-فالوورها", 1.8)
        call(pg, "settingsScreen()", "24-تنظیمات", 1.5)
        call(pg, "accountSettings()", "25-تنظیمات-حساب", 1.5)
        call(pg, "privacyScreen()", "26-تنظیمات-حریم-خصوصی", 1.2)
        call(pg, "langScreen()", "27-تنظیمات-زبان-ظاهر", 1.0)
        call(pg, "aboutScreen()", "28-تنظیمات-درباره", 1.0)
        pg.evaluate("profileScreen()"); pg.wait_for_timeout(1500)
        pg.evaluate("avatarMenu()")
        shot(pg, "29-منو-آواتار", 1.0)
        pg.evaluate("document.querySelector('.modal-bg,.sheet-bg')?.click()"); pg.wait_for_timeout(300)
        call(pg, "chatsScreen()", "30-چت-DM-فهرست", 1.8)
        call(pg, "friendsScreen()", "31-دوستان", 1.5)
        # صفحهٔ رأیگیری جدا (poll feed) — اگر پروفایل چنین تب دارد
        call(pg, "liveSpeakersAll()", "32-گویندههای-زنده", 1.8)
        call(pg, "popularHousesAll()", "33-هاوسهای-محبوب", 1.8)

        b.close()

    # gallery.html
    html = ['<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">',
            '<title>گالری اسکرین وباپ کلاب‌وب</title><style>',
            'body{font-family:Vazirmatn,system-ui;background:#0d0f14;color:#eee;margin:0;padding:24px}',
            'h1{font-size:22px} .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:16px}',
            '.c{background:#171b24;border-radius:14px;overflow:hidden} .c img{width:100%;display:block}',
            '.c p{margin:0;padding:8px 10px;font-size:14px}</style></head><body>',
            '<h1>گالری اسکرین کامل وباپ کلاب‌وب — ' + MODE + '</h1><div class="g">']
    for s in shots:
        html.append(f'<div class="c"><a href="{s}.png" target="_blank"><img loading="lazy" src="{s}.png"></a><p>{s}</p></div>')
    html.append('</div></body></html>')
    open(REPO + "/static/shots/gallery/gallery.html", "w").write("\n".join(html))
    print("TOTAL SHOTS:", len(shots))

def call(pg, expr, fname, wait=1.0):
    try:
        pg.evaluate(expr)
        shot(pg, fname, wait)
    except Exception as e:
        print("SKIP", fname, "—", str(e)[:120])

if __name__ == "__main__":
    run()
