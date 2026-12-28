# Plan 03 — Align Mobile Sidebar Close Button Border to `border-line`

**Base commit:** `ae94f4e` (with local palette/layout edits)
**Surface:** Mobile Workspace Drawer (`WorkspaceSidebar.jsx`)

## Goal
Ensure the mobile sidebar close button uses the shared `--border` token (`border-line`) instead of a hardcoded `#d8d4c6` border.

## Exact Changes
1. **`src/components/layout/WorkspaceSidebar.jsx` (line 59):**
   - Replace `border-[#d8d4c6]` on `.sidebar-close` with `border-line`.

## Verification
- Run `npm run lint` and `npm run build`.
- Inspect the mobile drawer (`<= 700px`) to confirm the close button border matches `--border`.
