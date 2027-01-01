# College Connect — Frontend Tech Stack (Presentation Guide)

> One-line summary for your opening slide:
> **"College Connect's frontend is a React 19 single-page application built with Vite 6, styled with Tailwind CSS v4, routed with React Router 7, and deployed as static files to GitHub Pages. (The FastAPI backend, database, and recommendation service now live in this repo under `backend/` — the deployed site itself remains a static frontend.)"**

---

## Slide 1 — Tech stack at a glance

| Layer | Technology | Version in this repo |
|---|---|---|
| UI library | **React + ReactDOM** | 19.0 |
| Language | **JavaScript (ES Modules, JSX)** | `"type": "module"` in `package.json` |
| Build tool / dev server | **Vite** (+ `@vitejs/plugin-react`) | 6.0 / 4.7 |
| Routing | **React Router DOM** | 7.0 |
| Styling | **Tailwind CSS** (utility-first) + custom CSS design system | 4.3.5 |
| UI primitives | **Radix UI** (Dialog, Tabs) in shadcn-style wrappers | 1.9 |
| Class utilities | **clsx + tailwind-merge + class-variance-authority** | 2.1 / 3.7 / 0.7 |
| Icons | **Lucide React** | 0.468 |
| Animation | **GSAP** (+ `@gsap/react`), **Motion**, CSS transitions | 3.15 / 12.43 |
| 3D graphics | **Three.js** | 0.187 |
| Mobile-ready | **Capacitor** bridge layer in `src/mobile/` (no native projects generated in this repo — see Slide 11) | 8.x |
| Fonts | **Fraunces** (display) + **Sora** (UI) via Google Fonts | — |
| Linting | **ESLint 9** (flat config) + react/react-hooks plugins | 9.39 |
| Testing/audit | **Playwright + axe-playwright** | 1.64 / 2.2 |
| Runtime requirement | **Node.js ≥ 22** | `engines` in `package.json` |

**Say this:** *"We kept the stack deliberately lean — React, Router, Tailwind, Radix — and hand-rolled the rest in a small service layer. Everything you see is in `package.json`; there are no hidden frameworks."*

---

## Slide 2 — Architecture overview

```
Browser (SPA — React 19)
  │
  ├─ React Router            → URL ⇄ page (role-aware home, route guards)
  ├─ Pages (role-based UI)   → student / faculty / admin experiences
  ├─ Component layer         → Radix + Tailwind + custom shared UI
  ├─ Forms/modal system      → all create & edit flows (Forms.jsx)
  └─ Service layer           → src/services/
        ├─ local demo mode   → localStorage store (no backend needed)
        └─ signed-in mode    → fetch → /api → FastAPI backend (separate repo)
Mobile: Capacitor bridge code present (`src/mobile/`) — native projects are NOT generated in this repo (see Slide 11)
Deploy: Vite build → dist/ → GitHub Actions → GitHub Pages
```

**Say this:** *"It's a single-page application: one HTML page, React renders everything. The same bundle serves web and mobile. State flows down from `App.jsx` through one props contract — `data, update, open, notify, role` — and persistence is swapped between a local demo store and the real REST API without changing any page code."*

---

## Slide 3 — React 19

- **What:** component-based UI library; function components + hooks (`useState`, `useEffect`, `useCallback`); JSX markup.
- **Why:** component model maps perfectly to screens/cards/forms; huge ecosystem; team familiarity.
- **In this repo:** `src/pages/` (one folder per audience: `discover/`, `workspace/`, `manage/`), `src/components/` for shared UI. No class components.
- **Say this:** *"React's component model let us split the app by role and feature — a project card, a workshop card, a modal form are each small, testable units."*

## Slide 4 — Vite 6 (build tool & dev server)

- **What:** next-generation frontend tooling — instant dev server with hot module replacement, and a Rollup-based production bundler.
- **Why over CRA/Webpack:** near-instant cold start and updates (esbuild pre-bundling + ESM-native dev serving); modern defaults.
- **In this repo (`vite.config.js`):**
  - `@vitejs/plugin-react` → JSX + Fast Refresh; `@tailwindcss/vite` → Tailwind
  - `@` import alias → `src/` (`@/components/ui/input`)
  - Dev proxy: `/api` → `http://127.0.0.1:8000` (backend) while developing
  - `base` path from `BASE_URL` so the build works under the GitHub Pages sub-path `/college-connect-frontend/`
  - `npm run dev` (develop) · `npm run build` (→ `dist/`) · `npm run lint`
- **Say this:** *"Vite is our development engine and our production bundler. In development it hot-reloads in milliseconds; for deployment it tree-shakes everything into optimized static files in `dist/`."*

