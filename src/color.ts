import { type Finishing, gradingKeys, effectKeys, gradeHue } from "./finishing";
export const bands = {
  red: 0,
  orange: 30,
  yellow: 60,
  green: 120,
  aqua: 180,
  blue: 240,
  purple: 270,
  magenta: 300,
} as const;
export type Band = keyof typeof bands;
export const colors = Object.keys(bands) as Band[];
export const axes = ["Hue", "Saturation", "Luminance"] as const;
export const channels = [
  "curve",
  "redCurve",
  "greenCurve",
  "blueCurve",
] as const;
export type Channel = (typeof channels)[number];
export const anchors = {
  Blacks: 0,
  Shadows: 64,
  Midtones: 128,
  Highlights: 192,
  Whites: 255,
} as const;
export type Point = keyof typeof anchors;
export const points = Object.keys(anchors) as Point[];
export const hslKey = (band: Band, axis: (typeof axes)[number]) =>
  (band + axis) as `${Band}${typeof axis}`;
export const curveKey = (channel: Channel, point: Point) =>
  (channel + point) as `${Channel}${Point}`;
export const hslKeys = colors.flatMap((b) => axes.map((a) => hslKey(b, a)));
export const curveKeys = channels.flatMap((c) =>
  points.map((p) => curveKey(c, p)),
);
export type Advanced = Finishing &
  Record<(typeof hslKeys)[number] | (typeof curveKeys)[number], number>;
export const flatColor = Object.fromEntries(
  [...hslKeys, ...curveKeys, ...gradingKeys, ...effectKeys].map((k) => [k, 0]),
) as Advanced;

// Curve values are offsets, so zero and 0% preset strength are always identity.
export function bounds(key: string) {
  if (key === "exposure") return [-3, 3];
  if (gradeHue(key)) return [0, 359];
  if (key === "grain" || key.endsWith("Strength") || key === "sharpening")
    return [0, 100];
  if (key.endsWith("Hue")) return [-60, 60];
  const pt = points.find((p) => key.endsWith(p));
  if (pt) {
    const x = anchors[pt];
    return [-x, 255 - x];
  }
  return [-100, 100];
}

// Shape-preserving cubic interpolation. At a turning point, flatten the tangent.
export function curveTable(a: Advanced, channel: Channel) {
  const x = points.map((p) => anchors[p]);
  const y = points.map((p) => anchors[p] + a[curveKey(channel, p)]);
  const slopes = x.slice(1).map((v, i) => (y[i + 1] - y[i]) / (v - x[i]));
  const m = x.map((_, i) => {
    if (i === 0) return slopes[0];
    if (i === 4) return slopes[3];
    const left = slopes[i - 1],
      right = slopes[i];
    return left * right <= 0 ? 0 : (2 * left * right) / (left + right);
  });
  const table = new Uint8ClampedArray(256);
  for (let i = 0; i < 4; i++) {
    const dx = x[i + 1] - x[i];
    for (let j = x[i]; j <= x[i + 1]; j++) {
      const t = (j - x[i]) / dx,
        u = 1 - t;
      table[j] =
        u * u * (1 + 2 * t) * y[i] +
        t * t * (1 + 2 * u) * y[i + 1] +
        dx * t * u * (u * m[i] - t * m[i + 1]);
    }
  }
  return table;
}

function mixer(a: Advanced) {
  // Interpolate neighboring bands around a full turn, including magenta to red.
  const weights = axes.map((axis) => {
    const table = new Float32Array(360);
    colors.forEach((color, i) => {
      const next = colors[(i + 1) % colors.length];
      const lo = bands[color],
        hi = bands[next] || 360;
      const from = a[hslKey(color, axis)],
        to = a[hslKey(next, axis)];
      for (let h = lo; h < hi; h++) {
        const t = (h - lo) / (hi - lo);
        table[h] = from + (to - from) * t * t * (3 - 2 * t);
      }
    });
    return table;
  });
  const [hue, sat, lum] = weights;
  return (data: Uint8ClampedArray, i: number) => {
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    const hi = Math.max(r, g, b),
      lo = Math.min(r, g, b),
      delta = hi - lo;
    if (!delta) return;
    const angle =
      60 *
      (hi === r
        ? (g - b) / delta
        : hi === g
          ? 2 + (b - r) / delta
          : 4 + (r - g) / delta);
    const h = Math.round(angle + 360) % 360;
    if (!hue[h] && !sat[h] && !lum[h]) return;
    const light = (hi + lo) / 510;
    const s = delta / (255 - Math.abs(hi + lo - 255));
    const saturation = Math.min(1, s * (1 + sat[h] / 100));
    // Feather lightness near gray to keep low-chroma noise from turning into edges.
    const shift = (lum[h] / 100) * Math.min(1, delta / 32);
    const l = light + shift * (shift < 0 ? light : 1 - light);
    const chroma = (1 - Math.abs(2 * l - 1)) * saturation;
    const sector = ((angle + hue[h] + 360) % 360) / 60;
    const mid = chroma * (1 - Math.abs((sector % 2) - 1)),
      base = l - chroma / 2;
    data[i] =
      255 *
      (base +
        (sector < 1 || sector >= 5
          ? chroma
          : sector < 2 || sector >= 4
            ? mid
            : 0));
    data[i + 1] =
      255 *
      (base + (sector >= 1 && sector < 3 ? chroma : sector < 4 ? mid : 0));
    data[i + 2] =
      255 *
      (base + (sector >= 3 && sector < 5 ? chroma : sector >= 2 ? mid : 0));
  };
}

export function colorTransform(a: Advanced) {
  const mix = hslKeys.some((k) => a[k]) ? mixer(a) : null;
  if (!curveKeys.some((k) => a[k])) return mix;
  const [master, red, green, blue] = channels.map((c) => curveTable(a, c));
  return (data: Uint8ClampedArray, i: number) => {
    mix?.(data, i);
    data[i] = red[master[data[i]]];
    data[i + 1] = green[master[data[i + 1]]];
    data[i + 2] = blue[master[data[i + 2]]];
  };
}
