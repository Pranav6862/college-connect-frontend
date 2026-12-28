import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Plus, Search, Users } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "@/components/ui/input";

export default function DashboardHero({ name, open }) {
  const navigate = useNavigate();
  return (
    <>
      <section className="dashboard-hero relative pb-[28px] mb-[36px] border-b border-line" aria-label="Workspace overview">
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
          className="dashboard-search flex items-center gap-[12px] h-[50px] p-[6px_10px_6px_16px] bg-white border border-line rounded-[10px] text-muted-foreground shadow-xs"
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
        
      </section>
    </>
  );
}
