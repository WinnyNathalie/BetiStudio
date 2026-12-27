import { it, expect } from "vitest";
import {
  applyDisabledGroups,
  type AdjustmentGroupId,
} from "./adjustmentGroups";
import { initialEdit, type Edit } from "./engine";
import { parseCubeLut } from "./lut";
import { curveKeys, hslKeys } from "./color";
import { gradingKeys } from "./finishing";

it.each([true, false])(
  "keeps LUT enabled=%s independent of group bypass",
  (enabled) => {
    const edit: Edit = {
      ...initialEdit(),
      lut: {
        lut: parseCubeLut("LUT_3D_SIZE 2\n" + "0.1 0.2 0.3\n".repeat(8)),
        intensity: 80,
        enabled,
      },
    };
    const groups: [AdjustmentGroupId, keyof Edit["adjustments"]][] = [
      ["Light", "exposure"],
      ["Color", "temperature"],
      ["Effects", "clarity"],
      ["Tone Curve", curveKeys[0]],
      ["Grading", gradingKeys[0]],
      ["HSL", hslKeys[0]],
    ];
    for (const [, key] of groups) edit.adjustments[key] = 1;
    const raw = structuredClone(edit);
    for (const [group, key] of groups) {
      const result = applyDisabledGroups(edit, new Set([group]));
      expect(result.adjustments).toEqual({ ...raw.adjustments, [key]: 0 });
    }
    const effective = applyDisabledGroups(
      edit,
      new Set(groups.map(([name]) => name)),
    );
    expect(effective.adjustments).toEqual(initialEdit().adjustments);
    expect(effective.lut).toEqual(raw.lut);
    expect(applyDisabledGroups(edit, new Set())).toBe(edit);
    expect(edit).toEqual(raw);
  },
);
