"""Row -> API dict serialization, matched 1:1 to the frontend's
``workspaceApi.js`` mappers. Skills travel as arrays here and are
joined into comma strings by the frontend (and split back into
arrays on writes), so the normalization happens exactly once.
"""
import re

from sqlalchemy.orm import Session

from . import models


def skill_key(name: str) -> str:
    return re.sub(r"\s+", " ", (name or "").strip().lower())


def get_or_create_skills(db: Session, names) -> list:
    out, seen = [], set()
    for raw in names or []:
        name = str(raw).strip()
        key = skill_key(name)
        if not name or key in seen:
            continue
        seen.add(key)
        row = db.query(models.Skill).filter_by(key=key).one_or_none()
        if row is None:
            row = models.Skill(name=name, key=key)
            db.add(row)
            db.flush()
        out.append(row)
    return out


def skill_names(rows) -> list:
    return [s.name for s in (rows or [])]


def _iso(value):
    return value.isoformat() if value is not None else None


def user_public(user) -> dict:
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role}


def profile_out(db: Session, user) -> dict:
    profile = user.profile
    return {
        "name": user.name,
        "course": profile.course if profile else "",
        "year": profile.year if profile else "",
        "skills": skill_names(profile.skills) if profile else [],
        "interests": profile.interests if profile else "",
        "role": profile.role if profile else "",
        "availability": profile.availability if profile else "",
        "bio": profile.bio if profile else "",
        "portfolio": profile.portfolio if profile else "",
        "links": profile.links if profile else [],
        "open_to_projects": profile.open_to_projects if profile else True,
        "github_showcase_repos": profile.github_showcase_repos if profile else None,
    }


def student_out(db: Session, user) -> dict:
    profile = user.profile
    details = {
        "course": profile.course if profile else "",
        "year": profile.year if profile else "",
        "role": profile.role if profile else "",
        "interests": profile.interests if profile else "",
        "bio": profile.bio if profile else "",
        "portfolio": profile.portfolio if profile else "",
        "availability": profile.availability if profile else "",
        "links": profile.links if profile else [],
        "open_to_projects": profile.open_to_projects if profile else True,
        "githubShowcaseRepos": profile.github_showcase_repos if profile else None,
    }
    return {
        "id": user.id,
        "name": user.name,
        "skills": skill_names(profile.skills) if profile else [],
        "details": details,
    }


def post_out(db: Session, post) -> dict:
    author = db.get(models.User, post.author_id)
    return {
        "id": post.id,
        "author_id": post.author_id,
        "author_name": author.name if author else "",
        "title": post.title,
        "description": post.description,
        "category": post.category,
        "skills": skill_names(post.skills),
        "intent": post.intent,
        "recommendation_use": post.recommendation_use,
        "visibility": post.visibility,
        "url": post.url,
        "status": post.status,
        "featured": post.featured,
        "created_at": _iso(post.created_at),
        "updated_at": _iso(post.updated_at),
        "files": [
            {
                "id": f.id,
                "original_name": f.original_name,
                "content_type": f.content_type,
                "size": f.size,
            }
            for f in post.files
        ],
        "details": {"date": post.date or ""},
    }


def _filled_for(db: Session, project, role_name: str) -> int:
    return (
        db.query(models.TeamMember)
        .filter(models.TeamMember.project_id == project.id, models.TeamMember.role == role_name)
        .count()
    )


def project_out(db: Session, project) -> dict:
    owner = db.get(models.User, project.owner_id)
    member_count = db.query(models.TeamMember).filter_by(project_id=project.id).count()
    if member_count:
        owner_is_member = (
            db.query(models.TeamMember)
            .filter_by(project_id=project.id, user_id=project.owner_id)
            .count()
            > 0
        )
        if not owner_is_member:
            member_count += 1
    else:
        member_count = 1
    return {
        "id": project.id,
        "title": project.title,
        "summary": project.summary,
        "category": project.category,
        "skills": skill_names(project.skills),
        "capacity": project.capacity,
        "members": member_count,
        "owner": owner.name if owner else "",
        "owner_id": project.owner_id,
        "status": project.status,
        "created_at": _iso(project.created_at),
        "updated_at": _iso(project.updated_at),
        "roles": [
            {
                "id": r.id,
                "name": r.name,
                "required_skills": skill_names(r.required),
                "desired_skills": skill_names(r.desired),
                "vacancies": r.vacancies,
                "filled": _filled_for(db, project, r.name),
            }
            for r in project.roles
        ],
        "details": {
            "availability": project.availability,
            "level": project.level,
            "url": project.url,
        },
    }


