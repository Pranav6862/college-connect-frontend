import React from "react";
import { Link } from "react-router-dom";
import { CountBadge } from "./UI";
export default function SectionNavigation({ section, pathname, pending }) {
  if (!section?.items.length) return null;
  const selectedPath = pathname.startsWith("/projects/")
    ? section.id === "teams"
      ? "/recruitment"
      : section.id === "projects"
        ? "/faculty"
        : "/projects"
    : pathname.startsWith("/people/")
      ? "/teammates"
      : pathname;
  return (
    <nav
      className="section-navigation inline-flex items-center max-w-full bg-[#e9eee2] border border-line rounded-[8px] gap-[3px] p-[4px] m-[0_0_27px] overflow-x-auto [scrollbar-width:thin]"
      aria-label={`${section.label} sections`}
    >
      {section.items.map(([url, label]) => (
        <Link
          to={url}
          key={url}
          className={url === selectedPath ? "active" : ""}
          aria-current={url === selectedPath ? "page" : undefined}
        >
          {label}
          {url === "/applications" && pending > 0 && (
            <CountBadge>{pending}</CountBadge>
          )}
        </Link>
      ))}
    </nav>
  );
}
