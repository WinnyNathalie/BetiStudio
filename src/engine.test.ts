import { describe, it, expect } from "vitest";
import { adjustPixels, cropDimensions, neutral } from "./engine";
describe("photo engine", () => {
  it("preserves neutral pixels exactly", () => {
    const p = new Uint8ClampedArray([20, 100, 220, 255]);
    adjustPixels(p, neutral);
    expect([...p]).toEqual([20, 100, 220, 255]);
  });
  it("exposure brightens", () => {
    const p = new Uint8ClampedArray([80, 80, 80, 255]);
    adjustPixels(p, { ...neutral, exposure: 1 });
    expect(p[0]).toBeGreaterThan(80);
  });
  it("crops without distortion", () => {
    const c = cropDimensions(4000, 3000, "4:5");
    expect(c.width / c.height).toBeCloseTo(0.8);
    expect(c.x).toBeGreaterThan(0);
  });
});
describe("adjustment and crop boundaries", () => {
  it("brightness changes midtones while preserving alpha", () => {
    const p = new Uint8ClampedArray([100, 100, 100, 127]);
    adjustPixels(p, { ...neutral, brightness: 30 });
    expect(p[0]).toBeGreaterThan(100);
    expect(p[3]).toBe(127);
  });
  it("preserves the original frame for original ratio", () => {
    expect(cropDimensions(4000, 3000, "original")).toEqual({
      x: 0,
      y: 0,
      width: 4000,
      height: 3000,
    });
  });
  it("centers a landscape crop without distortion", () => {
    const c = cropDimensions(1200, 1600, "16:9");
    expect(c.width / c.height).toBeCloseTo(16 / 9);
    expect(c.y).toBeGreaterThan(0);
    expect(c.x).toBe(0);
  });
});

import { geometry, initialEdit, outputSize } from "./engine";
it("keeps each corner inside the source when straightening and shifting", () => {
  const edit = initialEdit();
  edit.frame = { width: 61, height: 80, x: 100, y: 0, angle: -17 };
  edit.ratio = "free";
  const r = geometry({ width: 3600, height: 2400 }, edit);
  for (const dx of [-1, 1])
    for (const dy of [-1, 1]) {
      const x = r.x + (dx * r.width) / 2,
        y = r.y + (dy * r.height) / 2;
      expect(
        Math.abs(x * Math.cos(r.angle) + y * Math.sin(r.angle)),
      ).toBeLessThanOrEqual(1800.0001);
      expect(
        Math.abs(y * Math.cos(r.angle) - x * Math.sin(r.angle)),
      ).toBeLessThanOrEqual(1200.0001);
    }
});
it("enlarges small images only for an explicit custom size", () => {
  const rect = { width: 400, height: 500 };
  expect(outputSize(rect, 1080)).toEqual(rect);
  expect(outputSize(rect, 1350, true)).toEqual({ width: 1080, height: 1350 });
});
