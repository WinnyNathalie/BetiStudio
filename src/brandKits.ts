import {
  defaultBrandKit,
  loadBrandKit,
  saveBrandKit,
  type BrandKitConfig,
} from "./brand";

export type BrandColor = {
  id: string;
  name: string;
  hex: string;
};

export type BrandKitProfile = BrandKitConfig & {
  id: string;
  name: string;
  isDefault: boolean;
  palette: BrandColor[];
};

const KITS_KEY = "beti:brand-kits";

export const DEFAULT_PALETTE: BrandColor[] = [
  { id: "col-linen", name: "Salt Linen", hex: "#F4F1EC" },
  { id: "col-navy", name: "Studio Navy", hex: "#243B55" },
  { id: "col-ink", name: "Deep Ink", hex: "#16263A" },
  { id: "col-white", name: "Pure White", hex: "#FFFFFF" },
];

export function normalizeHex(raw: string): string | null {
  const clean = raw.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return (
      "#" +
      clean
        .split("")
        .map((c) => c + c)
        .join("")
        .toUpperCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return "#" + clean.toUpperCase();
  }
  return null;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const norm = normalizeHex(hex);
  if (!norm) return null;
  return {
    r: parseInt(norm.slice(1, 3), 16),
    g: parseInt(norm.slice(3, 5), 16),
    b: parseInt(norm.slice(5, 7), 16),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function makeId(prefix: string) {
  return (
    prefix +
    "-" +
    Array.from(crypto.getRandomValues(new Uint32Array(2)), (n) =>
      n.toString(16).padStart(8, "0"),
    ).join("")
  );
}

export function loadBrandKits(): BrandKitProfile[] {
  try {
    const raw = localStorage.getItem(KITS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((k: Partial<BrandKitProfile>, idx: number) => ({
          ...defaultBrandKit,
          ...k,
          id: typeof k.id === "string" && k.id ? k.id : `kit-${idx + 1}`,
          name:
            typeof k.name === "string" && k.name.trim()
              ? k.name.trim().slice(0, 60)
              : `Brand Kit ${idx + 1}`,
          isDefault: Boolean(k.isDefault),
          palette:
            Array.isArray(k.palette)
              ? k.palette
              : [...DEFAULT_PALETTE],
        }));
      }
    }
  } catch {
    // Fall through to single-kit migration.
  }

  // Migrate existing single Brand Kit cleanly without data loss.
  const legacy = loadBrandKit();
  return [
    {
      ...legacy,
      id: "kit-default",
      name: legacy.text.trim() || "Primary Brand Kit",
      isDefault: true,
      palette: [...DEFAULT_PALETTE],
    },
  ];
}

export function saveBrandKits(kits: BrandKitProfile[]): void {
  const existing=localStorage.getItem(KITS_KEY);
  if(existing!==null){
    const stored=JSON.parse(existing);
    if(!Array.isArray(stored)||stored.some(k=>!k||typeof k!=="object"))throw Error("Invalid saved Brand Kits. Existing data kept.");
  }
  const normalized = kits.length
    ? kits
    : [
        {
          ...defaultBrandKit,
          id: "kit-default",
          name: "Primary Brand Kit",
          isDefault: true,
          palette: [...DEFAULT_PALETTE],
        },
      ];
  if (!normalized.some((k) => k.isDefault)) {
    normalized[0] = { ...normalized[0], isDefault: true };
  }
  const active = normalized.find((k) => k.isDefault) ?? normalized[0];
  // Always keep legacy single-kit storage synchronized for backward compatibility.
  const previous=localStorage.getItem("beti:brand-kit");
  saveBrandKit({
    fontWeight:active.fontWeight,
    enabledByDefault: active.enabledByDefault,
    text: active.text,
    logoDataUrl: active.logoDataUrl,
    position: active.position,
    scale: active.scale,
    opacity: active.opacity,
    tone: active.tone,
    showDateStamp: active.showDateStamp,
  });
  try {
    localStorage.setItem(KITS_KEY, JSON.stringify(normalized));
  } catch {
    if(previous===null)localStorage.removeItem("beti:brand-kit");
    else localStorage.setItem("beti:brand-kit",previous);
    throw Error("Browser storage full. Try a smaller logo image.");
  }
}

export function createBrandKitProfile(name: string): BrandKitProfile {
  return {
    ...defaultBrandKit,
    id: makeId("kit"),
    name: name.trim().slice(0, 60) || "New Brand Kit",
    isDefault: false,
    palette: [...DEFAULT_PALETTE],
  };
}

export function duplicateBrandKitProfile(
  source: BrandKitProfile,
): BrandKitProfile {
  return {
    ...source,
    id: makeId("kit"),
    name: (source.name.slice(0, 52) || "Brand Kit") + " copy",
    isDefault: false,
    palette: source.palette.map((c) => ({ ...c })),
  };
}
