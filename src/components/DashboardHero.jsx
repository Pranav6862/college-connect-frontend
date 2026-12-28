import React from "react";
import DepthMark from "./experience/DepthMark";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  FolderKanban,
  Handshake,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "@/components/ui/input";

const shortcuts = [
  { to: "/projects", icon: Compass, title: "Explore projects" },
  { to: "/teams", icon: FolderKanban, title: "Your teams" },
  { to: "/skills", icon: Handshake, title: "Skill Exchange" },
];

export default function DashboardHero({ name, open }) {
  const navigate = useNavigate();
  return (
    <>
      <section className="dashboard-hero relative pb-[24px] mb-[28px] border-b border-line" aria-label="Workspace overview">
        <div className="hero-eyebrow flex justify-between items-center gap-[12px] mb-[10px]">
          <DepthMark className="dashboard-depth-mark" />
          <span className="text-[13px] text-muted-foreground font-medium ml-auto">
            {new Intl.DateTimeFormat("en", {
              weekday: "long",
              month: "short",
              day: "numeric",
            }).format(new Date())}
          </span>
        </div>
        <div className="dashboard-heading relative z-10 flex flex-wrap items-center justify-between gap-[16px_20px] m-[0_0_20px]">
          <div>
            <h1>Welcome back, {name.split(" ")[0]}</h1>
            <p className="dashboard-subtitle !text-muted-foreground text-[15px] mt-[6px] mb-0 leading-[1.55]">
              Search open projects or start a team requirement.
            </p>
          </div>
          <div className="inline-flex items-center gap-[10px] home-create-actions">
            <Button onClick={() => open("requirement")} className="text-sm">
              <Users size={16} />
              Post a Project Requirement
            </Button>
            <Button variant="ghost" onClick={() => open("post")} className="text-sm text-muted-foreground hover:text-ink">
              <Plus size={16} />
              Create Post
            </Button>
          </div>
        </div>
        <form
          className="dashboard-search flex items-center gap-[12px] h-[50px] p-[6px_10px_6px_16px] m-[0_0_16px] bg-white border border-line rounded-[10px] text-muted-foreground shadow-xs"
          onSubmit={(event) => {
            event.preventDefault();
            const search = new FormData(event.currentTarget)
              .get("search")
              .trim();
            navigate(
              search
                ? `/projects?q=${encodeURIComponent(search)}`
                : "/projects",
            );
          }}
        >
          <Search size={19} />
          <Input
            name="search"
            aria-label="Search projects"
            placeholder="What would you like to work on?"
          />
          <button
            type="submit"
            className="search-submit w-[36px] min-w-[36px] h-[36px] grid place-items-center bg-brand text-white rounded-[8px] hover:bg-brand-dark"
            aria-label="Find projects"
          >
            <ArrowRight size={18} />
          </button>
        </form>
        <nav className="grid grid-cols-3 bg-white border border-line rounded-[10px] divide-x divide-line [@media(max-width:700px)]:grid-cols-1 [@media(max-width:700px)]:divide-x-0 [@media(max-width:700px)]:divide-y" aria-label="Workspace shortcuts">
          {shortcuts.map(({ to, icon: Icon, title }) => (
            <Link
              to={to}
              key={to}
              className="flex items-center gap-[10px] px-[16px] py-[12px] text-[14px] font-medium text-ink hover:bg-surface-soft transition-colors first:rounded-l-[10px] last:rounded-r-[10px] [@media(max-width:700px)]:first:rounded-l-none [@media(max-width:700px)]:last:rounded-r-none"
            >
              <Icon size={17} className="text-brand shrink-0" />
              <span className="flex-1 truncate">{title}</span>
              <ArrowUpRight size={15} className="text-muted-foreground" />
            </Link>
          ))}
        </nav>
      </section>
    </>
  );
}
