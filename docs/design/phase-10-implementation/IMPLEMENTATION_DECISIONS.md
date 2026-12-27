# Implementation decisions

## 10B

- Keep React state in Prototype and HomeView. Normal import, presets, file drop and paste use the existing prepare/save path. The Product Studio shortcut attaches an ephemeral launch intent only to its own file selection. Clear pending intent on cancel, replacement or change. Editor reads the initial flag for its keyed session and waits for its existing bitmap. No second import or new persistent flag.
- Keep native dialogs. One layout-effect hook closes them before detachment, allowing the browser to restore the trigger. When the Home shortcut has replaced the entire page, use Back to Home as the fallback. Batch cancellation stays in Batch.
- Keep Home limited to six recent projects. Scope Select all to displayed cards. Expose all organization filters in Projects, clear selection when scope changes and clear search at the Trash boundary. Keep the sample launch separate from project counts.
- Empty Trash compares the confirmed list against current deleted IDs, generation and revision in the existing transaction before deleting anything. Settings collects its own confirmation snapshot. No database version, edit, archive or original data format change.
- Use an additional scoped style sheet after responsive.css. Preserve existing fonts and canvas drawing metrics. Keep native storage dialogs and local processing. No new dependencies or services.
- vercel.json excludes only feat/phase-10-uiux-refinement in addition to existing rules. No change to production settings. No deployment requested.

## Cumulative decision record

| Decision | Applied | Limits and rationale |
|---|---|---|
|D1|Home, Projects, Trash, Presets, one primary import and Batch edit|Keep one shared shell. Home Select all only selects visible cards.|
|D2|Direct Product Studio on Home and both editor rails|Transient import intent and the same bitmap. Home shortcut returns focus to Back to Home after launch.|
|D3|Single Editor, Detail, Retouch, Masking and Light curve link|Numeric gestures use existing transactions. Sharpening remains part of Color bypass. No persisted panel resizing.|
|D4|Home library, modal side drawer or bottom sheet over inspector, Edit Recipe, consistent Trash|Native modal semantics protect the editor during preview. Active selection previews on the canvas. Library uses one bundled sample.|
|D5|Categorized Settings and grouped Brand Kit|Reused Help for shortcuts. No empty About or General category.|
|D6|Single photo, Multi-size ZIP, separate project backup disclosure, 1080 initial edge|Preserve file behavior and avoid silently selecting full resolution. Shared filename state and actual ZIP pattern explained in UI.|
|D7|Local Plus Jakarta Sans, navy and cream, larger controls, named weight options|No change to exported typeface. Poppins, alternative defaults and final visual acceptance require owner decisions.|

Scope decisions made during implementation include safe snapshot matching for bulk deletion, suppressing stale thumbnail-only recovery drafts, six-item Home selection, a two-row navigation fallback at 320 px, and CSS ratio guides for W17. These use existing identities, storage and rendering algorithms. The known cross-tab recovery draft ownership limitation remains deferred. No remote samples, analytics, network AI, external processing or new dependencies.
