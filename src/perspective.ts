export type PerspectiveConfig = {
  /** Vertical keystone -50..50 */
  vertical: number;
  /** Horizontal keystone -50..50 */
  horizontal: number;
  /** Radial lens distortion -50..50 */
  distortion: number;
};

/**
 * Applies non-destructive vertical/horizontal perspective keystone and radial
 * barrel/pincushion distortion via bilinear backward pixel sampling.
 */
export function applyPerspectivePixels(
  pixels: Uint8ClampedArray,
  width: number,
  config: PerspectiveConfig,
): void {
  if (!config.vertical && !config.horizontal && !config.distortion) return;
  const height = Math.floor(pixels.length / (4 * width));
  if (width < 2 || height < 2) return;

  const src = new Uint8ClampedArray(pixels);
  const kv = (config.vertical / 100) * 0.45;
  const kh = (config.horizontal / 100) * 0.45;
  const kd = (config.distortion / 100) * 0.35;
  const halfW = (width - 1) / 2;
  const halfH = (height - 1) / 2;

  for (let y = 0; y < height; y++) {
    const ny = (y - halfH) / Math.max(1, halfH);
    for (let x = 0; x < width; x++) {
      const nx = (x - halfW) / Math.max(1, halfW);

      const scaleX = 1 + kv * ny;
      const scaleY = 1 + kh * nx;
      let sxNorm = nx * scaleX;
      let syNorm = ny * scaleY;

      if (kd !== 0) {
        const r2 = sxNorm * sxNorm + syNorm * syNorm;
        const factor = 1 + kd * r2;
        sxNorm *= factor;
        syNorm *= factor;
      }

      const sx = sxNorm * halfW + halfW;
      const sy = syNorm * halfH + halfH;
      const dstIdx = (y * width + x) * 4;

      if (sx < 0 || sx >= width - 1 || sy < 0 || sy >= height - 1) {
        pixels[dstIdx] = 0;
        pixels[dstIdx + 1] = 0;
        pixels[dstIdx + 2] = 0;
        pixels[dstIdx + 3] = 0;
        continue;
      }

      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      const fx = sx - x0;
      const fy = sy - y0;
      const i00 = (y0 * width + x0) * 4;
      const i10 = i00 + 4;
      const i01 = i00 + width * 4;
      const i11 = i01 + 4;

      for (let c = 0; c < 4; c++) {
        const top = src[i00 + c] + (src[i10 + c] - src[i00 + c]) * fx;
        const bot = src[i01 + c] + (src[i11 + c] - src[i01 + c]) * fx;
        pixels[dstIdx + c] = Math.round(top + (bot - top) * fy);
      }
    }
  }
}
