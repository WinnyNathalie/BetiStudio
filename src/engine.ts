import { computeColorRangeMask, computeLumaRangeMask } from "./rangeMasks";
import { buildCustomCurveLut, type CurvePoint } from "./customCurve";
import type { Channel } from "./color";
import { type Mask, masksOf, applyMask, rasterMask } from "./mask";
import { applyDetail } from "./detail";
import { finishPixels, gradingTable } from "./finishing";
import { colorTransform, flatColor, type Advanced } from "./color";
import { applyCubeLut, type CubeLut } from "./lut";
import { applyNoiseReduction, type DenoiseConfig } from "./noiseReduction";
import { applyPerspectivePixels, type PerspectiveConfig } from "./perspective";
import { applyRetouchSpots, type RetouchSpot } from "./retouch";
export type BasicAdjustments = {
  exposure: number;
  brightness: number;
  contrast: number;
  highlights: number;
  shadows: number;
  whites: number;
  blacks: number;
  temperature: number;
  tint: number;
  vibrance: number;
  saturation: number;
  sharpening: number;
};
export const basicNeutral: BasicAdjustments = {
  exposure: 0,
  brightness: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  whites: 0,
  blacks: 0,
  temperature: 0,
  tint: 0,
  vibrance: 0,
  saturation: 0,
  sharpening: 0,
};
export type Adjustments = BasicAdjustments & Advanced;
export const neutral: Adjustments = { ...basicNeutral, ...flatColor };
export type Edit = {
  curves?: Partial<Record<Channel, CurvePoint[]>>;
  mask?: Mask;
  masks?: Mask[];
  adjustments: Adjustments;
  frame: Frame;
  ratio: string;
  rotation: number;
  flipX: boolean;
  flipY: boolean;
  denoise?: DenoiseConfig;
  perspective?: PerspectiveConfig;
  retouch?: RetouchSpot[];
  lut?: { lut: CubeLut; intensity: number; enabled: boolean };
};
export const initialEdit = (): Edit => ({
  adjustments: { ...neutral },
  frame: { ...defaultFrame },
  ratio: "original",
  rotation: 0,
  flipX: false,
  flipY: false,
});
export function cropDimensions(width: number, height: number, ratio: string) {
  const ratios: Record<string, number> = {
    "1:1": 1,
    "4:5": 4 / 5,
    "3:4": 3 / 4,
    "9:16": 9 / 16,
    "16:9": 16 / 9,
    "3:2": 3 / 2,
    "4:3": 4 / 3,
    "2:3": 2 / 3,
  };
  const r = ratios[ratio];
  if (!r) return { x: 0, y: 0, width, height };
  const w = Math.min(width, height * r),
    h = w / r;
  return { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h };
}
const clamp = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : v);
const linear = (v: number) =>
  v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
const srgb = (v: number) =>
  v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;

const SRGB_TO_LINEAR = new Float32Array(256);
for (let i = 0; i < 256; i++) SRGB_TO_LINEAR[i] = linear(i / 255);

const SRGB_LUT_MAX = 8192;
const LINEAR_TO_SRGB_U8 = new Uint8Array(SRGB_LUT_MAX + 1);
for (let i = 0; i <= SRGB_LUT_MAX; i++) {
  LINEAR_TO_SRGB_U8[i] = Math.round(clamp(srgb(i / SRGB_LUT_MAX)) * 255);
}

function toSrgbByte(v: number): number {
  if (v <= 0) return 0;
  if (v >= 1) return 255;
  if (v <= 0.0031308) return (12.92 * v * 255 + 0.5) | 0;
  return LINEAR_TO_SRGB_U8[(v * SRGB_LUT_MAX + 0.5) | 0];
}

