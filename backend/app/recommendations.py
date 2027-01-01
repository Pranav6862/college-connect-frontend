"""Transparent hybrid compatibility scoring.

Produces exactly the payload the frontend's ``LiveRecommendations``
renders: a 0-1 ``score``, per-factor ``components`` (0-1), the
``weights`` actually used (missing factors omitted, the rest
rescaled to sum to 1), ``factorTotal``, plain-language
``reasons``/``limitations``, and the activity posts the match
rests on (``sourcePostIds``).

Factors and base weights (the documented hybrid): semantic
relevance 0.35, self-declared skill alignment 0.30, preferred
role 0.15, weekly availability 0.05, relevant activity/experience
0.15. This dependency-light implementation computes semantic
relevance as a token cosine over profile/project text; the
production backend swaps that one factor for MiniLM embeddings +
KeyBERT behind the same interface (see FRONTEND_TECH_STACK.md) —
the response contract does not change.

Hard rule (both modes): at least one required skill must overlap
the candidate's declared or post-evidenced skills. Role/interest
fit only ranks candidates who already qualify on skills.
"""
import math
import re

from sqlalchemy.orm import Session

from . import models
from .serializers import skill_key, skill_names

BASE_WEIGHTS = {
    "semantic": 0.35,
    "skills": 0.30,
    "role": 0.15,
    "availability": 0.05,
    "experience": 0.15,
}
FACTOR_TOTAL = 5

_STOP = set(
    "the a an and or of to in for with on at by from is are be will our we you your this that into using use used build building project projects".split()
)


def _tokens(*texts):
    out = []
    for text in texts:
        for tok in re.findall(r"[a-z0-9]+", str(text or "").lower()):
            if tok not in _STOP and len(tok) > 2:
                out.append(tok)
    return out


def _cosine(a_tokens, b_tokens):
    if not a_tokens or not b_tokens:
        return 0.0
    from collections import Counter

    ca, cb = Counter(a_tokens), Counter(b_tokens)
    dot = sum(ca[t] * cb[t] for t in ca.keys() & cb.keys())
    denom = math.sqrt(sum(v * v for v in ca.values())) * math.sqrt(
        sum(v * v for v in cb.values())
    )
    return dot / denom if denom else 0.0


def _norm_text(s):
    return re.sub(r"[^a-z0-9 ]", " ", str(s or "").lower()).strip()


def _role_matches(candidate_role: str, open_roles) -> str | None:
    cand = _norm_text(candidate_role).replace("front end", "frontend").replace("back end", "backend")
    if not cand:
        return None
    for role in open_roles:
        r = _norm_text(role).replace("front end", "frontend").replace("back end", "backend")
        if r and (r in cand or cand in r):
            return role
    return None


class Candidate:
    """Precomputed per-student evidence, built once per request."""

    def __init__(self, db: Session, user):
        self.user = user
        profile = user.profile
        self.profile = profile
        declared = skill_names(profile.skills) if profile else []
        posts = (
            db.query(models.Post)
            .filter(models.Post.author_id == user.id, models.Post.recommendation_use.is_(True))
            .all()
        )
        self.posts = posts
        evidenced = []
        for post in posts:
            evidenced.extend(skill_names(post.skills))
        self.declared = declared
        # Union by normalized key; keep first display spelling.
        self.skill_names = []
        seen = set()
        for name in declared + evidenced:
            key = skill_key(name)
            if key not in seen:
                seen.add(key)
                self.skill_names.append(name)
        self.skill_keys = {skill_key(n) for n in self.skill_names}
        self.memberships = (
            db.query(models.TeamMember).filter_by(user_id=user.id).count()
        )
        self.text = _tokens(
            " ".join(self.skill_names),
            profile.interests if profile else "",
            profile.role if profile else "",
            profile.bio if profile else "",
        )


