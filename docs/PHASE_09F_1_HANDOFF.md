# Phase 09F.1 — independent review handoff

**PHASE 09F.1 — IMPLEMENTED, AWAITING INDEPENDENT REVIEW**

Review `fix/phase-09f-1-final-remediation` against [Draft PR #8](https://github.com/WinnyNathalie/BetiStudio/pull/8) at `de990d0a65acdbc0ebfa6599a9352dc3009f2c3e` on `test/phase-09f-regression-qa`. The owner reported a conditional pass for #8. Its remote head matched the required base at branch creation. This is a direct stack on #8, which sits on [#7](https://github.com/WinnyNathalie/BetiStudio/pull/7) bb5963a, [#6](https://github.com/WinnyNathalie/BetiStudio/pull/6) 0033714 and [#5](https://github.com/WinnyNathalie/BetiStudio/pull/5) f940080. Use the PR head and the commands below to identify the exact documentation commit. The separate Android import branch is outside this comparison.

- Recovery implementation 7cc1338, tests d7427c3, storage benchmark 7539e03. Review general revision guards, last actual edit, same-content saves, legacy cases and the choice to download a conflicting draft.
- Batch implementation 8a5f189, verifier c6f8b4d. Check inheritance versus intentional blanks, retry ordering, independent reference images, negative controls and clean Detail.
- Hosting c2fb9b8. The owner requested low usage. The [Git deployment rule](https://vercel.com/docs/project-configuration/git-configuration#git.deploymentenabled) disables automatic builds for this review branch only. No server functions, analytics, paid APIs or remote photo processing were introduced. The [local workflow](../README.md#local-use-without-hosted-traffic) needs no hosted requests. Existing hosted sites still use bandwidth for app files and updates.
- [Per-finding evidence](reviews/PHASE_09F_1_FINAL_REMEDIATION.md) · [storage](architecture/STORAGE_ARCHITECTURE.md) · [migration](architecture/DATA_MIGRATION.md) · [performance](performance/PHASE_09C_BENCHMARK.md) · [known limitations](KNOWN_LIMITATIONS.md) · [owner checklist](UAT_CHECKLIST.md).

## Reproduce locally

Use a clean full checkout with Git history including 1902fb7, Node 24, npm, Windows PowerShell and installed Google Chrome. Keep local preview ports available. Start at the repository root with no private-photo environment overrides. No Vercel connection or personal project storage is required. Browser scripts start local servers and temporary profiles. Run them sequentially.

```powershell
git fetch origin
git switch --detach origin/fix/phase-09f-1-final-remediation
git rev-parse HEAD
$base = 'de990d0a65acdbc0ebfa6599a9352dc3009f2c3e'
if ((git merge-base HEAD origin/test/phase-09f-regression-qa) -ne $base) { throw 'Check parent' }
git log --oneline "$base..HEAD"
git diff --check "$base...HEAD"
if ($LASTEXITCODE) { throw 'diff' }
node -v
npm.cmd ci
if ($LASTEXITCODE) { throw 'ci' }
foreach ($task in 'lint','typecheck','test','build') {
  npm.cmd run $task
  if ($LASTEXITCODE) { throw $task }
}
$failed = @()
$checks = @(Get-ChildItem -File -Filter 'check-*.mjs' | Sort-Object Name)
foreach ($file in $checks) {
  Write-Host $file.Name
  node $file.FullName
  if ($LASTEXITCODE) { $failed += $file.Name }
}
Write-Host "Total $($checks.Count), passed $($checks.Count - $failed.Count), failed $($failed.Count)"
if ($failed.Count) { throw ($failed -join ', ') }
node scripts/bench-phase09c.mjs --heavy --ui
if ($LASTEXITCODE) { throw 'heavy' }
node scripts/bench-chunks.mjs
if ($LASTEXITCODE) { throw 'chunks' }
node scripts/bench-phase09c.mjs
if ($LASTEXITCODE) { throw 'engine' }
node scripts/bench-recovery.mjs --parent
if ($LASTEXITCODE) { throw 'parent recovery' }
node scripts/bench-recovery.mjs
if ($LASTEXITCODE) { throw 'recovery' }
```

For a before comparison, repeat the four npm checks in a separate clean checkout of the base SHA. The two added regression scripts and the storage benchmark belong to the child branch. The optional benchmark `--parent` reads the parent versions of projects, editCodec and recovery via Git into an isolated Vite server. It verifies which version ran. It does not check out the parent or write to an existing browser profile.

To validate the original failures in a disposable checkout of #8, copy the two new root test scripts there individually and run with Node. The first variant comparison after Cover B and the rename banner check should fail. Use the full new branch for the entire matrix. For an optional private repeat, use the local-only instructions in [the prior handoff](PHASE_09F_HANDOFF.md), leaving preview file generation disabled. The mandatory fixture is synthetic. Never attach personal photos, exports, browser profiles or environment files to the PR.

## Verification record

On the base, `npm.cmd ci` installed 182 packages from the lockfile with zero reported vulnerabilities. Local lint, typecheck, 129 tests in 27 files and build passed before changing the application. The 27-browser-script result belongs to the earlier [09F implementation run](PHASE_09F_REGRESSION_QA.md). The external reviewer lacked a working browser. This remediation used targeted pre-fix reproductions and a complete post-fix run.

| Gate | 09F | 09F.1 |
|---|---|---|
| ESLint, TypeScript and production build with offline worker | Passed | Passed |
| Vitest | 129 / 27 files | 137 / 28 files, zero failed or skipped |
| Root browser scripts | 27 reported | 29 discovered and executed sequentially, 29 passed, 0 failed or unavailable |
| Main JS, raw / gzip kB | 455.08 / 145.56 | 455.96 / 145.76 |

All scripts below are named without the `check-` prefix and `.mjs` extension. The two new root scripts are batch-variants and recovery-metadata. The extended visual check also ran once separately with a locally authorized product image. That extra run is outside the 29 count.

| Group | Checks passed | Observations |
|---|---|---|
| Editor and responsive use | advanced, brush, color, detail, editor, features, recipes, stability, workflows | Standard workflow at 1366×768, 1440×900, 1920×1080, 1024×768 and 375×812. JPEG and PNG at 1600×2000. Full advanced PNG matched after restore |
| Product and batch | batch, batch-variants, brand, product, profiles, visual | 10 Cover JPEGs including retry, 12 clean Detail JPEGs. See RGB controls and cleanup samples in the report |
| Persistence | backup, integrity, migration, recovery-metadata, storage, tabs, trash-history, workspace | 18 targeted recovery cases. v1/v2 → v3 with original 734,667 bytes. Phase 08 archives. 20 projects / 15,074,961 bytes, build 2,461.9 ms and restore 2,453.6 ms. Quota, cancellation, confirmed replace and stale sessions exercised |
| Preview and export | feedback, native, parity, rendering, worker | 8 exact RGBA comparisons with 09B, solid output maximum channel error PNG 0, JPEG 1, WebP 3. Native inspection up to 6000×4000, emulated DPR 1–2. Worker real, blocked, missing and runtime failure paths passed. Settled preview matched reload |
| Offline | offline | Manifest, installability, previous shell update, disconnected edit, save, reload, JPEG (248,343 bytes), .beti (736,103 bytes) and kit retention. No unexpected external or non-GET HTTP requests |

Different resolutions can sample different photo pixels. See the recorded examples in [09F](PHASE_09F_REGRESSION_QA.md). The eight exact comparisons use like-for-like settings. The separate real product check is one local sample, with no general guarantee for reflections or text legibility.

## Review decision

No outstanding critical or high defect identified in the exercised scope. Independent review and all 19 owner UAT cases are pending. Physical Android, other browser engines, OS sharing, physical high-DPI displays, exhaustive assistive technology tests and peak process memory remain outside this local run. Prolonged editing on owner devices remains a manual UAT case.

Start with the recovery tests, then verify decoded captions and clean outputs. Inspect the owner checklist and confirm product typography separately. Stop at Draft review. No merge, release, deployment or Phase 10 is authorized by this handoff.
