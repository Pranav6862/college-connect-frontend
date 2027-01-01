/**
 * memberMatching.js — local member suggestions for a project.
 *
 * Owner-only: ProjectDetail renders this section only for the project's
 * owner (see RecommendedMembers). Recommendations are calculated per
 * project — matched against that project's required skills and open
 * roles — never from a shared/category list.
 *
 * The six sample projects keep their curated per-project fixtures
 * (explicit evidence and reasons, see data/community.js). Every other
 * project (e.g. a requirement posted in this prototype) is matched
 * locally from listed profile information: a listed skill must
 * overlap the project's required skills — open-role fit and
 * interests only boost students who already qualify on skills.
 * No AI scoring.
 *
 * Exclusions (both paths): the project owner, current team members,
 * and students already invited to this project.
 *
 * Production recommendations (KeyBERT + all-MiniLM-L6-v2 embeddings +
 * cosine similarity) run on the server in
 * backend/app/recommendations.py; this module is the local fallback.
 */
import { recommendedMembers, communityPosts } from "../data/community";
import { people } from "../data/mock";

const norm = (s) =>
  ({
    js: "javascript",
    ml: "machine learning",
    ai: "artificial intelligence",
  })[String(s || "").trim().toLowerCase()] ||
  String(s || "").trim().toLowerCase();

// Compiled once per term — role fitting used to rebuild the same
// RegExp for every person × role × group on every render.
const termRegexps = new Map();
const hasTerm = (text, term) => {
  let re = termRegexps.get(term);
  if (!re) {
    re = new RegExp(
      `(^|[^a-z])${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`,
    );
    termRegexps.set(term, re);
  }
  return re.test(text);
};

// Synonym groups for open-role fit (role text vs. profile text).
const ROLE_GROUPS = [
  ["frontend", "front end"],
  ["backend", "back end"],
  ["fullstack", "full stack"],
  ["machine learning", "ml"],
  ["artificial intelligence", "ai"],
  ["iot"],
  ["data"],
  ["ui", "ux", "design"],
  ["devops"],
  ["mobile"],
  ["security"],
  ["embedded"],
];

const skillsOf = (person) =>
  Array.isArray(person.skills)
    ? person.skills
    : String(person.skills || "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);

function roleFit(person, roles, personSkills) {
  const blob = `${person.role} ${(personSkills || skillsOf(person)).join(" ")} ${person.interests || ""}`
    .toLowerCase()
    .replace(/-/g, " ");
  for (const role of roles || []) {
    const r = String(role).toLowerCase().replace(/-/g, " ");
    const hit = ROLE_GROUPS.some(
      (g) =>
        g.some((t) => hasTerm(r, t)) && g.some((t) => hasTerm(blob, t)),
    );
    if (hit) return role;
  }
  return null;
}

function projectHaystack(project) {
  return [
    project.title,
    project.category,
    ...(project.skills || []),
    ...(project.roles || []),
    project.summary,
  ]
    .join(" ")
    .toLowerCase();
}

function interestOverlap(person, haystack) {
  return String(person.interests || "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .some((w) => w.length > 3 && haystack.includes(w));
}

function exclusionsFor(project, data) {
  const names = new Set();
  if (project.owner) names.add(project.owner.trim().toLowerCase());
  const team = (data?.teams || []).find(
    (t) => t.projectId === project.id || t.title === project.title,
  );
  (team?.members || []).forEach((m) =>
    names.add(String(m).trim().toLowerCase()),
  );
  const invitedIds = new Set(
    (data?.sentInvitations || [])
      .filter((i) => i.projectId === project.id && i.status === "Sent")
      .map((i) => i.personId),
  );
  return (person) =>
    names.has(String(person.name || "").trim().toLowerCase()) ||
    invitedIds.has(person.id);
}

function computedSuggestions(project, isExcluded, pool, isMockPool) {
  const required = new Set((project.skills || []).map(norm));
  const haystack = projectHaystack(project);
  const scored = [];
  for (const person of pool) {
    if (isExcluded(person)) continue;
    // Parse/normalise each profile once per pass (was: skillsOf
    // ran again inside roleFit for every candidate).
    const personSkills = skillsOf(person);
    const matched = personSkills.filter((s) => required.has(norm(s)));
    const fitRole = roleFit(person, project.roles, personSkills);
    // Skills-first: role fit alone never qualifies a suggestion.
    if (!matched.length) continue;
    const interestsHit = interestOverlap(person, haystack);
    const reasons = [];
    if (matched.length)
      reasons.push(
        `${matched.join(", ")} listed on their profile ${matched.length === 1 ? "matches" : "match"} this project's required skills.`,
      );
    if (fitRole)
      reasons.push(
        person.role.toLowerCase() === fitRole.toLowerCase()
          ? "Their listed role matches one of this project's open roles."
          : `Their listed role (${person.role}) is relevant to the ${fitRole} opening.`,
      );
    if (interestsHit)
      reasons.push(`${person.interests} are their stated interests.`);
    const evidence = isMockPool
      ? communityPosts.find((p) => p.authorId === person.id)
      : undefined;
    scored.push({
      personId: person.id,
      role: fitRole || person.role,
      reasons,
      evidenceId: evidence?.id,
      score:
        matched.length * 10 + (fitRole ? 3 : 0) + (interestsHit ? 1 : 0),
    });
  }
  return scored
    .sort((a, b) => b.score - a.score || a.personId - b.personId)
    .slice(0, 3)
    .map((s) => ({
      personId: s.personId,
      role: s.role,
      reasons: s.reasons,
      evidenceId: s.evidenceId,
    }));
}

export function getMemberSuggestions(project, data, peopleList) {
  const pool = peopleList || people;
  const isMockPool = pool === people;
  const isExcluded = exclusionsFor(project, data);
  const fixtures = isMockPool ? recommendedMembers[project.id] : null;
  if (fixtures) {
    return {
      kind: "project",
      members: fixtures.filter((f) => {
        const person = people.find((p) => p.id === f.personId);
        return person && !isExcluded(person);
      }),
    };
  }
  return {
    kind: "matched",
    members: computedSuggestions(project, isExcluded, pool, isMockPool),
  };
}
