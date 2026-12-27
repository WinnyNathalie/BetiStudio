import { curveKeys, hslKeys } from "./color";
import { neutral, type Adjustments, type Edit } from "./engine";
import { effectKeys, gradingKeys } from "./finishing";

export type AdjustmentGroupId =
  | "Light"
  | "Color"
  | "HSL"
  | "Tone Curve"
  | "Grading"
  | "Effects";

const GROUP_KEYS: Record<AdjustmentGroupId, (keyof Adjustments)[]> = {
  Light: [
    "exposure",
    "contrast",
    "highlights",
    "shadows",
    "whites",
    "blacks",
    "brightness",
  ],
  Color: ["temperature", "tint", "vibrance", "saturation", "sharpening"],
  HSL: [...hslKeys],
  "Tone Curve": [...curveKeys],
  Grading: [...gradingKeys],
  Effects: [...effectKeys],
};

/**
 * Returns an effective Edit with any temporarily bypassed adjustment groups
 * zeroed out while preserving the underlying edit values intact.
 */
export function applyDisabledGroups(
  edit: Edit,
  disabledGroups: ReadonlySet<AdjustmentGroupId>,
): Edit {
  if (!disabledGroups.size) return edit;
  const adjustments: Adjustments = { ...edit.adjustments };
  for (const group of disabledGroups) {
    for (const key of GROUP_KEYS[group]) {
      adjustments[key] = neutral[key];
    }
  }
  const result = { ...edit, adjustments };
  if(disabledGroups.has("Tone Curve")) delete result.curves;
  return result;
}
