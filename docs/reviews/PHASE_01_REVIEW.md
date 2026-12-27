# Phase 01 Independent Review (PR #1)

- **Reviewed Branch:** `origin/fix/stability-phase-01`
- **Reviewed Commit SHA:** `647415f` (`Fix six regressions in preset restore, branding, clipboard, export and split view`)
- **Base Commit SHA:** `241f680` (`origin/main`)
- **Review Date:** 2026-12-26
- **Verdict:** **PASS WITH MINOR FINDINGS** (follow-up hardening applied on `fix/phase-01-followup`)

## Verification Commands Run on `647415f`

| Check | Result | Notes |
| --- | --- | --- |
| `npm.cmd run lint` | PASS | 0 ESLint errors |
| `npm.cmd run typecheck` | PASS | `tsc -b` clean |
| `npm.cmd test` | PASS | 12 test files, 63 tests passed |
| `npm.cmd run build` | PASS | `dist/` + `offline-worker.js` built cleanly |
| `node check-stability.mjs` | PASS | All 6 regression flows verified in Chromium |

## Bug-by-Bug Findings

### BUG-01: Preset backup cannot always be restored
- **Confirmed fixes in `647415f`:**
  - Removed the 200-preset / 500-favorite hard rejection in `parsePresetBundle`.
  - Added round-trip validation inside `serializePresetBundle` so exports are always restorable.
  - Added `importPresetLibrary` in `src/projects.ts` using a Dexie `rw` transaction across `looks` and `stars`.
  - Verified 201 custom presets round-trip in `check-stability.mjs`.
- **Minor findings addressed in `fix/phase-01-followup`:**
  1. `parsePresetBundle` checked UTF-16 string `.length` instead of UTF-8 byte length (`new TextEncoder().encode(input).byteLength`).
  2. Duplicate preset IDs inside a single backup were not deduplicated, and imported IDs prefixed with `built-` could collide with built-in preset keys in `Looks.tsx`.
  3. Added dedicated Vitest coverage in `src/prefs.test.ts` for 0, 1, 200, 201, and 500 presets, UTF-8 byte checks, corrupted JSON, duplicate IDs, and built-in ID protection.

### BUG-02: Brand Kit logo disappears after saving
- **Confirmed fixes in `647415f`:**
  - Removed the 400,000-character silent discard in `loadBrandKit()`.
  - `saveBrandKit()` throws on `QuotaExceededError`, and `BrandKitDialog` surfaces the error instead of showing a false success message.
  - Verified a 470,586-character high-entropy 320x320 PNG logo survives save and reload in `check-stability.mjs`.
- **IndexedDB Blob Evaluation:**
  - Single-kit resized logos (max 320 px PNG) typically range from 15 KB to 500 KB, which fits in `localStorage` for one kit, but multiple brand kits (planned in Phase 06 FR-25) would quickly exhaust the ~5 MB `localStorage` quota.
  - Recommendation: keep backward-compatible `localStorage` reading for existing single-kit data and store multi-kit logo Blobs in IndexedDB in Phase 06 with an explicit migration path.

### BUG-03: Copy Edits pastes outdated adjustments
- **Confirmed fixes in `647415f`:**
  - Added module-scoped `fallbackCopy` in `src/prefs.ts` when `localStorage.setItem` fails.
  - Successful subsequent copies clear `fallbackCopy = null`.
  - Verified exposure `+1` followed by `+2` under mocked `QuotaExceededError` pastes `+2` in both `check-stability.mjs` and new unit tests in `src/prefs.test.ts`.

### BUG-04: Export watermark preview differs from final image
- **Confirmed fixes in `647415f`:**
  - `composeExportCanvas` accepts `targetSize` so preview computes framed layout and bottom-margin placement in final output coordinates, then scales uniformly onto the preview canvas.
  - Clamped `fillText` max width (`textW`) to prevent long watermark text overflow.
  - Verified pixel parity for `marketplace-1x1` bottom-margin watermark in `check-stability.mjs`.

### BUG-05: Download enabled for invalid export dimensions
- **Confirmed fixes in `647415f`:**
  - Added intermediate `baseOutput` checks (24 MP and 10,000 px max) alongside final `output` checks in `Editor.tsx` (subsequently extracted to `src/exportPlan.ts` in PR #2).
  - Verified `6000x4500` with `border-4` disables Download and displays the limit message in `check-stability.mjs`.
  - Added edge-case unit tests in `src/exportPlan.test.ts` (panoramas, tall portraits, negative/zero/fractional/NaN custom values).

### BUG-06: Split comparison disappears when zooming
- **Confirmed fixes in `647415f`:**
  - Removed the `viewport.zoom === 100` gate on `.split-overlay` and updated `canvasBox` measurement dependencies to track `viewport.style.transform`.
  - Verified split divider stays visible at 125% zoom in `check-stability.mjs`.
- **Minor finding addressed in `fix/phase-01-followup`:**
  - At high zoom (200% to 500%) combined with panning, `splitPos%` could move outside the visible `.stage` bounds. Added a clamping effect in `Editor.tsx` so `splitPos` stays within the visible horizontal slice of the zoomed canvas whenever `canvasBox` updates.

## Additional Changes Made on `fix/phase-01-followup`
- Hardened `parsePresetBundle` in `src/prefs.ts` (UTF-8 byte limit, duplicate ID deduplication, `built-` ID protection).
- Added visible-stage clamping for `splitPos` during zoomed/panned split comparison in `src/prototype/Editor.tsx`.
- Added unit tests in `src/prefs.test.ts`, `src/exportPlan.test.ts`, and `src/brand.test.ts`.