## Slide 5 — React Router 7

- **What:** declarative client-side routing — URL ⇄ component mapping without page reloads.
- **In this repo:**
  - All routes declared in one place: `src/AppRoutes.jsx` (the "table of contents" of the app)
  - **Role-aware home:** `/` renders the student Dashboard, FacultyWorkspace, or AdminConsole depending on role
  - **Route guards:** `canOpenRoute()` mirrors the server-side checks in the UI (defense in depth — the backend still enforces)
  - `BrowserRouter` locally; **`HashRouter` when `VITE_ROUTER=hash`** (set by the deploy workflow) so deep links work on static GitHub Pages
  - Custom `useQueryState` hook syncs tab/filter state with the URL
- **Say this:** *"Routing is one file. The same URL decides both the page and, in preview mode, which role's workspace you're looking at."*

## Slide 6 — Tailwind CSS v4 + design system

- **What:** utility-first CSS — style with small classes (`flex`, `gap-[12px]`, `text-brand`) directly in JSX; v4 is CSS-first configured via `@theme`.
- **In this repo (`src/tailwind.css`):**
  - Layered imports: theme → preflight (reset) → base → utilities
  - The project's palette (`--bg`, `--green`, `--ink`, `--border`…) is re-exposed as Tailwind theme tokens — **`bg-surface`, `text-ink`, `border-line`, `text-brand` resolve to the exact same values as the hand-written CSS. One palette, two ways to write it.**
  - Legacy hand-written sheets (`styles.css`, `workspace.css`, `premium-depth.css`, `account.css`) remain for not-yet-migrated component CSS; the cascade order in `main.jsx` is deliberate and documented
  - Typography: **Fraunces** serif for display headings, **Sora** sans for UI text (Google Fonts in `index.html`)
- **Say this:** *"Tailwind v4 lets us style at the component level with a single source of truth for colour — change the token once in `:root` and every utility updates. The remaining legacy CSS is being migrated incrementally, verified pixel-identical at each step."*

## Slide 7 — Radix UI + component layer

- **What:** Radix provides **accessible, unstyled primitives** (focus management, keyboard navigation, ARIA semantics); we style them ourselves.
- **In this repo (`src/components/ui/`):**
  - `Dialog` → every modal in the app (create/edit forms, confirmations)
  - `Tabs` → tabbed pages (Applications & Invitations, Skill Exchange)
  - `Slot` → the Button's `asChild` pattern (a Link styled as a button)
  - `Input` / `Textarea` / `Button` wrappers with **class-variance-authority** variants (default/secondary), composed via **`cn()` = clsx + tailwind-merge**
- **Custom shared UI** (`src/components/UI.jsx`): `Heading`, `Avatar`, `StatusPill`, `Empty`, badges. Plus a JS-free CSS tooltip (`InfoHint`) used for field-level explanations.
- **Icons:** Lucide React throughout — consistent stroke icons, tree-shaken.
- **Say this:** *"Radix gives us accessibility for free — focus trapping, Escape-to-close, screen-reader semantics — while Tailwind controls the look. We own the visuals; Radix owns the behaviour correctness."*

## Slide 8 — State management & forms

- **No Redux/Zustand.** State lives in `App.jsx` and flows down **one props contract**: `{ data, update, open, notify, role, pending }`.
- **Why:** the app's state is essentially one workspace document (profile, projects, posts, teams…) — a external store would add boilerplate without benefit at this scale. Props make data flow explicit and traceable.
- **Forms are uncontrolled:** inputs carry `name` attributes; the central orchestrator (`src/components/Forms.jsx`) reads them with `FormData` in one `submit()` handler and calls `update()`. Presentational form bodies live in `src/components/forms/` — the `name` attributes are the contract.
- **Custom hooks:** `useQueryState` (URL-synced state), `useMediaQuery` (responsive behaviour).
- **Say this:** *"One `update()` function changes data; one `open()` function opens every modal. That's the whole write-path of the application — easy to audit, easy to secure."*

## Slide 9 — Data layer & backend communication

```
src/services/
├── api.js              ← single HTTP layer (fetch: cookies, CSRF, timeouts, errors)
├── workspaceApi.js     ← backend snake_case ⇄ UI camelCase translation
├── workspaceCatalog.js ← merges seed + remote projects/people
├── localWorkspaceStore.js ← demo mode: localStorage persistence (key: college-connect-v4)
├── memberMatching.js   ← local fallback matching (skill overlap + role fit)
└── profileSignals.js   ← activity → suggested skills → review flow
```

