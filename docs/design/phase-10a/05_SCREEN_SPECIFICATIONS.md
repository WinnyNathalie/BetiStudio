# Screen contracts · proposal

Use [wireframes](wireframes/README.md) for regions and persistent actions. Apply [shared states](04_DESIGN_SYSTEM.md) everywhere. All screens support Tab/Shift+Tab in reading order, visible focus and pointer alternatives to hover. Keep invoking selection, scroll and pending values through reflow. Live status never covers the primary action. Modal dismissal returns focus to the launch control. Do not remount the editor to change tools. Never clear data on failed reads. Dimensions are hypotheses to test against [measured screens](01_CURRENT_STATE_AUDIT.md).

## 1 · Home

Start or resume without duplicate imports (W1). Show a sample and empty drop zone on first visit, one recent row on return, two rows maximum for many. Keep one labeled file chooser, no metrics. Optional product shortcut deferred.

- **Hierarchy** — Edit photo   Batch edit. Secondary controls in scroll order — First visit · Try sample / Drop JPEG, PNG, WebP → Returning · Recent projects  [A] [B] [C] → Many · View all projects → search → Saved looks → View presets.
- **Persistent actions** — Help · Offline · Settings.
- **States and keyboard** — Reading projects → retry on storage failure. Cancel file chooser preserves list. Keyboard paste outside inputs only.
- **Responsive acceptance** — Stack actions above recent cards. Pass when both launchers and the latest saved work are immediately identifiable.

## 2 · Projects

Manage rather than start work (W4). Keep current updated ordering. Separate scoped filters and bulk selection. No projects → Edit photo or Restore. Empty folder → show All to move items. No favorites → explain star. No matches → clear search.

- **Hierarchy** — Search projects   Restore .beti. Secondary controls in scroll order — Folders / Favorites / Tags → [Thumbnail] Name · Updated · Star · … → Select → Move / Tag / Backup / Trash.
- **Persistent actions** — Selected count · Clear selection.
- **States and keyboard** — Loading thumbnails keeps names. Retry failed reopen or corrupt archive without removing items. Space selects, Enter opens. Confirm affected IDs before bulk deletion.
- **Responsive acceptance** — Wrap chips above list. Pass if clear filters restores all, folder removal leaves unassigned records and restored projects open separately.

## 3 · Trash

Recover first, remove permanently second (W5). Use Trash consistently. Explain manual emptying without promising retention. Omit launch and install controls.

- **Hierarchy** — Deleted projects   Restore. Secondary controls in scroll order — [Photo] Name · Deleted date → Restore   Delete permanently → No deleted projects → Projects.
- **Persistent actions** — Empty Trash · confirmation required.
- **States and keyboard** — Read deleted records, retry on failure. Focus Cancel first with name/count and loss of related data. Reject stale revisions. Refresh after restore.
- **Responsive acceptance** — Row actions wrap. Pass when Escape preserves all data and Restore reopens the correct photo.

## 4 · Editor · Light

Adjust and inspect (W8–10). Keep canvas mounted with one vertical tool rail, scroll inspector independently, keep modified indicators when collapsed. Move Reset all into labeled edit menu. Surface draft banner above workspace with safe download, retry and discard confirmation.

- **Hierarchy** — Back   Saved locally   Undo Redo History   Compare Split   Product Studio   Export. Secondary controls in scroll order — [Canvas · largest region] → Histogram ▾ Luma RGB · Clipping → Auto tone · Exposure [0.0] ↺ → Contrast · Highlights · Shadows · Whites · Blacks · Brightness → Curves ▸   Bypass.
- **Persistent actions** — Fit   −   1:1   +   Fullscreen.
- **States and keyboard** — No photo → import. Decode → busy stage. Save failure remains visible until resolved. Preserve shortcuts outside fields. Focus History → Session / Snapshots / Checkpoints and restore with existing guards.
- **Responsive acceptance** — 320 px inspector at 1280, up to 344 at 1440+, 290 near 1024. Below 960 try collapsible sheet. Verify 1:1 DPR, pan, split and save through transitions.

## 5 · Editor · Color

