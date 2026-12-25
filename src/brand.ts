export type FrameStyle =
  | "none"
  | "border-4"
  | "border-8"
  | "social-4x5"
  | "social-1x1"
  | "social-9x16";

export type MatteColor = "white" | "linen" | "charcoal";

export type BrandPosition =
  | "bottom-right"
  | "bottom-left"
  | "bottom-center"
  | "top-right"
  | "top-left";

export type BrandScale = "small" | "medium" | "large";

export type BrandKitConfig = {
  enabledByDefault: boolean;
  text: string;
  logoDataUrl: string;
  position: BrandPosition;
  scale: BrandScale;
  opacity: number;
  tone: "light" | "dark";
};

export const defaultBrandKit: BrandKitConfig = {
  enabledByDefault: false,
  text: "",
  logoDataUrl: "",
  position: "bottom-right",
  scale: "medium",
  opacity: 78,
  tone: "light",
};

const BRAND_KEY = "beti:brand-kit";

export const matteColors: Record<MatteColor, string> = {
  white: "#ffffff",
  linen: "#f4f1ec",
  charcoal: "#181a1c",
};

export function loadBrandKit(): BrandKitConfig {
  try {
    const raw = localStorage.getItem(BRAND_KEY);
    if (!raw) return { ...defaultBrandKit };
    const p = JSON.parse(raw) as Partial<BrandKitConfig>;
    const positions: BrandPosition[] = [
      "bottom-right",
      "bottom-left",
      "bottom-center",
      "top-right",
      "top-left",
    ];
    const scales: BrandScale[] = ["small", "medium", "large"];
    return {
      enabledByDefault: Boolean(p.enabledByDefault),
      text: typeof p.text === "string" ? p.text.slice(0, 60) : "",
      logoDataUrl:
        typeof p.logoDataUrl === "string" &&
        p.logoDataUrl.startsWith("data:image/") &&
        p.logoDataUrl.length < 400000
          ? p.logoDataUrl
          : "",
      position: positions.includes(p.position as BrandPosition)
        ? (p.position as BrandPosition)
        : "bottom-right",
      scale: scales.includes(p.scale as BrandScale)
        ? (p.scale as BrandScale)
        : "medium",
      opacity:
        typeof p.opacity === "number" && Number.isFinite(p.opacity)
          ? Math.max(15, Math.min(100, Math.round(p.opacity)))
          : 78,
      tone: p.tone === "dark" ? "dark" : "light",
    };
  } catch {
    return { ...defaultBrandKit };
  }
}

export function saveBrandKit(config: BrandKitConfig) {
  try {
    localStorage.setItem(BRAND_KEY, JSON.stringify(config));
  } catch {
    throw Error("Browser storage full. Try a smaller logo image.");
  }
}

export function hasBrandContent(config: BrandKitConfig) {
  return Boolean(config.text.trim() || config.logoDataUrl);
}

export function computeFramedDimensions(
  photoWidth: number,
  photoHeight: number,
  frameStyle: FrameStyle,
): {
  canvasWidth: number;
  canvasHeight: number;
  drawX: number;
  drawY: number;
  drawWidth: number;
  drawHeight: number;
} {
  if (frameStyle === "none") {
    return {
      canvasWidth: photoWidth,
      canvasHeight: photoHeight,
      drawX: 0,
      drawY: 0,
      drawWidth: photoWidth,
      drawHeight: photoHeight,
    };
  }

  if (frameStyle === "border-4" || frameStyle === "border-8") {
    const ratio = frameStyle === "border-4" ? 0.04 : 0.08;
    const pad = Math.max(4, Math.round(Math.min(photoWidth, photoHeight) * ratio));
    let canvasWidth = photoWidth + pad * 2;
    let canvasHeight = photoHeight + pad * 2;
    let scale = 1;
    const maxEdge = Math.max(canvasWidth, canvasHeight);
    if (maxEdge > 10000) scale = Math.min(scale, 10000 / maxEdge);
    if (canvasWidth * canvasHeight * scale * scale > 24000000) {
      scale = Math.min(scale, Math.sqrt(24000000 / (canvasWidth * canvasHeight)));
    }
    canvasWidth = Math.max(1, Math.round(canvasWidth * scale));
    canvasHeight = Math.max(1, Math.round(canvasHeight * scale));
    const drawWidth = Math.max(1, Math.round(photoWidth * scale));
    const drawHeight = Math.max(1, Math.round(photoHeight * scale));
    return {
      canvasWidth,
      canvasHeight,
      drawX: Math.round((canvasWidth - drawWidth) / 2),
      drawY: Math.round((canvasHeight - drawHeight) / 2),
      drawWidth,
      drawHeight,
    };
  }

  const targetAspect =
    frameStyle === "social-4x5"
      ? 4 / 5
      : frameStyle === "social-1x1"
        ? 1
        : 9 / 16;

  // Keep the photo's chosen long edge as the target canvas basis (minimum 1080 on social templates when reasonable).
  const baseLong = Math.max(photoWidth, photoHeight);
  const canvasWidth =
    targetAspect >= 1 ? baseLong : Math.max(1, Math.round(baseLong * targetAspect));
  const canvasHeight =
    targetAspect <= 1 ? baseLong : Math.max(1, Math.round(baseLong / targetAspect));

  const margin = 0.04;
  const availW = canvasWidth * (1 - margin * 2);
  const availH = canvasHeight * (1 - margin * 2);
  const fit = Math.min(availW / photoWidth, availH / photoHeight);
  const drawWidth = Math.max(1, Math.round(photoWidth * fit));
  const drawHeight = Math.max(1, Math.round(photoHeight * fit));

  return {
    canvasWidth,
    canvasHeight,
    drawX: Math.round((canvasWidth - drawWidth) / 2),
    drawY: Math.round((canvasHeight - drawHeight) / 2),
    drawWidth,
    drawHeight,
  };
}

