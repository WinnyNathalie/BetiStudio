import { expect, it } from "vitest";
import { neutral, adjustPixels, initialEdit, type Adjustments } from "./engine";
import { applyValues, parseRecipe } from "./recipes";
import { pack, unpack } from "./backup";

function gray(level: number, patch: Partial<Adjustments>, size = 1) {
  const pixels = new Uint8ClampedArray(size * size * 4).fill(level);
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = 132;
  adjustPixels(pixels, { ...neutral, ...patch }, size);
  return pixels;
}
it("grades by tone and protects neutral endpoints and alpha", () => {
  const a = { shadowsHue: 240, shadowsStrength: 100 };
  const p = gray(50, a);
  expect(p[2]).toBeGreaterThan(p[0]);
  expect(p[3]).toBe(132);
  for (const value of [0, 180, 255])
    expect(gray(value, a)).toEqual(gray(value, {}));
  expect(
    gray(128, { midtonesHue: 120, midtonesStrength: 50 })[1],
  ).toBeGreaterThan(128);
  expect(
    gray(200, { highlightsHue: 0, highlightsStrength: 80 })[0],
  ).toBeGreaterThan(200);
});
it("darkens or lifts cropped edges while keeping the center unchanged", () => {
  const dark = gray(128, { vignette: -100 }, 7);
  expect(dark[0]).toBeLessThan(60);
  expect(dark[96]).toBe(128);
  expect(gray(128, { vignette: 100 }, 7)[0]).toBeGreaterThan(200);
});
it("produces stable monochromatic grain", () => {
  const a = gray(128, { grain: 65 }, 10);
  expect(gray(128, { grain: 65 }, 10)).toEqual(a);
  expect(new Set(a).size).toBeGreaterThan(10);
  for (let i = 0; i < a.length; i += 4)
    expect([...a.slice(i, i + 4)]).toEqual([a[i], a[i], a[i], 132]);
});
it("preserves hue at partial preset strength and validates recipe ranges", () => {
  const patch = parseRecipe(
    "Shadows Hue: 220\nShadows Strength: 30\nGrain: 12\nVignette: -24",
  ).adjustments;
  expect(applyValues(neutral, patch, false, 50)).toMatchObject({
    shadowsHue: 220,
    shadowsStrength: 15,
    grain: 6,
    vignette: -12,
  });
  for (const invalid of [
    "Grain: -1",
    "Midtones Hue: 360",
    "Highlights Strength: -1",
    "Vignette: 101",
  ])
    expect(() => parseRecipe(invalid)).toThrow();
});
it("round trips finishing values through project backups", async () => {
  const edit = initialEdit();
  Object.assign(edit.adjustments, {
    midtonesHue: 240,
    midtonesStrength: 80,
    vignette: -10,
    grain: 25,
  });
  const file = await pack(
    new Blob(["photo"], { type: "image/jpeg" }),
    "Test",
    edit,
  );
  expect((await unpack(file)).edit).toEqual(edit);
});