export function adjustPixels(
  data: Uint8ClampedArray,
  a: Adjustments,
  width = data.length / 4,
) {
  if (Object.values(a).every((v) => v === 0)) return;
  const contrast = 1 + a.contrast / 100;
  const transform = colorTransform(a);
  const grade = gradingTable(a);
  const exposure = Math.pow(2, a.exposure);
  const brightTerm = (a.brightness / 100) * 0.18;
  const shadowK = (a.shadows / 100) * 0.35;
  const highK = (a.highlights / 100) * 0.35;
  const whiteK = (a.whites / 100) * 0.25;
  const blackK = (a.blacks / 100) * 0.2;
  const hasTone = shadowK !== 0 || highK !== 0 || whiteK !== 0 || blackK !== 0;
  const tempR = 1 + a.temperature / 300 + a.tint / 600;
  const tempB = 1 - a.temperature / 300 + a.tint / 600;
  const tempG = 1 - a.tint / 300;
  const satBase = 1 + a.saturation / 100;
  const vibK = (a.vibrance / 100) * 0.75;
  const hasSat = a.saturation !== 0 || a.vibrance !== 0;

  for (let i = 0; i < data.length; i += 4) {
    let r = SRGB_TO_LINEAR[data[i]] * exposure;
    let g = SRGB_TO_LINEAR[data[i + 1]] * exposure;
    let b = SRGB_TO_LINEAR[data[i + 2]] * exposure;

    let tone = brightTerm;
    if (hasTone) {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const cl = lum <= 0 ? 0 : lum >= 1 ? 1 : lum;
      const inv = 1 - cl;
      const cl2 = cl * cl;
      const inv2 = inv * inv;
      tone +=
        shadowK * inv2 +
        highK * cl2 +
        whiteK * (cl2 * cl2) +
        blackK * (inv2 * inv2);
    }

    r = (r + tone - 0.18) * contrast + 0.18;
    g = (g + tone - 0.18) * contrast + 0.18;
    b = (b + tone - 0.18) * contrast + 0.18;

    r *= tempR;
    b *= tempB;
    g *= tempG;

    if (hasSat) {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const max = r > g ? (r > b ? r : b) : g > b ? g : b;
      const min = r < g ? (r < b ? r : b) : g < b ? g : b;
      const chroma = max - min;
      const clChroma = chroma <= 0 ? 0 : chroma >= 1 ? 1 : chroma;
      const sat = satBase + vibK * (1 - clChroma);
      if (sat <= 0) {
        r = lum;
        g = lum;
        b = lum;
      } else {
        r = lum + (r - lum) * sat;
        g = lum + (g - lum) * sat;
        b = lum + (b - lum) * sat;
      }
    }

    data[i] = toSrgbByte(r);
    data[i + 1] = toSrgbByte(g);
    data[i + 2] = toSrgbByte(b);

    if (transform) transform(data, i);
    if (grade) {
      const offset =
        3 *
        Math.round(
          data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722,
        );
      data[i] += grade[offset];
      data[i + 1] += grade[offset + 1];
      data[i + 2] += grade[offset + 2];
    }
  }
  applyDetail(data, width, a);
  // Four-neighbour unsharp mask with a single retained source row.
  if (a.sharpening > 0 && width > 2) {
    const stride = width * 4,
      amount = a.sharpening / 100;
    let above = data.slice(0, stride);
    for (let y = stride; y < data.length - stride; y += stride) {
      const row = data.slice(y, y + stride);
      for (let x = 4; x < stride - 4; x += 4) {
        if (
          !row[x + 3] ||
          !row[x - 1] ||
          !row[x + 7] ||
          !above[x + 3] ||
          !data[y + stride + x + 3]
        )
          continue;
        for (let i = x; i < x + 3; i++) {
          const blur =
            (above[i] + row[i - 4] + row[i + 4] + data[y + stride + i]) / 4;
          data[y + i] = row[i] + amount * (row[i] - blur);
        }
      }
      above = row;
    }
  }
  finishPixels(data, width, a);
}

