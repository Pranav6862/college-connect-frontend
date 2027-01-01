import React from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  ArrowUpRight,
  Github,
} from "lucide-react";
import EvidenceFiles from "../../components/EvidenceFiles";
import useQueryState from "../../hooks/useQueryState";
import { isFeatured } from "../../services/teamParticipation";
import { Heading, Empty, Tags } from "../../components/UI";
import { Button } from "../../components/ui/button";

export default function MyPosts({ data, open, update, notify }) {
  const [cat, setCat] = useQueryState("category", "All categories");
  const posts = data.posts.filter(
    (p) => cat === "All categories" || p.category === cat,
  );
  return (
    <>
      <Heading title="My Posts">
        <Button  onClick={() => open("post")}>
          <Plus size={16} />
          Create Post
        </Button>
      </Heading>
      <div className="post-profile-notice">
        <FileActivityIcon />
        <span>
          Published posts appear in your{" "}
          <Link to="/profile">Activity & Learning profile</Link>.
        </span>
        <Link to="/recruitment">
          Recruit teammates instead <ArrowUpRight size={14} />
        </Link>
      </div>
      <div className="flex gap-[24px] border-b border-line mb-[24px] pb-0">
        <select
          className="mb-[15px]"
          aria-label="Post category"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
        >
          {[
            "All categories",
            ...new Set(data.posts.map((p) => p.category)),
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <div className="max-w-[850px]">
        {posts.map((p) => (
          <article className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] post" id={`post-${p.id}`} key={p.id}>
            <div className="post-meta">
              <span>{p.category}</span>
              {p.visibility === "private" && <span>Only me</span>}
              <time>{p.date}</time>
              <div className="ml-auto flex">
                <Button
                   variant="ghost" className="icon-button inline-flex items-center justify-center w-[34px] h-[34px] min-w-[34px] min-h-[38px] rounded-[8px] border border-[#d8d4c6] bg-white cursor-pointer !transition-[background] !duration-[120ms] !ease-[ease]"
                  aria-label={`Edit ${p.title}`}
                  onClick={() => open("post", p)}
                >
                  <Pencil size={17} />
                </Button>
                <Button
                   variant="ghost" className="icon-button inline-flex items-center justify-center w-[34px] h-[34px] min-w-[34px] min-h-[38px] rounded-[8px] border border-[#d8d4c6] bg-white cursor-pointer !transition-[background] !duration-[120ms] !ease-[ease]"
                  aria-label={`Delete ${p.title}`}
                  onClick={() => open("delete", p)}
                >
                  <Trash2 size={17} />
                </Button>
              </div>
            </div>
            <h2>{p.title}</h2>
            <button
               className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
              onClick={() => {
                update(
                  "posts",
                  data.posts.map((post) =>
                    post.id === p.id
                      ? { ...post, featured: !isFeatured(post) }
                      : post,
                  ),
                );
                notify(
                  isFeatured(p)
                    ? "Removed from selected portfolio work"
                    : "Featured in portfolio",
                );
              }}
            >
              {isFeatured(p) ? "Remove from portfolio" : "Feature in portfolio"}
            </button>
            <p>{p.description}</p>
            <Tags
              items={p.skills
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)}
            />
            {p.url && (
              <a
                className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
                target="_blank"
                rel="noreferrer"
                href={p.url}
              >
                {/github\.com/i.test(p.url) ? (
                  <>
                    <Github size={15} aria-hidden /> View GitHub repository
                  </>
                ) : (
                  <>
                    View work <ExternalLink size={15} />
                  </>
                )}
              </a>
            )}
            {data.remote && <EvidenceFiles files={p.files} own />}
            {!data.remote && p.attachments?.length > 0 && (
              <div className="attachment-list">
                {p.attachments.map((f) => (
                  <span key={f}>{f}</span>
                ))}
              </div>
            )}
          </article>
        ))}
        {!posts.length && (
          <Empty title="No posts yet">
            <Button  onClick={() => open("post")}>
              Create Post
            </Button>
          </Empty>
        )}
      </div>
    </>
  );
}

function FileActivityIcon() {
  return <Pencil size={17} />;
}