def _score_candidate(cand: Candidate, project, required_names, role_names):
    """Return a match dict or None when no required skill overlaps."""
    required_keys = {skill_key(n) for n in required_names}
    matched = [n for n in cand.skill_names if skill_key(n) in required_keys]
    if not matched or not required_keys:
        return None

    profile = cand.profile
    components = {}

    project_text = _tokens(
        project.title, project.summary, " ".join(required_names), " ".join(role_names)
    )
    components["semantic"] = round(_cosine(cand.text, project_text), 4)
    components["skills"] = round(len(matched) / len(required_keys), 4)

    matched_role = _role_matches(profile.role if profile else "", role_names)
    if profile and profile.role:
        components["role"] = 1.0 if matched_role else 0.0

    if profile and profile.availability and project.availability:
        shared = set(_tokens(profile.availability)) & set(_tokens(project.availability))
        components["availability"] = 1.0 if shared else 0.5

    source_posts = [
        p for p in cand.posts
        if required_keys & {skill_key(n) for n in skill_names(p.skills)}
    ]
    evidence_count = len(source_posts) + cand.memberships
    if evidence_count:
        components["experience"] = round(min(1.0, evidence_count / 3), 4)

    weights = {
        k: BASE_WEIGHTS[k] for k in components if k in BASE_WEIGHTS
    }
    total = sum(weights.values()) or 1.0
    weights = {k: round(v / total, 4) for k, v in weights.items()}
    score = round(sum(components[k] * weights[k] for k in weights), 4)

    reasons = [
        f"{', '.join(matched)} listed on their profile "
        f"{'matches' if len(matched) == 1 else 'match'} this requirement's skills."
    ]
    if matched_role:
        reasons.append(f"Their preferred role ({profile.role}) matches the {matched_role} opening.")
    limitations = []
    for factor, message in {
        "role": "No preferred role listed.",
        "availability": "Weekly availability not stated by both sides.",
        "experience": "No relevant activity or participation recorded yet.",
    }.items():
        if factor not in components:
            limitations.append(message)
    if not source_posts and cand.memberships == 0:
        limitations.append("Match rests on declared skills only, without activity evidence.")

    return {
        "role": matched_role or (profile.role if profile and profile.role else "Team member"),
        "score": score,
        "components": components,
        "weights": weights,
        "factorTotal": FACTOR_TOTAL,
        "reasons": reasons,
        "limitations": limitations,
        "sourcePostIds": [p.id for p in source_posts],
    }


def _best_role_requirements(db: Session, project, cand: Candidate):
    """Pick the open role whose required skills overlap most."""
    best_names, best_role = skill_names(project.skills), None
    best_hits = -1
    for role in project.roles:
        req = skill_names(role.required)
        hits = len({skill_key(n) for n in req} & cand.skill_keys)
        if hits > best_hits:
            best_hits, best_names, best_role = hits, req, role.name
    return best_names, best_role


def recommended_members(db: Session, project, owner):
    member_ids = {m.user_id for m in project.members}
    invited_ids = {
        i.recipient_id
        for i in db.query(models.Invitation).filter_by(project_id=project.id).all()
    }
    applied_ids = {
        a.student_id
        for a in db.query(models.Application).filter_by(project_id=project.id).all()
    }
    excluded = {owner.id, project.owner_id} | member_ids | invited_ids | applied_ids
    role_names = [r.name for r in project.roles]
    out = []
    students = db.query(models.User).filter(models.User.role == "student").all()
    for student in students:
        if student.id in excluded:
            continue
        cand = Candidate(db, student)
        required, _ = _best_role_requirements(db, project, cand)
        match = _score_candidate(cand, project, required, role_names)
        if match:
            match["student_id"] = student.id
            out.append(match)
    out.sort(key=lambda m: (-m["score"], m["student_id"]))
    return out[:12]


def recommended_projects(db: Session, user):
    cand = Candidate(db, user)
    member_project_ids = {
        m.project_id for m in db.query(models.TeamMember).filter_by(user_id=user.id).all()
    }
    applied_ids = {
        a.project_id for a in db.query(models.Application).filter_by(student_id=user.id).all()
    }
    invited_ids = {
        i.project_id for i in db.query(models.Invitation).filter_by(recipient_id=user.id).all()
    }
    out = []
    projects = (
        db.query(models.Project)
        .filter(models.Project.owner_id != user.id, models.Project.status == "Recruiting")
        .all()
    )
    for project in projects:
        if project.id in member_project_ids | applied_ids | invited_ids:
            continue
        if len(project.members) + 1 >= project.capacity:
            continue
        role_names = [r.name for r in project.roles]
        required, _ = _best_role_requirements(db, project, cand)
        match = _score_candidate(cand, project, required, role_names)
        if match:
            match["project_id"] = project.id
            out.append(match)
    out.sort(key=lambda m: (-m["score"], m["project_id"]))
    return out[:12]
