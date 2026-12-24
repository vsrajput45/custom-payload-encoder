"""Authentication service using standard-library scrypt password hashing and HMAC-SHA256 signed cookies."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from typing import Any, Dict, Optional

from fastapi import Cookie, HTTPException, status

SESSION_COOKIE_NAME = "cpe_session"
SESSION_TTL_SECONDS = 60 * 60 * 24 * 7  # 7 days

# Ephemeral runtime fallback for local dev/testing; production sets AUTH_SESSION_SECRET
_DEFAULT_DEV_SECRET = os.environ.get("AUTH_SESSION_SECRET") or (
    os.environ.get("VERCEL_PROJECT_ID", "local-dev") + "::custom-payload-encoder-session-key"
)


def _get_signing_key() -> bytes:
    secret = os.environ.get("AUTH_SESSION_SECRET") or _DEFAULT_DEV_SECRET
    return secret.encode("utf-8")


def hash_password(password: str, salt: Optional[bytes] = None) -> str:
    """Hash a password with scrypt and a 16-byte cryptographic salt."""
    salt_bytes = salt or secrets.token_bytes(16)
    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt_bytes,
        n=16384,
        r=8,
        p=1,
        dklen=32,
    )
    return f"{salt_bytes.hex()}:{derived.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    """Verify a plaintext password against a stored salt:hash string in constant time."""
    try:
        salt_hex, hash_hex = stored_hash.split(":", 1)
        salt_bytes = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(hash_hex)
    except (ValueError, TypeError):
        return False

    derived = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt_bytes,
        n=16384,
        r=8,
        p=1,
        dklen=len(expected),
    )
    return hmac.compare_digest(derived, expected)


def create_session_token(user: Dict[str, Any]) -> str:
    """Create a URL-safe HMAC-SHA256 signed session token containing non-sensitive user claims."""
    payload = {
        "sub": user["id"],
        "email": user["email"],
        "name": user["full_name"],
        "role": user["role"],
        "exp": int(time.time()) + SESSION_TTL_SECONDS,
    }
    payload_bytes = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
    payload_b64 = base64.urlsafe_b64encode(payload_bytes).decode("ascii").rstrip("=")
    sig = hmac.new(_get_signing_key(), payload_b64.encode("ascii"), hashlib.sha256).digest()
    sig_b64 = base64.urlsafe_b64encode(sig).decode("ascii").rstrip("=")
    return f"{payload_b64}.{sig_b64}"


def verify_session_token(token: Optional[str]) -> Optional[Dict[str, Any]]:
    """Validate token signature and expiration; returns claims dict or None."""
    if not token or "." not in token:
        return None
    try:
        payload_b64, sig_b64 = token.split(".", 1)
        expected_sig = hmac.new(_get_signing_key(), payload_b64.encode("ascii"), hashlib.sha256).digest()
        expected_b64 = base64.urlsafe_b64encode(expected_sig).decode("ascii").rstrip("=")
        if not hmac.compare_digest(sig_b64, expected_b64):
            return None

        padded = payload_b64 + "=" * (-len(payload_b64) % 4)
        payload = json.loads(base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8"))
        if int(payload.get("exp", 0)) < int(time.time()):
            return None
        return {
            "id": payload["sub"],
            "email": payload["email"],
            "full_name": payload["name"],
            "role": payload.get("role", "Researcher"),
        }
    except Exception:
        return None


def get_optional_user(
    cpe_session: Optional[str] = Cookie(default=None, alias=SESSION_COOKIE_NAME),
) -> Optional[Dict[str, Any]]:
    """FastAPI dependency returning the current authenticated user or None."""
    return verify_session_token(cpe_session)


def require_authenticated_user(
    cpe_session: Optional[str] = Cookie(default=None, alias=SESSION_COOKIE_NAME),
) -> Dict[str, Any]:
    """FastAPI dependency enforcing an active authenticated session."""
    user = verify_session_token(cpe_session)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in to access the laboratory.",
        )
    return user
