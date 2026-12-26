import { drawBrandWatermark, hasBrandContent, type BrandKitConfig } from "./brand";

export type TextLayer = {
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
        text: "Product Name",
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
        text: "Dimensions · Material",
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

export function loadProductTemplates(): ProductTemplate[] {
  try {
    const raw = localStorage.getItem(TEMPLATES_KEY);
    if (!raw) return BUILTIN_PRODUCT_TEMPLATES.map((t) => ({ ...t }));
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as ProductTemplate[];
    }
  } catch {
    // Fallback to built-ins.
  }
  return BUILTIN_PRODUCT_TEMPLATES.map((t) => ({ ...t }));
}

export function saveProductTemplates(templates: ProductTemplate[]): void {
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
    brand?: BrandKitConfig | null;
    logoImage?: HTMLImageElement | ImageBitmap | null;
  },
): HTMLCanvasElement {
  const scale = options?.scale ?? 1;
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
  const marginX = (template.width * template.marginPct) / 100;
  const marginY = (template.height * template.marginPct) / 100;
  const availW = Math.max(1, template.width - marginX * 2);
  const availH = Math.max(1, template.height - marginY * 2);
  const fit = Math.min(availW / photo.width, availH / photo.height);
  const userScale = Math.max(0.2, Math.min(1.5, template.productScalePct / 100));
  const drawW = Math.max(1, Math.round(photo.width * fit * userScale));
  const drawH = Math.max(1, Math.round(photo.height * fit * userScale));
  const drawX = Math.round(
    (template.width - drawW) / 2 + (template.offsetXPct / 100) * template.width,
  );
  const drawY = Math.round(
    (template.height - drawH) / 2 + (template.offsetYPct / 100) * template.height,
  );

  ctx.drawImage(photo, drawX, drawY, drawW, drawH);

  // Optional minimal border
  if (template.borderWidthPx > 0) {
    ctx.strokeStyle = template.borderColor || "#E2DDD4";
    ctx.lineWidth = template.borderWidthPx;
    const inset = template.borderWidthPx / 2;
    ctx.strokeRect(
      inset,
      inset,
      template.width - template.borderWidthPx,
      template.height - template.borderWidthPx,
    );
  }

  // Text overlays (FR-24)
  for (const layer of template.textLayers) {
    if (!layer.text.trim()) continue;
    ctx.save();
    const x = (layer.xPct / 100) * template.width;
    const y = (layer.yPct / 100) * template.height;
    const fontSize = Math.max(
      12,
      Math.round((Math.min(template.width, template.height) * layer.fontSizePct) / 100),
    );
    ctx.translate(x, y);
    if (layer.rotation) ctx.rotate((layer.rotation * Math.PI) / 180);
    ctx.globalAlpha = Math.max(0.05, Math.min(1, layer.opacity / 100));
    ctx.fillStyle = layer.color || "#16263A";
    ctx.font = `${layer.fontWeight} ${fontSize}px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
    ctx.textAlign = layer.align;
    ctx.textBaseline = "middle";
    const lines = layer.text.split("\n");
    const stepY = fontSize * (layer.lineHeight || 1.2);
    const startY = -((lines.length - 1) * stepY) / 2;
    lines.forEach((line, idx) => {
      ctx.fillText(line, 0, startY + idx * stepY, template.width * 0.9);
    });
    ctx.restore();
  }

  // Brand watermark
  if (
    template.includeBrandWatermark &&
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
