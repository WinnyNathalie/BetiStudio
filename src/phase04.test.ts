import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyDisabledGroups } from "./adjustmentGroups";
import { initialEdit } from "./engine";
import {
  clearRecentPresets,
  loadRecentPresets,
  recordRecentPreset,
  removeRecentPreset,
} from "./recentPresets";
import { applySelectivePaste, extractSelectiveCopy } from "./selectiveCopy";
import {
  DEFAULT_SHORTCUTS,
  findShortcutConflict,
  isReservedShortcut,
  loadShortcuts,
  saveShortcuts,
} from "./shortcuts";

describe("selective copy and paste (FR-05)", () => {
  it("copies and pastes only selected categories without altering other groups", () => {
    const src = initialEdit();
    src.adjustments.exposure = 1.2;
    src.adjustments.temperature = 25;
    src.ratio = "4:5";

    const clip = extractSelectiveCopy(src, ["light"]);
    const target = initialEdit();
    target.adjustments.temperature = -10;
    target.ratio = "1:1";

    const pasted = applySelectivePaste(target, clip);
    expect(pasted.adjustments.exposure).toBe(1.2);
    expect(pasted.adjustments.temperature).toBe(-10);
    expect(pasted.ratio).toBe("1:1");
  });
});

describe("temporary disable adjustment groups (FR-08)", () => {
  it("zeroes disabled groups without mutating underlying edit values", () => {
    const edit = initialEdit();
    edit.adjustments.exposure = 0.8;
    edit.adjustments.saturation = 35;

    const bypassed = applyDisabledGroups(edit, new Set(["Light"]));
    expect(bypassed.adjustments.exposure).toBe(0);
    expect(bypassed.adjustments.saturation).toBe(35);
    expect(edit.adjustments.exposure).toBe(0.8);
  });
});

describe("recent presets & custom shortcuts (FR-09 & FR-10)", () => {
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

  it("tracks deduplicated recent presets and supports remove/clear", () => {
    recordRecentPreset("a");
    recordRecentPreset("b");
    recordRecentPreset("a");
    expect(loadRecentPresets()).toEqual(["a", "b"]);
    removeRecentPreset("a");
    expect(loadRecentPresets()).toEqual(["b"]);
    clearRecentPresets();
    expect(loadRecentPresets()).toEqual([]);
  });

  it("detects shortcut conflicts and protects browser-reserved bindings", () => {
    expect(isReservedShortcut("mod+w")).toBe(true);
    expect(isReservedShortcut("f")).toBe(false);
    expect(findShortcutConflict(DEFAULT_SHORTCUTS, "fullscreen", "s")).toBe(
      "splitToggle",
    );
    saveShortcuts({ ...DEFAULT_SHORTCUTS, fullscreen: "g" });
    expect(loadShortcuts().fullscreen).toBe("g");
  });
});