Balance color and access advanced groups (W12). One picker active at a time. HSL band, tonal grading, shared Curves destination. Detail shows Sharpening, Texture, Clarity, Noise Reduction, Effects. Crop retains ratios, handles, straighten, rotate, flip, perspective and lens.

- **Hierarchy** — Compare   History   Product Studio   Export. Secondary controls in scroll order — [Canvas + picker] → White balance · Eyedropper · Inspect color → Temperature  Cool ─●─ Warm   Tint → Vibrance · Saturation → HSL ▸ Grading ▸ LUT ▸ Curves ↗.
- **Persistent actions** — Fit · 1:1 · Reset group.
- **States and keyboard** — Missing LUT → Import .cube. Validate locally before replacing existing table. Escape exits picker. Arrow changes retain undo boundaries. Loading keeps last valid image.
- **Responsive acceptance** — Fold subgroups and wrap channel tabs. Pass if bypass, curve and LUT states survive tool switches and render like baseline.

## 6 · Editor · Masking

Select region then edit (W13). No masks → choose type. Linear uses direction and gradient, Radial center and radius, ranges expose sample/threshold or min/max, no paint tools there. Distinguish overlay visibility from enabled effect and clearing strokes from deleting layer.

- **Hierarchy** — Add mask   Active mask ▾   Show overlay. Secondary controls in scroll order — [Canvas · selected mask outline] → Brush / Linear / Radial / Color range / Luminance → Mask 1 · Rename · Duplicate · Move · Disable → Brush → Paint Erase Pan · Size · Feather → Local adjustments ▾.
- **Persistent actions** — Invert   Clear mask   Delete mask   Undo.
- **States and keyboard** — Keep list during render. Explain 12 masks, 500 strokes and 50,000 points combined. At limits preserve earlier work. Tab to named commands, Escape cancels pick. Keep existing mask coordinates and invert behavior.
- **Responsive acceptance** — Collapse list above controls. Pass if reordered, renamed, inverted and hidden masks reopen correctly with unchanged original.

## 7 · Editor · Retouch

Correct spots while inspecting detail (W12). Empty selection explains source before targets. Drag pans. Keep source feedback until reselect. Never create a spot on pan.

- **Hierarchy** — Heal spot   Clone stamp   Undo. Secondary controls in scroll order — [Canvas · source + target outline] → 1 Choose source   2 Tap target → Radius · Opacity · Feather → Reselect source.
- **Persistent actions** — Pan   Fit   1:1   Compare.
- **States and keyboard** — Disable picking until decoded. Invalid point leaves earlier corrections intact. Keyboard reach source reset and Undo. Coordinate entry for keyboard-only placement remains a design gap to validate.
- **Responsive acceptance** — Use short instruction strip in narrow view. Pass when same source/target works after zoom and rotation.

## 8 · Preset Library

Browse and manage looks without editing a project (W3). Use existing local sample with category labels until relevant licensed samples exist. Keep library transfer link to Settings distinct from individual JSON.

- **Hierarchy** — All   Favorites   Recent   Custom. Secondary controls in scroll order — [Sample] Natural Daylight ★ → [Sample] Clean White Catalog ☆ → Category filter · Rename · Delete custom → Import JSON · Export preset.
- **Persistent actions** — Import photo with look · Library backup ↗.
- **States and keyboard** — No favorites → explain star. Show sample loading independently. Failed library read → retry without overwriting. Tab to separate favorite toggle.
- **Responsive acceptance** — Grid → list. Pass if favorites, Recent and custom records survive navigation and selected look seeds import.

## 9 · Editor Presets

Evaluate effect on active image (W3). One transient preview on selection, no history on hover. Use existing bounds and merge behavior. Display Pending until applied.

- **Hierarchy** — Category   Favorites   Intensity [80%]. Secondary controls in scroll order — [Current photo · pending preview] → Natural Daylight   ★ → Recent · Custom · Save preset.
- **Persistent actions** — Cancel   Apply preset.
- **States and keyboard** — No selection → original edited view. Coalesce pending renders, fall back to existing preview on failure. Escape cancels without save. Enter on Apply commits once.
- **Responsive acceptance** — Bottom drawer leaves subject visible. Pass if cancel preserves previous edits and Apply can be undone in one step.