export function drawBrandWatermark(
  ctx: CanvasRenderingContext2D,
  bounds: { x: number; y: number; width: number; height: number },
  brand: BrandKitConfig,
  logoImage?: HTMLImageElement | ImageBitmap | null,
) {
  const text = brand.text.trim();
  if (!text && !logoImage) return;

  const shortSide = Math.max(60, Math.min(bounds.width, bounds.height));
  const pad = Math.max(10, Math.round(shortSide * 0.035));
  const textFactor =
    brand.scale === "small" ? 0.022 : brand.scale === "large" ? 0.046 : 0.032;
  const logoFactor =
    brand.scale === "small" ? 0.075 : brand.scale === "large" ? 0.165 : 0.115;

  const fontSize = Math.max(11, Math.round(shortSide * textFactor));
  ctx.save();
  ctx.globalAlpha = Math.max(0.15, Math.min(1, brand.opacity / 100));
  ctx.font = `600 ${fontSize}px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
  ctx.textBaseline = "middle";

  let logoW = 0;
  let logoH = 0;
  if (logoImage) {
    const rawW = "naturalWidth" in logoImage ? logoImage.naturalWidth || logoImage.width : logoImage.width;
    const rawH = "naturalHeight" in logoImage ? logoImage.naturalHeight || logoImage.height : logoImage.height;
    if (rawW > 0 && rawH > 0) {
      const targetMax = Math.max(18, Math.round(shortSide * logoFactor));
      const s = targetMax / Math.max(rawW, rawH);
      logoW = Math.max(1, Math.round(rawW * s));
      logoH = Math.max(1, Math.round(rawH * s));
    }
  }

  const gap = logoW && text ? Math.max(6, Math.round(fontSize * 0.45)) : 0;
  const textW = text ? Math.ceil(ctx.measureText(text).width) : 0;
  const totalW = logoW + gap + textW;
  const totalH = Math.max(logoH, text ? Math.round(fontSize * 1.25) : 0);

  let startX = bounds.x + bounds.width - pad - totalW;
  if (brand.position === "bottom-left" || brand.position === "top-left") {
    startX = bounds.x + pad;
  } else if (brand.position === "bottom-center") {
    startX = bounds.x + Math.round((bounds.width - totalW) / 2);
  }

  const startY =
    brand.position === "top-left" || brand.position === "top-right"
      ? bounds.y + pad
      : bounds.y + bounds.height - pad - totalH;

  if (brand.tone === "light") {
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(16, 24, 36, 0.55)";
    ctx.shadowBlur = Math.max(3, Math.round(fontSize * 0.25));
    ctx.shadowOffsetY = 1;
  } else {
    ctx.fillStyle = "#16263a";
    ctx.shadowColor = "rgba(255, 255, 255, 0.65)";
    ctx.shadowBlur = Math.max(3, Math.round(fontSize * 0.22));
    ctx.shadowOffsetY = 1;
  }

  if (logoImage && logoW > 0 && logoH > 0) {
    const ly = startY + Math.round((totalH - logoH) / 2);
    ctx.drawImage(logoImage, startX, ly, logoW, logoH);
  }
  if (text) {
    const tx = startX + logoW + gap;
    const ty = startY + Math.round(totalH / 2);
    ctx.fillText(text, tx, ty);
  }
  ctx.restore();
}

export function composeExportCanvas(
  photo: HTMLCanvasElement,
  options: {
    frameStyle: FrameStyle;
    matteColor: MatteColor;
    brand?: BrandKitConfig | null;
    logoImage?: HTMLImageElement | ImageBitmap | null;
  },
): HTMLCanvasElement {
  const { frameStyle, matteColor, brand, logoImage } = options;
  const hasBrand = Boolean(brand && (brand.text.trim() || logoImage));
  if (frameStyle === "none" && !hasBrand) return photo;

  const layout = computeFramedDimensions(photo.width, photo.height, frameStyle);
  const out = document.createElement("canvas");
  out.width = layout.canvasWidth;
  out.height = layout.canvasHeight;
  const ctx = out.getContext("2d");
  if (!ctx) return photo;

  if (frameStyle !== "none") {
    ctx.fillStyle = matteColors[matteColor];
    ctx.fillRect(0, 0, out.width, out.height);
  }
  ctx.drawImage(
    photo,
    layout.drawX,
    layout.drawY,
    layout.drawWidth,
    layout.drawHeight,
  );

  if (brand && hasBrand) {
    drawBrandWatermark(
      ctx,
      {
        x: layout.drawX,
        y: layout.drawY,
        width: layout.drawWidth,
        height: layout.drawHeight,
      },
      brand,
      logoImage,
    );
  }
  return out;
}
