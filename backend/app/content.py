"""Posts, projects, teams, exchanges, workshops, files, GitHub
preview, and recommendation reads — the per-field write surface
the frontend's ``persistField`` drives.
"""
import os
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from . import models, recommendations, schemas, security, serializers
from . import github_preview as github_preview_service
from .db import BACKEND_DIR, get_db

router = APIRouter(tags=["content"])

UPLOAD_DIR = Path(os.environ.get("UPLOAD_DIR", BACKEND_DIR / "uploads"))
PROJECT_STATUSES = ("Recruiting", "Closed", "Completed")


def _owned_post(db, post_id, user):
    post = db.get(models.Post, post_id)
    if post is None:
        raise HTTPException(status_code=404, detail="Post not found.")
    if post.author_id != user.id:
        raise HTTPException(status_code=403, detail="Forbidden.")
    return post


def _owned_project(db, project_id, user):
    project = db.get(models.Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    if project.owner_id != user.id:
        raise HTTPException(status_code=403, detail="Forbidden.")
    return project


def _membership(db, project_id, user_id, role="", contribution=""):
    row = db.get(models.TeamMember, (project_id, user_id))
    if row is None:
        row = models.TeamMember(project_id=project_id, user_id=user_id, role=role, contribution=contribution)
        db.add(row)
    return row


def _apply_post_body(db, post, body: schemas.PostIn):
    post.title = body.title
    post.description = body.description
    post.category = body.category
    post.intent = body.intent
    post.recommendation_use = body.recommendation_use
    post.visibility = body.visibility
    post.url = body.url
    post.date = body.date
    post.status = body.status
    post.featured = body.featured
    post.skills = serializers.get_or_create_skills(db, body.skills)


def _apply_project_body(db, project, body: schemas.ProjectIn):
    project.title = body.title
    project.summary = body.summary
    project.category = body.category
    project.capacity = body.capacity
    project.availability = body.availability
    project.level = body.level
    project.url = body.url
    project.skills = serializers.get_or_create_skills(db, body.skills)
    # Roles are replaced wholesale (the frontend sends the full set).
    project.roles = []
    db.flush()
    for role in body.roles:
        project.roles.append(
            models.Role(
                name=role.name,
                vacancies=role.vacancies,
                required=serializers.get_or_create_skills(db, role.required_skills),
                desired=serializers.get_or_create_skills(db, role.desired_skills),
            )
        )


# ------------------------------------------------------------------ posts

@router.post("/posts", status_code=201)
def create_post(body: schemas.PostIn, user: models.User = Depends(security.get_current_user),
                session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    post = models.Post(author_id=user.id)
    _apply_post_body(db, post, body)
    db.add(post)
    db.commit()
    db.refresh(post)
    return serializers.post_out(db, post)


@router.put("/posts/{post_id}")
def update_post(post_id: int, body: schemas.PostIn, user: models.User = Depends(security.get_current_user),
                session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    post = _owned_post(db, post_id, user)
    _apply_post_body(db, post, body)
    db.commit()
    db.refresh(post)
    return serializers.post_out(db, post)


@router.patch("/posts/{post_id}/featured")
def feature_post(post_id: int, body: schemas.FeaturedIn, user: models.User = Depends(security.get_current_user),
                 session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    post = _owned_post(db, post_id, user)
    post.featured = body.featured
    db.commit()
    return serializers.post_out(db, post)


@router.delete("/posts/{post_id}")
def delete_post(post_id: int, user: models.User = Depends(security.get_current_user),
                session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    post = _owned_post(db, post_id, user)
    db.delete(post)
    db.commit()
    return {}


@router.post("/posts/{post_id}/files", status_code=201)
async def upload_file(post_id: int, file: UploadFile = File(...),
                      user: models.User = Depends(security.get_current_user),
                      session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    post = _owned_post(db, post_id, user)
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    stored_name = f"{post.id}_{uuid.uuid4().hex}_{Path(file.filename or 'file').name}"
    target = UPLOAD_DIR / stored_name
    content = await file.read()
    target.write_bytes(content)
    row = models.PostFile(
        post_id=post.id,
        original_name=file.filename or "file",
        stored_name=stored_name,
        content_type=file.content_type or "",
        size=len(content),
    )
    db.add(row)
    db.commit()
    db.refresh(post)
    return {**serializers.post_out(db, post), "file_id": row.id}


@router.get("/files/{file_id}")
def download_file(file_id: int, user: models.User = Depends(security.get_current_user),
                  db: Session = Depends(get_db)):
    row = db.get(models.PostFile, file_id)
    if row is None:
        raise HTTPException(status_code=404, detail="File not found.")
    post = row.post
    if post.hidden and post.author_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Forbidden.")
    if post.visibility == "private" and post.author_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Forbidden.")
    path = UPLOAD_DIR / row.stored_name
    if not path.exists():
        raise HTTPException(status_code=404, detail="File not found.")
    return FileResponse(path, filename=row.original_name, media_type=row.content_type or "application/octet-stream")


# ------------------------------------------------------------------ projects

@router.post("/projects", status_code=201)
def create_project(body: schemas.ProjectIn, user: models.User = Depends(security.get_current_user),
                   session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    project = models.Project(owner_id=user.id, capacity=body.capacity)
    _apply_project_body(db, project, body)
    db.add(project)
    db.commit()
    db.refresh(project)
    return serializers.project_out(db, project)


@router.put("/projects/{project_id}")
def update_project(project_id: int, body: schemas.ProjectIn, user: models.User = Depends(security.get_current_user),
                   session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    project = _owned_project(db, project_id, user)
    _apply_project_body(db, project, body)
    db.commit()
    db.refresh(project)
    return serializers.project_out(db, project)


@router.patch("/projects/{project_id}/status")
def project_status(project_id: int, body: schemas.StatusIn, user: models.User = Depends(security.get_current_user),
                   session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    project = _owned_project(db, project_id, user)
    if body.status not in PROJECT_STATUSES:
        raise HTTPException(status_code=422, detail=f"Status must be one of {', '.join(PROJECT_STATUSES)}.")
    project.status = body.status
    db.commit()
    return serializers.project_out(db, project)


@router.post("/projects/{project_id}/applications", status_code=201)
def apply_to_project(project_id: int, body: schemas.ApplicationIn, user: models.User = Depends(security.get_current_user),
                     session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    project = db.get(models.Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    existing = (
        db.query(models.Application)
        .filter_by(project_id=project.id, student_id=user.id)
        .one_or_none()
    )
    if existing:
        raise HTTPException(status_code=409, detail="You have already applied to this project.")
    app = models.Application(
        project_id=project.id, student_id=user.id, role=body.role, note=body.note
    )
    db.add(app)
    serializers.notify(db, project.owner_id, f"{user.name} applied to {project.title}.", f"/projects/{project.id}")
    db.commit()
    db.refresh(app)
    return serializers.application_out(app)


@router.patch("/applications/{app_id}")
def decide_application(app_id: int, body: schemas.StatusIn, user: models.User = Depends(security.get_current_user),
                       session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    app = db.get(models.Application, app_id)
    if app is None:
        raise HTTPException(status_code=404, detail="Application not found.")
    project = db.get(models.Project, app.project_id)
    if project.owner_id != user.id:
        raise HTTPException(status_code=403, detail="Forbidden.")
    if body.status not in ("Accepted", "Rejected", "Pending"):
        raise HTTPException(status_code=422, detail="Status must be Accepted, Rejected, or Pending.")
    app.status = body.status
    if body.status == "Accepted":
        _membership(db, project.id, app.student_id, role=app.role)
        serializers.notify(db, app.student_id, f"You joined {project.title}.", f"/projects/{project.id}")
    db.commit()
    return serializers.application_out(app)


@router.post("/projects/{project_id}/invitations", status_code=201)
def invite_member(project_id: int, body: schemas.InvitationIn, user: models.User = Depends(security.get_current_user),
                  session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    project = _owned_project(db, project_id, user)
    recipient = db.get(models.User, body.recipient_id)
    if recipient is None:
        raise HTTPException(status_code=404, detail="Student not found.")
    existing = (
        db.query(models.Invitation)
        .filter_by(project_id=project.id, recipient_id=recipient.id)
        .one_or_none()
    )
    if existing:
        raise HTTPException(status_code=409, detail="This student has already been invited.")
    inv = models.Invitation(
        project_id=project.id,
        sender_id=user.id,
        recipient_id=recipient.id,
        role=body.role,
        message=body.message,
    )
    db.add(inv)
    serializers.notify(db, recipient.id, f"{user.name} invited you to {project.title}.", f"/projects/{project.id}")
    db.commit()
    db.refresh(inv)
    return serializers.invitation_out(db, inv)


@router.patch("/invitations/{inv_id}")
def decide_invitation(inv_id: int, body: schemas.StatusIn, user: models.User = Depends(security.get_current_user),
                      session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    inv = db.get(models.Invitation, inv_id)
    if inv is None:
        raise HTTPException(status_code=404, detail="Invitation not found.")
    if inv.recipient_id != user.id:
        raise HTTPException(status_code=403, detail="Forbidden.")
    if body.status not in ("Accepted", "Declined", "Pending"):
        raise HTTPException(status_code=422, detail="Status must be Accepted, Declined, or Pending.")
    inv.status = body.status
    if body.status == "Accepted":
        _membership(db, inv.project_id, user.id, role=inv.role)
        project = db.get(models.Project, inv.project_id)
        serializers.notify(db, inv.sender_id, f"{user.name} joined {project.title}.", f"/projects/{project.id}")
    db.commit()
    return serializers.invitation_out(db, inv)


@router.post("/projects/{project_id}/updates")
def post_update(project_id: int, body: schemas.MessageIn, user: models.User = Depends(security.get_current_user),
                session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    project = db.get(models.Project, project_id)
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found.")
    member_ids = {m.user_id for m in project.members}
    if user.id != project.owner_id and user.id not in member_ids:
        raise HTTPException(status_code=403, detail="Forbidden.")
    update = models.ProjectUpdate(project_id=project.id, author_id=user.id, message=body.message)
    db.add(update)
    for uid in (member_ids | {project.owner_id}) - {user.id}:
        serializers.notify(db, uid, f"Update on {project.title}: {body.message[:80]}", f"/projects/{project.id}")
    db.commit()
    return {"message": body.message}


@router.post("/projects/{project_id}/completion")
def complete_project(project_id: int, body: schemas.CompletionIn, user: models.User = Depends(security.get_current_user),
                     session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    project = _owned_project(db, project_id, user)
    project.status = "Completed"
    if body.completed_on:
        project.completed_on = body.completed_on
    for member in body.members:
        _membership(db, project.id, member.user_id, role=member.role, contribution=member.contribution)
    db.commit()
    db.refresh(project)
    return serializers.project_out(db, project)


@router.get("/projects/{project_id}/recommended-members")
def recommended_members(project_id: int, user: models.User = Depends(security.get_current_user),
                        db: Session = Depends(get_db)):
    project = _owned_project(db, project_id, user)
    return recommendations.recommended_members(db, project, user)


@router.get("/recommendations/projects")
def recommended_projects(user: models.User = Depends(security.get_current_user), db: Session = Depends(get_db)):
    return recommendations.recommended_projects(db, user)


# ------------------------------------------------------------------ exchanges & connections

@router.post("/exchanges", status_code=201)
def create_exchange(body: schemas.ExchangeIn, user: models.User = Depends(security.get_current_user),
                    session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    ex = models.Exchange(owner_id=user.id, kind=body.kind, skill=body.skill,
                         description=body.description, availability=body.availability)
    db.add(ex)
    db.commit()
    db.refresh(ex)
    return serializers.exchange_out(db, ex)


@router.put("/exchanges/{exchange_id}")
def update_exchange(exchange_id: int, body: schemas.ExchangeIn, user: models.User = Depends(security.get_current_user),
                    session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    ex = db.get(models.Exchange, exchange_id)
    if ex is None:
        raise HTTPException(status_code=404, detail="Exchange not found.")
    if ex.owner_id != user.id:
        raise HTTPException(status_code=403, detail="Forbidden.")
    ex.kind, ex.skill, ex.description, ex.availability = body.kind, body.skill, body.description, body.availability
    db.commit()
    return serializers.exchange_out(db, ex)


@router.delete("/exchanges/{exchange_id}")
def delete_exchange(exchange_id: int, user: models.User = Depends(security.get_current_user),
                    session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    ex = db.get(models.Exchange, exchange_id)
    if ex is None:
        raise HTTPException(status_code=404, detail="Exchange not found.")
    if ex.owner_id != user.id:
        raise HTTPException(status_code=403, detail="Forbidden.")
    db.delete(ex)
    db.commit()
    return {}


@router.post("/exchanges/{exchange_id}/connections", status_code=201)
def create_connection(exchange_id: int, body: schemas.ConnectionIn, user: models.User = Depends(security.get_current_user),
                      session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    ex = db.get(models.Exchange, exchange_id)
    if ex is None:
        raise HTTPException(status_code=404, detail="Exchange not found.")
    if ex.owner_id == user.id:
        raise HTTPException(status_code=400, detail="You cannot connect to your own exchange.")
    existing = (
        db.query(models.Connection)
        .filter_by(exchange_id=ex.id, sender_id=user.id)
        .one_or_none()
    )
    if existing:
        raise HTTPException(status_code=409, detail="You have already responded to this exchange.")
    conn = models.Connection(
        exchange_id=ex.id, sender_id=user.id, recipient_id=ex.owner_id, message=body.message
    )
    db.add(conn)
    serializers.notify(db, ex.owner_id, f"{user.name} responded to your exchange.", "")
    db.commit()
    db.refresh(conn)
    return serializers.connection_out(db, conn)


@router.patch("/connections/{conn_id}")
def decide_connection(conn_id: int, body: schemas.StatusIn, user: models.User = Depends(security.get_current_user),
                      session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    conn = db.get(models.Connection, conn_id)
    if conn is None:
        raise HTTPException(status_code=404, detail="Connection not found.")
    if conn.recipient_id != user.id:
        raise HTTPException(status_code=403, detail="Forbidden.")
    if body.status not in ("Accepted", "Declined", "Pending"):
        raise HTTPException(status_code=422, detail="Status must be Accepted, Declined, or Pending.")
    conn.status = body.status
    db.commit()
    return serializers.connection_out(db, conn)


# ------------------------------------------------------------------ workshops

@router.post("/workshops", status_code=201)
def create_workshop(body: schemas.WorkshopIn, user: models.User = Depends(security.get_current_user),
                    session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    w = models.Workshop(
        organizer_id=user.id, title=body.title, date=body.date,
        location=body.location, description=body.description,
    )
    w.skills = serializers.get_or_create_skills(db, body.skills)
    db.add(w)
    db.commit()
    db.refresh(w)
    return serializers.workshop_out(w)


@router.put("/workshops/{workshop_id}")
def update_workshop(workshop_id: int, body: schemas.WorkshopIn, user: models.User = Depends(security.get_current_user),
                    session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    w = db.get(models.Workshop, workshop_id)
    if w is None:
        raise HTTPException(status_code=404, detail="Workshop not found.")
    if w.organizer_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Forbidden.")
    w.title, w.date, w.location, w.description = body.title, body.date, body.location, body.description
    w.skills = serializers.get_or_create_skills(db, body.skills)
    db.commit()
    return serializers.workshop_out(w)


@router.patch("/workshops/{workshop_id}/status")
def workshop_status(workshop_id: int, body: schemas.StatusIn, user: models.User = Depends(security.get_current_user),
                    session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    w = db.get(models.Workshop, workshop_id)
    if w is None:
        raise HTTPException(status_code=404, detail="Workshop not found.")
    if w.organizer_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Forbidden.")
    if body.status not in ("Upcoming", "Completed", "Cancelled"):
        raise HTTPException(status_code=422, detail="Status must be Upcoming, Completed, or Cancelled.")
    w.status = body.status
    db.commit()
    return serializers.workshop_out(w)


@router.post("/workshops/{workshop_id}/registration", status_code=201)
def register_workshop(workshop_id: int, user: models.User = Depends(security.get_current_user),
                      session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    w = db.get(models.Workshop, workshop_id)
    if w is None:
        raise HTTPException(status_code=404, detail="Workshop not found.")
    row = db.get(models.Registration, (w.id, user.id))
    if row is None:
        row = models.Registration(workshop_id=w.id, user_id=user.id)
        db.add(row)
        serializers.notify(db, w.organizer_id, f"{user.name} registered for {w.title}.", "/workshops")
    db.commit()
    return serializers.registration_out(row)


@router.delete("/workshops/{workshop_id}/registration")
def cancel_registration(workshop_id: int, user: models.User = Depends(security.get_current_user),
                        session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    row = db.get(models.Registration, (workshop_id, user.id))
    if row is not None:
        db.delete(row)
        db.commit()
    return {}


@router.post("/workshops/{workshop_id}/attendance/{user_id}")
def mark_attendance(workshop_id: int, user_id: int, user: models.User = Depends(security.get_current_user),
                    session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    w = db.get(models.Workshop, workshop_id)
    if w is None:
        raise HTTPException(status_code=404, detail="Workshop not found.")
    if w.organizer_id != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Forbidden.")
    row = db.get(models.Registration, (w.id, user_id))
    if row is None:
        raise HTTPException(status_code=404, detail="Registration not found.")
    row.status = "Attended"
    db.commit()
    return serializers.registration_out(row)


# ------------------------------------------------------------------ GitHub preview

@router.post("/github/preview")
def github_preview(body: schemas.GitHubPreviewIn, user: models.User = Depends(security.get_current_user),
                   session: models.Session = Depends(security.require_csrf), db: Session = Depends(get_db)):
    return github_preview_service.preview(db, body.url)
