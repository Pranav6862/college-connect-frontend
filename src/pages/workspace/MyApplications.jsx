import React from "react";
import { Link } from "react-router-dom";
import useQueryState from "../../hooks/useQueryState";
import { Heading, Empty, StatusPill, CountBadge } from "../../components/UI";
import { Button } from "../../components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../../components/ui/tabs";

export default function MyApplications({ data, update, notify, pending = false, role }) {
  const applications = data.remote
    ? data.applications.filter((a) => a.studentId === data.user.id)
    : data.applications;
  const [tabKey, setTabKey] = useQueryState("tab", "applications");
  // Radix derives element ids from `value`, so values must be ids (no spaces).
  const active = tabKey === "invitations" ? "invitations" : "applications";
  const tab = active === "invitations" ? "Invitations" : "Applications";
  return (
    <>
      <Heading title="Applications & Invitations" />
      <Tabs value={active} onValueChange={setTabKey}>
        <TabsList>
          {[
            { value: "applications", label: "Applications" },
            { value: "invitations", label: "Invitations" },
          ].map((x) => (
            <TabsTrigger
              key={x.value}
              value={x.value}
            >
              {x.label}{" "}
              <CountBadge>
                {(x.value === "applications" ? applications : data.invitations).length}
              </CountBadge>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={active}>
      {tab === "Applications"
        ? applications.map((a) => (
            <div className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] application-card flex items-center gap-[20px] !transition-[border-color] !duration-[180ms] !ease-[ease]" key={a.id}>
              <div>
                <h2>
                  <Link to={`/projects/${a.projectId}`}>{a.title}</Link>
                </h2>
                <p>
                  {a.role} · Applied {a.date}
                </p>
              </div>
              <StatusPill tone={a.status === "Under review" ? "warn" : "success"}>
                {a.status}
              </StatusPill>
              {role === "student" && a.status === "Under review" && (
                <Button
                   variant="secondary"
                  disabled={pending}
                  onClick={() => {
                    update(
                      "applications",
                      data.applications.map((x) =>
                        x.id === a.id ? { ...x, status: "Withdrawn" } : x,
                      ),
                    );
                    notify("Application withdrawn");
                  }}
                >
                  Withdraw
                </Button>
              )}
            </div>
          ))
        : data.invitations.map((a) => (
            <div className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] application-card flex items-center gap-[20px] !transition-[border-color] !duration-[180ms] !ease-[ease]" key={a.id}>
              <div>
                <h2>{a.title}</h2>
                <p>
                  {a.from} · {a.role}
                </p>
              </div>
              <StatusPill>{a.status}</StatusPill>
              {role === "student" && a.status === "Pending" && (
                <div className="button-row flex gap-2 items-center">
                  <Button
                     variant="secondary"
                    disabled={pending}
                    onClick={() => {
                      update(
                        "invitations",
                        data.invitations.map((x) =>
                          x.id === a.id ? { ...x, status: "Declined" } : x,
                        ),
                      );
                      notify("Invitation declined");
                    }}
                  >
                    Decline
                  </Button>
                  <Button
                    
                    disabled={pending}
                    onClick={() => {
                      update(
                        "invitations",
                        data.invitations.map((x) =>
                          x.id === a.id ? { ...x, status: "Accepted" } : x,
                        ),
                      );
                      update("teams", [
                        ...data.teams,
                        {
                          id: Date.now(),
                          title: a.title,
                          role: a.role,
                          members: [data.profile.name, a.from],
                          activity: "You joined the team",
                          date: "Just now",
                          status: "In progress",
                          category: "Sustainability",
                          contribution: "",
                        },
                      ]);
                      notify("Invitation accepted. Team added to My Teams.");
                    }}
                  >
                    Accept invitation
                  </Button>
                </div>
              )}
            </div>
          ))}
      {!(tab === "Applications" ? applications : data.invitations).length && (
        <Empty title={`No ${tab.toLowerCase()} yet`} />
      )}
        </TabsContent>
      </Tabs>
    </>
  );
}
