import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Search, Clock } from "lucide-react";
import useQueryState from "../../hooks/useQueryState";
import { availablePeople } from "../../services/workspaceCatalog";
import { getMemberSuggestions } from "../../services/memberMatching";
import {
  Heading,
  Avatar,
  Tags,
  Empty,
  StatusPill,
} from "../../components/UI";
import { Button } from "../../components/ui/button";
import { Input } from "@/components/ui/input";

export default function Teammates({ data, open }) {
  const people = availablePeople(data).filter(
    (p) => !data.remote || p.id !== data.user.id,
  );
  const location = useLocation();
  const [q, setQ] = useQueryState("q", "");
  const [role, setRole] = useQueryState("role", "All roles");
  const [availability, setAvailability] = useQueryState(
    "availability",
    "Any availability",
  );
  const [projectId, setProjectId] = useQueryState("project", "");
  const result = people.filter(
    (p) =>
      (p.name + " " + p.skills.join(" ") + " " + p.interests)
        .toLowerCase()
        .includes(q.toLowerCase()) &&
      (role === "All roles" || p.role === role) &&
      (availability === "Any availability" || p.availability === availability),
  );
  // Locally the demo workspace also holds the faculty persona's posted
  // requirement; teammate suggestions are for this student's own projects.
  const requirements = data.remote
    ? data.requirements || []
    : (data.requirements || []).filter(
        (r) => r.owner === data.profile.name,
      );
  const selectedProject =
    requirements.find((r) => String(r.id) === projectId) || null;
  const suggestions = selectedProject
    ? getMemberSuggestions(selectedProject, data, people).members
    : [];
  const suggestionById = new Map(suggestions.map((m) => [m.personId, m]));
  const rankById = new Map(suggestions.map((m, i) => [m.personId, i]));
  const ordered = selectedProject
    ? [...result].sort((a, b) => {
        const ra = rankById.has(a.id) ? rankById.get(a.id) : Infinity;
        const rb = rankById.has(b.id) ? rankById.get(b.id) : Infinity;
        return ra - rb;
      })
    : result;
  return (
    <>
      <Heading title="Find Teammates" description="Search students by name, skill, or interest to find your next teammate." />
      {!requirements.length && (
        <p className="text-[14px] text-muted-foreground leading-[1.6] m-[0_0_20px]">
          <button
            type="button"
            className="text-brand font-semibold hover:underline"
            onClick={() => open("requirement")}
          >
            Post a project requirement
          </button>{" "}
          to get project-specific teammate recommendations.
        </p>
      )}
      <div className="rounded-[16px] border border-line bg-white p-[20px] mb-[24px]">
        {requirements.length > 0 && (
          <div className="flex flex-wrap items-center gap-[10px] mb-[14px]">
            <label htmlFor="teammate-project" className="text-[14px] font-medium">
              Recommendations for
            </label>
            <select
              id="teammate-project"
              aria-label="Project for recommendations"
              value={selectedProject ? String(selectedProject.id) : ""}
              onChange={(e) => setProjectId(e.target.value)}
            >
              <option value="">All students</option>
              {requirements.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="flex items-center gap-[10px] rounded-[8px] border border-line pl-[14px] text-[#6c7868] focus-within:outline-2 focus-within:outline-solid focus-within:outline-[var(--ring)] focus-within:outline-offset-2">
          <Search size={18} />
          <Input
            aria-label="Search teammates" className="flex-1 border-0 bg-transparent text-[15px]"
            placeholder="Search names, skills, or interests"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="filter-row flex flex-wrap items-center gap-[10px] max-[700px]:gap-[8px] mt-[16px]">
          <select
            aria-label="Preferred role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          >
            {[
              ...new Set([
                "All roles",
                ...people.map((p) => p.role).filter(Boolean),
              ]),
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="Availability"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
          >
            {[
              ...new Set([
                "Any availability",
                ...people.map((p) => p.availability).filter(Boolean),
              ]),
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="results-line flex items-center justify-between mt-[20px] mb-[18px] text-[14px] text-[#5d7053] max-[700px]:gap-[10px]">
        <span>
          {result.length} students
          {selectedProject && suggestionById.size > 0 && (
            <> · ranked for “{selectedProject.title}”</>
          )}
          {selectedProject && suggestionById.size === 0 && (
            <> · no strong matches for “{selectedProject.title}” yet — showing all students</>
          )}
        </span>
      </div>
      <div className="people-grid grid grid-cols-2 gap-5">
        {ordered.map((p) => (
          <article className="panel rounded-[12px] border border-line bg-white mb-[28px] p-[24px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] person-card" key={p.id}>
            <Avatar name={p.initials} color={p.color} />
            <h2>
              <Link
                to={`/people/${p.id}`}
                state={{ from: location.pathname + location.search }}
              >
                {p.name}
              </Link>{" "}
              {suggestionById.get(p.id) && (
                <StatusPill>Recommended</StatusPill>
              )}
            </h2>
            <p>{p.course}</p>
            <strong>{p.role}</strong>
            <Tags items={p.skills} />
            {suggestionById.get(p.id) && (
              <p className="text-[13px] leading-[1.6] text-muted-foreground">
                {suggestionById.get(p.id).reasons[0]}
              </p>
            )}
            <p>{p.interests}</p>
            <div className="person-facts border-t border-line pt-[15px] flex justify-between gap-[10px] text-[13px] text-muted-foreground m-[20px_0]">
              <span>
                <Clock size={15} />
                {p.availability}
              </span>
              <span>{p.experience}</span>
            </div>
            <div className="button-row flex gap-2 items-center">
              <Button asChild variant="secondary"><Link to={`/people/${p.id}`} state={{ from: location.pathname + location.search }}>
                View profile
              </Link></Button>
              <Button
                onClick={() =>
                  open(
                    "invite",
                    suggestionById.get(p.id)
                      ? {
                          ...p,
                          project: selectedProject,
                          role: suggestionById.get(p.id).role,
                        }
                      : p,
                  )
                }
              >
                Invite to team
              </Button>
            </div>
          </article>
        ))}
      </div>
      {!result.length && <Empty title="No matching students" />}
    </>
  );
}
