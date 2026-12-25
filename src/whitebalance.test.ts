import { describe, expect, it } from "vitest";
import { adjustPixels, neutral } from "./engine";
import { solveWhiteBalance } from "./whitebalance";

describe("solveWhiteBalance", () => {
  it("returns zero offsets for neutral gray", () => {
    expect(solveWhiteBalance(128, 128, 128)).toEqual({
      temperature: 0,
      tint: 0,
    });
  });

  it("neutralizes a warm indoor color cast in engine adjustPixels", () => {
    const sample: [number, number, number] = [196, 174, 152];
    const solved = solveWhiteBalance(...sample);
    expect(solved).not.toBeNull();
    expect(solved!.temperature).toBeLessThan(0);

    const pixel = new Uint8ClampedArray([...sample, 255]);
    adjustPixels(pixel, { ...neutral, ...solved! }, 1);
    expect(Math.abs(pixel[0] - pixel[1])).toBeLessThanOrEqual(2);
    expect(Math.abs(pixel[1] - pixel[2])).toBeLessThanOrEqual(2);
  });

  it("neutralizes a cool green cast in engine adjustPixels", () => {
    const sample: [number, number, number] = [148, 176, 190];
    const solved = solveWhiteBalance(...sample);
    expect(solved).not.toBeNull();
    expect(solved!.temperature).toBeGreaterThan(0);
    expect(solved!.tint).toBeGreaterThan(0);

    const pixel = new Uint8ClampedArray([...sample, 255]);
    adjustPixels(pixel, { ...neutral, ...solved! }, 1);
    expect(Math.abs(pixel[0] - pixel[1])).toBeLessThanOrEqual(2);
    expect(Math.abs(pixel[1] - pixel[2])).toBeLessThanOrEqual(2);
  });

  it("rejects pure black and blown white patches", () => {
    expect(solveWhiteBalance(3, 4, 3)).toBeNull();
    expect(solveWhiteBalance(253, 254, 255)).toBeNull();
  });

  it("clamps extreme color casts safely within [-100, 100]", () => {
    const extreme = solveWhiteBalance(240, 80, 30);
    expect(extreme).not.toBeNull();
    expect(extreme!.temperature).toBeGreaterThanOrEqual(-100);
    expect(extreme!.temperature).toBeLessThanOrEqual(100);
    expect(extreme!.tint).toBeGreaterThanOrEqual(-100);
    expect(extreme!.tint).toBeLessThanOrEqual(100);
  });
});
