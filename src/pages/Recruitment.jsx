import ApplicantReview from "../components/ApplicantReview";
import React, { useState } from "react";
import ConfirmationDialog from "../components/ConfirmationDialog";
import { remove } from "../services/api";
import { Link, useLocation } from "react-router-dom";
import { Plus, Users, ArrowRight } from "lucide-react";
import { Heading, Tags, Empty, Avatar, StatusPill, CountBadge, Eyebrow } from "../components/UI";
import useQueryState from "../hooks/useQueryState";
import { allPeople } from "../services/workspaceCatalog";
import { Button } from "../components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
export default function Recruitment({
  data,
  open,
  update,
  notify,
  pending = false,
}) {
  // Project removal. The server only allows an owner to withdraw a project that
  // nobody has joined; an administrator can withdraw any project in the college.
  const [removing, setRemoving] = useState(null);

  const people = allPeople(data);
  // Locally the shared demo workspace also holds the faculty persona's
  // posted requirement; "My Requirements" lists only this student's own.
  // Connected mode returns only the signed-in user's projects already.
  const myRequirements = data.remote
    ? data.requirements
    : data.requirements.filter((r) => r.owner === data.profile.name);
  const location = useLocation();
  const [tabKey, setTabKey] = useQueryState("tab", "requirements");
  // Radix derives element ids from `value`, so values must be ids (no spaces).
  const active = tabKey === "sent" ? "sent" : "requirements";
  const tab = active === "sent" ? "Sent Invitations" : "My Requirements";
  return (
    <>
      <Heading title="Project Recruitment" description="Review applicants and find recommended teammates for your projects.">
        <Button  onClick={() => open("requirement")}>
          <Plus size={16} />
          Post a Project Requirement
        </Button>
      </Heading>
      <Tabs value={active} onValueChange={setTabKey}>
        <TabsList>
          {[
            { value: "requirements", label: "My Requirements" },
            { value: "sent", label: "Sent Invitations" },
          ].map((t) => (
            <TabsTrigger
              key={t.value}
              value={t.value}
            >
              {t.label}
              <CountBadge>
                {t.value === "requirements"
                  ? myRequirements.length
                  : (data.sentInvitations || []).length}
              </CountBadge>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={active}>
      {data.remote && tab === "My Requirements" && (
        <ApplicantReview
          data={data}
          update={update}
          notify={notify}
          pending={pending}
        />
      )}
      {tab === "My Requirements" ? (
        myRequirements.length ? (
          myRequirements.map((p) => (
            <article className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] recruitment-card" key={p.id}>
              <div className="section-heading flex items-center justify-between gap-[12px] mb-[20px]">
                <div>
                  <Eyebrow>{p.category}</Eyebrow>
                  <h2>
                    <Link
                      to={`/projects/${p.id}?context=recruitment`}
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
                <Button asChild><Link to={`/projects/${p.id}?context=recruitment#recommended-members`} state={{ from: location.pathname + location.search }}>
                  <Users size={16} />
                  View Recommended Members
                </Link></Button>
                <Button asChild variant="secondary"><Link to={`/projects/${p.id}?context=recruitment`} state={{ from: location.pathname + location.search }}>
                  View requirement
                </Link></Button>
                {p.status !== "Completed" && (
                  <Button
                     variant="secondary"
                    onClick={() => open("requirement", p)}
                  >
                    Edit requirement
                  </Button>
                )}
                {p.status !== "Completed" && (
                  <button  className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" onClick={() => setRemoving(p)}>
                    Remove project
                  </button>
                )}
                <button
                   className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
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
          ))
        ) : (
          <Empty title="No project requirements yet">
            <p>Recruitment is separate from personal posts.</p>
            <Button  onClick={() => open("requirement")}>
              <Plus size={16} />
              Post a Project Requirement
            </Button>
          </Empty>
        )
      ) : (data.sentInvitations || []).length ? (
        (data.sentInvitations || []).map((i) => {
          const person = people.find((p) => p.id === i.personId);
          return (
            <article className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] application-card flex items-center gap-[20px] !transition-[border-color] !duration-[180ms] !ease-[ease]" key={i.id}>
              <Avatar name={person?.initials || "?"} color={person?.color} />
              <div>
                <h2>{person?.name || "Student"}</h2>
                <p>
                  {i.projectTitle} · {i.role}
                </p>
                <p>{i.message}</p>
              </div>
              <StatusPill>
                {i.status === "Sent"
                  ? data.remote
                    ? "Pending"
                    : "Saved locally"
                  : i.status}
              </StatusPill>
              {i.status === "Sent" && (
                <Button
                   variant="secondary"
                  onClick={() => {
                    update(
                      "sentInvitations",
                      data.sentInvitations.map((x) =>
                        x.id === i.id ? { ...x, status: "Withdrawn" } : x,
                      ),
                    );
                    notify("Invitation withdrawn");
                  }}
                >
                  Withdraw
                </Button>
              )}
            </article>
          );
        })
      ) : (
        <Empty title="No sent invitations">
          <Link className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" to="/teammates">
            Find Teammates <ArrowRight size={15} />
          </Link>
        </Empty>
      )}
        </TabsContent>
      </Tabs>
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
