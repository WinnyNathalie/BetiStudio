import { detailKeys } from "./detail";
export const zones = ["shadows", "midtones", "highlights"] as const;
export type Zone = (typeof zones)[number];
export const hueKey = (z: Zone) => `${z}Hue` as const;
export const strengthKey = (z: Zone) => `${z}Strength` as const;
export const gradingKeys = zones.flatMap((z) => [hueKey(z), strengthKey(z)]);
export const effectKeys = [...detailKeys, "vignette", "grain"] as const;
export type Finishing = Record<
  (typeof gradingKeys)[number] | (typeof effectKeys)[number],
  number
>;
export function gradeHue(key: string) {
  return zones.some((z) => key === hueKey(z));
}

// Precompute tint offsets by luminance. Subtract the tint's luma so that
// changing hue does not act like an exposure adjustment.
export function gradingTable(a: Finishing) {
  if (!zones.some((z) => a[strengthKey(z)])) return null;
  const table = new Float32Array(256 * 3);
  zones.forEach((zone, index) => {
    const h = a[hueKey(zone)] / 60;
    const channel = (n: number) =>
      Math.max(0, Math.min(1, Math.abs(((h + n) % 6) - 3) - 1));
    const rgb = [channel(0), channel(4), channel(2)];
    const luma = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    for (let i = 0; i < 256; i++) {
      const x = i / 255;
      const t = Math.max(0, 1 - Math.abs(x * 2 - index));
      const weight =
        t * t * (3 - 2 * t) * 4 * x * (1 - x) * a[strengthKey(zone)];
      for (let c = 0; c < 3; c++) table[3 * i + c] += (rgb[c] - luma) * weight;
    }
  });
  return table;
}

export function finishPixels(
  data: Uint8ClampedArray,
  width: number,
  a: Finishing,
) {
  const { grain, vignette } = a;
  if (!vignette && !grain) return;
  const height = data.length / (4 * width);
  // Fixed seed makes repeated renders at the same size stable.
  let seed = 1234567;
  for (let y = 0, i = 0; y < height; y++) {
    const dy = (2 * y + 1) / height - 1;
    for (let x = 0; x < width; x++, i += 4) {
      const dx = (2 * x + 1) / width - 1;
      const radius = (dx * dx + dy * dy) / 2;
      const blend = (vignette / 100) * radius * radius * (3 - 2 * radius);
      let noise = 0;
      if (grain) {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        noise = (((seed & 65535) + (seed >>> 16) - 65535) * grain) / 131070;
      }
      if (!data[i + 3]) continue;
      for (let c = i; c < i + 3; c++) {
        const value = data[c];
        data[c] = value + blend * (blend < 0 ? value : 255 - value) + noise;
      }
    }
  }
}