- **Demo mode:** no backend needed — everything persists in `localStorage`; the "View as" sidebar switch previews Student/Faculty/Admin.
- **Signed-in mode:** cookie session + CSRF token on writes (`api.js`): 15s normal timeout, 180s for AI recommendation calls; errors normalized to readable messages.
- **Recommendations:** the AI scoring (hybrid weights 35/30/15/5/15) runs **server-side** in this repo's FastAPI backend (`backend/app/recommendations.py`); the frontend collects every input field (About, Interests, skills, preferred role, availability ↔ title, objective, required skills, open roles, experience level) and renders the score breakdown factor-by-factor. Locally, `memberMatching.js` provides a transparent skill-overlap fallback.
- **Database & backend (in this repo, `backend/`):** FastAPI + SQLAlchemy with a normalized schema (`backend/app/models.py`, 26 tables — skills are a shared dimension joined to profiles/posts/projects/roles/workshops, uniqueness enforced in the DB) and PostgreSQL migrations `backend/sql/001` initial, `002` moderation, `003` GitHub repo metadata cache, `004` file-scan status, `005` GitHub showcase column. SQLite file by default for zero-config local dev (`DATABASE_URL` switches to Postgres). Request schemas use `extra="forbid"` (`backend/app/schemas.py`) and mirror the frontend's bodies field-for-field — including `github_showcase_repos` (max 3 repo names, `null` = first-three default), which migration 005 added and the frontend now sends. Contract tests in `backend/tests/` prove every endpoint the frontend calls. Server-side sessions + CSRF on writes (same cookie/preview-header transports as `api.js`). Recommendations (`backend/app/recommendations.py`) return the exact breakdown shape the UI renders, with the same hybrid weights; semantic relevance is a token cosine here, swappable for MiniLM embeddings behind the same interface. Run: `cd backend && pip install -r requirements-dev.txt && python -m app.seed && uvicorn app.main:app --port 8000` (the Vite dev proxy forwards `/api` there).
- **Say this:** *"The service layer is the seam between demo and production — pages never know whether data comes from localStorage or PostgreSQL. The AI scoring itself is backend-side by design; the frontend's contract is collecting the right fields and explaining the score."*

## Slide 10 — Animation & visual effects

- **GSAP 3.15 + @gsap/react** — scroll-triggered reveals and text animations (`ScrollReveal`, `FadeContent`, `SplitText`, `CountUp` in `src/components/`)
- **Motion 12** — declarative component animation
- **Three.js 0.187** — the interactive 3D collaboration visual on the landing page (`src/components/experience/`)
- **CSS transitions** — the everyday micro-interactions (180ms card hovers)
- **Say this:** *"Motion is layered: CSS for micro-interactions, GSAP/Motion for scroll storytelling, Three.js only on the landing visual — animation serves comprehension, not decoration everywhere."*

## Slide 11 — Mobile readiness: Capacitor 8 (bridge code only)

- **Honest status:** Capacitor **dependencies and a small bridge layer exist, but this repo contains no native app** — there is no `capacitor.config.*`, no `android/` or `ios/` folder, and nothing in the build produces a mobile app. As committed, this repo builds and deploys **purely as a website**.
- **What is present (`src/mobile/`):**
  - `config.js` — platform detection (`Capacitor.isNativePlatform()`) and API-origin validation for a future native build (requires an HTTPS `VITE_NATIVE_API_ORIGIN`)
  - `NativeLifecycle.jsx` — app/keyboard/status-bar lifecycle hooks; a **no-op on web** (plugins are dynamically imported only on native)
  - `files.js` — filesystem / file-transfer / share bridges for evidence uploads
  - Plugins installed: `@capacitor/core`, `app`, `filesystem`, `file-transfer`, `keyboard`, `share`, `status-bar`
- **Why it's still worth mentioning:** if a mobile app is ever needed, generating the native shells (`npx cap add android ios`) reuses this exact `dist/` bundle — no second codebase.
- **Say this:** *"This repository is frontend-only — web-first. The Capacitor plumbing is in place so the same build could be wrapped natively later, but honestly, no mobile app is generated from this repo today."*

## Slide 12 — Quality & deployment

- **ESLint 9** flat config (`eslint.config.js`) + `eslint-plugin-react` + `react-hooks` — catches hook/rule violations (`npm run lint`)
- **Playwright + axe-playwright** — scripted browser audits (overflow, console errors, accessibility) run against every change
- **Deployment:** `npm run build` → `dist/` → GitHub Actions → **GitHub Pages** (`BASE_URL` sub-path + hash routing for static hosting)
- **Say this:** *"Every change is linted, built, and browser-tested before it ships, then deployed automatically as static files — there is no server to maintain for the frontend."*

