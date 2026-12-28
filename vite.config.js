import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // GitHub Pages serves the site under a project subpath (e.g. /college-connect-frontend/).
  // BASE_URL is set by the deploy workflow; fall back to "/" for local dev.
  const base = env.BASE_URL || "/";
  // Hash routing on static hosts (GitHub Pages) avoids 404s on deep links.
  const useHash = env.VITE_ROUTER === "hash";

  return {
    base,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        // Matches the "@/*" path alias defined in jsconfig.json so the
        // build can resolve imports like "@/components/ui/input".
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    server: {
      host: "0.0.0.0",
      allowedHosts: [".e2b.app"],
      proxy: { "/api": { target: "http://127.0.0.1:8000", changeOrigin: true } },
    },
    build: {
      // The 404.html trick: GitHub Pages serves 404.html for unknown paths,
      // so copying index.html → 404.html makes BrowserRouter work on deep links.
      // We still use hash routing for maximum compatibility.
      outDir: "dist",
    },
  };
});
