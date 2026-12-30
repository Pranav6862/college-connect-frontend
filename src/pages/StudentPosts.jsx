import EvidenceFiles from "../components/EvidenceFiles";
import React from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Plus, Search, ArrowUpRight, FileText, Users } from "lucide-react";
import useQueryState from "../hooks/useQueryState";
import { allPeople, campusActivity } from "../services/workspaceCatalog";
import { Heading, Avatar, Tags, Empty } from "../components/UI";
import InfoHint from "../components/InfoHint";
import { Button } from "../components/ui/button";
import { Input } from "@/components/ui/input";
export default function StudentPosts({ data, open, role }) {
  const people = allPeople(data),
    communityPosts = campusActivity(data);
  const location = useLocation();
  const [, setParams] = useSearchParams();
  const [q, setQ] = useQueryState("q", "");
  const [category, setCategory] = useQueryState("category", "All categories");
  const own = data.posts.map((p) => ({
    ...p,
    isOwn: true,
    author: {
      name: data.profile.name,
      initials: data.profile.name
        .split(" ")
        .map((s) => s[0])
        .join(""),
      course: [data.profile.course, data.profile.year]
        .filter(Boolean)
        .join(" · "),
    },
  }));
  const all = [
    ...own,
    ...communityPosts.map((p) => ({
      ...p,
      author: people.find((s) => s.id === p.authorId) || {
        name: p.authorName || "Campus member",
        initials: "CM",
        course: "",
      },
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const filtered = all.filter(
    (p) =>
      (category === "All categories" || p.category === category) &&
      (p.title + " " + p.description + " " + p.skills + " " + p.author.name)
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <>
      <Heading title="Student Posts">
        {role === "student" && (
          <Button  onClick={() => open("post")}>
            <Plus size={16} />
            Create Post
          </Button>
        )}
      </Heading>
      <div className="posts-layout grid grid-cols-[minmax(0,1fr)_270px] gap-6 [@media(max-width:1050px)]:grid-cols-[minmax(0,1fr)]">
        <div>
          <div className="rounded-[16px] border border-line bg-white p-[20px] mb-[24px] student-post-filters">
            <div className="flex items-center gap-[10px] rounded-[8px] border border-line pl-[14px] text-[#6c7868] flex-1 min-w-0 [@media(max-width:700px)]:basis-full focus-within:outline-2 focus-within:outline-solid focus-within:outline-[var(--ring)] focus-within:outline-offset-2">
              <Search size={17} />
              <Input
                aria-label="Search student posts" className="flex-1 border-0 bg-transparent text-[15px] w-full"
                placeholder="Search posts, skills, or students"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <select
              aria-label="Filter student post category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {["All categories", ...new Set(all.map((p) => p.category))].map(
                (c) => (
                  <option key={c}>{c}</option>
                ),
              )}
            </select>
          </div>
          <div className="max-w-[850px]">
            {filtered.map((p) => (
              <article
                className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] post campus-post"
                id={`post-${p.id}`}
                key={p.id}
              >
                <div className="post-author">
                  <Link
                    to={p.isOwn ? "/profile" : `/people/${p.authorId}`}
                    state={{ from: location.pathname + location.search }}
                  >
                    <Avatar name={p.author.initials} color={p.author.color} />
                  </Link>
                  <div>
                    <Link
                      to={p.isOwn ? "/profile" : `/people/${p.authorId}`}
                      state={{ from: location.pathname + location.search }}
                    >
                      <strong>{p.author.name}</strong>
                    </Link>
                    <span>{p.author.course}</span>
                  </div>
                  <time>{p.date}</time>
                </div>
                <div className="post-meta">
                  <span>{p.category}</span>
                  {p.visibility === "private" && <span>Only me</span>}
                  {p.status && <span className="post-status">{p.status}</span>}
                </div>
                <h2>{p.title}</h2>
                <p>{p.description}</p>
                <Tags
                  items={p.skills
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean)}
                />
                {data.remote && <EvidenceFiles files={p.files} />}
                <div className="border-t border-line pt-[17px] mt-5 flex justify-between">
                  <Link
                    className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
                    to={p.isOwn ? "/profile" : `/people/${p.authorId}`}
                    state={{ from: location.pathname + location.search }}
                  >
                    View activity profile <ArrowUpRight size={15} />
                  </Link>
                  {data.remote && !p.isOwn && (
                    <button
                       className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
                      onClick={() =>
                        open("report", {
                          entity_type: "post",
                          id: p.id,
                          title: p.title,
                        })
                      }
                    >
                      Report
                    </button>
                  )}
                  {p.isOwn && (
                    <Link className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" to="/posts">
                      Edit post
                    </Link>
                  )}
                </div>
              </article>
            ))}
            {!filtered.length && (
              <Empty title="No matching posts">
                <button
                   className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
                  onClick={() => {
                    setParams({});
                  }}
                >
                  Reset filters
                </button>
              </Empty>
            )}
          </div>
        </div>
        <aside className="posts-aside">
          <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
            <span className="inline-flex p-[10px] text-brand bg-brand-soft rounded-lg">
              <FileText size={21} />
            </span>
            <div className="flex items-center gap-[8px]">
              <h2>Your activity</h2>
              <InfoHint text="Posts you publish appear on your profile too." />
            </div>
            <div className="flex justify-between text-[14px] py-3 border-b border-line text-[#66755c]">
              <span>Posts</span>
              <strong>{data.posts.length}</strong>
            </div>
            <div className="flex justify-between text-[14px] py-3 border-b border-line text-[#66755c]">
              <span>Skills in posts</span>
              <strong>
                {
                  new Set(
                    data.posts.flatMap((p) =>
                      p.skills
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    ),
                  ).size
                }
              </strong>
            </div>
            <Button asChild variant="secondary" className="w-full"><Link to="/profile">
              View your profile <ArrowUpRight size={15} />
            </Link></Button>
            <p className="!text-[13px] !text-[#64745a] leading-[1.6] m-[13px_0_0]">
              Skills in posts are kept separate from the skills listed on your profile.
            </p>
          </section>
          <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
            <span className="inline-flex p-[10px] text-brand bg-brand-soft rounded-lg">
              <Users size={21} />
            </span>
            <h2>Looking for teammates?</h2>
            <Button asChild className="w-full"><Link to="/recruitment">
              Project Recruitment <ArrowUpRight size={15} />
            </Link></Button>
          </section>
        </aside>
      </div>
    </>
  );
}