---

## GitHub profile integration (public API, frontend-only)

**Decision — where it lives:** identity content, not activity content. A student's public GitHub presence (`GitHubProfileCard`) sits in the left identity column of My Profile under **Portfolio & Links**, and inside the identity panel under Links on another student's profile. The right-hand Activity & Learning timeline, posts, and team records are untouched — GitHub data never mixes into them.

**How a student connects it:** no new field. In **Edit profile → Links**, add a link labelled “GitHub” with URL `https://github.com/<username>` (a bare username or repo URL also resolves). `services/githubProfile.js` derives the username, and a **live preview** under the Links editor shows exactly what visitors will see before saving.

**Data flow:** the browser calls the public GitHub REST API directly — `GET /users/{username}` and `GET /users/{username}/repos?type=owner&sort=updated&per_page=100` (always GitHub's max page in one call; the shared 5-minute cache slices per caller — picker 30, profile 100 — so visit order never caps the result) — showing avatar/name/bio, public-repo and follower counts, primary-language counts across ALL fetched recent own repositories (up to 100, forks excluded — deliberately broader than the max-3 showcased repositories, so languages/+Add are never limited to the showcased few), and the 5 most recently updated repositories. On the card, repositories are minimal one-line links showing at most 3 repos — the owner's chosen ones (checkboxes, max 3, in the Edit Profile GitHub preview; saved in the profile as repo names only in `githubShowcaseRepos`, null/empty = the 3 most recent, at least one always shown — the Edit preview chooser states the count ("N of 3 selected") and locks the last selected repo so the showcase can never be accidentally empty) — each with ALL its fetched languages beside the name (top 3 by bytes + "+N", narrow screens 2 +N, full list on hover — fetched per candidate repo from the repo languages endpoint — pre-fetched for the top-3 candidates (the defaults), on demand (cached) the moment an older repo is selected or shown, primary-language fallback per repo on any failure, so the unauthenticated API budget stays sane; the Edit chooser lists the full fetched repo list (up to 100 in one list call) behind a search box and scrollable region, so any older repo can be chosen) and ☆ stars on the right (no description/date; the backend phase will persist the chosen names server-side with the profile); details are one click away on GitHub, while the Create Post picker keeps those details because choosing a repository needs them), and languages show as at most six chips with a "+N more" expander, so many languages or long names never crowd or break the card layout. Nothing is stored in College Connect; successful fetches are cached in memory for 5 minutes only. **No GitHub token exists in this frontend** (tokens must never ship in client code); unauthenticated API use is limited to 60 requests/hour per visitor, and failures (user not found, rate limit, offline) degrade gracefully to the plain saved link plus a short message. This is separate from a post's linked-repository preview (`RepositoryCard`), which is a server-side feature in remote mode.

**Recommendation stance (deliberate):** GitHub is **not** a scoring input in the frontend. Declared Skills (30%), Preferred role (15%), About+Interests (35%), Availability (5%) and experience keep their weights, and GitHub languages are never auto-written into Skills — the same rule as `RepositoryCard`'s suggested skills for posts (“nothing is written until the student acts”). On the student's **own** profile card, each language not yet declared offers an explicit **“+ Add”** button: pressing it appends that one language to declared Skills (✓ thereafter), which is the single user-confirmed path by which GitHub data can reach skill matching. Everywhere else (edit preview, other students' profiles) languages are read-only public *evidence* next to declared skills. The planned backend AI phase can later cache and verify GitHub activity server-side and use repo languages/activity as weak supporting evidence (alongside posts), never overriding declared skills.

**Trust signal & posts (also deliberate):** the card carries a **“Live from GitHub”** chip with the GitHub logo, shown only after a successful fetch. It certifies exactly one thing — the data was retrieved from that public account just now, not typed in by the student. It is **not** a “GitHub Verified” identity badge: with only a public username, anyone could link anyone else's account, so ownership verification requires GitHub OAuth sign-in, which is backend-phase work. Likewise, repositories are **never auto-turned into posts or skills**: in Create Post (new posts only, when GitHub is linked) an optional **Import from GitHub** picker lists recent own repositories and prefills title/description/primary skill/repository link for the student to review, categorise, and publish themselves — different repositories can become different activity posts, but only by choice. Silent auto-posting and auto-adding detected languages were rejected: primary language alone (HTML/CSS appear in nearly every web repo) does not prove proficiency, and auto-posts would flood Activity with forks and class exercises. The small GitHub logo also marks GitHub-sourced items automatically wherever they appear — a badge on the card avatar, the Links list entry, any declared skill matching a detected language, and GitHub repository links on posts — always meaning “retrieved/linked live from GitHub”, never identity-verified. Future backend enhancements: OAuth-verified badge, server-cached byte-accurate language detection (`/repos/:owner/:repo/languages`), pinned repositories, and “new repository — turn it into a post?” prompts instead of automatic posting.

**Picker, refresh, and deleted repositories:** the Create Post import picker offers **All repositories / Recently updated** (pushed within 90 days) and **search by repository name**, with forks **excluded by default** (“Include forks” toggle fetches the full cached list; the profile card always excludes forks). The same card renders on every student's profile — own panel, Edit-preview chooser, and read-only embedded visitor view (which honours the owner's saved showcase choice, shows no "+ Add", and omits Refresh; a cold visitor load also costs just 2 + 3 API calls). The card's **Refresh** action (aria-label "Refresh GitHub data", owner surfaces only) bypasses the 5-minute cache, refetches, updates the “last fetched” time, and reports fresh languages to skill-chip marking — it never alters manually declared skills, post skills, or experience, so recommendations are unaffected by a refresh. If a linked repository is later deleted or made private, the student's post is **kept exactly as published** (link, skills, and any suggestion/evidence use intact) with an “unavailable” note shown only when GitHub confirms 404; rate-limit/network answers show no note rather than a false alarm. The same keep-the-post rule applies to the project repository preview (`RepositoryCard`).

