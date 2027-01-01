import React, { useEffect, useState } from "react";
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
import {
  fetchGitHubRepoStatus,
  parseGitHubRepoRef,
} from "../../services/githubProfile";
import { Heading, Empty, Tags } from "../../components/UI";
import { Button } from "../../components/ui/button";

export default function MyPosts({ data, open, update, notify }) {
  const [cat, setCat] = useQueryState("category", "All categories");
  const posts = data.posts.filter(
    (p) => cat === "All categories" || p.category === cat,
  );

  // Availability of GitHub repositories linked from posts, for
  // display only. A repository that was deleted or made private
  // NEVER removes or alters the student's post: the post, its
  // skills (and any suggestion/evidence use), and the original
  // link all stay exactly as published — we only add a note when
  // GitHub confirms 404. Rate-limit/network answers stay
  // "unknown" and show nothing, so posts are never falsely marked.
  const repoKeyFor = (url) => {
    const ref = parseGitHubRepoRef(url);
    return ref ? `${ref.owner}/${ref.repo}`.toLowerCase() : null;
  };
  const [repoStatus, setRepoStatus] = useState({});
  const postsKey = posts.map((p) => p.url || "").join("|");
  useEffect(() => {
    const refs = [
      ...new Map(
        posts.flatMap((p) => {
          const ref = parseGitHubRepoRef(p.url);
          return ref ? [[`${ref.owner}/${ref.repo}`.toLowerCase(), ref]] : [];
        }),
      ).values(),
    ];
    if (!refs.length) return undefined;
    const controller = new AbortController();
    Promise.all(
      refs.map(async (ref) => {
        const key = `${ref.owner}/${ref.repo}`.toLowerCase();
        try {
          return [key, await fetchGitHubRepoStatus(ref, { signal: controller.signal })];
        } catch {
          return [key, "unknown"];
        }
      }),
    ).then((entries) => {
      if (controller.signal.aborted) return;
      setRepoStatus((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const [key, status] of entries) {
          if (next[key] !== status) {
            next[key] = status;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postsKey]);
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
              <>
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
                {repoStatus[repoKeyFor(p.url)] === "unavailable" && (
                  <p className="flex items-start gap-[6px] text-muted-foreground text-[13px] leading-[1.55] mt-[6px] mb-0">
                    <Github size={13} aria-hidden className="shrink-0 mt-[2px]" />
                    <span>
                      Repository unavailable — it may have been deleted
                      or made private. Your post is kept exactly as
                      published, and the link above is preserved.
                    </span>
                  </p>
                )}
              </>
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
