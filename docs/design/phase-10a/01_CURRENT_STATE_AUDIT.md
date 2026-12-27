# Current state · visual audit

At 8891a18 index.html loads prototype-entry.tsx → Prototype. Home, Projects and Trash share one library shell. Editor is lazy and project selection uses the URL hash. Settings, Looks, Batch, Brand Kit and Product Studio are dialogs. The same path can mix file creation, project management and output. Key evidence is in Prototype.tsx (header, filters, card handlers), Editor.tsx (tools 105–133, default 255, inspector 1830–2240), Brush.tsx (316–563), Looks.tsx (241–607), SettingsDialog.tsx (300 onward), BrandKitDialog.tsx (262 onward), editor/ExportDialog.tsx (140–371) and Batch.tsx (452–846). See [capability paths](02_FEATURE_INVENTORY.md) for action sequences.

## Direct observation

Local built preview in isolated headless Chrome, DPR 2 emulation, bundled landscape, initial Light and default Export. Inspected screenshot montage including Home 1280/1920, Editor 1366/2560/375, Product 1280 and Export 853/1280/1440. Recorded these DOM dimensions in CSS px. Inspector overflow is scrollHeight minus clientHeight. Search measures the input alone. Export overflow measured before expanding ZIP.

| CSS viewport | Search width | Stage | Inspector width / overflow | Export overflow |
|---|---:|---|---|---:|
|1280×720|438|844×560|320 / 435|169|
|1366×768|486|930×608|320 / 387|121|
|1440×900|528|1004×740|320 / 255|0|
|1920×1080|796|1484×920|320 / 75|0|
|2560×1440|1155|2124×1280|320 / 0|0|
|1600×900|617|1164×740|320 / 255|0|
|1024×576|331|644×416|290 / 579|313|
|853×480|235|473×320|290 / 675|409|
|375×812|106|355×268|375 / 779|88|

1600, 1280, 1024 and 853 simulate the available CSS space of a 1280×720 window at 80/100/125/150%. This does not reproduce every native zoom rounding or physical DPI effect. Root horizontal overflow was zero on these three surfaces. Scrollable controls were below the fold, not proven permanently clipped. At 1280, Product measured 800×677 with 1211 vertical overflow and a 323 square preview. Escape returned focus to BODY on one run. Retest restoration to trigger across all dialogs. The first export probe waited for canvas. Correcting the audit selector to img produced the above measurements without changing the app. Offline automation covers manifest and cache, not installed-window chrome. Other screens below rely on source and workflow tests unless specifically measured. No user interviews or session telemetry.

## Observation ledger

One primary classification per row. Partial includes genuine behavior whose impact depends on task. Validate requires observation with users or more device coverage. Severity concerns task impact. No proven critical blocker. Each W item in [backlog](07_PRIORITIZED_BACKLOG.md) supplies the consolidated decision.

