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
| temperature, tint, saturation, vibrance | −100 to 100 |

Merge replaces only listed settings with their absolute values. Replace resets omitted adjustments to neutral. Both preserve geometry. Applying creates one undo step when values change. Previewing a recipe leaves the project unchanged.

Save as preset stores the complete previewed adjustment set in this browser, including retained adjustments in Merge mode. In Presets, intensity interpolates each setting from zero to its saved value, rounded to four decimals at intermediate strengths. Export preset downloads the stored values at full strength. Export current and Copy adjustments use the editor's committed values. Import JSON opens a review before applying or saving.

## Prompt for ChatGPT

Berikan rekomendasi edit untuk foto ini dalam satu objek JSON BetiStudio tanpa penjelasan. Gunakan schemaVersion 1, name singkat, dan adjustments berisi angka absolut. Pilih hanya field yang perlu diubah. exposure antara -3 dan 3 EV, sharpening antara 0 dan 100. brightness, contrast, highlights, shadows, whites, blacks, temperature, tint, saturation, vibrance masing-masing antara -100 dan 100. Jangan sertakan field lain.
