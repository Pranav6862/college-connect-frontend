/**
 * visual-baseline.mjs — screenshot safety net for the Tailwind migration.
 *
 * Shoots every route at desktop (1440px) and mobile (390px) and writes JPEGs
 * plus a manifest.json (route, viewport, <h1>, byte size, console errors).
 *
 * Why this exists: the migration's rule is "pixel-identical unless a change
 * is an explicitly labelled improvement". Build + lint cannot catch a visual
 * break — comparing these screenshots can.
 *
 * Usage:
 *   1. One-time:  npx playwright install chromium
 *   2. Terminal A: npm run dev        (leave running; no backend needed —
 *                                      the app falls back to local prototype
 *                                      data, and the resulting /api 500 in the
 *                                      console is expected, not a failure)
 *   3. Terminal B: node checks/visual-baseline.mjs checks/screenshots/before
 *      After a migration step, shoot an "after" set the same way and compare
 *      (see checks/README.md for a Pillow diff snippet).
 *
 * Optional: BASE_URL=http://127.0.0.1:5173 node checks/visual-baseline.mjs <dir>
 *
 * Known noise: /welcome renders an animated Three.js canvas, so that one
 * screenshot will never diff byte-for-byte. Judge it by eye.
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL || "http://127.0.0.1:5173";
const outDir = process.argv[2] || "checks/screenshots/before";

// Every route in src/AppRoutes.jsx, plus /welcome (LandingPage, rendered by
// App.jsx outside the shell) and a 404. IDs 1 = first sample project/person in
// src/data/mock.js.
const ROUTES = [
  ["welcome", "/welcome"],
  ["home", "/"],
  ["account", "/account"],
  ["projects", "/projects"],
  ["project-detail", "/projects/1"],
  ["project-skill-gaps", "/projects/1/skill-gaps"],
  ["teammates", "/teammates"],
  ["person", "/people/1"],
  ["profile", "/profile"],
  ["posts", "/posts"],
  ["student-posts", "/student-posts"],
  ["recruitment", "/recruitment"],
  ["applications", "/applications"],
  ["teams", "/teams"],
  ["portfolio", "/portfolio"],
  ["skills", "/skills"],
  ["workshops", "/workshops"],
  ["faculty", "/faculty"],
  ["faculty-skill-gaps", "/faculty/skill-gaps"],
  ["faculty-applicants", "/faculty/applicants"],
  ["admin", "/admin"],
  ["admin-projects", "/admin/projects"],
  ["admin-reports", "/admin/reports"],
  ["not-found", "/no-such-page"],
];

const VIEWPORTS = [
  ["desktop", { width: 1440, height: 900 }],
  ["mobile", { width: 390, height: 844, isMobile: true, hasTouch: true }],
];

fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const manifest = {
  base: BASE,
  tool: "playwright (checks/visual-baseline.mjs)",
  takenAt: new Date().toISOString(),
  pages: [],
};

for (const [vname, viewport] of VIEWPORTS) {
  for (const [name, route] of ROUTES) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    const errors = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 200));
    });
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
    try {
      await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 30000 });
      // Let entrance animations / the lazy Three.js scene settle.
      await page.waitForTimeout(900);
      const h1 = await page.evaluate(
        () => document.querySelector("h1")?.textContent?.trim() || "",
      );
      const file = `${vname}-${name}.jpg`;
      await page.screenshot({
        path: path.join(outDir, file),
        type: "jpeg",
        quality: 75,
        fullPage: true,
      });
      const bytes = fs.statSync(path.join(outDir, file)).size;
      manifest.pages.push({ file, route, viewport: vname, h1, bytes, consoleErrors: errors.slice(0, 3) });
      console.log(vname, name, bytes, JSON.stringify(h1).slice(0, 60));
    } catch (e) {
      manifest.pages.push({ file: null, route, viewport: vname, error: String(e).slice(0, 200) });
      console.log("FAIL", vname, name, String(e).slice(0, 120));
    }
    await context.close();
  }
}

await browser.close();
fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
const shot = manifest.pages.filter((p) => p.file).length;
console.log(`DONE ${outDir} ${shot} shots`);
process.exit(shot === ROUTES.length * VIEWPORTS.length ? 0 : 1);
