from __future__ import annotations

import hashlib
import json
from functools import wraps
from typing import Any

from flask import Response, jsonify, make_response, request

from sonora_api.extensions import cache


def _body_for_etag(payload: Any) -> str:
    if isinstance(payload, Response):
        return payload.get_data(as_text=True)
    if isinstance(payload, tuple):
        body = payload[0]
        if isinstance(body, Response):
            return body.get_data(as_text=True)
        return json.dumps(body, sort_keys=True, default=str)
    return json.dumps(payload, sort_keys=True, default=str)


def _etag_for_payload(payload: Any) -> str:
    digest = hashlib.sha256(_body_for_etag(payload).encode("utf-8")).hexdigest()[:16]
    return f'W/"{digest}"'


def _not_modified(etag: str) -> Response:
    resp = make_response("", 304)
    resp.headers["ETag"] = etag
    resp.headers["Cache-Control"] = "public, max-age=0, must-revalidate"
    return resp


def with_cache_headers(payload: Any, max_age: int) -> Any:
    """Attach Cache-Control and ETag; honor If-None-Match."""
    etag = _etag_for_payload(payload)
    inm = request.headers.get("If-None-Match")
    if inm and inm == etag:
        return _not_modified(etag)

    if isinstance(payload, tuple):
        body, status = payload[0], payload[1]
        if isinstance(body, Response):
            body.headers["Cache-Control"] = f"public, max-age={max_age}"
            body.headers["ETag"] = etag
            return body, status
        if isinstance(body, (dict, list)):
            resp = make_response(jsonify(body), status or 200)
        else:
            resp = make_response(body, status or 200)
        resp.headers["Cache-Control"] = f"public, max-age={max_age}"
        resp.headers["ETag"] = etag
        return resp

    if isinstance(payload, Response):
        payload.headers["Cache-Control"] = f"public, max-age={max_age}"
        payload.headers["ETag"] = etag
        return payload

    if isinstance(payload, (dict, list)):
        resp = make_response(jsonify(payload))
    else:
        resp = make_response(payload)
    resp.headers["Cache-Control"] = f"public, max-age={max_age}"
    resp.headers["ETag"] = etag
    return resp


def cache_successful(timeout: int = 300):
    """Cache only successful (non-tuple or 2xx tuple) responses."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            cache_key = f"{request.path}?{request.query_string.decode()}"
            etag_key = f"{cache_key}:etag"
            hit = cache.get(cache_key)
            if hit is not None:
                stored_etag = cache.get(etag_key)
                inm = request.headers.get("If-None-Match")
                if stored_etag and inm and inm == stored_etag:
                    return _not_modified(stored_etag)
                return with_cache_headers(hit, timeout)

            result = fn(*args, **kwargs)
            if isinstance(result, tuple):
                body, status = result[0], result[1]
                if status and status >= 400:
                    return result
                cache.set(cache_key, result, timeout=timeout)
                cache.set(etag_key, _etag_for_payload(result), timeout=timeout)
                return with_cache_headers(result, timeout)

            cache.set(cache_key, result, timeout=timeout)
            cache.set(etag_key, _etag_for_payload(result), timeout=timeout)
            return with_cache_headers(result, timeout)

        wrapper.__name__ = fn.__name__
        return wrapper

    return decorator