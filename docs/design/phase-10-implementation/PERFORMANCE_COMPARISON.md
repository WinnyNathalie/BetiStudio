# 10G performance comparison

Local Windows, i7-13700H, Chrome 159.0.8154.113. Fresh production builds of 0b007a7 and 10G on the same machine, same installed dependencies. Set BETI_BASE_DIST to the absolute baseline build directory and run `node scripts/verify-phase10.mjs` after the current build. Three pairs, baseline first in each, fresh contexts, blocked service workers, reduced motion, 1280 × 720. The bundled landscape was drawn to a 6000 × 4000 canvas and encoded as JPEG at 0.92. No owner files or network uploads.

| Wall time in ms, median (min–max) | 10A | 10G |
|---|---|---|
| Navigation to visible Edit photo |703 (420–723)|678 (665–772)|
| Import through canvas width 1200 |3098 (3039–3217)|2989 (2939–3038)|
| Color → Light → Crop → Light, four clicks |688 (638–694)|425 (414–501)|
| Export to visible initial preview |456 (440–464)|454 (445–462)|
| Original, Download through local path ready |1630 (1438–1842)|1448 (1338–1463)|

All six downloaded files decoded to 6000 × 4000 and measured 3,176,210 bytes each. Size does not prove pixel equality. The measurement excludes decoding the downloaded file for verification. This stresses dimensions, not camera noise, every filter or a physical phone. Click times include Playwright actionability waits. Startup spread, fixed order, OS caches and small sample preclude speed claims. No repeated large slowdown indicated by these paths.

| Vite output kB / gzip kB | 10A | 10G |
|---|---|---|
| Main JS |455.96 / 145.76|461.36 / 147.82|
| CSS |42.86 / 11.18|53.79 / 13.40|
| Editor |118.64 / 37.54|124.50 / 39.75|
| Batch |15.55 / 5.84|16.19 / 6.06|

CSS is the largest proportional increase. Responsive rules, layered drawers, navigation and dialog layout add 2.22 kB compressed. Main JS adds 2.06 kB compressed. No new runtime dependencies, external assets or processing services. Chunk sizes are build figures, not hosting usage.

## Additional observations

- check-feedback continuous interaction lasted 4981 → 5378 ms including automation. Both recorded 29 during interaction and 31 through hold, with 450 → 425 ms settling and pixels matching reload. Separate check-rendering probes retained zero idle reads for no bypass, Light and Light + Color and zero after release. Interactive reads occurred as expected.
- Production worker passed normal, runtime error, blocked and absent cases. Rendering, histogram and bypass checks cover functional behavior. No isolated histogram CPU timing. Preset browsing and preview use the existing bitmap and transient edit, with stale work guarded. The drawer, revert and settled image checks passed. Product Studio was captured after composition. No separate timing comparison for these controls.
- Batch, ZIP cancellation and retry were exercised on generated inputs. Workspace stress with 20 projects produced 15,074,961 bytes in 2750.5 ms with restore in 2686.2 ms. This is a separate archive measurement, not photo export latency.
- Resource cleanup is assessed via lifecycle checks and code review. No reliable peak process/GPU memory, URL leak census or long-duration mobile pressure measurements. Retest large originals and repeated batches on owner hardware before release.

## Supplemental runs

```powershell
node scripts/bench-chunks.mjs
node scripts/bench-recovery.mjs
node scripts/bench-phase09c.mjs
node scripts/bench-phase09c.mjs --heavy --ui
```

All exited successfully. Current-only diagnostics, separate from the paired builds. Batch samples were 239.8, 263.3 and 290.5 ms in bench-chunks. Recovery edit / rename / lookup medians were 4.5 / 4.3 / 0.6 ms with no LUT and 76.1 / 75.5 / 121.8 ms with LUT 33. The 6000 px engine tone run with limit Infinity ranged from 967 to 996 ms across four iterations. These are script-specific workloads, not end-to-end user latency.
