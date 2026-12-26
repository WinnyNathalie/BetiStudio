import { Zip, ZipPassThrough } from "fflate";
import {
  drawBrandWatermark,
  exportLogo,
  hasBrandContent,
  matteColors,
  type BrandKitConfig,
  type MatteColor,
} from "./brand";
import { validCanvasSize, render, type Edit } from "./engine";
import { formatFilename } from "./fileNaming";
import { encodeToTargetSize } from "./targetSize";

export type ExportProfile = {
  id: string;
  label: string;
  width: number;
  height: number;
  fit: "fit" | "fill" | "source";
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
    const scale = Math.max(
      out.width / source.width,
      out.height / source.height,
    );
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
}) {
  const chunks: Blob[] = [];
  const archive = new Zip((err, data) => {
    if (err) throw err;
    chunks.push(new Blob([new Uint8Array(data)]));
  });
  const ext =
    format === "image/png" ? "png" : format === "image/webp" ? "webp" : "jpg";
  const usedNames = new Set<string>();
  const results: ProfileResult[] = [];
  const check = () => signal?.throwIfAborted();
  let pendingLogo: ReturnType<typeof exportLogo> | undefined;
  let shared: HTMLCanvasElement | undefined;
  const maxNeeded = Math.max(
    1200,
    ...profiles
      .filter((p) => p.fit !== "source" && validCanvasSize(p))
      .map((p) => Math.max(p.width, p.height)),
  );
  try {
    for (const [i, profile] of profiles.entries()) {
      const { label, width, height } = profile;
      if (signal?.aborted) {
        results.push({
          label,
          status: i === 0 ? "cancelled" : "skipped",
          reason: "Cancelled before processing",
        });
        continue;
      }
      let composed: HTMLCanvasElement | undefined;
      try {
        onProgress?.("Exporting " + label + "…", i + 1, profiles.length);
        check();
        if (!validCanvasSize(profile))
          throw Error("Invalid dimensions. Use 1–10,000 px and up to 24 MP.");
        pendingLogo ??= exportLogo(brand, logoImage);
        const logo = await pendingLogo;
        check();
        if (profile.fit === "source") {
          const limit =
            profile.id === "original" ? Infinity : Math.max(width, height);
          composed = render(
            bitmap,
            edit,
            limit,
            false,
            profile.id === "custom",
          );
          if (composed.width !== width || composed.height !== height)
            throw Error("Size does not match crop.");
          if (brand && hasBrandContent(brand))
            drawBrandWatermark(
              composed.getContext("2d")!,
              { x: 0, y: 0, width, height },
              brand,
              logo,
              { width, height },
              profile.matte,
            );
        } else {
          shared ??= render(bitmap, edit, maxNeeded);
          composed = composeProfileCanvas(shared, profile, brand, logo);
        }
        check();
        const res = await encodeToTargetSize(
          composed,
          format,
          quality / 100,
          targetBytes,
          signal,
        );
        check();
        const bytes = new Uint8Array(await res.blob.arrayBuffer());
        check();
        const filename = formatFilename(
          namingTemplate || "{project}-{width}x{height}",
          {
            original: projectName,
            project: projectName,
            index: i,
            width,
            height,
            ratio: profile.fit === "source" ? edit.ratio : width + "x" + height,
            brand: brand?.text,
            format: ext,
          },
          ext,
          usedNames,
        );
        const entry = new ZipPassThrough(filename);
        archive.add(entry);
        entry.push(bytes, true);
        results.push({
          label,
          status: "success",
          filename,
          actualBytes: res.blob.size,
          exceedsTarget: res.exceedsTarget,
        });
      } catch (error) {
        results.push({
          label,
          status: signal?.aborted ? "cancelled" : "failed",
          reason: error instanceof Error ? error.message : "Encoding failed",
        });
      } finally {
        if (composed) composed.width = composed.height = 0;
      }
    }
    const exported = results.filter((r) => r.status === "success").length;
    if (exported && !signal?.aborted) {
      onProgress?.("Finishing ZIP…", profiles.length, profiles.length);
      if (!signal?.aborted) archive.end();
    }
    const cancelled = !!signal?.aborted;
    const blob =
      exported && !cancelled
        ? new Blob(chunks, { type: "application/zip" })
        : null;
    return {
      blob,
      exported,
      results,
      cancelled,
      failed: results
        .filter((r) => r.status === "failed")
        .map((r) => r.label + ": " + r.reason),
    };
  } finally {
    if (shared) shared.width = shared.height = 0;
    archive.terminate();
  }
}
export type ProfileResult = {
  label: string;
  status: "success" | "failed" | "cancelled" | "skipped";
  reason?: string;
  filename?: string;
  actualBytes?: number;
  exceedsTarget?: boolean;
};
export function summarizeProfiles(results: ProfileResult[]) {
  const count = results.filter((r) => r.status === "success").length;
  const details = results.flatMap((r) => {
    if (r.status !== "success")
      return [r.label + " — " + (r.reason ?? r.status)];
    if (r.exceedsTarget)
      return [r.label + " — " + r.actualBytes + " bytes exceeds target"];
    return [];
  });
  return [
    count + " of " + results.length + " outputs exported.",
    ...details,
  ].join(" ");
}
