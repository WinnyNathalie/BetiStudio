import {
  applyBackgroundCleanup,
  type BackgroundCleanupConfig,
} from "./backgroundCleanup";
import { validateTemplates } from "./workspaceResources";
export type ProductFields = {
  brand: string;
  product: string;
  dimensions: string;
};
import {
  drawBrandWatermark,
  hasBrandContent,
  type BrandKitConfig,
} from "./brand";

export type TextLayer = {
  locked?: boolean;
  id: string;
  text: string;
  xPct: number;
  yPct: number;
  fontSizePct: number;
  fontWeight: 500 | 600 | 700;
  color: string;
  align: "left" | "center" | "right";
  letterSpacing: number;
  lineHeight: number;
  opacity: number;
  rotation: number;
};

export type ProductTemplate = {
  kitId?: string;
  cleanDetail?: boolean;
  rounded?: boolean;
  fields?: ProductFields;
  cleanup?: BackgroundCleanupConfig;
  id: string;
  name: string;
  width: number;
  height: number;
  backgroundColor: string;
  marginPct: number;
  safeAreaPct: number;
  borderWidthPx: number;
  borderColor: string;
  productScalePct: number;
  offsetXPct: number;
  offsetYPct: number;
  includeBrandWatermark: boolean;
  textLayers: TextLayer[];
};

const TEMPLATES_KEY = "beti:product-templates";

export const BUILTIN_PRODUCT_TEMPLATES: ProductTemplate[] = [
  {
    id: "tpl-product-cover",
    name: "Product Cover (1:1)",
    width: 1200,
    height: 1200,
    backgroundColor: "#FFFFFF",
    marginPct: 8,
    safeAreaPct: 5,
    borderWidthPx: 2,
    borderColor: "#E2DDD4",
    productScalePct: 78,
    offsetXPct: 0,
    offsetYPct: -4,
    includeBrandWatermark: true,
    textLayers: [
      {
        id: "txt-title",
        text: "{product}",
        xPct: 50,
        yPct: 88,
        fontSizePct: 3.4,
        fontWeight: 700,
        color: "#16263A",
        align: "center",
        letterSpacing: 0,
        lineHeight: 1.2,
        opacity: 100,
        rotation: 0,
      },
      {
        id: "txt-subtitle",
        text: "{dimensions}",
        xPct: 50,
        yPct: 93,
        fontSizePct: 2.1,
        fontWeight: 500,
        color: "#4F5F73",
        align: "center",
        letterSpacing: 0.5,
        lineHeight: 1.2,
        opacity: 90,
        rotation: 0,
      },
    ],
  },
  {
    id: "tpl-product-detail",
    cleanDetail: true,
    name: "Product Detail (1:1 Clean)",
    width: 1200,
    height: 1200,
    backgroundColor: "#FFFFFF",
    marginPct: 6,
    safeAreaPct: 4,
    borderWidthPx: 0,
    borderColor: "#E2DDD4",
    productScalePct: 88,
    offsetXPct: 0,
    offsetYPct: 0,
    includeBrandWatermark: false,
    textLayers: [],
  },
  {
    id: "tpl-story-feature",
    name: "Story Feature (9:16)",
    width: 1080,
    height: 1920,
    backgroundColor: "#F4F1EC",
    marginPct: 7,
    safeAreaPct: 8,
    borderWidthPx: 0,
    borderColor: "#D5CFC4",
    productScalePct: 84,
    offsetXPct: 0,
    offsetYPct: -4,
    includeBrandWatermark: true,
    textLayers: [
      {
        id: "txt-story-head",
        text: "New Arrival",
        xPct: 50,
        yPct: 12,
        fontSizePct: 4.0,
        fontWeight: 700,
        color: "#16263A",
        align: "center",
        letterSpacing: 1,
        lineHeight: 1.2,
        opacity: 100,
        rotation: 0,
      },
    ],
  },
];

BUILTIN_PRODUCT_TEMPLATES.push({
  ...structuredClone(BUILTIN_PRODUCT_TEMPLATES[0]),
  id: "tpl-product-portrait",
  name: "Product Portrait (4:5)",
  height: 1500,
});

export const isDetail = (t: ProductTemplate) =>
  t.id === "tpl-product-detail" || !!t.cleanDetail;
export const useWatermark = (t: ProductTemplate) =>
  !isDetail(t) && t.includeBrandWatermark;
