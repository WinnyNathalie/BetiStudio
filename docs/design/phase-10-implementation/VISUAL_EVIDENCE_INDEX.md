# Local evidence

Run directory %TEMP%\Beti10BG-1798375003035 on the test workstation. Generated captures stay outside Git. All use public/sample/landscape.jpg. No user projects included.

- before/ contains Home at widths 1280, 1366, 1440, 1920, 2560 and 375, empty Projects and Trash, populated Projects, Light and Export.
- B/ is the first shell run. The first desktop capture preceded thumbnail paint. B4/ is the final post-review run with a thumbnail-ready wait and 320 px coverage. Use the last passing run for comparisons.
- Recreate after a build with $env:BETI_CAPTURE set to a fresh folder and node check-shell.mjs. Offline access is deliberately unavailable in the geometry profile because service workers are blocked. See check-offline.mjs for a separate real cache test.

## Cumulative evidence

The local BetiStudio-10G gallery contains before/, G/ and paired/. Open index.html to inspect full sizes. Images stay on the workstation and are excluded from the PR. Reproduce using check-shell.mjs and scripts/verify-phase10.mjs with BETI_CAPTURE under a fresh local folder. For the historical comparison use BETI_BASE_DIST pointing to the built 0b007a7 dist. A screenshot taken immediately on dialog open can precede product composition. Use paired/after-studio-ready.jpg for the rendered result.

| Screen | Files | Review |
|---|---|---|
| Home | before/home-* and G/home-* | 1280, 1366, 1440, 1920 and 2560 plus 375. Search no longer grows across the page. 320 uses two rows. Baseline 1280 recorded before sample thumbnail paint. |
| Projects / Trash | projects, projects-empty, trash-empty | No primary import in Trash. Compact view keeps both recovery guidance and filters. |
| Editor | light, mobile-tools, masking, drawer | Product and History have rail entries. Panel scroll is needed for lower actions. Preset selection leaves the photo visible at Fit. |
| Export | export-1280, -1366, -1440, -1920, -2560, -853 and -375, multi-size | Independent settings and persistent footer. Short and phone layouts retain Download. |
| Utilities | storage, backups, help, brand | Storage error example uses mock browser responses. Help scroll reaches last section. |
| Paired | before/after batch, settings and export | Same Chrome and fixture. The 24 MP fixture is a synthetic resize for measurement, not a product photography reference. |
