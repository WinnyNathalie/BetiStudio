# UX resolutions

See [audit](../phase-10a/01_CURRENT_STATE_AUDIT.md) and [work items](WORK_ITEMS.md). Script names omit check- and the extension. Component evidence describes inspected implementation, not a manual acceptance result.

| ID | Classification | Item | Phase | Outcome | Evidence and limits |
|---|---|---|---|---|---|
| UX-01 | Preference |W1|10B|REQUIRES OWNER VALIDATION|Home 1920 and 2560 captures. Small libraries retain open space.|
| UX-02 | Partial |W1|10B|REQUIRES OWNER VALIDATION|Search capped at 420 px. Placeholder shortens at 320.|
| UX-03 | Confirmed |W1|10B|RESOLVED|shell checks one Edit photo. Drop and paste retained.|
| UX-04 | Partial |W2|10B|PARTIALLY RESOLVED|Larger labels in studio.css. Compact captions remain.|
| UX-05 | Preference |W1|10B|REQUIRES OWNER VALIDATION|One navy launch action. Confirm emphasis in use.|
| UX-06 | Partial |W3|10D|PARTIALLY RESOLVED|Drawer uses active image. Library uses one local sample.|
| UX-07 | Confirmed |W4|10B|PARTIALLY RESOLVED|Home quick launch and Projects organization differ. Card language shared.|
| UX-08 | Partial |W4|10B|RESOLVED|shell checks recovery from empty search and favorites. Folder guidance reviewed in code.|
| UX-09 | Confirmed |W5|10B|RESOLVED|Trash copy unified in Prototype and Settings. Internal names unchanged.|
| UX-10 | Partial |W5|10B|PARTIALLY RESOLVED|shell verifies Trash has no import. Install prompt depends on browser.|
| UX-11 | Preference |W3|10D|REQUIRES OWNER VALIDATION|Drawer uses inspector area. Owner to assess library density.|
| UX-12 | Partial |W6|10F|PARTIALLY RESOLVED|Brand Kit groups identity, typography, logo and defaults. Long palettes scroll.|
| UX-13 | Confirmed |W6|10F|RESOLVED|shell round-trips named 500, 600 and 700 weights.|
| UX-14 | Validate |W7|10F|REQUIRES OWNER VALIDATION|Offline readiness retained. Check install on actual device.|
| UX-15 | Confirmed |W7|10F|RESOLVED|Settings has four categories and separate scrolling. See storage and backups captures.|
| UX-16 | Validate |W7|10F|REQUIRES OWNER VALIDATION|Narrow Settings grid inspected. Confirm on target display.|
| UX-17 | Confirmed |W7|10F|PARTIALLY RESOLVED|Storage separates measured records and origin estimates. No misleading capacity bar.|
| UX-18 | Partial |W7|10F|RESOLVED|shell tests denial. Storage explains eviction and backups.|
| UX-19 | Overlap |W7|10F|RESOLVED|Same categories as UX-15. No empty sections.|
| UX-20 | Confirmed |W8|10C|RESOLVED|shell opens Studio from Home and Editor and checks project count.|
| UX-21 | Confirmed |W8|10D|RESOLVED|advanced reaches Detail, Retouch and Masking directly.|
| UX-22 | Preference |W9|10C|REQUIRES OWNER VALIDATION|320 px retained at 1280. Owner to assess reading comfort.|
| UX-23 | Partial |W2|10C|PARTIALLY RESOLVED|Numeric fields and primary labels enlarged. Other tools retain compact labels.|
| UX-24 | Validate |W9|10C|REQUIRES OWNER VALIDATION|Histogram heading and separator updated. Owner to evaluate graph contrast.|
| UX-25 | Partial |W2|10C|REQUIRES OWNER VALIDATION|Zoom actions retained with target styling. Native verifies scale, physical comfort pending.|
| UX-26 | Partial |W10|10C|PARTIALLY RESOLVED|Reset separated by spacing and danger styling. Still accessible in footer with Undo.|
| UX-27 | Validate |W11|10D|REQUIRES OWNER VALIDATION|Edit Recipe named explicitly. Assess first-use comprehension.|
| UX-28 | Confirmed |W10|10C|RESOLVED|trash-history opens History and Versions directly.|
| UX-29 | Confirmed |W12|10C|RESOLVED|shell exercises sharpening under Detail with Undo and Redo.|
| UX-30 | Preference |W12|10C|REQUIRES OWNER VALIDATION|Temperature and tint cues added. Evaluate across browser slider implementations.|
| UX-31 | Overlap |W8|10D|RESOLVED|Disclosure retired. Selective transfer remains separately labeled.|
| UX-32 | Not reproduced |W12|10D|NOT A DEFECT|Original Crop-only diagnosis not reproduced. Retouch now has its own rail entry.|
| UX-33 | Partial |W2|10D|PARTIALLY RESOLVED|Shared controls normalized. Specialized controls retain compact layouts.|
| UX-34 | Confirmed |W13|10D|RESOLVED|Masking rail label covers brush, gradients and ranges.|
| UX-35 | Partial |W13|10D|PARTIALLY RESOLVED|shell verifies radial excludes Erase. brush checks painting. Gradient placement still uses Paint label.|
| UX-36 | Confirmed |W3|10D|PARTIALLY RESOLVED|Drawer leaves canvas visible. Bottom sheet and zoom can partially obscure it.|
| UX-37 | Preference |W3|10D|REQUIRES OWNER VALIDATION|shell compares canvas pixels. Preview size on physical devices pending.|
| UX-38 | Partial |W11|10D|RESOLVED|Drawer distinguishes preview, revert and apply. Recipe text survives revert.|
| UX-39 | Validate |W11|10D|REQUIRES OWNER VALIDATION|recipes exercises parser errors. Feedback clarity needs owner validation.|
| UX-40 | Partial |W14|10E|RESOLVED|Seven export viewport checks. Responsive preview and independently scrolling settings.|
| UX-41 | Partial |W14|10E|PARTIALLY RESOLVED|Preview enlarged on desktop. Narrow layout limits preview height.|
| UX-42 | Confirmed |W14|10E|RESOLVED|shell checks Download fully visible through 853 x 480 and 375 x 812.|
| UX-43 | Confirmed |W15|10E|RESOLVED|profiles switches modes, cancels ZIP and retries. No single Download in ZIP.|
| UX-44 | Confirmed |W16|10E|PARTIALLY RESOLVED|Explicit downscale warning. Initial edge remains 1080 by decision.|
| UX-45 | Partial |W16|10E|RESOLVED|shell and features check dimensions in persistent status. Size is an estimate.|
| UX-46 | Confirmed |W15|10E|PARTIALLY RESOLVED|Backup in its own disclosure. Still accessed from Export or project cards.|
| UX-47 | Confirmed |W17|10E|PARTIALLY RESOLVED|Three schematic social ratios. No rendered gallery for every frame.|
| UX-48 | Overlap |W17|10E|RESOLVED|Export groups portrait, square, stories and borders. IDs retained.|
| UX-49 | Partial |W18|10E|PARTIALLY RESOLVED|Batch retains active preview. No per-preset render grid to limit resource use.|
| UX-50 | Partial |W18|10E|PARTIALLY RESOLVED|Saved project selector near Add photos. Still collapsible. See batch.|
| UX-51 | Confirmed |W18|10E|RESOLVED|Batch includes numeric strength and linked slider.|
| UX-52 | Confirmed |W19|10E|RESOLVED|batch-variants exercises ZIP-only fields and mode changes.|
| UX-53 | Partial |W19|10E|PARTIALLY RESOLVED|Review line distinguishes editable copies and JPEG ZIP. Owner comprehension pending.|
| UX-54 | Validate |W18|10E|REQUIRES OWNER VALIDATION|Search shortens list. Selected item remains available. Test large real library.|
| UX-55 | Confirmed |W18|10E|RESOLVED|Batch filters on name or category using existing IDs.|