---

## What we deliberately did **not** use (trade-offs to state proudly)

| Not used | Why |
|---|---|
| **TypeScript** | Plain JS + ESLint kept velocity high; the props contract and service layer keep shapes consistent. (Migration path is open — Vite supports TS natively.) |
| **Redux / Zustand** | One workspace document + props contract was sufficient; less boilerplate, clearer data flow for this team size |
| **Axios** | Native `fetch` in one 200-line wrapper covers cookies/CSRF/timeouts — fewer dependencies |
| **SSR/SSG (Next.js etc.)** | App is behind-role based and interactive; static SPA hosting on GitHub Pages is free and sufficient |
| **styled-components / CSS-in-JS** | Tailwind utilities + token system won on consistency and zero runtime cost |

---

## 60-second live demo script

1. `npm install && npm run dev` → app opens instantly, no backend needed
2. Switch **View as: Administrator** in the sidebar → workspace changes by role (student actions like *Apply* disappear — try it)
3. **Edit profile** → point at the ⓘ hints: each field that affects recommendations carries its score weight (Skills 30%, Role 15%, About+Interests 35%, Availability 5%)
4. **Workshops** → create one with only required fields → notice "Time/Location to be announced"; switch back to Student view → as the poster you can still edit it
5. `npm run build` → show the `dist/` folder — "this folder is the entire deployed website"

---

## Anticipated questions (with short answers)

- **Why Vite instead of Create React App / webpack?** Instant cold start + HMR via esbuild/ESM; CRA is unmaintained; Vite's plugin ecosystem (React, Tailwind) is first-party.
- **How is state managed without Redux?** Single `data` document in `App.jsx`, passed down as props; all writes go through one `update()`. Simple, traceable, and it makes the local/remote swap trivial.
- **How does authentication work?** Server-set httpOnly session cookie + CSRF token attached to writes in `api.js`; the frontend never stores tokens in localStorage.
- **Where is the AI?** Server-side (`backend/` in this repo): hybrid scoring with weights S35/K30/L15/A5/E15 and a per-factor breakdown the frontend renders. The semantic factor uses MiniLM embeddings in the production plan; this repo's implementation computes the same factor as a token cosine behind the same interface. Locally, a transparent skill-overlap matcher stands in.
- **Why hash routing?** GitHub Pages has no server rewrites, so deep links would 404 with BrowserRouter. Hash routing (`#/projects/1`) works on any static host; locally we keep clean URLs.
- **Is it responsive/mobile?** Responsive web, verified 320px–1440px. Capacitor bridge code exists (`src/mobile/`) but no native Android/iOS projects are generated in this repo — a mobile build would be a one-step addition reusing the same bundle.
- **Security of route guards?** `canOpenRoute` is a UX convenience only — the FastAPI backend enforces every permission on every request.

## Cheat sheet (copy onto one slide)

**React 19 · Vite 6 · React Router 7 · Tailwind CSS v4 · Radix UI · Lucide · GSAP/Motion · Three.js · Capacitor-ready (bridge only) · ESLint 9 · Playwright · GitHub Pages**
*Plain JavaScript · no Redux · no Axios · fetch-based service layer · localStorage demo mode ⇄ REST API · static SPA deployment.*
