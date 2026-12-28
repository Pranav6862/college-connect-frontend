import React from "react";
import { Link } from "react-router-dom";
import useQueryState from "../../hooks/useQueryState";
import { teamParticipants } from "../../services/teamParticipation";
import { Heading, Empty, Avatar, StatusPill, Eyebrow } from "../../components/UI";
import { Button } from "../../components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../../components/ui/tabs";

export default function MyTeams({ data, open }) {
  const [tabKey, setTabKey] = useQueryState("tab", "current");
  // Radix derives element ids from `value`, so values must be ids (no spaces).
  const active = tabKey === "completed" ? "completed" : "current";
  const teams = data.teams.filter((t) =>
    active === "completed"
      ? t.status === "Completed"
      : t.status !== "Completed",
  );
  return (
    <>
      <Heading title="My Teams" />
      <Tabs value={active} onValueChange={setTabKey}>
        <TabsList>
          {[
            { value: "current", label: "Current teams" },
            { value: "completed", label: "Completed Projects" },
          ].map((t) => (
            <TabsTrigger
              key={t.value}
              value={t.value}
            >
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value={active}>
      {teams.map((t) => (
        <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] team-card" key={t.id}>
          <div className="section-heading flex items-center justify-between gap-[12px] mb-[20px]">
            <div>
              <Eyebrow>{t.category}</Eyebrow>
              <h2>{t.title}</h2>
            </div>
            <StatusPill>{t.status}</StatusPill>
          </div>
          <div className="team-details grid grid-cols-[1.5fr_1fr] gap-10 pt-5 [@media(max-width:950px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:950px)]:gap-[20px]">
            <div>
              <h3>Members & roles</h3>
              {teamParticipants(t, data.profile).map((member, index) => (
                <div className="list-row flex items-center justify-between gap-[16px] py-[18px] px-0 border-b border-line text-[16px]" key={index}>
                  <div>
                    <span className="member-list flex items-center flex-wrap gap-[10px] text-[15px]">
                      <Avatar
                        name={member.name
                          .split(" ")
                          .map((s) => s[0])
                          .join("")}
                        small
                      />
                      <strong>{member.name}</strong>
                    </span>
                    {t.status === "Completed" && (
                      <p>
                        {member.contribution || "Contribution not recorded"}
                      </p>
                    )}
                  </div>
                  <span>{member.role || "Role not recorded"}</span>
                </div>
              ))}
            </div>
            <div>
              <h3>
                {t.status === "Completed"
                  ? "Your contribution"
                  : "Latest activity"}
              </h3>
              <p>{t.status === "Completed" ? t.contribution : t.activity}</p>
              <span className="text-muted-foreground text-sm">{t.date}</span>
              {t.status !== "Completed" && (
                <Button
                   variant="secondary"
                  onClick={() => open("activity", t)}
                >
                  Add update
                </Button>
              )}
              {t.status !== "Completed" &&
                (!data.remote || t.ownerId === data.user.id) && (
                  <Button
                     variant="secondary"
                    onClick={() => open("complete", t)}
                  >
                    Record completed project
                  </Button>
                )}
            </div>
          </div>
        </section>
      ))}
      {!teams.length && (
        <Empty title="No teams here yet">
          <Link to="/projects" className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]">
            Explore Projects
          </Link>
        </Empty>
      )}
        </TabsContent>
      </Tabs>
    </>
  );
}
