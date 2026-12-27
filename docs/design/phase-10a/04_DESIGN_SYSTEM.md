# Design system proposal · no runtime changes

## Audit

prototype-entry.tsx loads local Plus Jakarta Sans Variable (@fontsource-variable, package declares OFL-1.1), design.css then responsive.css. No installed Poppins package or reviewed Poppins license in this base. Keep current font for UI and exports. Require separate asset, license, metrics, offline and JPEG review before any product-only substitution.

design.css defines --ink #16263a, --muted #365478, --navy #243b55, --line rgba(36,59,85,.16), --surface translucent cream over #e2ddd4, .stage #b9bab9. Global focus-visible and reduced motion rules already exist. Repeated .stage and mobile overrides, component sheets advanced.css, batch.css, brush.css, looks.css and phase03.css combine with inline spacing in Editor, 12 px inline text in ExportDialog, native select/range/checkbox and browser prompts. Generic export dialog rules reach other forms. Avoid changing shared selectors globally. Reuse IconButton, existing button classes and native dialog/form semantics. Scope new variants per screen. Current disabled opacity .52 and faint separators need contextual contrast checks.

## Proposed semantic values

Calculated sRGB relative luminance ratios for opaque swatches only, (lighter + .05)/(darker + .05). Recheck composited cards, images and states. Use 4.5:1 normal text, 3:1 large text and essential UI boundaries as design targets. No compliance claim.

| Token | Value | Contrast |
|---|---|---|
| app | #e2ddd4 | Decorative or backdrop |
| surface | #f4f1ec | Decorative or backdrop |
| elevated | #ffffff | Decorative or backdrop |
| secondary | #eae5dc | Decorative or backdrop |
| canvas | #b9bab9 | Decorative or backdrop |
| action | #243b55 | 11.46 vs #ffffff |
| hover | #304c6a | 8.87 vs #ffffff |
| pressed | #16263a | 15.30 vs #ffffff |
| text | #16263a | 13.58 vs #f4f1ec |
| secondary-text | #365478 | 6.91 vs #f4f1ec |
| muted | #535f6c | 5.79 vs #f4f1ec |
| boundary | #728090 | 3.58 vs #f4f1ec |
| focus | #155ca0 | 6.07 vs #f4f1ec |
| success | #236045 | 6.59 vs #f4f1ec |
| warning | #784807 | 6.83 vs #f4f1ec |
| error | #962e35 | 6.81 vs #f4f1ec |
| disabled-bg | #e1dfdb | Decorative or backdrop |
| disabled-text | #5c6470 | 4.49 vs #e1dfdb |
| selection | #d7e5f2 | 11.93 vs #16263a |
| mask | #ff3961 | Decorative or backdrop |

Keep line for decorative dividers. Use boundary for essential affordances. Overlay includes contrasting outline and visibility control since any single color can disappear on a photo. Preserve chosen canvas preference.

Type sizes / line height / weight in CSS px except weight. Page 26/34/700, section 18/26/700, panel 16/22/700, body 14/21/500, labels 13/20/600, numeric 14/20/600 tabular, captions 12/18/500, help 13/20/500, tooltip 12/18/600. Let labels wrap and scale with rem. Use spacing 4 icon gap, 8 related controls, 12 rows, 16 panel edge, 20 cards, 24 groups, 32 sections, 40 wide page inset. Border 1 px, radii 6 inputs / 8 buttons / 12 dialogs. Popover shadow 0 4px 12px #16263a24, dialog 0 12px 32px #16263a33. No elevation on ordinary rows. Lucide 16 inline, 20 toolbar, 24 touch, stroke 2 centered, aria-hidden when decorative.

## Component contract

All rows inherit these states. Default surface with text and boundary. Hover secondary fill or action-hover, no layout shift. Focus-visible 2 px focus outline with 2 px offset and white inner keyline on dark. Pressed primary uses pressed, other controls selection tint. Persistent selection adds check or bar and semantic pressed/checked/current state. Disabled uses disabled pair, native disabled or explained aria-disabled with handlers blocked. Busy keeps footprint, labels the action, aria-busy and prevents duplicates. Error preserves input with adjacent linked message and recovery. Static indicators have no interactive states. Pointer targets ≥36 desktop, 44 coarse, with space between. Tab reaches actions in visual order. Enter submits intended action only, Space operates buttons. Escape cancels top layer unless explicitly busy. No focus behind modal. Reduced motion disables animated transitions and shimmer. Announce results politely, urgent failures via alert.

