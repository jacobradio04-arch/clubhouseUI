#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Regression tests for upstream compatibility classification and stale cache isolation."""
import os
import sys
import unittest
from urllib.error import URLError

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import server
from upstream_compat import classify_http_status, classify_network_error, is_safe_retry


class UpstreamErrorTaxonomyTests(unittest.TestCase):
    def test_http_statuses_have_stable_categories(self):
        cases = {
            200: "success",
            401: "authentication_required",
            403: "forbidden_for_request",
            404: "not_found_observed",
            405: "method_not_allowed",
            408: "upstream_timeout",
            409: "conflict",
            413: "payload_too_large",
            422: "invalid_request",
            429: "rate_limited",
            503: "upstream_unavailable",
            418: "request_rejected",
            599: "upstream_error",
        }
        for status, expected in cases.items():
            with self.subTest(status=status):
                self.assertEqual(classify_http_status(status), expected)

    def test_network_errors_are_classified_without_exposing_details(self):
        self.assertEqual(classify_network_error(TimeoutError("secret URL")), "network_timeout")
        self.assertEqual(classify_network_error(URLError("private token text")), "network_error")

    def test_retry_policy_never_retries_mutations(self):
        self.assertTrue(is_safe_retry("GET", 503))
        self.assertTrue(is_safe_retry("HEAD", 429))
        self.assertFalse(is_safe_retry("POST", 503))
        self.assertFalse(is_safe_retry("POST", 429))
        self.assertFalse(is_safe_retry("GET", 403))


class ExactStaleCacheTests(unittest.TestCase):
    def setUp(self):
        with server.CACHE_LOCK:
            self.original = server.CACHE.copy()
            server.CACHE.clear()

    def tearDown(self):
        with server.CACHE_LOCK:
            server.CACHE.clear()
            server.CACHE.update(self.original)

    def test_stale_fallback_requires_exact_query_and_body(self):
        first = server.cache_key("search", "42", "POST", b'{"query":"jazz"}')
        second = server.cache_key("search", "42", "POST", b'{"query":"persian music"}')
        server.cache_put(first, 200, b'{"results":["jazz"]}')
        self.assertEqual(server.cache_stale_exact(first)[2], b'{"results":["jazz"]}')
        self.assertIsNone(server.cache_stale_exact(second))

    def test_stale_fallback_separates_users_and_methods(self):
        key = server.cache_key("get_profile", "42", "GET", b"")
        other_user = server.cache_key("get_profile", "99", "GET", b"")
        other_method = server.cache_key("get_profile", "42", "POST", b"{}")
        server.cache_put(key, 200, b'{"profile":"safe"}')
        self.assertIsNone(server.cache_stale_exact(other_user))
        self.assertIsNone(server.cache_stale_exact(other_method))


if __name__ == "__main__":
    unittest.main()
