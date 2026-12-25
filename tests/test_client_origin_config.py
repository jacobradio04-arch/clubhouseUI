#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Keep Android and browser HTTPS failover origins in sync."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONFIG = ROOT / "web" / "static" / "af-config.json"
SWITCHER = ROOT / "web" / "static" / "af-switcher.js"
ANDROID = ROOT / "android" / "app" / "src" / "main" / "java" / "ir" / "persianclub" / "app" / "MainActivity.kt"


class ClientOriginConfigTests(unittest.TestCase):
    def test_android_candidates_match_configured_https_origins(self):
        config = json.loads(CONFIG.read_text(encoding="utf-8"))
        expected = [origin for origin in config.get("domains", []) if origin.startswith("https://")]
        kotlin = ANDROID.read_text(encoding="utf-8")
        match = re.search(r"val CANDIDATES = arrayOf\((.*?)\)", kotlin, re.S)
        self.assertIsNotNone(match, "Android origin candidate list is missing")
        actual = re.findall(r'"(https://[^"]+)"', match.group(1))
        self.assertEqual(actual, expected)

    def test_android_does_not_expose_legacy_frame_wide_javascript_bridge(self):
        kotlin = ANDROID.read_text(encoding="utf-8")
        self.assertNotRegex(kotlin, r"\.\s*addJavascriptInterface\s*\(")
        self.assertNotIn("@JavascriptInterface", kotlin)

    def test_browser_inline_fallback_matches_configured_https_origins(self):
        config = json.loads(CONFIG.read_text(encoding="utf-8"))
        expected = [origin for origin in config.get("domains", []) if origin.startswith("https://")]
        switcher = SWITCHER.read_text(encoding="utf-8")
        match = re.search(r"var INLINE = \[(.*?)\];", switcher, re.S)
        self.assertIsNotNone(match, "Browser inline origin fallback is missing")
        actual = re.findall(r'"(https://[^"]+)"', match.group(1))
        self.assertEqual(actual, expected)


if __name__ == "__main__":
    unittest.main()
