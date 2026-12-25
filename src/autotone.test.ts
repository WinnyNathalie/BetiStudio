import { describe, expect, it } from "vitest";
import { computeAutoToneFromBins } from "./autotone";

describe("computeAutoToneFromBins", () => {
  it("returns neutral zeros for empty image", () => {
    expect(computeAutoToneFromBins(new Uint32Array(256), 0)).toEqual({
      exposure: 0,
      contrast: 0,
      highlights: 0,
      shadows: 0,
      whites: 0,
      blacks: 0,
    });
  });

  it("brightens and lifts shadows for an underexposed photo", () => {
    const bins = new Uint32Array(256);
    for (let i = 10; i <= 90; i++) bins[i] = 100;
    const res = computeAutoToneFromBins(bins, 8100);
    expect(res.exposure).toBeGreaterThan(0.3);
    expect(res.shadows).toBeGreaterThan(0);
    expect(res.whites).toBeGreaterThan(0);
  });

  it("pulls back exposure and highlights on an overexposed bright photo", () => {
    const bins = new Uint32Array(256);
    for (let i = 175; i <= 254; i++) bins[i] = 100;
    const res = computeAutoToneFromBins(bins, 8000);
    expect(res.exposure).toBeLessThan(-0.3);
    expect(res.highlights).toBeLessThan(0);
    expect(res.blacks).toBeLessThan(0);
  });

  it("adds contrast, whites, and blacks to a flat hazy midtone photo", () => {
    const bins = new Uint32Array(256);
    for (let i = 95; i <= 150; i++) bins[i] = 100;
    const res = computeAutoToneFromBins(bins, 5600);
    expect(res.contrast).toBeGreaterThanOrEqual(10);
    expect(res.whites).toBeGreaterThan(0);
    expect(res.blacks).toBeLessThan(0);
  });
});
