# Phase 09F integrated regression QA

Run on Windows with Node 24 and headless Chrome, disposable local profiles, generated fixtures and the bundled sample. One additional owner-supplied reflective product JPEG was used locally. No private images, backup files or machine paths are required to run the default suite. See [handoff and counts](PHASE_09F_HANDOFF.md), [feature matrix](FEATURE_MATRIX.md) and [performance](performance/PHASE_09C_BENCHMARK.md).

## Workflow evidence

Script names below refer to check-NAME.mjs. PASS covers the described scenario. A passed warning test does not make the underlying visual layout acceptable.

| Workflow and precondition | Actions | Expected | Observed and status | Evidence and limits |
|---|---|---|---|---|
| A · fresh profile, 1600 × 2400 JPEG | Import, Exposure 0.4, Contrast 12, Natural Daylight, 4:5, keyboard undo and redo, wait for save, Home, reopen, export original JPEG and PNG | Restore visible crop and edits with valid encodings and dimensions | PASS. 1600 × 2000 for both. Preview center RGB 48/42/41, JPEG 43/38/35, PNG 42/38/37 | workflows, editor. Both files checked at 1440 × 900. Sampling at other resolutions may differ |
| B · same source, new project | Denoise, perspective, local cube, inspect, clone and heal, color and luma ranges, invert, reorder, point curve, straighten, snapshot and duplicate, reload, backup and restore to fresh profile | Valid advanced data and identical full export | PASS. Compared serialized edit and entire original-size PNG byte for byte. Cross-project paste included curves and excluded unselected local work | advanced, brush, color, detail, rendering, worker. Identity cube for B, colored cube separately. Snapshot history travels with workspace |
| C · synthetic round tin, logo, default kit, palette | Create square template, fill brand, product and dimensions, enable cleanup, drag and center, apply palette, rotate and lock text, save, export, transfer workspace | Preserve proportions, branding and restore | PASS. 2400 square JPEG, gold disc 619 px across both axes and caption pixels present. Same JPEG after restore | product, brand, visual. Long titles require intervention, see R02 |
| D · default kit and logo active | Select Detail, adjust horizontal offset and recenter, export | Clean 1:1 image with source proportions and no automatic additions | PASS. 1200 square, diameter 365 px, no external dark or caption pixels on test fixture | product and phase09e. Guard also covers stale watermark flags. Source markings remain |
| E · two same-name tin images | Apply shared Cover and Detail in separate queues, override second product, use {original}, create and unpack ZIP | Two distinct names, matching dimensions and correct template per queue | PASS. Tin.jpg and Tin-2.jpg. Both 2400 square for Cover, 1200 for Detail. Silver sample retained, both clean exteriors verified | product. Separate batch test reports two encoded, one failed for a damaged input and exposes retry. Template output is JPEG ZIP |
| F · staged local databases and historical archives | Restore advanced workspace in blank profile, compare source bytes, typed LUT, resources, snapshots and versions, exercise preserve, confirmed replace, missing files, Trash and stale revisions | No unintended overwrite, reject invalid or incomplete operations, retain compatible records | PASS. v1 and v2 upgraded to v3 with 734667-byte original. Phase 08 binary and workspace imports passed. 20-project archive 15074961 bytes round-tripped | migration, workspace, backup, storage, tabs, integrity, trash-history. Quota faults simulated. 09A-R03 remains deferred |
| G · production origin with a previous cache key | Install, save project, update service worker, go offline, disable HTTP cache, reload, open Batch, save kit, reopen project, denoise, Product Studio, rapid drag, export, backup, reopen | Cached modules and worker operational, saved changes available, no external uploads | PASS. Service worker response, real worker replies, saved Exposure 0.5 and denoise, JPEG signature and BETI0001 header with edit verified. Kit survived reload. No external HTTP(S) requests or non-GET HTTP(S) methods observed | offline, feedback, worker. Update simulates the previous cache namespace. Network observation covers this browser workflow |

## Checks beyond A–G

