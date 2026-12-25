# -*- coding: utf-8 -*-
"""Regression checks for live-room reaction placement and proxy error feedback."""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]


class LiveRoomReactionRegression(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.room = (ROOT / "static" / "app-room.js").read_text(encoding="utf-8")
        cls.app = (ROOT / "static" / "app.js").read_text(encoding="utf-8")
        cls.index = (ROOT / "static" / "index.html").read_text(encoding="utf-8")

    def test_incoming_reactions_are_anchored_to_the_user(self):
        self.assertIn("spawnUserReaction(k, u.channel_emoji)", self.room)
        self.assertNotIn("spawnFloatReaction(u.channel_emoji)", self.room)

    def test_incoming_bubble_is_added_after_final_member_rerender(self):
        refresh = self.room.split("async function refreshRoomInner()", 1)[1].split("function drawUsers()", 1)[0]
        final_render = refresh.rfind("drawUsers();")
        reaction_attach = refresh.find("trackIncomingReactions(c.users)")
        self.assertGreater(final_render, -1, "member list must be rendered")
        self.assertGreater(reaction_attach, final_render, "reaction bubbles must attach after the final member DOM replacement")
        self.assertIn("if (Array.isArray(c.users)) trackIncomingReactions(c.users);", refresh)

    def test_reaction_cleanup_is_safe_after_member_dom_replacement(self):
        reaction = self.room.split("function spawnUserReaction(", 1)[1].split("function spawnFloatReaction(", 1)[0]
        self.assertIn("card.appendChild(bubble)", reaction)
        self.assertIn("setTimeout(() => bubble.remove(), 1900)", reaction)
        self.assertNotIn("card.innerHTML", reaction)
        self.assertNotIn("card.removeChild(bubble)", reaction)

    def test_own_reaction_is_deduplicated_against_next_snapshot(self):
        self.assertIn('S._lastRx[String(S.uid)] = { e, t: Date.now() }', self.room)
        self.assertIn("spawnUserReaction(S.uid, e)", self.room)

    def test_reaction_dom_is_text_only_and_timer_cleanup_is_safe(self):
        self.assertIn("bubble.textContent = emoji", self.room)
        self.assertIn("setTimeout(() => bubble.remove(), 1900)", self.room)

    def test_proxy_error_class_is_consumed_by_client(self):
        self.assertIn('r.headers.get("X-CH-Error-Class")', self.app)
        self.assertIn('chErrorClass === "upstream_unavailable"', self.app)
        self.assertIn('chErrorClass === "network_timeout"', self.app)

    def test_project_palette_has_no_purple_and_uses_blue_gradients(self):
        for forbidden in ("#6B4EFF", "#A855F7", "#5B3BE8", "#37249E", "#8E7BFF", "#BF5AF2"):
            self.assertNotIn(forbidden.lower(), self.app.lower() + self.room.lower() + (ROOT / "static" / "style.css").read_text(encoding="utf-8").lower())
        self.assertIn('name: "آبی عمیق"', self.app)
        self.assertIn('linear-gradient(135deg, #0A84FF, #0066CC)', (ROOT / "static" / "style.css").read_text(encoding="utf-8"))

    def test_static_asset_bust_matches_lazy_chunk_bust(self):
        match = re.search(r"const CH_BUST = (\d+);", self.app)
        self.assertIsNotNone(match)
        bust = match.group(1)
        core_assets = re.findall(
            r"(?:style\.css|(?:perf-guard|af-switcher|realtime|icons|hero-slides|jalali|app)\.js)\?v=(\d+)",
            self.index,
        )
        self.assertTrue(core_assets)
        self.assertEqual(set(core_assets), {bust})


if __name__ == "__main__":
    unittest.main()
