export type RetouchSpot = {
  id: string;
  mode: "heal" | "clone";
  /** Normalized 0..1 coordinates */
  targetX: number;
  targetY: number;
  sourceX: number;
  sourceY: number;
  /** Radius as % of image short side (0.5..15) */
  radiusPct: number;
  /** Feather 0..100 */
  feather: number;
  /** Opacity 10..100 */
  opacity: number;
};

/**
 * Applies non-destructive Clone Stamp and Healing/Spot Removal patches.
 * Clone copies feathered pixels directly; Heal matches target local luminance
 * while transferring source texture detail.
 */
export function applyRetouchSpots(
  pixels: Uint8ClampedArray,
  width: number,
  spots: RetouchSpot[],
): void {
  if (!spots.length) return;
  const height = Math.floor(pixels.length / (4 * width));
  if (!width || !height) return;
  const shortSide = Math.min(width, height);

  for (const spot of spots) {
    const radius = Math.max(2, Math.round((shortSide * spot.radiusPct) / 100));
    const tx = Math.round(spot.targetX * width);
    const ty = Math.round(spot.targetY * height);
    const sx = Math.round(spot.sourceX * width);
    const sy = Math.round(spot.sourceY * height);
    const opacity = Math.max(0.05, Math.min(1, spot.opacity / 100));
    const featherFrac = Math.max(0.05, Math.min(0.95, spot.feather / 100));
    const innerR = radius * (1 - featherFrac);
    const snapshot = new Uint8ClampedArray(pixels);

    let tMeanR = 0,
      tMeanG = 0,
      tMeanB = 0,
      sMeanR = 0,
      sMeanG = 0,
      sMeanB = 0,
      count = 0;

    if (spot.mode === "heal") {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx * dx + dy * dy > radius * radius) continue;
          const px = tx + dx,
            py = ty + dy;
          const qx = sx + dx,
            qy = sy + dy;
          if (px < 0 || px >= width || py < 0 || py >= height) continue;
          if (qx < 0 || qx >= width || qy < 0 || qy >= height) continue;
          const ti = (py * width + px) * 4;
          const si = (qy * width + qx) * 4;
          tMeanR += snapshot[ti];
          tMeanG += snapshot[ti + 1];
          tMeanB += snapshot[ti + 2];
          sMeanR += snapshot[si];
          sMeanG += snapshot[si + 1];
          sMeanB += snapshot[si + 2];
          count++;
        }
      }
      if (count > 0) {
        tMeanR /= count;
        tMeanG /= count;
        tMeanB /= count;
        sMeanR /= count;
        sMeanG /= count;
        sMeanB /= count;
      }
    }

    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > radius) continue;
        const px = tx + dx,
          py = ty + dy;
        const qx = sx + dx,
          qy = sy + dy;
        if (px < 0 || px >= width || py < 0 || py >= height) continue;
        if (qx < 0 || qx >= width || qy < 0 || qy >= height) continue;

        const weight =
          dist <= innerR
            ? 1
            : 1 - (dist - innerR) / Math.max(1e-4, radius - innerR);
        const blend = weight * weight * (3 - 2 * weight) * opacity;

        const ti = (py * width + px) * 4;
        const si = (qy * width + qx) * 4;
        const sr =
          spot.mode === "heal"
            ? snapshot[si] + (tMeanR - sMeanR)
            : snapshot[si];
        const sg =
          spot.mode === "heal"
            ? snapshot[si + 1] + (tMeanG - sMeanG)
            : snapshot[si + 1];
        const sb =
          spot.mode === "heal"
            ? snapshot[si + 2] + (tMeanB - sMeanB)
            : snapshot[si + 2];

        pixels[ti] = Math.round(snapshot[ti] + (sr - snapshot[ti]) * blend);
        pixels[ti + 1] = Math.round(
          snapshot[ti + 1] + (sg - snapshot[ti + 1]) * blend,
        );
        pixels[ti + 2] = Math.round(
          snapshot[ti + 2] + (sb - snapshot[ti + 2]) * blend,
        );
      }
    }
  }
}
