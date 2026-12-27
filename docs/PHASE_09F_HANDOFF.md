# Phase 09F checkpoint

IMPLEMENTED — AWAITING INDEPENDENT REVIEW

Branch `test/phase-09f-regression-qa` stacked on [PR #7](https://github.com/WinnyNathalie/BetiStudio/pull/7) at bb5963a. Product review checks and warnings 38c81b7, interactive scheduling acb97c0, integrated checks 02263e4. The documentation commit at the Draft PR head completes this checkpoint. Resolve its exact ID with the commands below.

Review in order from the owner-reviewed f940080. [09D](PHASE_09D_HANDOFF.md) is [PR #6](https://github.com/WinnyNathalie/BetiStudio/pull/6) at 0033714, followed by [09E](PHASE_09E_HANDOFF.md) at bb5963a. No database change in this stack.

## Reproduce

Use a clean checkout with history including 1902fb7, Node 24, npm and installed Chrome. Run sequentially on Windows from the repository root. Browser checks launch their own local servers and disposable profiles.

```powershell
git fetch origin
git switch test/phase-09f-regression-qa
git rev-parse HEAD
git log --oneline origin/fix/phase-09e-product-branding..HEAD
git diff --check origin/fix/phase-09e-product-branding...HEAD
npm.cmd ci
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
$failed = @()
$checks = Get-ChildItem -File -Filter 'check-*.mjs' | Sort-Object Name
foreach ($file in $checks) {
  node $file.FullName
  if ($LASTEXITCODE) { $failed += $file.Name }
}
if ($failed.Count) { throw ($failed -join ', ') }
$checks.Count
node scripts/bench-phase09c.mjs --heavy --ui
node scripts/bench-chunks.mjs
node scripts/bench-phase09c.mjs
```

For private visual acceptance set BETI_QA_PHOTO to a local JPEG with a near-white background and run `node check-visual.mjs` again. Optional BETI_QA_PREVIEWS=1 writes four local test exports to a new temporary folder. Do not attach those to the PR. Region coordinates in the report are specific to the reviewed fixture. Without an environment override the test generates its own image.

## Local results and review boundary

- Lint, TypeScript, Vitest and production build passed. 129 tests in 27 files, zero failed or skipped.
- 27 distinct top-level browser scripts passed, zero failed or unavailable on final checks. These results combine the integrated run with targeted reruns after the product warning change. Additional real-photo run passed the warning and reset assertions. [Workflows A–G, actual outputs, failures investigated and triage](PHASE_09F_REGRESSION_QA.md).
- Review [benchmarks](performance/PHASE_09C_BENCHMARK.md), [matrix](FEATURE_MATRIX.md) and [limitations](KNOWN_LIMITATIONS.md). Check prolonged slider movement, editor first open, prior archives, simulated update, actual offline editing and clean Detail exports with a default logo. Verify natural shadows with cleanup off and on. Check long title readability, manual offsets and separate kit portability.
- OS sharing, real-device and cross-browser acceptance and exhaustive accessibility checks remain outside this local result. Existing 09A-R03 is deferred. No independent approval implied.

Next step is owner and external review of the stacked drafts. No merge, release, deployment or Phase 10.