- Existing recipe test passed with an explicit label after reopen. The same accessible name still occurs twice. REV-10 now checks the primary list and Recent independently by named group, selects each and verifies the other shows pressed. Export, half intensity, recipe import, merge and replace passed at 1280 and 375 px.
- History and persistence checks cover automatic safety checkpoints, duplicate snapshots, stale parent deletion after revision or generation change, permanent delete, Empty Trash, cascade, orphan reporting and retention, recovery draft isolation, partial approval and reminders, abort, invalid references, corrupted archives, quota compensation and retry. See [09A handoff](PHASE_09A_HANDOFF.md) for the format boundary.
- Rendering compared eight RGBA outputs against 09B. Solid PNG maximum channel error 0, JPEG 1, WebP 3. Bypass, split, LUT toggles, clipping, eyedropper, crop handles, touch zoom and pan, 28 native inspection cases up to 6000 × 4000 and DPR 1–2, and visible preview updates are covered by parity, rendering, features, editor, native and feedback.
- Profiles decoded 1200 square, 1080 square, 1080 × 1350, 1080 × 1920, 1200 × 630, 320 × 200 and 640 × 400. ZIP entries matched actual sizes 11267, 11157, 12874, 14574, 5257, 1147 and 2257 bytes. All exceeded a deliberate one-byte target and were flagged. Partial and complete failure, cancellation before, during and after encoding, dialog retry, filename collisions and oversize rejection were exercised. Brand checked local date, 48 placements, alpha and nine matching single/batch styles.
- Responsive checks covered 1366 × 768, 1440 × 900, 1920 × 1080, 1024 × 768 and 375 × 812. Home and editor width, dialog bounds, scrolling to product export, labeled fields and buttons, disabled Undo, Tab focus visibility, Escape and keyboard undo/redo passed. Editor also exercised 320 × 568, 375 × 667 and 768 × 1024. Worker checks cover failed loading, retry and delayed responses. This is sampled coverage. Long localized labels, screen readers and physical touch devices need separate review.

## Product visual acceptance

The default visual script uses a deterministic warm disc on a near-white field. The first trial with the landscape fixture produced identical JPEGs after enabling cleanup because the fixture provided no reliable eligible background. Switched to an explicit near-white field and kept the inequality and reset assertions. The separate owner photo run used an isolated profile, a 1254 square JPEG and local 1200 square Cover downloads. Names and dimensions on test cards were placeholder text.

| Source area in owner fixture, x/y/width/height | Pixels changed at 45% center protection | At 85% | Peak channel change at 45% / 85% |
|---|---:|---:|---:|
| Silver reflection 195/445/45/70 | 1645 of 3150 | 0 | 30 / 0 |
| Lid rim 485/640/40/75 | 0 of 3000 | 0 | 0 / 0 |
| Champagne finish 690/620/120/120 | 0 of 14400 | 0 | 0 / 0 |
| Natural shadow 215/920/170/70 | 11900 of 11900 | 65 | 27 / 1 |
| White background 60/60/170/170 | 25245 of 28900 | 24531 | 4 / 4 |

The table measures RGB changes on decoded pixels before resampling or JPEG compression. Cleanup off changed zero of 1572516 pixels. With the enabled defaults, the exported image had a visibly harder shadow boundary and flatter silver highlights. This setting fails natural-shadow acceptance on this photo. Keep cleanup off for this image. An 85% radius mitigated the sampled changes, with no guarantee for other products. Reset reproduced the original Cover JPEG byte for byte.

A short title at 88% and dimensions at 93% were readable and distinct. Repeating the product title 14 times made it illegibly small. Setting both baselines to 93% visibly superimposed text. Both stress layouts fail visual acceptance as supplied. The preview now warns in both cases. Shortening the title and restoring its position removed the warnings and reproduced the baseline JPEG. No automatic changes to existing designs.

## Triage

No open Critical or High finding was identified in these workflows. Severity describes the impact before mitigation.

| ID | Severity | Finding | Disposition and evidence |
|---|---|---|---|
| 09F-R01 | Medium | Continuous drag starved preview | Fixed. feedback initially saw zero draws over 3641 ms. See benchmark for retest and reload equality |
| REV-10 | Low | Identical accessible names across lists | Historical failure did not recur on the label-based locator. Named groups cover both paths in recipes |
| 09E-R01 | Medium | Threshold affects metal and shadows | Confirmed limitation. Off by default, warning clarified, reset verified, real photo evidence above |
| 09E-R02 | Medium | Text can collide or shrink | Mitigated by advisory bounds and small-type checks. Manual correction required. Batch overrides need inspection |
| 09E-R03 | Medium | Center acts on source frame | Accepted limitation. Product offsets and centering tested. No object detector |
| 09E-R04 | Low | JSON alone can lose logo association | Documented. Use workspace transfer. Product restore reproduced the same JPEG |
| 09E-R05 | Low | Plus Jakarta Sans differs from Poppins standard | Deferred font decision before release. No font changes or external font calls |
| 09A-R03 | Low | Later metadata may hide earlier recovery draft | Existing deferred edge case. Normal isolation and restore covered by tabs and workspace |

The review backlog includes manual device checks, typography at marketplace display size and unusually offset reflective products. [Current limitations](KNOWN_LIMITATIONS.md) applies across all three drafts.
