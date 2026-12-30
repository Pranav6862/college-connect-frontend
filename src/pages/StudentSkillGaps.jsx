import React, { useEffect, useState } from "react";
import { get } from "../services/api";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Users, ArrowUpRight } from "lucide-react";
import { allProjects } from "../services/workspaceCatalog";
import { Heading, Empty, StatusPill } from "../components/UI";
import useQueryState from "../hooks/useQueryState";
import { studentGaps, mentionsSkill } from "../services/studentGapAnalysis";
import { previewIdentity } from "../utils/previewIdentity";
import { Button } from "../components/ui/button";
export default function StudentSkillGaps({ data, open, role: previewRole }) {
  const { id } = useParams();
  const p = allProjects(data).find((p) => String(p.id) === id);
  const [role, setRole] = useQueryState("role", p?.roles[0] || "");
  const selected = p?.roles.includes(role) ? role : p?.roles[0];
  const [remoteGaps, setRemoteGaps] = useState(null);
  const [gapError, setGapError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!data.remote || !p || !selected) return;
    let active = true;
    setRemoteGaps(null);
    setGapError("");
    get(`/projects/${p.id}/my-skill-gaps?role=${encodeURIComponent(selected)}`)
      .then((result) => { if (active) setRemoteGaps({ ...result, projectId: p.id }); })
      .catch((error) => { if (active) setGapError(error.message); });
    return () => { active = false; };
  }, [data.remote, p, selected, data.profile, data.posts, data.profileReviews, retry]);
  if (!p) return <Empty title="Project not found" />;
  // Skill gaps compare the viewer's skills with the project's needs —
  // meaningless for the project's own owner, who recruits instead.
  const owned = data.remote
    ? p.ownerId === data.user.id
    : data.requirements.some(
        (x) => x.id === p.id && x.owner === previewIdentity(data, previewRole).name,
      );
  if (owned)
    return (
      <Empty title="This is your own project requirement">
        <p>
          Skill gaps compare your skills with a project's needs. For your
          own requirement, review the students recommended for your roles
          instead.
        </p>
        <Link to={`/projects/${p.id}#recommended-members`}>
          View recommended members
        </Link>
      </Empty>
    );
  if (data.remote && gapError) return <div className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]" role="alert"><p>{gapError}</p><Button  variant="secondary" onClick={() => setRetry((n) => n + 1)}>Retry skill gaps</Button></div>;
  if (data.remote && (!remoteGaps || remoteGaps.role !== selected || remoteGaps.projectId !== p.id)) return <div className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]" role="status">Loading skill gaps…</div>;
  const gaps = data.remote ? {
    ...remoteGaps,
    skills: remoteGaps.skills.map((row) => ({
      ...row,
      evidence: row.source_post_ids.map((id) => ({ id })),
    })),
  } : studentGaps(data, p, selected);
  const develop = gaps.skills.filter((s) => s.status !== "Self-declared");
  return (
    <>
      <Link className="inline-flex items-center gap-2 text-muted-foreground text-sm mb-[22px]" to={`/projects/${p.id}`}>
        <ArrowLeft size={16} />
        {p.title}
      </Link>
      <Heading title="Your Skill Gaps">
        <Button asChild variant="secondary"><Link to="/profile#profile-updates">
          Review profile updates
        </Link></Button>
      </Heading>
      <div className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
        <label className="flex flex-col gap-[9px] text-sm max-w-[400px] mb-5">
          Project role
          <select
            aria-label="Project role"
            value={selected}
            onChange={(e) => setRole(e.target.value)}
          >
            {p.roles.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <p className="!text-[14px] !text-[#64745a] leading-[1.6] m-[0_0_20px]">
          Self-declared skills and activity evidence are shown separately. An
          unlisted skill does not mean you cannot do it.
        </p>
        {gaps.projectWide && (
          <p className="!text-[14px] !text-[#64745a] leading-[1.6] m-[0_0_20px]">
            This requirement has no role-specific skill list yet. Showing
            project-wide skills.
          </p>
        )}
        {gaps.skills.map((row) => (
          <div className="list-row flex items-center justify-between gap-[16px] py-[18px] px-0 border-b border-line text-[16px]" key={row.skill}>
            <div>
              <strong>{row.skill}</strong>
              <p>
                {row.required ? "Required" : "Desirable"}
                {row.evidence.length > 0 && (
                  <>
                    {" "}
                    ·{" "}
                    <Link
                      className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
                      to={`/posts#post-${row.evidence[0].id}`}
                    >
                      View activity evidence
                    </Link>
                  </>
                )}
              </p>
            </div>
            <StatusPill tone={row.status === "Not yet evidenced" ? "warn" : "success"}>
              {row.status}
            </StatusPill>
          </div>
        ))}
      </div>
      <div className="detail-grid grid grid-cols-[minmax(0,1.8fr)_minmax(260px,1fr)] gap-[24px]">
        <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
          <h2>
            <Users size={18} /> Skill Exchange partners
          </h2>
          {develop.length === 0 && (
            <p>
              No additional skills identified for this role. You can still
              explore peer learning.
            </p>
          )}
          {develop.map((row) => {
            const offers = data.exchanges.filter(
              (x) =>
                x.type === "Offering" &&
                (!data.remote || gaps.partners.some((partner) => partner.id === x.id)) &&
                mentionsSkill(
                  (x.skills || []).join?.(",") || x.skill,
                  row.skill,
                ),
            );
            return (
              <div key={row.skill} className="learning-path my-[22px]">
                <h3>{row.skill}</h3>
                {offers.length ? (
                  offers.map((offer) => (
                    <div className="list-row flex items-center justify-between gap-[16px] py-[18px] px-0 border-b border-line text-[16px]" key={offer.id}>
                      <div>
                        <strong>{offer.name}</strong>
                        <p>
                          {offer.skill} · {offer.availability}
                        </p>
                      </div>
                      <Button
                         variant="secondary"
                        onClick={() => open("connect", offer)}
                      >
                        Connect
                      </Button>
                    </div>
                  ))
                ) : (
                  <p>
                    No matching help offers.{" "}
                    <Link className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" to="/skills">
                      Request help <ArrowUpRight size={13} />
                    </Link>
                  </p>
                )}
              </div>
            );
          })}
          <Link className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" to="/skills">
            Explore Skill Exchange <ArrowUpRight size={15} />
          </Link>
        </section>
        <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
          <h2>
            <CalendarDays size={18} /> Relevant workshops
          </h2>
          {data.workshops
            .filter(
              (w) =>
                (data.remote ? gaps.workshops.some((workshop) => workshop.id === w.id) : w.status !== "Cancelled") &&
                develop.some((row) => mentionsSkill(w.skills, row.skill)),
            )
            .map((w) => (
              <Link className="activity-link block border-t border-line px-0 py-[18px] !transition-[background] !duration-[120ms] !ease-[ease]" to="/workshops" key={w.id}>
                <h3>{w.title}</h3>
                <span className="text-muted-foreground text-sm">
                  {w.date} · {w.skills}
                </span>
              </Link>
            ))}
          {!data.workshops.some(
            (w) =>
              (data.remote ? gaps.workshops.some((workshop) => workshop.id === w.id) : w.status !== "Cancelled") &&
              develop.some((row) => mentionsSkill(w.skills, row.skill)),
          ) && <p>No matching workshops currently listed.</p>}
          <Link className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" to="/workshops">
            All workshops <ArrowUpRight size={15} />
          </Link>
        </section>
      </div>
    </>
  );
}
