import { defaultBrandKit, type BrandKitConfig } from "./brand";
import { DEFAULT_PALETTE, type BrandKitProfile } from "./brandKits";
import { type ProductTemplate } from "./productTemplates";
import { defaultPrefs, type BetiPrefs } from "./prefs";
import {
  DEFAULT_SHORTCUTS,
  isReservedShortcut,
  normalizeCombo,
  type ShortcutMap,
} from "./shortcuts";
import type { Counts } from "./workspaceBackup";
export type Resources = {
  brandKit: BrandKitConfig;
  prefs: Partial<BetiPrefs>;
  brandKits?: BrandKitProfile[];
  templates?: ProductTemplate[];
  shortcuts?: ShortcutMap;
};
const keys = {
  brandKit: "beti:brand-kit",
  brandKits: "beti:brand-kits",
  templates: "beti:product-templates",
  shortcuts: "beti:shortcuts",
  prefs: "beti:prefs",
};
type Key = keyof Resources;
function read<T>(k: Key, fallback: T): T {
  const raw = localStorage.getItem(keys[k]);
  if (raw === null) return fallback;
  const value = JSON.parse(raw);
  verify(value && typeof value === "object");
  return value;
}
function portable(p: Partial<BetiPrefs>) {
  const { stageTone, exportFormat, exportQuality, backupReminderDays } = p;
  return { stageTone, exportFormat, exportQuality, backupReminderDays };
}
function legacyKit(brand: BrandKitConfig): BrandKitProfile {
  return {
    ...brand,
    id: "kit-default",
    name: brand.text || "Primary Brand Kit",
    palette: DEFAULT_PALETTE,
    isDefault: true,
  };
}
export function captureResources(): Resources {
  const brandKit = read("brandKit", defaultBrandKit);
  return {
    brandKit,
    brandKits: read("brandKits", [legacyKit(brandKit)]),
    templates: read("templates", []),
    shortcuts: read("shortcuts", DEFAULT_SHORTCUTS),
    prefs: portable({ ...defaultPrefs, ...read("prefs", {}) }),
  };
}
function verify(ok: unknown): asserts ok {
  if (!ok)
    throw Error(
      "Invalid workspace Brand Kit, template, shortcut or preference.",
    );
}
function range(v: unknown, min = 0, max = 100) {
  return typeof v === "number" && v >= min && v <= max;
}
function color(s: string) {
  return typeof s === "string" && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(s);
}
function named(s: string) {
  return typeof s === "string" && s.trim() && s.length <= 256;
}
function unique(items: { id: string }[]) {
  verify(
    Array.isArray(items) &&
      items.length <= 1000 &&
      items.every((i) => named(i.id)) &&
      new Set(items.map((x) => x.id)).size === items.length,
  );
}
async function brand(b: BrandKitConfig) {
  verify(
    typeof b.enabledByDefault === "boolean" &&
      typeof b.text === "string" &&
      b.text.length <= 256 &&
      typeof b.logoDataUrl === "string" &&
      [
        "bottom-right",
        "bottom-left",
        "bottom-center",
        "margin-bottom",
        "top-right",
        "top-left",
      ].includes(b.position) &&
      ["small", "medium", "large"].includes(b.scale) &&
      range(b.opacity) &&
      (b.fontWeight === undefined || [500, 600, 700].includes(b.fontWeight)) &&
      ["light", "dark"].includes(b.tone) &&
      (b.showDateStamp === undefined || typeof b.showDateStamp === "boolean"),
  );
  if (b.logoDataUrl) {
    verify(
      /^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/.test(
        b.logoDataUrl,
      ),
    );
    const img = new Image();
    img.src = b.logoDataUrl;
    await img.decode();
    verify(img.naturalWidth * img.naturalHeight <= 80000000);
  }
}
export async function validateResources(r: Resources, version: number) {
  await brand(r.brandKit);
  const p = r.prefs;
  verify(
    ["linen", "neutral", "dark"].includes(p.stageTone!) &&
      ["image/png", "image/jpeg", "image/webp"].includes(p.exportFormat!) &&
      range(p.exportQuality, 50) &&
      range(p.backupReminderDays, 0, 365),
  );
  if (version === 1) {
    verify(!("brandKits" in r || "templates" in r || "shortcuts" in r));
    return;
  }
  const { brandKits, templates, shortcuts } = r;
  verify(brandKits && templates && shortcuts);
  unique(brandKits);
  unique(templates);
  verify(brandKits.filter((k) => k.isDefault).length === 1);
  for (const k of brandKits) {
    await brand(k);
    verify(named(k.name) && typeof k.isDefault === "boolean");
    unique(k.palette);
    for (const c of k.palette) verify(named(c.name) && color(c.hex));
  }
  validateTemplates(templates);
  verify(
    Object.keys(shortcuts).length === Object.keys(DEFAULT_SHORTCUTS).length,
  );
  const values = Object.keys(DEFAULT_SHORTCUTS).map(
    (k) => shortcuts[k as keyof ShortcutMap],
  );
  verify(
    values.every((v) => named(v) && !isReservedShortcut(v)) &&
      new Set(values.map(normalizeCombo)).size === values.length,
  );
}

