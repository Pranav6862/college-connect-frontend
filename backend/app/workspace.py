"""Workspace read collections + own-profile/review/notification writes.

The GET endpoints return raw rows in the exact shapes the
frontend's ``fetchWorkspace`` mappers consume (see serializers).
Writes are per-field (``persistField`` on the frontend), so each
handler here stays small and independently authorized.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from . import models, schemas, security, serializers
from .db import get_db

router = APIRouter(tags=["workspace"])


def _own(user, ids):
    return user.id in ids


@router.get("/profile")
def get_profile(user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    return serializers.profile_out(db, user)


@router.put("/profile")
def put_profile(
    body: schemas.ProfileIn,
    user: models.User = Depends(security.get_current_user),
    session: models.Session = Depends(security.require_csrf),
    db: Session = Depends(get_db),
):
    profile = user.profile
    if profile is None:
        profile = models.Profile(user_id=user.id)
        db.add(profile)
        user.profile = profile
    user.name = body.name
    profile.course = body.course
    profile.year = body.year
    profile.interests = body.interests
    profile.role = body.role
    profile.availability = body.availability
    profile.bio = body.bio
    profile.portfolio = body.portfolio
    profile.links = [link.model_dump() for link in body.links if link.url.strip()]
    profile.open_to_projects = body.open_to_projects
    profile.github_showcase_repos = body.github_showcase_repos
    profile.skills = serializers.get_or_create_skills(db, body.skills)
    db.commit()
    db.refresh(user)
    return {"profile": serializers.profile_out(db, user)}


@router.get("/posts")
def list_posts(user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    posts = (
        db.query(models.Post)
        .filter((models.Post.hidden.is_(False)) | (models.Post.author_id == user.id))
        .order_by(models.Post.updated_at.desc(), models.Post.id.desc())
        .all()
    )
    return [serializers.post_out(db, p) for p in posts]


@router.get("/projects")
def list_projects(user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    projects = (
        db.query(models.Project)
        .order_by(models.Project.created_at.desc(), models.Project.id.desc())
        .all()
    )
    return [serializers.project_out(db, p) for p in projects]


@router.get("/students")
def list_students(user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    students = db.query(models.User).filter(models.User.role == "student").order_by(models.User.id).all()
    return [serializers.student_out(db, s) for s in students]


@router.get("/applications")
def list_applications(user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    owned_project_ids = {
        p.id for p in db.query(models.Project.id).filter_by(owner_id=user.id).all()
    }
    apps = db.query(models.Application).order_by(models.Application.created_at.desc()).all()
    return [
        serializers.application_out(a)
        for a in apps
        if a.student_id == user.id or a.project_id in owned_project_ids
    ]


@router.get("/invitations")
def list_invitations(user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    invs = (
        db.query(models.Invitation)
        .filter((models.Invitation.sender_id == user.id) | (models.Invitation.recipient_id == user.id))
        .order_by(models.Invitation.created_at.desc())
        .all()
    )
    return [serializers.invitation_out(db, i) for i in invs]


@router.get("/teams")
def list_teams(user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    member_project_ids = {
        m.project_id for m in db.query(models.TeamMember).filter_by(user_id=user.id).all()
    }
    projects = (
        db.query(models.Project)
        .filter((models.Project.owner_id == user.id) | (models.Project.id.in_(member_project_ids)))
        .order_by(models.Project.created_at.desc())
        .all()
    )
    return [serializers.team_out(db, p) for p in projects]


@router.get("/exchanges")
def list_exchanges(user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    rows = db.query(models.Exchange).order_by(models.Exchange.created_at.desc()).all()
    return [serializers.exchange_out(db, e) for e in rows]


@router.get("/connections")
def list_connections(user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(models.Connection)
        .filter((models.Connection.sender_id == user.id) | (models.Connection.recipient_id == user.id))
        .order_by(models.Connection.created_at.desc())
        .all()
    )
    return [serializers.connection_out(db, c) for c in rows]


@router.get("/workshops")
def list_workshops(user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    rows = db.query(models.Workshop).order_by(models.Workshop.date, models.Workshop.id).all()
    return [serializers.workshop_out(w) for w in rows]


@router.get("/registrations")
def list_registrations(user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    rows = db.query(models.Registration).all()
    return [serializers.registration_out(r) for r in rows]


@router.get("/profile/reviews")
def list_reviews(user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    rows = db.query(models.ProfileReview).filter_by(user_id=user.id).all()
    return [serializers.review_out(r) for r in rows]


@router.put("/posts/{post_id}/review")
def put_review(
    post_id: int,
    body: schemas.ReviewIn,
    user: models.User = Depends(security.get_current_user),
    session: models.Session = Depends(security.require_csrf),
    db: Session = Depends(get_db),
):
    post = db.get(models.Post, post_id)
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found.")
    if post.author_id != user.id:
        raise HTTPException(status_code=403, detail="Only the post author can review its suggestions.")
    skill_key = serializers.skill_key(body.skill)
    row = (
        db.query(models.ProfileReview)
        .filter_by(user_id=user.id, post_id=post.id, skill_key=skill_key)
        .one_or_none()
    )
    if row is None:
        row = models.ProfileReview(user_id=user.id, post_id=post.id, skill_key=skill_key)
        db.add(row)
    row.status = body.status
    row.destination = body.destination
    row.reviewed_skill = body.reviewed_skill or body.skill
    row.revision = body.revision
    db.commit()
    return serializers.review_out(row)


@router.get("/notifications")
def list_notifications(user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(models.Notification)
        .filter_by(user_id=user.id)
        .order_by(models.Notification.created_at.desc(), models.Notification.id.desc())
        .limit(50)
        .all()
    )
    return [serializers.notification_out(n) for n in rows]


@router.post("/notifications/read")
def read_notifications(
    user: models.User = Depends(security.get_current_user),
    session: models.Session = Depends(security.require_csrf),
    db: Session = Depends(get_db),
):
    db.query(models.Notification).filter_by(user_id=user.id, is_read=False).update(
        {"is_read": True}
    )
    db.commit()
    return {}


@router.get("/faculty/skill-gaps")
def skill_gaps(
    user: models.User = Depends(security.get_current_user),
    db: Session = Depends(get_db),
):
    if user.role not in ("faculty", "admin"):
        raise HTTPException(status_code=403, detail="Forbidden.")
    cohort_size = db.query(models.User).filter(models.User.role == "student").count()
    suppressed = cohort_size < 5
    projects = db.query(models.Project).all()
    by_skill = {}
    for project in projects:
        for skill in project.skills:
            by_skill.setdefault(skill.key, {"skill": skill.name, "project_ids": set()})["project_ids"].add(project.id)
    rows = []
    all_applicant_ids = set()
    for entry in sorted(by_skill.values(), key=lambda e: e["skill"].lower()):
        project_ids = entry["project_ids"]
        apps = db.query(models.Application).filter(models.Application.project_id.in_(project_ids)).all()
        applicant_ids = {a.student_id for a in apps}
        all_applicant_ids |= applicant_ids
        declaring_ids = {
            u.id
            for u in db.query(models.User)
            .join(models.Profile, models.Profile.user_id == models.User.id)
            .filter(models.User.role == "student")
            .all()
            if entry["skill"].key in {serializers.skill_key(s.name) for s in u.profile.skills}
        }
        rows.append(
            {
                "skill": entry["skill"],
                "projects_requesting": len(project_ids),
                "students_declaring": None if suppressed else len(declaring_ids),
                "representation_suppressed": suppressed,
                "project_ids": sorted(project_ids),
                "unmet_among_applicants": len(applicant_ids - declaring_ids),
            }
        )
    return {"rows": rows, "cohort_size": cohort_size, "applicant_cohort": len(all_applicant_ids)}
