"""Database tables (SQLAlchemy models).

Design rules, applied throughout:
- Skills are a shared dimension (``skills``) joined to profiles,
  posts, projects, roles, and workshops — one normalized row per
  skill, never comma-joined text. The reverse lookup the
  recommendations need (skill -> students/projects) is therefore
  an indexed join, not a scan.
- Uniqueness is enforced in the database, not hoped for in code:
  one membership per (project, user), one pending application per
  (project, student), one review per (user, post, skill), etc.
- Optional multi-value profile data that is genuinely document-
  shaped (personal links, chosen GitHub repo names) stays JSON —
  but bounded (max links / max 3 showcase names, validated in the
  schemas) and indexed where it is queried.
- ``github_repos`` is a 24-hour server-side cache of public repo
  metadata for post link previews (one row per repository, not
  per user — ten students linking the same repo cost one request).
"""
from datetime import datetime, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Table,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from .db import Base


def _now():
    return datetime.now(timezone.utc)


# ---------------------------------------------------------------- users

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    email = Column(String(320), unique=True, nullable=False, index=True)
    name = Column(String(100), nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="student")  # student|faculty|admin
    created_at = Column(DateTime(timezone=True), default=_now, nullable=False)

    profile = relationship("Profile", uselist=False, back_populates="user", cascade="all, delete-orphan")


class Session(Base):
    __tablename__ = "sessions"

    token = Column(String(64), primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    csrf_token = Column(String(64), nullable=False)
    created_at = Column(DateTime(timezone=True), default=_now, nullable=False)


# ---------------------------------------------------------------- skills

class Skill(Base):
    __tablename__ = "skills"

    id = Column(Integer, primary_key=True)
    # Display name as first written; `key` is the normalized unique form.
    name = Column(String(100), nullable=False)
    key = Column(String(100), unique=True, nullable=False, index=True)


profile_skills = Table(
    "profile_skills", Base.metadata,
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("skill_id", Integer, ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True),
)
post_skills = Table(
    "post_skills", Base.metadata,
    Column("post_id", Integer, ForeignKey("posts.id", ondelete="CASCADE"), primary_key=True),
    Column("skill_id", Integer, ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True),
)
project_skills = Table(
    "project_skills", Base.metadata,
    Column("project_id", Integer, ForeignKey("projects.id", ondelete="CASCADE"), primary_key=True),
    Column("skill_id", Integer, ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True),
)
workshop_skills = Table(
    "workshop_skills", Base.metadata,
    Column("workshop_id", Integer, ForeignKey("workshops.id", ondelete="CASCADE"), primary_key=True),
    Column("skill_id", Integer, ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True),
)


# ---------------------------------------------------------------- profile

class Profile(Base):
    __tablename__ = "profiles"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    course = Column(String(200), default="", nullable=False)
    year = Column(String(20), default="", nullable=False)
    interests = Column(Text, default="", nullable=False)
    role = Column(String(200), default="", nullable=False)  # preferred role
    availability = Column(String(200), default="", nullable=False)
    bio = Column(Text, default="", nullable=False)
    portfolio = Column(Text, default="", nullable=False)
    # [{label, url}] — genuinely document-shaped, bounded by schema.
    links = Column(JSON, default=list, nullable=False)
    open_to_projects = Column(Boolean, default=True, nullable=False)
    # Owner-chosen GitHub showcase repositories: repo NAMES only
    # (max 3; null = first-3-most-recent default). Fetched GitHub
    # data itself is never stored. (Migration 005.)
    github_showcase_repos = Column(JSON, nullable=True)
    updated_at = Column(DateTime(timezone=True), default=_now, onupdate=_now, nullable=False)

    user = relationship("User", back_populates="profile")
    # profile_skills keys on users.id while Profile keys on user_id —
    # the join must be spelled out for SQLAlchemy to find it.
    skills = relationship(
        "Skill",
        secondary=profile_skills,
        lazy="selectin",
        primaryjoin="Profile.user_id == profile_skills.c.user_id",
        secondaryjoin="Skill.id == profile_skills.c.skill_id",
    )


# ---------------------------------------------------------------- posts

class Post(Base):
    __tablename__ = "posts"

    id = Column(Integer, primary_key=True)
    author_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(80), nullable=False)
    intent = Column(String(20), default="activity", nullable=False)
    recommendation_use = Column(Boolean, default=True, nullable=False)
    visibility = Column(String(20), default="campus", nullable=False)
    url = Column(String(2000), default="", nullable=False)
    date = Column(String(10), default="", nullable=False)  # YYYY-MM-DD or ""
    status = Column(String(20), nullable=True)
    featured = Column(Boolean, default=False, nullable=False)
    hidden = Column(Boolean, default=False, nullable=False)  # moderation (002)
    created_at = Column(DateTime(timezone=True), default=_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=_now, onupdate=_now, nullable=False)

    skills = relationship("Skill", secondary=post_skills, lazy="selectin")
    files = relationship("PostFile", back_populates="post", cascade="all, delete-orphan")


