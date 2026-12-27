import React from "react";
import { Link } from "react-router-dom";
import useQueryState from "../../hooks/useQueryState";
import { Heading, Empty } from "../../components/UI";
import { Button } from "../../components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../../components/ui/tabs";

export default function MyApplications({ data, update, notify, pending = false }) {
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
        <TabsList className="tabs">
          {[
            { value: "applications", label: "Applications" },
            { value: "invitations", label: "Invitations" },
          ].map((x) => (
            <TabsTrigger
              key={x.value}
              value={x.value}
              className={x.value === active ? "active" : ""}
            >
              {x.label}{" "}
              <span className="inline-flex items-center justify-center rounded-[4px] bg-[#e7eedb] px-[6px] py-[2px] text-[10px] font-medium text-[#476437]">
                {(x.value === "applications" ? applications : data.invitations).length}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={active}>
      {tab === "Applications"
        ? applications.map((a) => (
            <div className="panel application-card" key={a.id}>
              <div>
                <h2>
                  <Link to={`/projects/${a.projectId}`}>{a.title}</Link>
                </h2>
                <p>
                  {a.role} · Applied {a.date}
                </p>
              </div>
              <span
                className={`inline-flex items-center whitespace-nowrap bg-[#eaf2df] text-[#54713e] px-[9px] py-[6px] rounded-[4px] text-[11px] ${a.status === "Under review" ? "bg-[#f4ecd8] text-[#80652f]" : ""}`}
              >
                {a.status}
              </span>
              {a.status === "Under review" && (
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
            <div className="panel application-card" key={a.id}>
              <div>
                <h2>{a.title}</h2>
                <p>
                  {a.from} · {a.role}
                </p>
              </div>
              <span className="inline-flex items-center whitespace-nowrap bg-[#eaf2df] text-[#54713e] px-[9px] py-[6px] rounded-[4px] text-[11px]">{a.status}</span>
              {a.status === "Pending" && (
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
