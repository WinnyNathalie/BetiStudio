import { rgbToHex } from "./brandKits";

export type PixelColorSample = {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
  hex: string;
  hsl: { h: number; s: number; l: number };
};

export function rgbToHsl(r: number, g: number, b: number) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function sampleCanvasColor(
  canvas: HTMLCanvasElement,
  x: number,
  y: number,
  sampleRadius = 1,
): PixelColorSample | null {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !canvas.width || !canvas.height) return null;
  const cx = Math.max(0, Math.min(canvas.width - 1, Math.round(x)));
  const cy = Math.max(0, Math.min(canvas.height - 1, Math.round(y)));
  const r = Math.max(0, Math.min(4, sampleRadius));
  const sx = Math.max(0, cx - r);
  const sy = Math.max(0, cy - r);
  const sw = Math.min(canvas.width - sx, r * 2 + 1);
  const sh = Math.min(canvas.height - sy, r * 2 + 1);
  const data = ctx.getImageData(sx, sy, sw, sh).data;
  let sr = 0,
    sg = 0,
    sb = 0,
    count = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    sr += data[i];
    sg += data[i + 1];
    sb += data[i + 2];
    count += 1;
  }
  if (!count) return null;
  const mr = Math.round(sr / count);
  const mg = Math.round(sg / count);
  const mb = Math.round(sb / count);
  return {
    x: cx,
    y: cy,
    r: mr,
    g: mg,
    b: mb,
    hex: rgbToHex(mr, mg, mb),
    hsl: rgbToHsl(mr, mg, mb),
  };
}
