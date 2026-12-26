# College Connect — Frontend

A campus collaboration web platform (frontend). This package contains only the
web frontend. It runs on sample data in **local prototype** mode, so no backend
or database is required to view and demonstrate the UI.

## Run locally

```sh
npm install
npm run dev
```

Then open the printed local address (default `http://localhost:5173`).

The app shows a **LOCAL PROTOTYPE** banner and is pre-loaded with sample data —
student dashboard, projects, teams, posts, profiles and the collaboration
sections. Use the **Preview as** switch in the header to view the Student,
Faculty and Administrator experiences.

## Other scripts

- `npm run build` — production build into `dist/`
- `npm run serve` — build, then serve `dist/` locally

## Tech stack

React 19 · Vite · Tailwind CSS 4 · shadcn/ui (Radix) · React Router 7
