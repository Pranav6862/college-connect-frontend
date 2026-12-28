import React from "react";
import { Link } from "react-router-dom";
import { FileText, ArrowUpRight } from "lucide-react";
import { Tags } from "./UI";
import InfoHint from "./InfoHint";
export default function ActivityProfile({ posts, own = false }) {
  const skills = [
    ...new Set(
      posts.flatMap((p) =>
        (p.skills || "")
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean),
      ),
    ),
  ];
  return (
    <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] activity-profile">
      <div className="section-heading flex flex-wrap items-center justify-between gap-[12px] mb-[20px]">
        <div className="flex min-w-0 items-center gap-[8px]">
          <h2>
            <FileText size={17} />
            Activity & Learning
          </h2>
          <InfoHint align="endAlways" text="Built from published posts. Mentioned skills are not verified expertise." />
        </div>
        {own && (
          <Link to="/posts">
            Manage posts <ArrowUpRight size={15} />
          </Link>
        )}
      </div>
      {skills.length > 0 && (
        <>
          <h3>Skills explored in posts</h3>
          <Tags items={skills} />
        </>
      )}
      {posts.length ? (
        <div className="profile-timeline mt-5">
          {posts.map((post) => (
            <Link
              to={`${own ? "/posts" : "/student-posts"}#post-${post.id}`}
              key={post.id}
            >
              <span className="w-[7px] h-[7px] flex-shrink-0 bg-[#8aa574] rounded-full mt-[5px]" />
              <div>
                <span className="mb-2 block text-[12px] font-medium text-sage">
                  {post.category} · {post.date}
                </span>
                <h3>{post.title}</h3>
                <span className="text-[14px] text-[#68795b]">{post.skills}</span>
              </div>
              <ArrowUpRight size={15} />
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-activity pt-4 pb-[3px]">
          <p>No activity published yet. Learning updates count, too.</p>
          {own && (
            <Link className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" to="/posts">
              Create your first post
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