## 10 · Edit Recipe

Explain recipe as reusable numeric instructions (W11). Example is placeholder only. Use parser result, never treat placeholder as input. Merge retains unspecified values. Replace resets unspecified adjustments. Show current and proposed separately. On success remove Pending and announce applied.

- **Hierarchy** — Copy AI prompt   Import JSON. Secondary controls in scroll order — [Current photo · pending] → Paste adjustments or JSON → Exposure   current 0 → pending +0.4 → Merge specified values / Replace all adjustments → Copy adjustments   Export current.
- **Persistent actions** — Cancel   Apply recipe.
- **States and keyboard** — Empty input → format hint. Reading file → block Apply. Preserve invalid text, report first parser error and reveal no fake partial result. Textarea Enter inserts newline. Escape cancels.
- **Responsive acceptance** — Stack review under text. Pass if unknown, duplicate parsed key, malformed JSON or out-of-range value cannot mutate edits.

## 11 · Brand Kit

Maintain consistent identity and reusable palettes (W6). Hide logo-dependent settings until available. Preserve numeric weights. Clarify active vs default kit and template association.

- **Hierarchy** — Active kit ▾   New   Default. Secondary controls in scroll order — [Brand preview] → Identity · Palette HEX · Sample → Text watermark · Medium 500 / Semibold 600 / Bold 700 → Logo → Upload / Replace / Remove → Placement · Size · Opacity · Date stamp → Apply by default.
- **Persistent actions** — Close   Save Brand Kit.
- **States and keyboard** — No logo → upload. Preview busy during decode. Reject invalid file and keep existing asset. Keyboard HEX alternative to sampling. Confirm destructive profile changes.
- **Responsive acceptance** — Stack preview above grouped form. Pass if reload and workspace transfer reproduce palette, logo, position and defaults.

## 12 · Product Studio

Prepare a product image (W8). Select actual source, then template. Cover permits minimal branding, white square and optional border. Clean Detail suppresses ALL generated layers including logo/date. Keep lock, drag, rotation, opacity, typography, margin and readability warnings. Explain saved cleanup choices.

- **Hierarchy** — Product template ▾   Duplicate   Save template. Secondary controls in scroll order — [Square preview · guides] → Cover / Detail Clean / Portrait / Story → Canvas and placement · Center X/Y · Scale · Offsets → Cover → Brand / Product / Dimensions · Text layers → Brand Kit · Background cleanup OFF → Import JSON   Export JSON.
- **Persistent actions** — Close   Export template JPG.
- **States and keyboard** — No bitmap → choose photo first. Block output until ready. Invalid JSON preserves template. Missing kit → identify fallback. Keyboard offsets complement drag. Escape returns to trigger.
- **Responsive acceptance** — Collapse placement around preview, scroll controls only. Pass on open/closed tin proportions and clean export comparisons. Preserve physical marks.

## 13 · Single Export

Deliver one image (W14–17). Default 1080 retained pending approval. Compare source and output. Use schematic frame choices. Show matte or caption fields only for applicable styles. PNG ignores quality reduction. Share only if supported.

- **Hierarchy** — File name   Format ▾. Secondary controls in scroll order — [Layout preview · estimated] → Long edge 1080 / 2048 / Original / Custom → JPEG or WebP → Quality · Target file size → Layout → Exact / Matte / Story / Border → Brand Kit   Project backup ↗.
- **Persistent actions** — 720×1080 · estimate   Cancel   Share   Download.
- **States and keyboard** — Invalid size blocks action with limit. Preview pending clears stale estimate. Failed encode → preserve settings and retry smaller. Escape follows cancel semantics. Label estimates separately from actual bytes.
- **Responsive acceptance** — Max width 960, 55/45 split then vertical below 900. Collapse preview in short windows. Pass when Download stays reachable and correct dimensions match saved output.

## 14 · Multi-size ZIP