def team_out(db: Session, project) -> dict:
    owner = db.get(models.User, project.owner_id)
    members, seen = [], set()
    if owner:
        members.append({"id": owner.id, "name": owner.name, "role": "Project owner", "contribution": ""})
        seen.add(owner.id)
    for m in project.members:
        user = db.get(models.User, m.user_id)
        if user and user.id not in seen:
            members.append(
                {"id": user.id, "name": user.name, "role": m.role, "contribution": m.contribution or ""}
            )
            seen.add(user.id)
    latest = (
        db.query(models.ProjectUpdate)
        .filter_by(project_id=project.id)
        .order_by(models.ProjectUpdate.created_at.desc(), models.ProjectUpdate.id.desc())
        .first()
    )
    return {
        "id": project.id,
        "owner_id": project.owner_id,
        "title": project.title,
        "category": project.category,
        "status": project.status,
        "completed_on": project.completed_on,
        "created_at": _iso(project.created_at),
        "members": members,
        "details": {"activity": latest.message if latest else ""},
    }


def application_out(app) -> dict:
    return {
        "id": app.id,
        "project_id": app.project_id,
        "student_id": app.student_id,
        "role": app.role,
        "note": app.note,
        "status": app.status,
        "created_at": _iso(app.created_at),
    }


def invitation_out(db: Session, inv) -> dict:
    project = db.get(models.Project, inv.project_id)
    return {
        "id": inv.id,
        "project_id": inv.project_id,
        "sender_id": inv.sender_id,
        "recipient_id": inv.recipient_id,
        "role": inv.role,
        "message": inv.message,
        "status": inv.status,
        "title": project.title if project else "",
        "created_at": _iso(inv.created_at),
    }


def exchange_out(db: Session, ex) -> dict:
    owner = db.get(models.User, ex.owner_id)
    return {
        "id": ex.id,
        "kind": ex.kind,
        "skill": ex.skill,
        "description": ex.description,
        "availability": ex.availability,
        "owner_id": ex.owner_id,
        "name": owner.name if owner else "",
        "created_at": _iso(ex.created_at),
    }


def connection_out(db: Session, conn) -> dict:
    sender = db.get(models.User, conn.sender_id)
    recipient = db.get(models.User, conn.recipient_id)
    return {
        "id": conn.id,
        "exchange_id": conn.exchange_id,
        "sender_id": conn.sender_id,
        "recipient_id": conn.recipient_id,
        "sender_name": sender.name if sender else "",
        "recipient_name": recipient.name if recipient else "",
        "message": conn.message,
        "status": conn.status,
        "created_at": _iso(conn.created_at),
    }


def workshop_out(w) -> dict:
    return {
        "id": w.id,
        "title": w.title,
        "date": w.date,
        "skills": skill_names(w.skills),
        "location": w.location,
        "description": w.description,
        "status": w.status,
        "organizer_id": w.organizer_id,
        "created_at": _iso(w.created_at),
    }


def registration_out(r) -> dict:
    return {"workshop_id": r.workshop_id, "user_id": r.user_id, "status": r.status}


def review_out(review) -> dict:
    return {
        "post_id": review.post_id,
        "skill": review.skill_key,
        "reviewed_skill": review.reviewed_skill,
        "status": review.status,
        "destination": review.destination,
    }


def notification_out(n) -> dict:
    return {
        "id": n.id,
        "text": n.text,
        "path": n.path,
        "read": n.is_read,
        "created_at": _iso(n.created_at),
    }


def report_out(r) -> dict:
    return {
        "id": r.id,
        "reporter_id": r.reporter_id,
        "entity_type": r.entity_type,
        "entity_id": r.entity_id,
        "reason": r.reason,
        "status": r.status,
        "moderation_hidden": r.moderation_hidden,
        "moderation_reason": r.moderation_reason,
        "created_at": _iso(r.created_at),
    }


def notify(db: Session, user_id: int, text: str, path: str = "") -> None:
    db.add(models.Notification(user_id=user_id, text=text, path=path))
