export function histogram(data: Uint8ClampedArray) {
  const bins = new Uint32Array(256);
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    const y = Math.round(
      0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2],
    );
    bins[y]++;
    total++;
  }
  return { bins, total };
}
