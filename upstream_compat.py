"""Shared upstream error taxonomy for the unofficial Clubhouse compatibility layer.

This module classifies observations; it does not bypass upstream restrictions or retry
non-idempotent operations.
"""
from urllib.error import URLError


def classify_http_status(status):
    """Return a stable, UI-safe category for an upstream HTTP status."""
    if 200 <= status < 300:
        return "success"
    if status == 401:
        return "authentication_required"
    if status == 403:
        return "forbidden_for_request"
    if status == 404:
        return "not_found_observed"
    if status == 405:
        return "method_not_allowed"
    if status == 408:
        return "upstream_timeout"
    if status == 409:
        return "conflict"
    if status == 413:
        return "payload_too_large"
    if status == 422:
        return "invalid_request"
    if status == 429:
        return "rate_limited"
    if status in (500, 502, 503, 504):
        return "upstream_unavailable"
    if 500 <= status < 600:
        return "upstream_error"
    if 400 <= status < 500:
        return "request_rejected"
    return "unexpected_http_status"


def classify_network_error(exc):
    """Avoid leaking exception text, URLs, tokens, or request data into client diagnostics."""
    reason = getattr(exc, "reason", None)
    if isinstance(exc, TimeoutError) or isinstance(reason, TimeoutError):
        return "network_timeout"
    if isinstance(exc, URLError) and isinstance(reason, OSError):
        if isinstance(reason, TimeoutError):
            return "network_timeout"
    return "network_error"


def is_safe_retry(method, status):
    """Retry policy predicate: only idempotent reads may be considered for retry."""
    return str(method or "").upper() in ("GET", "HEAD") and status in (
        408, 425, 429, 500, 502, 503, 504
    )
