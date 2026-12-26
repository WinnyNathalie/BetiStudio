export type Stroke = {
  points: number[];
  diameter: number;
  feather: number;
  erase: boolean;
};
export const localControls = {
  exposure: 3,
  contrast: 100,
  saturation: 100,
  temperature: 100,
};
export type LocalKey = keyof typeof localControls;
export const localKeys = Object.keys(localControls) as LocalKey[];
export type Gradient = {
  kind: "Linear" | "Radial";
  points: number[];
  invert: boolean;
  feather: number;
};
export type Mask = Record<LocalKey, number> & {
  strokes: Stroke[];
  gradient?: Gradient;
  hidden?: boolean;
  id?: string;
  name?: string;
  inverted?: boolean;
  range?:
    | {
        kind: "Color";
        r: number;
        g: number;
        b: number;
        tolerance: number;
        feather: number;
      }
    | { kind: "Luminance"; minLuma: number; maxLuma: number; feather: number };
};
export const maxMasks = 12;
export function masksOf(edit: { mask?: Mask; masks?: Mask[] }) {
  return edit.masks ?? (edit.mask ? [edit.mask] : []);
}
export function drawGradient(
  ctx: CanvasRenderingContext2D,
  g: Gradient,
  transform: DOMMatrix,
) {
  const [x, y, u, v] = g.points;
  const a = transform.transformPoint({ x, y }),
    b = transform.transformPoint({ x: u, y: v });
  const radius = Math.hypot(b.x - a.x, b.y - a.y);
  if (!radius) return;
  const gradient =
    g.kind === "Linear"
      ? ctx.createLinearGradient(a.x, a.y, b.x, b.y)
      : ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, radius);
  const solid = "#ff3961",
    clear = "#ff396100";
  gradient.addColorStop(1 - g.feather / 100, g.invert ? clear : solid);
  gradient.addColorStop(1, g.invert ? solid : clear);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}
export const emptyMask: Mask = {
  exposure: 0.5,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  strokes: [],
};
export const maxStrokes = 500,
  maxPoints = 50000;
export function pointCount(strokes: Stroke[]) {
  return strokes.reduce((total, s) => total + s.points.length / 2, 0);
}

// Paths live in source pixels relative to the image center. Replay the same
// transform used for the original, including crop, flips and straightening.
export function rasterMask(
  mask: Mask,
  transform: DOMMatrix,
  width: number,
  height: number,
  layer = document.createElement("canvas"),
) {
  layer.width = width;
  layer.height = height;
  const ctx = layer.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw Error("Mask unavailable.");
  if (mask.gradient?.points.length) drawGradient(ctx, mask.gradient, transform);
  ctx.setTransform(transform);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#ff3961";
  for (const { points, diameter, feather, erase } of mask.strokes) {
    ctx.globalCompositeOperation = erase ? "destination-out" : "source-over";
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);

    for (let i = 2; i < points.length; i += 2)
      ctx.lineTo(points[i], points[i + 1]);
    const layers = feather ? 12 : 1;
    for (let i = 0; i < layers; i++) {
      ctx.lineWidth = diameter * (1 - ((feather / 100) * i) / layers);
      ctx.globalAlpha = 1 / (layers - i);
      if (points.length === 2) {
        ctx.beginPath();
        ctx.fillStyle = ctx.strokeStyle;
        ctx.arc(points[0], points[1], ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
      } else ctx.stroke();
    }
  }
  return layer;
}

export function applyMask(
  data: Uint8ClampedArray,
  coverage: Uint8ClampedArray,
  mask: Mask,
) {
  const gain = 2 ** (mask.exposure / 2.2),
    contrast = 1 + mask.contrast / 100,
    sat = 1 + mask.saturation / 100,
    warm = mask.temperature / 300;
  for (let i = 0; i < data.length; i += 4) {
    const weight = coverage[i + 3] / 255;
    if (!weight || !data[i + 3]) continue;
    const luma = data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722;
    for (let c = 0; c < 3; c++) {
      const source = data[i + c];
      const adjusted =
        ((luma + (source - luma) * sat) * gain * (1 + (1 - c) * warm) - 128) *
          contrast +
        128;
      data[i + c] =
        source + (Math.max(0, Math.min(255, adjusted)) - source) * weight;
    }
  }
}
