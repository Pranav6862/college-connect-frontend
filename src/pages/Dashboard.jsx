import React from "react";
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
  Sparkles,
  CircleCheck as CheckCircleIcon,
} from "lucide-react";
import { allProjects, allPeople, campusActivity } from "../services/workspaceCatalog";
import { Avatar, ProjectCard, CountBadge } from "../components/UI";
import { Button } from "../components/ui/button";
import FadeContent from "../components/FadeContent";
import { Huddle, StackedBars } from "../components/bencho/BenchoComponents";
export default function Dashboard({ data, open }) {
  const projects = allProjects(data),
    people = allPeople(data).filter(
      (p) => !data.remote || p.id !== data.user.id,
    ),
    communityPosts = campusActivity(data);
  const currentTeam = data.teams.find((t) => t.status !== "Completed");
  const pendingInvites = data.invitations.filter(
    (i) => i.status === "Pending",
  ).length;
  const pendingApplications = data.applications.filter(
    (i) => i.status === "Under review",
  ).length;
  return (
    <>
      <DashboardHero name={data.profile.name} open={open} />
      {(pendingInvites > 0 || pendingApplications > 0) && (
        <div className="home-attention-links hidden">
          {pendingInvites > 0 && (
            <Link to="/applications?tab=invitations">
              <span className="inline-flex items-center justify-center rounded-[6px] bg-warn-soft px-[7px] py-[2px] text-[13px] font-semibold text-warn-deep">{pendingInvites}</span>{" "}
              {pendingInvites === 1 ? "Team invitation" : "Team invitations"}
              <ArrowRight size={14} />
            </Link>
          )}
          {pendingApplications > 0 && (
            <Link to="/applications">
              <Clock size={15} />
              {pendingApplications}{" "}
              {pendingApplications === 1 ? "application" : "applications"} under
              review
              <ArrowRight size={14} />
            </Link>
          )}
        </div>
      )}
      <div className="dashboard-columns grid grid-cols-[minmax(0,1fr)_285px] gap-[28px]">
        <div className="min-w-0">
          <FadeContent effect="fade" trigger="view" duration={0.6} className="mb-[24px]">
            <section className="team-section home-workspace">
              <div className="section-heading flex items-center justify-between gap-[12px] mb-[16px]">
              <h2>Your workspace</h2>
              <Link to="/teams">
                My teams <ArrowRight size={15} />
              </Link>
            </div>
            {currentTeam ? (
              <div className="workspace flex items-center gap-[12px] p-[20px] bg-[var(--surface-soft)] border border-line rounded-[12px] transition-[border-color,box-shadow] duration-[180ms] ease-[ease]">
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
              <div className="workspace flex items-center gap-[12px] p-[20px] bg-[var(--surface-soft)] border border-line rounded-[12px] transition-[border-color,box-shadow] duration-[180ms] ease-[ease]">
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
          </FadeContent>

          {data.remote ? (
            <LiveRecommendations data={data} open={open} />
          ) : (
            <section>
              <div className="section-heading flex items-center justify-between gap-[12px] mb-[16px]">
                <h2>
                  Projects for you{" "}
                  <CountBadge>{projects.length}</CountBadge>
                </h2>
                <Link to="/projects">
                  Explore all <ArrowRight size={15} />
                </Link>
              </div>
              <div className="recommend-note flex items-center gap-[8px] text-[#5c764b] text-[13px] mt-[-6px] mb-[16px]">
                <Sparkles size={15} /> Curated project preview{" "}
                <Link to="/profile">Edit profile</Link>
              </div>
              <div className="grid grid-cols-2 gap-[16px] items-stretch [@media(max-width:700px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:700px)]:gap-[17px]">
                {projects.slice(0, 2).map((p) => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
            </section>
          )}
          {communityPosts.length > 0 && (
          <FadeContent effect="fade" trigger="view" duration={0.6}>
          <section className="mt-6">
            <div className="section-heading flex items-center justify-between gap-[12px] mb-[16px]">
              <h2>Student Posts</h2>
              <Link to="/student-posts">
                View posts <ArrowRight size={15} />
              </Link>
            </div>
            <div className="dashboard-post-list bg-white border border-line rounded-[12px] px-[18px] py-0">
              {communityPosts.slice(0, 2).map((post) => {
                const author = people.find((x) => x.id === post.authorId) || {
                  name: post.authorName || "Campus member",
                  initials: "CM",
                };
                return (
                  <Link key={post.id} to={`/student-posts#post-${post.id}`}>
                    <Avatar name={author.initials} color={author.color} />
                    <div>
                      <span>
                        {author.name} · {post.category}
                      </span>
                      <strong>{post.title}</strong>
                      <small>{post.skills}</small>
                    </div>
                    <ArrowUpRight size={16} />
                  </Link>
                );
              })}
            </div>
          </section>
          </FadeContent>
          )}
          {people.length > 0 && (
          <FadeContent effect="fade" trigger="view" duration={0.6}>
          <section className="mt-6">
            <div className="section-heading flex items-center justify-between gap-[12px] mb-[16px]">
              <h2>Meet your next teammate</h2>
              <Link to="/teammates">
                Find teammates <ArrowRight size={15} />
              </Link>
            </div>
            <div className="people-row grid grid-cols-[repeat(3,minmax(0,1fr))] border border-line rounded-[12px] bg-white overflow-hidden">
              {people.slice(0, 3).map((p) => (
                <Link to={`/people/${p.id}`} className="person-mini grid grid-cols-[37px_minmax(0,1fr)] items-center gap-[0_11px] p-[20px_15px] text-left border-r border-line flex-col" key={p.id}>
                  <Avatar name={p.initials} color={p.color} />
                  <strong>{p.name}</strong>
                  <span>{p.role}</span>
                  <div className="mini-skill text-[14px] mt-[5px] text-[#5a6b52]">
                    {p.skills.slice(0, 2).join(" · ")}
                  </div>
                  <span className="person-link">
                    View profile <ArrowUpRight size={14} />
                  </span>
                </Link>
              ))}
            </div>
          </section>
          </FadeContent>
          )}
        </div>
        <aside className="right-column">
          <section className="attention-panel border border-line bg-white rounded-[12px] overflow-hidden mb-[28px]">
            <div className="section-heading flex items-center justify-between gap-[12px] mb-[16px]">
              <h2>Needs your attention</h2>
              <span className="inline-flex items-center justify-center rounded-[6px] bg-warn-soft px-[7px] py-[2px] text-[13px] font-semibold text-warn-deep">
                {data.invitations.filter((x) => x.status === "Pending").length +
                  data.applications.filter((x) => x.status === "Under review")
                    .length}
              </span>
            </div>
            {data.invitations
              .filter((x) => x.status === "Pending")
              .slice(0, 1)
              .map((x) => (
                <div className="attention-item p-[20px]" key={x.id}>
                  <div className="flex items-center gap-2 text-[13px] tracking-[0.6px] text-[#9a7b2e] mb-[13px]">
                    <span className="inline-flex bg-warn-soft p-[6px] rounded-[6px] text-warn-deep">
                      <Users size={15} />
                    </span>
                    TEAM INVITATION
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
              <Link to="/applications" className="application-note flex items-center gap-[8px] p-[20px] border-t border-line text-[#8c825f]">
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
            ) : (
              <div className="attention-clear flex gap-[10px] items-start p-[20px] text-[#64764c]">
                <CheckCircleIcon />
                <div>
                  <strong>
                    {pendingInvites
                      ? "No applications in review"
                      : "You’re all caught up"}
                  </strong>
                  <p>
                    {pendingInvites
                      ? "Review your invitation above."
                      : "Explore a project when you’re ready."}
                  </p>
                </div>
              </div>
            )}
          </section>
          <section className="workshop-panel grid grid-cols-[auto_minmax(0,1fr)] gap-x-[14px] items-start bg-white p-[20px] rounded-[12px] border border-line">
            <div className="section-heading col-span-full flex items-center justify-between gap-[12px] mb-[16px]">
              <h2>On campus</h2>
              <CalendarDays size={17} />
            </div>
            <div className="workshop-date flex flex-col items-center gap-[2px] text-center bg-[var(--surface-soft)] border-0 rounded-[6px] px-[10px] py-[8px] m-0 text-[#5d7342] [grid-row:2] [grid-column:1] self-start">
              <strong className="leading-none">
                {data.remote
                  ? data.workshops[0]?.date?.slice(8, 10) || "—"
                  : "02"}
              </strong>
              <span className="leading-none">
                {data.remote
                  ? data.workshops[0]?.date?.slice(0, 7) || ""
                  : "NOV"}
              </span>
            </div>
            <div className="workshop-info [grid-row:2] [grid-column:2] min-w-0 pt-[1px]">
              <span className="block text-[13px] uppercase font-semibold tracking-[0.6px] text-[#68745e] mb-[4px]">WORKSHOP</span>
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
          <FadeContent effect="fade" trigger="view" duration={0.6} className="mt-[20px]">
            <Huddle
              title="Team presence"
              members={(currentTeam?.members || []).slice(0, 5).map((name) => ({
                name,
                initials: name.split(" ").map((n) => n[0]).join(""),
                status: "Active",
              }))}
              max={4}
            />
          </FadeContent>
          <FadeContent effect="fade" trigger="view" duration={0.6} delay={0.1} className="mt-[20px]">
            <StackedBars
              label="Campus activity"
              data={[
                { label: "Mon", value: 4 },
                { label: "Tue", value: 7 },
                { label: "Wed", value: 5 },
                { label: "Thu", value: 9 },
                { label: "Fri", value: 6 },
                { label: "Sat", value: 3 },
                { label: "Sun", value: 2 },
              ]}
              height={140}
            />
          </FadeContent>
        </aside>
      </div>
      <footer className="page-footer flex justify-between border-t border-line mt-[27px] p-[16px_0_0] text-[#6c7868] text-[13px] [@media(max-width:700px)]:gap-[16px] [@media(max-width:700px)]:text-[13px] [@media(max-width:700px)]:leading-[1.6] [@media(max-width:390px)]:flex-col">
        <span>
          {data.remote
            ? "Connected account · Changes saved to PostgreSQL"
            : "Local prototype · Changes saved in this browser"}
        </span>
        <span>
          College Connect <span className="px-[5px]">·</span> Campus workspace
        </span>
      </footer>
    </>
  );
}
function BookIcon() {
  return <Users size={22} />;
}
