import React from "react";
import LiveRecommendations from "./LiveRecommendations";
import { Link, useLocation } from "react-router-dom";
import { Users, Clock, ArrowUpRight, Check, FileText } from "lucide-react";
import { people } from "../data/mock";
import { getMemberSuggestions } from "../services/memberMatching";
import { communityPosts } from "../data/community";
import { Avatar, Tags, StatusPill } from "./UI";
import { Button } from "./ui/button";
export default function RecommendedMembers(props) {
  return props.data.remote ? (
    <LiveRecommendations {...props} />
  ) : (
    <DemoRecommendedMembers {...props} />
  );
}
function DemoRecommendedMembers({ project, data, open }) {
  const location = useLocation();
  const source = {
    from: location.pathname + location.search + "#recommended-members",
  };
  const { kind, members: suggestions } = getMemberSuggestions(project);
  const owned = data.requirements.some((p) => p.id === project.id);
  return (
    <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] recommended-members [scroll-margin-top:24px]" id="recommended-members">
      <div className="section-heading flex items-center justify-between gap-[12px] mb-[16px]">
        <h2>
          <Users size={19} />
          Recommended Members
        </h2>
        <StatusPill>Curated preview</StatusPill>
      </div>
      <p className="!text-[14px] !text-[#64745a] leading-[1.6] m-[0_0_20px]">
        {kind === "category"
          ? "Category-based example shortlist—not matched to your custom requirements. Review skills and open roles before inviting."
          : "Mock suggestions with visible evidence—not live AI matching. Availability is self-reported."}
      </p>
      {!suggestions.length ? (
        <div className="empty-activity px-0 pt-[16px] pb-[3px]">
          <h3>No recommendations for this new requirement yet</h3>
          <p>
            Your roles and skills are saved. Browse students and invite them
            while recommendation services are not connected.
          </p>
          <Button asChild variant="secondary"><Link to="/teammates">
            Find Teammates <ArrowUpRight size={15} />
          </Link></Button>
        </div>
      ) : (
        suggestions.map((s) => {
          const person = people.find((p) => p.id === s.personId);
          const evidence = communityPosts.find((p) => p.id === s.evidenceId);
          const invited = (data.sentInvitations || []).some(
            (i) =>
              i.personId === person.id &&
              i.projectId === project.id &&
              i.status === "Sent",
          );
          return (
            <article className="member-recommendation border border-line rounded-[8px] p-[20px] mt-[16px] bg-[#fbfcf8]" key={person.id}>
              <div className="recommended-person flex items-center gap-[12px]">
                <Avatar name={person.initials} color={person.color} />
                <div>
                  <Link
                    to={`/people/${person.id}`}
                    state={source}
                    className="recommended-name flex items-center gap-[8px] text-[17px] font-semibold"
                  >
                    {person.name}
                    <ArrowUpRight size={14} />
                  </Link>
                  <p>{person.course}</p>
                </div>
              </div>
              <div className="suggested-role flex gap-[10px] m-[20px_0_13px] items-center text-[14px]">
                <span>
                  {kind === "category"
                    ? "Preferred role"
                    : "Suggested contribution"}
                </span>
                <strong>{s.role}</strong>
              </div>
              <Tags items={person.skills} />
              <div className="recommend-reasons m-[19px_0]">
                <h3>Why this student</h3>
                {s.reasons.map((r) => (
                  <p key={r}>
                    <Check size={14} />
                    {r}
                  </p>
                ))}
              </div>
              {evidence && (
                <Link
                  className="evidence-link flex items-center gap-[11px] p-[12px] bg-[#f5f7f0] border border-line rounded-[4px] text-[#60784c]"
                  to={`/student-posts#post-${evidence.id}`}
                >
                  <FileIcon />
                  <div>
                    <span>Relevant post</span>
                    <strong>{evidence.title}</strong>
                  </div>
                  <ArrowUpRight size={15} />
                </Link>
              )}
              <div className="recommend-footer flex items-center gap-[16px] mt-[17px] flex-wrap">
                <span>
                  <Clock size={14} />
                  {person.availability}
                </span>
                <Link
                  className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
                  to={`/people/${person.id}`}
                  state={source}
                >
                  View profile
                </Link>
                <Button
                   variant="secondary"
                  disabled={invited || project.status !== "Recruiting"}
                  onClick={() =>
                    open("invite", {
                      ...person,
                      project: owned ? project : null,
                      role: s.role,
                    })
                  }
                >
                  {invited
                    ? "Invitation saved"
                    : owned
                      ? "Invite to this project"
                      : "Invite to my project"}
                </Button>
              </div>
            </article>
          );
        })
      )}
    </section>
  );
}
function FileIcon() {
  return <FileText size={17} />;
}
