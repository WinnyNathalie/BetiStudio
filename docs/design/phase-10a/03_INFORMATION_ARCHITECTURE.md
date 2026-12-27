# Navigation and information architecture

## As shipped

```
Prototype
  Home / Projects / Trash    (shared header, search, list)
  Import photo • Batch edit • Restore .beti
  Presets / Brand Kit / Settings / Help    (dialogs)
  #project=id → Editor
    Light • Color (Basic, HSL, Tone Curve, Grading, Effects) • Crop • Brush
    Presets • Recipe
    Inspector → More studio tools
      Inspect color • Heal spot • Clone stamp • Selective copy / paste
      History & Snapshots • Checkpoints • Product Studio • Denoise / LUT…
    Export → Project backup / Single / Target size & multi-size ZIP
```

## Proposed map

```
[Edit photo]                                  Global action in library
Home   Projects (+ Trash)   Presets          Destinations
Batch edit   Brand Kit                        Named task shortcuts
Help   Offline status   Settings              Utilities
Editor
  Back / project / save • Undo Redo History • Compare Split • Product Studio • Export
  Light    basic tones → Curves (RGB and channels)
  Color    WB, Inspect, intensity → HSL, Grading, LUT, link to Curves
  Detail   Sharpening → Noise, Texture, Clarity, Effects
  Crop     Frame, Orientation → Perspective and lens
  Retouch  Heal, Clone
  Masking  Brush, Linear, Radial, Color and Luminance
  Presets  Current image preview, intensity, save
  Edit Recipe   Paste / import, mode, review, apply
  View     Fit, 1:1, zoom, pan, fullscreen
  Edit menu   Copy, selective transfer, reset, project backup
  History     Session, snapshots, checkpoints
  Product Studio   Templates, placement, fields, branding, cleanup → JPEG
  Export     Single / Multiple → compression, naming, delivery
```

[Old → new per capability](02_FEATURE_INVENTORY.md). Keep Trash labeled under Projects with visible count/link from library, even when filters yield no matches. Preserve restore access when there are no projects. A less conspicuous Trash may slow recovery, so test first-click restore. Scope search to projects with a visible way to enter the list from Home. Batch gets a named launcher because it starts with many sources. A persistent independent queue page would imply resumability. Presets needs browsing space but management moves must retain Import photo with look. Kit is a reusable utility, not a step required before editing. Settings keeps context and links back to the existing shortcut editor.

Use one Product Studio dialog surfaced directly in the Editor. Optional Home shortcut opens a file picker then that same studio only after decode. Cancel or failed import clears pending intent. A standalone page would split project session ownership. No parallel social layout or product rendering path. The rail stays short enough for task selection. Below desktop widths retain labeled Product Studio in a visible second row, with horizontal scroll for secondary tools and focus auto-reveal.

## Trade-offs

| Criterion | A · inline advanced disclosures | B · Basic / Advanced switch |
|---|---|---|
| Discovery and learning | Names visible in context, learn one tool at a time | Less initial noise, users must know when to switch |
| Complexity and maintenance | One group map and disclosure state | Two visibility sets, more focus and shortcut permutations |
| Access and keyboard | Native summary + Enter/Space, more tab stops | Need mode announcement and focus recovery |
| Preservation | Keep active editor and dirty values mounted | Hidden edits need persistent indicators and migration of focus |
| Main risk | Long lists if all expanded | Important tools invisible in Basic |

Choose A. Show a modified dot plus accessible text on collapsed sections, retain expanded state within the session, reveal target on shortcut. Closing a section never toggles bypass. Put Curves once in Light because tonal shaping spans channels. Color links to that same control, no duplicate curve history. Detail has sufficient scope with sharpening, denoise, texture and clarity. Relocating controls must preserve original bypass semantics even when a visual group differs. Keep labels for existing groups and explain cross-group effects. Do not silently reinterpret Reset group.
