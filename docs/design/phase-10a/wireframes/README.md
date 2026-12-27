# Design prototypes · Phase 10A

[Standalone visual atlas](index.html) for offline viewing. Low-fidelity layouts. Top and bottom stay visible. Middle scrolls independently. On desktop the tool names in the navigation line form a left rail in the Editor. Controls at right scroll without moving the canvas. Only the active conditional branch is visible. See [screen states and trade-offs](../05_SCREEN_SPECIFICATIONS.md).

## 1 · Home

```text
┌ Home ─────────────────────────────────────────────────────────────────
│ Edit photo   Batch edit
├────────────────────────────────────────────────────────────────────────
│ Home / Projects / Presets
├────────────────────────────────────────────────────────────────────────
│  First visit · Try sample / Drop JPEG, PNG, WebP
│  Returning · Recent projects  [A] [B] [C]
│  Many · View all projects → search
│  Saved looks → View presets
├────────────────────────────────────────────────────────────────────────
│ Help · Offline · Settings
└────────────────────────────────────────────────────────────────────────
```

## 2 · Projects

```text
┌ Projects ─────────────────────────────────────────────────────────────────
│ Search projects   Restore .beti
├────────────────────────────────────────────────────────────────────────
│ Home / Projects / Trash
├────────────────────────────────────────────────────────────────────────
│  Folders / Favorites / Tags
│  [Thumbnail] Name · Updated · Star · …
│  Select → Move / Tag / Backup / Trash
├────────────────────────────────────────────────────────────────────────
│ Selected count · Clear selection
└────────────────────────────────────────────────────────────────────────
```

## 3 · Trash

```text
┌ Trash ─────────────────────────────────────────────────────────────────
│ Deleted projects   Restore
├────────────────────────────────────────────────────────────────────────
│ Projects / Trash
├────────────────────────────────────────────────────────────────────────
│  [Photo] Name · Deleted date
│  Restore   Delete permanently
│  No deleted projects → Projects
├────────────────────────────────────────────────────────────────────────
│ Empty Trash · confirmation required
└────────────────────────────────────────────────────────────────────────
```

## 4 · Editor · Light

```text
┌ Editor · Light ─────────────────────────────────────────────────────────────────
│ Back   Saved locally   Undo Redo History   Compare Split   Product Studio   Export
├────────────────────────────────────────────────────────────────────────
│ Light / Color / Detail / Crop / Retouch / Masking / Presets / Edit Recipe
├────────────────────────────────────────────────────────────────────────
│ [Canvas · largest region]        │ Histogram ▾ Luma RGB · Clipping
│ ╭──────────────────────╮         │ Auto tone · Exposure [0.0] ↺
│ │   Photo / output     │         │ Contrast · Highlights · Shadows · Whites · Blacks · Brightness
│ ╰──────────────────────╯         │ Curves ▸   Bypass
├────────────────────────────────────────────────────────────────────────
│ Fit   −   1:1   +   Fullscreen
└────────────────────────────────────────────────────────────────────────
```

## 5 · Editor · Color

```text
┌ Editor · Color ─────────────────────────────────────────────────────────────────
│ Compare   History   Product Studio   Export
├────────────────────────────────────────────────────────────────────────
│ Light / Color / Detail / Crop
├────────────────────────────────────────────────────────────────────────
│ [Canvas + picker]                │ White balance · Eyedropper · Inspect color
│ ╭──────────────────────╮         │ Temperature  Cool ─●─ Warm   Tint
│ │   Photo / output     │         │ Vibrance · Saturation
│ ╰──────────────────────╯         │ HSL ▸ Grading ▸ LUT ▸ Curves ↗
├────────────────────────────────────────────────────────────────────────
│ Fit · 1:1 · Reset group
└────────────────────────────────────────────────────────────────────────
```

## 6 · Editor · Masking

```text
┌ Editor · Masking ─────────────────────────────────────────────────────────────────
│ Add mask   Active mask ▾   Show overlay
├────────────────────────────────────────────────────────────────────────
│ Light / Masking / Retouch
├────────────────────────────────────────────────────────────────────────
│ [Canvas · selected mask outline] │ Brush / Linear / Radial / Color range / Luminance
│ ╭──────────────────────╮         │ Mask 1 · Rename · Duplicate · Move · Disable
│ │   Photo / output     │         │ Brush → Paint Erase Pan · Size · Feather
│ ╰──────────────────────╯         │ Local adjustments ▾
├────────────────────────────────────────────────────────────────────────
│ Invert   Clear mask   Delete mask   Undo
└────────────────────────────────────────────────────────────────────────
```

