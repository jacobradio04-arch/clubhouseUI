#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Access-control regression tests for operational diagnostics."""
import json
import os
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import server


def make_handler(path, token=""):
    handler = server.H.__new__(server.H)
    handler.path = path
    handler.headers = {"X-Diag-Token": token}
    handler.send_response = Mock()
    handler.send_header = Mock()
    handler.end_headers = Mock()
    handler._safe_write = Mock()
    return handler


class DiagnosticsAccessTests(unittest.TestCase):
    def test_stats_is_hidden_without_configured_token(self):
        handler = make_handler("/stats", "anything")
        with patch.dict(os.environ, {"CH_DIAG_TOKEN": ""}):
            handler.do_GET()
        handler.send_response.assert_called_once_with(404)
        handler._safe_write.assert_not_called()

    def test_stats_requires_matching_private_token(self):
        handler = make_handler("/stats", "wrong")
        with patch.dict(os.environ, {"CH_DIAG_TOKEN": "correct-secret"}):
            handler.do_GET()
        handler.send_response.assert_called_once_with(404)
        handler._safe_write.assert_not_called()

    def test_stats_is_available_with_matching_private_token(self):
        handler = make_handler("/stats", "correct-secret")
        with patch.dict(os.environ, {"CH_DIAG_TOKEN": "correct-secret"}):
            handler.do_GET()
        handler.send_response.assert_called_once_with(200)
        handler._safe_write.assert_called_once()
        self.assertIn(b"cache_hit", handler._safe_write.call_args.args[0])

    def test_public_health_check_does_not_expose_operational_metrics(self):
        handler = make_handler("/healthz")
        handler.headers = {}
        handler.do_GET()
        handler.send_response.assert_called_once_with(200)
        body = json.loads(handler._safe_write.call_args.args[0].decode("utf-8"))
        self.assertEqual(body, {"ok": True})


if __name__ == "__main__":
    unittest.main()
