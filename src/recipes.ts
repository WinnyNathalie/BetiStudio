import { gradeHue } from "./finishing";
import { bounds } from "./color";
import { neutral, type Adjustments } from "./engine";
export type Recipe = {
  schemaVersion: 1;
  name: string;
  adjustments: Partial<Adjustments>;
};
export type Look = Recipe & { id: string; category: string; favorite: boolean };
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
): Look {
  return {
    id: "built-" + name,
    schemaVersion: 1,
    name,
    category,
    adjustments,
    favorite: false,
  };
}
export const builtins = [
  look("Natural Daylight", "Everyday", {
    exposure: 0.2,
    highlights: -15,
    vibrance: 10,
  }),
  look("Soft Portrait", "Portrait", {
    exposure: 0.15,
    contrast: -6,
    temperature: 5,
    saturation: -6,
  }),
  look("Warm Memory", "Everyday", {
    temperature: 24,
    contrast: -8,
    shadows: 4,
  }),
  look("Clean Editorial", "Everyday", {
    brightness: 3,
    contrast: 10,
    saturation: -10,
    sharpening: 15,
  }),
  look("Coastal Blue", "Travel", {
    temperature: -24,
    vibrance: 16,
    highlights: -10,
  }),
  look("Golden Hour", "Travel", { temperature: 32, tint: 6, exposure: 0.15 }),
  look("Everyday Film", "Film", { blacks: 8, saturation: -14, contrast: 6 }),
  look("Soft Matte", "Film", { contrast: -14, highlights: -18, blacks: 7 }),
  look("Homemade", "Food", { temperature: 12, exposure: 0.25, vibrance: 10 }),
  look("Moody Food", "Food", { exposure: -0.35, contrast: 8, temperature: 14 }),
  look("Fresh & Bright", "Nature", {
    exposure: 0.3,
    vibrance: 20,
    sharpening: 18,
  }),
  look("Classic B&W", "Film", { saturation: -100, contrast: 12 }),
];
