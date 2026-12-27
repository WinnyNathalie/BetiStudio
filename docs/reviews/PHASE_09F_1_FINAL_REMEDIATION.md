# Phase 09F.1 — final remediation and pre-UAT stabilization

Scope is the delta from [Draft #8](https://github.com/WinnyNathalie/BetiStudio/pull/8), `test/phase-09f-regression-qa` at `de990d0a65acdbc0ebfa6599a9352dc3009f2c3e`. The owner reported a conditional pass on that checkpoint. The external environment did not have a usable browser. Results below are local implementation evidence. See [handoff and commands](../PHASE_09F_1_HANDOFF.md) and [owner UAT](../UAT_CHECKLIST.md).

IDs 09F-R01 and 09F-R02 here follow the independent review. The earlier [09F internal triage](../PHASE_09F_REGRESSION_QA.md) used 09F-R01 for continuous preview feedback. That fix stays in place. Severity below indicates impact in this review, with the investigation priority in parentheses.

## 09F-R01 · Batch loses variant input · High (P1) · VERIFIED FIXED

On the parent, open Batch edit, add five same-named photos, choose ZIP and Cover, then enter the store, product and size separately for Gold, Red, Orange, Champagne and Burgundy. Use 15 × 5, 15 × 5, 10 × 5, 15 × 9 and 15 × 5 cm. Refill before each independent transition.

| Operation | Parent observation | Remediation test |
|---|---|---|
| Cover A → B, or Portrait, then back | All 15 fields reverted to defaults on each switch | All 15 retained |
| Detail or No template, then Cover | Fields hidden while inapplicable, all 15 lost on return | Hidden then restored |
| ZIP → Projects → ZIP, change kit, preset and naming | Already retained all 15 | Retained |
| Remove Orange from middle, add same filename | Four survivors unchanged and new item inherited defaults | Same. Added Green, checked pixels after retry |
| Inject transient encoder failure, review remaining | Red retained without switching templates | Two failures, Red and Green both retained |

**Cause and change.** The template selector in `src/prototype/Batch.tsx` unconditionally cleared the override map. Files and projects already receive increasing keys per mounted dialog. Keep only edited fields in that map. At use time the selected template supplies defaults and defined overrides win, including an intentional empty string. Focus stores only the entry key, so removing an active photo releases its reference. Remove and retry prune unreachable entries. Result indices filter the immutable run order once, then surviving entries keep their keys. The existing `src/batch.ts` receives a fresh per-entry product from that same order. Template, kit, original and project records remain untouched by field changes.

**Verification.** `check-batch-variants.mjs` exercised transitions, one-row Reset photo fields, cancelled and confirmed Reset all batch fields, inheritance of the new brand alongside an explicit blank dimension, and a blank title in an actual JPEG. It compared serialized kit and template settings before and after the batch runs and checked console and page errors. Successful, failed and retried outputs are checked below. Explicitly closing the dialog or reloading ends the batch. There is no persistent override store or resumable job.

## 09F-R02 · Incorrect captions could escape tests · Medium (P2) · VERIFIED FIXED

**Reproduction and cause.** Inspect the parent `check-product.mjs` caption count assertion. Any sufficiently populated text band can satisfy it. Replace an expected Gold title with Red or change Orange's size while keeping the corresponding source image. Both alternatives still contain text. This is a gap in the verifier. No separate compositor mapping defect was established. The previous test remains intact.

**Decision.** Added `check-batch-variants.mjs` with fixed 800 × 800 output, five distinct colors and codes GOLD-TIN-015, RED-TIN-015, ORANGE-TIN-010, CHAMPAGNE-TIN-009, BURGUNDY-TIN-015, plus a long GREEN-TIN-007. All inputs use the same file name. Sizes are 400 × 400, 400 × 200 and 200 × 400. Each includes a black physical mark. The expected fixture lists specify the exact color, dimensions, mark and literal text for each result, independent of the application queue, filename, variant lookup and compositor. The archive order is checked against the explicitly chosen survivors. The photo pixels bind each caption to its product.

A separate Canvas draws fixed coordinates in local Plus Jakarta Sans Variable 700, including safe-width fitting. Both references and downloads are JPEG-decoded in the same browser at quality 0.92 for ZIP and 0.94 for single. Compare every RGB pixel by y band (0–159 brand, 160–623 product photo, 624–703 title, 704–799 dimensions). Matching canvas drawing configuration and a separate readback canvas avoid rasterization differences. Allow zero differing pixels within this environment. No external OCR, golden image storage or personal input is required.

| Download or control | Observed result |
|---|---|
| Cover after Detail → Cover and kit change | 5/5 JPEGs exact, distinct ZIP names |
| Remove middle, add Green, blank Gold title, fail encodes 2 and 5 once | 3/3 successful JPEGs exact. ZIP contains Gold, Champagne and Burgundy |
| Review remaining photos and retry | 2/2 exact including long Green title |
| Gold image compared with Red title | Rejected, 8,105 differing title pixels, other bands zero |
| Orange image compared with 15 × 5 instead of 10 × 5 | Rejected, 10,194 differing dimension pixels, other bands zero |
| Clean Detail and stale duplicated Detail | 10 ZIP entries and 2 single JPEGs exact against unbranded references |

The negative controls assert a mismatch only in the test and cannot alter production output. The Detail cases include a default enabled kit, text mark, transparent logo and date stamp after a multi-layer Cover. The duplicate also requests a watermark and carries stale layers. All manual batch values were populated before switching. Clean references retain the photographed mark. The tests exercise actual downloads in Chrome, without asserting cross-browser JPEG identity, human legibility or OCR correctness.

## 09A-R03 · Valid draft hidden after metadata · High impact (P1, historically Low) · VERIFIED FIXED

**Reproduction.** Create a saved project, write a matching editing draft with changed exposure and the same clock value as the saved record, rename through another session and reload. The parent still had a draft in storage and showed zero banners. The loader and Editor both demanded an identical general revision and a strictly newer timestamp. A rename, favorite, tag, folder move or Trash action advances the general revision even when editing content is unchanged. The previous Restore also copied the draft name unconditionally. Dismiss merely hid the banner.

**Decision and ownership.** `src/projects.ts` records the optional last edit-bearing revision. `src/editCodec.ts` compares actual persisted and incoming edit values including typed tables and nested state. This covers both in-place changes and structurally equal copies. Older adjustment sets are normalized when needed. The original general revision and generation guards still reject stale saves inside the IndexedDB transaction. `src/prototype/useAutosave.ts` tracks the last committed name and advances pending draft lineage only after save. `src/recovery.ts` validates identity, project generation and recoverability, prefers a directly restorable draft, and uses time to rank alternatives of the same class. It skips identical effective state. No stale or malformed draft is deleted by scanning.

`src/prototype/Editor.tsx` and `phase03.css` offer explicit restore, separate .beti download, confirmed discard and dismissal. Direct restore goes through normal edit history and autosave. A newer rename survives. Conflicting revisions or subsequent edits in the open editor only allow the draft to be saved separately or set aside. Reimport a downloaded backup as a separate project to inspect it. A successful flush or confirmed discard can remove the presented value after rechecking the raw session key. Dismiss leaves it available on reopen. `src/workspaceBackup.ts` keeps lineage local and seeds it on actual workspace import or replacement.

**Verification.** `check-recovery-metadata.mjs` uses the real editor, two pages in an isolated browser context, a fixture using the storage APIs and targeted IndexedDB write failures. `src/recovery.test.ts` adds eight tests for eligibility, competing sessions, name conflicts, replacement during discard, malformed keys, legacy gaps, equivalence and changed typed data.

| Cases | Observed evidence |
|---|---|
| R03-01, 02, 03, 06, 18 | Restored exposures 0.6, 0.7, 0.8 after rename, favorite, folder and tag operations. Metadata retained. Equal clock accepted. Reopen shows saved state without prompt |
| R03-04, 05, 07, 10, 11, 17 | Injected project write quota failure, edited 0.1 → 0.3 → 0.9 with and without other-tab metadata. Stored exposure stayed 0. Recovered 0.9, then saved 0.25 and reloaded without prompt |
| R03-08, 09 | Cancel retained banner. Confirmed discard removed the first 0.2 draft, reload stayed at 0. Second project still restored 0.4 |
| R03-12 | A competing committed edit of 1.1, followed by metadata, blocked in-place recovery of 0.5. Downloaded .beti contained 0.5. Dismiss and reload retained the choice and persisted 1.1 |
| R03-13, 14, 15, 16 | Legacy row and unsuffixed raw draft restored −0.2. Trash hid the draft, restore recovered 0.3. Preserve retained the existing draft. Confirmed replacement changed generation and isolated the old draft without deleting it |

**Limits.** Recovery requires a saved original, matching generation and usable browser storage. One eligible candidate is presented per open. A legacy revision gap of unknown origin is handled as a conflict. Per-key reread reduces stale dismissal risk but localStorage lacks a transactional compare-and-delete operation across tabs. Separate backups remain important. See [storage lifecycle](../architecture/STORAGE_ARCHITECTURE.md) and [migration notes](../architecture/DATA_MIGRATION.md).

## 09E and 09F safeguards (P3)

These are follow-up verifications of inherited behavior. No product compositor, rendering engine, asset, font package or cleanup algorithm changed.

### 09E-R01 · Reflective products · Medium · VERIFIED MITIGATED

RGB thresholds can affect white reflections and natural shadows on the parent. The protection radius limits where the threshold applies. It cannot identify the metal. Retain the opt-in default and warning. Extended `check-visual.mjs` checks the warning, a changed preview and export, Show before/after, switching to a fresh Detail then returning to an intentionally enabled template, and identical baseline preview and JPEG after Reset. It does not equate differently scaled renders pixel for pixel.

One authorized local 1254 × 1254 product JPEG was checked in isolation. No private image or export is part of this review. Measurements are changed pixels / sampled pixels and maximum absolute RGB-channel delta in the cleanup buffer, before JPEG compression.

| Region | Disabled | 45% protection | 85% protection |
|---|---|---|---|
| Whole frame | 0 / 1,572,516 (0) | 880,301 / 1,572,516 (37) | 490,339 / 1,572,516 (18) |
| Silver | unchanged | 1,645 / 3,150 (30) | 0 / 3,150 (0) |
| Shadow | unchanged | 11,900 / 11,900 (27) | 65 / 11,900 (1) |
| Lid and finish samples | unchanged | 0 / 3,000 and 0 / 14,400 | 0 / 3,000 and 0 / 14,400 |

Keep cleanup off for reflective products unless the owner has checked the actual export. The original is unchanged. Larger protection helped this sample only. No segmentation or guaranteed reflection preservation.

### 09E-R02 · Overlap and legibility · Medium · VERIFIED MITIGATED

The parent fits each text layer separately. Rotated bounds and small preview sizes can trigger advisories, while the layout remains manual. Extended `check-visual.mjs` with long dimensions, switch to clean Detail and back, and overlap at 12° after changing opacity from 0 to 100. A zero-opacity layer does not contribute to the collision warning. Long titles and dimensions prompted a small-type advisory. The overlap at 93% cleared at 88% after undoing the rotation, with baseline JPG bytes restored. Detail cleared advisories and returning restored the relevant warning. No layers were moved by the app. `check-batch-variants.mjs` also verifies the long fitted Green caption. Batch overrides are not individually preflighted for legibility. Check actual output.

### 09E-R03 · Alignment · Medium · REQUIRES OWNER ACCEPTANCE

The parent centers the source frame. Its bounds include empty space. No object coordinates are available. Retain manual correction and existing uniform scale. No production change. `check-product.mjs` exercises Center X/Y, dragging and an offset of 6 reset to 0 by Center X. This changes layout only. Check asymmetric originals manually and supply separate photos of open and closed tins.

### 09E-R04 · Template transfer · Low · VERIFIED MITIGATED

On the parent, JSON references a local kit ID. The logo lives in the kit. Keep this format. `check-batch-variants.mjs` exports a template with the second kit, imports it with the valid ID and with an unavailable ID, and verifies second-kit selection and default fallback respectively. Batch also resolves the missing kit to the default. `check-product.mjs` exercises the transparent logo and a workspace transfer with matching JPG output. No brand storage change. Check branding after JSON transfer and use Workspace Backup for a complete supported transfer.

### 09E-R05 · Typography · Low · DEFERRED

Compare the owner's Poppins standard with Product Studio. The existing compositor uses bundled Plus Jakarta Sans Variable. The fixed controls in `check-batch-variants.mjs` matched the local face at 24 and 32 px. The build continues to emit three local WOFF2 subsets. No remote font, new dependency, type substitution or layout migration. The visual choice remains with the owner.

## Verification notes

The first caption harness iteration hit an ambiguous accessible name and collapsed row after switching templates. Exact combobox roles and reopening the intended row corrected the fixture. Drawing the reference with a readback-specific context also changed antialiasing across all text bands. The final reference draws on an ordinary canvas and reads both decoded JPEGs through the same separate pixel reader. No tolerance was added. The initial lint pass flagged implicit page globals in the recovery fixture. Explicit window references corrected them. No inherited assertion was removed or relaxed.

See [local measurements](../performance/PHASE_09C_BENCHMARK.md) for continuous slider feedback, first open, stable pixels after reload and storage cost. These checks do not constitute independent sign-off, physical-device validation or owner acceptance.
