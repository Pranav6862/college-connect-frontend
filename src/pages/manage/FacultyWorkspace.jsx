import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, ArrowRight } from "lucide-react";
import { allProjects, allPeople } from "../../services/workspaceCatalog";
import ApplicantReview from "../../components/ApplicantReview";
import { Heading, ProjectCard, StatusPill } from "../../components/UI";
import { Button } from "../../components/ui/button";

export default function FacultyWorkspace({ data, open, update, notify, view, pending = false }) {
  const people = allPeople(data),
    projects = allProjects(data);
  const [decisions, setDecisions] = useState(() =>
    JSON.parse(localStorage.getItem("cc-decisions") || "{}"),
  );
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
            {people.slice(0, 3).map((p) => (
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
      ) : (
        <div className="explore-grid grid grid-cols-[repeat(3,minmax(0,1fr))] gap-[16px] items-stretch">
          {(data.remote
            ? data.requirements
            : [projects[0], ...data.requirements]
          ).map((p) => (
            <div key={p.id}>
              <ProjectCard project={p} />
              <div className="flex items-center justify-between gap-3 mt-[14px]">
                <Link className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" to="/faculty/applicants">
                  Review applicants <ArrowRight size={15} />
                </Link>
                {p.status !== "Completed" && (
                  <Button
                     variant="secondary"
                    onClick={() => open("requirement", p)}
                  >
                    Edit requirement
                  </Button>
                )}
                {data.requirements.some((x) => x.id === p.id) && (
                  <button
                     className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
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
                      notify("Recruitment status updated");
                    }}
                  >
                    {p.status === "Recruiting"
                      ? "Close recruitment"
                      : "Reopen recruitment"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
