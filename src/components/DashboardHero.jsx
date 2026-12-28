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
  {
    to: "/projects",
    icon: Compass,
    title: "Explore projects",
    subtitle: "Find your next opportunity",
  },
  {
    to: "/teams",
    icon: FolderKanban,
    title: "Your teams",
    subtitle: "Keep your work moving",
  },
  {
    to: "/skills",
    icon: Handshake,
    title: "Skill Exchange",
    subtitle: "Learn something. Share something.",
  },
];

export default function DashboardHero({ name, open }) {
  const navigate = useNavigate();
  return (
    <>
      <section className="dashboard-hero p-[36px] bg-white border border-line rounded-[24px] shadow-sm mb-[24px]" aria-label="Workspace overview">
        <DepthMark className="dashboard-depth-mark" />
        <div className="hero-eyebrow flex justify-between items-center gap-[12px] mb-[24px]">
          <span className="workspace-label inline-flex items-center gap-[8px] text-[12px] text-[#4a6b3d] font-medium tracking-[0.8px]">
            <span /> Campus workspace
          </span>
          <span className="text-[13px] text-[#6c7868] font-medium tracking-[0.8px] block mb-[11px]">
            {new Intl.DateTimeFormat("en", {
              weekday: "long",
              month: "short",
              day: "numeric",
            }).format(new Date())}
          </span>
        </div>
        <div className="dashboard-heading flex items-center justify-between gap-[20px] m-[0_0_24px]">
          <div>
            <h1>
              Welcome back, {name.split(" ")[0]}
              <span className="text-brand">.</span>
            </h1>
            <p className="dashboard-subtitle !text-[#4a6b3d] text-[16px] mt-[10px] mb-0 leading-[1.6]">
              Good ideas start with the right people.
            </p>
          </div>
          <div className="inline-flex items-center gap-[10px] home-create-actions">
            <Button variant="secondary" onClick={() => open("requirement")} className="text-sm">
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
          className="dashboard-search flex items-center gap-[12px] h-[52px] p-[6px_10px_6px_16px] m-0 bg-white border border-line rounded-[16px] text-[#6b7d60] shadow-sm"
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
          <Search size={20} />
          <Input
            name="search"
            aria-label="Search projects"
            placeholder="What would you like to work on?"
          />
          <button
            type="submit"
             className="search-submit w-[36px] min-w-[36px] h-[36px] grid place-items-center bg-[#1f5c42] text-white rounded-[8px]"
            aria-label="Find projects"
          >
            <ArrowRight size={19} />
          </button>
        </form>
      </section>
      <nav className="workspace-shortcuts grid grid-cols-[repeat(3,minmax(0,1fr))] border border-line rounded-[24px] bg-white shadow-xs mb-[28px]" aria-label="Workspace shortcuts">
        {shortcuts.map(({ to, icon: Icon, title, subtitle }) => (
          <Link to={to} key={to}>
            <span className="shortcut-icon flex-[0_0_42px] h-[42px] w-[42px] grid place-items-center bg-[var(--green-light)] text-[#1f5c42] rounded-[12px]">
              <Icon size={21} />
            </span>
            <span>
              <strong style={{ fontFamily: 'var(--font-display)' }}>{title}</strong>
              <small>{subtitle}</small>
            </span>
            <ArrowUpRight size={16} />
          </Link>
        ))}
      </nav>
    </>
  );
}
