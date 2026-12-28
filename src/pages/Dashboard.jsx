import React, { useState } from "react";
import DashboardHero from "../components/DashboardHero";
import LiveRecommendations from "../components/LiveRecommendations";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Users,
  CalendarDays,
  ChevronRight,
  ChevronDown,
  CircleCheck as CheckCircleIcon,
} from "lucide-react";
import { allProjects, allPeople } from "../services/workspaceCatalog";
import { Avatar, ProjectCard, CountBadge } from "../components/UI";
import { Button } from "../components/ui/button";
export default function Dashboard({ data, open }) {
  const projects = allProjects(data),
    people = allPeople(data).filter(
      (p) => !data.remote || p.id !== data.user.id,
    );
  const currentTeam = data.teams.find((t) => t.status !== "Completed");
  const pendingInvites = data.invitations.filter(
    (i) => i.status === "Pending",
  ).length;
  const pendingApplications = data.applications.filter(
    (i) => i.status === "Under review",
  ).length;
  // "Needs your attention" panel is collapsible (chevron in its
  // header) and collapsed by default so the dashboard stays clean;
  // the count badge stays visible while collapsed so pending
  // items are never hidden silently.
  const [attentionOpen, setAttentionOpen] = useState(false);
  return (
    <>
      <DashboardHero name={data.profile.name} open={open} />
      <div className="dashboard-columns grid grid-cols-[minmax(0,1fr)_300px] gap-[32px] items-start">
        <div className="min-w-0 space-y-[40px]">
          <section className="team-section home-workspace">
              <div className="section-heading flex items-center justify-between gap-[12px] mb-[20px]">
              <h2>Your workspace</h2>
              <Link to="/teams">
                My teams <ArrowRight size={15} />
              </Link>
            </div>
            {currentTeam ? (
              <div className="workspace flex items-center gap-[12px] p-[24px] bg-[var(--surface-soft)] border border-line rounded-[12px] transition-[border-color,box-shadow] duration-[180ms] ease-[ease]">
                <div className="bg-[#edf0e7] text-[#899872] rounded-lg flex p-[10px]">
                  <BookIcon />
                </div>
                <div>
                  <strong>{currentTeam.title}</strong>
                  <p>{currentTeam.activity}</p>
                  <span>{currentTeam.date}</span>
                </div>
                <div className="stack flex ml-auto pl-[6px]">
                  {currentTeam.members.slice(0, 3).map((name) => (
                    <Avatar
                      key={name}
                      name={name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                      small
                    />
                  ))}
                </div>
                <Link to="/teams" aria-label="Open team">
                  <ChevronRight size={19} />
                </Link>
              </div>
            ) : (
              <div className="workspace flex items-center gap-[12px] p-[24px] bg-[var(--surface-soft)] border border-line rounded-[12px] transition-[border-color,box-shadow] duration-[180ms] ease-[ease]">
                <Users size={20} />
                <div>
                  <strong>No current team</strong>
                  <p>Find a project or recruit your teammates.</p>
                </div>
                <Link className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" to="/projects">
                  Explore Projects <ArrowRight size={15} />
                </Link>
              </div>
            )}
            </section>

          {data.remote ? (
            <LiveRecommendations data={data} open={open} />
          ) : (
            <section>
              <div className="section-heading flex items-center justify-between gap-[12px] mb-[20px]">
                <h2>
                  Projects for you{" "}
                  <CountBadge>{projects.length}</CountBadge>
                </h2>
                <Link to="/projects">
                  Explore all <ArrowRight size={15} />
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-[20px] items-stretch [@media(max-width:700px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:700px)]:gap-[17px]">
                {projects.slice(0, 2).map((p) => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
            </section>
          )}
          {people.length > 0 && (
          <section>
            <div className="section-heading flex items-center justify-between gap-[12px] mb-[20px]">
              <h2>Meet your next teammate</h2>
              <Link to="/teammates">
                Find teammates <ArrowRight size={15} />
              </Link>
            </div>
            <div className="grid grid-cols-3 bg-white border border-line rounded-[12px] divide-x divide-line [@media(max-width:700px)]:grid-cols-1 [@media(max-width:700px)]:divide-x-0 [@media(max-width:700px)]:divide-y">
              {people.slice(0, 3).map((p) => (
                <Link
                  to={`/people/${p.id}`}
                  key={p.id}
                  className="flex flex-col gap-[12px] p-[22px] hover:bg-surface-soft transition-colors first:rounded-l-[12px] last:rounded-r-[12px] [@media(max-width:700px)]:first:rounded-l-none [@media(max-width:700px)]:last:rounded-r-none"
                >
                  <div className="flex items-center gap-[10px] min-w-0">
                    <Avatar name={p.initials} color={p.color} />
                    <div className="min-w-0">
                      <strong className="block text-[14px] font-semibold text-ink truncate">{p.name}</strong>
                      <span className="block text-[13px] text-muted-foreground truncate">{p.role}</span>
                    </div>
                  </div>
                  <div className="text-[13px] text-muted-foreground truncate">
                    {p.skills.slice(0, 2).join(" · ")}
                  </div>
                  <span className="mt-auto inline-flex items-center gap-[5px] text-[14px] font-medium text-brand">
                    View profile <ArrowUpRight size={14} />
                  </span>
                </Link>
              ))}
            </div>
          </section>
          )}
        </div>
        <aside className="right-column space-y-[32px]">
          <section className="attention-panel border border-line bg-white rounded-[12px] overflow-hidden">
            <div className="section-heading flex items-center justify-between gap-[12px] mb-[20px]">
              <div className="flex items-center gap-[10px]">
                <h2>Needs your attention</h2>
                <CountBadge tone="warn">
                  {data.invitations.filter((x) => x.status === "Pending").length +
                    data.applications.filter((x) => x.status === "Under review")
                      .length}
                </CountBadge>
              </div>
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-[6px] p-[4px] text-muted-foreground transition-colors hover:bg-surface-soft hover:text-ink"
                aria-expanded={attentionOpen}
                aria-controls="attention-panel-body"
                aria-label={
                  attentionOpen
                    ? "Collapse Needs your attention"
                    : "Expand Needs your attention"
                }
                onClick={() => setAttentionOpen((v) => !v)}
              >
                <ChevronDown
                  size={18}
                  className={`transition-transform duration-200 ${attentionOpen ? "rotate-180" : ""}`}
                />
              </button>
            </div>
            {attentionOpen && (
              <div id="attention-panel-body">
            {data.invitations
              .filter((x) => x.status === "Pending")
              .slice(0, 1)
              .map((x) => (
                <div className="attention-item p-[24px]" key={x.id}>
                  <div className="flex items-center gap-2 text-[14px] font-medium text-warn-deep mb-[10px]">
                    <span className="inline-flex bg-warn-soft p-[6px] rounded-[6px] text-warn-deep">
                      <Users size={15} />
                    </span>
                    Team invitation
                  </div>
                  <strong>{x.title}</strong>
                  <p>
                    {x.from} invited you as a {x.role.toLowerCase()}.
                  </p>
                  <Button asChild variant="secondary" className="w-full"><Link to="/applications?tab=invitations">
                    Review invitation <ArrowRight size={15} />
                  </Link></Button>
                </div>
              ))}
            {pendingApplications > 0 ? (
              <Link to="/applications" className="application-note flex items-center gap-[8px] p-[24px] border-t border-line text-muted-foreground hover:bg-surface-soft transition-colors">
                <Clock size={18} />
                <div>
                  <strong>
                    {
                      data.applications.filter(
                        (x) => x.status === "Under review",
                      ).length
                    }{" "}
                    {pendingApplications === 1 ? "application" : "applications"}{" "}
                    under review
                  </strong>
                  <span>View application status</span>
                </div>
                <ChevronRight size={16} />
              </Link>
            ) : pendingInvites === 0 ? (
              <div className="attention-clear flex gap-[10px] items-start p-[24px] text-muted-foreground">
                <CheckCircleIcon className="text-brand shrink-0 mt-[2px]" size={18} />
                <div>
                  <strong className="text-ink">You’re all caught up</strong>
                  <p>Explore a project when you’re ready.</p>
                </div>
              </div>
            ) : null}
              </div>
            )}
          </section>
          <section className="workshop-panel grid grid-cols-[auto_minmax(0,1fr)] gap-x-[14px] items-start bg-white p-[24px] rounded-[12px] border border-line">
            <div className="section-heading col-span-full flex items-center justify-between gap-[12px] mb-[20px]">
              <h2>On campus</h2>
              <CalendarDays size={17} />
            </div>
            <div className="workshop-date flex flex-col items-center gap-[2px] text-center bg-brand-soft border-0 rounded-[8px] px-[10px] py-[8px] m-0 text-brand [grid-row:2] [grid-column:1] self-start">
              <strong className="leading-none">
                {data.remote
                  ? data.workshops[0]?.date?.slice(8, 10) || "—"
                  : "02"}
              </strong>
              <span className="leading-none text-[13px]">
                {data.remote
                  ? data.workshops[0]?.date?.slice(0, 7) || ""
                  : "NOV"}
              </span>
            </div>
            <div className="workshop-info [grid-row:2] [grid-column:2] min-w-0 pt-[1px]">
              <span className="block text-[13px] font-medium text-muted-foreground mb-[4px]">Workshop</span>
              <h3>
                {data.workshops[0]?.title ||
                  (data.remote
                    ? "No workshops published"
                    : "Intro to practical machine learning")}
              </h3>
              <p>
                {data.remote
                  ? data.workshops[0]?.location || ""
                  : "3:00 PM · Innovation Lab"}
              </p>
            </div>
            <Link to="/workshops" className="text-link col-span-full mt-[14px] pt-[12px] border-t border-line inline-flex items-center justify-between gap-[8px] text-brand text-[13px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]">
              {data.remote && !data.workshops[0]
                ? "Browse workshops"
                : "View workshop"}{" "}
              <ArrowUpRight size={16} />
            </Link>
          </section>
        </aside>
      </div>
      <footer className="flex justify-between border-t border-line mt-[32px] p-[20px_0_0] text-[#6c7868] text-[13px] [@media(max-width:700px)]:gap-[16px] [@media(max-width:700px)]:text-[13px] [@media(max-width:700px)]:leading-[1.6] [@media(max-width:390px)]:flex-col">
        <span className="[@media(max-width:700px)]:max-w-[50%]">
          {data.remote
            ? "Connected workspace"
            : "College Connect"}
        </span>
        <span>
          Campus Collaboration Platform
        </span>
      </footer>
    </>
  );
}
function BookIcon() {
  return <Users size={22} />;
}
