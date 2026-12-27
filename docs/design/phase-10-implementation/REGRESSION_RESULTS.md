# Local regression evidence

Windows 10.0.26300, Node 24.16.0, Chrome 159.0.8154.113, existing lockfile install. Loopback only, fresh browser contexts with generated data and bundled sample. No owner photo in these captures. Local run directory under TEMP named Beti10BG-1798375003035. Logs use script names with a phase prefix for reruns.

## Baseline 0b007a7

2026-12-27, 19:36–19:51 WIB. npm.cmd run lint, npm.cmd run typecheck, npm.cmd run test (137 tests in 28 files) and npm.cmd run build passed. Main entry 455.96 kB / 145.76 kB gzip. Ran node on every check-*.mjs in filename order, 29/29 passed. No skipped script. Native zoom included four DPR values and rotated input. Rendering passed enabled and disabled groups with solid image maxima of 0, 1 and 3 for PNG, JPEG and WebP. See [group mapping](../phase-10a/09_REGRESSION_AND_ACCEPTANCE_PLAN.md).

Reproduction from repository root in PowerShell for each phase, substituting the check names below as appropriate.

```powershell
foreach ($task in 'lint','typecheck','test','build') {
  npm.cmd run $task
  if ($LASTEXITCODE) { throw $task }
}
Get-ChildItem -File -Filter 'check-*.mjs' | Sort-Object Name | ForEach-Object {
  node $_.FullName
  if ($LASTEXITCODE) { throw $_.Name }
}
```

## B

R1 editor, workflows, features, stability, offline and new shell. R2 recovery-metadata, tabs, storage, migration, integrity, backup, trash-history and workspace. Run as node check-NAME.mjs. Shell uses built preview, so build first. During development TypeScript rejected a React file input onCancel prop. Switched to the native cancel listener, with cleanup on unmount. Every new request also replaces the previous intent.

B passed all four standard checks and all 14 browser scripts. Post-review B2 failed a newly added thumbnail readiness wait assuming 180 px width. Measured four opaque 120 × 180 canvases. B3 passed using both dimensions and actual pixel alpha. B4 reran all four standard gates and all 14 browser scripts successfully after the final narrow adjustment. No tests removed or skipped. Narrow 320 px search placeholder clips visually, full accessible name and search function retained. Physical Android and native zoom pending.