class PostFile(Base):
    __tablename__ = "post_files"

    id = Column(Integer, primary_key=True)
    post_id = Column(Integer, ForeignKey("posts.id", ondelete="CASCADE"), nullable=False, index=True)
    original_name = Column(String(300), nullable=False)
    stored_name = Column(String(300), nullable=False)
    content_type = Column(String(100), default="", nullable=False)
    size = Column(Integer, default=0, nullable=False)
    scan_status = Column(String(20), default="pending", nullable=False)  # (004)
    created_at = Column(DateTime(timezone=True), default=_now, nullable=False)

    post = relationship("Post", back_populates="files")


class ProfileReview(Base):
    """A student's review of a skill suggested by their own activity."""

    __tablename__ = "profile_reviews"
    __table_args__ = (UniqueConstraint("user_id", "post_id", "skill_key", name="uq_profile_review"),)

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    post_id = Column(Integer, ForeignKey("posts.id", ondelete="CASCADE"), nullable=False)
    skill_key = Column(String(100), nullable=False)  # normalized suggested skill
    reviewed_skill = Column(String(100), nullable=False)
    status = Column(String(20), nullable=False)  # Accepted | Dismissed
    destination = Column(String(20), default="learning", nullable=False)
    revision = Column(String(64), default="", nullable=False)  # post updated_at fingerprint
    created_at = Column(DateTime(timezone=True), default=_now, nullable=False)


# ---------------------------------------------------------------- projects

class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True)
    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    summary = Column(Text, nullable=False)
    category = Column(String(80), nullable=False)
    capacity = Column(Integer, nullable=False)
    availability = Column(String(200), default="", nullable=False)
    level = Column(String(100), default="Beginners welcome", nullable=False)
    url = Column(String(300), default="", nullable=False)
    status = Column(String(20), default="Recruiting", nullable=False)  # Recruiting|Closed|Completed
    completed_on = Column(String(10), nullable=True)
    created_at = Column(DateTime(timezone=True), default=_now, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=_now, onupdate=_now, nullable=False)

    skills = relationship("Skill", secondary=project_skills, lazy="selectin")
    roles = relationship("Role", back_populates="project", cascade="all, delete-orphan")
    members = relationship("TeamMember", back_populates="project", cascade="all, delete-orphan")


role_skills = Table(
    "role_skills", Base.metadata,
    Column("role_id", Integer, ForeignKey("roles.id", ondelete="CASCADE"), primary_key=True),
    Column("skill_id", Integer, ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True),
)
role_desired_skills = Table(
    "role_desired_skills", Base.metadata,
    Column("role_id", Integer, ForeignKey("roles.id", ondelete="CASCADE"), primary_key=True),
    Column("skill_id", Integer, ForeignKey("skills.id", ondelete="CASCADE"), primary_key=True),
)




class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    vacancies = Column(Integer, default=1, nullable=False)

    project = relationship("Project", back_populates="roles")
    required = relationship("Skill", secondary="role_skills", lazy="selectin",
                              primaryjoin="Role.id == role_skills.c.role_id",
                              secondaryjoin="Skill.id == role_skills.c.skill_id")
    desired = relationship("Skill", secondary="role_desired_skills", lazy="selectin",
                             primaryjoin="Role.id == role_desired_skills.c.role_id",
                             secondaryjoin="Skill.id == role_desired_skills.c.skill_id")


