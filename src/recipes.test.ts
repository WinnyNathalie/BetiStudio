import { it, expect } from "vitest";
import { applyValues, parseRecipe } from "./recipes";
import { neutral, adjustPixels } from "./engine";
it("accepts signed text including EV and Markdown bullets", () => {
  expect(
    parseRecipe("- **Exposure:** +0.30 EV\nHighlights: -25\nSharpening: 15")
      .adjustments,
  ).toEqual({ exposure: 0.3, highlights: -25, sharpening: 15 });
});
it.each([
  '{"schemaVersion":1,"name":"x","adjustments":{"__proto__":0}}',
  '{"schemaVersion":1,"name":"x","adjustments":{"exposure":"1"}}',
  '{"schemaVersion":2,"name":"x","adjustments":{"contrast":2}}',
  "Exposure: 4",
  "Tint: -101",
  "Sharpening: -1",
  "Brightness: 3\nBrightness: 4",
  "Texture: 2",
  "{bad",
])("rejects invalid input %s", (raw) =>
  expect(() => parseRecipe(raw)).toThrow(),
);
it("merges absolute values, replaces omitted values and scales from neutral", () => {
  const base = { ...neutral, contrast: 33 };
  const patch = parseRecipe(
    '{"schemaVersion":1,"name":"Light","adjustments":{"exposure":1}}',
  ).adjustments;
  expect(applyValues(base, patch, true)).toEqual({ ...base, exposure: 1 });
  expect(applyValues(base, patch, false, 50)).toEqual({
    ...neutral,
    exposure: 0.5,
  });
  expect(applyValues(base, patch, false, 0)).toEqual(neutral);
});
it("sharpens an edge and retains alpha", () => {
  const p = new Uint8ClampedArray(36).fill(100);
  p[16] = 150;
  adjustPixels(p, { ...neutral, sharpening: 50 }, 3);
  expect(p[16]).toBe(175);
  expect(p[19]).toBe(100);
});
