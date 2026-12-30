import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Plus, ArrowRight, Users } from "lucide-react";
import { allProjects, allPeople } from "../../services/workspaceCatalog";
import { getMemberSuggestions } from "../../services/memberMatching";
import { remove } from "../../services/api";
import ApplicantReview from "../../components/ApplicantReview";
import ConfirmationDialog from "../../components/ConfirmationDialog";
import { Heading, ProjectCard, StatusPill, Empty } from "../../components/UI";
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
        <div className="explore-grid grid grid-cols-[repeat(3,minmax(0,1fr))] gap-[16px] items-stretch">
          {listedRequirements.map((p) => (
            <div className="flex flex-col gap-[14px]" key={p.id}>
              <div className="flex-1 [&>*]:h-full">
                <ProjectCard project={p} />
              </div>
              <div className="flex flex-col gap-[8px]">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                <Link className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" to="/faculty/applicants">
                  Review applicants <ArrowRight size={15} />
                </Link>
                {p.status !== "Completed" && (
                  <Button
                     variant="secondary"
                     className="shrink-0"
                    onClick={() => open("requirement", p)}
                  >
                    Edit requirement
                  </Button>
                )}
              </div>
              {/* Owner actions for projects posted from this workspace,
                  mirroring the student Recruitment page: same primary /
                  secondary buttons there, same text links for Close and
                  Remove here. Faculty cards are narrower than the
                  full-width student card, so the two buttons stack on
                  their own fixed-height rows instead of wrapping — card
                  heights and action alignment stay equal across the row. */}
              <div className="flex h-[42px] items-center">
                {data.requirements.some((x) => x.id === p.id) && (
                  <Button asChild>
                    <Link
                      to={`/projects/${p.id}?context=faculty#recommended-members`}
                      state={{ from: location.pathname + location.search }}
                    >
                      <Users size={16} />
                      View Recommended Members
                    </Link>
                  </Button>
                )}
              </div>
              <div className="flex h-[42px] items-center">
                {data.requirements.some((x) => x.id === p.id) && (
                  <Button asChild variant="secondary">
                    <Link
                      to={`/projects/${p.id}?context=faculty`}
                      state={{ from: location.pathname + location.search }}
                    >
                      View requirement
                    </Link>
                  </Button>
                )}
              </div>
              <div className="flex h-[24px] items-center justify-between gap-x-3">
                {data.requirements.some((x) => x.id === p.id) && (
                  <>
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
                    {p.status !== "Completed" && (
                      <button
                         className="text-link inline-flex items-center gap-[8px] whitespace-nowrap p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
                        onClick={() => setRemoving(p)}
                      >
                        Remove project
                      </button>
                    )}
                  </>
                )}
              </div>
              </div>
            </div>
          ))}
        </div>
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
