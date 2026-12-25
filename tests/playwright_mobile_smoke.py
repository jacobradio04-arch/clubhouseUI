#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Headless Chromium smoke tests at 390px plus deterministic 401 session scenarios."""
import json
import os
import pathlib
import unittest
from playwright.sync_api import sync_playwright

BASE = os.environ.get("PERSIANCLUB_BASE", "http://127.0.0.1:3210")
ARTIFACTS = pathlib.Path(__file__).resolve().parent / "artifacts"
ARTIFACTS.mkdir(parents=True, exist_ok=True)


class MobileSmoke(unittest.TestCase):
    def setUp(self):
        self.play = sync_playwright().start()
        self.browser = self.play.chromium.launch(headless=True, args=["--use-gl=swiftshader"])
        self.context = self.browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1, locale="fa-IR")
        self.context.add_init_script("""
          localStorage.setItem("ch_token", "ci-session-token");
          localStorage.setItem("ch_uid", "900");
          localStorage.removeItem("ch_room");
          localStorage.removeItem("ch_room_t");
        """)
        self.context.route("**/api/**", self.route_api)
        self.page = self.context.new_page()
        self.page_errors = []
        self.page.on("pageerror", lambda exc: self.page_errors.append(str(exc)[:240]))
        self.page.goto(BASE + "/", wait_until="domcontentloaded")
        self.page.wait_for_selector("#app")

    def tearDown(self):
        self.context.close()
        self.browser.close()
        self.play.stop()

    def route_api(self, route):
        url = route.request.url
        endpoint = url.split("/api/", 1)[-1].split("?", 1)[0]
        if endpoint == "probe_target":
            route.fulfill(status=401, headers={"content-type": "application/json", "X-CH-Error-Class": "authentication_required"},
                          body=json.dumps({"success": False, "error_message": "Invalid token."}))
            return
        if endpoint == "me":
            status = int(getattr(self, "me_status", 200))
            body = {"success": status == 200, "user_profile": {"user_id": 900, "name": "کاربر آزمایشی"}}
            route.fulfill(status=status, headers={"content-type": "application/json"}, body=json.dumps(body))
            return
        if endpoint in ("join_channel", "get_channel"):
            body = {"success": True, "channel_id": "MOBILETEST", "token": "mock-room-token",
                    "topic": "اتاق آزمایشی", "users": [], "active_speakers": [], "num_all": 0}
        elif endpoint == "get_profile":
            body = {"success": True, "user_profile": {"user_id": 900, "name": "کاربر آزمایشی", "username": "ci_user"}}
        elif endpoint in ("get_followers", "get_following", "get_followers_ids"):
            body = {"success": True, "users": [], "following_ids": []}
        else:
            body = {"success": True, "items": [], "users": [], "messages": [], "events": [], "chats": [], "following_ids": []}
        route.fulfill(status=200, headers={"content-type": "application/json"}, body=json.dumps(body))

    def test_transient_invalid_token_text_does_not_clear_session_when_me_is_200(self):
        self.me_status = 200
        result = self.page.evaluate("async () => await api('probe_target', {})")
        self.assertTrue(result.get("_transient_401"))
        self.assertEqual(result.get("_session_probe"), "valid")
        self.assertEqual(self.page.evaluate("localStorage.getItem('ch_token')"), "ci-session-token")
        self.assertNotIn("relogin", self.page.url)

    def test_real_401_from_me_clears_session(self):
        self.me_status = 401
        result = self.page.evaluate("async () => await api('probe_target', {})")
        self.assertTrue(result.get("success") is False)
        self.assertIsNone(self.page.evaluate("localStorage.getItem('ch_token')"))
        self.assertIn("relogin", self.page.url)

    def test_five_primary_screens_render_at_390px(self):
        calls = [
            ("home", "homeScreen()"),
            ("room", "await roomScreen('MOBILETEST')"),
            ("profile", "await profileScreen(900)"),
            ("friends", "friendsScreen()"),
            ("settings", "settingsScreen()"),
        ]
        for label, call in calls:
            self.page.evaluate(f"async () => {{ {call}; }}")
            self.page.wait_for_timeout(450)
            dimensions = self.page.evaluate("""() => ({
              width: document.documentElement.clientWidth,
              scrollWidth: document.documentElement.scrollWidth,
              appText: (document.getElementById('app')?.innerText || '').slice(0, 1000)
            })""")
            self.assertEqual(dimensions["width"], 390, label)
            self.assertLessEqual(dimensions["scrollWidth"], 390, f"{label} overflows horizontally")
            self.assertTrue(dimensions["appText"].strip(), f"{label} rendered no content")
            self.page.screenshot(path=str(ARTIFACTS / f"mobile-{label}.png"), full_page=True)
        self.assertEqual(self.page_errors, [], "browser page errors: " + "; ".join(self.page_errors))


if __name__ == "__main__":
    unittest.main(verbosity=2)
