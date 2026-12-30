import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Plus, ArrowRight, Users } from "lucide-react";
import { allProjects, allPeople } from "../../services/workspaceCatalog";
import { getMemberSuggestions } from "../../services/memberMatching";
import { remove } from "../../services/api";
import ApplicantReview from "../../components/ApplicantReview";
import ConfirmationDialog from "../../components/ConfirmationDialog";
import { Heading, StatusPill, Empty, Tags, Eyebrow } from "../../components/UI";
import { Button } from "../../components/ui/button";

export default function FacultyWorkspace({ data, open, update, notify, view, pending = false, role }) {
  const people = allPeople(data),
    projects = allProjects(data);
  const [decisions, setDecisions] = useState(() =>
    JSON.parse(localStorage.getItem("cc-decisions") || "{}"),
  );
  const location = useLocation();
  // Project removal, same owner flow as the student Recruitment page.
  const [removing, setRemoving] = useState(null);
  // The faculty grid lists workspace-posted requirements only (the
  // seeded faculty project included). The sample catalog project is
  // no longer paired into this grid: it has no owner actions, so
  // side-by-side cards never aligned and left blank reserved space.
  // It still lives in Explore Projects, and the applicants demo
  // still draws its matched students from it. Locally, the demo
  // student's own seeded requirement is excluded (it lives in the
  // student Recruitment workspace).
  const listedRequirements = data.remote
    ? data.requirements
    : data.requirements.filter(
        (r) => role !== "faculty" || r.owner !== data.profile.name,
      );
  // Local demo applicants: students matched to the sample faculty
  // project (curated suggestions), not the first catalog profiles.
  const demoApplicants = (() => {
    if (data.remote || !projects[0]) return people.slice(0, 3);
    const { members } = getMemberSuggestions(projects[0], data, people);
    const matched = members
      .map((s) => {
        const person = people.find((x) => x.id === s.personId);
        return person ? { ...person, role: s.role || person.role } : null;
      })
      .filter(Boolean);
    return matched.length ? matched : people.slice(0, 3);
  })();
  function decision(id, status) {
    const next = { ...decisions, [id]: status };
    setDecisions(next);
    localStorage.setItem("cc-decisions", JSON.stringify(next));
    notify(`Applicant ${status.toLowerCase()}`);
  }
  return (
    <>
      <Heading
        description={
          view === "applicants"
            ? "Review people, skills and the roles your team needs."
            : "Manage opportunities and bring the right team together."
        }
        title={
          view === "applicants" ? "Review Applicants" : "Project Requirements"
        }
      >
        <Button  onClick={() => open("requirement")}>
          <Plus size={16} />
          Post a Project Requirement
        </Button>
      </Heading>
      <Link className="faculty-gap-link flex items-center justify-between gap-[16px] bg-surface-soft border border-line rounded-[12px] px-[20px] py-[16px] mb-[24px] !transition-[border-color,box-shadow] !duration-[180ms] !ease-[ease]" to="/faculty/skill-gaps">
        <div>
          <strong>Skill Gaps</strong>
          <span>Compare project demand with students listing each skill.</span>
        </div>
        <span>
          View demand & supply <ArrowRight size={16} />
        </span>
      </Link>
      {view === "applicants" ? (
        data.remote ? (
          <ApplicantReview
            data={data}
            update={update}
            notify={notify}
            pending={pending}
          />
        ) : (
          <div className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
            <h2>Applicants</h2>
            {demoApplicants.map((p) => (
              <div className="list-row flex items-center justify-between gap-[16px] py-[18px] px-0 border-b border-line text-[16px]" key={p.id}>
                <div>
                  <strong>{p.name}</strong>
                  <p>
                    {p.role} · {p.skills.join(", ")}
                  </p>
                </div>
                {decisions[p.id] ? (
                  <StatusPill>{decisions[p.id]}</StatusPill>
                ) : (
                  <div className="button-row flex items-center gap-[8px]">
                    <Button
                       variant="secondary"
                      onClick={() => decision(p.id, "Declined")}
                    >
                      Decline
                    </Button>
                    <Button
                      
                      onClick={() => decision(p.id, "Accepted")}
                    >
                      Accept
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : listedRequirements.length ? (
        <>
          {/* Same design as the student Project Recruitment list:
              full-width cards, title/summary/skills/open roles, then
              one action row (primary/secondary buttons, text links). */}
          {listedRequirements.map((p) => (
            <article className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] recruitment-card" key={p.id}>
              <div className="section-heading flex items-center justify-between gap-[12px] mb-[20px]">
                <div>
                  <Eyebrow>{p.category}</Eyebrow>
                  <h2>
                    <Link
                      to={`/projects/${p.id}?context=faculty`}
                      state={{ from: location.pathname + location.search }}
                    >
                      {p.title}
                    </Link>
                  </h2>
                </div>
                <StatusPill>{p.status}</StatusPill>
              </div>
              <p>{p.summary}</p>
              <Tags items={p.skills} />
              <div className="recruitment-roles mt-[20px] flex flex-wrap gap-[10px] text-[14px] text-[#5d6b54]">
                <strong>Open roles</strong>
                {p.roles.join(" · ")}
                <span>
                  {p.members}/{p.size} members · {p.availability}
                </span>
              </div>
              <div className="recruitment-actions flex flex-wrap items-center gap-[12px] mt-[20px] pt-[20px] border-t border-line">
                <Button asChild>
                  <Link
                    to={`/projects/${p.id}?context=faculty#recommended-members`}
                    state={{ from: location.pathname + location.search }}
                  >
                    <Users size={16} />
                    View Recommended Members
                  </Link>
                </Button>
                <Button asChild variant="secondary">
                  <Link
                    to={`/projects/${p.id}?context=faculty`}
                    state={{ from: location.pathname + location.search }}
                  >
                    View requirement
                  </Link>
                </Button>
                {p.status !== "Completed" && (
                  <Button
                     variant="secondary"
                    onClick={() => open("requirement", p)}
                  >
                    Edit requirement
                  </Button>
                )}
                <Button asChild variant="secondary">
                  <Link to="/faculty/applicants">
                    Review applicants <ArrowRight size={15} />
                  </Link>
                </Button>
                {p.status !== "Completed" && (
                  <button
                     className="text-link inline-flex items-center gap-[8px] whitespace-nowrap p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
                    onClick={() => setRemoving(p)}
                  >
                    Remove project
                  </button>
                )}
                <button
                   className="text-link inline-flex items-center gap-[8px] whitespace-nowrap p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
                  disabled={p.status === "Completed"}
                  onClick={() => {
                    update(
                      "requirements",
                      data.requirements.map((x) =>
                        x.id === p.id
                          ? {
                              ...x,
                              status:
                                x.status === "Recruiting"
                                  ? "In progress"
                                  : "Recruiting",
                            }
                          : x,
                      ),
                    );
                    notify(
                      p.status === "Recruiting"
                        ? "Recruitment closed"
                        : "Recruitment reopened",
                    );
                  }}
                >
                  {p.status === "Recruiting"
                    ? "Close recruitment"
                    : "Reopen recruitment"}
                </button>
              </div>
            </article>
          ))}
        </>
      ) : (
        <Empty title="No project requirements yet">
          <p>Post a project requirement to recruit students for it.</p>
          <Button onClick={() => open("requirement")}>
            <Plus size={16} />
            Post a Project Requirement
          </Button>
        </Empty>
      )}
      {removing && (
        <ConfirmationDialog
          title="Remove this project?"
          confirmLabel="Remove project"
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            if (data.remote) await remove(`/projects/${removing.id}`);
            await update("requirements", (rows) =>
              (rows || []).filter((x) => x.id !== removing.id),
            );
          }}
        >
          <p>
            <strong>{removing.title}</strong> will be withdrawn from the project
            list. Applications, memberships and contributions stay in the
            database, so nothing is lost.
          </p>
          <p className="text-muted-foreground text-sm">
            A project with members can only be withdrawn by an administrator.
          </p>
        </ConfirmationDialog>
      )}
    </>
  );
}
