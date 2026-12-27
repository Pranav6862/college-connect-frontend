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
      <div className="portfolio-grid grid grid-cols-2 gap-[22px]">
        {data.posts.filter(isFeatured).map((p) => (
          <article className="panel portfolio-card" key={p.id}>
            <div className="portfolio-preview">
              <span>&lt;/&gt;</span>
              <strong>{p.title}</strong>
            </div>
            <span className="block text-xs uppercase font-semibold tracking-[0.5px] text-[#68745e] mb-2">
              {p.category} · {p.status}
            </span>
            <h2>{p.title}</h2>
            <p>{p.description}</p>
            <Tags items={p.skills.split(",").map((s) => s.trim())} />
            {p.url && (
              <a
                href={p.url}
                target="_blank"
                rel="noreferrer"
                className="text-link"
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
          <article className="panel" key={t.id}>
            <div className="section-heading">
              <h2>{t.title}</h2>
              <span className="inline-flex items-center whitespace-nowrap bg-[#eaf2df] text-[#54713e] px-[9px] py-[6px] rounded-[4px] text-[11px]">Completed</span>
            </div>
            <p>
              <strong>Your role:</strong> {t.role}
            </p>
            <p>
              {ownParticipation(t, data.profile)?.contribution ||
                t.contribution}
            </p>
            <div className="member-list">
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
