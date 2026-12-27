import { hexToRgb } from "./brandKits";

export type BackgroundCleanupConfig = {
  enabled: boolean;
  /** Sampled background color to clean (default near-white #F5F5F5). */
  sampleHex: string;
  /** Target replacement background color (default pure white #FFFFFF). */
  targetHex: string;
  /** Color distance threshold (0..80). */
  threshold: number;
  /** Soft edge transition width (0..40). */
  feather: number;
  /** Elliptical center protection radius % (0..85) to protect white/reflective products. */
  protectCenterPct: number;
};

export const defaultBackgroundCleanup: BackgroundCleanupConfig = {
  enabled: false,
  sampleHex: "#F0F0F0",
  targetHex: "#FFFFFF",
  threshold: 24,
  feather: 14,
  protectCenterPct: 45,
};

/**
 * Non-destructive color-threshold background cleanup with feathered transition
 * and center product protection. Not semantic AI segmentation.
 */
export function applyBackgroundCleanup(
  pixels: Uint8ClampedArray,
  width: number,
  config: BackgroundCleanupConfig,
): void {
  if (!config.enabled || config.threshold <= 0) return;
  const sample = hexToRgb(config.sampleHex) ?? { r: 240, g: 240, b: 240 };
  const target = hexToRgb(config.targetHex) ?? { r: 255, g: 255, b: 255 };
  const height = Math.max(1, Math.floor(pixels.length / (4 * width)));
  const thresh = Math.max(1, config.threshold);
  const feather = Math.max(1, config.feather);
  const protectR = Math.max(0, Math.min(85, config.protectCenterPct)) / 100;
  const cx = width / 2;
  const cy = height / 2;

  for (let y = 0; y < height; y++) {
    const ny = (y - cy) / Math.max(1, cy);
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      if (!pixels[idx + 3]) continue;

      const dr = pixels[idx] - sample.r;
      const dg = pixels[idx + 1] - sample.g;
      const db = pixels[idx + 2] - sample.b;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      if (dist >= thresh + feather) continue;

      let blend = dist <= thresh ? 1 : 1 - (dist - thresh) / feather;

      if (protectR > 0) {
        const nx = (x - cx) / Math.max(1, cx);
        const rad = Math.sqrt(nx * nx + ny * ny);
        if (rad < protectR) {
          continue;
        }
        const protectFade = Math.min(1, (rad - protectR) / 0.18);
        blend *= protectFade;
      }

      if (blend <= 0) continue;
      pixels[idx] = Math.round(pixels[idx] + (target.r - pixels[idx]) * blend);
      pixels[idx + 1] = Math.round(
        pixels[idx + 1] + (target.g - pixels[idx + 1]) * blend,
      );
      pixels[idx + 2] = Math.round(
        pixels[idx + 2] + (target.b - pixels[idx + 2]) * blend,
      );
    }
  }
}
