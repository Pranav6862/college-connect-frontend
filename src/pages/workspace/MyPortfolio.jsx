import React from "react";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { isFeatured, ownParticipation } from "../../services/teamParticipation";
import {
  Heading,
  Empty,
  Tags,
  Avatar,
} from "../../components/UI";
import { StatusPill, Eyebrow } from "../../components/UI";
import { Button } from "../../components/ui/button";

export default function MyPortfolio({ data }) {
  return (
    <>
      <Heading title="My Portfolio">
        <Button asChild variant="secondary"><Link to="/posts">
          Manage posts
        </Link></Button>
      </Heading>
      <h2 className="my-[30px] mb-[18px]">Selected work</h2>
      <div className="portfolio-grid grid grid-cols-2 gap-[22px] [@media(max-width:950px)]:grid-cols-[minmax(0,1fr)]">
        {data.posts.filter(isFeatured).map((p) => (
          <article className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] portfolio-card" key={p.id}>
            <div className="portfolio-preview flex h-[120px] flex-col items-center justify-center gap-[16px] bg-[#e8eedd] m-[-24px_-24px_20px] rounded-[8px_8px_0_0] text-[#6c8651]">
              <span>&lt;/&gt;</span>
              <strong>{p.title}</strong>
            </div>
            <Eyebrow>
              {p.category} · {p.status}
            </Eyebrow>
            <h2>{p.title}</h2>
            <p>{p.description}</p>
            <Tags items={p.skills.split(",").map((s) => s.trim())} />
            {p.url && (
              <a
                href={p.url}
                target="_blank"
                rel="noreferrer"
                className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
              >
                Repository / demo <ExternalLink size={15} />
              </a>
            )}
          </article>
        ))}
      </div>
      {!data.posts.some(isFeatured) && (
        <Empty title="Your work belongs here">
          <Link to="/posts">Create your first post</Link>
        </Empty>
      )}
      {data.teams.some((t) => t.status === "Completed") && (
        <h2 className="my-[30px] mb-[18px]">Completed team projects</h2>
      )}
      {data.teams
        .filter((t) => t.status === "Completed")
        .map((t) => (
          <article className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]" key={t.id}>
            <div className="section-heading flex items-center justify-between gap-[12px] mb-[16px]">
              <h2>{t.title}</h2>
              <StatusPill>Completed</StatusPill>
            </div>
            <p>
              <strong>Your role:</strong> {t.role}
            </p>
            <p>
              {ownParticipation(t, data.profile)?.contribution ||
                t.contribution}
            </p>
            <div className="member-list flex items-center flex-wrap gap-[10px] text-[15px]">
              {t.members.map((m) => (
                <span key={m}>
                  <Avatar
                    name={m
                      .split(" ")
                      .map((x) => x[0])
                      .join("")}
                    small
                  />
                  {m}
                </span>
              ))}
            </div>
          </article>
        ))}
    </>
  );
}
