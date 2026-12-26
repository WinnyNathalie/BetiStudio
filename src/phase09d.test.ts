import { it, expect } from "vitest";
import { decodeEdit, encodeEdit } from "./editCodec";
import { initialEdit, applyPixelPlan } from "./engine";
import { emptyMask } from "./mask";
import { applyDisabledGroups } from "./adjustmentGroups";
import { parseCubeLut } from "./lut";
import { applyRetouchSpots } from "./retouch";

it("checks custom points, channel mapping and bypass", () => {
  const curves = {
    redCurve: [
      { x: 0, y: 0 },
      { x: 80, y: 140 },
      { x: 255, y: 255 },
    ],
  };
  const edit = decodeEdit(encodeEdit({ ...initialEdit(), curves }));
  const p = new Uint8ClampedArray([80, 80, 80, 255]);
  applyPixelPlan(p, 1, { curves: edit.curves });
  expect([...p]).toEqual([140, 80, 80, 255]);
  expect(
    applyDisabledGroups(edit, new Set(["Tone Curve"])).curves,
  ).toBeUndefined();
  curves.redCurve[1].x = 0;
  expect(() => encodeEdit({ ...initialEdit(), curves })).toThrow();
});
it("rejects reversed ranges and duplicate mask identities", () => {
  const m = {
    ...emptyMask,
    id: "a",
    range: {
      kind: "Luminance" as const,
      minLuma: 5,
      maxLuma: 100,
      feather: 30,
    },
  };
  expect(() => decodeEdit({ ...initialEdit(), masks: [m, m] })).toThrow();
  m.range.maxLuma = 0;
  expect(() => decodeEdit({ ...initialEdit(), masks: [m] })).toThrow();
});
it("rejects unsupported LUT headers instead of treating them as samples", () => {
  expect(() =>
    parseCubeLut("LUT_3D_SIZE 2\nDOMAIN_MIN 1 2\n" + "0 0 0\n".repeat(8)),
  ).toThrow();
});
it("heals a spike against a different tone while clone transfers source tone", () => {
  const a = Uint8ClampedArray.from({ length: 40 * 20 * 4 }, (_, i) =>
    i % 4 === 3 ? 255 : (i >> 2) % 40 < 20 ? 40 : 150,
  );
  const index = (10 * 40 + 30) * 4;
  a[index] = 255;
  const b = a.slice();
  const spot = {
    id: "spot",
    targetX: 0.75,
    targetY: 0.5,
    sourceX: 0.25,
    sourceY: 0.5,
    opacity: 100,
    feather: 50,
    radiusPct: 15,
  };
  applyRetouchSpots(a, 40, [{ ...spot, mode: "clone" }]);
  applyRetouchSpots(b, 40, [{ ...spot, mode: "heal" }]);
  expect(a[index]).toBe(40);
  expect(b[index]).toBeGreaterThan(145);
  expect(b[index]).toBeLessThan(160);
});
