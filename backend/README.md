# College Connect backend

FastAPI + SQLAlchemy backend for the College Connect frontend in
this repo. It implements exactly the API contract the frontend
already calls — no frontend changes were needed to use it, except
one: profile saves now send `github_showcase_repos` (migration
005), which this backend stores and returns.

## Run locally

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
python -m app.seed            # demo users + sample content
uvicorn app.main:app --port 8000
```

Then start the frontend (`npm run dev` from the repo root) — the
Vite proxy forwards `/api` to `http://127.0.0.1:8000`. Sign in
with `student@college.edu` / `student123` (also
`faculty@college.edu`, `admin@college.edu`; local-dev passwords).

## Configuration

- `DATABASE_URL` — `sqlite:///college_connect.db` by default
  (zero-config local dev). Set a PostgreSQL URL for production;
  schema is in `sql/001`–`sql/005` (plus `create_all` for SQLite).
- `UPLOAD_DIR` — evidence file storage (default `backend/uploads/`).

## Layout

- `app/models.py` — 26 normalized tables (skills are a shared
  dimension; uniqueness in the DB, not app code).
- `app/schemas.py` — request contracts (`extra="forbid"`), mirroring
  the frontend's bodies field-for-field.
- `app/serializers.py` — row → API shapes the frontend mappers read.
- `app/security.py` — PBKDF2 passwords, server-side sessions,
  CSRF on writes; cookie + `X-CC-Preview-Session` header transports.
- `app/recommendations.py` — hybrid scoring (semantic .35 / skills
  .30 / role .15 / availability .05 / experience .15) returning the
  exact breakdown the UI renders. Hard gate: ≥1 required-skill
  overlap. The semantic factor is a token cosine here; the
  production plan swaps in MiniLM embeddings behind the same shape.
- `app/github_preview.py` — public repo previews for post link
  cards, cached 24h per repo in `github_repos`. No token stored;
  upstream failures degrade to an explicit `state`.
- `app/auth.py`, `workspace.py`, `content.py`, `admin.py` — routes.
- `tests/` — contract tests (pytest) covering every endpoint the
  frontend calls. `pip install -r requirements-dev.txt && pytest`.

## Notes

- The live GitHub Pages frontend does not use this backend (static
  host, demo mode in localStorage). This backend serves local dev
  and any future hosted deployment of the same SPA build.
- Showcase selection (`profiles.github_showcase_repos`): repo
  **names** only, max 3, `NULL` = first-three default. Fetched
  GitHub data itself is never stored on profiles.
