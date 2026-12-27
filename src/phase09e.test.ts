import { it, expect, vi, afterEach } from "vitest";
import {
  BUILTIN_PRODUCT_TEMPLATES as builtins,
  isDetail,
  useWatermark,
  saveProductTemplates,
} from "./productTemplates";
import { validateTemplates } from "./workspaceResources";
import {
  createBrandKitProfile,
  saveBrandKits,
  loadBrandKits,
} from "./brandKits";
import { defaultBackgroundCleanup } from "./backgroundCleanup";

afterEach(() => vi.unstubAllGlobals());
it("keeps near-white cleanup opt-in for all built-in product layouts", () => {
  expect(defaultBackgroundCleanup.enabled).toBe(false);
  for (const template of builtins)
    expect(template.cleanup?.enabled ?? defaultBackgroundCleanup.enabled).toBe(false);
});
it("prevents watermark even on duplicated detail with stale flags", () => {
  const detail = { ...builtins[1], id: "copy", includeBrandWatermark: true };
  expect(isDetail(detail)).toBe(true);
  expect(useWatermark(detail)).toBe(false);
  expect(useWatermark(builtins[0])).toBe(true);
});
it("rejects invalid sizes, cleanup, typography and tokens in portable templates", () => {
  for (const patch of [
    { width: Infinity },
    { height: -1 },
    { width: 12000, height: 12000 },
    { cleanup: { ...defaultBackgroundCleanup, threshold: 500 } },
    { fields: { product: 123 } },
    { textLayers: [{ ...builtins[0].textLayers[0], locked: 1 }] },
  ]) {
    expect(() =>
      validateTemplates([{ ...builtins[0], ...patch }] as typeof builtins),
    ).toThrow();
  }
});
it("keeps malformed saved template collections intact", () => {
  const setItem = vi.fn();
  vi.stubGlobal("localStorage", { getItem: () => "{bad", setItem });
  expect(() => saveProductTemplates(builtins)).toThrow();
  expect(setItem).not.toHaveBeenCalled();
});
it("restores legacy kit after a quota failure and preserves empty palettes", () => {
  const k = createBrandKitProfile("Silver");
  k.isDefault = true;
  k.palette = [];
  let legacy = "original";
  vi.stubGlobal("localStorage", {
    getItem: (key: string) =>
      key.endsWith("kits") ? JSON.stringify([k]) : legacy,
    setItem: (key: string, v: string) => {
      if (key.endsWith("kits")) throw Error("quota");
      legacy = v;
    },
  });
  expect(loadBrandKits()[0].palette).toEqual([]);
  expect(() => saveBrandKits([k])).toThrow();
  expect(legacy).toBe("original");
});
