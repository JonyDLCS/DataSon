from __future__ import annotations

from functools import wraps

from flask import request

from sonora_api.extensions import cache


def cache_successful(timeout: int = 300):
    """Cache only successful (non-tuple or 2xx tuple) responses."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            cache_key = f"{request.path}?{request.query_string.decode()}"
            hit = cache.get(cache_key)
            if hit is not None:
                return hit

            result = fn(*args, **kwargs)
            if isinstance(result, tuple):
                body, status = result[0], result[1]
                if status and status >= 400:
                    return result
                cache.set(cache_key, result, timeout=timeout)
                return result

            cache.set(cache_key, result, timeout=timeout)
            return result

        wrapper.__name__ = fn.__name__
        return wrapper

    return decorator