| ID | Owner observation | Finding | Severity | Evidence and qualification | Work |
|---|---|---|---|---|---|
| UX-01 | Desktop space appears underutilized. | Preference | Low | Whitespace grows with sample-only Home at 1920. No blocked task. | W1 |
| UX-02 | Search bar is disproportionately wide. | Partial | Low | Search grows from 438 to 1155 px. Whether too wide depends on query. | W1 |
| UX-03 | Import photo actions appear redundant. | Confirmed | Medium | Prototype exposes sidebar Import, Edit photo and import tile together. | W1 |
| UX-04 | Secondary text appears too small. | Partial | Medium | Small helper copy and sample captions warrant reading tests at scale. | W2 |
| UX-05 | Start editing lacks strong visual hierarchy. | Preference | Low | Start editing has a filled primary button already. Relative emphasis is taste. | W1 |
| UX-06 | Preset sample images are not always relevant to their categories. | Partial | Medium | Looks uses the same landscape across categories, including catalog. | W3 |
| UX-07 | Home and Projects are visually too similar. | Confirmed | Medium | Home and Projects share Prototype list and action strip. Filtering is the distinguishing cue. | W4 |
| UX-08 | Empty states lack useful guidance. | Partial | Medium | Guidance varies by context. A drop tile helps import but cannot explain active filters. | W4 |
| UX-09 | Inconsistent terminology between Trash and Recycle Bin. | Confirmed | Medium | Trash nav, Recycle Bin heading and mixed confirmation copy coexist. | W5 |
| UX-10 | Start editing and installation controls appear in contexts where they are less relevant. | Partial | Medium | Shared shell retains global actions. Install availability depends on browser. | W5 |
| UX-11 | Presets modal does not use available space effectively. | Preference | Low | Modal width preference depends on browsing vs applying. Split these jobs. | W3 |
| UX-12 | Brand Kit controls need better grouping. | Partial | Medium | BrandKitDialog combines profile, palette, type, logo and placement in one flow. | W6 |
| UX-13 | Numeric font weights are not intuitive for general users. | Confirmed | Medium | Weight options are bare 500/600/700. Understanding requires type knowledge. | W6 |
| UX-14 | Offline and installation information placement needs evaluation. | Validate | Low | Need owner feedback on update frequency. Offline status must stay reachable. | W7 |
| UX-15 | Settings dialog is overcrowded. | Confirmed | Medium | SettingsDialog stacks storage, workspace, reminders, defaults and library transfer. | W7 |
| UX-16 | Settings control alignment is inconsistent. | Validate | Low | Mixed control types alone do not prove misalignment. Inspect Settings at zoom. | W7 |
| UX-17 | Storage usage lacks clear visualization. | Confirmed | Medium | Storage Manager prints usage and breakdown, no proportional quota view. | W7 |
| UX-18 | Persistent storage behavior is insufficiently explained. | Partial | Medium | Keep storage persistent describes an action but needs limits beside it. | W7 |
| UX-19 | Settings categories need better organization. | Overlap | Medium | Same long-scroll problem as 15. Consolidate categories. | W7 |
| UX-20 | Product Studio entry point is difficult to discover. | Confirmed | High | Product Studio is inside collapsed More studio tools after adjustments. | W8 |
| UX-21 | Advanced editing features are difficult to discover. | Confirmed | High | Denoise / LUT does not mention perspective. Other tools require unfolding. | W8 |
| UX-22 | Adjustment panel appears too narrow. | Preference | Low | Inspector is already 320 px desktop and 290 narrow. Widening competes with photo. | W9 |
| UX-23 | Adjustment labels and values appear too small. | Partial | Medium | Adjustment headers measure 12 px. Test numeric reading with the owner. | W2 |
| UX-24 | Histogram presentation needs evaluation. | Validate | Low | Histogram has channels and clipping. Frequency of collapse needs observation. | W9 |
| UX-25 | Zoom controls appear too small. | Partial | Low | Zoom buttons measured 35×35 desktop, 40×44 mobile. Smallness is subjective. | W2 |
| UX-26 | Reset all edits is too close to routine actions. | Partial | Medium | Reset all edits neighbors Copy/Paste. No accidental loss reproduced. | W10 |
| UX-27 | Recipe terminology may be unclear. | Validate | Medium | Recipe shorthand alone may not convey text-based edits. Test comprehension. | W11 |
| UX-28 | History and version controls are difficult to discover. | Confirmed | High | Session history, snapshots and checkpoints share the hidden disclosure. | W10 |
| UX-29 | Sharpening is grouped under Basic Color. | Confirmed | Medium | Editor Color Basic includes sharpening in Color key list. | W12 |
| UX-30 | Temperature and Tint sliders lack visual color cues. | Preference | Low | Temperature and Tint use range controls. Gradients optional, preserve text. | W12 |
| UX-31 | More studio tools hides important features. | Overlap | High | Same disclosure as 20 and 21. | W8 |
| UX-32 | Retouching tools appear under Crop. | Not reproduced | Low | Retouch is reachable from Light too. More studio tools is shared across panels. | W12 |
| UX-33 | Some advanced controls have inconsistent styling. | Partial | Medium | Inline quick actions and numeric controls mix styles. Check computed differences by tool. | W2 |
| UX-34 | Brush terminology does not represent all masking capabilities. | Confirmed | Medium | Brush contains five selection methods despite single-method label. | W13 |
| UX-35 | Masking controls are not sufficiently contextual. | Partial | Medium | BrushPanel already branches by range and gradient. Shared management competes with local controls. | W13 |
| UX-36 | Presets modal obstructs the primary canvas. | Confirmed | Medium | Editor Looks dialog covers the underlying canvas while previewing. | W3 |
| UX-37 | Preset preview is too small. | Preference | Low | Separate preview size is a preference. Validate using a portrait detail. | W3 |
| UX-38 | Edit Recipe action hierarchy is unclear. | Partial | Medium | Multiple copy, import, summary and apply actions compete inside Looks. | W11 |
| UX-39 | Recipe validation, feedback, and discoverability need evaluation. | Validate | Medium | Parser and feedback exist. Comprehension of rejected values needs malformed-input testing. | W11 |
| UX-40 | Export dialog is too narrow. | Partial | Medium | ExportDialog stays 410 px wide on a 2560 display and scrolls on laptops. | W14 |
| UX-41 | Export preview is too small. | Partial | Medium | Portrait sample preview measured 110×165. Fine branding is hard to judge. | W14 |
| UX-42 | Primary export action can become hidden below scrolling content. | Confirmed | High | Footer starts at y808 on 720 and 768 tall windows before expanding ZIP. | W14 |
| UX-43 | Single export and multi-size ZIP are insufficiently separated. | Confirmed | Medium | ZIP profiles share disclosure with target size inside single export. | W15 |
| UX-44 | Default export resolution may unintentionally reduce image resolution. | Confirmed | High | Editor initializes size 1080. A 1600×2400 input previews 720×1080. | W16 |
| UX-45 | Output dimensions and estimated size lack prominence. | Partial | Medium | Dimensions and size are present near the bottom and easy to miss. | W16 |
| UX-46 | Project backup is mixed into the photo export workflow. | Confirmed | Medium | Project backup sits before standard filename controls in photo export. | W15 |
| UX-47 | Layout selection lacks visual thumbnails. | Confirmed | Low | ExportDialog renders text options for social frames without thumbnails. | W17 |
| UX-48 | Layout templates lack meaningful categorization. | Overlap | Low | Same selector as 47. Group by use before adding artwork. | W17 |
| UX-49 | Preset selection lacks visual previews. | Partial | Medium | Batch has a selected-photo preview but preset options are text only. | W18 |
| UX-50 | Saved project selection is not sufficiently prominent. | Partial | Medium | Existing projects are behind an expandable section beside primary file input. | W18 |
| UX-51 | Intensity control lacks a visible numeric input. | Confirmed | Medium | Intensity shows percent and a range without direct numeric entry. | W18 |
| UX-52 | Output-specific capabilities are difficult to discover. | Confirmed | Medium | Product template and per-photo fields appear only after ZIP selection. | W19 |
| UX-53 | Output modes do not sufficiently communicate their differences. | Partial | Medium | Output names differ but editability and session lifetime deserve explicit copy. | W19 |
| UX-54 | Preset dropdown is long. | Validate | Low | List length depends on custom library. Measure with owner's dataset. | W18 |
| UX-55 | Batch preset selection lacks category filtering. | Confirmed | Medium | Batch preset select lacks the library category filter. | W18 |

20 confirmed, 19 partial, 6 preferences, 3 overlaps, 1 not reproduced, 6 pending validation. The dominant failure patterns are hidden entry points (W8/10/13), output choices embedded in other forms (W14–19) and competing library or management tasks (W1–7). Typography and vertical overflow amplify each. Verify owner comprehension before adding features.
