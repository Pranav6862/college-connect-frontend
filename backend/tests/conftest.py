import os
import sys
import tempfile

# Backend package lives one level up (backend/app/...)
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

_DB = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
os.environ["DATABASE_URL"] = f"sqlite:///{_DB.name}"
os.environ.setdefault("UPLOAD_DIR", tempfile.mkdtemp(prefix="cc-uploads-"))

import pytest
from fastapi.testclient import TestClient

from app import models, security
from app.db import SessionLocal, init_db
from app.main import app


def make_user(email, name, password="secret123", role="student", profile=None):
    db = SessionLocal()
    try:
        user = models.User(
            email=email.lower(),
            name=name,
            password_hash=security.hash_password(password),
            role=role,
        )
        db.add(user)
        db.flush()
        prof = models.Profile(user_id=user.id, **(profile or {}))
        db.add(prof)
        db.commit()
        return user.id
    finally:
        db.close()


@pytest.fixture(scope="session", autouse=True)
def _db():
    init_db()
    yield


@pytest.fixture()
def client():
    return TestClient(app)


@pytest.fixture()
def signed_in(client):
    """(client, csrf, user_id) for a fresh student, signed in."""
    user_id = make_user(f"u{os.urandom(4).hex()}@example.com", "Test Student")
    resp = client.post(
        "/api/auth/login",
        json={"email": _email_of(user_id), "password": "secret123"},
    )
    assert resp.status_code == 200, resp.text
    return client, resp.json()["csrf"], user_id


def _email_of(user_id):
    db = SessionLocal()
    try:
        return db.get(models.User, user_id).email
    finally:
        db.close()
