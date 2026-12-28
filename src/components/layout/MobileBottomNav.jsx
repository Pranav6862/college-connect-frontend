import React from "react";
import { Link } from "react-router-dom";

/**
 * MobileBottomNav
 *
 * Thumb-reachable tab bar shown on small screens. It mirrors the primary
 * sidebar sections but is capped at a few items by data/navigation.js so the
 * bar stays readable on a phone.
 *
 * Props
 *   nav             navigation sections
 *   activeSection   the section for the current route
 *   pending         pending invitation count (dot badge on Teams)
 */
export default function MobileBottomNav({ nav, activeSection, pending }) {
  return (
    <nav className="mobile-bottom-nav hidden [@media(max-width:700px)]:flex fixed inset-x-0 bottom-0 bg-surface border-t border-line items-stretch justify-around z-[25] gap-[2px] p-[6px_4px_calc(8px_+_env(safe-area-inset-bottom))]" aria-label="Mobile main navigation">
      {nav.map(({ id, path, icon: Icon, label }) => (
        <Link
          key={id}
          to={path}
          className={`flex flex-1 flex-col items-center justify-center gap-[5px] p-[8px_2px] min-h-[58px] text-[13px] leading-[1.3] rounded-[6px] text-center ${activeSection?.id === id ? "bg-[#e4efe6] text-[#1f5c42] font-semibold" : "text-muted-foreground"}`}
          aria-current={activeSection?.id === id ? "page" : undefined}
        >
          <span className="relative flex">
            <Icon size={20} />
            {id === "teams" && pending > 0 && <i className="absolute right-[-4px] top-0 w-[5px] h-[5px] rounded-[50%] bg-[var(--green)]" />}
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
}
