# Phase 09D editing review

The [audit matrix](../FEATURE_MATRIX.md) records per-feature decisions. Existing history stores pre-action edit states. Jump now aligns redo labels with the actual transition and the list describes the state reached. Advanced ranges use the existing transaction lifecycle. Snapshots, project and workspace restore use the validated edit codec. No schema migration. Duplicating a project copies its current edit into a new parent, not its child history.

More studio tools exposes rendered RGB and HEX plus source-first heal and clone stamps. Click a source, then one or more targets. Drag to pan. Coordinates are normalized to the transformed output box at placement. Subsequent crop or rotation changes reframe the input under existing stamps, so finish geometry first. Clean preview sampling excludes comparison, clipping, cursor and mask overlays. Range masks evaluate the incoming pixels at their position in mask order. Color sampling should be performed with the desired earlier masks enabled. Brush and gradient models remain compatible.

Color → Tone Curve → Custom curve points adds independent master and RGB mappings after the legacy adjustments and before denoise. The same ordered transform runs on worker and direct paths. Range and curve fields are optional, with numeric bounds, ordered endpoints and duplicate ID checks. Older builds may reject edits containing the new fields. Standard recipes still describe the established numeric controls.

Automated coverage exercises meaningful interactions and exact full PNG restore. Not every control permutation was replayed on every device. In particular, test manual retouch precision after pan and resize, mask naming, endpoint drags, history branching and snapshot rename/delete during independent review.
