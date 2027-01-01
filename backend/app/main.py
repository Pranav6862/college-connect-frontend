"""College Connect backend — application entry point.

Run locally (the frontend's Vite proxy forwards ``/api`` here):

    cd backend && uvicorn app.main:app --port 8000

All routes live under ``/api`` to match the frontend's ``apiUrl``.
Database: ``DATABASE_URL`` env var (SQLite file by default;
PostgreSQL in production — see ``backend/sql/`` migrations).
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import admin, auth, content, db, workspace


@asynccontextmanager
async def lifespan(_app):
    db.init_db()
    yield


app = FastAPI(title="College Connect Backend", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health():
    return {"status": "ok"}


app.include_router(auth.router, prefix="/api")
app.include_router(workspace.router, prefix="/api")
app.include_router(content.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
