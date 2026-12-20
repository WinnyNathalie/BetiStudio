import { expect, it } from "vitest";
import {
  adjustPixels,
  neutral,
  initialEdit,
  basicNeutral,
  type Adjustments,
} from "./engine";
import { curveTable } from "./color";
import { parseRecipe, applyValues } from "./recipes";
import { pack, unpack } from "./backup";

function pixel(rgb: number[], patch: Partial<Adjustments>) {
  const data = new Uint8ClampedArray([...rgb, 77]);
  adjustPixels(data, { ...neutral, ...patch });
  return Array.from(data);
}
it("targets individual hue ranges, wraps reds and retains alpha", () => {
  expect(pixel([255, 0, 0], { redHue: -60 })).toEqual([255, 0, 255, 77]);
  expect(pixel([0, 255, 0], { redHue: 60 })).toEqual([0, 255, 0, 77]);
  expect(pixel([255, 128, 0], { orangeSaturation: -100 })).toEqual([
    128, 128, 128, 77,
  ]);
  expect(pixel([0, 0, 255], { blueLuminance: 100 })).toEqual([
    255, 255, 255, 77,
  ]);
  expect(pixel([80, 80, 80], { redLuminance: 100 })).toEqual([80, 80, 80, 77]);
});
it("uses smooth adjacent bands and matches both sides of red", () => {
  const a = pixel([255, 4, 0], { redHue: 30 });
  const b = pixel([255, 0, 4], { redHue: 30 });
  expect(Math.abs(a[1] - b[1])).toBeLessThanOrEqual(9);
  expect(pixel([255, 64, 0], { redSaturation: -100 })[2]).toBeGreaterThan(50);
});
it("keeps identity exact and avoids overshoot between anchors", () => {
  const table = curveTable(neutral, "curve");
  expect([...table]).toEqual(Array.from({ length: 256 }, (_, i) => i));
  const raised = curveTable(
    { ...neutral, curveShadows: 100, curveMidtones: 36 },
    "curve",
  );
  expect(raised.slice(64, 129).every((v) => v === 164)).toBe(true);
  expect(raised[255]).toBe(255);
});
it("maps combined RGB before individual channels", () => {
  expect(
    pixel([128, 128, 128], { curveMidtones: 64, blueCurveHighlights: -12 }),
  ).toEqual([192, 192, 180, 77]);
});
it("supports advanced text recipes, intensity and bounds", () => {
  const { adjustments } = parseRecipe(
    "Orange Hue: -10\nRed Curve Shadows: +30",
  );
  expect(applyValues(neutral, adjustments, false, 50)).toMatchObject({
    orangeHue: -5,
    redCurveShadows: 15,
  });
  for (const line of [
    "Blue Hue: 61",
    "Curve Whites: 1",
    "Curve Blacks: -1",
    "Curve Midtones: 128",
  ])
    expect(() => parseRecipe(line)).toThrow();
});
it("reads prior and advanced backup settings", async () => {
  const photo = new Blob(["test"], { type: "image/jpeg" });
  const edit = initialEdit();
  edit.adjustments.greenCurveMidtones = 14;
  edit.adjustments.orangeHue = 10;
  expect((await unpack(await pack(photo, "A", edit))).edit).toEqual(edit);
  const legacy = { ...edit, adjustments: basicNeutral as Adjustments };
  expect((await unpack(await pack(photo, "B", legacy))).edit).toEqual(
    initialEdit(),
  );
});
