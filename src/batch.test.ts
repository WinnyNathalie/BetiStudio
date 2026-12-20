import { expect, it } from "vitest";
import { initialEdit } from "./engine";
import { applyBatch, jpegName } from "./batch";
import { parseRecipe } from "./recipes";
const settings = {
  recipe: parseRecipe("Exposure: +0.8"),
  merge: true,
  intensity: 100,
};
it("merges only supplied values and preserves individual crops and source edits", () => {
  const edit = initialEdit();
  edit.frame.width = 70;
  edit.rotation = 90;
  edit.adjustments.contrast = 10;
  const copy = applyBatch(edit, settings);
  expect(copy).toEqual({
    ...edit,
    adjustments: { ...edit.adjustments, exposure: 0.8 },
  });
  expect(edit.adjustments.exposure).toBe(0);
});
it("replaces adjustments and scales intensity for each photo", () => {
  const edit = initialEdit();
  edit.adjustments.contrast = 10;
  const copy = applyBatch(edit, { ...settings, merge: false, intensity: 50 });
  expect(copy.adjustments.exposure).toBe(0.4);
  expect(copy.adjustments.contrast).toBe(0);
});
it("uses distinct flat names even for repeated inputs and path characters", () => {
  expect(jpegName("a", 0)).not.toBe(jpegName("a", 1));
  expect(jpegName("../a:b", 0)).toBe("001-___a_b.jpg");
});