| Component | Purpose, anatomy and variants | Keyboard and semantics | Avoid |
|---|---|---|---|
|Primary|Single next step, navy verb ± icon|Button, Enter/Space|Two competing primaries|
|Secondary|Alternate verb, outlined or compact|Button|Equal weight to primary|
|Tertiary|Quiet link or text button|Link navigates, button acts|Color-only action|
|Destructive|Delete, error ink or filled final confirm|Explicit object/count|Default Enter on delete|
|Icon button|Frequent compact action, glyph + hint|Accessible name and shortcut|Icon-only unfamiliar tasks|
|Text input|Label, input or textarea, hint|Described error, normal editing keys|Placeholder-only label|
|Numeric input|Value, unit, optional steps|Arrows, Enter commit, Escape revert|Commit partial minus|
|Select|Label, current choice, grouped options|Native select/typeahead|Long unlabeled index|
|Checkbox|Independent setting, label and note|Space, mixed if supported|Exclusive choices|
|Radio group|One mode, legend and consequences|Arrow choice, single tab stop|Implicit toggling|
|Segmented|2–4 compact exclusive options|Native radios with visible names|Clipped long labels|
|Slider|Range, value and reset|Native arrows, Home/End|Drag only|
|Color slider|Range plus optional endpoint gradient|Name both endpoints|Hue as sole cue|
|Swatch|Color chip, HEX, selected indicator|Named button/radio|Invisible white edge|
|Tabs|Peer views and linked panels|Arrow focus, Enter activates costly content|Tabs for submission|
|Accordion|Title, modified count, body|Summary or expanded button|Losing pending state|
|Tooltip|Short description / shortcut|Hover or focus, dismiss Escape|Errors only on hover|
|Dialog|Title, close, scroll body, footer|Label, focus trap and restore|Nested modal chains|
|Drawer|Inspector or temporary sheet|Region on desktop, modal rules if blocking|Blocking comparison on desktop|
|Context menu|Row trigger and action list|Disclosure + Tab, Escape returns|Right-click only|
|Empty state|Reason and reversible next action|Heading and real button|Blank list|
|Project card|Thumbnail, name, updated, sibling actions|Open and menu separate|Nested buttons|
|Preset card|Preview, name, favorite, active state|Select separate from Apply|Auto-commit on focus|
|Template card|Ratio diagram, title, Clean badge|Named choice with dimensions|Implying automatic generation|
|Progress|Count, operation and cancel|Progress element + milestone status|Fake percentage|
|Toast|Transient success / informational|Polite, no focus steal|Only record of failure|
|Inline error|Reason + corrective action|aria-invalid and describedby|Discarding input|
|Confirmation|Scope, effect, cancel and named action|Initial focus safe cancel|Vague OK|
|Sticky footer|Summary, Cancel and action|Last in DOM, scroll-padding|Covering final field|
|Loading|Spinner and operation label|Busy region, cancel if supported|Blocking unrelated UI|
|Skeleton|Static thumbnail placeholder|Hidden from AT, parent status|Flashing or shifting canvas|

## Adjustment row

Label + optional help and neutral marker, right-aligned editable number with unit and individual reset above full-width native range. Read min/max, neutral, precision and step from existing control and bounds, including exposure −3…+3 EV decimals, signed −100…100 where defined, grain/sharpening 0…100. Mark actual neutral rather than midpoint for asymmetric, percentage, hue or non-linear controls. Keep existing mappings. Indicate warm/cool and green/magenta in words. Support transient blank or minus, normalize locale decimal on valid UI commit, reject invalid values with bounds, preserve parser grammar. Focused arrows follow existing step, Escape restores start. Begin/change/end one undo transaction per gesture including keyboard repeat. Reset only this value. Distinguish unavailable controls from bypassed stored values with a labeled indicator. Do not reset on collapse, bypass or resize. Keep bypass and export semantics unchanged.
