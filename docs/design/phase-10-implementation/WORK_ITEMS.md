# Work items

Acceptance criteria from [10A](../phase-10a/07_PRIORITIZED_BACKLOG.md). Results refer to the automated portions of each gate. See [observations](UX_RESOLUTION_MATRIX.md) for subjective assessment.

| ID | Gate | Checkpoint | Status | Verification | Limitation |
|---|---|---|---|---|---|
|W1|One primary at all five widths|638e1b2|IMPLEMENTED|Pass (shell), One action, capped search|Owner preference|
|W2|No truncated values at 150% equivalent|638e1b2|IMPLEMENTED|Partial (shell and production viewport checks), Controls and focus|Native zoom pending|
|W3|Cancel leaves bytes and history intact|3764fe0|IMPLEMENTED|Pass (shell,recipes), Drawer and cancellation|Partial coverage at high zoom|
|W4|Clearing filter restores list|638e1b2|IMPLEMENTED|Pass (trash-history), 50 cards and filters|No new sorting|
|W5|Cancel preserves originals and descendants|638e1b2|IMPLEMENTED|Pass (trash-history), Guarded destructive actions|No automatic retention|
|W6|500/600/700 round-trip, logo optional|c578926|IMPLEMENTED|Pass (brand,shell), Numeric weights|Hardware proof pending|
|W7|Unknown quota has fallback, restore defaults Preserve|c578926|IMPLEMENTED|Pass (features,workspace), Categories|Native persistence varies|
|W8|One activation with loaded photo, no duplicate editor|b68bed1|IMPLEMENTED|Pass (shell,advanced), Direct tools|Completed rail migration in D|
|W9|1:1 and pan survive collapse|b68bed1|IMPLEMENTED|Pass (native,editor), Stable canvas|No panel resize|
|W10|Snapshot survives reload, session undo correctly scoped|b68bed1|IMPLEMENTED|Pass (trash-history), Direct history|Session Undo remains temporary|
|W11|Malformed JSON cannot apply|3764fe0|IMPLEMENTED|Pass (recipes,shell), Validation and preview|Clipboard permissions|
|W12|Same editing values and output|3764fe0|IMPLEMENTED|Pass (advanced,color), Tool relocation|Sharpening still follows Color bypass|
|W13|Radial hides paint and preserves strokes on switch|3764fe0|IMPLEMENTED|Pass (brush,shell), Context controls|Manual stroke access pending|
|W14|Download visible at 720 and 480 high|905ba8b|IMPLEMENTED|Pass (shell), Responsive footer|Narrow preview height|
|W15|ZIP profile changes never start single download|905ba8b|IMPLEMENTED|Pass (profiles), Distinct modes|Shared filename state|
|W16|1600×2400 shows 720×1080 at 1080|905ba8b|IMPLEMENTED|Pass (shell), Dimension warning|Initial 1080 unchanged|
|W17|Accessible labels and same frame IDs|905ba8b|IMPLEMENTED|Pass (features), Grouped ratio guides|Three schematics only|
|W18|Filtering preserves preset and entry keys|905ba8b|IMPLEMENTED|Pass (batch), Filter and strength|One active preview|
|W19|Duplicate names, switch and retry retain fields|905ba8b|IMPLEMENTED|Pass (batch-variants), Review and mode switches|Fixed ZIP quality|
|W20|Escape and Close return focus except during protected work|638e1b2|IMPLEMENTED|Pass (shell and 10G production probe), Modal focus|Native OS focus pending|
