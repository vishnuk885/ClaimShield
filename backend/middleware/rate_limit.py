"""Simple in-memory sliding-window rate limiter for sensitive auth endpoints."""

from __future__ import annotations

import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status

from backend.utils.config import get_settings


class SlidingWindowRateLimiter:
    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str) -> None:
        settings = get_settings()
        window = settings.AUTH_RATE_LIMIT_WINDOW_SECONDS
        limit = settings.AUTH_RATE_LIMIT_MAX_ATTEMPTS
        now = time.monotonic()
        q = self._hits[key]
        while q and (now - q[0]) > window:
            q.popleft()
        if len(q) >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many authentication attempts. Please wait a minute and try again.",
            )
        q.append(now)


auth_rate_limiter = SlidingWindowRateLimiter()


async def rate_limit_auth(request: Request) -> None:
    client_ip = request.client.host if request.client else "unknown"
    auth_rate_limiter.check(f"{request.url.path}:{client_ip}")
