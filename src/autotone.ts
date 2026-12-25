export type AutoToneResult = {
  exposure: number;
  contrast: number;
  highlights: number;
  shadows: number;
  whites: number;
  blacks: number;
};

const clampRange = (v: number, min: number, max: number) => {
  const r = Math.round(v);
  return r === 0 ? 0 : Math.max(min, Math.min(max, r));
};

function percentileBin(bins: Uint32Array, total: number, fraction: number) {
  const target = total * fraction;
  let acc = 0;
  for (let i = 0; i < 256; i++) {
    acc += bins[i];
    if (acc >= target) return i;
  }
  return 255;
}

export function computeAutoToneFromBins(
  bins: Uint32Array,
  total: number,
): AutoToneResult {
  if (total <= 0) {
    return {
      exposure: 0,
      contrast: 0,
      highlights: 0,
      shadows: 0,
      whites: 0,
      blacks: 0,
    };
  }

  const p1 = percentileBin(bins, total, 0.01);
  const p20 = percentileBin(bins, total, 0.2);
  const p50 = percentileBin(bins, total, 0.5);
  const p85 = percentileBin(bins, total, 0.85);
  const p99 = percentileBin(bins, total, 0.99);

  // Target balanced midtone around sRGB 122 while avoiding over-brightening dark scenes.
  const rawEv = ((122 - p50) / 128) * 0.95;
  const exposure =
    Math.round(Math.max(-1.1, Math.min(1.1, rawEv)) * 20) / 20 || 0;

  // Dynamic range spread between 1st and 99th percentile.
  const spread = p99 - p1;
  const contrast =
    spread < 150
      ? clampRange(((175 - spread) / 175) * 24, 4, 20)
      : spread > 238
        ? -4
        : 4;

  // Recover hot highlights when upper percentiles sit near clipping.
  const highlights =
    p99 >= 246
      ? clampRange(-((p99 - 230) * 1.4), -38, -8)
      : p85 > 205
        ? -14
        : 0;

  // Open heavy shadows when lower quartile is dark.
  const shadows =
    p20 < 62 ? clampRange((64 - p20) * 0.65, 6, 36) : 0;

  // Anchor true white and black points when histogram is narrow.
  const whites =
    p99 < 232 ? clampRange((238 - p99) * 0.45, 4, 26) : p99 >= 253 ? -8 : 0;
  const blacks =
    p1 > 20 ? clampRange(-((p1 - 14) * 0.45), -24, -4) : p1 <= 2 ? 4 : 0;

  return {
    exposure,
    contrast,
    highlights,
    shadows,
    whites,
    blacks,
  };
}

export function analyzeBitmapAutoTone(bitmap: ImageBitmap): AutoToneResult {
  const scale = Math.min(1, 420 / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return computeAutoToneFromBins(new Uint32Array(256), 0);

  ctx.drawImage(bitmap, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const bins = new Uint32Array(256);
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 16) continue;
    const luma = Math.min(
      255,
      Math.max(
        0,
        Math.round(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]),
      ),
    );
    bins[luma] += 1;
    total += 1;
  }
  return computeAutoToneFromBins(bins, total);
}
