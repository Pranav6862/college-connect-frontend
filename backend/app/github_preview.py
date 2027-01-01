"""Server-side GitHub repository preview (for post link cards).

Public metadata only, no token stored. Results are cached in the
``github_repos`` table for 24 hours (``not_found`` for 1 hour) —
per repository, not per user, so students linking the same repo
share one upstream request. Upstream failures degrade to an
explicit ``state`` the frontend renders as a quiet note; the
student's post itself is never affected.
"""
import json
import re
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from . import models

API = "https://api.github.com"
OK_TTL = timedelta(hours=24)
NOT_FOUND_TTL = timedelta(hours=1)
_TIMEOUT_S = 8

_REF_RE = re.compile(r"github\.com/([^/?#\s]+)/([^/?#\s]+)", re.I)


def parse_ref(url: str):
    match = _REF_RE.search(url or "")
    if not match:
        return None
    owner, repo = match.group(1), match.group(2)
    if repo.endswith(".git"):
        repo = repo[:-4]
    return owner, repo


def _serialize(row: models.GitHubRepo) -> dict:
    suggested = []
    if row.language:
        suggested.append(row.language)
    for topic in row.topics or []:
        if topic not in suggested:
            suggested.append(topic)
    return {
        "state": row.state,
        "full_name": row.full_name,
        "description": row.description,
        "language": row.language,
        "topics": row.topics or [],
        "stars": row.stars,
        "forks": row.forks,
        "html_url": row.html_url,
        "suggested_skills": suggested[:8],
        "detail": "" if row.state == "ok" else f"Repository preview {row.state}.",
    }


def fetch_upstream(owner: str, repo: str):
    """Return (state, payload dict). Separated for testability."""
    req = urllib.request.Request(
        f"{API}/repos/{owner}/{repo}",
        headers={"Accept": "application/vnd.github+json", "User-Agent": "college-connect-backend"},
    )
    try:
        with urllib.request.urlopen(req, timeout=_TIMEOUT_S) as resp:
            return "ok", json.loads(resp.read().decode("utf-8", "replace"))
    except urllib.error.HTTPError as error:
        if error.code == 404:
            return "not_found", {}
        if error.code in (403, 429):
            return "rate_limited", {}
        return "error", {}
    except Exception:
        return "unreachable", {}


def preview(db: Session, url: str) -> dict:
    ref = parse_ref(url)
    if not ref:
        return {"state": "error", "detail": "Not a GitHub repository URL."}
    owner, repo = ref
    key_owner, key_repo = owner.lower(), repo.lower()
    row = db.get(models.GitHubRepo, (key_owner, key_repo))
    now = datetime.now(timezone.utc)
    if row is not None:
        fetched_at = row.fetched_at
        if fetched_at and fetched_at.tzinfo is None:
            fetched_at = fetched_at.replace(tzinfo=timezone.utc)
        ttl = OK_TTL if row.state == "ok" else NOT_FOUND_TTL
        if fetched_at and now - fetched_at < ttl:
            return _serialize(row)

    state, data = fetch_upstream(owner, repo)
    if row is None:
        row = models.GitHubRepo(owner=key_owner, repo=key_repo)
        db.add(row)
    row.state = state
    row.full_name = data.get("full_name", "") if state == "ok" else f"{owner}/{repo}"
    row.description = data.get("description") or "" if state == "ok" else ""
    row.language = data.get("language") or "" if state == "ok" else ""
    row.topics = data.get("topics") or [] if state == "ok" else []
    row.stars = int(data.get("stargazers_count") or 0) if state == "ok" else 0
    row.forks = int(data.get("forks_count") or 0) if state == "ok" else 0
    row.html_url = data.get("html_url") or f"https://github.com/{owner}/{repo}"
    row.readme = ""
    row.fetched_at = now
    db.commit()
    return _serialize(row)