export function fieldsOf(t: ProductTemplate): ProductFields {
  return (
    t.fields ?? { brand: "", product: "Product Name", dimensions: "Dimensions" }
  );
}
export async function productFonts() {
  await document.fonts.load('600 16px "Plus Jakarta Sans Variable"');
  await document.fonts.ready;
}
export function cleanPhoto(
  photo: HTMLCanvasElement,
  cleanup?: BackgroundCleanupConfig,
) {
  if (!cleanup?.enabled) return;
  const ctx = photo.getContext("2d", { willReadFrequently: true })!;
  const image = ctx.getImageData(0, 0, photo.width, photo.height);
  applyBackgroundCleanup(image.data, photo.width, cleanup);
  ctx.putImageData(image, 0, 0);
}
export function loadProductTemplates(): ProductTemplate[] {
  try {
    const raw = localStorage.getItem(TEMPLATES_KEY);
    if (!raw) return BUILTIN_PRODUCT_TEMPLATES.map((t) => ({ ...t }));
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      validateTemplates(parsed);
      return [
        ...parsed,
        ...BUILTIN_PRODUCT_TEMPLATES.filter(
          (b) => !parsed.some((t) => t.id === b.id),
        ),
      ];
    }
  } catch {
    // Fallback to built-ins.
  }
  return BUILTIN_PRODUCT_TEMPLATES.map((t) => ({ ...t }));
}

export function saveProductTemplates(templates: ProductTemplate[]): void {
  validateTemplates(templates);
  const stored = localStorage.getItem(TEMPLATES_KEY);
  if (stored !== null) {
    try {
      validateTemplates(JSON.parse(stored));
    } catch {
      throw Error("Existing template data is invalid. Originals kept.");
    }
  }
  try {
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(templates));
  } catch {
    throw Error("Browser storage full. Could not save product templates.");
  }
}

