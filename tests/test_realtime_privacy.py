#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Privacy regression tests for realtime event diagnostics."""
from pathlib import Path
import unittest


REALTIME_JS = Path(__file__).resolve().parents[1] / "static" / "realtime.js"


class RealtimeDiagnosticPrivacyTests(unittest.TestCase):
    def test_unknown_events_do_not_log_raw_payloads(self):
        source = REALTIME_JS.read_text(encoding="utf-8")
        self.assertNotIn('console.log("[RT unknown]", JSON.stringify(m)', source)
        self.assertIn('رویداد ناشناختهٔ لحظهای', source)
        self.assertIn('String(ev.type || "نامشخص").slice(0, 40)', source)


if __name__ == "__main__":
    unittest.main()
