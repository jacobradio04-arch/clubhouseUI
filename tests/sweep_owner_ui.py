#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""سوییپ رگرسیون UI همهٔ قابلیتهای این چند ساعت — هدلس، ۳۹۰px، با موک API."""
import json
import os
import pathlib
import unittest
from playwright.sync_api import sync_playwright

BASE = os.environ.get("PERSIANCLUB_BASE", "http://127.0.0.1:3210")
SHOTS = pathlib.Path("/root/ch-web-live/shots")
SHOTS.mkdir(parents=True, exist_ok=True)

FRIEND_REQ_ACT = {
    "id": "act-fr-1", "is_unread": True, "title": "Sara requested to follow you",
    "logging_context": {"type": 11},
    "details": [{"details": [{"user_id": 777, "name": "سارا"}]}],
}
UNKNOWN_ACT = {
    "id": "act-unk-1", "is_unread": True, "title": "درخواست آزمایشی ناشناخته",
    "logging_context": {"type": 42}, "details": [],
}
MSGS = [
    {"message_id": "m1", "user_id": 1, "user_profile": {"user_id": 1, "name": "علی"}, "message": "سلام به همه", "created_at": 1766000000},
    {"message_id": "m2", "user_id": 2, "user_profile": {"user_id": 2, "name": "مریم"}, "message": "کامنت آزمایشی", "created_at": 1766000100},
]


