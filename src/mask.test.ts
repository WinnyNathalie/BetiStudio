import { it, expect } from "vitest";
import { emptyMask, applyMask } from "./mask";
import { initialEdit } from "./engine";
import { pack, unpack } from "./backup";
import { applyBatch } from "./batch";
import { parseRecipe } from "./recipes";
it("blends local edits by coverage without changing alpha", () => {
  const data = new Uint8ClampedArray(12).fill(80);
  const mask = new Uint8ClampedArray(12);
  mask[7] = 128;
  mask[11] = 255;
  applyMask(data, mask, { ...emptyMask, exposure: 2.2 });
  expect([...data]).toEqual([
    80, 80, 80, 80, 120, 120, 120, 80, 160, 160, 160, 80,
  ]);
});
it("retains stroke geometry when applying a recipe and restoring a backup", async () => {
  const stroke = {
    points: [-10, 25, 20, 50],
    diameter: 20,
    feather: 50,
    erase: false,
  };
  const edit = {
    ...initialEdit(),
    mask: { ...emptyMask, strokes: [stroke, { ...stroke, erase: true }] },
  };
  const next = applyBatch(edit, {
    recipe: parseRecipe("Exposure: +1"),
    merge: false,
    intensity: 100,
  });
  expect(next.mask).toEqual(edit.mask);
  const image = new Blob(["photo"], { type: "image/png" });
  expect((await unpack(await pack(image, "Brush", next))).edit).toEqual(next);
  stroke.points.push(1);
  await expect(pack(image, "Brush", edit)).rejects.toThrow();
});

it("validates and restores multiple gradients with separate settings", async () => {
  const gradient = {
    kind: "Linear" as const,
    points: [1, 2, 10, 40],
    invert: false,
    feather: 60,
  };
  const edit = {
    ...initialEdit(),
    masks: [
      { ...emptyMask, gradient, hidden: true },
      {
        ...emptyMask,
        exposure: -1,
        gradient: { ...gradient, kind: "Radial" as const, invert: true },
      },
    ],
  };
  const photo = new Blob(["sample"], { type: "image/png" });
  const restored = await unpack(await pack(photo, "Mixed", edit));
  expect(restored.edit).toEqual(edit);
  expect(
    applyBatch(edit, {
      recipe: parseRecipe("Contrast: 20"),
      merge: false,
      intensity: 100,
    }).masks,
  ).toEqual(edit.masks);
  gradient.points.pop();
  await expect(pack(photo, "Mixed", edit)).rejects.toThrow();
});
