# Practical workflow review

Use a fresh profile and the sample landscape or generated products. Evidence refers to the executable check scripts in [regression results](REGRESSION_RESULTS.md). Observations combine direct UI runs and lower-level output assertions. The [owner sheet](OWNER_UAT_CHECKLIST.md) remains blank.

| Path | Actions | Expected | Observed in automation | Evidence | Manual check |
|---|---|---|---|---|---|
| A Home → Edit photo | Open, adjust exposure and crop, reload, reopen and export | Values and settled image persist | Name, crop and exposure restored, sampled output matches | editor, feedback | Daily photo and Android picker |
| B Editor → Presets | Switch three looks, revert, Escape. Apply saved custom look separately | Preview leaves no undo entry. Apply edits once | Canvas returns to original and Undo stays disabled before apply. Saved preset restored values | shell, color, recipes | Assess color on real display |
| C Product Studio → Cover | Choose square template, product and dimensions. Check text warning and export | Correct SKU and proportions | Five Cover exports, wrong-name and wrong-size references rejected | product, visual, batch-variants | Actual tin shape, highlights and branding |
| D Product Studio → Detail | Use clean template and duplicate. Export single and batch | No cover text or unwanted marks | Two JPEGs and ten ZIP entries matched clean references | batch-variants | Owner judgment on white background and shadows |
| E Home → Batch edit | Add photos, switch output, remove middle, duplicate names, retry errors | Stable per-photo inputs and archive contents | Explicit blanks and inherited values survived switches, retry and removal | batch, batch-variants | Full ten-color catalog |
| F Editor → Edit Recipe | Enter text, try invalid JSON, compare modes, apply | Invalid input cannot commit | Recipe and preset round trips passed. Preview revert retained raw text with Compare active | recipes, shell | Paste independent recommendation |
| G Masking | Paint, erase, add gradient and sample range, toggle and reload | Geometry and values survive | Brush, gradients, overlay, PNG and color-range assertions passed | brush, advanced, shell | Hand tracing and luminance edge |
| H Retouch | Inspect, choose source and destination for Clone and Heal, restore copy | Retouch operations preserved | Advanced edit survived restore and matched decoded PNG | advanced | Check edge coincidence at other zooms |
| I Reopen project | Simulate quota, change metadata elsewhere, restore draft and reload | No stale edits or missing metadata | Revision, quota and legacy cases passed including thumbnail-only update | recovery-metadata, tabs | Actual OS interruption |
| J Settings → Backup and restore | Export, inspect and restore workspace, test policies. Restore .beti separately | Conflicts respected and data validated | Archive, rollback, corruption and separate project copy passed | integrity, workspace, backup, migration | Restore onto a second real device |