export const defaultFrame = { width: 100, height: 100, x: 50, y: 50, angle: 0 };
export type Frame = typeof defaultFrame;
export function geometry(image: { width: number; height: number }, edit: Edit) {
  const sideways = edit.rotation % 180 !== 0;
  const w = sideways ? image.height : image.width,
    h = sideways ? image.width : image.height;
  const f = edit.frame,
    angle = (f.angle * Math.PI) / 180;
  // Largest centered rectangle of the original aspect inside the straightened photo.
  const fit =
    1 / (Math.cos(angle) + Math.abs(Math.sin(angle)) * Math.max(w / h, h / w));
  const base = cropDimensions(w * fit, h * fit, edit.ratio);
  const width = (base.width * f.width) / 100;
  const height =
    (base.height * (edit.ratio === "free" ? f.height : f.width)) / 100;
  return {
    width,
    height,
    x: (w * fit - width) * (f.x / 100 - 0.5),
    y: (h * fit - height) * (f.y / 100 - 0.5),
    angle: angle + (edit.rotation * Math.PI) / 180,
  };
}
export function outputSize(
  rect: { width: number; height: number },
  limit: number,
  upscale = false,
) {
  const scale = Math.min(
    upscale ? Infinity : 1,
    limit / Math.max(rect.width, rect.height),
  );
  return {
    width: Math.max(1, Math.round(rect.width * scale)),
    height: Math.max(1, Math.round(rect.height * scale)),
  };
}
export function validCanvasSize(
  size: { width: number; height: number } | null,
) {
  if (!size) return false;
  const { width, height } = size;
  return (
    Number.isInteger(width) &&
    Number.isInteger(height) &&
    Math.min(width, height) >= 1 &&
    Math.max(width, height) <= 10000 &&
    width * height <= 24000000
  );
}

export type PixelPlan = Partial<
  Pick<
    Edit,
    "curves" | "adjustments" | "perspective" | "retouch" | "denoise" | "lut"
  >
>;

function pixelPlan(edit: Edit): PixelPlan {
  const plan: PixelPlan = {};
  const { perspective, retouch, adjustments, denoise, lut } = edit;
  if (
    perspective &&
    (perspective.vertical || perspective.horizontal || perspective.distortion)
  )
    plan.perspective = perspective;
  if (edit.curves && Object.keys(edit.curves).length) plan.curves = edit.curves;
  if (retouch?.length) plan.retouch = retouch;
  if (Object.values(adjustments).some(Boolean)) plan.adjustments = adjustments;
  if (denoise && (denoise.luminance > 0 || denoise.color > 0))
    plan.denoise = denoise;
  if (lut?.enabled && lut.intensity > 0) plan.lut = lut;
  return plan;
}

export function applyPixelPlan(
  data: Uint8ClampedArray,
  width: number,
  plan: PixelPlan,
) {
  if (plan.perspective) applyPerspectivePixels(data, width, plan.perspective);
  if (plan.retouch) applyRetouchSpots(data, width, plan.retouch);
  if (plan.adjustments) adjustPixels(data, plan.adjustments, width);
  if (plan.curves) {
    const maps = (
      ["curve", "redCurve", "greenCurve", "blueCurve"] as const
    ).map((key) => buildCustomCurveLut(plan.curves?.[key] ?? []));
    for (let i = 0; i < data.length; i += 4)
      if (data[i + 3])
        for (let c = 0; c < 3; c++)
          data[i + c] = maps[c + 1][maps[0][data[i + c]]];
  }
  if (plan.denoise) applyNoiseReduction(data, width, plan.denoise);
  if (plan.lut) applyCubeLut(data, plan.lut.lut, plan.lut.intensity);
}

