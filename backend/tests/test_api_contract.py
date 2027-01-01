"""Contract tests: every endpoint the frontend calls, in the exact
shapes its mappers consume. Green here means the live frontend
works against this backend unchanged.
"""
import pytest

from app.schemas import ProfileIn
from tests.conftest import make_user

PROFILE_BODY = {
    "name": "Asha K",
    "course": "BTech CSE",
    "year": "3",
    "skills": ["Python", "React"],
    "interests": "Edtech accessibility",
    "role": "Frontend developer",
    "availability": "4-6 hours / week",
    "bio": "I build learning tools.",
    "portfolio": "https://example.com",
    "links": [{"label": "Site", "url": "https://example.com"}],
    "open_to_projects": True,
    "github_showcase_repos": ["repo-a", "repo-b"],
}

POST_BODY = {
    "title": "Campus map experiment",
    "description": "Keyboard-friendly map.",
    "category": "Personal experiment",
    "skills": ["React", "Accessibility"],
    "intent": "activity",
    "recommendation_use": True,
    "visibility": "campus",
    "url": "",
    "date": "2027-01-05",
    "status": "Published",
    "featured": False,
}

PROJECT_BODY = {
    "title": "Smart Campus Energy",
    "summary": "Track campus energy use.",
    "category": "Sustainability",
    "skills": ["Python"],
    "capacity": 5,
    "availability": "4-6 hours / week",
    "level": "Beginners welcome",
    "url": "",
    "roles": [
        {
            "name": "Backend developer",
            "required_skills": ["Python"],
            "desired_skills": ["IoT"],
            "vacancies": 1,
        }
    ],
}



def login_client(email, password="secret123"):
    """A fresh TestClient signed in as this user (own cookie jar)."""
    from fastapi.testclient import TestClient
    from app.main import app

    c = TestClient(app)
    resp = c.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return c, {"X-CSRF-Token": resp.json()["csrf"]}


def test_health(client):
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_register_login_session_logout(client):
    resp = client.post(
        "/api/auth/register",
        json={"email": "New@Example.com", "name": "New Person", "password": "secret123"},
    )
    assert resp.status_code == 201
    payload = resp.json()
    assert payload["user"]["email"] == "new@example.com"
    assert payload["csrf"] and payload["preview_session"]

    resp = client.get("/api/auth/session")
    assert resp.status_code == 200
    assert resp.json()["user"]["name"] == "New Person"

    resp = client.post("/api/auth/logout")
    assert resp.status_code == 200
    resp = client.get("/api/auth/session")
    assert resp.status_code == 401


def test_duplicate_register_conflict(client):
    body = {"email": "dup@example.com", "name": "Dup", "password": "secret123"}
    assert client.post("/api/auth/register", json=body).status_code == 201
    assert client.post("/api/auth/register", json=body).status_code == 409


def test_writes_require_csrf(signed_in):
    client, csrf, _ = signed_in
    assert client.put("/api/profile", json=PROFILE_BODY).status_code == 403
    assert client.put(
        "/api/profile", json=PROFILE_BODY, headers={"X-CSRF-Token": csrf}
    ).status_code == 200


def test_unauthenticated_reads_401(client):
    assert client.get("/api/posts").status_code == 401
    assert client.get("/api/profile").status_code == 401


def test_profile_round_trip_with_showcase(signed_in):
    client, csrf, _ = signed_in
    resp = client.put(
        "/api/profile", json=PROFILE_BODY, headers={"X-CSRF-Token": csrf}
    )
    assert resp.status_code == 200
    profile = resp.json()["profile"]
    assert profile["github_showcase_repos"] == ["repo-a", "repo-b"]
    assert profile["skills"] == ["Python", "React"]

    resp = client.get("/api/profile")
    assert resp.json()["github_showcase_repos"] == ["repo-a", "repo-b"]

    resp = client.get("/api/students")
    me = [s for s in resp.json() if s["details"].get("course") == "BTech CSE"]
    assert me and me[0]["skills"] == ["Python", "React"]
    assert me[0]["details"]["githubShowcaseRepos"] == ["repo-a", "repo-b"]


def test_profile_showcase_max_three_and_deduped():
    body = dict(PROFILE_BODY, github_showcase_repos=["a", "A", "b", "c", "d"])
    with pytest.raises(Exception):
        ProfileIn(**body)


