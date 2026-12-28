# Personalized Learning Map — college-connect-frontend

This map is tailored to **your repo** — every video and concept is tied to the
actual files, patterns, and architectural decisions in this codebase. Follow it
top to bottom to understand every line of code.

---

## Your Codebase at a Glance

| Layer | Files | What It Does |
|---|---|---|
| **Entry** | `src/main.jsx`, `vite.config.js` | Mounts React, loads CSS, configures router (hash vs browser), sets up Vite + Tailwind plugin + `@/` alias |
| **Shell** | `src/App.jsx` | Wires the whole app: sidebar, topbar, mobile nav, toasts, dialogs, role logic, workspace data hook |
| **Routes** | `src/AppRoutes.jsx` | 17 routes mapping URLs to page components, `canOpenRoute` role guard |
| **Hooks** | `src/hooks/*.js` (6 files) | `useWorkspaceData`, `useMediaQuery`, `useNotificationPoll`, `useQueryState`, `useBodyScrollLock`, `useAccountAccess` |
| **Services** | `src/services/*.js` (11 files) | API layer, workspace data mapping, local storage, skill matching, concurrency, focus trap, profile signals, etc. |
| **Components** | `src/components/*` (24 files) | UI primitives, layout, experience (3D), account, forms |
| **Pages** | `src/pages/*` (17 files) | Dashboard, Workshops, SkillGaps, StudentPosts, MyProfile, MyTeams, etc. |
| **Mobile** | `src/mobile/*` (4 files) | Capacitor native bridge: config, files, lifecycle, CSS |
| **Data** | `src/data/*.js` (3 files) | Mock workspace data, navigation structure |
| **Styling** | `src/*.css` (5 files) | `styles.css` (main), `workspace.css`, `premium-depth.css`, `account.css`, `tailwind.css` (`@theme` tokens) |

### Core Architectural Patterns in This Repo

1. **The Workspace Contract** — Every page receives `{ data, update, open, notify, role, pending }` from `useWorkspaceData()`. `data` is the whole workspace object; `update(key, value)` persists a change; `notify()` shows a success toast.

2. **Two-Mode Data** — Local mode (localStorage, no sign-in) vs remote mode (PostgreSQL via FastAPI). `useWorkspaceData` switches between them transparently.

3. **Serialised Write Queue** — Rapid edits are queued in a promise chain so the API receives them in order. No optimistic UI that could diverge from the server.

4. **Role-Based Access** — `canOpenRoute(role, pathname)` gates `/faculty` and `/admin` routes client-side; the server enforces it independently.

5. **Snake_case → camelCase Translation** — `workspaceApi.js` is the single place that converts database columns to UI objects.

6. **Hybrid CSS + Tailwind** — `@theme` in `tailwind.css` mirrors `:root` variables in `styles.css`. Unlayered CSS in `workspace.css` overrides Tailwind utilities (v4 cascade).

7. **Native/Web Dual Target** — `isNative()` from `mobile/config.js` switches behavior for Capacitor mobile builds vs browser.

---

## Phase 1: Foundations — Understand React, JSX, and Hooks

**Goal:** Be able to read any `.jsx` file and understand what it renders and why.

### Video 1: React 19 Full Course (SuperSimpleDev)
**Link:** https://www.youtube.com/watch?v=TtPXvEcE11E
**Duration:** ~11.5 hours
**Watch:** Sections 1–4 (up to ~4h50) — React Basics, Components/Props, State/Event Handlers, CSS with React/Hooks

**What to focus on while watching:**
- **JSX** → Your every `.jsx` file. `src/components/UI.jsx`, `src/pages/Dashboard.jsx`
- **Components & Props** → How pages receive the workspace contract. `AppRoutes.jsx` passes `{ data, update, open, notify, role, pending }` to each page
- **useState** → Toast state in `App.jsx` (`const [toast, setToast] = useState("")`), role state, edit mode in `MyProfile.jsx`
- **useEffect** → Session restore in `App.jsx`, notification polling in `useNotificationPoll.js`, scroll lock in `useBodyScrollLock.js`
- **useCallback** → `fail()` and `notify()` in `App.jsx` are wrapped in `useCallback` so children can depend on them stably
- **Custom hooks** → Your `src/hooks/` folder. The video's Section 4 shows how to extract logic into `use*` functions

