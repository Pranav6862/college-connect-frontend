import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./App";
import NativeLifecycle from "./mobile/NativeLifecycle";
import "./mobile/mobile.css";
import "./tailwind.css";
import "./styles.css";
import "./workspace.css";
import "./premium-depth.css";
import "./account.css";

/**
 * Routing.
 *
 * Local dev and self-hosted servers that rewrite unknown paths to index.html
 * use clean URLs (BrowserRouter). GitHub Pages is a static host with no rewrite
 * support, so deep links like /faculty/skill-gaps would 404. When VITE_ROUTER
 * is set to "hash" (by the deploy workflow), HashRouter is used instead, which
 * encodes the route in the URL fragment (e.g. /#/faculty/skill-gaps) so all
 * routes work on any static host.
 */
const useHashRouting = import.meta.env?.VITE_ROUTER === "hash";
const base = import.meta.env?.BASE_URL || "/";
const Router = useHashRouting ? HashRouter : BrowserRouter;
const routerProps = useHashRouting ? {} : { basename: base };

createRoot(document.getElementById("root")).render(
  <Router {...routerProps}>
    <NativeLifecycle />
    <App />
  </Router>,
);
