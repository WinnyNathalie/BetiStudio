# Edit Recipe v1

Open Recipe in the editor and paste one setting per line. The parser accepts case-insensitive English labels, optional signs, decimal points and EV for exposure. Standard Markdown bullet lists and fenced JSON are supported. Omit commentary and units other than EV.

    Exposure: +0.30
    Contrast: +8
    Highlights: -25
    Shadows: +18
    Temperature: +4
    Vibrance: +12
    Saturation: -3
    Sharpening: 15

The same input can be supplied as a JSON file.

    {
      "schemaVersion": 1,
      "name": "Warm natural",
      "adjustments": {
        "exposure": 0.3,
        "contrast": 8,
        "highlights": -25,
        "shadows": 18,
        "temperature": 4,
        "vibrance": 12,
        "saturation": -3,
        "sharpening": 15
      }
    }

Use a name of 1–100 characters and at least one finite numeric adjustment. Use each key once. The file size limit is 32 KiB. Unknown fields, unsupported versions and invalid values prevent application. Content is parsed locally and never executed.

| JSON key | Range |
| --- | --- |
| exposure | −3 to 3 EV |
| sharpening | 0 to 100 |
| brightness, contrast, highlights, shadows, whites, blacks | −100 to 100 |
| clarity, texture, dehaze | -100 to 100 |
| temperature, tint, saturation, vibrance | −100 to 100 |

Merge replaces only listed settings with their absolute values. Replace resets omitted adjustments to neutral. Both preserve geometry. Applying creates one undo step when values change. Previewing a recipe leaves the project unchanged.

Save as preset stores the complete previewed adjustment set in this browser, including retained adjustments in Merge mode. In Presets, intensity preserves grading hues at nonzero strengths and interpolates other settings from zero to its saved value, rounded to four decimals at intermediate strengths. Export preset downloads the stored values at full strength. Export current and Copy adjustments use the editor's committed values. Import JSON opens a review before applying or saving.

## HSL and tone curves

Use a color prefix (red, orange, yellow, green, aqua, blue, purple, magenta) with Hue (-60 to 60 degrees), Saturation or Luminance (-100 to 100). Text labels may include spaces. Use camel case for JSON.

Curve keys begin with curve, redCurve, greenCurve or blueCurve. Append Blacks, Shadows, Midtones, Highlights or Whites. The corresponding inputs are 0, 64, 128, 192 and 255. Each value is the signed offset from its fixed input. Input plus offset must be between 0 and 255. For example, setting curveShadows to -8 maps 64 to 56.

    Orange Hue: -5
    Orange Saturation: +12
    Green Luminance: -6
    Curve Shadows: -8
    Curve Highlights: +8
    Blue Curve Midtones: -3

## Color grading and effects

Set a hue from 0 to 359 degrees and a strength from 0 to 100 for each zone. Strength defaults to zero. Negative vignette darkens edges and positive vignette lightens them (-100 to 100). Grain ranges from 0 to 100. Try this example for cool shadows and warm highlights.

    Shadows Hue: 215
    Shadows Strength: 18
    Highlights Hue: 38
    Highlights Strength: 22
    Vignette: -16
    Grain: 12

## Prompt for ChatGPT

Berikan rekomendasi edit untuk foto ini dalam satu objek JSON BetiStudio tanpa penjelasan. Gunakan schemaVersion 1, name singkat, dan adjustments berisi angka absolut. Pilih hanya field yang perlu diubah. exposure antara -3 dan 3 EV, sharpening antara 0 dan 100. brightness, contrast, highlights, shadows, whites, blacks, temperature, tint, saturation, vibrance, clarity, texture, dehaze masing-masing antara -100 dan 100. Untuk HSL, gunakan awalan red, orange, yellow, green, aqua, blue, purple, atau magenta dengan akhiran Hue (-60 hingga 60), Saturation atau Luminance (-100 hingga 100), misalnya orangeHue. Untuk kurva, gunakan curve, redCurve, greenCurve atau blueCurve dengan akhiran Blacks, Shadows, Midtones, Highlights atau Whites. Nilainya adalah selisih dari input 0, 64, 128, 192 atau 255 dan hasil akhirnya harus tetap 0 hingga 255. Untuk grading gunakan shadowsHue, midtonesHue, highlightsHue (0 sampai 359) dengan pasangan shadowsStrength, midtonesStrength, highlightsStrength (0 sampai 100). Gunakan vignette (-100 sampai 100) dan grain (0 sampai 100) bila perlu. Jangan sertakan field lain.
