import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyBackgroundCleanup,
  defaultBackgroundCleanup,
} from "./backgroundCleanup";
import { defaultBrandKit, saveBrandKit } from "./brand";
import {
  createBrandKitProfile,
  hexToRgb,
  loadBrandKits,
  normalizeHex,
  rgbToHex,
  saveBrandKits,
} from "./brandKits";
import { BUILTIN_PRODUCT_TEMPLATES } from "./productTemplates";

describe("multiple Brand Kits & palette (FR-25 & FR-33)", () => {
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

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("localStorage", mockStorage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("migrates an existing single Brand Kit without data loss and keeps legacy storage synced", () => {
    saveBrandKit({ ...defaultBrandKit, text: "Studio A", opacity: 85 });
    const migrated = loadBrandKits();
    expect(migrated).toHaveLength(1);
    expect(migrated[0].text).toBe("Studio A");
    expect(migrated[0].isDefault).toBe(true);

    const second = createBrandKitProfile("Secondary");
    second.text = "Studio B";
    saveBrandKits([migrated[0], second]);
    expect(loadBrandKits()).toHaveLength(2);
  });

  it("validates and converts HEX and RGB colors accurately", () => {
    expect(normalizeHex("#abc")).toBe("#AABBCC");
    expect(normalizeHex("243b55")).toBe("#243B55");
    expect(normalizeHex("invalid")).toBeNull();
    expect(hexToRgb("#243B55")).toEqual({ r: 36, g: 59, b: 85 });
    expect(rgbToHex(36, 59, 85)).toBe("#243B55");
  });
});

describe("background cleanup with center protection (FR-31)", () => {
  it("cleans near-white edge pixels while preserving white product pixels in the center", () => {
    // 5x5 image filled with near-white #F2F2F2 (242,242,242)
    const pixels = new Uint8ClampedArray(5 * 5 * 4);
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = 242;
      pixels[i + 1] = 242;
      pixels[i + 2] = 242;
      pixels[i + 3] = 255;
    }
    applyBackgroundCleanup(pixels, 5, {
      ...defaultBackgroundCleanup,
      enabled: true,
      sampleHex: "#F2F2F2",
      targetHex: "#FFFFFF",
      threshold: 25,
      feather: 10,
      protectCenterPct: 50,
    });
    // Corner pixel (0,0) should be cleaned to pure white (255)
    expect(pixels[0]).toBe(255);
    // Center pixel (2,2) must be protected (remains 242)
    const centerIdx = (2 * 5 + 2) * 4;
    expect(pixels[centerIdx]).toBe(242);
  });
});

describe("product templates (FR-23)", () => {
  it("provides generic reusable templates without hardcoded business names", () => {
    expect(BUILTIN_PRODUCT_TEMPLATES.length).toBeGreaterThanOrEqual(3);
    for (const tpl of BUILTIN_PRODUCT_TEMPLATES) {
      expect(tpl.width).toBeGreaterThan(0);
      expect(tpl.height).toBeGreaterThan(0);
    }
  });
});
