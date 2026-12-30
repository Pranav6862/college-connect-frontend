import React from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import {
  ArrowLeft,
  Check,
  Clock,
  Users,
  ArrowUpRight,
} from "lucide-react";
import RecommendedMembers from "../../components/RecommendedMembers";
import RepositoryCard from "../../components/RepositoryCard";
import { allProjects } from "../../services/workspaceCatalog";
import { previewIdentity } from "../../utils/previewIdentity";
import {
  Heading,
  Avatar,
  Tags,
  Empty,
} from "../../components/UI";
import { Eyebrow } from "../../components/UI";
import { Button } from "../../components/ui/button";

export default function ProjectDetail({ data, open, role }) {
  const location = useLocation();
  const from = location.state?.from || "/projects";
  const { id } = useParams();
  const p = allProjects(data).find((x) => String(x.id) === id);
  if (!p)
    return (
      <Empty title="Project not found">
        <Link to="/projects">Explore projects</Link>
      </Empty>
    );
  const joined = data.remote && data.teams.some((t) => t.projectId === p.id);
  const openRoles = p.roles.filter(
    (role) =>
      !data.remote ||
      p.roleRequirements[role].vacancies > p.roleRequirements[role].filled,
  );
  // Applications are for students only — account role remotely, the
  // "View as" preview role locally.
  const notStudent =
    data.remote ? data.user.role !== "student" : role !== "student";
  const applied = data.applications.some(
    (x) => x.projectId === p.id && x.status !== "Withdrawn",
  );
  // Recommended members are the project owner's recruitment tool, not
  // public project information — only render them for the owner.
  // Locally the workspace holds both the demo student's and the faculty
  // persona's posted requirements, so ownership is matched by the
  // preview persona's name, not mere presence in the list.
  const owned = data.remote
    ? p.ownerId === data.user.id
    : data.requirements.some(
        (x) => x.id === p.id && x.owner === previewIdentity(data, role).name,
      );
  return (
    <>
      <Link className="inline-flex items-center gap-2 text-muted-foreground text-sm mb-[22px]" to={from}>
        <ArrowLeft size={16} />
        {from.startsWith("/recruitment")
          ? "Project Recruitment"
          : from.startsWith("/faculty")
            ? "Project Requirements"
            : from === "/"
              ? "Home"
              : "Explore Projects"}
      </Link>
      <Heading title={p.title}>
        <span className="status flex items-center gap-[5px] text-[13px] text-[#3d6438] font-medium whitespace-nowrap">
          <i />
          {p.status}
        </span>
      </Heading>
      <div className="detail-grid grid grid-cols-[minmax(0,1.8fr)_minmax(260px,1fr)] gap-[24px]">
        <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] detail-main">
          <Eyebrow>{p.category}</Eyebrow>
          <h2>Project objective</h2>
          <p>{p.summary}</p>
          {!data.remote && <h2>What we'll build</h2>}
          <p hidden={data.remote}>
            A working first version, tested with students and documented so the next
            team can keep building. We work in weekly milestones, share
            progress, and learn from one another.
          </p>
          <h2>Skills & technologies</h2>
          <Tags items={p.skills} />
          <h2>{data.remote ? "Roles" : "Open roles"}</h2>
          {p.roles.map((r) => (
            <div className="list-row flex items-center justify-between gap-[16px] py-[18px] px-0 border-b border-line text-[16px]" key={r}>
              <strong>{r}</strong>
              <span>
                {data.remote
                  ? Math.max(
                      0,
                      p.roleRequirements[r].vacancies -
                        p.roleRequirements[r].filled,
                    )
                  : p.roleRequirements?.[r]?.vacancies || 1}{" "}
                openings
              </span>
            </div>
          ))}
          <RepositoryCard projectId={p.id} url={p.url} remote={data.remote} />
          <h2>{data.remote ? "Project owner" : "Current members"}</h2>
          <div className="member-list flex items-center flex-wrap gap-[10px] text-[15px]">
            <Avatar name={p.initials} />
            <div>
              <strong>{p.owner}</strong>
              <p>Project owner</p>
            </div>
            {!data.remote && (
              <>
                <Avatar name="AM" />
                <span>Student collaborators</span>
              </>
            )}
          </div>
        </section>
        <aside>
          <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
            <h2>{owned ? "Your recruitment" : "Join the team"}</h2>
            {owned && (
              <a className="flex items-center gap-2 text-sm text-brand border border-line p-3 rounded-lg bg-[#f2f6eb] mb-5" href="#recommended-members">
                <Users size={16} />
                Recommended Members <ArrowUpRight size={15} />
              </a>
            )}
            <div className="flex items-center gap-3 text-muted-foreground text-sm my-4">
              <Users size={18} />
              {p.members} of {p.size} members
            </div>
            <div className="flex items-center gap-3 text-muted-foreground text-sm my-4">
              <Clock size={18} />
              {p.availability}
            </div>
            <div className="flex items-center gap-3 text-muted-foreground text-sm my-4">
              <Check size={18} />
              {p.level}
            </div>
            {p.reason && <div className="text-sm text-muted-foreground bg-surface-soft rounded-lg p-[12px] mt-3 leading-6">{p.reason}</div>}
            {!notStudent && !owned && (
              <Button asChild variant="secondary" className="w-full"><Link style={{ marginBottom: 12 }} to={`/projects/${p.id}/skill-gaps`}>
                Your Skill Gaps <ArrowUpRight size={15} />
              </Link></Button>
            )}
            <Button
               className="w-full"
              disabled={
                applied ||
                notStudent ||
                p.members >= p.size ||
                (data.remote && !openRoles.length) ||
                (data.remote &&
                  (p.members >= p.size ||
                    data.teams.some((t) => t.projectId === p.id))) ||
                p.status !== "Recruiting" ||
                owned
              }
              onClick={() =>
                open("apply", data.remote ? { ...p, roles: openRoles } : p)
              }
            >
              {owned
                ? "You own this requirement"
                : joined
                  ? "Already on this team"
                  : notStudent
                    ? "Student applications only"
                    : data.remote && !openRoles.length
                      ? "No open roles"
                      : applied
                        ? "Application sent"
                        : p.status !== "Recruiting"
                          ? "Recruitment closed"
                          : p.members >= p.size
                            ? "Team is full"
                            : "Apply to project"}
            </Button>
          </section>
        </aside>
      </div>
      {data.remote && (
        <button
           className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
          onClick={() =>
            open("report", { entity_type: "project", id: p.id, title: p.title })
          }
        >
          Report requirement
        </button>
      )}
      {owned && <RecommendedMembers project={p} data={data} open={open} />}
    </>
  );
}
