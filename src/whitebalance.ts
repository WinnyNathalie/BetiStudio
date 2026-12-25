const linear = (v: number) =>
  v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);

const clamp100 = (n: number) => {
  const rounded = Math.round(n);
  if (rounded === 0) return 0;
  return Math.max(-100, Math.min(100, rounded));
};

// Closed-form inverse of engine.ts linear-light channel gains:
// r' = r * (1 + T/300 + M/600), g' = g * (1 - M/300), b' = b * (1 - T/300 + M/600).
export function solveWhiteBalance(
  rSrgb: number,
  gSrgb: number,
  bSrgb: number,
): { temperature: number; tint: number } | null {
  if (
    !Number.isFinite(rSrgb) ||
    !Number.isFinite(gSrgb) ||
    !Number.isFinite(bSrgb)
  )
    return null;
  if (Math.max(rSrgb, gSrgb, bSrgb) < 8) return null;
  if (Math.min(rSrgb, gSrgb, bSrgb) > 250) return null;

  const r = linear(Math.max(0, Math.min(255, rSrgb)) / 255);
  const g = linear(Math.max(0, Math.min(255, gSrgb)) / 255);
  const b = linear(Math.max(0, Math.min(255, bSrgb)) / 255);
  if (r < 1e-4 || g < 1e-4 || b < 1e-4) return null;

  const sum = g / r + g / b;
  const rawTint = (300 * (sum - 2)) / (1 + sum);
  const rawTemp = (450 * (g / r - g / b)) / (1 + sum);

  return {
    temperature: clamp100(rawTemp),
    tint: clamp100(rawTint),
  };
}

export function sampleBitmapNeutral(
  bitmap: ImageBitmap,
  centerOffsetX: number,
  centerOffsetY: number,
  radius = 2,
): { temperature: number; tint: number } | null {
  const cx = Math.round(centerOffsetX + bitmap.width / 2);
  const cy = Math.round(centerOffsetY + bitmap.height / 2);
  if (cx < 0 || cy < 0 || cx >= bitmap.width || cy >= bitmap.height)
    return null;

  const x0 = Math.max(0, cx - radius);
  const y0 = Math.max(0, cy - radius);
  const x1 = Math.min(bitmap.width, cx + radius + 1);
  const y1 = Math.min(bitmap.height, cy + radius + 1);
  const w = x1 - x0;
  const h = y1 - y0;
  if (w <= 0 || h <= 0) return null;

  const patch = document.createElement("canvas");
  patch.width = w;
  patch.height = h;
  const ctx = patch.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(bitmap, x0, y0, w, h, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 16) {
      rSum += data[i];
      gSum += data[i + 1];
      bSum += data[i + 2];
      count += 1;
    }
  }
  if (!count) return null;
  return solveWhiteBalance(rSum / count, gSum / count, bSum / count);
}
