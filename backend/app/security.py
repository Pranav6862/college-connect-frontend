"""Passwords, server-side sessions, and CSRF.

Sessions are opaque server-side rows (never JWTs): the browser
carries either the ``cc_session`` cookie or — for sandboxes that
block cookies — the same token in the ``X-CC-Preview-Session``
header, exactly as the frontend's ``api.js`` expects. Sign-in and
session responses always include the session's CSRF token; every
mutating request must present it in ``X-CSRF-Token``.
"""
import hashlib
import hmac
import secrets

from fastapi import Depends, HTTPException, Request
from sqlalchemy.orm import Session

from . import models
from .db import get_db

COOKIE_NAME = "cc_session"
_ITERATIONS = 200_000


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, _ITERATIONS)
    return f"pbkdf2_sha256${_ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        _, iterations, salt_hex, digest_hex = stored.split("$", 3)
        candidate = hashlib.pbkdf2_hmac(
            "sha256", password.encode(), bytes.fromhex(salt_hex), int(iterations)
        )
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(candidate.hex(), digest_hex)


def create_session(db: Session, user_id: int) -> models.Session:
    session = models.Session(
        token=secrets.token_urlsafe(32),
        user_id=user_id,
        csrf_token=secrets.token_urlsafe(32),
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def delete_session(db: Session, token: str) -> None:
    row = db.get(models.Session, token)
    if row:
        db.delete(row)
        db.commit()


def _session_from_request(request: Request, db: Session):
    token = request.cookies.get(COOKIE_NAME) or request.headers.get(
        "X-CC-Preview-Session"
    )
    if not token:
        return None
    return db.get(models.Session, token)


def get_current_session(request: Request, db: Session = Depends(get_db)):
    session = _session_from_request(request, db)
    if session is None:
        raise HTTPException(status_code=401, detail="Sign in required.")
    return session


def get_current_user(
    session: models.Session = Depends(get_current_session),
    db: Session = Depends(get_db),
):
    user = db.get(models.User, session.user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="Sign in required.")
    return user


def require_csrf(request: Request, session: models.Session = Depends(get_current_session)):
    """Mutating endpoints must present the session CSRF token."""
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return session
    token = request.headers.get("X-CSRF-Token", "")
    if not hmac.compare_digest(token, session.csrf_token):
        raise HTTPException(status_code=403, detail="Invalid CSRF token.")
    return session


def require_role(role: str):
    def dep(user: models.User = Depends(get_current_user)):
        if user.role != role:
            raise HTTPException(status_code=403, detail="Forbidden.")
        return user

    return dep


def session_payload(db: Session, session: models.Session) -> dict:
    user = db.get(models.User, session.user_id)
    return {
        "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role},
        "csrf": session.csrf_token,
        # Same token, repeatable as a header where cookies are blocked.
        "preview_session": session.token,
        "session_warning": "",
        "transport": "cookie",
    }
