import { gradeHue } from "./finishing";
import { bounds } from "./color";
import { neutral, type Adjustments } from "./engine";
export type Recipe = {
  schemaVersion: 1;
  name: string;
  adjustments: Partial<Adjustments>;
};
export type Look = Recipe & {
  id: string;
  category: string;
  favorite: boolean;
  hint?: string;
};
export const keys = Object.keys(neutral) as (keyof Adjustments)[];
export function parseRecipe(input: string): Recipe {
  if (input.length > 32768) throw Error("Recipe exceeds 32 KB.");
  const raw = input
    .trim()
    .replace(/^\x60{3}(?:json|text)?\s*\n([\s\S]*?)\n\x60{3}$/i, "$1")
    .trim();
  let name = "My recipe";
  let entries: [string, unknown][];
  if (raw.startsWith("{")) {
    let obj;
    try {
      obj = JSON.parse(raw);
    } catch {
      throw Error("Invalid JSON. Check quotes, commas and braces.");
    }
    if (obj.schemaVersion !== 1) throw Error("Expected schemaVersion 1.");
    for (const k of Object.keys(obj))
      if (!["schemaVersion", "name", "adjustments"].includes(k))
        throw Error("Unknown field: " + k);
    if (
      typeof obj.name !== "string" ||
      !obj.name.trim() ||
      obj.name.length > 100
    )
      throw Error("Enter a name of 1–100 characters.");
    name = obj.name.trim();
    if (
      !obj.adjustments ||
      typeof obj.adjustments !== "object" ||
      Array.isArray(obj.adjustments)
    )
      throw Error("Expected an adjustments object.");
    entries = Object.entries(obj.adjustments);
  } else {
    entries = raw
      .split(/\r?\n/)
      .filter((line) => line.trim())
      .map((line) => {
        const match = line
          .trim()
          .replace(/^[-*]\s+/, "")
          .replaceAll("**", "")
          .replaceAll("−", "-")
          .match(
            /^([a-z]+(?: +[a-z]+)*)\s*:\s*([+-]?(?:\d+\.?\d*|\.\d+))\s*(EV)?$/i,
          );
        if (!match || (match[3] && match[1].toLowerCase() !== "exposure"))
          throw Error("Expected one setting per line, e.g. Exposure: +0.30");
        const label = match[1].replaceAll(" ", "").toLowerCase();
        return [
          keys.find((k) => k.toLowerCase() === label) ?? label,
          Number(match[2]),
        ];
      });
  }
  if (!entries.length) throw Error("Add at least one adjustment.");
  const adjustments: Partial<Adjustments> = {};
  for (const [field, v] of entries) {
    const key = keys.find((k) => k === field);
    if (!key) throw Error("Unsupported adjustment: " + field);
    if (Object.hasOwn(adjustments, key))
      throw Error("Repeated adjustment: " + field);
    const [min, max] = bounds(key);
    if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
      throw Error(field + " must be a number from " + min + " to " + max + ".");
    adjustments[key] = v;
  }
  return { schemaVersion: 1, name, adjustments };
}
export function applyValues(
  base: Adjustments,
  patch: Partial<Adjustments>,
  merge: boolean,
  intensity = 100,
) {
  const result = { ...(merge ? base : neutral) };
  for (const k of keys) {
    const v = patch[k];
    if (v !== undefined)
      result[k] =
        intensity === 100 || (intensity > 0 && gradeHue(k))
          ? v
          : Number(((v * intensity) / 100).toFixed(4));
  }
  return result;
}
function look(
  name: string,
  category: string,
  adjustments: Partial<Adjustments>,
  hint?: string,
): Look {
  return {
    id: "built-" + name,
    schemaVersion: 1,
    name,
    category,
    adjustments,
    favorite: false,
    ...(hint ? { hint } : {}),
  };
}
export const builtins = [
  look(
    "Natural Daylight",
    "Everyday",
    {
      exposure: 0.2,
      highlights: -15,
      vibrance: 10,
    },
    "Balanced brightness and gentle highlight recovery for outdoor light.",
  ),
  look(
    "Indoor Warm Fix",
    "Everyday",
    {
      temperature: -26,
      tint: 4,
      exposure: 0.2,
      shadows: 12,
      whites: 10,
    },
    "Cools yellow cafe, kitchen, or evening room bulbs.",
  ),
  look(
    "Cloudy Day Lift",
    "Everyday",
    {
      exposure: 0.35,
      contrast: 10,
      shadows: 18,
      vibrance: 14,
      dehaze: 8,
    },
    "Opens flat, shaded, or overcast daytime photos.",
  ),
  look(
    "Clean White Catalog",
    "Catalog",
    {
      exposure: 0.25,
      whites: 22,
      highlights: -12,
      contrast: 8,
      saturation: -4,
      clarity: 8,
      sharpening: 16,
    },
    "Crisp neutral whites for online shop listings and menu cards.",
  ),
  look(
    "Crisp Product Detail",
    "Catalog",
    {
      contrast: 12,
      texture: 18,
      clarity: 14,
      shadows: 14,
      sharpening: 20,
    },
    "Highlights packaging, craft, pastry, and fabric texture.",
  ),
  look(
    "Warm Bakery & Coffee",
    "Food",
    {
      temperature: 16,
      exposure: 0.15,
      contrast: 8,
      shadows: 10,
      texture: 14,
      vibrance: 12,
      vignette: -12,
    },
    "Golden crust detail and cozy tabletop warmth.",
  ),
  look(
    "Fresh Greens & Fruit",
    "Food",
    {
      exposure: 0.2,
      vibrance: 18,
      clarity: 8,
      greenSaturation: 12,
      yellowLuminance: 6,
      sharpening: 14,
    },
    "Lively produce and drink color without harsh oversaturation.",
  ),
  look(
    "Homemade",
    "Food",
    { temperature: 12, exposure: 0.25, vibrance: 10 },
    "Soft kitchen warmth for everyday home-cooked dishes.",
  ),
  look(
    "Moody Food",
    "Food",
    { exposure: -0.35, contrast: 8, temperature: 14 },
    "Deeper shadows and warm highlights for dark-table styling.",
  ),
  look(
    "Soft Portrait",
    "Portrait",
    {
      exposure: 0.15,
      contrast: -6,
      temperature: 5,
      saturation: -6,
    },
    "Flattering low-contrast skin tones.",
  ),
  look(
    "Warm Memory",
    "Everyday",
    {
      temperature: 24,
      contrast: -8,
      shadows: 4,
    },
    "Nostalgic warm tint with softened contrast.",
  ),
  look(
    "Clean Editorial",
    "Everyday",
    {
      brightness: 3,
      contrast: 10,
      saturation: -10,
      sharpening: 15,
    },
    "Refined magazine contrast with restrained color.",
  ),
  look(
    "Coastal Blue",
    "Travel",
    {
      temperature: -24,
      vibrance: 16,
      highlights: -10,
    },
    "Crisp sky and sea tones for sunny travel scenes.",
  ),
  look(
    "Golden Hour",
    "Travel",
    { temperature: 32, tint: 6, exposure: 0.15 },
    "Late-afternoon sun glow.",
  ),
  look(
    "Everyday Film",
    "Film",
    { blacks: 8, saturation: -14, contrast: 6 },
    "Subtle lifted blacks and muted analog color.",
  ),
  look(
    "Soft Matte",
    "Film",
    { contrast: -14, highlights: -18, blacks: 7 },
    "Gentle paper-like fade in highlights and shadows.",
  ),
  look(
    "Fresh & Bright",
    "Nature",
    {
      exposure: 0.3,
      vibrance: 20,
      sharpening: 18,
    },
    "Punchy outdoor foliage and daylight clarity.",
  ),
  look(
    "Classic B&W",
    "Film",
    { saturation: -100, contrast: 12 },
    "Clean monochrome with balanced tonal separation.",
  ),
];