def test_post_crud_and_files(signed_in, tmp_path):
    client, csrf, _ = signed_in
    headers = {"X-CSRF-Token": csrf}
    resp = client.post("/api/posts", json=POST_BODY, headers=headers)
    assert resp.status_code == 201, resp.text
    post = resp.json()
    assert post["status"] == "Published"
    assert post["details"] == {"date": "2027-01-05"}

    resp = client.post(
        f"/api/posts/{post['id']}/files",
        files={"file": ("notes.txt", b"hello evidence", "text/plain")},
        headers=headers,
    )
    assert resp.status_code == 201, resp.text
    file_id = resp.json()["files"][0]["id"]
    resp = client.get(f"/api/files/{file_id}")
    assert resp.status_code == 200
    assert resp.content == b"hello evidence"

    resp = client.put(
        f"/api/posts/{post['id']}",
        json=dict(POST_BODY, title="Updated title"),
        headers=headers,
    )
    assert resp.json()["title"] == "Updated title"

    resp = client.delete(f"/api/posts/{post['id']}", headers=headers)
    assert resp.status_code == 200
    assert client.get("/api/posts").json() == []


def test_project_application_flow(signed_in):
    client, csrf, owner_id = signed_in
    headers = {"X-CSRF-Token": csrf}
    resp = client.post("/api/projects", json=PROJECT_BODY, headers=headers)
    assert resp.status_code == 201, resp.text
    project = resp.json()
    assert project["roles"][0]["required_skills"] == ["Python"]
    assert project["details"]["availability"] == "4-6 hours / week"

    applicant_id = make_user("applicant@example.com", "Ravi Applicant")
    applicant_client, app_headers = login_client("applicant@example.com")
    resp = applicant_client.post(
        f"/api/projects/{project['id']}/applications",
        json={"role": "Backend developer", "note": "I can help."},
        headers=app_headers,
    )
    assert resp.status_code == 201, resp.text
    application_id = resp.json()["id"]

    resp = client.patch(
        f"/api/applications/{application_id}",
        json={"status": "Accepted"},
        headers=headers,
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "Accepted"

    resp = client.get("/api/teams")
    team = [t for t in resp.json() if t["id"] == project["id"]]
    assert team and any(m["id"] == applicant_id for m in team[0]["members"])

    # owner is notified of the application; applicant learns they joined
    resp = client.get("/api/notifications")
    assert any("applied to" in n["text"] for n in resp.json())
    resp = applicant_client.get("/api/notifications")
    assert any("joined" in n["text"] for n in resp.json())


def test_invitation_flow(signed_in):
    client, csrf, _ = signed_in
    headers = {"X-CSRF-Token": csrf}
    project = client.post("/api/projects", json=PROJECT_BODY, headers=headers).json()
    invited_id = make_user("invited@example.com", "Nia Invited")
    resp = client.post(
        f"/api/projects/{project['id']}/invitations",
        json={"recipient_id": invited_id, "role": "Backend developer", "message": "Join us"},
        headers=headers,
    )
    assert resp.status_code == 201, resp.text
    inv_id = resp.json()["id"]
    assert resp.json()["title"] == "Smart Campus Energy"

    invited_client, invited_headers = login_client("invited@example.com")
    resp = invited_client.patch(
        f"/api/invitations/{inv_id}", json={"status": "Accepted"}, headers=invited_headers
    )
    assert resp.status_code == 200, resp.text


def test_exchange_connection_and_workshop(signed_in):
    client, csrf, owner_id = signed_in
    headers = {"X-CSRF-Token": csrf}
    resp = client.post(
        "/api/exchanges",
        json={"kind": "Offering", "skill": "React", "description": "Pairing", "availability": "Weekends"},
        headers=headers,
    )
    assert resp.status_code == 201
    exchange_id = resp.json()["id"]

    other_id = make_user("other@example.com", "Omar Other")
    other_client, other_headers = login_client("other@example.com")
    resp = other_client.post(
        f"/api/exchanges/{exchange_id}/connections",
        json={"message": "Interested!"},
        headers=other_headers,
    )
    assert resp.status_code == 201, resp.text
    conn_id = resp.json()["id"]
    resp = client.patch(
        f"/api/connections/{conn_id}", json={"status": "Accepted"}, headers=headers
    )
    assert resp.json()["status"] == "Accepted"

    resp = client.post(
        "/api/workshops",
        json={"title": "GitHub essentials", "date": "2027-01-20", "skills": ["Git"],
              "location": "Lab", "description": "Branches and PRs"},
        headers=headers,
    )
    assert resp.status_code == 201
    workshop_id = resp.json()["id"]
    resp = client.post(f"/api/workshops/{workshop_id}/registration", headers=headers)
    assert resp.status_code == 201
    resp = client.post(f"/api/workshops/{workshop_id}/attendance/{owner_id}", headers=headers)
    assert resp.json()["status"] == "Attended"
    resp = client.get("/api/registrations")
    assert any(r["workshop_id"] == workshop_id for r in resp.json())


def test_review_and_notifications(signed_in):
    client, csrf, _ = signed_in
    headers = {"X-CSRF-Token": csrf}
    post = client.post("/api/posts", json=POST_BODY, headers=headers).json()
    resp = client.put(
        f"/api/posts/{post['id']}/review",
        json={"skill": "React", "reviewed_skill": "React", "status": "Accepted",
              "destination": "learning", "revision": "1"},
        headers=headers,
    )
    assert resp.status_code == 200, resp.text
    resp = client.get("/api/profile/reviews")
    assert resp.json()[0]["skill"] == "react"
    assert resp.json()[0]["reviewed_skill"] == "React"


def test_recommendations_contract(signed_in):
    client, csrf, owner_id = signed_in
    headers = {"X-CSRF-Token": csrf}
    # Candidate declares the required skill; owner recruits.
    candidate_id = make_user(
        "cand@example.com", "Cara Candidate",
        profile={"role": "Backend developer", "availability": "4-6 hours / week",
                 "interests": "Campus sustainability tools"},
    )
    from app.db import SessionLocal
    from app import models, serializers
    db = SessionLocal()
    user = db.get(models.User, candidate_id)
    user.profile.skills = serializers.get_or_create_skills(db, ["Python"])
    db.commit()
    db.close()

    project = client.post("/api/projects", json=PROJECT_BODY, headers=headers).json()
    resp = client.get(f"/api/projects/{project['id']}/recommended-members")
    assert resp.status_code == 200, resp.text
    matches = resp.json()
    assert matches and matches[0]["student_id"] == candidate_id
    match = matches[0]
    for key in ("score", "reasons", "limitations", "sourcePostIds", "components", "weights", "factorTotal", "role"):
        assert key in match, key
    assert set(match["components"]) <= {"semantic", "skills", "role", "availability", "experience"}
    assert abs(sum(match["weights"].values()) - 1.0) < 0.01
    assert match["factorTotal"] == 5

    cand_client, _ = login_client("cand@example.com")
    resp = cand_client.get("/api/recommendations/projects")
    assert resp.status_code == 200
    assert any(m["project_id"] == project["id"] for m in resp.json())


def test_github_preview_cached(monkeypatch, signed_in):
    from app import github_preview

    calls = {"n": 0}

    def fake_fetch(owner, repo):
        calls["n"] += 1
        return "ok", {
            "full_name": f"{owner}/{repo}",
            "description": "A demo repo",
            "language": "Python",
            "topics": ["etool"],
            "stargazers_count": 3,
            "forks_count": 1,
            "html_url": f"https://github.com/{owner}/{repo}",
        }

    monkeypatch.setattr(github_preview, "fetch_upstream", fake_fetch)
    client, csrf, _ = signed_in
    headers = {"X-CSRF-Token": csrf}
    body = {"url": "https://github.com/compare/demo"}
    resp = client.post("/api/github/preview", json=body, headers=headers)
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert data["state"] == "ok" and data["language"] == "Python"
    assert "Python" in data["suggested_skills"]
    resp = client.post("/api/github/preview", json=body, headers=headers)
    assert calls["n"] == 1  # second call served from the 24h cache row


def test_admin_users_and_moderation(signed_in):
    client, csrf, _ = signed_in
    admin_id = make_user("root@example.com", "Root", role="admin")
    victim_id = make_user("victim@example.com", "Vic Tim")
    admin_client, admin_headers = login_client("root@example.com")
    resp = admin_client.get("/api/admin/users")
    assert resp.status_code == 200
    assert any(u["id"] == admin_id for u in resp.json())

    resp = admin_client.patch(
        f"/api/admin/users/{victim_id}/role", json={"status": "faculty"},
        headers=admin_headers,
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["role"] == "faculty"

    # students cannot use the admin surface
    resp = client.get("/api/admin/users")
    assert resp.status_code == 403

    # reports table exists and moderates/hides a post
    from app.db import SessionLocal
    from app import models
    db = SessionLocal()
    post = db.query(models.Post).first()
    report = models.Report(reporter_id=admin_id, entity_type="post",
                           entity_id=post.id, reason="spam draft")
    db.add(report)
    db.commit()
    report_id = report.id
    post_id = post.id
    db.close()
    resp = admin_client.post(
        f"/api/admin/reports/{report_id}/moderation",
        json={"action": "hide", "reason": "Policy violation"},
        headers=admin_headers,
    )
    assert resp.status_code == 200, resp.text
    from app.db import SessionLocal as SL
    db = SL()
    assert db.get(models.Post, post_id).hidden is True
    db.close()