function prepareRender(
  image: ImageBitmap,
  edit: Edit,
  maxSide: number,
  original = false,
  upscale = false,
  inspect?: (pixels: Uint8ClampedArray) => void,
  preview?: (matrix: DOMMatrix, overlay?: HTMLCanvasElement) => void,
  selected = -1,
) {
  const crop = geometry(image, edit);
  const { width, height } = outputSize(crop, maxSide, upscale);
  if (!validCanvasSize({ width, height }))
    throw Error("Choose a smaller size (24 MP and 10,000 px maximum).");
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw Error("Canvas unavailable. Try a smaller size.");
  ctx.translate(width / 2, height / 2);
  const scale = Math.max(width / crop.width, height / crop.height);
  ctx.scale(scale, scale);
  ctx.translate(-crop.x, -crop.y);
  ctx.rotate(crop.angle);
  ctx.scale(edit.flipX ? -1 : 1, edit.flipY ? -1 : 1);
  ctx.drawImage(image, -image.width / 2, -image.height / 2);
  const matrix = ctx.getTransform();
  const masks = original ? [] : masksOf(edit);
  preview?.(matrix);
  ctx.resetTransform();
  const plan = original ? {} : pixelPlan(edit);
  const process = Object.keys(plan).length > 0;
  const write = process || masks.length > 0;
  const read = () => ctx.getImageData(0, 0, width, height);
  const finish = (pixels?: ImageData) => {
    if (!pixels) return canvas;
    if (write) {
      let scratch: HTMLCanvasElement | undefined;
      for (const [index, mask] of masks.entries()) {
        if (
          mask.hidden ||
          (!mask.range && !mask.strokes.length && !mask.gradient?.points.length)
        )
          continue;
        const layer = rasterMask(mask, matrix, width, height, scratch);
        const layerCtx = layer.getContext("2d")!;
        const coverage = layerCtx.getImageData(0, 0, width, height);
        const range = mask.range;
        if (range || mask.inverted) {
          const alpha =
            range &&
            (range.kind === "Color"
              ? computeColorRangeMask(pixels.data, {
                  samples: [range],
                  ...range,
                  invert: false,
                })
              : computeLumaRangeMask(pixels.data, { ...range, invert: false }));
          for (let i = 0; i < coverage.data.length; i += 4) {
            const weight = alpha ? alpha[i / 4] : coverage.data[i + 3];
            coverage.data[i] = 255;
            coverage.data[i + 1] = 57;
            coverage.data[i + 2] = 97;
            coverage.data[i + 3] = mask.inverted ? 255 - weight : weight;
          }
          if (index === selected && preview)
            layerCtx.putImageData(coverage, 0, 0);
        }
        applyMask(pixels.data, coverage.data, mask);
        if (index === selected && preview) {
          preview(matrix, layer);
          scratch = undefined;
        } else scratch = layer;
      }
      if (scratch) scratch.width = 0;
      ctx.putImageData(pixels, 0, 0);
    }
    inspect?.(pixels.data);
    return canvas;
  };
  return {
    canvas,
    read,
    plan,
    process,
    finish,
    needsPixels: write || Boolean(inspect),
  };
}

export function render(
  image: ImageBitmap,
  edit: Edit,
  maxSide: number,
  original = false,
  upscale = false,
  inspect?: (pixels: Uint8ClampedArray) => void,
  preview?: (matrix: DOMMatrix, overlay?: HTMLCanvasElement) => void,
  selected = -1,
): HTMLCanvasElement {
  const frame = prepareRender(
    image,
    edit,
    maxSide,
    original,
    upscale,
    inspect,
    preview,
    selected,
  );
  const pixels = frame.needsPixels ? frame.read() : undefined;
  if (pixels && frame.process)
    applyPixelPlan(pixels.data, frame.canvas.width, frame.plan);
  return frame.finish(pixels);
}

export async function renderPreview(
  client: ReturnType<typeof import("./renderClient").createRenderClient>,
  image: ImageBitmap,
  edit: Edit,
  maxSide: number,
  original: boolean,
  inspect: (pixels: Uint8ClampedArray) => void,
  preview: (matrix: DOMMatrix, overlay?: HTMLCanvasElement) => void,
  selected: number,
) {
  client.cancel();
  const frame = prepareRender(
    image,
    edit,
    maxSide,
    original,
    false,
    inspect,
    preview,
    selected,
  );
  const pixels = frame.read();
  if (!frame.process) return frame.finish(pixels);
  const data = await client.run(
    pixels.data,
    pixels.width,
    frame.plan,
    () => frame.read().data,
  );
  if (!data) {
    frame.canvas.width = 0;
    return null;
  }
  return frame.finish(new ImageData(data, frame.canvas.width));
}
