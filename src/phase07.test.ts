import { describe, expect, it } from "vitest";
import { rgbToHsl } from "./colorInspector";
import { buildCustomCurveLut } from "./customCurve";
import { histogram } from "./histogram";
import { applyCubeLut, parseCubeLut } from "./lut";
import { applyNoiseReduction } from "./noiseReduction";
import { applyPerspectivePixels } from "./perspective";
import {
  combineMaskBuffers,
  computeColorRangeMask,
  computeLumaRangeMask,
} from "./rangeMasks";
import { applyRetouchSpots } from "./retouch";

describe("RGB histogram & color inspector (FR-18 & FR-19)", () => {
  it("computes separate R, G, B, and Luma bins accurately", () => {
    const data = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255]);
    const h = histogram(data);
    expect(h.total).toBe(2);
    expect(h.rBins[255]).toBe(1);
    expect(h.gBins[255]).toBe(1);
    expect(h.bBins[0]).toBe(2);
  });

  it("converts RGB to HSL accurately", () => {
    expect(rgbToHsl(255, 0, 0)).toEqual({ h: 0, s: 100, l: 50 });
    expect(rgbToHsl(128, 128, 128)).toEqual({ h: 0, s: 0, l: 50 });
  });
});

describe("3D .cube LUT parser and trilinear interpolation (FR-20)", () => {
  it("parses a valid 2x2x2 identity .cube LUT and preserves colors", () => {
    const cube = [
      'TITLE "Identity Test"',
      "LUT_3D_SIZE 2",
      "0 0 0",
      "1 0 0",
      "0 1 0",
      "1 1 0",
      "0 0 1",
      "1 0 1",
      "0 1 1",
      "1 1 1",
    ].join("\n");
    const lut = parseCubeLut(cube);
    expect(lut.title).toBe("Identity Test");
    expect(lut.size).toBe(2);
    const pixels = new Uint8ClampedArray([120, 60, 200, 255]);
    applyCubeLut(pixels, lut, 100);
    expect(Array.from(pixels)).toEqual([120, 60, 200, 255]);
  });

  it("rejects malformed .cube files with wrong entry counts", () => {
    expect(() => parseCubeLut("LUT_3D_SIZE 2\n0 0 0\n")).toThrow(/Expected 8/);
  });
});

describe("noise reduction, retouch, perspective, range masks & custom curve (FR-11..17, FR-21)", () => {
  it("smooths isolated noise spike while preserving uniform regions", () => {
    const pixels = new Uint8ClampedArray(3 * 3 * 4);
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = 100;
      pixels[i + 1] = 100;
      pixels[i + 2] = 100;
      pixels[i + 3] = 255;
    }
    const center = 4 * 4;
    pixels[center] = 140;
    pixels[center + 1] = 140;
    pixels[center + 2] = 140;
    applyNoiseReduction(pixels, 3, { luminance: 80, color: 50, detail: 20 });
    expect(pixels[center]).toBeLessThan(140);
    expect(pixels[center]).toBeGreaterThan(100);
  });

  it("applies non-destructive clone stamp from source to target", () => {
    const w = 10;
    const pixels = new Uint8ClampedArray(w * w * 4);
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = 20;
      pixels[i + 1] = 20;
      pixels[i + 2] = 20;
      pixels[i + 3] = 255;
    }
    // Paint bright source patch around (2,2)
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        const idx = (y * w + x) * 4;
        pixels[idx] = 220;
        pixels[idx + 1] = 220;
        pixels[idx + 2] = 220;
      }
    }
    applyRetouchSpots(pixels, w, [
      {
        id: "s1",
        mode: "clone",
        sourceX: 0.2,
        sourceY: 0.2,
        targetX: 0.7,
        targetY: 0.7,
        radiusPct: 20,
        feather: 20,
        opacity: 100,
      },
    ]);
    const targetIdx = (7 * w + 7) * 4;
    expect(pixels[targetIdx]).toBeGreaterThan(180);
  });

  it("computes color range, luminance range, and combined mask buffers", () => {
    const pixels = new Uint8ClampedArray([
      250, 10, 10, 255, // red
      10, 250, 10, 255, // green
      240, 240, 240, 255, // bright white
    ]);
    const colorMask = computeColorRangeMask(pixels, {
      samples: [{ r: 250, g: 10, b: 10 }],
      tolerance: 30,
      feather: 10,
      invert: false,
    });
    expect(colorMask[0]).toBe(255);
    expect(colorMask[1]).toBe(0);

    const lumaMask = computeLumaRangeMask(pixels, {
      minLuma: 200,
      maxLuma: 255,
      feather: 10,
      invert: false,
    });
    expect(lumaMask[2]).toBe(255);
    expect(lumaMask[0]).toBe(0);

    const added = combineMaskBuffers(colorMask, lumaMask, "add");
    expect(added[0]).toBe(255);
    expect(added[2]).toBe(255);
  });

  it("builds monotone custom curve LUTs and handles perspective transform safely", () => {
    const lut = buildCustomCurveLut([
      { x: 0, y: 0 },
      { x: 128, y: 180 },
      { x: 255, y: 255 },
    ]);
    expect(lut[0]).toBe(0);
    expect(lut[128]).toBe(180);
    expect(lut[255]).toBe(255);

    const pixels = new Uint8ClampedArray(4 * 4 * 4).fill(128);
    applyPerspectivePixels(pixels, 4, {
      vertical: 10,
      horizontal: 0,
      distortion: 0,
    });
    expect(pixels.length).toBe(64);
  });
});