**Apply after watching:** Open `src/App.jsx` and trace: where does `toast` state live, who sets it, who renders it. Then open `src/hooks/useWorkspaceData.js` and identify each `useState`/`useCallback`/`useRef`.

---

## Phase 2: Routing & App Architecture

**Goal:** Understand how URLs map to pages, how roles gate access, and how the shell is structured.

### Video 2: React Router 7 Tutorial (Robin Wieruch)
**Link:** https://www.robinwieruch.de/react-router/
**Duration:** ~45 min

**What to focus on while watching:**
- **`<Routes>` / `<Route>`** → Your `AppRoutes.jsx` — all 17 routes are declared here
- **Dynamic routes** (`/projects/:id`) → Your `src/pages/discover/ProjectDetail.jsx` and `/people/:id` → `PersonProfile.jsx`
- **`useNavigate` / `useLocation`** → `App.jsx` uses both for role detection and programmatic navigation
- **`BrowserRouter` vs `HashRouter`** → Your `main.jsx` switches between them based on `VITE_ROUTER` env var for GitHub Pages compatibility
- **Nested routes / Outlet** → Not used in your app (you use a flat route list), but understanding the pattern helps you read the structure

**Apply after watching:** Open `src/AppRoutes.jsx`. Trace the `canOpenRoute` function — how does it gate `/faculty/*` and `/admin/*`? Then open `src/data/navigation.js` and see how the sidebar items map to these routes.

### Video 3: React Router 7 Deep Dive (supplementary)
**Link:** Search YouTube for "React Router v7 data loading actions" — covers the data-loading patterns
**Why:** Your app loads data via `useWorkspaceData` rather than route-level data loading, but understanding the pattern clarifies why the architecture chose a centralised hook instead.

---

## Phase 3: The Data Layer — Services, API, and State

**Goal:** Understand how data flows from the server to the UI, and the local prototype mode.

### Video 4: React Custom Hooks Patterns
**Link:** https://dev.to/aon_infotech_3a1b6ff525fc/custom-react-hooks-extracting-and-reusing-stateful-logic-23mh (includes video)
**Duration:** ~30 min

**What to focus on while watching:**
- **`useLocalStorage`** → Your `src/services/localWorkspaceStore.js` — loads/saves the prototype workspace to localStorage
- **`useMediaQuery`** → Your `src/hooks/useMediaQuery.js` — uses `useSyncExternalStore` (a React 18+ API) instead of `useState`+`useEffect`. Compare the video's version with yours — yours is more modern
- **Extracting hooks** → `useWorkspaceData` is the biggest example: it encapsulates data loading, saving, the write queue, and mode switching into one hook
- **`useCallback` for stable references** → In `useWorkspaceData`, `update`, `connect`, `disconnect` are all wrapped in `useCallback` so they don't change identity on every render

**Apply after watching:** Open `src/hooks/useWorkspaceData.js` and trace the full lifecycle:
1. Initial state: `loadData()` (local mode) or `anonymousNativeWorkspace()` (native)
2. `connect(session)` — fetches from server, switches to remote mode
3. `update(key, value)` — local mode: setState directly. Remote mode: queue a `persistField` call, then re-fetch
4. `writes` ref — a promise chain that serialises all writes

### Video 5: Fetch API & AbortController (supplementary)
**Search:** "React fetch API AbortController timeout tutorial 2025"
**Why:** Your `src/services/api.js` uses `AbortController` for request timeouts, `credentials: "include"` for cookies, CSRF tokens, and FormData for file uploads. This video covers the exact fetch patterns used.

**Apply after watching:** Open `src/services/api.js`. Trace the `request()` function: how does it handle CSRF, timeouts, 401s, and error messages? Then open `src/services/workspaceApi.js` and see how `persistField()` maps UI field changes to specific API endpoints (POST/PUT/PATCH/DELETE).

---

## Phase 4: Styling — Tailwind v4 + Hybrid CSS

**Goal:** Understand the CSS architecture and the conversion you've been doing.

### Video 6: Tailwind CSS v4 Setup in React + Vite
**Link:** https://www.youtube.com/watch?v=RjzTBfX79Cc
**Duration:** ~15 min

