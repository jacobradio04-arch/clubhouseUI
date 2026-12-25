#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Regression tests for the URL resolver's SSRF boundary."""
from pathlib import Path
import io
import gzip
import os
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import server


class ResponseSecurityHeaderTests(unittest.TestCase):
    def test_security_headers_are_added_to_every_response(self):
        handler = server.H.__new__(server.H)
        handler._headers_buffer = []
        handler.request_version = "HTTP/1.1"
        with mock.patch("http.server.BaseHTTPRequestHandler.end_headers"):
            handler.end_headers()
        headers = b"".join(handler._headers_buffer).decode("iso-8859-1").lower()
        self.assertIn("x-content-type-options: nosniff", headers)
        self.assertIn("referrer-policy: strict-origin-when-cross-origin", headers)
        self.assertIn("x-frame-options: deny", headers)
        self.assertIn("permissions-policy: camera=(), geolocation=(), microphone=(self)", headers)


class BackoffIsolationTests(unittest.TestCase):
    def setUp(self):
        with server.BACKOFF_LOCK:
            self.original = server.BACKOFF.copy()
            server.BACKOFF.clear()

    def tearDown(self):
        with server.BACKOFF_LOCK:
            server.BACKOFF.clear()
            server.BACKOFF.update(self.original)

    def test_backoff_is_scoped_to_account_and_endpoint(self):
        server.set_backoff("get_profile", "100")
        self.assertTrue(server.in_backoff("get_profile", "100"))
        self.assertFalse(server.in_backoff("get_profile", "200"))
        self.assertFalse(server.in_backoff("get_followers", "100"))

    def test_metrics_aggregate_backoff_without_exposing_account_ids(self):
        server.set_backoff("get_profile", "private-account-id")
        metrics = server.metrics_snapshot()
        self.assertIn("get_profile", metrics["backoff_eps"])
        self.assertNotIn("private-account-id", str(metrics["backoff_eps"]))


class ResolveUrlSecurityTests(unittest.TestCase):
    def test_allows_only_https_clubhouse_share_hosts(self):
        self.assertTrue(server._valid_resolve_url("https://www.clubhouse.com/room/AbCd1234"))
        self.assertTrue(server._valid_resolve_url("https://clubhouse.com/i/name/AbCd1234"))

    def test_rejects_non_https_and_local_or_private_targets(self):
        for url in (
            "http://www.clubhouse.com/room/AbCd1234",
            "https://127.0.0.1/admin",
            "https://localhost/",
            "https://169.254.169.254/latest/meta-data/",
            "https://10.0.0.1/",
            "https://192.168.1.1/",
            "file:///etc/passwd",
            "ftp://www.clubhouse.com/file",
        ):
            with self.subTest(url=url):
                self.assertFalse(server._valid_resolve_url(url))

    def test_rejects_lookalike_hosts_credentials_ports_and_fragments(self):
        for url in (
            "https://www.clubhouse.com.evil.example/room/AbCd1234",
            "https://clubhouse.com.evil.example/",
            "https://user@www.clubhouse.com/",
            "https://www.clubhouse.com:8443/",
            "https://www.clubhouse.com/room/AbCd1234#fragment",
        ):
            with self.subTest(url=url):
                self.assertFalse(server._valid_resolve_url(url))

    def test_rejects_oversized_url(self):
        self.assertFalse(server._valid_resolve_url("https://www.clubhouse.com/" + "a" * 2100))

class PayloadLimitTests(unittest.TestCase):
    def test_proxy_does_not_preemptively_block_clubhouse_endpoints(self):
        source = (Path(__file__).resolve().parents[1] / "server.py").read_text(encoding="utf-8")
        self.assertNotIn("DEAD_404", source)
        self.assertNotIn("dead-endpoint گیت", source)

    def test_cache_key_separates_method_and_body(self):
        get_key = server.cache_key("get_profile", "123", "GET", None)
        post_key = server.cache_key("get_profile", "123", "POST", b'{"user_id":123}')
        other_body_key = server.cache_key("get_profile", "123", "POST", b'{"user_id":456}')
        self.assertNotEqual(get_key, post_key)
        self.assertNotEqual(post_key, other_body_key)

    def test_reads_payload_within_limit(self):
        self.assertEqual(server._read_limited(io.BytesIO(b'abc'), 3, 3), b'abc')

    def test_rejects_declared_oversized_or_negative_body(self):
        for length in (-1, 4):
            with self.subTest(length=length):
                with self.assertRaises(ValueError):
                    server._read_limited(io.BytesIO(b'abc'), length, 3)

    def test_rejects_incomplete_body(self):
        with self.assertRaises(ValueError):
            server._read_limited(io.BytesIO(b'ab'), 3, 3)

    def test_caps_upstream_response(self):
        self.assertEqual(server._response_read_limited(io.BytesIO(b'abc'), 3), b'abc')
        with self.assertRaises(ValueError):
            server._response_read_limited(io.BytesIO(b'abcd'), 3)

    def test_gzip_decompression_respects_expanded_limit(self):
        compressed = gzip.compress(b'a' * 10000)
        self.assertEqual(server._gzip_decompress_limited(compressed, 10000), b'a' * 10000)
        with self.assertRaises(ValueError):
            server._gzip_decompress_limited(compressed, 9999)

    def test_gzip_decompression_rejects_truncated_stream(self):
        compressed = gzip.compress(b'payload')[:-3]
        with self.assertRaises(ValueError):
            server._gzip_decompress_limited(compressed, 100)


if __name__ == "__main__":
    unittest.main()
