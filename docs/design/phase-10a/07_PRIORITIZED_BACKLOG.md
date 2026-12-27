# Prioritized backlog

Read each ID with its evidence row in [audit](01_CURRENT_STATE_AUDIT.md) and the matching component and regression contract in [plan](09_REGRESSION_AND_ACCEPTANCE_PLAN.md). Sequence field gives priority, relative complexity S/M/L, Phase 10 letter and regression risk. Must protects access or safety, Should removes recurring friction, Could is optional.

| ID | Evidence | Screen • friction and impact | Proposal | Alternative | Sequence | Depends | Acceptance |
|---|---|---|---|---|---|---|---|
| W1 | UX-01, UX-02, UX-03, UX-05 | Home • duplicated imports and wide search dilute launch | One Edit photo, secondary Batch, cap search at 420, retain drop and paste | Keep tile only on empty state | Should S B Low | shell | One primary at all five widths |
| W2 | UX-04, UX-23, UX-25, UX-33 | Shared • small labels impede reading | 13–14 px labels, ≥36 targets and focus ring | Global scaling loses canvas | Must M B Medium | tokens | No truncated values at 150% equivalent |
| W3 | UX-06, UX-11, UX-36, UX-37 | Presets • modal hides active photo | Library destination + editor drawer using one selection model | Wider modal still covers subject | Should L D High | W2,W9 | Cancel leaves bytes and history intact |
| W4 | UX-07, UX-08 | Projects • launch controls compete with filters | Folder and tag context plus scoped empty guidance | Dedicated pages per folder multiply paths | Should M B Medium | W1 | Clearing filter restores list |
| W5 | UX-09, UX-10 | Trash • ambiguous delete language | Trash everywhere, restore first and confirm permanent action with count | Recycle Bin consistent but longer | Must M B High | W4 | Cancel preserves originals and descendants |
| W6 | UX-12, UX-13 | Brand • weights and logo placement hard to scan | Sectioned form + fixed preview, named weights | Separate page adds navigation | Should M F Medium | W2 | 500/600/700 round-trip, logo optional |
| W7 | UX-14, UX-15, UX-16, UX-17, UX-18, UX-19 | Settings • long page obscures backup and capacity | Categorized dialog and labeled quota bar | Dedicated route risks leaving dirty editor | Should M F High | W2 | Unknown quota has fallback, restore defaults Preserve |
| W8 | UX-20, UX-21, UX-31 | Editor • More hides business tools | Labeled Product Studio entry, named rail groups, remove generic disclosure after mapping | Home-only shortcut strands active edit | Must M C High | W2 | One activation with loaded photo, no duplicate editor |
| W9 | UX-22, UX-24 | Editor • vertical scroll hides lower controls | Adaptive inspector, collapsible scope, keep Fit visible | Resizable persisted width adds state | Should M C High | W2 | 1:1 and pan survive collapse |
| W10 | UX-26, UX-28 | Editor • recovery and history decisions hard to locate | Visible History and separated Reset all, retain draft warning | Single history stack loses lifespan distinctions | Must M C High | W8 | Snapshot survives reload, session undo correctly scoped |
| W11 | UX-27, UX-38, UX-39 | Recipe • uncertain pending changes | Explain recipe, mode and current → pending summary | Wizard slows repeat paste | Should M D Medium | W9 | Malformed JSON cannot apply |
| W12 | UX-29, UX-30, UX-32 | Tools • misplaced sharpening and hidden sampling | Detail, Retouch and linked Curves with unchanged bypass groups | Duplicate controls diverge | Must L D High | W8,W9 | Same editing values and output |
| W13 | UX-34, UX-35 | Masking • Brush hides selection methods | Explicit mask list and conditional controls | Rename only leaves ambiguous controls | Must M D High | W9 | Radial hides paint and preserves strokes on switch |
| W14 | UX-40, UX-41, UX-42 | Export • small preview and buried Download | Two panes and persistent action bar | Stack preview on short widths only | Must M E High | W2,W9 | Download visible at 720 and 480 high |
| W15 | UX-43, UX-46 | Export • mixed file intents | Single and Multiple, separate backup link | Three equal tabs obscure output | Must M E High | W14 | ZIP profile changes never start single download |
| W16 | UX-44, UX-45 | Export • unnoticed downsize | Dimensions and downscale note by action, preserve default pending decision | Original by default increases resource use | Must S E High | W14 | 1600×2400 shows 720×1080 at 1080 |
| W17 | UX-47, UX-48 | Social frames • options hard to compare | Group small schematic ratios and borders | Actual full renders per option waste memory | Could S E Low | W14 | Accessible labels and same frame IDs |
| W18 | UX-49, UX-50, UX-51, UX-54, UX-55 | Batch • text list and hidden project source | Show Files and Projects, filter presets, add linked numeric intensity | Large gallery with repeated decode | Should M E Medium | W3 | Filtering preserves preset and entry keys |
| W19 | UX-52, UX-53 | Batch • output choices conceal fields | Explain editable copies vs ZIP, show conditional review with variant count | Forced wizard blocks switching | Must L E High | W15,W18 | Duplicate names, switch and retry retain fields |
| W20 | Additional focus probe | Dialogs • Escape lost invoking focus in Product | Shared focus-return rule and fallback anchor | Allow browser fallback loses place | Must S B Medium | W2 | Escape and Close return focus except during protected work |

## Defer or reject as stated

UX-01/05 do not fill space with metrics or enlarge headings without testing. UX-06 no remote image library. UX-11/22/40 no blanket width increase. UX-14 retain offline readiness, relocate install conditionally. UX-16 validate misalignment before restyling. UX-24/25 retain histogram and 1:1. UX-30 test optional gradient with labels. UX-32 reject Crop-only diagnosis. UX-35 retain existing branching. UX-39 do not accept unsupported values silently. UX-44 defer default change. UX-49 avoid many live renders. UX-54 measure library size before virtualization. UX-19/31/48 folded into W7/8/17. No feature removal proposed.
