# Plan 01 — Remove Unlayered Shell Overrides & Legacy Topbar Hexes

**Base commit:** `ae94f4e` (with local palette/layout edits)
**Surface:** Student Workspace Shell (`WorkspaceSidebar.jsx`, `WorkspaceTopbar.jsx`, `workspace.css`)

## Goal
Ensure the workspace shell (`WorkspaceSidebar` and `WorkspaceTopbar`) uses the single `:root` / `@theme` palette (`--ink`, `--muted`, `--border`, `--green`) and readable `12px+` typography without unlayered `.workspace-v2` rules overriding Tailwind utilities.

## Exact Changes
1. **`src/workspace.css` (lines 93–118):**
   - Remove the stale unlayered rules for:
     - `.workspace-v2 .prototype-label > span`
     - `.workspace-v2 .sidebar-bottom > .text-link` (`color: #8fb89a; font-size: var(--fs-10); margin: 0 8px 16px;`)
     - `.workspace-v2 .sidebar-profile strong` (`color: #f0f5e8; font-size: var(--fs-11);`)
     - `.workspace-v2 .sidebar-profile div span` (`color: #9fb893; font-size: var(--fs-8);`)
     - `.workspace-v2 .sidebar-profile > svg` (`color: #8fa889;`)
   - Move any needed sidebar profile text styling (`text-white font-semibold text-[14px]` for name, `text-[#b9c7be] text-[12px]` for course/year, `text-[#b9c7be]` for settings icon) directly onto `WorkspaceSidebar.jsx` so Tailwind utilities are not blocked by unlayered CSS.

2. **`src/components/layout/WorkspaceTopbar.jsx` (lines 42–69):**
   - Replace `border-[#d8d4c6]` on the menu `.icon-button` with `border-line`.
   - Replace `text-[#65755f]` on the breadcrumb wrapper with `text-muted-foreground`.
   - Replace `text-[#6c7868]` on the `/` separator with `text-border-strong` (or `text-muted-foreground`).
   - Replace `text-[#344c35]` on the active breadcrumb `<strong>` with `text-ink`.
   - Replace `text-[#506649]` and `bg-[#839465]` on the workspace context pill with `text-muted-foreground` and `bg-muted-foreground` (or `bg-brand` when `data.remote`).

## Verification
- Run `npm run lint` (must pass with 0 errors, 0 warnings).
- Run `npm run build` (must succeed cleanly).
- Inspect `/` on desktop (`> 1024px`) and mobile (`<= 700px`) to confirm sidebar profile text is readable (`>= 12px`, high contrast) and topbar borders/text match the `:root` palette.
