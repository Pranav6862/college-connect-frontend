"""Demo seed data for local development (idempotent).

    cd backend && python -m app.seed

Creates three demo accounts (passwords are for local dev only):
  student@college.edu / student123   (role: student)
  faculty@college.edu / faculty123   (role: faculty)
  admin@college.edu   / admin123     (role: admin)
plus one sample project, post, workshop, and exchange so
signed-in mode has something to render immediately.
"""
from . import models, security, serializers
from .db import SessionLocal, init_db


def _user(db, email, name, password, role):
    user = db.query(models.User).filter_by(email=email).one_or_none()
    if user is None:
        user = models.User(email=email, name=name, password_hash=security.hash_password(password), role=role)
        db.add(user)
        db.flush()
        db.add(models.Profile(user_id=user.id))
    return user


def seed():
    init_db()
    db = SessionLocal()
    try:
        student = _user(db, "student@college.edu", "Demo Student", "student123", "student")
        faculty = _user(db, "faculty@college.edu", "Dr. Meera Nair", "faculty123", "faculty")
        _user(db, "admin@college.edu", "Administrator", "admin123", "admin")
        db.flush()

        if student.profile and not student.profile.skills:
            student.profile.skills = serializers.get_or_create_skills(
                db, ["Python", "React", "JavaScript"]
            )
            student.profile.role = "Frontend developer"
            student.profile.availability = "4-6 hours / week"
            student.profile.interests = "Sustainability, education"

        if db.query(models.Project).count() == 0:
            project = models.Project(
                owner_id=faculty.id,
                title="Smart Campus Energy",
                summary="Track campus energy use and surface savings weekly.",
                category="Sustainability",
                capacity=5,
                availability="4-6 hours / week",
                level="Beginners welcome",
            )
            project.skills = serializers.get_or_create_skills(db, ["Python", "IoT"])
            project.roles = [
                models.Role(
                    name="Backend developer",
                    vacancies=1,
                    required=serializers.get_or_create_skills(db, ["Python"]),
                    desired=serializers.get_or_create_skills(db, ["IoT"]),
                )
            ]
            db.add(project)

        if db.query(models.Post).count() == 0:
            post = models.Post(
                author_id=student.id,
                title="A more accessible campus map",
                description="Built a keyboard-friendly campus map as a weekend experiment.",
                category="Personal experiment",
                intent="learning",
                featured=True,
            )
            post.skills = serializers.get_or_create_skills(db, ["React", "Accessibility"])
            db.add(post)

        if db.query(models.Workshop).count() == 0:
            workshop = models.Workshop(
                organizer_id=faculty.id,
                title="Intro to GitHub essentials",
                date="2027-01-20",
                location="Innovation Lab",
                description="Repos, branches, and pull requests for student teams.",
            )
            workshop.skills = serializers.get_or_create_skills(db, ["Git", "GitHub"])
            db.add(workshop)

        if db.query(models.Exchange).count() == 0:
            db.add(
                models.Exchange(
                    owner_id=student.id,
                    kind="Offering",
                    skill="React",
                    description="Can pair on frontend components and accessibility reviews.",
                    availability="Weekends",
                )
            )
        db.commit()
        print("Seed complete: student@college.edu / faculty@college.edu / admin@college.edu")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
