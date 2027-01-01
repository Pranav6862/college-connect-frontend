import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, Plus, SlidersHorizontal } from "lucide-react";
import { discoverProjects } from "../../services/projectSearch";
import useQueryState from "../../hooks/useQueryState";
import { allProjects } from "../../services/workspaceCatalog";
import { Heading, ProjectCard, Empty } from "../../components/UI";
import { Button } from "../../components/ui/button";
import { Input } from "@/components/ui/input";

export default function ExploreProjects({ data, open }) {
  const [, setParams] = useSearchParams();
  const [q, setQ] = useQueryState("q", "");
  const [category, setCategory] = useQueryState("category", "All categories");
  const [status, setStatus] = useQueryState("status", "All statuses");
  const [skill, setSkill] = useQueryState("skill", "");
  const [size, setSize] = useQueryState("size", "Any team size");
  const [sort, setSort] = useQueryState(
    "sort",
    data.remote ? "Newest" : "Default order",
  );
  const [showMore, setShowMore] = useState(
    () => Boolean(skill || size !== "Any team size"),
  );
  const hasActiveFilters =
    q.trim() !== "" ||
    category !== "All categories" ||
    status !== "All statuses" ||
    skill.trim() !== "" ||
    size !== "Any team size" ||
    sort !== (data.remote ? "Newest" : "Default order");
  let all = allProjects(data);
  const result = discoverProjects(all, {
    q,
    category,
    status,
    skill,
    size,
    sort,
  });
  return (
    <>
      <Heading
        title="Explore Projects"
        description="Browse open projects and find ones that fit your skills and interests."
      >
        <Button  onClick={() => open("requirement")}>
          <Plus size={16} />
          Post a Project Requirement
        </Button>
      </Heading>
      <div className="rounded-[16px] border border-line bg-white p-[20px] mb-[24px]">
        <div className="flex items-center gap-[10px] rounded-[8px] border border-line pl-[14px] text-[#6c7868] focus-within:outline-2 focus-within:outline-solid focus-within:outline-[var(--ring)] focus-within:outline-offset-2">
          <Search size={18} />
          <Input
            aria-label="Search projects" className="flex-1 border-0 bg-transparent text-[15px]"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by title, topic, or skill"
          />
        </div>
        <div className="filter-row flex flex-wrap items-center gap-[10px] max-[700px]:gap-[8px] mt-[16px]">
          <select
            aria-label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {["All categories", ...new Set(all.map((p) => p.category))].map(
              (x) => (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
          <select
            aria-label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {["All statuses", "Recruiting", "In progress", "Completed"].map(
              (x) => (
                <option key={x}>{x}</option>
              ),
            )}
          </select>
          {showMore && (
            <>
              <Input
                className="h-[46px]"
                aria-label="Filter skills"
                placeholder="Skill, e.g. React"
                value={skill}
                onChange={(e) => setSkill(e.target.value)}
              />
              <select
                aria-label="Team size"
                value={size}
                onChange={(e) => setSize(e.target.value)}
              >
                {["Any team size", "Small teams (2–4)", "Larger teams (5+)"].map(
                  (x) => (
                    <option key={x}>{x}</option>
                  ),
                )}
              </select>
            </>
          )}
          {hasActiveFilters && (
            <button
               className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
              onClick={() => {
                setParams({});
              }}
            >
              Reset filters
            </button>
          )}
          {/* Disclosure toggle sits last, pinned to the right edge
              (ml-auto) so it stays the rightmost control even when
              the row wraps or Reset filters appears. */}
          <button
            type="button"
            className="inline-flex ml-auto min-h-[46px] items-center gap-[6px] px-[12px] py-[8px] rounded-[8px] border border-line bg-surface-soft text-ink text-[13px] font-medium hover:bg-brand-soft"
            aria-expanded={showMore}
            onClick={() => setShowMore((v) => !v)}
          >
            <SlidersHorizontal size={14} />
            {showMore ? "Fewer filters" : "More filters"}
          </button>
        </div>
      </div>
      <div className="results-line flex items-center justify-between mt-[20px] mb-[18px] text-[14px] text-[#5d7053] max-[700px]:gap-[10px]">
        <span role="status" aria-live="polite">
          <strong>{result.length}</strong>{" "}
          {result.length === 1 ? "project" : "projects"}
          {result.length !== all.length ? ` of ${all.length}` : ""}
        </span>
        <span className="inline-flex items-center gap-[8px]">
          <span className="text-muted-foreground">Sort</span>
          <select
            aria-label="Sort projects"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            {[
              data.remote ? "Newest" : "Default order",
              "Title A–Z",
              "Most open seats",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </span>
      </div>
      {result.length ? (
        <div className="explore-grid grid grid-cols-[repeat(3,minmax(0,1fr))] gap-[16px] items-stretch">
          {result.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      ) : (
        <Empty title="No matching projects">
          <p>Try a broader topic or remove a filter.</p>
          <Button  variant="secondary" onClick={() => setParams({})}>
            Clear search & filters
          </Button>
        </Empty>
      )}
    </>
  );
}
