import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { neutral } from "./engine";
import {
  loadCopiedAdjustments,
  parsePresetBundle,
  saveCopiedAdjustments,
  serializePresetBundle,
} from "./prefs";
import type { Look } from "./recipes";

function makeLook(i: number, id = `custom-${i}`): Look {
  return {
    id,
    schemaVersion: 1,
    name: `Preset ${i}`,
    category: "Custom",
    favorite: false,
    adjustments: { exposure: 0.25 },
  };
}

describe("preset library bundle (BUG-01)", () => {
  it.each([0, 1, 200, 201, 500])(
    "round-trips %i presets consistently",
    (count) => {
      const items = Array.from({ length: count }, (_, i) => makeLook(i));
      const favs = count > 0 ? [items[0].id] : [];
      const json = serializePresetBundle(items, favs);
      const restored = parsePresetBundle(json);
      expect(restored.looks).toHaveLength(count);
      expect(restored.favorites).toEqual(favs);
    },
  );

  it("enforces the 8 MB limit using UTF-8 byte length rather than UTF-16 char length", () => {
    // 3,000,000 3-byte UTF-8 characters = 9,000,000 bytes (> 8 MB) but only 3,000,000 JS chars (< 8M).
    const multiBytePayload = "\u2603".repeat(3_000_000);
    expect(multiBytePayload.length).toBeLessThan(8 * 1024 * 1024);
    expect(() => parsePresetBundle(multiBytePayload)).toThrow(/8 MB/i);
  });

  it("rejects corrupted JSON without mutating anything", () => {
    expect(() => parsePresetBundle("{not-json")).toThrow(/Invalid JSON/i);
  });

  it("deduplicates duplicate IDs and protects built-in preset IDs", () => {
    const raw = JSON.stringify({
      schemaVersion: 1,
      kind: "beti-preset-library",
      looks: [
        { id: "dup", name: "First", adjustments: { exposure: 0.2 } },
        { id: "dup", name: "Second", adjustments: { exposure: 0.4 } },
        {
          id: "built-Natural Daylight",
          name: "Custom Spoof",
          adjustments: { contrast: 15 },
        },
      ],
      favorites: ["built-Natural Daylight", "built-Warm Cafe"],
    });
    const parsed = parsePresetBundle(raw);
    expect(parsed.looks.map((l) => l.id)).toEqual([
      "dup",
      "dup-2",
      "custom-Natural Daylight",
    ]);
    expect(parsed.favorites).toEqual([
      "custom-Natural Daylight",
      "built-Warm Cafe",
    ]);
  });
});

describe("copied adjustments fallback (BUG-03)", () => {
  const store = new Map<string, string>();
  const storageMock: Storage = {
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
    vi.stubGlobal("localStorage", storageMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns the latest in-memory value when localStorage throws QuotaExceededError", () => {
    saveCopiedAdjustments({ ...neutral, exposure: 1 });
    expect(loadCopiedAdjustments()?.exposure).toBe(1);

    const setSpy = vi.spyOn(storageMock, "setItem").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });

    saveCopiedAdjustments({ ...neutral, exposure: 2 });
    expect(loadCopiedAdjustments()?.exposure).toBe(2);

    setSpy.mockRestore();
    saveCopiedAdjustments({ ...neutral, exposure: -0.5 });
    expect(loadCopiedAdjustments()?.exposure).toBe(-0.5);
  });
});
