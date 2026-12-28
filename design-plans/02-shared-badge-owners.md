# Plan 02 — Consolidate Dashboard & ProjectCard Badges onto Shared Primitives

**Base commit:** `ae94f4e` (with local palette/layout edits)
**Surface:** Home Dashboard & Shared Card Primitives (`Dashboard.jsx`, `UI.jsx`)

## Goal
Route every count pill and status pill on the Home Dashboard and `ProjectCard` through the shared `CountBadge` and `StatusPill` owners in `src/components/UI.jsx`.

## Exact Changes
1. **`src/components/UI.jsx`:**
   - Extend `CountBadge` (lines 112–120) to accept an optional `tone` prop (`"default"` | `"warn"`), defaulting to `"default"` (`bg-badge-soft text-badge-ink`) and using `bg-warn-soft text-warn-deep` when `tone="warn"`.
   - In `ProjectCard` (line 184), replace the bespoke `<span className="status ..."><i />{p.status}</span>` markup with `<StatusPill tone={p.status === "Recruiting" ? "success" : "warn"}>` (preserving the status dot if desired, or keeping `StatusPill` uniform across all cards).

2. **`src/pages/Dashboard.jsx`:**
   - In `Needs your attention` (line 134), replace the inline `<span className="inline-flex ... bg-warn-soft ... text-warn-deep">` count badge with `<CountBadge tone="warn">`.

## Verification
- Run `npm run lint` (must pass with 0 errors, 0 warnings).
- Run `npm run build` (must succeed cleanly).
- Inspect `/` and `/projects` to verify all count and status pills share consistent `rounded-[6px]` radius, padding, and token colors.
