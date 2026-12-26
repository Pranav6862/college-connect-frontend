# College Connect Frontend — Team Guide

A quick reference for navigating and editing the codebase.

## 1. Running the App

```sh
npm install        # install dependencies
npm run dev        # start dev server at http://localhost:5173
npm run build      # production build into dist/
npm run serve      # build and preview dist/ locally
npm run lint       # run ESLint across the project
```

The app runs in **local prototype** mode using sample data in `src/data/mock.js` — no backend or database is needed.

---

## 2. Folder Structure

- `src/App.jsx` — Main application shell (sidebar, topbar, modals, toasts, role switching).
- `src/AppRoutes.jsx` — All route definitions (`/`, `/projects`, `/teams`, `/skills`, `/faculty`, `/admin`, etc.).
- `src/pages/` — Full-page screens:
  - `Dashboard.jsx`, `Recruitment.jsx`, `Workshops.jsx`, `StudentPosts.jsx`, `SkillGaps.jsx`, `StudentSkillGaps.jsx`, `Account.jsx`
  - `discover/` — `ExploreProjects.jsx`, `ProjectDetail.jsx`, `FindTeammates.jsx`, `PersonProfile.jsx`
  - `workspace/` — `MyTeams.jsx`, `MyApplications.jsx`, `MyPosts.jsx`, `MyPortfolio.jsx`, `MyProfile.jsx`, `SkillExchange.jsx`
  - `manage/` — `LandingPage.jsx`, `FacultyWorkspace.jsx`, `AdminConsole.jsx`
- `src/components/` — Reusable UI blocks:
  - `layout/` — `WorkspaceSidebar.jsx`, `WorkspaceTopbar.jsx`, `MobileBottomNav.jsx`, `AppDialogs.jsx`, `Toast.jsx`
  - `experience/` — Intentional 3D / depth visuals (`CollaborationVisual.jsx`, `DepthMark.jsx`, Three.js scene files)
  - `ui/` — Base shadcn/ui primitives (`button.jsx`, `dialog.jsx`, `input.jsx`, `tabs.jsx`, `textarea.jsx`)
  - `UI.jsx` — Shared cards/badges (`ProjectCard`, `Avatar`, `Tags`, `AvailabilityBadge`, `Modal`)
  - `Forms.jsx` — Create/edit modal forms
- `src/data/` — Navigation config (`navigation.js`) and sample data (`mock.js`, `community.js`).
- `src/services/` — Local state store (`localWorkspaceStore.js`), matching/search helpers, and API client (`api.js`).
- `src/hooks/` — Custom hooks (`useWorkspaceData.js`, `useMediaQuery.js`, `useQueryState.js`, etc.).

---

## 3. Where Styles Live (Load Order in `src/main.jsx`)

1. `src/mobile/mobile.css` — Mobile/Capacitor adjustments
2. `src/styles.css` — Base design tokens (`:root` colors, font sizes, radii) and core component styles
3. `src/workspace.css` — Workspace shell, sidebar, dashboard, and discovery overrides
4. `src/premium-depth.css` — Landing hero and 3D/depth visual styles
5. `src/account.css` — Account/sign-in page styles
6. `src/tailwind.css` — Tailwind CSS v4 utilities (loaded last)

**Tip:** When changing colors or corner radii, check `:root` at the top of `src/styles.css` first.
