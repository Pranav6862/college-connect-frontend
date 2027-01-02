# Visual baseline checks

The migration safety net. `npm run build` passing does **not** prove a page
still looks right — these screenshots do.

## Shoot a set

```sh
npx playwright install chromium   # one-time
npm run dev                       # terminal A (leave running)
node checks/visual-baseline.mjs checks/screenshots/before   # terminal B
```

48 shots: 24 routes (every route in `src/AppRoutes.jsx`, plus `/welcome` and
a 404) × desktop 1440px + mobile 390px, full-page JPEGs + `manifest.json`
(per-page `<h1>`, size, console errors — a cheap "did the right page render?"
check).

Notes:

- No backend is needed: the app is a local prototype, so requests to `/api`
  fail (500 via the Vite proxy) and the UI falls back to sample data. That
  console error in the manifest is expected.
- `/welcome` contains an animated Three.js canvas (`CollaborationVisual`),
  which never renders identically twice. Exclude it from strict diffs and
  judge it by eye.
- Screenshots default to `checks/screenshots/` and are gitignored — they are
  a local diffing aid, not repo content.

## Compare two sets (pixel-identical check)

```sh
node checks/visual-baseline.mjs checks/screenshots/after
python3 - <<'PY'
from PIL import Image
import pathlib
before = pathlib.Path("checks/screenshots/before")
after = pathlib.Path("checks/screenshots/after")
for b in sorted(before.glob("*.jpg")):
    a = after / b.name
    if b.name.startswith("desktop-welcome") or b.name.startswith("mobile-welcome"):
        print(f"{b.name:35} SKIP (animated 3D canvas)"); continue
    ia, ib = Image.open(b).convert("RGB"), Image.open(a).convert("RGB")
    if ia.size != ib.size:
        print(f"{b.name:35} SIZE {ia.size} -> {ib.size}"); continue
    pa, pb = ia.load(), ib.load()
    w, h = ia.size
    diff = sum(1 for y in range(h) for x in range(w)
               if any(abs(int(pa[x,y][c]) - int(pb[x,y][c])) > 8 for c in range(3)))
    print(f"{b.name:35} {diff/(w*h)*100:6.3f}% pixels differ")
PY
```

A migration step with **0%** (or JPEG-noise-only, ≪0.1%) is pixel-identical.
Anything larger is either a labelled, intended improvement — or a break to
fix before committing.

## Phase 0 record

- Baseline (`before`) set captured at migration start: 48/48 shots, correct
  `<h1>` on every route.
- Guarded changes verified against it: duplicate `@theme` token removal,
  `@theme inline` shadow/radius tokens, destructive red aligned to `#a83d36`,
  and 84 arbitrary-hex utilities tokenized (`bg-success-soft`, `text-sage`,
  `bg-badge-soft`, `text-destructive`, …) — values unchanged by construction.

## Phase 1 record

- **1A (pixel-identical):** shared patterns extracted to `StatusPill`,
  `CountBadge`, `Eyebrow`, `ErrorText`, `FormHint` in `src/components/UI.jsx`
  (47 former copy-pasted sites). Diff vs baseline: 0.0000% on 43/46 pages;
  `desktop-home` 0.017% proven harness jitter (same code re-shot twice
  differs by the same amount — subpixel 1px divider); account diffs are
  animated-artwork frames.
