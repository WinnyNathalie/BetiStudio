export function histogram(data: Uint8ClampedArray) {
  const bins = new Uint32Array(256);
  const rBins = new Uint32Array(256);
  const gBins = new Uint32Array(256);
  const bBins = new Uint32Array(256);
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const y = Math.round(0.2126 * r + 0.7152 * g + 0.0722 * b);
    bins[y]++;
    rBins[r]++;
    gBins[g]++;
    bBins[b]++;
    total++;
  }
  return { bins, rBins, gBins, bBins, total };
}
