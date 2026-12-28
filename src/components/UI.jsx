import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogClose,
} from "./ui/dialog";
import useBodyScrollLock from "../hooks/useBodyScrollLock";
import React from "react";
import {
  X,
  ArrowUpRight,
  Leaf,
  Brain,
  Shield,
  Bus,
  ChartNoAxesCombined,
  BookOpen,
  Users,
  ArrowRight,
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "./ui/button";
import { cn } from "../lib/utils";
const icons = {
  leaf: Leaf,
  brain: Brain,
  shield: Shield,
  bus: Bus,
  chart: ChartNoAxesCombined,
  book: BookOpen,
};
/**
 * Avatar tones. The data colour names (sage/lavender/peach/blue) used to be
 * standalone CSS classes with `!important` colours in styles.css — those
 * rules stay for now because ProjectCard icons use the same classes. The
 * `!` here preserves the exact same cascade: a toned avatar inside
 * .person-card / .profile-header / the sidebar still wins over those
 * contextual backgrounds, as verified by computed-style probes.
 */
const AVATAR_TONES = {
  sage: "!bg-[#e8eee0] !text-[#5c6f3d]",
  lavender: "!bg-[#ece8f7] !text-[#6f5f89]",
  peach: "!bg-[#f7eae0] !text-[#876142]",
  blue: "!bg-[#e6edf2] !text-[#54697d]",
};

/**
 * Avatar. The `avatar` class is kept as a marker: contextual sizing rules
 * in the legacy sheets (.card-bottom, .person-mini, .person-card,
 * .profile-header, .stack, .sidebar-profile) and `:not(.avatar)` byline
 * exclusions still target it. Those migrate with their parent components
 * in Phase 3; the base .avatar/.avatar.small rules are deleted (utilities
 * below replicate their exact values).
 */
export const Avatar = ({ name = "", color = "", small = false }) => (
  <span
    className={cn(
      "avatar inline-flex h-[39px] w-[39px] shrink-0 items-center justify-center rounded-[50%] border border-line bg-[#ecefe7] text-[14px] font-semibold text-[#616e5b]",
      small && "h-[27px] w-[27px] text-[13px]",
      AVATAR_TONES[color],
    )}
  >
    {name}
  </span>
);
// Empty entries are dropped so a blank skill never renders as an empty pill.
// The `tags` class stays as a marker for the one contextual rule that still
// targets it (.profile-header + .detail-grid .tags span shadow in
// premium-depth.css) and for the responsive span-size tweaks kept in the
// legacy sheets until Phase 3. Utilities replicate the final merged values
// from styles.css + workspace.css (workspace wins where they conflict).
export const Tags = ({ items = [] }) => {
  const clean = items.filter((x) => String(x ?? "").trim());
  if (!clean.length) return null;
  return (
    <div className="tags mt-[6px] flex flex-wrap gap-[6px]">
      {clean.map((x) => (
        <span
          key={x}
          className="max-w-full inline-flex items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-soft)] px-[10px] py-[5px] text-[13px] text-[#5a6b52] [overflow-wrap:anywhere] !transition-[border-color,background] !duration-[120ms] !ease-[ease] hover:border-[var(--border-strong)] hover:bg-[var(--green-light)]"
        >
          {x}
        </span>
      ))}
    </div>
  );
};
/**
 * Shared Tailwind patterns (Phase 1 of the migration).
 *
 * These class strings were copy-pasted identically across up to 17 files.
 * Each lives in exactly one component now, so changing the pattern — or
 * finishing its migration — touches one place. `cn()` (clsx + tailwind-merge)
 * resolves conflicting utilities deterministically: later class wins.
 */

/** Status pill — green by default, amber (`tone="warn"`) for gaps/under-review. */
export const StatusPill = ({ tone = "success", className, children }) => (
  <span
    className={cn(
      "inline-flex items-center whitespace-nowrap px-[10px] py-[3px] rounded-[6px] text-[13px] font-medium",
      tone === "warn"
        ? "bg-warn-soft text-warn-deep"
        : "bg-success-soft text-success-deep",
      className,
    )}
  >
    {children}
  </span>
);

/** Small count badge shown on tabs/nav (pending items, lengths). */
export const CountBadge = ({ className, children }) => (
  <span
    className={cn(
      "inline-flex items-center justify-center rounded-[6px] bg-badge-soft px-[7px] py-[2px] text-[13px] font-semibold text-badge-ink",
      className,
    )}
  >
    {children}
  </span>
);

/** Small sage label above a heading — sentence case, dot accent, not a
    tracked ALL-CAPS eyebrow (a generic AI tell). */
export const Eyebrow = ({ className, children }) => (
  <span
    className={cn(
      "inline-flex items-center gap-[6px] text-[12px] font-medium text-sage mb-2",
      className,
    )}
  >
    <span className="h-[3px] w-[3px] rounded-[50%] bg-sage" />
    {children}
  </span>
);

/**
 * Form/dialog error message (`role="alert"`).
 *
 * The `!` on these utilities is deliberate for now: legacy sheets contain
 * unlayered rules such as `.panel p` (styles.css/workspace.css) which beat
 * layered Tailwind utilities regardless of specificity. The `!` comes off
 * site-by-site in Phase 2/3 when those parent rules migrate — centralised
 * here, it is a one-line change per component context, verified by diff.
 */
export const ErrorText = ({ className, children }) => (
  <p role="alert" className={cn("!text-destructive !text-sm", className)}>
    {children}
  </p>
);

/** Small muted guidance under a form field. (`!` — see ErrorText above.) */
export const FormHint = ({ className, children }) => (
  <p className={cn("!text-xs text-faint leading-6 my-3", className)}>{children}</p>
);

// Whether a person wants to be put forward for new projects. One component so
// the wording and the amber "not available" styling stay the same everywhere.
// Built on StatusPill: previously both bg classes were emitted when closed
// and the winner depended on stylesheet order; cn() now picks the tone
// explicitly (same rendered colours, verified against the visual baseline).
export const AvailabilityBadge = ({ open = true }) => (
  <StatusPill tone={open ? "success" : "warn"}>
    {open ? "Available for projects" : "Not available"}
  </StatusPill>
);
export function ProjectCard({ project: p }) {
  const location = useLocation();
  const source = { from: location.pathname + location.search };
  const openRoles =
    p.status === "Recruiting" && p.members < p.size
      ? (p.openRoleCount ?? p.roles.length)
      : 0;
  let Icon = icons[p.icon] || BookOpen;
  return (
    <article className="project-card flex flex-col min-w-0 bg-white border border-line rounded-[16px] px-[20px] py-0 overflow-hidden shadow-xs !transition-[border-color,box-shadow,transform] !duration-[180ms] !ease-[ease]">
      <div className="project-cover flex items-center gap-[10px] min-h-[60px] px-[20px] py-[14px] m-[0_-21px_18px] bg-[var(--surface-soft)] border-b border-line" data-theme={p.icon || "book"}>
        <span className={`project-icon ${p.color} inline-flex h-[35px] w-[35px] flex-none basis-[35px] items-center justify-center rounded-[8px]`}>
          <Icon size={24} />
        </span>
        <span className="text-[#4a6b3d] text-[13px] font-medium leading-[1.4] flex-1 min-w-0">{p.category}</span>
        <span className="status flex items-center gap-[5px] text-[13px] text-[#3d6438] font-medium whitespace-nowrap" data-status={p.status}>
          <i />
          {p.status}
        </span>
      </div>
      <Link className="card-title flex items-start justify-between gap-[5px] font-semibold text-[22px] text-[#1a2e22] leading-[1.35] m-0" style={{ fontFamily: 'var(--font-display)' }} to={`/projects/${p.id}`} state={source}>
        {p.title}
        <ArrowUpRight size={17} />
      </Link>
      <p className="summary flex-1 m-[12px_0_18px] min-h-0 text-[15px] leading-[1.65] !text-[#5a6b52]">{p.summary}</p>
      <Tags items={p.skills} />
      <div className="card-bottom flex items-center justify-between gap-[10px] m-[23px_0_16px] text-[13px] text-[#5e6e56]">
        <span>
          <Avatar name={p.initials} small />
          {p.owner}
        </span>
        <span>
          <Users size={14} />
          {p.members}/{p.size}
        </span>
      </div>
      <Link className="card-foot mt-auto flex items-center justify-between gap-[10px] border-t border-line px-0 py-[15px] text-[14px] text-[#4a6b3d] !transition-[color] !duration-[120ms] !ease-[ease]" to={`/projects/${p.id}`} state={source}>
        <span>
          {openRoles} open {openRoles === 1 ? "role" : "roles"}
        </span>
        <span className="inline-flex items-center gap-[6px] text-[13px] font-semibold text-[#1f5c42]">
          View project <ArrowRight size={15} />
        </span>
      </Link>
    </article>
  );
}
export function Modal({ title, onClose, children }) {
  // Scrolling is locked here rather than by Radix so the drawer above can share
  // the same counter and opening a dialog from the drawer cannot unlock early.
  useBodyScrollLock(true);
  return (
    <Dialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <DialogContent>
        <div className="modal-heading flex items-center justify-between gap-[16px] mb-[24px] pb-[18px] border-b border-line">
          <DialogTitle>{title}</DialogTitle>
          <DialogClose asChild>
            <Button
              variant="ghost"
              className="icon-button inline-flex items-center justify-center w-[34px] h-[34px] min-w-[34px] min-h-[38px] rounded-[8px] border border-[#d8d4c6] bg-white cursor-pointer !transition-[background] !duration-[120ms] !ease-[ease]"
              aria-label="Close dialog"
            >
              <X size={20} />
            </Button>
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}
/**
 * Empty — placeholder for "nothing here yet" and for access/404 messages.
 *
 * `level` lets a full-page message keep the document outline intact (every page
 * needs one h1) while in-page placeholders stay a lower-level heading.
 */
/**
 * Empty. Utilities replicate the final merged .empty box from styles.css +
 * workspace.css (workspace wins: bg/border/radius/padding/margin).
 * The `empty` class stays as a marker for the descendant rules still in the
 * legacy sheets (.empty > svg tint, .empty h3/p spacing, .empty .primary /
 * .secondary button margins) — they migrate with their contexts in Phase 3.
 * Base .empty rules in both sheets are deleted.
 */
export function Empty({ title, children, level = 3 }) {
  const Heading = `h${level}`;
  return (
    <div className="empty my-[24px] rounded-[12px] border border-dashed border-[#c4d5b2] bg-[#edf2e5] px-5 py-[50px] text-center text-[var(--muted)]">
      <BookOpen size={28} />
      <Heading>{title}</Heading>
      {children}
    </div>
  );
}
/**
 * Heading. Utilities replicate the final merged .page-heading box
 * (styles.css layout + workspace.css border/padding/margin). Both marker
 * classes stay: `page-heading` still drives the responsive h1 sizing and
 * .primary tweaks, `heading-actions` the responsive wrap and >.primary
 * rule — all kept in the legacy sheets until Phase 3. Base rules deleted;
 * one dead styles.css copy (.page-heading align-items at ≤950px, always
 * overridden by the later workspace sheet) deleted with them, verified by
 * computed-style probes at desktop and mobile widths.
 */
export function Heading({ title, description, children }) {
  return (
    <div className="page-heading mb-[28px] flex items-center justify-between gap-[20px] border-b border-line pb-[24px]">
      <div>
        <h1>{title}</h1>
        {description && <p className="text-[16px] text-muted-foreground mt-[8px] leading-7">{description}</p>}
      </div>
      <div className="inline-flex items-center gap-[10px]">{children}</div>
    </div>
  );
}