**What to focus on while watching:**
- **`@tailwindcss/vite` plugin** → Your `vite.config.js` uses exactly this
- **`@import "tailwindcss"`** → Your `src/tailwind.css` uses this plus layered imports (`theme.css`, `base.css`, `utilities.css`)
- **`@theme` directive** → Your `tailwind.css` defines `--color-surface`, `--color-ink`, `--color-line`, etc. These generate `bg-surface`, `text-ink`, `border-line` utilities. The video shows how this works
- **Arbitrary values** (`text-[11px]`, `grid-cols-[1.5fr_1fr]`) → These are used throughout your Batch 1–2 Tailwind conversions. The video covers the syntax

**Critical supplementary reading:** [Tailwind CSS v4.0 blog post](https://tailwindcss.com/blog/tailwindcss-v4)
**Why:** This explains the **cascade behavior** you encountered during conversion — that utilities live in a layer, and unlayered CSS (your `workspace.css`) overrides them. This is why `.home-create-actions { gap: 8px }` in `workspace.css` beats Tailwind's `gap-[10px]`.

**Apply after watching:** Open `src/tailwind.css` and read the `@theme` block. Every variable there maps to a `:root` variable in `styles.css`. Then open `src/styles.css` and find a class you converted in Batch 1 or 2 — verify you understand why the Tailwind utility works (or doesn't) for that element.

---

## Phase 5: Project-Unique Patterns (No Generic Video Covers These)

**Goal:** Understand the patterns in your repo that you won't find in any tutorial.

### 5a. The Workspace Contract & Two-Mode Data
**No video covers this — it's specific to your app. Read this:**

Your `App.jsx` calls `useWorkspaceData(fail)` and receives:
```js
{ data, update, saving, restoring, connect, disconnect, settleRestore, afterWrites, applyData }
```

These are passed down to every page via `AppRoutes.jsx` as `props`. Every page does:
```js
function MyProfile({ data, update, notify }) {
  // data.profile → current profile
  // update("profile", newProfile) → saves it
  // notify("Profile saved") → shows toast
}
```

**Two modes:**
- **Local mode** (`data.remote === false`): Data lives in `localStorage` via `localWorkspaceStore.js`. Changes are instant (just `setState`). Used for the prototype/demo.
- **Remote mode** (`data.remote === true`): Data comes from PostgreSQL via FastAPI. Changes go through `persistField()` → API call → re-fetch. Used when signed in.

**The write queue:** In remote mode, `update()` queues writes in a promise chain (`writes.current`). This prevents rapid edits from racing each other. `saving` is `true` while the queue has items. `afterWrites()` waits for the queue to drain before showing a success toast.

### 5b. Role-Based Access Control
**No video covers this specific pattern.**

- `roleForPath(pathname)` in `App.jsx` — detects `/faculty` and `/admin` from the URL
- `canOpenRoute(role, pathname)` in `AppRoutes.jsx` — gates access. `/admin` requires `role === "admin"`. `/faculty` requires `faculty` or `admin`.
- In local prototype mode, the URL decides the role (so `/faculty/skill-gaps` works without sign-in)
- In signed-in mode, the server's role always wins

### 5c. Snake_case → camelCase Translation
**No video covers this.**

The FastAPI server returns `snake_case` (`owner_id`, `created_at`). The UI expects `camelCase` (`ownerId`, `date`). `src/services/workspaceApi.js` is the **only** place this translation happens. If you change a column name, you change it in one file, not 17 pages.

### 5d. Native/Web Dual Targeting
**Search for:** "Capacitor React integration tutorial" if you need to understand the mobile side.

- `src/mobile/config.js` — `isNative()` checks if running in a native app. `apiUrl(path)` builds different URLs for web (`/api/...`) vs native (absolute HTTPS origin).
- `src/mobile/files.js` — file download/upload differs: web uses object URLs, native uses Capacitor filesystem plugin.
- `src/mobile/NativeLifecycle.jsx` — handles native app lifecycle events.

### 5e. Three.js Collaboration Scene
**Search for:** "Three.js React integration tutorial" if you need to understand the 3D visual.

- `src/components/experience/CollaborationVisual.jsx` — React wrapper around a Three.js scene
- `src/components/experience/collaborationScene.js` — the Three.js scene setup
- `src/components/experience/collaborationGeometry.js` — custom 3D geometry
- `src/components/experience/DepthMark.jsx` — a smaller 3D visual for the dashboard

### 5f. shadcn/ui-style Components
**Search for:** "shadcn ui React components how they work" if you need to understand the UI primitives.

- `src/components/ui/` — `button.jsx`, `dialog.jsx`, `input.jsx`, `tabs.jsx`, `textarea.jsx`
- These use Radix UI primitives + Tailwind classes, routed through `cn()` (which merges classes with `tailwind-merge`)
- `src/lib/utils.js` — the `cn()` function: `twMerge(clsx(inputs))` — merges class names, letting later Tailwind utilities win on conflicts

---

## Phase 6: Build, Deploy, and Tooling

**Goal:** Understand the build pipeline and GitHub Pages deployment.

### Video 7: Deploy Vite + React to GitHub Pages
**Link:** https://www.youtube.com/watch?v=XQAaAQnw2Mk
**Duration:** ~5 min

**What to focus on while watching:**
- **`base` in `vite.config.js`** → Your config uses `base: env.BASE_URL || "/"` — set to `/college-connect-frontend/` by the deploy workflow
- **Hash routing** → Your `main.jsx` uses `HashRouter` when `VITE_ROUTER === "hash"`, which encodes routes in `/#/...` so deep links work on GitHub Pages (a static host with no rewrite)
- **404.html trick** → Your `dist/404.html` is a copy of `index.html`, so GitHub Pages serves it for unknown paths
- **GitHub Actions workflow** → Your `.github/workflows/deploy.yml` builds and deploys on every push to `main`

**Apply after watching:** Open `.github/workflows/deploy.yml` and trace: what env vars are set, what commands run, where the output goes.

---

## Your Learning Path — Summary

| Phase | Video | What You'll Understand | Files You'll Be Able to Read |
|---|---|---|---|
| 1 | React 19 Full Course (§1–4) | JSX, components, props, state, hooks | All `.jsx` files, `src/hooks/` |
| 2 | React Router 7 Tutorial | Routing, navigation, dynamic params | `AppRoutes.jsx`, `main.jsx`, `data/navigation.js` |
| 3 | Custom Hooks Patterns | Hook extraction, `useLocalStorage`, `useMediaQuery` | `useWorkspaceData.js`, `localWorkspaceStore.js`, `api.js` |
| 4 | Tailwind v4 Setup | `@theme`, arbitrary values, Vite plugin, cascade | `tailwind.css`, `styles.css`, `vite.config.js`, all converted classes |
| 5 | Project-unique patterns (this guide) | Workspace contract, roles, snake_case mapping, native/web, Three.js, shadcn/ui | Every file in the repo |
| 6 | GitHub Pages Deploy | `base`, hash routing, 404.html, Actions | `vite.config.js`, `main.jsx`, `.github/workflows/` |

**Total video time:** ~13 hours
**Total with reading/applying:** ~20–25 hours to fully understand every file

### Suggested Daily Plan

**Day 1–2:** Video 1 (React 19, §1–4) — take notes on hooks. After each section, open the corresponding file in your repo and trace the pattern.

**Day 3:** Video 2 (React Router 7) — then read `AppRoutes.jsx` and `data/navigation.js` end to end.

**Day 4:** Video 4 (Custom Hooks) + Video 5 (Fetch API) — then read `useWorkspaceData.js`, `api.js`, and `workspaceApi.js`. These are the three most important files in the repo.

**Day 5:** Video 6 (Tailwind v4) + the v4 blog post — then read `tailwind.css` and skim `styles.css` to see which classes are CSS and which are Tailwind.

**Day 6:** Read the project-unique patterns in Phase 5 above — the workspace contract, role system, snake_case translation. Then open each page (`src/pages/*.jsx`) and trace how it uses `data` and `update`.

**Day 7:** Video 7 (GitHub Pages) — then read `vite.config.js` and `.github/workflows/deploy.yml`. Verify you understand how the site is built and deployed.

**Day 8+:** Pick any file in `src/` and read it top to bottom. You should be able to understand it now.