## 7 · Editor · Retouch

```text
┌ Editor · Retouch ─────────────────────────────────────────────────────────────────
│ Heal spot   Clone stamp   Undo
├────────────────────────────────────────────────────────────────────────
│ Crop / Retouch / Masking
├────────────────────────────────────────────────────────────────────────
│ [Canvas · source + target outline] │ 1 Choose source   2 Tap target
│ ╭──────────────────────╮         │ Radius · Opacity · Feather
│ ╰──────────────────────╯         │ Reselect source
├────────────────────────────────────────────────────────────────────────
│ Pan   Fit   1:1   Compare
└────────────────────────────────────────────────────────────────────────
```

## 8 · Preset Library

```text
┌ Preset Library ─────────────────────────────────────────────────────────────────
│ All   Favorites   Recent   Custom
├────────────────────────────────────────────────────────────────────────
│ Home / Projects / Presets
├────────────────────────────────────────────────────────────────────────
│  [Sample] Natural Daylight ★
│  [Sample] Clean White Catalog ☆
│  Category filter · Rename · Delete custom
│  Import JSON · Export preset
├────────────────────────────────────────────────────────────────────────
│ Import photo with look · Library backup ↗
└────────────────────────────────────────────────────────────────────────
```

## 9 · Editor Presets

```text
┌ Editor Presets ─────────────────────────────────────────────────────────────────
│ Category   Favorites   Intensity [80%]
├────────────────────────────────────────────────────────────────────────
│ Editor / Presets
├────────────────────────────────────────────────────────────────────────
│ [Current photo · pending preview] │ Natural Daylight   ★
│ ╭──────────────────────╮         │ Recent · Custom · Save preset
├────────────────────────────────────────────────────────────────────────
│ Cancel   Apply preset
└────────────────────────────────────────────────────────────────────────
```

## 10 · Edit Recipe

```text
┌ Edit Recipe ─────────────────────────────────────────────────────────────────
│ Copy AI prompt   Import JSON
├────────────────────────────────────────────────────────────────────────
│ Editor / Edit Recipe
├────────────────────────────────────────────────────────────────────────
│ [Current photo · pending]        │ Paste adjustments or JSON
│ ╭──────────────────────╮         │ Exposure   current 0 → pending +0.4
│ │   Photo / output     │         │ Merge specified values / Replace all adjustments
│ ╰──────────────────────╯         │ Copy adjustments   Export current
├────────────────────────────────────────────────────────────────────────
│ Cancel   Apply recipe
└────────────────────────────────────────────────────────────────────────
```

## 11 · Brand Kit

```text
┌ Brand Kit ─────────────────────────────────────────────────────────────────
│ Active kit ▾   New   Default
├────────────────────────────────────────────────────────────────────────
│ Utilities / Brand Kit
├────────────────────────────────────────────────────────────────────────
│ [Brand preview]                  │ Identity · Palette HEX · Sample
│ ╭──────────────────────╮         │ Text watermark · Medium 500 / Semibold 600 / Bold 700
│ │   Photo / output     │         │ Logo → Upload / Replace / Remove
│ │                      │         │ Placement · Size · Opacity · Date stamp
│ ╰──────────────────────╯         │ Apply by default
├────────────────────────────────────────────────────────────────────────
│ Close   Save Brand Kit
└────────────────────────────────────────────────────────────────────────
```

## 12 · Product Studio

```text
┌ Product Studio ─────────────────────────────────────────────────────────────────
│ Product template ▾   Duplicate   Save template
├────────────────────────────────────────────────────────────────────────
│ Editor / Product Studio
├────────────────────────────────────────────────────────────────────────
│ [Square preview · guides]        │ Cover / Detail Clean / Portrait / Story
│ ╭──────────────────────╮         │ Canvas and placement · Center X/Y · Scale · Offsets
│ │   Photo / output     │         │ Cover → Brand / Product / Dimensions · Text layers
│ │                      │         │ Brand Kit · Background cleanup OFF
│ ╰──────────────────────╯         │ Import JSON   Export JSON
├────────────────────────────────────────────────────────────────────────
│ Close   Export template JPG
└────────────────────────────────────────────────────────────────────────
```

## 13 · Single Export

