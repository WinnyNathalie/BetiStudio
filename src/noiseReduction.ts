export type DenoiseConfig = {
  /** Luminance noise reduction 0..100 */
  luminance: number;
  /** Color (chroma) noise reduction 0..100 */
  color: number;
  /** Edge detail preservation 0..100 (higher preserves sharper edges) */
  detail: number;
};

/**
 * Edge-aware 3x3 bilateral luminance and chroma noise reduction.
 * Preserves strong edges while smoothing flat noisy regions.
 */
export function applyNoiseReduction(
  pixels: Uint8ClampedArray,
  width: number,
  config: DenoiseConfig,
): void {
  const lumaStrength = Math.max(0, Math.min(100, config.luminance)) / 100;
  const colorStrength = Math.max(0, Math.min(100, config.color)) / 100;
  if (lumaStrength <= 0 && colorStrength <= 0) return;

  const height = Math.floor(pixels.length / (4 * width));
  if (width < 3 || height < 3) return;

  const src = new Uint8ClampedArray(pixels);
  const edgeThreshold = 12 + (100 - Math.max(0, Math.min(100, config.detail))) * 0.45;
  const invSigma2 = 1 / (2 * edgeThreshold * edgeThreshold);

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      if (!src[idx + 3]) continue;
      const cr = src[idx],
        cg = src[idx + 1],
        cb = src[idx + 2];
      const cy = 0.299 * cr + 0.587 * cg + 0.114 * cb;

      let sumY = 0,
        sumW = 0;
      let sumCb = 0,
        sumCr = 0,
        sumCW = 0;

      for (let dy = -1; dy <= 1; dy++) {
        const row = (y + dy) * width;
        for (let dx = -1; dx <= 1; dx++) {
          const nIdx = (row + x + dx) * 4;
          if (!src[nIdx + 3]) continue;
          const nr = src[nIdx],
            ng = src[nIdx + 1],
            nb = src[nIdx + 2];
          const ny = 0.299 * nr + 0.587 * ng + 0.114 * nb;
          const diff = ny - cy;
          const w = Math.exp(-(diff * diff) * invSigma2);
          sumY += ny * w;
          sumW += w;

          const cw = dx === 0 && dy === 0 ? 2 : 1;
          sumCb += (nb - ny) * cw;
          sumCr += (nr - ny) * cw;
          sumCW += cw;
        }
      }

      const avgY = sumW > 0 ? sumY / sumW : cy;
      const outY = cy + (avgY - cy) * lumaStrength;

      const curCb = cb - cy;
      const curCr = cr - cy;
      const avgCb = sumCW > 0 ? sumCb / sumCW : curCb;
      const avgCr = sumCW > 0 ? sumCr / sumCW : curCr;
      const outCb = curCb + (avgCb - curCb) * colorStrength;
      const outCr = curCr + (avgCr - curCr) * colorStrength;

      pixels[idx] = Math.round(outY + outCr);
      pixels[idx + 1] = Math.round(outY - 0.509 * outCr - 0.194 * outCb);
      pixels[idx + 2] = Math.round(outY + outCb);
    }
  }
}
