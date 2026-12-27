# Phase 09B — Rendering accuracy and export reliability

**IMPLEMENTED — AWAITING INDEPENDENT REVIEW**

Stacked on PR #3. Base `fix/phase-09a-data-integrity` at `fb0132c`. Head `fix/phase-09b-rendering-export`. Keep this PR in draft pending independent review.

## Changes and local evidence

- **REV-05/06** Memoized the effective edit and shared it with export preview, download and file sharing. On a five-second settled window, Canvas2D readbacks without bypass / Light / Light plus Color went from 0 / 92 / 45 to 0 / 0 / 0. Slider release settled at zero. Solid-color PNGs matched exactly. JPEG and WebP maximum channel errors were 1 and 3 out of 255.
- **REV-07** Inspection renders native transformed dimensions and scales CSS by browser DPR. 28 cases across emulated DPR 1, 1.25, 1.5 and 2, up to 6000 × 4000, stayed within 0.015625 physical px per side.
- **REV-09** Connected cancellation to processing. Counted individual outcomes, prevented empty downloads, reported over-budget bytes, and supported Original and Custom alongside five fixed profiles. Verified decoded sizes, naming collisions, failure, cancellation and retry.
- **REV-13** Shared final layout dimensions with batch preview, constrained captions and logos, waited for local logo decoding, and used local calendar dates. Nine styles produced byte-identical single and batch JPEGs. Verified 48 logo placements and Jakarta just after midnight.

Lint, typecheck, 114 tests across 24 files, production build and all 20 Chrome scripts passed locally. Vite warned about a 566.59 kB minified JS chunk.

## Reproduction and reviewer checklist

Use Windows PowerShell with Node 24, npm and Chrome installed. Run from the repository root in a clean checkout of the head branch. The scripts create disposable Playwright contexts.

```powershell
npm.cmd ci
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
Get-ChildItem -File check-*.mjs | ForEach-Object {
  node $_.FullName
  if ($LASTEXITCODE -ne 0) { throw $_.Name }
}
```

- [ ] Run `node check-rendering.mjs`. Confirm idle readbacks settle, underlying exposure survives bypass and comparisons stay out of downloads.
- [ ] Run `node check-native.mjs`. Check the backing store against transformed dimensions and multiply CSS dimensions by DPR. Inspect panning and return to Fit.
- [ ] Run `node check-profiles.mjs`. Compare decoded files to requested profiles, confirm no download on cancel, and verify a subsequent export.
- [ ] Run `node check-brand.mjs`. Inspect logo transparency, bounds, date, invalid resource behavior and JPEG parity.
- [ ] Recheck the original Phase 09A.1 data integrity and offline suites. See `docs/reviews/PHASE_09B_RENDERING_EXPORT.md` for the measurement matrix and root causes.

## Limitations

Chrome DPR emulation does not verify physical screens or other browsers. Native inspection retains the renderer limits of 24 MP and 10,000 px per side and uses an interactive preview during slider drags. Resized previews differ in sampling. Native drawing and encoding are not interruptible mid-call. The OS share sheet was not exercised. No separate copy-image command exists. Existing recovery issue 09A-R03 and worker integration REV-08 remain deferred. No Phase 09C work, merge or deployment.