- **1B (labelled micro-redesign):** `success-soft` (#eaf2df) and
  `badge-soft` (#e7eedb) unified onto `var(--green-light)` (#eaf1e8) with
  `brand-soft`. Vs the 1A set: 25 pill/badge pages shift by ≤0.35% of
  pixels, transitions exclusively the intended pale-green change.

## Phase 2 record

- **2A Avatar + Tags:** tones mapped in-component; base rules deleted,
  markers retained for contextual rules. Caught+fixed en route: three dead
  responsive `.tags > span` copies springing to life after base deletion
  (deleted after probe proof). Computed-style probes identical (20 jobs).
- **2B Empty + Heading:** base boxes migrated, markers retained; one dead
  `.page-heading` align copy deleted. Caught by screenshot: direct
  `heading-actions` usage in DashboardHero lost `display:flex` (−8px mobile
  row gap) — fixed with utilities there. Probes identical (except invisible
  borderTopColor on a 0-width border); screenshots clean.

## Phase 3 record (in progress)

- **3A section-heading:** base box to utilities at 17 sites; probes +
  screenshots exact (43/46, rest jitter/artwork).
- **3B panel:** box to utilities at 45 sites; base + both ≤700px media
  copies deleted (utility replicates 20px). Caught by screenshots:
  `.person-card` margin/padding cascade — margin rule deleted, dead
  `.recommended-members` media padding deleted, person-card padding
  replicated as 24px/20px utilities after removing the workspace
  declaration. Final: teammates + project-detail exact 0% at both widths.
- **3C filter family:** `.filter-panel` / `.search-field` / `.filter-row` /
  `.results-line` base boxes to utilities at 17 sites in 6 files; markers
  retained for descendant rules (`.filter-panel > .filter-row` margin-top,
  `.search-field input`, `.gap-filters`, `.student-post-filters`). Deleted
  both sheets' bases, the dead styles ≤700px `.filter-panel{padding:12px}`
  copy (workspace 15px always won), the dead `.student-post-filters`
  padding:12px declaration (workspace `.filter-panel` 20px/15px always
  won), and workspace ≤700px copies (replicated by utilities). Probe4
  (12 jobs, incl. gap/student-posts/skill-exchange/admin variants):
  all computed values identical. Screenshots vs 3B set: 45/48 exact 0%;
  remaining 3 are the known artwork/jitter family (desktop-account
  2.33%, desktop-home 0.10%, mobile-account 0.01%).
- **3D tabs:** `.tabs` list/trigger boxes baked as defaults into the shared
  `ui/tabs.jsx` components; per-page conditional `active` classes removed —
  active styling now comes from Radix `data-state="active"` variants.
  MyPosts' plain `.tabs` div + select got utilities directly. The whole
  `.tabs` CSS block (styles.css only) deleted. Probe5 (8 jobs): container,
  active/inactive triggers, select all identical. Caught en route:
  `--fs-13` is 15px, not 13px. Screenshots vs 3C set: 45/48 exact 0%
  (rest = known artwork/jitter family).
- **3E list-row:** base box to utilities at 13 sites (marker retained for
  `:last-child`, `> span`, `p` descendants and the `.team-details` /
  `#profile-updates` ≤700px contextual overrides, which still win as
  unlayered rules — probe-confirmed at mobile). Probe6 (9 jobs) identical.
  Screenshots vs 3D set: 45/48 exact 0%; `mobile-welcome` 0.58% proven
  same-code jitter (re-shots of identical code differ 2.89% there).
- **3F text-link:** base box to utilities at 40 sites, both sheets' bases
  deleted, marker retained for 8 contextual overrides (all unlayered, still
  winning). Two cascade lessons: (1) workspace.css has a GLOBAL unlayered
  `button,a,input,textarea,select{transition: background-color/border-color/
  box-shadow .15s}` — layered transition utilities lose to it, so the
  transition utilities carry `!` (ErrorText precedent). (2) Tailwind v4's
  `hover:` variant is `@media (hover:hover)`-gated; headless Chrome reports
  hover:none so it is unverifiable here and would change touch behaviour —
  the `.text-link:hover` underline rule is therefore retained in styles.css.
  Probe7 (8 jobs incl. hover): identical. Screenshots vs 3E set: 44/48
  exact 0%, rest known artwork/jitter family.
- **3G evidence-notice:** fully migrated (class retired) at 19 sites; both
  rules deleted. `!` utilities replicate the original `!important`s vs the
  unlayered `.panel p`/`p` rules. Lesson: layered `!important` BEATS
  unlayered `!important` (important layer order reverses), so the
  `.posts-aside` override could not survive as CSS — its values (12px,
  margin-top 13px) are utilities at its single site (StudentPosts), the
  person-card precedent from 3B. Probe8 (aside/recruitment/profile items)
  identical; screenshots vs 3F set: 44/48 exact 0%, rest known jitter.
- **3H button-row:** base box to utilities at 9 sites, marker retained for
  `.person-card .button-row > *{flex:1}`. Probe9 identical; screenshots vs
  3G set: 45/48 exact 0% (rest known jitter family).
- **3I icon-button:** merged box (styles + two workspace copies) to
  utilities at 7 sites, marker retained. Hovers retained as CSS (TW
  hover: is (hover:hover)-gated, see 3F); transition utilities carry `!`
  vs the global workspace transition rule. Deleted the always-dead
  `min-height:40px` in the styles ≤700px copy (workspace's later 38px
  always won — probe-confirmed); its `min-width:40px` retained and still
  wins over utilities at mobile. Button-ghost sites verified via probe10
  (5 jobs incl. hover): identical. Screenshots vs 3H set: 44/48 exact 0%.
- **3J singletons batch:** `section-navigation` (merged box to utilities;
  media copies + `>a` descendants retained, mobile values unchanged),
  `member-contribution`, `table-empty`, `profile-review-form` bases to
  utilities; markers retained for descendants. member-contribution /
  profile-review-form are dialog/edit-gated in prototype data (verified
  mechanically + dist check); section-navigation and search-triggered
  table-empty probe-identical. Screenshots vs 3I set: 44/48 exact 0%.
- **3K layouts batch:** `application-card`, `explore-grid` (workspace base
  rule narrowed to `.project-grid`), `detail-grid`, `profile-header`,
  `faculty-gap-link` bases to utilities; all media/descendant/contextual
  copies retained (they still win at their breakpoints). Lessons: same-
  property utility conflicts (panel `mb-[28px]` vs profile-header
  `mb-[24px]`) are decided by stylesheet order, not class order — remove
  the superseded token at the site. faculty-gap-link transitionDuration
  list folds 0.18s,0.18s -> 0.18s (benign serialization). Probe12
  identical (modulo that fold); screenshots vs 3J set: 44/48 exact 0%.
- **3L batch:** `member-list`, `activity-link` (hover retained as CSS),
  `form-grid`, `empty-activity` bases to utilities at 11 sites; media/
  descendant/contextual rules retained. `people-grid` already utility-based
  (only retained <=950px media override — no-op). `checkbox-label`
  deferred to Forms/MyProfile page batches (entangled with unlayered
  `.profile-form label` base). Probe13 identical; screenshots vs 3K set:
  44/48 exact 0%, rest known jitter.
- **3M batch:** `profile-timeline` (margin only), `notification-button`
  (position/color appended; marker for dot descendant), `notification-
  popover` (merged box; all media copies + descendants retained),
  `notification-empty`, `learning-path` bases to utilities. `activity-
  profile` has no base rule (pure scope marker — no-op). Deleted the
  always-dead `overflow:auto` in the styles <=700px popover media
  (workspace base overflow:hidden always won; probe-caught when the base
  deletion un-deadened it). Probe14 (incl. click-opened popover at both
  widths) identical modulo benign TW shadow serialization; screenshots
  vs 3L set: 44/48 exact 0%, rest known jitter.
- **3N batch:** `person-facts` and `team-details` bases to utilities
  (markers + descendants/media retained). `person-card`, `team-card`,
  `exchange-card` confirmed pure markers now (descendant rules only —
  no-op, same category as activity-profile). Probe15 identical;
  screenshots vs 3M set: 45/48 exact 0%, rest known jitter.
- **3O batch:** `status` (both rules merged; contextual project-cover /
  data-status / media rules retained), `recruitment-roles`,
  `recruitment-actions` bases to utilities. `recruitment-card` and
  `detail-main` are pure markers (descendants only — no-op). Deleted the
  always-dead <=700px `.status{font-size:fs-8}` (later top-level override
  always won; probe/screenshot-caught when base deletion un-deadened it).
  Probe16 identical. Screenshots vs 3N set: 44/48 exact 0%; desktop-
  welcome 2.38% proven canvas-paint-timing jitter (same-code captures
  differ by the same 2.3833%; phase3n-vs-reshoot 0.0%) — welcome shots
  are flaky in both directions, treat as known-jitter family.
- **3P ProjectCard:** card/cover/icon/title/summary/bottom/foot boxes to
  utilities in UI.jsx (tones keep winning via their !important; hovers and
  all media/contextual rules retained — premium hover media included).
  Deleting the bases un-deadened a third styles.css "refinements" block
  and several media copies that workspace always overrode — 19 dead rules
  deleted (verified by a 9-width computed-style probe against a worktree
  at the pre-3P commit: 0 diffs). Summary <p> color uses `!` vs the global
  unlayered `p{color}` rule. Screenshots vs 3O set: 44/48 exact 0%.
- **3Q RepositoryCard/ProfileLinks:** repository-facts, suggested-skills,
  tag (font longhands as separate inherit utilities — the `[font:inherit]`
  shorthand emits after the font-size utility in TW v4 and would reset it),
  score-coverage, profile-links-editor, link-row, profile-link-list and
  the repo h2 to utilities; `.small` rule deleted (dead inside .panel —
  `.panel p` always won). Repository innards are API/data-gated in the
  prototype, so those were verified mechanically + in dist CSS; the link
  editor was probed live at 1440/390 via the Edit-profile toggle (0 diffs).
  Screenshots vs 3P set: 44/48 exact 0%.
- **3R Dashboard hero:** dashboard-hero/hero-eyebrow/workspace-label/
  dashboard-heading/dashboard-subtitle/home-create-actions/
  dashboard-search/search-submit/workspace-shortcuts/shortcut-icon to
  utilities in DashboardHero.jsx; styles.css bases deleted (display/align
  folded in), two dead gap refinements and one ≤950 align-items copy
  deleted (would have un-deadened). All media/descendant/hover rules
  retained via markers. Verified by 7-width probe (0 real diffs; only
  shadow-xs serialization). Screenshots vs 3Q set: 44/48 exact 0%.
  (First pass missed the subtitle <p> margin-bottom — the deleted base's
  `margin: 10px 0 0` had zeroed the UA 1em; restored with mb-0, verified by
  element-rect comparison against a pre-3R worktree.)
- **3R2 Dashboard sections:** dashboard-columns/home-workspace/workspace/
  stack/recommend-note/dashboard-post-list/attention-panel/attention-item/
  application-note/attention-clear(workshop mechanical)/workshop-panel/
  workshop-date/workshop-info/home-attention-links to utilities in
  pages/Dashboard.jsx. Split bases merged via 8-width probe; several dead
  styles copies deleted (recommend-note base/media, dashboard-columns
  min-1450/≤1150 media, ≤700 attention paddings, workspace ≤700 padding).
  Dead .main-column/.workspace-icon/.attention-type/.tiny-icon rules
  deleted (classes unused in JSX). 0 probe diffs; vs 3R: 44/48 exact 0%.
  (First pass missed recommend-note's live -6px margin-top from the styles
  base; restored with mt-[-6px], rect-verified.)
- **3R3 People/recommendations:** people-row/person-mini/mini-skill (Dashboard)
  and recommended-members(scroll-margin)/member-recommendation/
  recommended-person/recommended-name/suggested-role/recommend-reasons/
  evidence-link/recommend-footer to utilities; split bases merged via
  8-width probes on / and /projects/1, dead styles copies deleted
  (mini-skill base/refinement/media, member-recommendation ≤700 padding,
  person-mini ≤700 gap row axis). 0 probe diffs; vs 3R2: 45/48 exact 0%.
- **3S Leftovers:** portfolio-preview, notification-entry and
  recommendations-placeholder (mechanical, API-gated) bases to utilities;
  dead .notification-count rule and the entire unused .profile-panel/
  .profile-graphic/.profile-progress/.profile-checks family deleted from
  styles.css (grouped selectors narrowed to their live partners).
  LiveRecommendations placeholder verified mechanically. 0 probe diffs;
  screenshots vs 3R3 set: 44+/48 exact (jitter family only).
- **3T Modals/toast/tables:** modal-backdrop/modal/modal-heading/toast
  bases to utilities (dialog.jsx, UI.jsx, Toast.jsx; toast mechanical —
  state-gated), merged winners probed via a live dialog at 1440/390
  (only shadow-lg serialization diffs). Dead .modal-actions and
  .table-wrap rules deleted (unused). Markers retained for .modal
  descendants and <=700 media. Screenshots vs 3S set: jitter family only.
- **3U checkbox-label + dead rules:** checkbox-label migrated at MyProfile
  (profile-form context) and Forms dialog (modal context) with `!`
  utilities where the retained grouped label rules compete; probed live at
  both sites (0 diffs). Dead .greeting-dot/.eyebrow/.workshop-info .eyebrow
  and contextual .state rules deleted (classes never emitted; the
  .profile-header > button grouping narrowed, not deleted).
  Screenshots vs 3T set: jitter family only.
- **3V Landing:** landing/nav/nav-links/hero/h1/hero-p/steps/step-span/
  step-p/footer-padding to utilities in LandingPage.jsx (styles-only
  bases deleted; ≤700 media and premium-depth rules retained via markers
  and still win). Footer uses `!pb-[20px]` vs the .page-footer shorthand
  (shell batch migrates .page-footer proper). 0 probe diffs vs 3U set.
- **3W1 Sidebar:** sidebar/brand(+small)/campus-switch/nav-label/main-nav(+link/
  active)/sidebar-create/bottom/prototype-label/role-switch(+select)/sidebar-profile/
  sidebar-close to utilities in WorkspaceSidebar.jsx; sidebar base rules deleted
  from both sheets (transcribed merged winners: ws width token
  var(--sidebar-width) with the ≤1150px styles padding was dead, 224px from the
  ≤1250px token — probed at 7 widths; select globals beat plain utilities, so
  the select got `!` forms). Markers retained for .is-open drawer state,
  :hover/.active/.avatar descendants, focus ring, and the ≤700px transform media.
  Dead copies deleted incl. ≤1150/≤700 sizes styles.css carried but workspace
  always overrode (brand/campus/link/profile), and unused classes
  brand-light/campus-icon/nav-count/semester. Probe26 (sidebar parts ×7 widths)
  0 diffs; shots vs 3V 44/48 exact, jitter family only.
- **3W2 shell rest:** topbar(+breadcrumb/strong/span, topbar-right,
  workspace-context, connection-dot, divider), app-body, page-footer (dashboard
  + landing), mobile-bottom-nav(+links/span/dot), skip-link, sidebar-overlay
  to utilities; bases deleted from both sheets. Responsive transcriptions use
  literal `[@media(max-width:700px)]`-style variants because Tailwind v4
  `max-[700px]:` is strict `<700px` (`not all and (min-width:700px)`) while the
  hand CSS breakpoints are inclusive — probed at exactly 700/390 to confirm.
  Markers retained: app-body (sidebar-collapsed state rule), page-footer
  (>span:first-child ≤700 rule), mobile-bottom-nav/sidebar-overlay (≥701px
  hide group + reduced-motion). Dead: unused .page-description family, styles
  ≤700/min-1450/≤1150 shell copies the workspace sheet always overrode — incl.
  the min-width:1450 `.sidebar{width:250px}` copy 3W1 un-deadened (sidebar at
  ≥1450px is back to the pre-3W1 248px token; also completed the sidebar's
  ≤700px 285px/max-width/padding-top media transcription 3W1 left in CSS).
  Element rules (main/h1/p/inputs) intentionally untouched for Phase 4.
  Probe28 (9 widths incl. 1500px, drawer-open overlay) 0 diffs except the
  sidebar@1500 restoration; probe26 sidebar parts still 0 vs pre-3W1; shots
  vs 3W1 43/48 exact, jitter family only.
- **Phase 4 Preflight ON:** `tailwindcss/preflight.css` imported into the
  base layer before base.css, with the rendered output kept pixel-identical.
  Two mechanisms mattered. (1) base.css lost its inner `@layer base` wrapper:
  imported with `layer(base)` from tailwind.css, the wrapper nested its rules
  into a sublayer sorting BEFORE Preflight's direct base rules, so the reset
  won ties it should lose (inputs lost padding/background/border, h2 lost its
  size). Unwrapped, the project defaults are direct base rules imported after
  Preflight and win again. (2) Elements that had relied on UA defaults lost
  them to the reset; the relied-upon ones are restored in base.css exactly as
  the UA computed them: `body{line-height:normal}` (stops Preflight's html
  1.5 inheriting everywhere), `p{margin-bottom:1em}`, h3 margin/weight,
  `small{font-size:smaller}`, svg inline/baseline (inline icons in headings
  had dropped to their own line), and `button[data-slot="button"]`'s UA
  2px outset border (shadcn buttons are borderless by design but kept the UA
  edge in the baseline; Preflight removed 4px/button — anchors rendered via
  asChild excluded, they never had it). Detached-element probe (probe29)
  confirms only unused elements differ now (h4–h6, sub/sup, pre, blockquote,
  figure, hr have no usages; ul/ol/img/fieldset/button-padding sites are all
  classed and screenshot-exact). Probe28 shell parts still 0 diffs (except
  the 3W2 sidebar@1500 restoration); shots vs 3W2 43/48 exact, jitter family
  only. Baseline saved as /tmp/phase4-shots.
- **Post-Phase-4 fixes (merge-readiness, no conflict with main):** (1) Removed
  stray `sr-only` from the skill-gaps table `<section>` in SkillGaps.jsx (same
  fix as main's f552ff9; the class was meant only for the "Actions" header
  span). The faculty skill-gaps table now renders — faculty-skill-gaps shots
  intentionally differ (taller pages); new baseline /tmp/phase4fix-shots.
  (2) `.project-grid` (last score-20 candidate from the parallel main audit)
  migrated to utilities in Dashboard.jsx; merged winners probed (probe31,
  4 widths, 0 diffs): base 2-col/gap-16px/stretch + workspace ≤700px
  1-col/gap-17px transcribed as an inclusive media variant; dead styles.css
  ≤700px gap-12px copy and both duplicate grouped ≤390/≤700 copies deleted
  (explore-grid twin keeps its workspace ≤700px rule). Shots vs Phase 4:
  exact everywhere except the intentional faculty-skill-gaps change and the
  jitter family.
- **`MAIN-HOTFIX.patch` (repo root)** — generated against `origin/main` HEAD
  (b690f0b) and verified to apply cleanly (`git apply --check`): restores the
  responsive media rules deleted by main's Batch 2/3 conversions
  (`.posts-layout`/`.posts-aside` ≤1050px, `.team-details`/`.portfolio-grid`
  ≤950px, `.skill-gap-overview` ≤850px, `.form-grid`/`.landing-steps` ≤700px —
  values copied verbatim from the pre-batch stylesheet), restores
  `NativeLifecycle` + `mobile.css` in `main.jsx` (dropped in main's 98ef7ef,
  never restored), and re-adds the `topbar-divider` class so its ≤700px hide
  rule applies again. Verified in a detached worktree of main (probe32:
  computed columns/gaps at 1440/1000/900/800/390 all match the original
  winners; modal `.form-grid` included). Apply on main with
  `git apply MAIN-HOTFIX.patch`. This branch does not contain the regressions
  (its conversions retained/probed the media behavior), so merging needs no
  equivalent change here.
- **Account sheet (account.css 649 → 222 lines):** layout/form/connected
  states migrated to utilities (Account.jsx, AccountForm.jsx, artwork root in
  AccountArtwork.jsx). Kept in CSS deliberately: the 3D artwork sculpture
  geometry/keyframes + auth spinner (spinner class is referenced from
  AccountForm). Dead `.account-story-footer` rule deleted (no JSX uses it;
  probe-confirmed absent).
  Cascade trap found by probe34: workspace.css is UNLAYERED with global
  `p{color:#617064}`, `h2{letter-spacing:-0.01em}`, `.panel p/h2`, and an
  `input:focus-visible` outline rule — these beat layered utilities, whereas
  the old account.css won by (later source order at equal/higher
  specificity). Affected utilities carry `!` (text colors on copy/intro/
  hint/field-errors/private-note, h2 letter-spacing, connected-branch
  `.panel`-descendant values, input/auth-error focus outlines). TW scale
  utilities use the CSS `scale` property (rects identical at 900/390).
  Probe33 (before) vs probes34–36 (after): all computed values identical at
  1440/900/700/390 incl. offline status, field errors, and focus ring;
  before/after screenshots of the form state diff at jitter level
  (0.03–0.19 mean abs). The signed-in branch cannot be probed without the
  API (fresh context renders the form); its utilities transcribe the CSS
  values verbatim and carry `!` where the `.panel` descendants are exposed.
  (Also noted: premium-depth.css `.account-depth-mark` is dead — no JSX.)
- **UX readability pass (crowded/distracted feel):** Audit found the real
  causes: 9–13px light-grey meta text (`--color-faint` #909986 = 2.8:1,
  base `p` #737a74 = 4.1:1), body line-height `normal` (~1.15) inherited
  everywhere, 40px page gutters, and the dashboard workshop card crushing
  its text to one word per line (link auto-placed in grid col 3).
  Changes: `--fs-*` ramp +1px at the small end (9→12, 10→13, 11→14, 12→15,
  13→16; body 16px unchanged — deliberately moderate, no oversized type);
  75 JSX `text-[10–13px]` literals +1px; Eyebrow 12→13px. Text colors
  strengthened to ~6.7:1 on the canvas (`p` #617064/#737a74 → #4c5c48,
  `--muted` same, sage #68745e→#55634c, faint #909986→#6d7a68 ≈4.5:1 on
  white cards). Body line-height `normal`→1.5 (supersedes the Phase-4
  restoration for body only; `p` stays 1.6, UA margins/weights untouched).
  Page gutters up (main padding winners only: 40→44px desktop, 25→28px
  ≤1100px, 17→20px ≤700px; the dead styles.css copies left as-is so they
  stay dead). Global `:focus-visible` ring added in base.css (2px
  var(--ring), offset 2px; component rings still win as utilities).
  Workshop card restructured: heading spans all columns with the
  "View workshop" link in the heading row, info spans cols 2–3
  (text column ~60px → ~181px at 1440). Dead `.account-depth-mark`
  decoration deleted. Verified: probe37 (body 16/1.5, gutters
  44/28/20, workshop width at 3 widths, Tab focus ring on skip link)
  and screenshots (home/projects/welcome/teams/account desktop +
  home/account mobile) — readable, calm, no overflow/clipping; lint
  clean. Welcome-page hero/animation untouched (brand moment, separate
  from workspace density).
- **Main-merge restoration:** Merging origin/main (3580936) auto-took main's
  base-only utility strings for form-grid/posts-layout/landing-steps/
  portfolio-grid/team-details/skill-gap-overview (no responsive variants),
  resurrected ~167 lines of deleted styles.css bases (.app-body 239px,
  .topbar, .breadcrumb, .search-field, …) that beat utilities — mobile
  content was squeezed to 111px by the 239px margin — dropped the
  topbar-divider ≤700px hide, and lost NativeLifecycle/mobile.css from
  main.jsx. Restored: styles.css/workspace.css from 47b61de + UX edits
  re-applied (diff vs 47b61de = only the UX lines + date-label color);
  responsive variants added to the six grids (probe38/43: all track
  counts/gaps correct at 1440/1000/900/800/500/390 incl. modal form-grid;
  ≤500px skill-gap gap carries `!` because TW orders the ≤850px variant
  later); JSX strings restored where main's relied on deleted CSS
  (search-field, filter-panel ×2, gap-table section, member-recommendation,
  post-author, DashboardHero date-label/heading-actions, UI Heading
  actions, topbar divider); NativeLifecycle + mobile.css restored in
  main.jsx keeping the env-gated Router. `.gap-table{padding:10px 18px}`
  retained rule still wins over the section's p-[32px] utility — same as
  pre-merge (verified identical rule at 47b61de), not a regression.
- **Second main integration (full merge, main's design wins):** PR #1 merged
  at 3580936; main then gained a parallel redesign (global design system,
  React Bits/Bencho, UI/UX refinement, 9bdaaf4). Merging origin/main into
  this branch conflicted in 15 design files; resolved favoring main's
  design wholesale (its fs ramp/lh 1.65/darker sage-faint/focus ring
  supersede the UX pass above). Ported back only functional items, each
  probe-verified on the new design: landing-steps ≤700 variants (main's
  LandingPage rewrite had dropped them; the other five grids' variants
  survived auto-merge), topbar-divider ≤700px hide, main{} gutters
  44/28/20px. Two main-side leftovers fixed: base.css body had both
  `line-height:1.65` (new) and the Phase-4 `line-height:normal` in the
  same rule — the stale declaration shadowed the new one; and styles.css
  `.app-body{margin-left:260px}` unlayered beat the ≤700 `ml-0` utility,
  squeezing mobile content to ~130px (rule deleted; utilities + token
  now govern, 252px token wins on desktop). MobileBottomNav inactive tabs
  used `text-muted` = main's near-white `--color-muted` surface token
  (invisible on white) → `text-muted-foreground`. NativeLifecycle/
  mobile.css survived the auto-merge in main.jsx. Verified: build+lint,
  probe44/45 (grids, app-body, divider, body lh), screenshots home/
  welcome/skill-gaps/account-mobile.
- **Dashboard de-crowding pass (spacing-led):** Removed the hero's decorative
  DepthMark + floating date row and the shortcuts triplet (duplicated sidebar/
  bottom-nav destinations; Skill Exchange remains reachable via Discover tabs),
  cutting ~120px before content. Vertical rhythm widened: dashboard sections
  space-y 32→40px, right rail 24→32px, section-heading margin 16→20px at 16
  sites, Heading component 28/24→34/28px, hero 28/24→36/28px, page footer
  mt 27→36px. Card padding up: workspace/attention/workshop cards 20→24px,
  teammate strip 18→22px, ProjectCard 20→24px (cover bleed adjusted -21→-25px
  to match), project grid gap 16→20px. Verified: build+lint, before/after
  screenshots (home d/m, projects, teams) — calmer hierarchy, no overflow.
- **Recommended-members ownership + per-project matching fix:** Defects found:
  (1) demo `ProjectDetail` rendered the full Recommended Members section (with
  invite buttons) to every viewer of every project — students saw owner-only
  recruitment info; remote mode was already owner-gated. (2) Non-sample
  projects fell back to shared category fixtures (same list per category;
  a Python/PostgreSQL backend project got an IoT developer). (3) Owner/team/
  already-invited exclusions were not applied. Fix: `ProjectDetail` computes
  `owned` (remote: ownerId; demo: posted requirements) and gates both the
  aside anchor and the section; `DemoRecommendedMembers` also returns null
  for non-owners (defense in depth) and drops the "Invite to my project"
  path. `getMemberSuggestions(project, data)` now: keeps curated fixtures
  for the six sample projects, otherwise computes per-project matches from
  listed skills (normalized overlap with required skills), open-role fit
  (synonym groups), and interest overlap — ranked, top 3, with reasons and
  the person's own post as evidence; exclusions (owner name, current team
  members, already-sent invitations) apply on both paths. Copy now honestly
  labels demo matching as sample/frontend matching, not live AI. Verified:
  matcher unit checks (IoT/web/data projects differ correctly; owner+invited
  excluded), browser probe46 (student views @1440/390: section+text absent,
  apply intact; owner flow: post requirement → detail shows Rohan Das for
  Arduino/Python+IoT-role project), before/after screenshots, build+lint.
  Explore `ProjectCard`s never rendered member lists (verified) — untouched.
- **Section-tab bar back-link glue fix:** `.section-navigation` was
  `display:inline-flex` (governed by the unlayered `workspace.css` base rule,
  which beats the layered utility), so pages whose first element is an
  inline-flex back link (ProjectDetail, PersonProfile, StudentSkillGaps)
  rendered it on the same line, glued to the right of the tab bar. Fix at
  the root: nav is now `display:flex; width:fit-content` (workspace.css rule
  + JSX utility aligned) — block-level own line, shrink-wrap width preserved.
  Verified by geometry probe47 (before: backlink top 122 < nav bottom 163,
  left = nav right edge; after: top 191 ≥ 163 on all three pages; nav width
  unchanged 588px desktop / 350px mobile; explore/teams unaffected) +
  screenshots @1440/390. Build+lint pass.
- **Page subtitle copy (Explore / Find Teammates / Project Recruitment):**
  The drafted descriptions were not in the codebase: Explore had a
  poetic/vague subtitle, the other two had none. Replaced/added functional,
  verb-led subtitles matched to each page's actual controls (Explore
  search+filters; Teammates name/skill/interest search; Recruitment owned
  requirements + applicants/recommendations links). Before/after
  screenshots @1440 verified; build+lint pass. Note: most other pages are
  title-only by design (Explore was the exception) — left as follow-up.
- **Prototype-disclaimer removal:** Removed all user-facing "Prototype: ..."
  notes (Recruitment page footer note; Forms media/invite/connect hints —
  now render only in remote mode, avoiding empty margined hint paragraphs;
  plus the "recommendation services are not connected" clause in the
  Recommended Members empty state). Verified by DOM probe48 (no "Prototype"
  text on Recruitment, invite modal, create-post modal; no empty hints) +
  screenshots; build+lint pass. Deliberately kept: the Recommended Members
  "not a live AI recommendation" sample-matching label (explicit earlier
  requirement) and code comments (not user-facing).
- **Find Teammates project-specific recommendations:** If the user has
  project requirements, a "Recommendations for" selector appears at the top
  of the filter panel (All students + each requirement; URL param
  ?project=). Selecting a project re-ranks the directory: matched students
  first (rank order from `getMemberSuggestions(project, data, people)`),
  with a "Recommended" pill and their top reason line on the card; invite
  prefills that project + suggested role. Search/role/availability filters
  still apply to the whole list; "All students" restores the plain
  directory. With no requirements, behavior is unchanged plus a small
  message ("Post a project requirement to get project-specific teammate
  recommendations.", opening phrase links to the requirement form).
  Matcher generalized: optional people pool (fixtures + evidence posts
  stay demo-only; string-skills tolerant) so remote catalogs rank too.
  Per point 4, the two invitation browser-only disclaimers were restored
  (invite form hint + Recruitment footnote) — other Prototype notes stay
  removed. Verified by probe49 (14 assertions: both states, selector
  ranking Rohan>Dev for an IoT/Python project, All-students restore,
  disclaimers) + screenshots d/m; matcher unit checks incl. custom pool.
- **Prototype wording removal (UI kept disclaimer, simplified):** No
  user-facing text now contains "prototype" (code comments only). The
  invitation disclaimer stays visible at send time with simple wording
  ("Invitations stay in this browser only. No messages are delivered to
  students.") so delivery is never implied; the duplicate Recruitment
  footnote, "in this prototype" (Recommended Members), "working
  prototype" (ProjectDetail deliverable -> "working first version") and
  landing-footer "Frontend prototype" were removed/reworded. Verified by
  probe50 DOM text checks on recruitment/invite/landing/detail +
  screenshot; build+lint pass.
- **Dashboard text-size audit + targeted increases (standards-based):**
  Measured computed sizes @1440/1000/390, then applied professional
  floors: no reading/meta text below 12px; secondary text 13px; content
  and links 14px; same-level headings share one size; responsive steps
  decrease monotonically. Changes: section-heading links 13->14px
  (governing workspace.css:271 + styles:1387 + mobile copy); rail panel
  h2s 15->18px (>950px), 17px (<=950px), 16px (<=700px — also fixes a
  pre-existing inversion); workspace card title 15->16px, date 12->13px;
  attention label 13->14px, Review-invitation button 13->14px,
  application-note subtext 12->13px, caught-up text 13->14px; teammate
  role 12->13px, View profile 13->14px; workshop label/NOV 12->13px;
  page footer 12->13px (styles .page-footer --fs-9->--fs-11; JSX utility
  was losing to unlayered CSS); ProjectCard category/owner-line/
  View-project 13->14px incl. the <=700px .card-bottom media copy.
  Deliberately unchanged: tag chips, status pills, count badges, avatar
  initials (12-13px label conventions), body/summary text (already
  14-15px), h1/card titles. Verified by probe53/54 computed sizes at
  1440/1000/390 + screenshots (dashboard d/m, explore); build+lint pass.
- **Create Post progressive disclosure:** The form now adapts to the
  post type instead of asking for everything at once. Default for a new
  post is "Learning update" (short form: Title, Type, Description,
  Skills, suggestions checkbox, Date prefilled today). Project-style
  types (showcase/personal experiment/hackathon/achievement) additionally
  show GitHub/demo URL and supporting media; showcase/personal/hackathon
  also show Status. Removed the "Activity intent" select (overlapped the
  type choices) — intent is now derived from type on submit
  (learning/teaching/want-to-learn/activity) so existing data consumers
  (profileSignals revision hash) are unaffected. Suggestions checkbox
  moved under Skills with plain wording ("Use my skills from this post
  for teammate and project suggestions"); "Category" relabeled "Type of
  post". Payload-safe: submit guards optional media input, hidden fields
  keep prior values on edit (item spread), status only exists where
  shown. Verified by probe56 (10 assertions: learning short form w/
  prefilled date, showcase reveals fields, publishing both kinds, media
  guard, hackathon status) + screenshots d/m; build+lint pass.
- **Plain wording for Student Posts profile card + invitation note fully
  removed:** "Your evolving profile / Published work and learning updates
  appear on your profile automatically / Activity topics / View Activity
  & Learning / Post topics stay separate from your self-declared skills"
  rewritten as "Your activity / Posts you publish appear on your profile
  too. / Posts / Skills in posts / View your profile / Skills in posts
  are kept separate from the skills listed on your profile." (feature,
  counts and link unchanged). Invitation browser-only disclaimer removed
  entirely per latest instruction (invite hint now remote-only like the
  other forms; no "browser/delivered/prototype" UI text remains).
  Verified by probe57 DOM text checks + grep; build+lint pass.
- **Tailwind conversion of remaining styles.css legacy classes (no visual
  change):** Converted the last component classes in styles.css/workspace.css
  to utilities and deleted the dead ones, verified by probe58 computed-style
  snapshots (17/17 PASS at 1440/700/390 + focus ring + hover + screenshots).
  Dead families deleted (zero JSX usage, 111 rules): topbar/breadcrumb,
  campus-switch, prototype-label, wide-project, person-mini/people-row,
  requirement-prompt, dashboard-actions-strip, dashboard-post-list,
  post-composer, home-attention-links. Converted to utilities carrying the
  values the old CSS actually rendered (unlayered CSS had been silently
  beating the utilities already present at the sites): filter-panel
  (radius 16px, margin-bottom 24px, padding 20px at all widths — the
  12px/20px/15px utilities were shadowed), filter-row margin-top 16px,
  search-field wrapper+inputs (radius 8px, padding-left 14px, focus ring;
  per-site borderless transparent flex-1 15px inputs; student/gap container
  input rules folded in), page-footer (margin-top 32px, padding-top 20px,
  #6c7868, first-span max-width 50% at <=700px), notifications (bell/entry
  dots, <=700px fixed popover top 57px/right 12px/max-height 75vh, heading
  padding 16px, h3 flex row, mark-all 13px, entry hover #f1f6e9 via
  [&:hover] to keep legacy unguarded :hover, read colour #64775a).
  Deliberately kept as CSS: :root design tokens/type ramp, descendant
  typography rules (.panel p/h2, .section-heading > a/h2, .filter-row
  input/select, .results-line select, .student-post-filters/.gap-filters
  select, .notification-empty) — converting means touching shared
  components or duplicating magic numbers for no gain. Boundary note: new
  responsive utilities use inclusive [@media(max-width:Npx)] to match the
  old media queries at the exact breakpoint (Tailwind max-[Npx] is
  exclusive in v4). styles.css 2407->1909 lines, workspace.css 1136->932.
- **Follow-up fix (user-reported "colours feel missing", found by
  pixel-diff):** The conversion's `.search-field:focus-within` deletion
  matched mid-selector-list (the rule was
  `.dashboard-search:focus-within, .search-field:focus-within {...}`),
  deleting the shared outline block and gluing the following
  `@media (max-width: 700px)` header onto `.dashboard-search:focus-within`.
  The whole block (heading `.primary` font sizes, `.summary`, `.card-top`,
  `.right-column`, `.icon-button`, `.sidebar-create`, `.card-foot`, ...)
  became a nested rule applying only while the dashboard search is focused,
  so <=700px layouts lost those styles (e.g. Create Post button 14px->12px,
  no longer wrapping under the heading; desktop unaffected). Repaired by
  restoring the `.dashboard-search:focus-within` rule + media header.
  Verified by structural audit of every rule path in both sheets (zero
  missing/moved rules beyond intended deletions), before/after pixel-diffs
  0.000% on 6 pages at 1440+390 (welcome390 0.007% = landing animation
  frame), probe58 17/17, lint+build pass.
- **Skill Exchange peer-learning wording + profile selects + persona
  rename:** Skill Exchange kept as a lightweight peer-help board (no
  workshop scheduling/registration/attendance): filters renamed
  Offering/Requesting -> Offering help / Looking for help (stored values
  unchanged), card pill follows, and the generic Connect button becomes
  "Request help" on offering listings and "Offer help" on
  looking-for-help listings (own listings keep "Edit exchange";
  connection requests stay in their own tab; cards already show skill,
  description, student name, availability). Demo persona renamed
  Alex Morgan -> Ethan Parker everywhere (seed profile + team member
  lists; localStorage seed key bumped v1->v2 so returning demo users
  re-seed). Profile form: Academic year is now a Year 1-4 select (was
  free text like "3rd year"; legacy values digit-normalized), Weekly
  availability a fixed-range select (1-3 / 4-6 / 7-9 / 10+ hours per
  week via shared WEEKLY_AVAILABILITY_RANGES; seed values remapped,
  unknown legacy values preserved as an extra option). Same
  availability select in the project form. Verified by probe68 (27
  assertions: rename on profile/teams, selects + save/persist, filter
  labels + filtering, create/edit own listing, connect-request flow)
  + screenshots; lint+build pass.

- Profile alignment + others-profile display (PR #16): "Review profile
  updates" rows restructured so Dismiss/Review (Cancel while editing)
  align with the skill title instead of floating beside the open form;
  the review form is now a clean grid (skill/topic full width, "Add as"
  select + Save button sharing one baseline, stacking full-width on
  mobile). MyProfile bottom grid uses items-start so the Activity &
  Learning panel no longer stretches with dead space beside a long
  review panel. PersonProfile hero now matches the own-profile identity
  hero: green-ring avatar, large name, course/role/availability as
  separate stacked meta lines, availability badge + Invite action
  aligned right; skills/interests/experience as labeled chip sections
  and the Project interests panel no longer stretches empty. Timeline
  meta loses the Eyebrow's leading dot (single dot marker). People seed
  course strings normalized to "Year N" format. Verified by probes
  70-73 (alignment metrics + save flow + invite dialog + screenshots
  at 1440/390); lint+build pass.

- Structured-input audit (PR #17): new `src/utils/options.js` centralizes
  dropdown/suggestion choice lists (project categories, exchange
  day-parts, course + role suggestions) with a map of where each list
  is used, so choices stay in sync with seed data and are easy to find
  when studying the code. Skill Exchange availability changed from
  free text to a day-part select (Weekday mornings/afternoons/evenings,
  Saturday mornings/afternoons, Sundays, Weekends, Flexible; legacy
  custom values preserved as an extra option). Profile Course and
  Preferred role, plus the invite form's Proposed role, now use
  datalist suggestions (pick or type — custom values still save).
  Skills fields gain "e.g. React, Python, CSS" placeholders; Interests
  label matches the skills "(comma separated)" hint. Verified by
  probes 74-75 (datalists rendered, custom course saves, exchange
  select create/edit preserves value, invite datalist); lint+build pass.

- Forms.jsx split + workshop time (PR #18): the ~730-line Forms.jsx is
  now an orchestrator (modal state, titles, submit(), delete
  confirmation) with each form body in its own presentational file
  under src/components/forms/ (PostForm 135 lines incl. its category
  lists, RequirementForm, ApplyForm, InviteForm, ExchangeForm,
  ConnectForm, ActivityForm, ReportForm, WorkshopForm, plus
  helpers.jsx exporting makeFieldHelpers). Bodies were moved
  mechanically/verbatim — verified submit() (264 lines) and the
  delete branch are byte-identical to HEAD before/after. Workshop
  form gains a Time input (type=time) stored via the existing
  FormData spread and shown on the card as "date · time" only when
  set (attendance logic still compares date only). Verified by
  probes 76-81 exercising every modal flow (post create+delete,
  requirement publish with role fieldsets, apply, invite, exchange,
  connect, activity, workshop+time; report has no local-mode UI
  entry — remote-only button — so it is covered by lint/build +
  verbatim-move diff); lint+build pass. Legacy CSS conversion
  deliberately NOT included (kept deferred; not-breaking priority).

- Collapsible attention panel + warmer background (PR #19): Dashboard
  "Needs your attention" panel is now collapsible via a header
  chevron button (aria-expanded/aria-controls, chevron rotates
  180deg, expanded by default); the count badge stays visible while
  collapsed so pending items are never hidden silently. Page
  background token --bg warmed #f6f7f5 -> #f7f6f1 (single token;
  body + tailwind canvas/background derive from it) — same
  lightness, slightly less blue, white cards unaffected. Verified
  by probes 82-83 (toggle both ways, badge persists collapsed,
  computed html bg rgb(247,246,241), chevron rotate) + screenshots
  at 1440/390; lint+build pass.

- MyProfile column flow + Remove-update wrap (PR #20): the separate
  bottom row (Review updates + Activity & Learning) is removed;
  ProfileSuggestions now sits at the bottom of the left identity
  column and ActivityProfile at the bottom of the right activity
  column, with items-start on the detail grid. This eliminates the
  ~150px dead band that appeared under the shorter column inside
  the stretched grid row (now a uniform 20px column gap between
  stacked panels). Reviewed-update "Remove update" button gains
  shrink-0 + whitespace-nowrap (was wrapping to two lines, 46px
  tall; now single-line 23px) and its text div min-w-0. Verified by
  probe85 (gap measurements, single-line button, remove flow,
  panel/column alignment, mobile stacking order) + screenshots;
  lint+build pass.

- InfoHint tooltips + attention collapsed by default (PR #21): new
  src/components/InfoHint.jsx — circled-i icon showing short
  explanatory text as a tooltip on hover/focus (standard pattern).
  JS-free: absolute + pointer-events-none (no layout shift, no
  click blocking), width capped min(240px,72vw), per-instance
  small-screen anchoring (align start/end; centered >=640px) so it
  cannot run off either viewport edge; ancestor-hover via arbitrary
  variant (Tailwind group-hover is @media(hover:hover)-gated and
  silently dead on some environments — verified in headless).
  Applied where a whole paragraph existed only to explain a
  heading: "Review profile updates" (text: "Choose what your
  activity adds to your profile. Reviewed updates are not verified
  skills."), "Activity & Learning" (own + others' profiles via the
  shared component), and Student Posts "Your activity" aside.
  Dashboard "Needs your attention" now collapsed by default
  (badge still visible; chevron expands). Verified by probe86
  (16 assertions: default-collapsed + badge, expand, tooltip
  text/visibility on hover+focus, zero layout shift, viewport
  bounds desktop+mobile) + screenshots; lint+build pass.

- Profile right-column alignment fixes (PR #22): (1) MyProfile
  detail-grid panels normalized p-[28px] -> p-[32px] so all column
  headings share one left edge (Activity/Review panels were 32,
  the rest 28 — a visible 4px heading offset). (2) Activity &
  Learning header row now flex-wrap with a min-w-0 heading group:
  "Manage posts" wraps below the heading instead of squeezing it
  to 3 lines and overflowing the panel (was +17px past the
  viewport at 1024px). (3) InfoHint gains an "endAlways" anchor;
  Activity hint uses it — at laptop widths the icon sits near the
  panel's right edge, so centered/start tooltips overflowed the
  viewport (hidden tooltip still counts toward scrollable
  overflow: +116px at 1024, +65px at 320). Verified by probes
  87-90 + 89 rerun: heading left edges equal, heading <=2 lines,
  Manage posts inside panel, zero horizontal overflow at
  1440/1280/1024/768/390/320; screenshots checked; lint+build pass.

- ProjectCard corner arrow removed (PR #23): the ArrowUpRight at
  the top-right of each card title duplicated the footer's
  "View project" action to the same destination. Removed from the
  shared ProjectCard component (Dashboard, ExploreProjects,
  FacultyWorkspace, LandingPage all consistent); title remains a
  link (now plain block, no justify-between spacer). Verified by
  probe91 (no svg in any .card-title on dashboard/explore, title
  click still navigates to /projects/:id, View project links
  intact) + screenshot; lint+build pass. Note: .card-title svg
  CSS in styles/workspace now inert — left in place per the
  deferred-CSS policy (deleting CSS is the risky part).

- ExploreProjects filter bar cleanup (PR #24): "More filters"
  button and skill input matched to the selects' 46px height
  (were 39px/47px, tops visibly offset in the row); "Reset
  filters" only renders when a filter/search/sort is actually
  active (was always shown); results-line sort gains a visible
  "Sort" label. Category needs no new work: the requirement form
  already stores a category per project (shared PROJECT_CATEGORIES
  dropdown), cards display it in their header, and this filter's
  options are derived from the categories present in posted
  projects — verified by probe93 (heights, reset visibility
  lifecycle, filter+reset round-trip, derived options, mobile
  no-overflow) + screenshots; lint+build pass. Note: the open
  native <select> popup overlapping the panel (user screenshot 2)
  is OS-drawn and cannot be styled — standard browser behavior.

- No "not verified" disclaimers; activity skills deduped (PR #25):
  removed the defensive "not verified" phrasing from all six
  user-facing spots, reworded positively (state what things are):
  Activity tooltip now "Built from published posts, with the
  skills they mention.", Review tooltip drops its second
  sentence, save toast is "Profile update reviewed.",
  recommendations paragraph drops "No verified expertise is
  inferred.", team-completion intro is "Record the team's actual
  participation.", topic suggestions say "Select the topics that
  fit your post." ActivityProfile gains declaredSkills prop
  (wired from MyProfile profile.skills and PersonProfile
  p.skills): "Skills explored in posts" chips now exclude skills
  already declared on the profile, and post-skill dedupe is
  case-insensitive — no skill names repeated on one page.
  Verified by probe94 (chips == [Accessibility] only on MyProfile,
  new tooltip texts, zero "not verified" in page text, toast text,
  person page renders) + grep (no user-facing "verified" left in
  JSX; LiveRecommendations/TopicSuggestions are remote-mode only,
  covered by source+build) + screenshot; lint+build pass.

- Full-app audit sweep + small fixes (PR #26): probed all 10 main
  routes at 1440px and 390px — zero horizontal overflow, zero
  page errors everywhere. One a11y gap found: the mobile
  icon-only sidebar "Create Post" button had no accessible name
  (text hidden by CSS at <=700px) — added aria-label="Create
  Post" (desktop visible text unchanged). Also dropped the
  "(self-declared)" suffix from the Skill Exchange destination
  labels ("Can offer help" / "Offers help") for consistency with
  PR #25's credibility wording pass; stored destination values
  unchanged. Kept deliberately: "self-declared information" in the
  recommendations basis sentence and the faculty SkillGaps
  heading "self-declared student skills" (descriptive there).
  Verified by probe97 (aria-label at 390px, desktop text intact,
  teaching-destination reviewed label) + probe96 sweep; lint+build
  pass. Flagged not-changed: MyProfile "Recent work" panel lists
  the same posts as the Activity timeline below it (product
  choice), legacy descendant CSS conversion remains deferred.

- Workshop details + host editing (PR #27): workshop cards now
  show an explicit details block with icons — formatted date
  ("2 Nov 2026", was raw ISO in a tiny eyebrow), time, and place;
  missing time/place render "Time/Location to be announced"
  instead of silently absent. Seed workshop gains time 15:00 +
  location Innovation Lab (matching the dashboard demo details;
  existing saved data untouched). The posting person (host) now
  gets an Edit workshop button in any view (isHost: host_id match
  remote, host name match local) alongside Register; manage
  actions (registrations/cancel/complete) and publishing stay
  faculty/admin-gated as before. Verified by probe98 (seed card
  details + no Edit for non-host student, minimal workshop
  placeholders, host Edit in student view, edit prefill + save
  updates card, mobile no-overflow) + screenshots; lint+build pass.

- Remove duplicated "Recent work" panel (PR #28): MyProfile's
  right column listed the same posts twice — the Recent work
  panel (latest titles) and the Activity & Learning timeline
  below it. Removed the Recent work panel (with a comment
  explaining why); posts remain fully listed in the timeline,
  and the portfolio stays reachable via the My Portfolio tab
  (verified in DOM) — the panel's View portfolio button was the
  only other loss. Also: full-route overflow sweep at 1024/768px
  (13 routes incl. project detail, applications, portfolio)
  found zero horizontal overflow; text contrast rechecked on the
  warm background (--muted/--color-sage #4d5751 = 6.9:1 on
  #f7f6f1, ink 15.9:1 — no change needed). Verified by probes
  99-101 + screenshot; lint+build pass.

- Edit-profile recommendation hint (PR #29): added a labelled
  InfoHint row ("What affects my recommendations ⓘ") at the top
  of the Edit Profile form — visible only while editing — with
  simple text: "Your skills, interests, role and availability,
  plus your posts, shape project and teammate suggestions.
  Anything left empty is simply left out of scoring." Placement
  note: first tried next to the heading's Cancel button, but the
  page heading wraps at 320px (icon lands at the left edge and
  the tooltip ran off-screen); moved inside the form's
  top-right, which is stable at every width. Fields stay
  optional by design (see PR body): missing factors are omitted
  and weights renormalised server-side, with limitations shown;
  mandatory bio/interests would invite filler text that degrades
  semantic matching and would lock out students who have no
  skills/interests yet. Verified by probes 102-103 (hover+focus
  tooltip, exact text, within viewport at 1440/390/320, no
  overflow, hint only in edit mode) + screenshots; lint+build pass.

- About + Interests mandatory (PR #30): Edit Profile form now
  requires bio ("About you") and interests — they feed the
  semantic factor (S, 35%), so every saved profile carries text
  for matching. Skills/preferred-role/availability remain
  optional, so a student with no skills yet can still save.
  Tooltip from PR #29 reworded to stay accurate ("The more
  complete your profile, the better the matches."). Note:
  existing profiles saved with empty About/Interests will be
  prompted to fill them on their next profile save (HTML5
  validation, same pattern as name/course/year). Verified by
  probe104 (required flags per field, empty-interests and
  empty-bio saves blocked with valueMissing, valid save +
  "Profile saved" toast, updated tooltip text, mobile clean);
  lint+build pass.

- Per-field recommendation hints (PR #31): replaced the single
  top-of-form ⓘ row (PR #29) with a small circled-i right after
  each recommendation-affecting field label in the Edit Profile
  form — Preferred role ("Matched with open project roles."),
  Skills ("Matched with skills projects need."), Interests
  ("Topics you want to explore."), Weekly availability
  ("Matched with a project's weekly hours."), About you
  ("Helps find similar projects."). Short texts keep tooltips
  narrow; anchoring by grid column (left=start, right=end).
  One edge case: at 320px the Preferred-role icon sits
  mid-screen (right column of the 2-col form), so
  right-anchoring ran off the left edge (left=-33) while
  centering at 390px overflowed right — added InfoHint
  align="endNarrowCenter" (right-anchored, centered <=380px)
  for that field only. Probe105 verified all 5 tooltips
  (exact text, hover-visible, within viewport) at
  1440/390/320px, no overflow, mandatory flags unchanged;
  screenshot clean; lint+build pass.

- Recommendation weights in field hints (PR #32): Preferred
  role tooltip now reads "...This is 15% of your recommendation
  score." and Skills "...30%..." (factors L and K). The other
  three hints keep plain wording: About+Interests share S (35%
  combined, so a per-field % would mislead) and Availability's
  5% stays unlabelled per the simple-text request. Verified by
  probe106 (all 5 tooltips, exact text, within viewport at
  1440/390/320px); lint+build pass.

- Weights in remaining field hints (PR #33): Interests now
  "...With your About, this is 35% of your recommendation
  score.", About "...With your interests, this is 35%...", and
  Weekly availability "...This is 5%..." — so all five
  recommendation inputs state their factor share (S 35% shared
  by About+Interests, K 30% Skills, L 15% Preferred role,
  A 5% Availability; E 15% is derived from activity, shown via
  Activity sources on score cards). Anchoring adjustments for
  the longer texts: Interests uses InfoHint "endAbove"
  (centered <640px — right-anchoring would exit left at 320px),
  and the About icon now trails at the right edge of its
  full-width label row with "endAlways" (inline placement has
  no valid anchor at 320px with a 230px tooltip). Probe107:
  all 5 tooltips exact + within viewport at 1440/390/320px,
  no overflow; mobile screenshot clean; lint+build pass.

- Role audit: student-only actions no longer available to
  admin/faculty (PR #34): local preview ignored the "View as"
  role for Apply (remote already gated it), so admin could apply
  to projects. Fixes: ProjectDetail Apply now gates on the
  effective role in both modes ("Student applications only",
  disabled) and "Your Skill Gaps" renders for students only;
  SkillExchange create/connect/edit-exchange buttons and
  StudentPosts "Create Post" are student-only (non-students get
  read-only pages; Report untouched — remote-only by design);
  MyApplications Withdraw/Decline/Accept gated to students;
  local home "/" now routes faculty->FacultyWorkspace and
  admin->AdminConsole like remote (both consoles have local
  fallbacks; previously local preview landed on the student
  Dashboard). Audited already-correct: workshop Register
  (managers excluded), sidebar Create Post (student-only),
  Invite-to-team (recruitment action, left as-is). Verified by
  probes 108/111/112 across student/admin/faculty (Apply state,
  hidden buttons, console landings, student regression, mobile
  overflow); lint+build pass.

- Presentation tech-stack guide (PR #35): added
  FRONTEND_TECH_STACK.md at repo root — slide-by-slide
  speaking notes covering every frontend technology with exact
  versions (React 19, Vite 6, Router 7, Tailwind v4, Radix,
  GSAP/Motion, Three.js, Capacitor 8, ESLint 9, Playwright),
  why each was chosen, where it lives in the repo, deliberate
  non-choices (no TS/Redux/Axios/SSR), a 60-second live-demo
  script and anticipated Q&A. Docs-only change; lint+build pass.

- Correct Capacitor claim in tech guide (PR #36): audit found
  @capacitor/* deps + src/mobile/ bridge (config/NativeLifecycle/
  files) but NO capacitor.config.*, android/ or ios/ in repo —
  no native build is produced; deployed site is pure web and repo
  is frontend-only (backend separate). FRONTEND_TECH_STACK.md
  Slide 11, opening line, architecture diagram, cheat sheet and
  mobile Q&A reworded to "bridge code only / mobile-ready".
  Docs-only; build passes.

- Demo seed "Project Recruitment" + skills-first matching
  (PR #37): seeded a sample requirement (id 7, owner Ethan
  Parker, skills [Python], roles Python/Backend developer,
  per-role required/desired skills) so the owner-only
  Recommended Members panel is visible in the demo
  immediately; local store key bumped v2->v3 so existing demo
  browsers re-seed and show it. memberMatching local fallback
  now requires a listed-skill overlap before suggesting
  (role fit/interests only boost), mirroring the remote
  recommender's at-least-one-skill rule; curated fixtures for
  the six sample projects unchanged. Verified by probe117:
  Explore lists the project; owner detail suggests exactly
  Rohan Das + Dev Patel (both Python) with skill-match
  reasons and evidence posts; published Rust/Frontend demo
  requirement yields the empty state (role-fit alone no longer
  qualifies Zoya); non-owned project shows no panel; mobile
  clean. Screenshot /tmp/recruit117.jpg. Lint+build pass.

- Hide "Your Skill Gaps" from project owners (PR #38):
  the gaps analysis compares the viewer's skills with the
  project's needs, so for the owner (e.g. seeded "Project
  Recruitment") it was backwards — telling Ethan he lacks
  Python for his own Python requirement. ProjectDetail now
  renders the button only for non-owner students, and
  StudentSkillGaps guards direct URLs for owners with an
  explainer linking to #recommended-members. Verified by
  probe118 (owner button absent + direct-URL guard, non-owner
  student unchanged, admin regression intact); lint+build pass.

- Faculty page identity + alignment (PR #39): the local
  faculty preview showed the demo student ("Ethan Parker",
  EP avatar) in the shell because every preview role shares
  the student demo profile. New previewIdentity() helper:
  local faculty preview displays "Dr. Meera Nair / MN /
  Faculty" and admin "Administrator / AD / Admin" in sidebar
  footer + topbar avatar; remote/student unchanged. Posted
  requirements now stamp the persona owner + derived initials
  (was hardcoded "AM" for everyone — a real bug remotely too).
  Faculty grid: demo student's own seeded requirement is no
  longer listed as a faculty project; cards now stretch to
  equal height in their row (flex-col cell + flex-1 h-full
  card) with a two-row action area (Review applicants + Edit,
  then Close/Reopen on a fixed-height row) so action rows
  align across cards; this also fixes 390px horizontal
  overflow (405px before). Local applicants view now lists
  students matched to the sample faculty project (curated
  suggestions) instead of the first catalog profiles, keeping
  the Accept ("let them in") flow. Verified by probe120
  across faculty/student/admin previews (identity, posting
  as faculty stamps Meera Nair, exact card/action alignment
  at 1440/1024, mobile clean, applicants + Accept, student
  regressions incl. PR37); screenshots clean; lint+build pass.
- Faculty owner-action parity (PR #40): projects posted from
  the faculty workspace were missing most owner actions that
  students get on the Recruitment page. Faculty cards now
  show the same set for workspace-owned projects — View
  Recommended Members (anchored panel on the detail page),
  View requirement, Edit requirement, Remove project (same
  confirmation dialog/flow as Recruitment) and Close/Reopen
  recruitment — each on its own fixed-height non-wrapping
  row (reserved empty on the sample project) so card heights
  and action alignment from PR #39 hold at 1440/1024/390.
  Also fixes Remove project in local demo mode on both pages:
  the DELETE request is now only sent when connected
  (data.remote); previously it failed against the absent
  backend and the local removal never ran. Verified by
  probe122 (post as faculty -> all actions present and
  working: recommendations panel lands with Rohan+Dev,
  view/close/reopen/remove incl. Explore cleanup, student
  Recruitment regression + local remove); lint+build pass.
- Faculty Skill Gaps: remove "Suppressed" complexity
  (PR #41): the local demo cohort has 5 sample students, so
  the small-group rule hid almost every count — Python,
  React, IoT, JavaScript and UI/UX all showed "Suppressed /
  Small group — suppressed", which is hard to present. The
  local builder now always shows the real sample counts
  (supply, gap) with plain statuses ("No students listed" /
  "Demand exceeds supply" / "Enough students listed"), so
  faculty can see how many students list a skill and decide
  if another workshop is needed. Every row keeps its Plan
  workshop button, and rows with a related workshop now also
  show "Workshop planned (n)" under it. Overview card and
  method note reworded plainly ("Skills where demand exceeds
  supply"; local note says sample counts are shown).
  Connected mode is unchanged in substance — the backend
  still hides exact counts for small groups — but the UI now
  shows "—" with status "Small group" instead of the word
  "Suppressed", and the detail modal explains it simply.
  Verified by probe124 (all 11 rows numeric, Python 5/2/+3
  with Workshop planned (1), filters/modal/mobile);
  lint+build pass.
- Faculty owner buttons match student Recruitment (PR #42):
  PR #40 added the faculty owner actions as text links,
  while the student Recruitment page uses proper buttons.
  Faculty cards now use the identical controls — primary
  "View Recommended Members" and secondary "View
  requirement" Buttons (same components/variants as
  Recruitment) — stacked on fixed-height reserved rows
  because faculty grid cards are narrower than the
  full-width student card (side-by-side buttons wrapped and
  broke card alignment, caught by probe and fixed before
  shipping). Close/Remove remain text links on both sides,
  as in the student screenshot. Verified by probe125
  (computed primary green background + variants, equal
  366px cards with aligned action tops at 1440/1024, no
  390px overflow, all click flows + student regression);
  screenshots clean; lint+build pass.
- Seeded faculty-posted project (PR #43): the faculty
  workspace demo only showed the sample catalog card, which
  has no owner actions, so the PR #40/#42 buttons were
  invisible until someone actually posted a project — unlike
  the student side's seeded "Project Recruitment". Seeds a
  faculty requirement (id 8, "Smart Campus Energy", owner
  Dr. Meera Nair, Python/IoT) in mock requirements and bumps
  the local store key v3 -> v4 so existing browsers re-seed.
  Because the local workspace is shared across preview
  personas, ownership is now matched by preview-persona name
  (previewIdentity): ProjectDetail/StudentSkillGaps treat a
  requirement as owned only when its owner matches the
  current persona, student Recruitment and FindTeammates
  list only the student's own, and the invite picker offers
  only the current persona's projects. Faculty see the
  seeded project with all owner buttons + Rohan/Dev
  recommendations; students see it in Explore as a normal
  project (Join the team, Apply, Your Skill Gaps, no
  recommendations panel). Verified by probe126 (28 checks
  across faculty/student incl. alignment, guards, picker
  scoping, remove); lint+build pass.
- Faculty grid: posted projects only (PR #44): pairing
  the sample catalog card (no owner actions, blank reserved
  rows) beside owned cards looked unfinished and its card /
  action rows did not sit evenly with the seeded posted
  project. The faculty grid now lists workspace-posted
  requirements only (remote already behaved this way); the
  sample project remains in Explore Projects and still
  supplies the Applicants demo suggestions. Adds a proper
  "No project requirements yet" empty state with a Post
  button when the list is empty. Every visible card now has
  the identical full owner action set, so equal-height
  stretch alignment holds regardless of description length.
  Verified by probe128 (grid shows only Smart Campus Energy
  initially; second long-summary post -> equal 486px cards
  with aligned action tops at 1440 and 1100; sample still in
  Explore; applicants + Accept intact; removing both shows
  the empty state; student regressions intact);
  lint+build pass.
- Faculty cards redesigned like student Recruitment
  (PR #45): replaced the explorer-grid ProjectCards and
  stacked actions under them with the identical full-width
  Recruitment card design used on the student side —
  category eyebrow + status pill, linked title, summary,
  skill tags, "Open roles … members · availability" line,
  then one action row: primary View Recommended Members,
  secondary View requirement / Edit requirement / Review
  applicants (faculty-specific), text-link Remove project
  and Close/Reopen recruitment. Same classes/components as
  Recruitment.jsx, so both sides now present identically;
  alignment fragility of the grid pairing is gone. Verified
  by probe129 (full-width card + all actions/variants,
  VRM/View/Edit/Close flows, applicants + Accept, remove ->
  empty state, student regression, 390px clean);
  screenshots match the student design; lint+build pass.
- Frontend wrap-up audit (PR #46): full sweep of every
  route (27 URLs) as student/faculty/admin at desktop
  1440px and mobile 390px checking page overflow, empty
  mains, not-found text, broken images and console/page
  errors. Exactly one defect found and fixed: faculty
  Workshops overflowed on mobile (699px > 390px) because
  the manage buttons (Edit workshop, Registrations &
  attendance, Cancel, Mark completed) sat on one nowrap
  row — the workshop button row now wraps. Rebuilt/
  retested: probe131 (mobile buttons inside card, desktop
  row unchanged, student Register flow intact). Journey
  probe132: apply to Smart Campus Energy -> Application
  sent + listed Under review; seeded Accept invitation
  works; Create Post -> My Posts + profile Activity
  timeline. Zero real console errors across the sweep;
  no console.log/TODO in src; lint+build pass.
- Sidebar redesign (probe133, all PASS): floating curved
  panel (14px insets, 26px corners, layered radial/linear
  green gradient, footprint = old 252px sidebar minus
  insets so content margin is unchanged); white active
  nav pill springs between items via Motion layoutId
  (static fallback under reduced-motion); pill nav rows
  with hover nudge, glass Create Post button, pill role
  select, glass profile card. Desktop + mobile drawer
  (285px, same floating panel), role switch and toggle
  verified in browser; zero console errors.
- React Bits sidebar components (probe134, ALL PASS):
  vendored src/components/reactbits/{ShinyText, StarBorder,
  SpotlightCard, ClickSpark, Magnet, CircularText} and wired
  into WorkspaceSidebar — shiny brand text, orbiting-light
  StarBorder Create Post button, cursor spotlight on nav
  items + profile card, click spark bursts over the panel,
  Magnet settings gear, spinning CircularText ring at the
  Workspace label row. All animations honour
  prefers-reduced-motion (CSS guards + JS checks). Found
  and removed a legacy `.sidebar-profile > div {flex:1}`
  rule in styles.css that was stretching the Magnet
  wrapper and truncating the profile name on mobile;
  name now full-width again. Desktop/mobile geometry,
  active-pill slide, role switch, drawer and Create Post
  dialog verified; zero console errors.
- Brand/ring fixes from user screenshot (probe139, ALL
  PASS): wordmark was clipping at the panel edge on wider
  font stacks (only ~9px slack at 20px, and a legacy
  `.workspace-v2 .brand {font-size: var(--fs-17)}` rule in
  workspace.css outranked the Tailwind size ≤1250px) —
  removed that rule, brand now 16px/34px tile → 23px slack
  desktop, 84px mobile. `.rb-rotate` gained
  `transform-origin: 50% 50%` (Safari defaults SVG origin
  to 0 0, swinging the CircularText ring out of view);
  ring rotation verified via computed transforms. Home
  horizontal-overflow sweep @1024-1536px and inner pages
  @1370px: zero overflow (the right-edge cut in the user
  screenshot could not be reproduced at any width — the
  dashboard grid already uses minmax(0,...) + stacking
  breakpoints; likely a cropped/off-screen window).
- Sidebar minute-polish pass (probe140, ALL PASS): lag
  fixes — Magnet rewritten to rAF-throttled direct-DOM
  transforms (was setState on every mousemove),
  SpotlightCard rAF-throttled, StarBorder layer reduced
  (-150% → -100% inset), .rb-rotate gets will-change.
  The "black thing on the side" was the panel's hard
  drop shadow + chunky native scrollbar: shadow softened
  (0 14px 38px / 26%) and the aside gets a slim styled
  scrollbar. Spacing/details: nav gap 6→8px; "View as"
  label no longer wraps (shrink-0 label, flex-1 select);
  sign-in link 12px (one line); legacy .sidebar-profile
  type rules deleted (incl. ≤1150px override) with
  Tailwind sizes preserving the exact rendered values,
  card padding/gaps trimmed so the profile name fits
  fully on desktop + mobile (was truncating); Magnet
  padding 6→48 / strength 3→4 now that the legacy flex
  rule is gone (pull verified: +8.5px toward cursor,
  springs back to origin).
- Sidebar strip + Account polish (probe141): the
  right-edge "black strip" was the native overlay
  scrollbar (Safari ignores thin scrollbar styling and
  renders a glossy thumb on the panel edge) — .sidebar
  scrollbar now fully hidden (scrollbar-width: none +
  ::-webkit-scrollbar display:none; wheel/touch scroll
  unaffected), strip confirmed gone at forced-overflow
  height. Account page: "Better together." unified to
  the headline dark green #214a35 (was washed olive
  #6b8554); floating artwork tile repositioned
  (right -45→-26px, top -12→4px) so it sits on the sheet
  instead of crowding the eyebrow row (overlap check
  false). Mobile account form-first layout verified as
  pre-existing intentional grid placement (form row 1),
  no overflow.
- Sidebar strip round 2 (probe142, ALL PASS): user crop
  showed the edge band persisting on macOS/Safari — root
  cause: on wider font stacks the panel content (~655px
  + variance) slightly exceeds the panel at their window
  height, so the aside overflows and Safari paints its
  native overlay thumb despite scrollbar hiding. Fix:
  `@media (min-width:701px) and (min-height:740px)` sets
  `.sidebar { overflow-y: hidden }` — at normal heights
  the panel is not a scroll container at all, so no
  browser can paint a strip; shorter windows keep
  overflow-y:auto (scrollable, scrollbar hidden, nothing
  clipped unreachable). Gate verified flipping at
  739/740px; profile visible at tall, reachable by
  scroll at short; mobile drawer unaffected.
- Gear press-rotation replaces Magnet (user request):
  Magnet wrapper removed from the profile gear (and the
  now-unused reactbits/Magnet.jsx deleted); the gear
  simply rotates 24deg while the profile row is pressed
  via `group-active:rotate-[24deg]` (24deg chosen so the
  end state is visibly turned regardless of gear-tooth
  pitch). Verified computed `rotate` property:
  none → 24deg (pressed) → none (released); name still
  fits; no page errors.
- Top navbar joins the floating design (user correction:
  the strip beside the sidebar was the leftover white
  top bar, not a scrollbar). WorkspaceTopbar is now a
  rounded floating bar in the sidebar panel's family:
  14px top/right insets (top aligns with the sidebar's
  top, right inset mirrors its left inset), 20px radius,
  full border, soft shadow; left inset 0 expanded /
  14px collapsed / 12px mobile with 16px radius.
  Earlier speculative sidebar trim/gate/ring edits from
  the scrollbar misdiagnosis were not shipped. Probe144:
  geometry verified expanded/collapsed/mobile, menu
  toggle and mobile drawer intact, screenshots clean,
  no page errors.
- Explore Projects filter toggle moved to the right end
  (user request): the More/Fewer filters button sat
  mid-row (third of five controls) in ExploreProjects.jsx;
  it is now last in the filter row and pinned with
  ml-auto so it stays rightmost when the row wraps or
  Reset filters appears. Probe146 ALL PASS at
  1440/1280/1024/390 in collapsed, expanded, and
  reset-visible states; filtering still works
  (skill=Python → 6 of 8 projects); screenshots clean.
- Duplicate Skill filter removed from Explore Projects
  (user request): the top search box already matches
  title + summary + skills in discoverProjects, so the
  separate "Skill, e.g. React" field under More filters
  was redundant. Field, its ?skill= URL state, and its
  plumbing removed from ExploreProjects.jsx; the pure
  discoverProjects skill parameter kept (default "")
  for compatibility. Probe147 ALL PASS: no Skill input
  collapsed/expanded/mobile; expanded row is
  Category/Status/Team size/Fewer; top search "Python"
  → 6 of 8 projects (same as the old skill filter);
  team-size + reset intact; legacy ?skill= URL loads
  fine; PR55 rightmost toggle intact; no errors.
- GitHub profile integration (public API): students add
  a GitHub link in the existing Links editor; the
  username is derived (services/githubProfile.js:
  URL/bare/@/plain forms, label-preferring link search)
  and GitHubProfileCard fetches public data live from
  api.github.com (users + owner repos, forks excluded,
  top-5 recent, primary-language counts, 5-min cache,
  typed not_found/rate_limited/unreachable errors).
  Placement: own profile left column under Portfolio &
  Links, embedded under Links on PersonProfile, live
  preview in the edit form — Activity/posts untouched,
  skills/scoring unchanged (evidence only; backend
  phase may use as supporting evidence later).
  Verified: node unit checks ALL PASS (parsing,
  aggregation, fake-fetch success/404/403/network);
  probe148 ALL PASS with intercepted api.github.com
  fixtures (preview → save → card, fork excluded,
  skills unchanged, 404 fallback link, mobile no
  overflow); live API endpoints return HTTP 200.
  Decision documented in FRONTEND_TECH_STACK.md.
- GitHub useful case completed (user follow-up): on
  the owner's own profile card, each retrieved language
  not yet in declared Skills shows a "+ Add" button;
  pressing it (user-confirmed, never automatic)
  appends the language to declared Skills, after which
  it counts normally in skill matching (Skills 30%)
  and the chip shows ✓. Declared languages show ✓
  with no button; other students' profiles and the
  edit preview stay read-only. Probe149 ALL PASS with
  intercepted api.github.com: Python offered + Add,
  JavaScript (declared) not; after click Python is a
  declared skill chip, others preserved, persists
  across reload, no overflow/errors. Screenshot
  github149-before shows + Add vs ✓ states. Stance
  updated in FRONTEND_TECH_STACK.md.
- GitHub trust chip + Create Post import (user
  follow-up): card shows a "Live from GitHub" chip
  only after a successful fetch — certifies data was
  retrieved live from that public account, NOT
  identity verification (that needs GitHub OAuth,
  backend phase; documented in FRONTEND_TECH_STACK.md).
  New fetchGitHubRepositories service fn (own repos,
  forks excluded, 5-min cache; profile fetch now
  shares it). Create Post (new posts only, GitHub
  linked) gains an "Import from GitHub" picker:
  choosing a repo prefills title/description/primary
  skill/URL and switches type to Project showcase for
  the student to review and publish — no automatic
  posting or skill-adding (rationale documented).
  Verified: node checks ALL PASS (repositories fn,
  fork exclusion, 404 kind, profile reposError
  degradation); probe150 ALL PASS (chip present;
  import prefills all fields; publish → post in
  Activity & Learning + Skills explored + repo link
  on /posts; no overflow/errors); modal screenshot.
- Small GitHub logo marks imported items automatically
  (user follow-up): beyond the existing "Live from
  GitHub" chip (PR #59 — needs pull + hard refresh to
  see locally), the GitHub logo now appears on: the
  card avatar (corner badge), the Links-list GitHub
  entry, own-profile declared-skill chips whose skill
  matches a language detected on the linked public
  account (MyProfile fetches via the shared cached
  service; labelled "Seen in public GitHub
  repositories"), and GitHub repository links on
  posts ("View GitHub repository"). Meaning stays
  precise: retrieved/linked live from GitHub, never
  identity-verified (OAuth is backend phase).
  Probe151 ALL PASS (intercepted api.github.com):
  chip + avatar badge lucide-github present; skill
  marks {React:false, JavaScript:true, CSS:false}
  then Python:true after +Add (React/CSS preserved);
  links-list logo present; imported post repo link
  GitHub-marked; no overflow/errors. Screenshots
  confirm chip states.
- GitHub picker filters, refresh, deleted-repo care
  (user request, recommendation-safe): Create Post
  import is now a searchable/selectable list —
  search by repository name, All repositories /
  Recently updated (pushed <90 days), Include forks
  toggle off by default (service caches full list,
  forks filtered per call; profile card unchanged).
  Card gains "Refresh GitHub data": bypasses the
  5-min cache (refreshGitHubProfile), updates
  last-fetched time (fetchedAt shown in footnote),
  reports fresh languages to skill-chip marking via
  onLanguages; declared skills/posts/experience are
  never altered by a refresh (probe-verified equal
  before/after), and a failed refresh keeps the
  previous snapshot. Deleted/private repos: MyPosts
  checks each GitHub-linked post (deduped, cached;
  404→unavailable, rate-limit/network→unknown with
  no note) and keeps the post, its skills/evidence
  use, and the original link intact with an
  "unavailable" note; RepositoryCard wording updated
  to the same guarantee. Node checks ALL PASS
  (includeForks, cache-hit vs refresh refetch,
  fetchedAt stability, repo-ref parsing, status
  tri-state); probe152 ALL PASS (filters, refresh
  with skills untouched, publish via picker,
  alphaGone→note+post kept+link preserved). Picker
  checkbox min-height nit fixed (!min-h-[16px]).
- Shortened/structured GitHub card footnote
  (user request): the long paragraph is now three
  short lines — "Live from GitHub · Public data only
  — nothing stored here. Last fetched …", "Languages:
  primary language of recent repos.", and the
  shortened hint ("+ Add a language to save it as a
  Skill — then it counts in matching." on own profile;
  "Add matching languages in Skills above — GitHub
  never edits your profile." in edit preview). No
  behavior change. Lint/build pass; probe152 ALL PASS
  (Last fetched still shown, refresh untouched skills).
- Minimal GitHub repo rows + many-languages cap
  (user request): profile-card repository list is
  now one clean line per repo — name ↗ left, ☆ stars
  right, nothing else (description/language/date
  removed; one click on GitHub shows everything).
  Long names truncate (min-w-0) so stars stay
  aligned and rows never break, incl. 390px.
  Languages (skills case): first 6 chips shown,
  "+N more"/"Show less" expander reveals the rest
  with their + Add intact; chips are max-w-full with
  truncating label + shrink-0 +Add/✓ so long names
  cannot overflow. Create Post picker intentionally
  keeps richer repo details (choosing needs them).
  Lint/build pass; probe153 ALL PASS (9 languages:
  collapsed +3 more, expand reveals Java/TypeScript
  +Add, collapse again, no desc/Updated in rows,
  5 single-line rows, mobile truncate/no-overflow);
  probe152 ALL PASS (no regression).
- Review panel below Activity; repos default 3;
  structured edit-preview footnote (user request):
  ProfileSuggestions ("Review profile updates N")
  moved from bottom of the left column to the right
  column directly below Activity & Learning — the
  suggestions are generated from those posts, so
  reading order is posts -> suggested updates; on
  mobile it now lands at the page end instead of
  interrupting between columns. Its ⓘ hint switched
  align="end" -> "endAlways" (in the narrower right
  column the heading fills the row and a centered
  tooltip spilled 6px off the 1440px viewport —
  probe-caught, now anchored right like Activity's).
  GitHub card: repositories show first 3 most-recent
  by default with a "+N more repositories"/"Show
  less" expander (max 5 fetched; user-chosen/pinned
  repos deliberately NOT built — needs profile
  storage/settings, remains documented future
  backend work; no complication for the student).
  Footnote (incl. Edit Profile preview) restructured
  to short lines: "Live from GitHub · Public data
  only — nothing stored here." / "Languages: primary
  language of recent repos. Last fetched …." / hint
  — old long paragraph sentences gone everywhere.
  Lint/build pass; probe154 ALL PASS (preview
  footnote lines/no old text, repos 3->expand 4->
  collapse 3, review panel below+same-column as
  Activity on desktop & stacked mobile, no overflow,
  no console errors); probe152 ALL PASS.
- Exactly-3 chosen repos + language beside each
  (user correction superseding the PR #64 expander
  and PR #63 language removal): profile card now
  shows AT MOST 3 repository rows, always — the
  expander is removed ("only 3 to show, no adding").
  Which 3 is the owner's choice: in Edit Profile's
  GitHub preview each fetched repo (max 5) has a
  checkbox (max 3 checked; unchecked boxes disable
  at 3 with hint "3 selected — deselect one to
  choose a different repository", unchecked chosen
  choice replaces a default on Save). Selection is
  stored as repo NAMES only in profile field
  githubShowcaseRepos (null = first 3 most recent;
  [] = none chosen; stale names with no match fall
  back to first 3) and saved with the profile like
  links — no fetched GitHub data is stored. Passed
  through MyProfile (view), PersonProfile (others),
  and edit preview. Each row now shows the fetched
  primary language BESIDE the repo name (muted,
  shrink-0) with ☆ stars right — the per-repo skill
  the user asked for; long names truncate, language
  + stars never wrap/overlap (390px verified).
  Lint/build pass; probe155 ALL PASS (chooser
  defaults/disabled/hints, replace gamma->delta,
  stored [alpha,beta,delta] persists after reload,
  mobile epsilon long-name truncate, no expander,
  no overflow); probe152 ALL PASS.
- Languages scope decisive choice + footnote
  alignment (user request): Languages summarize
  ALL fetched recent repos (up to 30 own non-fork)
  in githubProfile service — deliberately NOT
  limited to the 3 showcased/chosen repos (showcase
  = curated display; languages = broader evidence
  and the +Add pool). Footnote copy now states it
  ("primary language across recent repos, not just
  the 3 shown") and Last fetched is its own
  pl-[19px] line so Languages / Last fetched / hint
  text all start in one aligned column (probe-
  measured pixel-equal desktop+mobile; fixes the
  flush-left Last fetched line in the user's
  screenshot, which was also pre-PR64/65 layout —
  no per-repo language, Review not yet moved).
  Review profile updates verified directly below
  Activity & Learning in the right column (same
  left edge/width). Lint/build pass; probe156
  ALL PASS (Go/Java/C++ chips + Go +Add from
  NON-showcased repos while exactly 3 repos show,
  alignment lefts all equal, review under Activity,
  mobile equal/no overflow); probe152 ALL PASS.
- Professional chooser state clarity (user reply
  to all-unchecked screenshot): the Edit preview
  chooser now always states its state — heading
  pill "N of 3 selected" (edit only), selected
  repos green/bold vs candidates plain ink, and
  the LAST selected checkbox locks (min 1 shown;
  hint "choose another first to replace this
  one") so an accidentally-empty showcase cannot
  be created. Legacy empty-array selections are
  normalized to the default first-3 everywhere
  (card effectiveShowcase + save handler stores
  null for empty), so a previously saved []
  profile shows first-3 checked again instead of
  all-unchecked. Footnote already aligned/own-line
  from PR66 (user screenshot was PR65 build).
  Lint/build pass; probe157 ALL PASS (pill counts,
  min-1 lock + switch flow, selected/candidate
  colors differ, single-repo view, simulated
  legacy [] -> first-3 in view+edit, mobile pill/
  no overflow); probes155+156 ALL PASS.
- Clean compact GitHub footnote (user: "does not
  look clean"): the 4-line indented footnote block
  is replaced by ONE metadata line — "Live from
  GitHub · Public data only — nothing stored here
  · Last fetched Jan 1, 07:56 AM." (seconds
  dropped from formatFetchedAt) — plus the guidance
  hint line only where it applies (own profile
  hint shortened to "+ Add a language as a Skill —
  it then counts in matching."). The Languages
  definition/scope ("main programming language of
  each recent repository — across all recent
  repos, not just the 3 shown") moved to a circled-i
  InfoHint tooltip on the "Languages in recent
  repositories" heading (align="end"), so the
  footnote never reads as a disclaimer paragraph.
  Lint/build pass; probe158 ALL PASS (single meta
  line, no-seconds timestamp, exactly meta+hint
  footnote paragraphs, meta/hint same left edge,
  tooltip text + hover opacity 1, broad Go chip,
  exactly-3 showcase, mobile no-seconds/no
  overflow); probes152+157 ALL PASS. Probes154/156
  footnote-line expectations superseded by design.
- All languages per repo beside its name (user:
  "why is there only one skill, add all"):
  fetchGitHubProfile now enriches the top-5
  candidate repos with GET /repos/{owner}/{repo}/
  /languages (all languages by bytes, parallel,
  cached with the profile snapshot; per-repo
  failures/403/404/timeouts fall back to that
  repo's primary language only; caller abort
  still propagates). Card rows show top-3
  languages beside the repo name + "+N" (full
  list in title hover), narrow screens show 2 +N
  so short names never truncate for a 3rd language;
  name/lang spans truncate (lang shrink x2), stars
  always shrink-0 right-aligned. Deliberately NOT
  fetched for all 30 repos (unauthenticated
  60/hr/IP budget); Languages chips remain the
  primary-across-30 summary, tooltip now also
  states rows list every language in the repo.
  Lint/build pass; check-github4 ALL PASS
  (normalizer sorting/fallbacks, 403->primary,
  exactly 1 call/repo, cache no-network);
  check-github3+probe155+158 ALL PASS; probe159
  ALL PASS (alpha +1, beta fallback, gamma +3,
  title full list, chooser delta Rust·Python,
  mobile name untruncated/single-line/no overflow).
- Footnote wrap polish (user audit screenshot):
  metadata line is now natural text flow instead
  of flex segments, so when it wraps the "·"
  separators stay mid-line/end-of-line — a wrapped
  line never starts with "·" (character-level
  measured: desktop lines end "...Last fetched " /
  start "Jan 1..."; mobile 3 lines start L/—/1).
  Audit also re-verified: star column right edges
  pixel-equal (925.1 desktop / 349 mobile), first
  chip-row tops equal, meta/hint share left edge,
  no overflow. Lint/build pass; probe160 ALL PASS;
  probe158 ALL PASS.
- Choose ANY repo incl. older ones (user: "only
  able to select the recent top... what if I want
  something older or any other"): profile fetch
  now lists up to 100 repos in ONE list call
  (allRepos alongside the enriched top-5 repos;
  chips summarize primary across all fetched).
  Edit chooser = search box ("Search repositories
  by name") + scrollable 320px list of every
  candidate (recent first), no-match message;
  profile view unchanged (max 3 rows, no search).
  Older repos' full languages enrich ON DEMAND
  via fetchGitHubRepoLanguages (5-min per-repo
  cache, primary fallback) the moment they are
  ticked/shown — unpicked repos cost no calls.
  Lint/build pass; check-github5 ALL PASS
  (allRepos=8, top5-only enrichment calls,
  on-demand older sorted/cache/403-fallback);
  probe161 ALL PASS (8 candidates, scroll region
  320px/auto, zeta search -> tick -> Go·Shell
  enriched live -> Save -> profile shows zeta
  not gamma, no-match, mobile ancient search);
  probes155+159 ALL PASS.
- Header/footnote alignment polish (user: "fix algin
  make it clean non corwded" + header & footnote
  screenshots): root cause found in GitHubProfileCard
  header — the h2 kept a legacy ~17px margin-bottom
  (its h3 siblings all had m-0), so flex centred the
  margin box and title/chip/actions sat ~9px apart
  vertically; fixed with m-0 + leading-none (all four
  centres now identical). Crowding: visible label
  "Refresh GitHub data" -> "Refresh" (full text kept
  as aria-label), View-profile link unified to 13px
  (was 14px vs Refresh 13px), header gaps made
  explicit (gap-x 16 / gap-y 8) — at the ~662px
  desktop card everything now fits one line with
  actions flush right; narrower widths wrap actions
  together as a clean second row. Footnote rebuilt
  as unbreakable segments with trailing separators
  so wraps fall only BETWEEN segments (no leading
  "·", no "at 01:49 PM."/"AM." widows) at every
  width; fetched time drops the leading-zero hour
  ("Jan 1, 8:24 AM"). probe162 ALL PASS (19 checks:
  shared header centre, unified 13px actions,
  segment-intact footnote + no leading-· lines at
  1440/1024/390, no overflow). Lint/build pass.
- Repositories heading renamed "Recent public
  repositories" -> "Public repositories" (user:
  "rename or update or remove... cause it is non
  recent"): since the searchable chooser (PR #71)
  the shown rows are the owner's chosen repos,
  which may be older ones — "Recent" misled. The
  "Languages in recent repositories" heading stays:
  that summary genuinely covers the fetched
  recent-first list (its ⓘ says so). probe162
  21/21 PASS incl. new heading assertions at
  1440/390; lint/build pass.
- Footnote de-duplicated (user: "Live from GitHub ·
  Public data only — nothing stored here ·, why
  bellow, when we have it at the up"): the header
  chip already carries the "Live from GitHub" trust
  mark, so the footnote drops that segment and is
  now privacy · freshness only ("Public data only —
  nothing stored here · Last fetched …") — one line
  at desktop card width, segment-wrapped cleanly
  below that. Same audit found stale guidance: the
  "+ Add a language as a Skill…" hint now renders
  only while a language is still addable
  (hasAddableLanguage; views without onAddSkill —
  edit preview/read-only — keep their hint). probe162
  27/27 PASS incl. dedupe asserted and an all-added
  scenario (hint hidden, zero +Add buttons, footnote
  intact). Lint/build pass.
- Whole-feature audit for every profile (user:
  "have you applied the feature to every other
  profiles that will be made in the future,
  optimise everything for the database and all,
  fix anything that is there"): SAME card component
  already served own panel + Edit chooser + visitor
  embedded (PersonProfile passes links +
  githubShowcaseRepos; only link + <=3 names are
  ever stored, fetched data never persists — 5-min
  memory caches only). Fixes: (1) repos cache now
  always fetches per_page=100 once and slices per
  caller — picker-first visits no longer cap the
  profile at 30 (was a real order bug). (2)
  Pre-enrichment top-5 -> top-3 (only defaults
  display; rest enrich on demand): cold load =
  user+list+3 language calls. (3) Saved showcase
  pruned to repos existing on the current account
  — stale names (GitHub link changed) fall back to
  defaults instead of a "3 of 3" pill with nothing
  checkable. (4) Refresh hidden on read-only
  embedded visitor views (owner surfaces only).
  check-github6 15/15 (picker-first order, call
  counts, cache/on-demand/refresh), probe163 15/15
  (own cold=3 lang calls; visitor sees only the
  owner's OLDER chosen repo, no Refresh/+Add;
  stale-choice edit pruned to checked defaults),
  probe162 regression 27/27. Lint/build pass.
- Data/recommendations optimisation + duplicate/
  unnecessary alignment + mobile sweep (user:
  "optimise databse tables, database and all for
  everything, espicaly for ai remocdetaion and all,
  fix the alignement on duplivate or unecsary
  stuff, optimsse for mobile"; frontend-only repo —
  real DB/AI live in the backend phase, so this
  optimises the local store + matching engines and
  documents the backend table design in
  FRONTEND_TECH_STACK Slide 9): (1) Local store
  saveData now persists durable records only —
  strips remote/user/catalog/sessionTransport,
  posts[].pendingFiles transient upload husks, and
  empty default collections (loadData re-derives);
  round-trip check165 12/12. (2) Remote PUT /profile
  now sends githubShowcaseRepos (was silently
  dropped in signed-in mode; server spreads flow
  it back). (3) memberMatching: compiled-regex
  cache, per-person skills parsed once, project
  interest-haystack built once (was per person);
  profileSignals: revision fingerprint once per
  post (was per skill); ProfileSuggestions derives
  Accepted from the same pass instead of calling
  activitySuggestions twice — golden165 outputs
  BYTE-IDENTICAL before/after (16 member cases +
  signals + evidence). (4) Review-panel rows wrap
  when squeezed (flex-[1_1_120px]): measured 1024px
  overlap of skill name with Dismiss/Review FIXED;
  390px now skill/title full-width with actions on
  their own row; 1440px side-by-side retained.
  probe164 geometry + screenshots, probe162
  regression 27/27. Lint/build pass.
- Backend-contract audit against the real backend
  repo (user: "implement all of the databse and
  backend accordingly"; backend lives in the
  separate `College-connect` repo — FastAPI +
  PostgreSQL, sql/001-004 incl. github_repos cache,
  recommendations/ai/auth modules — verified via
  GitHub API read-only): CRITICAL catch — backend
  schemas use extra="forbid", so PR76's
  githubShowcaseRepos in PUT /profile would 422
  and break remote saves. Fixed: field removed
  from the PUT body with an exact backend
  follow-up note (migration 005 + schema field +
  response; then send snake_case one-liner);
  forward-compatible read mappings added in
  fetchWorkspace + applySavedProfile
  (github_showcase_repos -> githubShowcaseRepos,
  null until backend returns it). projectBody vs
  backend Project/Role schemas verified
  field-for-field (title/summary/category/skills/
  capacity/roles required+desired+vacancies).
  Stack doc Slide 9 corrected to backend reality.
  Local demo unaffected. Lint/build pass.
- PR #78 (in-repo backend): implemented the database + backend
  inside this repo under `backend/` (per user direction,
  superseding the separate-repo stance): FastAPI + SQLAlchemy,
  26 normalized tables (shared skills dimension + join tables,
  DB-enforced uniqueness), PostgreSQL migrations sql/001-005
  (005 adds profiles.github_showcase_repos — the exact
  follow-up PR #77 specified), extra="forbid" schemas mirroring
  the frontend bodies field-for-field, server-side sessions +
  CSRF (+ X-CC-Preview-Session header transport), hybrid
  recommendations returning the exact LiveRecommendations shape
  (semantic .35/skills .30/role .15/availability .05/
  experience .15, >=1 required-skill hard gate), GitHub preview
  with 24h per-repo cache, admin moderation, faculty skill
  gaps. Frontend flip: persistField now sends
  github_showcase_repos snake_case (safe against this backend;
  null = first-three default). Purely additive — live demo
  unaffected. Verified: backend pytest 15/15 contract tests,
  frontend lint/build, end-to-end through the Vite /api proxy.
  Stack doc updated (backend now in-repo).
- Verification note (post PR #78): sidebar collapse re-verified
  live in Chromium (probe-sidebar, 11/11): desktop hamburger
  hides the sidebar (display:none, app-body margin-left 0),
  label flips Hide/Show sidebar with aria-expanded, persists
  in sessionStorage across reload, re-expands on second click.
  The old sidebar133-collapsed.jpg was captured before the
  toggle effect settled (it shows the expanded sidebar) —
  timing artifact, not a bug. Caveat closed.