export function renderProductTemplate(
  photo: HTMLCanvasElement,
  template: ProductTemplate,
  options?: {
    scale?: number;
    showGuides?: boolean;
    onTextWarning?: (message: string) => void;
    brand?: BrandKitConfig | null;
    logoImage?: HTMLImageElement | ImageBitmap | null;
  },
): HTMLCanvasElement {
  const scale = options?.scale ?? 1;
  if (
    !Number.isInteger(template.width) ||
    !Number.isInteger(template.height) ||
    Math.min(template.width, template.height) < 1 ||
    template.width * template.height > 80000000 ||
    Math.max(template.width, template.height) > 16384
  )
    throw Error("Invalid template size.");
  const clean = isDetail(template);
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(template.width * scale));
  out.height = Math.max(1, Math.round(template.height * scale));
  const ctx = out.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable.");

  ctx.scale(out.width / template.width, out.height / template.height);

  // Background fill
  ctx.fillStyle = template.backgroundColor || "#FFFFFF";
  ctx.fillRect(0, 0, template.width, template.height);

  // Product placement with aspect preservation and alignment offsets
  const marginX = (template.width * Math.min(49,template.marginPct)) / 100;
  const marginY = (template.height * Math.min(49,template.marginPct)) / 100;
  const availW = Math.max(1, template.width - marginX * 2);
  const availH = Math.max(1, template.height - marginY * 2);
  const fit = Math.min(availW / photo.width, availH / photo.height);
  const userScale = Math.max(0.2, Math.min(1, template.productScalePct / 100));
  const drawW = photo.width * fit * userScale,
    drawH = photo.height * fit * userScale;
  const place = (side: number, len: number, margin: number, offset: number) =>
    Math.min(
      side - margin - len,
      Math.max(margin, (side - len) / 2 + (side * offset) / 100),
    );
  const drawX = place(template.width, drawW, marginX, template.offsetXPct);
  const drawY = place(template.height, drawH, marginY, template.offsetYPct);
  ctx.drawImage(photo, drawX, drawY, drawW, drawH);

  // Optional minimal border
  if (template.borderWidthPx > 0) {
    ctx.strokeStyle = template.borderColor || "#E2DDD4";
    ctx.lineWidth = template.borderWidthPx;
    const inset = template.borderWidthPx / 2;
    ctx.beginPath();
    ctx.roundRect(
      inset,
      inset,
      template.width - template.borderWidthPx,
      template.height - template.borderWidthPx,
      template.rounded ? Math.min(template.width, template.height) * 0.03 : 0,
    );
    ctx.stroke();
  }

  // Text overlays (FR-24)
  const fields = fieldsOf(template);
  // Conservative preview bounds. Never move a layer or change export pixels
  // to resolve an intentional overlap.
  const boxes: { x: number; y: number; w: number; h: number }[] = [];
  let overlaps = false;
  let small = false;
  if (!clean)
    for (const layer of template.textLayers) {
      const text = layer.text.replace(
        /\{(brand|product|dimensions)\}/g,
        (_, key: keyof ProductFields) => fields[key],
      );
      if (!text.trim()) continue;
      ctx.save();
      const size = Math.max(
        1,
        (Math.min(template.width, template.height) * layer.fontSizePct) / 100,
      );
      ctx.font =
        layer.fontWeight +
        " " +
        size +
        'px "Plus Jakarta Sans Variable",system-ui,sans-serif';
      ctx.letterSpacing = layer.letterSpacing + "px";
      ctx.fillStyle = layer.color;
      ctx.globalAlpha = layer.opacity / 100;
      ctx.textBaseline = "middle";
      ctx.textAlign = layer.align;
      const lines = text.split("\n");
      const w =
        Math.max(1, ...lines.map((l) => ctx.measureText(l).width)) +
        size * 0.15;
      const step = size * Math.max(1, layer.lineHeight);
      const h = step * (lines.length - 1) + size * 1.45;
      const angle = (layer.rotation * Math.PI) / 180,
        c = Math.cos(angle),
        s = Math.sin(angle);
      const bw = Math.abs(c) * w + Math.abs(s) * h,
        bh = Math.abs(s) * w + Math.abs(c) * h;
      const safe = Math.min(0.45, template.safeAreaPct / 100);
      const fitText = Math.min(
        1,
        (template.width * (1 - 2 * safe)) / bw,
        (template.height * (1 - 2 * safe)) / bh,
      );
      const offset =
        layer.align === "center"
          ? 0
          : ((layer.align === "left" ? 1 : -1) * w) / 2;
      const axis = (
        side: number,
        position: number,
        length: number,
        shift: number,
      ) => {
        const inset = side * safe + (length * fitText) / 2;
        return Math.max(
          inset,
          Math.min(side - inset, (side * position) / 100 + shift * fitText),
        );
      };
      const x = axis(template.width, layer.xPct, bw, c * offset);
      const y = axis(template.height, layer.yPct, bh, s * offset);
      if (options?.onTextWarning && layer.opacity > 0) {
        const w = bw * fitText;
        const h = bh * fitText;
        overlaps ||= boxes.some(
          (box) =>
            Math.abs(box.x - x) * 2 < box.w + w &&
            Math.abs(box.y - y) * 2 < box.h + h,
        );
        boxes.push({ x, y, w, h });
        small ||= size * fitText * scale < 10;
      }
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(fitText, fitText);
      lines.forEach((line, i) =>
        ctx.fillText(line, -offset, (i - (lines.length - 1) / 2) * step),
      );
      ctx.restore();
    }

  options?.onTextWarning?.(
    [
      overlaps && "Text layers may overlap. Check their positions.",
      small && "Text may be hard to read. Shorten it or adjust the size.",
    ].filter(Boolean).join(" "),
  );

  // Brand watermark
  if (
    useWatermark(template) &&
    options?.brand &&
    (hasBrandContent(options.brand) || options.logoImage)
  ) {
    drawBrandWatermark(
      ctx,
      { x: drawX, y: drawY, width: drawW, height: drawH },
      options.brand,
      options.logoImage,
      { width: template.width, height: template.height },
      "white",
    );
  }

  // Optional alignment & safe-area guides (preview only)
  if (options?.showGuides) {
    ctx.save();
    ctx.strokeStyle = "rgba(36, 59, 85, 0.45)";
    ctx.lineWidth = Math.max(1, template.width / 400);
    ctx.setLineDash([8, 6]);
    // Center crosshairs
    ctx.beginPath();
    ctx.moveTo(template.width / 2, 0);
    ctx.lineTo(template.width / 2, template.height);
    ctx.moveTo(0, template.height / 2);
    ctx.lineTo(template.width, template.height / 2);
    ctx.stroke();
    // Safe area box
    const sx = (template.width * template.safeAreaPct) / 100;
    const sy = (template.height * template.safeAreaPct) / 100;
    ctx.strokeRect(sx, sy, template.width - sx * 2, template.height - sy * 2);
    ctx.restore();
  }

  return out;
}
