import { afterEach, describe, expect, it, vi } from "vitest";
import {
  computeFramedDimensions,
  defaultBrandKit,
  loadBrandKit,
  saveBrandKit,
  type FrameStyle,
} from "./brand";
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

  it("leaves wider bottom caption margin in polaroid-4x5 layout", () => {
    const res = computeFramedDimensions(1000, 1000, "polaroid-4x5");
    expect(res.canvasWidth).toBe(800);
    expect(res.canvasHeight).toBe(1000);
    const topSpace = res.drawY;
    const bottomSpace = res.canvasHeight - (res.drawY + res.drawHeight);
    expect(bottomSpace).toBeGreaterThan(topSpace + 40);
  });

  it("creates a 1:1 square canvas for marketplace-1x1", () => {
    const res = computeFramedDimensions(1200, 900, "marketplace-1x1");
    expect(res.canvasWidth).toBe(1200);
    expect(res.canvasHeight).toBe(1200);
    expect(res.drawWidth).toBeLessThan(1200);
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

describe("Brand Kit persistence and all frame styles (BUG-02 & BUG-04)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("persists logos larger than 400 KB and surfaces quota errors cleanly", () => {
    const store = new Map<string, string>();
    const mockStorage: Storage = {
      get length() {
        return store.size;
      },
      clear: () => store.clear(),
      getItem: (k: string) => store.get(k) ?? null,
      key: (i: number) => Array.from(store.keys())[i] ?? null,
      removeItem: (k: string) => {
        store.delete(k);
      },
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };
    vi.stubGlobal("localStorage", mockStorage);

    const largeLogo = "data:image/png;base64," + "A".repeat(470_000);
    saveBrandKit({ ...defaultBrandKit, text: "Studio", logoDataUrl: largeLogo });
    const loaded = loadBrandKit();
    expect(loaded.logoDataUrl.length).toBe(largeLogo.length);
    expect(loaded.text).toBe("Studio");

    vi.spyOn(mockStorage, "setItem").mockImplementation(() => {
      throw new DOMException("Quota", "QuotaExceededError");
    });
    expect(() => saveBrandKit({ ...defaultBrandKit, logoDataUrl: largeLogo })).toThrow(
      /storage full/i,
    );

    mockStorage.getItem = () => "{corrupted";
    expect(loadBrandKit()).toEqual(defaultBrandKit);
  });

  it("computes positive canvas and photo bounds for all 9 frame styles", () => {
    const styles: FrameStyle[] = [
      "none",
      "border-4",
      "border-8",
      "polaroid-4x5",
      "marketplace-1x1",
      "social-4x5",
      "social-1x1",
      "social-9x16",
      "story-blur-9x16",
    ];
    for (const style of styles) {
      const res = computeFramedDimensions(1200, 900, style);
      expect(res.canvasWidth).toBeGreaterThan(0);
      expect(res.canvasHeight).toBeGreaterThan(0);
      expect(res.drawWidth).toBeGreaterThan(0);
      expect(res.drawHeight).toBeGreaterThan(0);
      expect(res.drawX + res.drawWidth).toBeLessThanOrEqual(res.canvasWidth);
      expect(res.drawY + res.drawHeight).toBeLessThanOrEqual(res.canvasHeight);
    }
  });
});
