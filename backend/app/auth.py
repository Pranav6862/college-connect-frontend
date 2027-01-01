"""Registration, sign-in, session restore, and sign-out."""
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from . import models, schemas, security
from .db import get_db

router = APIRouter(tags=["auth"])


def _ensure_profile(db: Session, user: models.User) -> models.Profile:
    if user.profile is None:
        profile = models.Profile(user_id=user.id)
        db.add(profile)
        db.flush()
        user.profile = profile
    return user.profile


def _issue_session(response: Response, db: Session, user: models.User):
    session = security.create_session(db, user.id)
    response.set_cookie(
        security.COOKIE_NAME,
        session.token,
        httponly=True,
        samesite="lax",
        path="/",
        max_age=7 * 24 * 3600,
    )
    return session


@router.post("/auth/register", status_code=201)
def register(body: schemas.RegisterIn, response: Response, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    if db.query(models.User).filter_by(email=email).one_or_none():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    user = models.User(
        email=email,
        name=body.name.strip(),
        password_hash=security.hash_password(body.password),
        role="student",
    )
    db.add(user)
    db.flush()
    _ensure_profile(db, user)
    db.commit()
    session = _issue_session(response, db, user)
    return security.session_payload(db, session)


@router.post("/auth/login")
def login(body: schemas.LoginIn, response: Response, db: Session = Depends(get_db)):
    email = body.email.strip().lower()
    user = db.query(models.User).filter_by(email=email).one_or_none()
    if user is None or not security.verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    _ensure_profile(db, user)
    session = _issue_session(response, db, user)
    return security.session_payload(db, session)


@router.get("/auth/session")
def current_session(
    session: models.Session = Depends(security.get_current_session),
    db: Session = Depends(get_db),
):
    return security.session_payload(db, session)


@router.post("/auth/logout")
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    # CSRF is intentionally not required for logout itself: signing
    # out must always be possible, including from a stale tab.
    token = request.cookies.get(security.COOKIE_NAME) or request.headers.get(
        "X-CC-Preview-Session"
    )
    if token:
        security.delete_session(db, token)
    response.delete_cookie(security.COOKIE_NAME, path="/")
    return {}
