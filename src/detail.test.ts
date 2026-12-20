import { it, expect } from "vitest";
import { adjustPixels, neutral, initialEdit, type Adjustments } from "./engine";
import { pack, unpack } from "./backup";
import { parseRecipe, applyValues } from "./recipes";
function row(values: number[], settings: Partial<Adjustments>) {
  const bytes = Uint8ClampedArray.from(values.flatMap((v) => [v, v, v, 255]));
  adjustPixels(bytes, { ...neutral, ...settings }, values.length);
  return [...bytes.filter((_, i) => i % 4 === 0)];
}
it("enhances or softens fine structure while keeping flat tones unchanged", () => {
  const samples = [110, 110, 130, 110, 110];
  expect(row(samples, { texture: 75 })[2]).toBeGreaterThan(130);
  expect(row(samples, { texture: -75 })[2]).toBeLessThan(130);
  expect(row([120, 120], { texture: 75, clarity: 100 })).toEqual([120, 120]);
});
it("separates broad midtone structure from fine detail", () => {
  const samples = [100, 100, 100, 130, 130, 130, 100, 100, 100];
  expect(row(samples, { clarity: 75 })[4]).toBeGreaterThan(130);
  expect(row(samples, { clarity: -75 })[4]).toBeLessThan(130);
  expect(row(samples, { texture: 100 })[4]).toBe(130);
});
it("ignores transparent neighbors and does not alter alpha", () => {
  const data = new Uint8ClampedArray([
    0, 0, 0, 0, 128, 128, 128, 80, 255, 255, 255, 0,
  ]);
  const before = data.slice();
  adjustPixels(data, { ...neutral, clarity: 100, texture: 100 }, 1);
  expect(data).toEqual(before);
});
it("reduces or adds veil and preserves pure white", () => {
  const samples = [80, 180, 255];
  const clear = row(samples, { dehaze: 65 });
  const mist = row(samples, { dehaze: -65 });
  expect(clear[0]).toBeLessThan(80);
  expect(mist[0]).toBeGreaterThan(80);
  expect(clear[2]).toBe(255);
  expect(mist[2]).toBe(255);
});
it("validates detail recipes and preserves them through backup", async () => {
  const patch = parseRecipe(
    "Clarity: 24\nTexture: -16\nDehaze: 10",
  ).adjustments;
  const edit = initialEdit();
  edit.adjustments = applyValues(neutral, patch, false, 50);
  expect(edit.adjustments).toMatchObject({
    clarity: 12,
    texture: -8,
    dehaze: 5,
  });
  expect(() => parseRecipe("Texture: 101")).toThrow();
  const file = await pack(
    new Blob(["test"], { type: "image/jpeg" }),
    "Photo",
    edit,
  );
  expect((await unpack(file)).edit).toEqual(edit);
});
