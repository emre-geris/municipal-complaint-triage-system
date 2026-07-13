"""Password hashing (argon2) and JWT access tokens (pyjwt)."""

from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerificationError

from app.core.settings import settings

_hasher = PasswordHasher()

JWT_ALGORITHM = "HS256"


def hash_password(plain: str) -> str:
    return _hasher.hash(plain)


def verify_password(password_hash: str, plain: str) -> bool:
    try:
        return _hasher.verify(password_hash, plain)
    except VerificationError:
        return False


def create_access_token(
    user_id: int, role: str, expires_hours: int | None = None
) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user_id),
        "role": role,
        "iat": now,
        "exp": now + timedelta(hours=expires_hours or settings.jwt_expires_hours),
    }
    return jwt.encode(payload, settings.secret_key, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    """Returns the payload; raises jwt.InvalidTokenError on any problem."""
    return jwt.decode(token, settings.secret_key, algorithms=[JWT_ALGORITHM])
