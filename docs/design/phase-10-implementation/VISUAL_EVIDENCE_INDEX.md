# Local evidence

Run directory %TEMP%\Beti10BG-1798375003035 on the test workstation. Generated captures stay outside Git. All use public/sample/landscape.jpg. No user projects included.

- before/ contains Home at widths 1280, 1366, 1440, 1920, 2560 and 375, empty Projects and Trash, populated Projects, Light and Export.
- B/ is the first shell run. The first desktop capture preceded thumbnail paint. B4/ is the final post-review run with a thumbnail-ready wait and 320 px coverage. Use the last passing run for comparisons.
- Recreate after a build with $env:BETI_CAPTURE set to a fresh folder and node check-shell.mjs. Offline access is deliberately unavailable in the geometry profile because service workers are blocked. See check-offline.mjs for a separate real cache test.
