# Implementation decisions

## 10B

- Keep React state in Prototype and HomeView. Normal import, presets, file drop and paste use the existing prepare/save path. The Product Studio shortcut attaches an ephemeral launch intent only to its own file selection. Clear pending intent on cancel, replacement or change. Editor reads the initial flag for its keyed session and waits for its existing bitmap. No second import or new persistent flag.
- Keep native dialogs. One layout-effect hook closes them before detachment, allowing the browser to restore the trigger. When the Home shortcut has replaced the entire page, use Back to Home as the fallback. Batch cancellation stays in Batch.
- Keep Home limited to six recent projects. Scope Select all to displayed cards. Expose all organization filters in Projects, clear selection when scope changes and clear search at the Trash boundary. Keep the sample launch separate from project counts.
- Empty Trash compares the confirmed list against current deleted IDs, generation and revision in the existing transaction before deleting anything. Settings collects its own confirmation snapshot. No database version, edit, archive or original data format change.
- Use an additional scoped style sheet after responsive.css. Preserve existing fonts and canvas drawing metrics. Keep native storage dialogs and local processing. No new dependencies or services.
- vercel.json excludes only feat/phase-10-uiux-refinement in addition to existing rules. No change to production settings. No deployment requested.