// Apply synchronously after the last database request. Compensate on abort or quota failure.
export function resourcePlan(
  r: Resources,
  replace: boolean,
  stats: Record<Key, Counts>,
) {
  const undo: (() => void)[] = [];
  function put(k: Key, data: unknown) {
    const key = keys[k],
      before = localStorage.getItem(key),
      after = JSON.stringify(data);
    if (before === after) return;
    localStorage.setItem(key, after);
    undo.push(() => {
      if (localStorage.getItem(key) !== after)
        throw Error("Settings changed in another tab during rollback.");
      if (before === null) localStorage.removeItem(key);
      else localStorage.setItem(key, before);
    });
  }
  function choose(k: Key, exists: boolean) {
    stats[k][exists ? (replace ? "replaced" : "preserved") : "imported"]++;
    return replace || !exists;
  }
  function merge<T extends { id: string }>(
    key: "templates" | "brandKits",
    previous: T[],
    incoming: T[],
  ) {
    unique(previous);
    const map = new Map(previous.map((x) => [x.id, x]));
    for (const item of incoming)
      if (choose(key, map.has(item.id))) map.set(item.id, item);
    return Array.from(map.values());
  }
  return {
    apply() {
      const has = (k: Key) => localStorage.getItem(keys[k]) !== null;
      const old = read<BrandKitProfile[]>(
        "brandKits",
        has("brandKit") ? [legacyKit(read("brandKit", defaultBrandKit))] : [],
      );
      const incoming = r.brandKits ?? [legacyKit(r.brandKit)];
      const kits = merge("brandKits", old, incoming);
      const active = (!replace && old.length ? old : incoming).find(
        (x) => x.isDefault,
      );
      verify(active);
      put(
        "brandKits",
        kits.map((k) =>
          k.isDefault === (k.id === active.id)
            ? k
            : { ...k, isDefault: k.id === active.id },
        ),
      );
      if (choose("brandKit", has("brandKit"))) put("brandKit", r.brandKit);
      if (r.templates?.length)
        put(
          "templates",
          merge(
            "templates",
            read<ProductTemplate[]>("templates", []),
            r.templates,
          ),
        );
      if (r.shortcuts && choose("shortcuts", has("shortcuts")))
        put("shortcuts", r.shortcuts);
      if (choose("prefs", has("prefs")))
        put("prefs", {
          ...defaultPrefs,
          ...read("prefs", {}),
          ...portable(r.prefs),
        });
    },
    rollback() {
      const errors = [];
      for (const restore of undo.reverse())
        try {
          restore();
        } catch (e) {
          errors.push(e);
        }
      if (errors.length)
        throw new AggregateError(
          errors,
          "Workspace database rolled back. Check local settings.",
        );
    },
  };
}

export function validateTemplates(templates: ProductTemplate[]) {
  unique(templates);
  for (const t of templates) {
    verify(
      named(t.name) &&
        range(t.width, 1, 16384) &&
        range(t.height, 1, 16384) &&
        t.width * t.height <= 80000000 &&
        Number.isInteger(t.width) &&
        Number.isInteger(t.height) &&
        color(t.backgroundColor) &&
        color(t.borderColor) &&
        range(t.marginPct) &&
        range(t.safeAreaPct) &&
        range(t.borderWidthPx, 0, 1024) &&
        range(t.productScalePct, 0, 500) &&
        range(t.offsetXPct, -100) &&
        range(t.offsetYPct, -100) &&
        typeof t.includeBrandWatermark === "boolean",
    );
    verify(t.kitId === undefined || named(t.kitId));
    verify(t.cleanDetail === undefined || typeof t.cleanDetail === "boolean");
    verify(t.rounded === undefined || typeof t.rounded === "boolean");
    if (t.fields !== undefined)
      for (const key of ["brand", "product", "dimensions"] as const)
        verify(
          typeof t.fields?.[key] === "string" && t.fields[key].length <= 256,
        );
    if (t.cleanup !== undefined) {
      const c = t.cleanup;
      verify(
        c &&
          typeof c.enabled === "boolean" &&
          color(c.sampleHex) &&
          color(c.targetHex) &&
          range(c.threshold, 0, 80) &&
          range(c.feather, 0, 40) &&
          range(c.protectCenterPct, 0, 85),
      );
    }
    unique(t.textLayers);
    for (const l of t.textLayers)
      verify(
        (l.locked === undefined || typeof l.locked === "boolean") &&
          typeof l.text === "string" &&
          l.text.length <= 10000 &&
          range(l.xPct) &&
          range(l.yPct) &&
          range(l.fontSizePct) &&
          [500, 600, 700].includes(l.fontWeight) &&
          color(l.color) &&
          ["left", "center", "right"].includes(l.align) &&
          range(l.letterSpacing, -100) &&
          range(l.lineHeight, 0, 20) &&
          range(l.opacity) &&
          range(l.rotation, -360, 360),
      );
  }
}
