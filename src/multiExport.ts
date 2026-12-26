import { Zip, ZipPassThrough } from "fflate";
import {
  drawBrandWatermark,
  hasBrandContent,
  matteColors,
  type BrandKitConfig,
  type MatteColor,
} from "./brand";
import { render, type Edit } from "./engine";
import { formatFilename } from "./fileNaming";
import { encodeToTargetSize } from "./targetSize";

export type ExportProfile = {
  id: string;
  label: string;
  width: number;
  height: number;
  fit: "fit" | "fill";
  matte: MatteColor;
};

export const DEFAULT_EXPORT_PROFILES: ExportProfile[] = [
  {
    id: "marketplace-1200",
    label: "Marketplace 1200 × 1200",
    width: 1200,
    height: 1200,
    fit: "fit",
    matte: "white",
  },
  {
    id: "square-1080",
    label: "Square 1080 × 1080",
    width: 1080,
    height: 1080,
    fit: "fit",
    matte: "linen",
  },
  {
    id: "portrait-1080x1350",
    label: "Portrait 1080 × 1350 (4:5)",
    width: 1080,
    height: 1350,
    fit: "fit",
    matte: "linen",
  },
  {
    id: "story-1080x1920",
    label: "Story 1080 × 1920 (9:16)",
    width: 1080,
    height: 1920,
    fit: "fit",
    matte: "charcoal",
  },
  {
    id: "landscape-1200x630",
    label: "Landscape 1200 × 630",
    width: 1200,
    height: 630,
    fit: "fill",
    matte: "white",
  },
];

export function composeProfileCanvas(
  source: HTMLCanvasElement,
  profile: ExportProfile,
  brand?: BrandKitConfig | null,
  logoImage?: HTMLImageElement | ImageBitmap | null,
): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = profile.width;
  out.height = profile.height;
  const ctx = out.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable.");

  ctx.fillStyle = matteColors[profile.matte];
  ctx.fillRect(0, 0, out.width, out.height);

  let drawX = 0;
  let drawY = 0;
  let drawW = out.width;
  let drawH = out.height;

  if (profile.fit === "fit") {
    const margin = 0.04;
    const availW = out.width * (1 - margin * 2);
    const availH = out.height * (1 - margin * 2);
    const scale = Math.min(availW / source.width, availH / source.height);
    drawW = Math.max(1, Math.round(source.width * scale));
    drawH = Math.max(1, Math.round(source.height * scale));
    drawX = Math.round((out.width - drawW) / 2);
    drawY = Math.round((out.height - drawH) / 2);
    ctx.drawImage(source, drawX, drawY, drawW, drawH);
  } else {
    // Center-crop fill without stretching or distortion.
    const scale = Math.max(out.width / source.width, out.height / source.height);
    const sw = out.width / scale;
    const sh = out.height / scale;
    const sx = (source.width - sw) / 2;
    const sy = (source.height - sh) / 2;
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, out.width, out.height);
  }

  if (brand && (hasBrandContent(brand) || logoImage)) {
    drawBrandWatermark(
      ctx,
      { x: drawX, y: drawY, width: drawW, height: drawH },
      brand,
      logoImage,
      { width: out.width, height: out.height },
      profile.matte,
    );
  }
  return out;
}

export async function exportMultiSizeZip({
  bitmap,
  edit,
  projectName,
  profiles,
  format,
  quality,
  targetBytes,
  namingTemplate,
  brand,
  logoImage,
  signal,
  onProgress,
}: {
  bitmap: ImageBitmap;
  edit: Edit;
  projectName: string;
  profiles: ExportProfile[];
  format: string;
  quality: number;
  targetBytes: number | null;
  namingTemplate: string;
  brand?: BrandKitConfig | null;
  logoImage?: HTMLImageElement | ImageBitmap | null;
  signal?: AbortSignal;
  onProgress?: (label: string, done: number, total: number) => void;
}): Promise<{ blob: Blob; exported: number; failed: string[] }> {
  const chunks: Blob[] = [];
  const archive = new Zip((err, data) => {
    if (err) throw err;
    chunks.push(new Blob([new Uint8Array(data)]));
  });
  const ext =
    format === "image/png" ? "png" : format === "image/webp" ? "webp" : "jpg";
  const usedNames = new Set<string>();
  const failed: string[] = [];
  let exported = 0;

  const maxNeeded = Math.max(
    1200,
    ...profiles.map((p) => Math.max(p.width, p.height)),
  );
  const rendered = render(bitmap, edit, maxNeeded);

  try {
    for (let i = 0; i < profiles.length; i++) {
      if (signal?.aborted) break;
      const profile = profiles[i];
      onProgress?.(`Exporting ${profile.label}…`, i + 1, profiles.length);
      try {
        const composed = composeProfileCanvas(
          rendered,
          profile,
          brand,
          logoImage,
        );
        const res = await encodeToTargetSize(
          composed,
          format,
          quality / 100,
          targetBytes,
        );
        composed.width = 0;
        composed.height = 0;
        const bytes = new Uint8Array(await res.blob.arrayBuffer());
        const fileName = formatFilename(
          namingTemplate || "{project}-{width}x{height}",
          {
            original: projectName,
            project: projectName,
            index: i,
            width: profile.width,
            height: profile.height,
            ratio: `${profile.width}x${profile.height}`,
            brand: brand?.text,
            format: ext,
          },
          ext,
          usedNames,
        );
        const entry = new ZipPassThrough(fileName);
        archive.add(entry);
        entry.push(bytes, true);
        exported += 1;
      } catch (e) {
        failed.push(
          `${profile.label}: ${e instanceof Error ? e.message : "failed"}`,
        );
      }
    }
  } finally {
    rendered.width = 0;
    rendered.height = 0;
  }

  archive.end();
  return {
    blob: new Blob(chunks, { type: "application/zip" }),
    exported,
    failed,
  };
}
