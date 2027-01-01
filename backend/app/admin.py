"""Admin surface: user roles and content moderation."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from . import models, schemas, security, serializers
from .db import get_db

router = APIRouter(tags=["admin"])


@router.get("/admin/users")
def list_users(admin: models.User = Depends(security.require_role("admin")),
               db: Session = Depends(get_db)):
    users = db.query(models.User).order_by(models.User.id).all()
    return [
        {**serializers.user_public(u), "created_at": u.created_at.isoformat()}
        for u in users
    ]


@router.patch("/admin/users/{user_id}/role")
def patch_role(user_id: int, body: schemas.RolePatchIn,
               admin: models.User = Depends(security.require_role("admin")),
               session: models.Session = Depends(security.require_csrf),
               db: Session = Depends(get_db)):
    target = db.get(models.User, user_id)
    if target is None:
        raise HTTPException(status_code=404, detail="User not found.")
    if target.id == admin.id and body.status != "admin":
        raise HTTPException(status_code=400, detail="You cannot remove your own admin role.")
    target.role = body.status
    db.commit()
    return serializers.user_public(target)


@router.get("/admin/reports")
def list_reports(admin: models.User = Depends(security.require_role("admin")),
                 db: Session = Depends(get_db)):
    rows = db.query(models.Report).order_by(models.Report.created_at.desc()).all()
    return [serializers.report_out(r) for r in rows]


@router.post("/admin/reports/{report_id}/moderation")
def moderate(report_id: int, body: schemas.ModerationIn,
             admin: models.User = Depends(security.require_role("admin")),
             session: models.Session = Depends(security.require_csrf),
             db: Session = Depends(get_db)):
    report = db.get(models.Report, report_id)
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found.")
    report.moderation_hidden = body.action == "hide"
    report.moderation_reason = body.reason
    if report.entity_type == "post":
        post = db.get(models.Post, report.entity_id)
        if post is not None:
            post.hidden = report.moderation_hidden
    db.commit()
    return serializers.report_out(report)


@router.patch("/admin/reports/{report_id}")
def resolve_report(report_id: int, admin: models.User = Depends(security.require_role("admin")),
                   session: models.Session = Depends(security.require_csrf),
                   db: Session = Depends(get_db)):
    report = db.get(models.Report, report_id)
    if report is None:
        raise HTTPException(status_code=404, detail="Report not found.")
    report.status = "Resolved"
    db.commit()
    return serializers.report_out(report)
