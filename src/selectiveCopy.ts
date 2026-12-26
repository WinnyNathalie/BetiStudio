import { decodeEdit } from "./editCodec";
import { initialEdit } from "./engine";
import { masksOf } from "./mask";
import { curveKeys, hslKeys } from "./color";
import { detailKeys } from "./detail";
import { defaultFrame, neutral, type Adjustments, type Edit } from "./engine";
import { effectKeys, gradingKeys } from "./finishing";

export type CopyCategory =
  | "light"
  | "whiteBalance"
  | "color"
  | "hsl"
  | "curves"
  | "grading"
  | "effects"
  | "geometry"
  | "masks";

export const COPY_CATEGORIES: { id: CopyCategory; label: string }[] = [
  { id: "light", label: "Light (Exposure, Contrast, Tone)" },
  { id: "whiteBalance", label: "White Balance (Temp, Tint)" },
  { id: "color", label: "Color & Sharpening" },
  { id: "hsl", label: "HSL Color Mixer" },
  { id: "curves", label: "Tone Curves" },
  { id: "grading", label: "Color Grading" },
  { id: "effects", label: "Detail, Vignette & Grain" },
  { id: "geometry", label: "Crop, Straighten & Rotation" },
  { id: "masks", label: "Local Masks" },
];

export const CATEGORY_KEYS: Record<
  Exclude<CopyCategory, "geometry" | "masks">,
  (keyof Adjustments)[]
> = {
  light: [
    "exposure",
    "contrast",
    "highlights",
    "shadows",
    "whites",
    "blacks",
    "brightness",
  ],
  whiteBalance: ["temperature", "tint"],
  color: ["vibrance", "saturation", "sharpening"],
  hsl: [...hslKeys],
  curves: [...curveKeys],
  grading: [...gradingKeys],
  effects: [...detailKeys, ...effectKeys].filter(
    (k, i, a) => a.indexOf(k) === i,
  ),
};

export type SelectiveClipboard = {
  schemaVersion: 1;
  categories: CopyCategory[];
  adjustments: Partial<Adjustments>;
  geometry?: Pick<Edit, "ratio" | "rotation" | "flipX" | "flipY" | "frame">;
  curves?: Edit["curves"];
  masks?: Edit["masks"];
};

let memoryClipboard: SelectiveClipboard | null = null;
const STORAGE_KEY = "beti:selective-clipboard";

export function extractSelectiveCopy(
  edit: Edit,
  categories: CopyCategory[],
): SelectiveClipboard {
  const adjustments: Partial<Adjustments> = {};
  for (const cat of categories) {
    if (cat === "geometry" || cat === "masks") continue;
    for (const key of CATEGORY_KEYS[cat]) {
      adjustments[key] = edit.adjustments[key];
    }
  }
  const payload: SelectiveClipboard = {
    schemaVersion: 1,
    categories: [...categories],
    adjustments,
  };
  if (categories.includes("geometry")) {
    payload.geometry = {
      ratio: edit.ratio,
      rotation: edit.rotation,
      flipX: edit.flipX,
      flipY: edit.flipY,
      frame: { ...defaultFrame, ...edit.frame },
    };
  }
  if (categories.includes("curves"))
    payload.curves = structuredClone(edit.curves);
  if (categories.includes("masks") && masksOf(edit).length) {
    payload.masks = JSON.parse(JSON.stringify(masksOf(edit))) as Edit["masks"];
  }
  return payload;
}

export function saveSelectiveClipboard(payload: SelectiveClipboard): void {
  memoryClipboard = payload;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Keep in-memory fallback when quota is full.
  }
}

export function loadSelectiveClipboard(): SelectiveClipboard | null {
  if (memoryClipboard) return memoryClipboard;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SelectiveClipboard>;
    if (parsed.schemaVersion !== 1 || !Array.isArray(parsed.categories))
      return null;
    const value = parsed as SelectiveClipboard;
    if (
      !value.adjustments ||
      value.categories.some((c) => !COPY_CATEGORIES.some((k) => k.id === c))
    )
      return null;
    for (const c of value.categories) {
      if (c === "geometry") {
        if (!value.geometry) return null;
      } else if (
        c !== "masks" &&
        CATEGORY_KEYS[c].some((k) => typeof value.adjustments[k] !== "number")
      )
        return null;
    }
    decodeEdit({
      ...initialEdit(),
      ...value.geometry,
      adjustments: { ...neutral, ...value.adjustments },
      masks: value.masks,
      curves: value.curves,
    });
    return value;
  } catch {
    return null;
  }
}

export function applySelectivePaste(
  target: Edit,
  clipboard: SelectiveClipboard,
  categories: CopyCategory[] = clipboard.categories,
): Edit {
  categories = categories.filter((c) => clipboard.categories.includes(c));
  const nextAdj: Adjustments = { ...target.adjustments };
  for (const cat of categories) {
    if (cat === "geometry" || cat === "masks") continue;
    for (const key of CATEGORY_KEYS[cat]) {
      const val = clipboard.adjustments[key];
      if (typeof val === "number" && Number.isFinite(val)) {
        nextAdj[key] = val;
      } else {
        nextAdj[key] = neutral[key];
      }
    }
  }
  const next: Edit = { ...target, adjustments: nextAdj };
  if (categories.includes("geometry") && clipboard.geometry) {
    next.ratio = clipboard.geometry.ratio;
    next.rotation = clipboard.geometry.rotation;
    next.flipX = clipboard.geometry.flipX;
    next.flipY = clipboard.geometry.flipY;
    next.frame = { ...defaultFrame, ...clipboard.geometry.frame };
  }
  if (categories.includes("masks") && clipboard.masks) {
    delete next.mask;
    next.masks = JSON.parse(JSON.stringify(clipboard.masks)) as Edit["masks"];
  }
  if (categories.includes("curves")) {
    if (clipboard.curves) next.curves = structuredClone(clipboard.curves);
    else delete next.curves;
  }
  return decodeEdit(next);
}
