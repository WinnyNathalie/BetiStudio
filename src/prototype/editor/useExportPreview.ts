import { useEffect, useState } from "react";
import {
  composeExportCanvas,
  hasBrandContent,
  type BrandKitConfig,
  type FrameStyle,
  type MatteColor,
} from "../../brand";
import { render, type Edit } from "../../engine";

export function useExportPreview({
  exportOpen,
  bitmap,
  edit,
  frameStyle,
  matteColor,
  applyBrand,
  brandKit,
  logoImage,
  format,
  quality,
  invalid,
  baseOutput,
  output,
}: {
  exportOpen: boolean;
  bitmap: ImageBitmap | null;
  edit: Edit;
  frameStyle: FrameStyle;
  matteColor: MatteColor;
  applyBrand: boolean;
  brandKit: BrandKitConfig;
  logoImage: HTMLImageElement | null;
  format: string;
  quality: number;
  invalid: boolean;
  baseOutput: { width: number; height: number } | null;
  output: { width: number; height: number } | null;
}) {
  const [exportPreviewUrl, setExportPreviewUrl] = useState("");
  const [estimatedBytes, setEstimatedBytes] = useState<number | null>(null);

  const baseW = baseOutput?.width ?? 0;
  const baseH = baseOutput?.height ?? 0;
  const outW = output?.width ?? 0;
  const outH = output?.height ?? 0;

  useEffect(() => {
    if (!exportOpen || !bitmap) {
      setEstimatedBytes(null);
      setExportPreviewUrl("");
      return;
    }
    let alive = true;
    const timer = setTimeout(() => {
      try {
        const thumbBase = render(bitmap, edit, 420);
        const thumbComposed = composeExportCanvas(thumbBase, {
          targetSize:
            !invalid && baseW > 0 && baseH > 0
              ? { width: baseW, height: baseH }
              : undefined,
          frameStyle,
          matteColor,
          brand: applyBrand && hasBrandContent(brandKit) ? brandKit : null,
          logoImage,
        });
        if (alive) {
          setExportPreviewUrl(thumbComposed.toDataURL("image/webp", 0.85));
        }
        if (invalid || !outW || !outH) {
          if (alive) setEstimatedBytes(null);
          return;
        }
        // Estimate file size from the lightweight preview canvas instead of re-encoding full resolution.
        thumbComposed.toBlob(
          (b) => {
            if (!alive) return;
            if (!b) {
              setEstimatedBytes(null);
              return;
            }
            const thumbArea = Math.max(
              1,
              thumbComposed.width * thumbComposed.height,
            );
            const targetArea = Math.max(1, outW * outH);
            if (targetArea <= thumbArea) {
              setEstimatedBytes(b.size);
            } else {
              const exponent = format === "image/png" ? 0.92 : 0.82;
              setEstimatedBytes(
                Math.round(b.size * Math.pow(targetArea / thumbArea, exponent)),
              );
            }
          },
          format,
          quality / 100,
        );
      } catch {
        if (alive) setEstimatedBytes(null);
      }
    }, 100);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [
    exportOpen,
    bitmap,
    edit,
    frameStyle,
    matteColor,
    applyBrand,
    brandKit,
    logoImage,
    format,
    quality,
    invalid,
    baseW,
    baseH,
    outW,
    outH,
  ]);

  return { exportPreviewUrl, estimatedBytes };
}