Produce several sizes from one edit (W15). Keep supported profiles, naming and compression. No selected sizes → choose one. Show computed dimensions per profile, warn on unmet target.

- **Hierarchy** — Profiles   Original resolution   Custom long edge. Secondary controls in scroll order — [Selected profile preview] → ☑ Original   ☑ Custom 1350 → File name tokens · Format · Target → Progress 1/2 → per-file results.
- **Persistent actions** — 2 outputs   Cancel   Export sizes as ZIP.
- **States and keyboard** — Announce progress and partial failures. Preserve successful files and allow manual reselection of failures. No assumed automatic retry. Space toggles profile, safe cancellation while busy.
- **Responsive acceptance** — Condense rows, persist count. Pass if selected outputs only, collision-safe names and cancellation match existing exporter.

## 15 · Batch Edit

Process repeated work (W18–19). Keep two columns. Select sources, method, values, output, applicable options, review, process, then results. Projects save editable records, no ZIP fields. ZIP JPEG quality fixed 92%. Product template controls size. Detail hides overrides. Explain session end and confirm Reset all.

- **Hierarchy** — Add photos   Choose saved projects. Secondary controls in scroll order — [Queue + selected preview] → Preset + Intensity or Recipe + Merge → Output → Editable projects / JPEG ZIP → ZIP → ordinary size + social frame OR product template → Cover → expand SKU fields · Reset photo fields → Smart file naming · Brand Kit · Review.
- **Persistent actions** — Count   Close   Create ZIP → Download ZIP.
- **States and keyboard** — No input → drop or pick files. During work lock queue, Stop after current photo. Show saved/encoded/failed counts and Review remaining photos. Keyboard disclosure per entry. No silent close while busy.
- **Responsive acceptance** — Stack queue over form. Pass duplicate filenames, middle deletion, new entry, canceled reset, template switches, retries and download pixels.

## 16 · Settings

Set defaults and protect work (W7). Group only existing preferences. Preserve current save timing, no fake global Save. Explain origin estimate differs from measured app data. Persistence reduces eviction risk but cannot prevent clearing. Explain archive scope before selection.

- **Hierarchy** — Editor & Export   Storage   Backup & Restore   Shortcuts ↗. Secondary controls in scroll order — Backdrop · Format · Quality → Origin estimate [used / quota] · app breakdown → Keep storage persistent → Workspace · Preserve / Replace · Reminder → Preset library backup · Project backup ↗.
- **Persistent actions** — Close   Active operation status.
- **States and keyboard** — Unknown quota → text fallback, never 0%. Loading storage should not block defaults. Denial → offer backup. Require explicit Replace confirmation. Restore result lists exclusions. Keyboard category anchors focus headings.
- **Responsive acceptance** — Replace left categories with top select. Pass if backup and conflict policy reachable without traversing unrelated controls.

## Layout comparisons

Each sketch shows persistent navigation and action regions with a scrolling middle. A is recommended. The [atlas](wireframes/README.md) includes the main A layouts.

| Area | A | B | Usability and discovery | Space and accessibility | Build cost / regression / upkeep |
|---|---|---|---|---|---|
| Editor | Labeled rail, fixed adaptive inspector, collapse | Top tool ribbon and draggable panel | A stable targets and simultaneous preview. B maximizes width but tools wrap | A logical Tab order. B needs keyboard resize, can obscure canvas | A medium/high/low. B high/high/high from viewport invalidation and preferences |
| Product | Toolbar launcher into existing dialog | Home launcher → source picker → same dialog | A one click on current project. B earlier discovery but ambiguous without photo | A returns focus to known trigger. B handles two cancel paths | A low/medium/low. B medium/high/medium for deferred import intent |
| Export | Two columns with pinned footer | Single scrolling form with pinned summary | A simultaneous layout review. B simpler flow on narrow windows | A explicit DOM order, B less horizontal load but extra scrolling | A medium/high/medium. B low/medium/low. Use B under 900 |
| Settings | Categorized modal | Standalone page | A preserves invoking context. B deep links but extra navigation | A requires focus restoration. B more space for storage tables | A medium/medium/low. B high/high/medium from routes and dirty-state handling |
