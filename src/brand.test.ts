import { describe, expect, it } from "vitest";
import { computeFramedDimensions } from "./brand";
import { parsePresetBundle, serializePresetBundle } from "./prefs";

describe("computeFramedDimensions", () => {
  it("preserves exact dimensions when frameStyle is none", () => {
    expect(computeFramedDimensions(1600, 1200, "none")).toEqual({
      canvasWidth: 1600,
      canvasHeight: 1200,
      drawX: 0,
      drawY: 0,
      drawWidth: 1600,
      drawHeight: 1200,
    });
  });

  it("adds symmetric 4% matte border around photo", () => {
    const res = computeFramedDimensions(1000, 800, "border-4");
    expect(res.canvasWidth).toBe(1064);
    expect(res.canvasHeight).toBe(864);
    expect(res.drawX).toBe(32);
    expect(res.drawY).toBe(32);
    expect(res.drawWidth).toBe(1000);
    expect(res.drawHeight).toBe(800);
  });

  it("fits a landscape photo inside a 4:5 social frame without cropping", () => {
    const res = computeFramedDimensions(1350, 900, "social-4x5");
    expect(res.canvasWidth).toBe(1080);
    expect(res.canvasHeight).toBe(1350);
    expect(res.drawWidth).toBeLessThanOrEqual(1080);
    expect(Math.round((res.drawWidth / res.drawHeight) * 100)).toBe(150);
  });

  it("fits a portrait photo inside a 9:16 story frame without cropping", () => {
    const res = computeFramedDimensions(1080, 1350, "social-9x16");
    expect(res.canvasWidth).toBe(759);
    expect(res.canvasHeight).toBe(1350);
    expect(res.drawHeight).toBeLessThanOrEqual(1350);
  });
});

describe("preset library bundle", () => {
  it("round-trips custom presets and favorites with validation", () => {
    const json = serializePresetBundle(
      [
        {
          id: "custom-1",
          schemaVersion: 1,
          name: "Cafe Morning",
          category: "Custom",
          favorite: true,
          adjustments: { exposure: 0.35, temperature: 14 },
        },
      ],
      ["custom-1", "built-Natural Daylight"],
    );
    const restored = parsePresetBundle(json);
    expect(restored.looks).toHaveLength(1);
    expect(restored.looks[0].name).toBe("Cafe Morning");
    expect(restored.looks[0].adjustments.exposure).toBe(0.35);
    expect(restored.favorites).toEqual(["custom-1", "built-Natural Daylight"]);
  });

  it("rejects out-of-range adjustment values in preset backups", () => {
    const bad = JSON.stringify({
      schemaVersion: 1,
      kind: "beti-preset-library",
      looks: [
        { id: "bad", name: "Broken", adjustments: { exposure: 99 } },
      ],
      favorites: [],
    });
    expect(() => parsePresetBundle(bad)).toThrow();
  });
});
