#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Regression tests for fail-closed OTP delivery."""
import json
import os
import tempfile
import unittest
import sys
from unittest.mock import patch

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from auth import auth as authmod


class OtpDeliverySecurityTests(unittest.TestCase):
    def test_missing_delivery_channel_does_not_log_or_persist_otp(self):
        with tempfile.TemporaryDirectory() as tmp:
            original = authmod.STORE_PATH
            authmod.STORE_PATH = os.path.join(tmp, "auth-codes.json")
            logs = []
            try:
                with patch.object(authmod, "_smtp_send", return_value=False):
                    status, payload = authmod._code_send("user@example.com", 1_900_000_000, logs.append)
                self.assertEqual(status, 503)
                self.assertFalse(payload["success"])
                self.assertTrue(logs)
                self.assertNotRegex("\n".join(logs), r"\b\d{6}\b")
                with open(authmod.STORE_PATH, encoding="utf-8") as handle:
                    stored = json.load(handle)
                self.assertNotIn("code", stored["user@example.com"])
                self.assertNotIn("code_exp", stored["user@example.com"])
            finally:
                authmod.STORE_PATH = original


if __name__ == "__main__":
    unittest.main()
