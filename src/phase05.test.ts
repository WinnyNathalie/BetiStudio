import { describe, expect, it } from "vitest";
import { formatFilename } from "./fileNaming";
import { DEFAULT_EXPORT_PROFILES } from "./multiExport";

describe("smart file naming (FR-30)", () => {
  it("expands all tokens, sanitizes illegal chars, and deduplicates collisions", () => {
    const used = new Set<string>();
    const first = formatFilename(
      "{brand}-{project}-{width}x{height}-{index}",
      {
        original: "raw",
        project: "Kopi / Latte: Special",
        width: 1080,
        height: 1350,
        index: 0,
        brand: "Beti Studio",
        date: "2026-12-26",
        time: "1430",
      },
      "jpg",
      used,
    );
    expect(first).toBe("Beti-Studio-Kopi-Latte-Special-1080x1350-001.jpg");

    const dup = formatFilename(
      "{brand}-{project}-{width}x{height}-{index}",
      {
        original: "raw",
        project: "Kopi / Latte: Special",
        width: 1080,
        height: 1350,
        index: 0,
        brand: "Beti Studio",
      },
      "jpg",
      used,
    );
    expect(dup).toBe("Beti-Studio-Kopi-Latte-Special-1080x1350-001-2.jpg");
  });

  it("preserves Unicode characters and limits filename length", () => {
    const out = formatFilename(
      "{project}-{date}",
      {
        original: "café",
        project: "Café Crème " + "a".repeat(120),
        date: "2026-12-26",
      },
      "webp",
    );
    expect(out.startsWith("Café-Crème-")).toBe(true);
    expect(out.endsWith(".webp")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(105);
  });
});

describe("multi-size export profiles (FR-28)", () => {
  it("defines standard marketplace, social, and landscape profiles", () => {
    expect(DEFAULT_EXPORT_PROFILES.length).toBeGreaterThanOrEqual(5);
    for (const p of DEFAULT_EXPORT_PROFILES) {
      expect(p.width).toBeGreaterThan(0);
      expect(p.height).toBeGreaterThan(0);
    }
  });
});
