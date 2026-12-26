export type ColorRangeMaskConfig = {
  samples: { r: number; g: number; b: number }[];
  tolerance: number; // 5..120
  feather: number; // 0..60
  invert: boolean;
};

export type LumaRangeMaskConfig = {
  minLuma: number; // 0..255
  maxLuma: number; // 0..255
  feather: number; // 0..80
  invert: boolean;
};

export type MaskCombineMode = "add" | "subtract" | "intersect";

export function computeColorRangeMask(
  pixels: Uint8ClampedArray,
  config: ColorRangeMaskConfig,
): Uint8Array {
  const count = Math.floor(pixels.length / 4);
  const out = new Uint8Array(count);
  if (!config.samples.length) return out;
  const tol = Math.max(1, config.tolerance);
  const feather = Math.max(1, config.feather);

  for (let i = 0; i < count; i++) {
    const p = i * 4;
    if (!pixels[p + 3]) continue;
    let bestDist = Infinity;
    for (const s of config.samples) {
      const dr = pixels[p] - s.r;
      const dg = pixels[p + 1] - s.g;
      const db = pixels[p + 2] - s.b;
      const d = Math.sqrt(dr * dr + dg * dg + db * db);
      if (d < bestDist) bestDist = d;
    }
    let w =
      bestDist <= tol
        ? 1
        : bestDist >= tol + feather
          ? 0
          : 1 - (bestDist - tol) / feather;
    if (config.invert) w = 1 - w;
    out[i] = Math.round(w * 255);
  }
  return out;
}

export function computeLumaRangeMask(
  pixels: Uint8ClampedArray,
  config: LumaRangeMaskConfig,
): Uint8Array {
  const count = Math.floor(pixels.length / 4);
  const out = new Uint8Array(count);
  const minL = Math.max(0, Math.min(255, config.minLuma));
  const maxL = Math.max(minL, Math.min(255, config.maxLuma));
  const feather = Math.max(1, config.feather);

  for (let i = 0; i < count; i++) {
    const p = i * 4;
    if (!pixels[p + 3]) continue;
    const lum = 0.2126 * pixels[p] + 0.7152 * pixels[p + 1] + 0.0722 * pixels[p + 2];
    let w = 0;
    if (lum >= minL && lum <= maxL) {
      w = 1;
    } else if (lum < minL && lum >= minL - feather) {
      w = 1 - (minL - lum) / feather;
    } else if (lum > maxL && lum <= maxL + feather) {
      w = 1 - (lum - maxL) / feather;
    }
    if (config.invert) w = 1 - w;
    out[i] = Math.round(w * 255);
  }
  return out;
}

export function combineMaskBuffers(
  base: Uint8Array,
  other: Uint8Array,
  mode: MaskCombineMode,
): Uint8Array {
  const len = Math.min(base.length, other.length);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    if (mode === "add") out[i] = Math.min(255, base[i] + other[i]);
    else if (mode === "subtract") out[i] = Math.max(0, base[i] - other[i]);
    else out[i] = Math.round((base[i] * other[i]) / 255);
  }
  return out;
}
