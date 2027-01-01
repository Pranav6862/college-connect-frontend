"""Request/response contracts.

Request models mirror the strictness of the production backend:
unknown fields are rejected (``extra="forbid"``), strings are
stripped, and lengths are bounded server-side. The one deliberate
extension over the older backend is ``github_showcase_repos`` on
the profile (migration 005): owner-chosen repository *names*
only, max 3, validated as repo names and de-duplicated.
"""
import re
from datetime import date
from typing import Annotated, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

Skill = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
RepoName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Link(Input):
    label: Annotated[str, StringConstraints(strip_whitespace=True, max_length=40)] = ""
    url: str = Field(default="", max_length=300)


class ProfileIn(Input):
    name: str = Field(min_length=2, max_length=100)
    course: str = ""
    year: str = ""
    skills: list[Skill] = Field(default_factory=list, max_length=100)
    interests: str = ""
    role: str = ""
    availability: str = ""
    bio: str = Field(default="", max_length=2000)
    portfolio: str = Field(default="", max_length=2000)
    links: list[Link] = Field(default_factory=list, max_length=10)
    open_to_projects: bool = True
    # Owner-chosen GitHub showcase repositories (names only).
    # null/omitted = first-3-most-recent default on the profile.
    github_showcase_repos: Optional[list[RepoName]] = Field(default=None, max_length=3)

    @field_validator("github_showcase_repos")
    @classmethod
    def _valid_showcase(cls, value):
        if not value:
            return None
        seen, out = set(), []
        for name in value:
            if not re.fullmatch(r"[A-Za-z0-9._-]+", name):
                raise ValueError("Showcase entries must be repository names")
            key = name.lower()
            if key not in seen:
                seen.add(key)
                out.append(name)
        return out or None


class PostIn(Input):
    title: str = Field(min_length=1, max_length=160)
    description: str = Field(min_length=1, max_length=10000)
    category: str = Field(min_length=1, max_length=80)
    skills: list[Skill] = Field(default_factory=list, max_length=50)
    intent: Literal["activity", "learning", "teaching", "want-to-learn"] = "activity"
    recommendation_use: bool = True
    visibility: Literal["campus", "private"] = "campus"
    url: str = Field(default="", max_length=2000)
    date: str = ""

    @field_validator("date")
    @classmethod
    def valid_date(cls, value):
        if value:
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
                raise ValueError("Date must use YYYY-MM-DD")
            date.fromisoformat(value)
        return value

    featured: bool = False
    # Free string (not an enum) so older client values such as
    # "Published" never 422; normalized below.
    status: str = Field(default="In progress", max_length=40)

    @field_validator("status", mode="before")
    @classmethod
    def _status_default(cls, value):
        return value if isinstance(value, str) and value.strip() else "In progress"


class RoleIn(Input):
    name: str = Field(min_length=1, max_length=100)
    required_skills: list[Skill] = Field(default_factory=list, max_length=50)
    desired_skills: list[Skill] = Field(default_factory=list, max_length=50)
    vacancies: int = Field(default=1, ge=1, le=30)


class ProjectIn(Input):
    title: str = Field(min_length=1, max_length=160)
    summary: str = Field(min_length=1, max_length=10000)
    category: str = Field(min_length=1, max_length=80)
    skills: list[Skill] = Field(default_factory=list, max_length=100)
    capacity: int = Field(ge=2, le=30)
    roles: list[RoleIn] = Field(min_length=1, max_length=20)
    availability: str = ""
    level: str = "Beginners welcome"
    url: str = Field(default="", max_length=300)


class StatusIn(Input):
    status: str = Field(min_length=1, max_length=40)


class FeaturedIn(Input):
    featured: bool


class ApplicationIn(Input):
    role: str = Field(min_length=1, max_length=100)
    note: str = Field(min_length=1, max_length=2000)


class InvitationIn(Input):
    recipient_id: int = Field(ge=1)
    role: str = Field(default="", max_length=100)
    message: str = Field(default="", max_length=2000)


class MessageIn(Input):
    message: str = Field(min_length=1, max_length=2000)


class CompletionIn(Input):
    completed_on: str = ""

    @field_validator("completed_on")
    @classmethod
    def valid_completed_on(cls, value):
        if value:
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
                raise ValueError("completed_on must use YYYY-MM-DD")
            date.fromisoformat(value)
        return value

    members: list["CompletionMember"] = Field(default_factory=list, max_length=30)


class CompletionMember(Input):
    user_id: int = Field(ge=1)
    role: str = Field(default="", max_length=100)
    contribution: str = Field(default="", max_length=3000)


class ExchangeIn(Input):
    kind: Literal["Offering", "Requesting"]
    skill: str = Field(min_length=1, max_length=100)
    description: str = Field(min_length=1, max_length=2000)
    availability: str = Field(default="", max_length=100)


class ConnectionIn(Input):
    message: str = Field(default="", max_length=2000)


class WorkshopIn(Input):
    title: str = Field(min_length=1, max_length=160)
    date: str

    @field_validator("date")
    @classmethod
    def valid_date(cls, value):
        if value:
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", value):
                raise ValueError("Date must use YYYY-MM-DD")
            date.fromisoformat(value)
        return value

    skills: list[Skill] = Field(default_factory=list, max_length=50)
    location: str = Field(default="", max_length=500)
    description: str = Field(default="", max_length=5000)


class ReviewIn(Input):
    skill: str = Field(min_length=1, max_length=100)
    revision: str = Field(default="", max_length=64)
    status: Literal["Accepted", "Dismissed"]
    destination: Literal["learning", "teaching", "interest"] = "learning"
    reviewed_skill: str = Field(default="", max_length=100)


class ModerationIn(Input):
    action: Literal["hide", "restore"]
    reason: str = Field(default="", max_length=500)


class RolePatchIn(Input):
    status: Literal["student", "faculty", "admin"]


class GitHubPreviewIn(Input):
    url: str = Field(min_length=1, max_length=500)


class RegisterIn(Input):
    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=8, max_length=200)
    name: str = Field(min_length=2, max_length=100)


class LoginIn(Input):
    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=1, max_length=200)
