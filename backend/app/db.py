"""Database engine/session wiring.

One engine for the whole backend, configured by ``DATABASE_URL``
(SQLite for zero-config local development, PostgreSQL in
production). The PostgreSQL schema lives in ``backend/sql/``
(numbered migrations, mirroring the models here); SQLite
development uses ``create_all`` against the same models, so the
table shapes are identical in both.
"""
import os
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parent.parent

DATABASE_URL = os.environ.get(
    "DATABASE_URL", f"sqlite:///{BACKEND_DIR / 'college_connect.db'}"
)

_connect_args = (
    {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
)
engine = create_engine(DATABASE_URL, connect_args=_connect_args, future=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """Create tables if missing (dev/SQLite path; Postgres uses sql/)."""
    from . import models  # noqa: F401  (register mappers)

    Base.metadata.create_all(bind=engine)
