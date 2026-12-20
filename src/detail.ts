export const detailKeys = ["clarity", "texture", "dehaze"] as const;
type Detail = Record<(typeof detailKeys)[number], number>;

// Maintain alpha-weighted column totals over a moving square. Transparent
// pixels and the area outside the crop contribute neither color nor weight.
function localMean(
  luma: Uint8Array,
  pixels: Uint8ClampedArray,
  width: number,
  radius: number,
  visit: (i: number, mean: number) => void,
) {
  const height = luma.length / width;
  const sums = new Float64Array(width);
  const weights = new Float64Array(width);
  function addRow(y: number, sign: number) {
    if (y < 0 || y >= height) return;
    for (let x = 0, i = y * width; x < width; x++, i++) {
      const weight = sign * pixels[4 * i + 3];
      sums[x] += luma[i] * weight;
      weights[x] += weight;
    }
  }
  for (let row = 0; row < radius; row++) addRow(row, 1);
  for (let y = 0; y < height; y++) {
    addRow(y - radius - 1, -1);
    addRow(y + radius, 1);
    let total = 0,
      weight = 0;
    for (let x = -radius; x < width; x++) {
      const left = x - radius - 1,
        right = x + radius;
      if (right < width) {
        total += sums[right];
        weight += weights[right];
      }
      if (left >= 0) {
        total -= sums[left];
        weight -= weights[left];
      }
      if (x >= 0 && pixels[4 * (y * width + x) + 3])
        visit(y * width + x, total / weight);
    }
  }
}

export function applyDetail(
  pixels: Uint8ClampedArray,
  width: number,
  { clarity, texture, dehaze }: Detail,
) {
  if (!clarity && !texture && !dehaze) return;
  const count = pixels.length / 4;
  const luma = clarity || texture ? new Uint8Array(count) : null;
  for (let i = 0; i < count; i++) {
    const p = i * 4;
    if (!pixels[p + 3]) continue;
    if (dehaze) {
      // Estimate a neutral veil from the darkest channel. Limit the inverse
      // blend to protect dark, saturated areas. Negative settings add mist.
      const floor = Math.min(pixels[p], pixels[p + 1], pixels[p + 2]) / 255;
      const veil =
        dehaze > 0 ? (0.58 * floor * dehaze) / 100 : (0.32 * dehaze) / 100;
      const gain = veil > 0 ? 1 / (1 - veil) : 1 + veil;
      for (let c = p; c < p + 3; c++)
        pixels[c] = 255 + (pixels[c] - 255) * gain;
    }
    if (luma)
      luma[i] = Math.round(
        0.2126 * pixels[p] + 0.7152 * pixels[p + 1] + 0.0722 * pixels[p + 2],
      );
  }
  if (!luma) return;
  const scale = Math.max(width, count / width) / 1200;
  const fine = clarity ? new Uint8Array(count) : null;
  function shift(i: number, difference: number, amount: number, limit: number) {
    // Roll off strong edges to avoid wide light and dark outlines.
    const ratio = difference / limit;
    const delta = (difference * amount) / (1 + ratio * ratio);
    for (let c = i * 4; c < i * 4 + 3; c++) pixels[c] += delta;
  }
  localMean(
    luma,
    pixels,
    width,
    Math.max(1, Math.round(2 * scale)),
    (i, mean) => {
      if (fine) fine[i] = Math.round(mean);
      if (texture) shift(i, luma[i] - mean, texture / 100, 32);
    },
  );
  if (fine)
    localMean(
      luma,
      pixels,
      width,
      Math.max(4, Math.round(22 * scale)),
      (i, mean) => {
        const light = fine[i] / 255;
        shift(i, fine[i] - mean, (clarity / 100) * 4 * light * (1 - light), 42);
      },
    );
}
