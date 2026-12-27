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
