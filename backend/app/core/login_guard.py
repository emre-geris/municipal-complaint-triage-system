"""In-memory sliding-window guard against login brute-force.

Keyed by the login identifier so a targeted attack on one account gets locked
regardless of source IP. In-memory state is intentional for the single-process
MVP; a multi-worker deployment would move this to Redis or the database.
"""

import time
from collections import defaultdict

from app.core.settings import settings


class LoginRateLimiter:
    def __init__(self) -> None:
        # identifier bucket -> monotonic timestamps of recent failures
        self._failures: dict[str, list[float]] = defaultdict(list)

    @staticmethod
    def _key(identifier: str) -> str:
        # Bucket key only (not a domain-value comparison): ASCII-lowercase so
        # "User@x"/"user@x" share a bucket; non-ASCII chars pass through
        # untouched to sidestep the Turkish dotless-İ casing trap.
        return "".join(
            c.lower() if c.isascii() else c for c in identifier.strip()
        )

    def _recent(self, key: str, now: float) -> list[float]:
        window = settings.login_lockout_minutes * 60
        recent = [t for t in self._failures.get(key, []) if now - t < window]
        if recent:
            self._failures[key] = recent
        else:
            self._failures.pop(key, None)
        return recent

    def retry_after(self, identifier: str) -> int | None:
        """Seconds the caller must wait, or None if not currently locked."""
        now = time.monotonic()
        recent = self._recent(self._key(identifier), now)
        if len(recent) < settings.login_max_attempts:
            return None
        window = settings.login_lockout_minutes * 60
        return max(1, int(window - (now - min(recent))))

    def record_failure(self, identifier: str) -> None:
        key = self._key(identifier)
        now = time.monotonic()
        self._recent(key, now)  # prune first
        self._failures[key].append(now)

    def record_success(self, identifier: str) -> None:
        self._failures.pop(self._key(identifier), None)

    def reset(self) -> None:
        self._failures.clear()


login_rate_limiter = LoginRateLimiter()