class Sweep(unittest.TestCase):
    def setUp(self):
        self.play = sync_playwright().start()
        self.browser = self.play.chromium.launch(headless=True, args=["--use-gl=swiftshader"])
        ctx = self.browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, locale="fa-IR")
        ctx.add_init_script("""
          localStorage.setItem("ch_token", "ci-session-token");
          localStorage.setItem("ch_uid", "900");
        """)
        ctx.route("**/api/**", self.route_api)
        self.page = ctx.new_page()
        self.errors = []
        self.page.on("pageerror", lambda exc: self.errors.append(str(exc)[:200]))
        self.page.goto(BASE + "/", wait_until="domcontentloaded")
        self.page.wait_for_selector("#app")
        self.ctx = ctx

    def tearDown(self):
        self.ctx.close()
        self.browser.close()
        self.play.stop()

    def route_api(self, route):
        ep = route.request.url.split("/api/", 1)[-1].split("?", 1)[0]
        b = {"success": True}
        if ep == "me":
            b["user_profile"] = {"user_id": 900, "name": "کاربر آزمایشی"}
        elif ep in ("get_channel", "join_channel"):
            b.update({"channel_id": "SWEEP01", "token": "mock", "topic": "اتاق سوییپ", "users": [], "active_speakers": [], "num_all": 3, "creator_id": 900})
        elif ep == "get_channel_messages":
            b.update({"messages": MSGS, "num_messages": len(MSGS)})
        elif ep == "get_activities":
            b["activities"] = [FRIEND_REQ_ACT, UNKNOWN_ACT]
        elif ep == "accept_follow":
            b["success"] = True
        elif ep in ("get_chats",):
            b["chats"] = []
        elif ep == "get_replays":
            b["replays"] = []
        elif ep in ("get_followers", "get_following", "get_followers_ids"):
            b.update({"users": [], "following_ids": []})
        elif ep == "get_profile":
            b["user_profile"] = {"user_id": 900, "name": "کاربر آزمایشی", "username": "ci_user"}
        route.fulfill(status=200, headers={"content-type": "application/json"}, body=json.dumps(b))

    def shot(self, name):
        self.page.screenshot(path=str(SHOTS / f"sweep-{name}.png"), full_page=True)

    def test_01_room_comments_single_fab(self):
        self.page.evaluate("async () => await roomScreen('SWEEP01')")
        self.page.wait_for_timeout(600)
        self.assertTrue(self.page.evaluate("!!document.getElementById('lc-feed')"))
        txt = self.page.evaluate("document.getElementById('lc-feed').innerText")
        self.assertIn("کامنت آزمایشی", txt, "کامنتهای زنده رندر نشد")
        fab = self.page.evaluate("document.querySelectorAll('#b-comments').length")
        self.assertEqual(fab, 1, "دکمهٔ کامنت اتاق باید تک باشد")
        self.assertFalse(self.page.evaluate("!!document.getElementById('rp-cmts')"), "چیپ تکراری حذف نشده")
        self.shot("room-comments")
        self.assertEqual(self.errors, [], "pageerror: " + "; ".join(self.errors))

    def test_02_comments_anywhere_via_old_fab(self):
        self.page.evaluate("async () => await roomScreen('SWEEP01')")
        self.page.wait_for_timeout(600)
        self.page.evaluate("async () => await homeScreen()")
        self.page.wait_for_timeout(300)
        # رفتار جدید روی دکمهٔ قدیمی: تیک interval سیمکشی fab
        self.page.wait_for_timeout(1700)
        self.page.evaluate("document.getElementById('b-comments').click()")
        self.page.wait_for_timeout(700)
        self.assertTrue(self.page.evaluate("!!document.getElementById('anywhere-comments-ov')"), "شیت کامنت همهصفحهای باز نشد")
        self.shot("comments-anywhere")
        self.assertEqual(self.errors, [], "pageerror: " + "; ".join(self.errors))

    def test_03_notifications_fr_buttons_and_unknown(self):
        self.page.evaluate("() => notifModal()")
        self.page.wait_for_timeout(800)
        body = self.page.evaluate("(document.getElementById('nt-modal')||{}).innerText || ''")
        self.assertIn("درخواست دوستی داد", body, "اعلان درخواست دوستی رندر نشد")
        self.assertIn("درخواست آزمایشی ناشناخته", body, "اعلان ناشناخته رندر نشد (نباید کرش کند)")
        accept = self.page.evaluate("Array.from(document.querySelectorAll('#nt-modal button')).map(b=>b.textContent.trim())")
        self.assertIn("تایید", accept, "دکمهٔ تایید نیست")
        self.assertIn("نپذیرفتن", accept, "دکمهٔ نپذیرفتن نیست")
        self.page.evaluate("() => [...document.querySelectorAll('#nt-modal button')].find(b => b.textContent.trim()==='تایيد'||b.textContent.trim()==='تایید').click()")
        self.page.wait_for_timeout(600)
        body2 = self.page.evaluate("(document.getElementById('nt-modal')||{}).innerText || ''")
        self.assertIn("دوستی برقرار شد", body2, "بعد از تایید ردیف وضعیت نمیگیرد")
        self.shot("notif-fr-accept")
        self.assertEqual(self.errors, [], "pageerror: " + "; ".join(self.errors))

    def test_04_notifications_mark_all(self):
        self.page.evaluate("() => notifModal()")
        self.page.wait_for_timeout(800)
        self.page.evaluate("() => { const b = document.getElementById('nt-mark'); if (b) b.click(); }")
        self.page.wait_for_timeout(500)
        self.assertEqual(self.errors, [], "pageerror در علامتگذاری همه")
        self.shot("notif-markall")

    def test_05_mic_markers_and_badge(self):
        self.page.evaluate("""async () => {
          await roomScreen('SWEEP01');
          S.users = [
            { user_id: 900, name: 'من', is_speaker: true, is_moderator: true, is_muted: true },
            { user_id: 5, name: 'شنونده', is_muted: false }
          ];
          drawUsers();
        }""")
        self.page.wait_for_timeout(400)
        off = self.page.evaluate("(()=>{ S.users = [{ user_id: 900, name: 'من', is_speaker: true, is_moderator: true, is_muted: true }, { user_id: 5, name: 'شنونده' }]; drawUsers(); return document.querySelectorAll('.umic-off').length; })()")
        self.assertGreaterEqual(off, 1, "نشانگر میکبسته گوشهٔ آواتار نیست")
        big = self.page.evaluate("document.querySelectorAll('.mic-pill, .umic-white-pill').length")
        self.assertEqual(big, 0, "پیل سفید بزرگ میک نباید باشد")
        mods = self.page.evaluate("document.querySelectorAll('.role-badge.mod').length")
        self.assertEqual(mods, 1, "بج مدیر باید دقیقاً یکی باشد")
        self.shot("room-users")
        self.assertEqual(self.errors, [], "pageerror: " + "; ".join(self.errors))

    def test_06_dm_screen_and_archive(self):
        self.page.evaluate("async () => { try { await chatsScreen(); } catch (e) { throw new Error('chats: ' + e.message); } }")
        self.page.wait_for_timeout(600)
        self.assertTrue(self.page.evaluate("!!document.getElementById('app') && document.getElementById('app').innerText.length > 0"))
        self.page.evaluate("async () => { try { await archivedChatsScreen(); } catch (e) { throw new Error('archive: ' + e.message); } }")
        self.page.wait_for_timeout(600)
        self.assertEqual(self.errors, [], "pageerror در DM/آرشیو")
        self.shot("dm-archive")

    def test_07_settings_and_profile_modals(self):
        self.page.evaluate("() => openSettingsModal()")
        self.page.wait_for_timeout(600)
        self.assertTrue(self.page.evaluate("!!document.querySelector('.nt-bg, .sheet-bg')"), "مودال تنظیمات باز نشد")
        self.shot("settings-modal")
        self.page.evaluate("() => { const bg = document.querySelector('.nt-bg, .sheet-bg'); if (bg) bg.remove(); }")
        self.page.evaluate("() => openProfileModal()")
        self.page.wait_for_timeout(600)
        self.assertTrue(self.page.evaluate("!!document.querySelector('.nt-bg, .sheet-bg')"), "مودال پروفایل باز نشد")
        self.shot("profile-modal")
        self.assertEqual(self.errors, [], "pageerror در مودالها")

    def test_08_keepalive_boot(self):
        ka = self.page.evaluate("typeof window.CHKeepAlive")
        self.assertEqual(ka, "object", "CHKeepAlive بارگذاری نشده")
        self.assertTrue(self.page.evaluate("!!window.CHKeepAlive && typeof window.CHKeepAlive.bootValidate === 'function'"))
        self.shot("keepalive")


if __name__ == "__main__":
    unittest.main(verbosity=2)