```text
┌ Single Export ─────────────────────────────────────────────────────────────────
│ File name   Format ▾
├────────────────────────────────────────────────────────────────────────
│ Editor / Export   Single • Multiple
├────────────────────────────────────────────────────────────────────────
│ [Layout preview · estimated]     │ Long edge 1080 / 2048 / Original / Custom
│ ╭──────────────────────╮         │ JPEG or WebP → Quality · Target file size
│ │   Photo / output     │         │ Layout → Exact / Matte / Story / Border
│ ╰──────────────────────╯         │ Brand Kit   Project backup ↗
├────────────────────────────────────────────────────────────────────────
│ 720×1080 · estimate   Cancel   Share   Download
└────────────────────────────────────────────────────────────────────────
```

## 14 · Multi-size ZIP

```text
┌ Multi-size ZIP ─────────────────────────────────────────────────────────────────
│ Profiles   Original resolution   Custom long edge
├────────────────────────────────────────────────────────────────────────
│ Editor / Export   Single • Multiple
├────────────────────────────────────────────────────────────────────────
│ [Selected profile preview]       │ ☑ Original   ☑ Custom 1350
│ ╭──────────────────────╮         │ File name tokens · Format · Target
│ ╰──────────────────────╯         │ Progress 1/2 → per-file results
├────────────────────────────────────────────────────────────────────────
│ 2 outputs   Cancel   Export sizes as ZIP
└────────────────────────────────────────────────────────────────────────
```

## 15 · Batch Edit

```text
┌ Batch Edit ─────────────────────────────────────────────────────────────────
│ Add photos   Choose saved projects
├────────────────────────────────────────────────────────────────────────
│ Home / Batch edit
├────────────────────────────────────────────────────────────────────────
│ [Queue + selected preview]       │ Preset + Intensity or Recipe + Merge
│ ╭──────────────────────╮         │ Output → Editable projects / JPEG ZIP
│ │   Photo / output     │         │ ZIP → ordinary size + social frame OR product template
│ │                      │         │ Cover → expand SKU fields · Reset photo fields
│ ╰──────────────────────╯         │ Smart file naming · Brand Kit · Review
├────────────────────────────────────────────────────────────────────────
│ Count   Close   Create ZIP → Download ZIP
└────────────────────────────────────────────────────────────────────────
```

## 16 · Settings

```text
┌ Settings ─────────────────────────────────────────────────────────────────
│ Editor & Export   Storage   Backup & Restore   Shortcuts ↗
├────────────────────────────────────────────────────────────────────────
│ Utilities / Settings
├────────────────────────────────────────────────────────────────────────
│  Backdrop · Format · Quality
│  Origin estimate [used / quota] · app breakdown
│  Keep storage persistent
│  Workspace · Preserve / Replace · Reminder
│  Preset library backup · Project backup ↗
├────────────────────────────────────────────────────────────────────────
│ Close   Active operation status
└────────────────────────────────────────────────────────────────────────
```

## Alternatives B

```text
Editor B    | Back   Light Color Detail Crop Masking Retouch …   Export |
            |                image        [floating tool  ↘]          |
            | Fit   1:1   Pan                              Fullscreen |

Product B   | Home   Edit photo    Product Studio    Batch edit         |
            |                  ↓ Choose photo / Cancel                |
            | Back     [Selected photo]  │ Template / Fields / Brand   |
            | Close                                    Export JPG     |

Export B    | Single    Multiple                     Close             |
            |                   [Preview]                             |
            | ↓ Name / Format / Long edge / Layout / Brand / Target    |
            | Dimensions · Estimate               Cancel   Download   |

Settings B  | ← Home     Settings                                     |
            | Defaults  │ ↓ Format / Quality / Backdrop                |
            | Storage   │   Origin estimate / Keep persistent          |
            | Backup    │   Workspace / Restore / Reminders            |
            | Shortcuts │   Operation status                           |
```

## Narrow and short

```text
1024 × 576 editor                          375 × 812 editor
[Back | History | Product Studio | Export] [Back   Saved   Export]
[rail][         photo        ][290 panel]  [History  Product Studio]
[    ][   pan and compare    ][↓ Light  ]  [        Photo        ]
[    ][Fit − 1:1 + Fullscreen][Reset    ]  [Fit − 1:1 + Compare ]
                                           [↑ Masking / ↓ controls]
                                           [Light Color … scroll →]

853 × 480 export                           375 × 812 batch
[Single | Multiple] [Preview ▸]            [Files / Projects]
[↓ settings or selected profiles]          [Queue • Show preview]
[dimensions • bytes | Cancel Download]     [↓ Method → ZIP → Fields]
                                           [5 photos   Create ZIP]
```

At short heights collapse the preview on request, include its toggle in keyboard order and reserve a footer row before allocating scroll height. On phones expose the current tool and horizontally scroll the labeled strip. Preserve unsaved inputs on rotation.
