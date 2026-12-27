import React from "react";
import { Link } from "react-router-dom";
import { FileText, ArrowUpRight } from "lucide-react";
import { Tags } from "./UI";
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
    <section className="panel activity-profile">
      <div className="section-heading">
        <h2>
          <FileText size={17} />
          Activity & Learning
        </h2>
        {own && (
          <Link to="/posts">
            Manage posts <ArrowUpRight size={15} />
          </Link>
        )}
      </div>
      <p className="evidence-notice">
        Built from published posts. Mentioned skills are not verified expertise.
      </p>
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
                <span className="block text-xs uppercase font-semibold tracking-[0.5px] text-[#68745e] mb-2">
                  {post.category} · {post.date}
                </span>
                <h3>{post.title}</h3>
                <span className="text-[13px] text-[#68795b]">{post.skills}</span>
              </div>
              <ArrowUpRight size={15} />
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-activity pt-4 pb-[3px]">
          <p>No activity published yet. Learning updates count, too.</p>
          {own && (
            <Link className="text-link" to="/posts">
              Create your first post
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