class TeamMember(Base):
    __tablename__ = "team_members"

    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    role = Column(String(100), default="", nullable=False)
    contribution = Column(Text, default="", nullable=False)
    joined_at = Column(DateTime(timezone=True), default=_now, nullable=False)

    project = relationship("Project", back_populates="members")


class ProjectUpdate(Base):
    __tablename__ = "project_updates"

    id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    author_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=_now, nullable=False)


class Application(Base):
    __tablename__ = "applications"
    __table_args__ = (UniqueConstraint("project_id", "student_id", name="uq_application"),)

    id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    student_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(100), nullable=False)
    note = Column(Text, nullable=False)
    status = Column(String(20), default="Pending", nullable=False)  # Pending|Accepted|Rejected
    created_at = Column(DateTime(timezone=True), default=_now, nullable=False)


class Invitation(Base):
    __tablename__ = "invitations"
    __table_args__ = (UniqueConstraint("project_id", "recipient_id", name="uq_invitation"),)

    id = Column(Integer, primary_key=True)
    project_id = Column(Integer, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False, index=True)
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    recipient_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(100), default="", nullable=False)
    message = Column(Text, default="", nullable=False)
    status = Column(String(20), default="Pending", nullable=False)  # Pending|Accepted|Declined
    created_at = Column(DateTime(timezone=True), default=_now, nullable=False)


# ---------------------------------------------------------------- social

class Exchange(Base):
    __tablename__ = "exchanges"

    id = Column(Integer, primary_key=True)
    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    kind = Column(String(20), nullable=False)  # Offering | Requesting
    skill = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    availability = Column(String(100), default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=_now, nullable=False)


class Connection(Base):
    __tablename__ = "connections"
    __table_args__ = (UniqueConstraint("exchange_id", "sender_id", name="uq_connection"),)

    id = Column(Integer, primary_key=True)
    exchange_id = Column(Integer, ForeignKey("exchanges.id", ondelete="CASCADE"), nullable=False, index=True)
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    recipient_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    message = Column(Text, default="", nullable=False)
    status = Column(String(20), default="Pending", nullable=False)  # Pending|Accepted|Declined
    created_at = Column(DateTime(timezone=True), default=_now, nullable=False)


class Workshop(Base):
    __tablename__ = "workshops"

    id = Column(Integer, primary_key=True)
    organizer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    date = Column(String(10), nullable=False)
    location = Column(String(500), default="", nullable=False)
    description = Column(Text, default="", nullable=False)
    status = Column(String(20), default="Upcoming", nullable=False)  # Upcoming|Completed|Cancelled
    created_at = Column(DateTime(timezone=True), default=_now, nullable=False)

    skills = relationship("Skill", secondary=workshop_skills, lazy="selectin")


class Registration(Base):
    __tablename__ = "registrations"

    workshop_id = Column(Integer, ForeignKey("workshops.id", ondelete="CASCADE"), primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    status = Column(String(20), default="Registered", nullable=False)  # Registered|Attended


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    text = Column(Text, nullable=False)
    path = Column(String(300), default="", nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=_now, nullable=False)


class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True)
    reporter_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    entity_type = Column(String(40), nullable=False)
    entity_id = Column(Integer, nullable=False)
    reason = Column(Text, nullable=False)
    status = Column(String(20), default="Open", nullable=False)  # Open|Resolved
    moderation_hidden = Column(Boolean, default=False, nullable=False)
    moderation_reason = Column(String(500), default="", nullable=False)
    created_at = Column(DateTime(timezone=True), default=_now, nullable=False)


class GitHubRepo(Base):
    """24-hour cache of public repo metadata for post link previews."""

    __tablename__ = "github_repos"

    owner = Column(String(100), primary_key=True)
    repo = Column(String(200), primary_key=True)
    full_name = Column(String(300), default="", nullable=False)
    description = Column(Text, default="", nullable=False)
    language = Column(String(100), default="", nullable=False)
    topics = Column(JSON, default=list, nullable=False)
    stars = Column(Integer, default=0, nullable=False)
    forks = Column(Integer, default=0, nullable=False)
    html_url = Column(String(500), default="", nullable=False)
    readme = Column(Text, default="", nullable=False)
    state = Column(String(20), default="ok", nullable=False)  # ok|not_found|rate_limited|unreachable|error
    fetched_at = Column(DateTime(timezone=True), default=_now, onupdate=_now, nullable=False)
