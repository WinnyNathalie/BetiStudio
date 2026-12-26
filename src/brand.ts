export type FrameStyle =
  | "none"
  | "border-4"
  | "border-8"
  | "polaroid-4x5"
  | "marketplace-1x1"
  | "social-4x5"
  | "social-1x1"
  | "social-9x16"
  | "story-blur-9x16";

export type MatteColor = "white" | "linen" | "charcoal";

export type BrandPosition =
  | "bottom-right"
  | "bottom-left"
  | "bottom-center"
  | "margin-bottom"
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
  fontWeight?:500|600|700;
  showDateStamp?: boolean;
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
      "margin-bottom",
      "top-right",
      "top-left",
    ];
    const scales: BrandScale[] = ["small", "medium", "large"];
    return {
      enabledByDefault: Boolean(p.enabledByDefault),
      text: typeof p.text === "string" ? p.text.slice(0, 60) : "",
      logoDataUrl:
        typeof p.logoDataUrl === "string" &&
        p.logoDataUrl.startsWith("data:image/")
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
      ...(p.fontWeight&&[500,600,700].includes(p.fontWeight)?{fontWeight:p.fontWeight}:{}),
      tone: p.tone === "dark" ? "dark" : "light",
      showDateStamp: Boolean(p.showDateStamp),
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
  return Boolean(
    config.text.trim() || config.logoDataUrl || config.showDateStamp,
  );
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

  if (frameStyle === "polaroid-4x5") {
    const baseLong = Math.max(photoWidth, photoHeight);
    const canvasHeight = baseLong;
    const canvasWidth = Math.max(1, Math.round(baseLong * (4 / 5)));
    const sidePad = Math.round(canvasWidth * 0.065);
    const topPad = Math.round(canvasHeight * 0.055);
    const bottomPad = Math.round(canvasHeight * 0.155);
    const availW = Math.max(1, canvasWidth - sidePad * 2);
    const availH = Math.max(1, canvasHeight - topPad - bottomPad);
    const fit = Math.min(availW / photoWidth, availH / photoHeight);
    const drawWidth = Math.max(1, Math.round(photoWidth * fit));
    const drawHeight = Math.max(1, Math.round(photoHeight * fit));
    return {
      canvasWidth,
      canvasHeight,
      drawX: Math.round((canvasWidth - drawWidth) / 2),
      drawY: topPad + Math.round((availH - drawHeight) / 2),
      drawWidth,
      drawHeight,
    };
  }

  const targetAspect =
    frameStyle === "social-4x5"
      ? 4 / 5
      : frameStyle === "social-1x1" || frameStyle === "marketplace-1x1"
        ? 1
        : 9 / 16;

  // Keep the photo's chosen long edge as the target canvas basis.
  const baseLong = Math.max(photoWidth, photoHeight);
  const canvasWidth =
    targetAspect >= 1 ? baseLong : Math.max(1, Math.round(baseLong * targetAspect));
  const canvasHeight =
    targetAspect <= 1 ? baseLong : Math.max(1, Math.round(baseLong / targetAspect));

  const margin = frameStyle === "marketplace-1x1" ? 0.055 : 0.04;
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

// Only local Brand Kit data URLs are eligible for export.
export async function exportLogo(
  brand?: BrandKitConfig | null,
  loaded?: HTMLImageElement | ImageBitmap | null,
) {
  if (!brand?.logoDataUrl) return null;
  const url = brand.logoDataUrl;
  const error = "Cannot load the Brand Kit logo. Replace it or disable the watermark.";
  if (!url.startsWith("data:image/")) throw Error(error);
  if (loaded && loaded.width && loaded.height &&
      (!("src" in loaded) || loaded.src === url)) return loaded;
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
  } catch {
    throw Error(error);
  }
  if (!image.naturalWidth || !image.naturalHeight) throw Error(error);
  return image;
}

export function localDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(n => String(n).padStart(2, "0")).join("-");
}

export function drawBrandWatermark(
  ctx: CanvasRenderingContext2D,
  bounds: { x: number; y: number; width: number; height: number },
  brand: BrandKitConfig,
  logoImage?: HTMLImageElement | ImageBitmap | null,
  canvasSize?: { width: number; height: number },
  matteTone?: MatteColor,
) {
  const baseText = brand.text.trim();
  const datePart = brand.showDateStamp
    ? localDate()
    : "";
  const text =
    baseText && datePart
      ? `${baseText} · ${datePart}`
      : baseText || datePart;
  if (!text && !logoImage) return;

  const bottomMarginSpace = canvasSize
    ? canvasSize.height - (bounds.y + bounds.height)
    : 0;
  const inBottomMargin =
    brand.position === "margin-bottom" && bottomMarginSpace >= 1 && canvasSize;

  const shortSide = Math.max(60, Math.min(bounds.width, bounds.height));
  const pad = Math.min(bounds.width * 0.1, bounds.height * 0.1,
    Math.max(2, Math.round(shortSide * 0.035)));
  const roomH = inBottomMargin ? bottomMarginSpace : bounds.height - pad * 2;
  const roomW = bounds.width - pad * 2;
  const textFactor =
    brand.scale === "small" ? 0.022 : brand.scale === "large" ? 0.046 : 0.032;
  const logoFactor =
    brand.scale === "small" ? 0.075 : brand.scale === "large" ? 0.165 : 0.115;

  const fontSize = Math.min(roomH * 0.7,
    Math.max(11, Math.round(shortSide * textFactor)));
  ctx.save();
  ctx.globalAlpha = Math.max(0.15, Math.min(1, brand.opacity / 100));
  ctx.font = `${brand.fontWeight??600} ${fontSize}px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
  ctx.textBaseline = "middle";

  let logoW = 0;
  let logoH = 0;
  if (logoImage) {
    const rawW =
      "naturalWidth" in logoImage
        ? logoImage.naturalWidth || logoImage.width
        : logoImage.width;
    const rawH =
      "naturalHeight" in logoImage
        ? logoImage.naturalHeight || logoImage.height
        : logoImage.height;
    if (rawW > 0 && rawH > 0) {
      const targetMax = inBottomMargin
        ? Math.max(16, Math.min(Math.round(bottomMarginSpace * 0.56), Math.round(shortSide * logoFactor)))
        : Math.max(18, Math.round(shortSide * logoFactor));
      const s = Math.min(targetMax / Math.max(rawW, rawH),
        roomW * (text ? 0.4 : 1) / rawW, roomH * 0.85 / rawH);
      logoW = rawW * s;
      logoH = rawH * s;
    }
  }

  const gap = logoW && text ? Math.min(roomW * 0.1, Math.max(3, fontSize * 0.45)) : 0;
  const available = roomW - logoW - gap;
  // Reduce the type size before using canvas maxWidth on long captions.
  const measured = text ? ctx.measureText(text).width : 0;
  const fitted = Math.min(fontSize, Math.max(9, fontSize * available / Math.max(1, measured)));
  ctx.font = `${brand.fontWeight??600} ${fitted}px "Plus Jakarta Sans Variable", system-ui, sans-serif`;
  const textW = text ? Math.min(available, ctx.measureText(text).width) : 0;
  const totalW = logoW + gap + textW;
  const totalH = Math.max(logoH, text ? fitted * 1.25 : 0);

  let startX = bounds.x + bounds.width - pad - totalW;
  if (brand.position === "bottom-left" || brand.position === "top-left") {
    startX = bounds.x + pad;
  } else if (
    brand.position === "bottom-center" ||
    brand.position === "margin-bottom"
  ) {
    startX = bounds.x + (bounds.width - totalW) / 2;
  }

  const startY = inBottomMargin
    ? bounds.y +
      bounds.height +
      (bottomMarginSpace - totalH) / 2
    : brand.position === "top-left" || brand.position === "top-right"
      ? bounds.y + pad
      : bounds.y + bounds.height - pad - totalH;

  const shadowScale = ctx.getTransform().a;
  const effectiveDarkText = inBottomMargin
    ? matteTone !== "charcoal"
    : brand.tone === "dark";

  if (logoImage && logoW > 0 && logoH > 0) {
    const ly = startY + (totalH - logoH) / 2;
    ctx.drawImage(logoImage, startX, ly, logoW, logoH);
  }
  if (!effectiveDarkText) {
    ctx.fillStyle = "#ffffff";
    if (!inBottomMargin) {
      ctx.shadowColor = "rgba(16, 24, 36, 0.55)";
      ctx.shadowBlur = shadowScale * Math.max(3, Math.round(fitted * 0.25));
      ctx.shadowOffsetY = shadowScale;
    }
  } else {
    ctx.fillStyle = "#16263a";
    if (!inBottomMargin) {
      ctx.shadowColor = "rgba(255, 255, 255, 0.65)";
      ctx.shadowBlur = shadowScale * Math.max(3, Math.round(fitted * 0.22));
      ctx.shadowOffsetY = shadowScale;
    }
  }

  if (text) {
    const tx = startX + logoW + gap;
    const ty = startY + totalH / 2;
    ctx.fillText(text, tx, ty, textW);
  }
  ctx.restore();
}

function drawBlurredBackdrop(
  ctx: CanvasRenderingContext2D,
  photo: HTMLCanvasElement,
  canvasWidth: number,
  canvasHeight: number,
) {
  // Multi-step downscale + bilinear upscale produces a smooth, cross-browser soft blur without relying on ctx.filter support.
  const tinyA = document.createElement("canvas");
  tinyA.width = 48;
  tinyA.height = Math.max(24, Math.round((48 * canvasHeight) / canvasWidth));
  const ctxA = tinyA.getContext("2d");
  const tinyB = document.createElement("canvas");
  tinyB.width = 20;
  tinyB.height = Math.max(12, Math.round((20 * canvasHeight) / canvasWidth));
  const ctxB = tinyB.getContext("2d");

  const coverScale = Math.max(
    canvasWidth / photo.width,
    canvasHeight / photo.height,
  );
  const coverW = photo.width * coverScale;
  const coverH = photo.height * coverScale;
  const coverX = (canvasWidth - coverW) / 2;
  const coverY = (canvasHeight - coverH) / 2;

  if (ctxA && ctxB) {
    ctxA.imageSmoothingEnabled = true;
    ctxB.imageSmoothingEnabled = true;
    ctxA.drawImage(
      photo,
      (coverX / canvasWidth) * tinyA.width,
      (coverY / canvasHeight) * tinyA.height,
      (coverW / canvasWidth) * tinyA.width,
      (coverH / canvasHeight) * tinyA.height,
    );
    ctxB.drawImage(tinyA, 0, 0, tinyB.width, tinyB.height);
    ctxA.clearRect(0, 0, tinyA.width, tinyA.height);
    ctxA.drawImage(tinyB, 0, 0, tinyA.width, tinyA.height);
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(tinyA, -8, -8, canvasWidth + 16, canvasHeight + 16);
    ctx.fillStyle = "rgba(18, 24, 32, 0.22)";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    ctx.restore();
  } else {
    ctx.fillStyle = "#181a1c";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }
}

export function composeExportCanvas(
  photo: HTMLCanvasElement,
  options: {
    frameStyle: FrameStyle;
    matteColor: MatteColor;
    brand?: BrandKitConfig | null;
    logoImage?: HTMLImageElement | ImageBitmap | null;
    targetSize?: { width: number; height: number };
  },
): HTMLCanvasElement {
  const { frameStyle, matteColor, brand, logoImage } = options;
  const hasBrand = Boolean(brand && (hasBrandContent(brand) || logoImage));
  if (frameStyle === "none" && !hasBrand) return photo;

  const target = options.targetSize ?? photo;
  const layout = computeFramedDimensions(target.width, target.height, frameStyle);
  // Preview uses the same logical coordinates as the final export.
  const scale = Math.min(1, Math.max(photo.width, photo.height) / Math.max(target.width, target.height));
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(layout.canvasWidth * scale));
  out.height = Math.max(1, Math.round(layout.canvasHeight * scale));
  const ctx = out.getContext("2d");
  if (!ctx) throw Error("Canvas unavailable. Try a smaller size.");
  ctx.scale(out.width / layout.canvasWidth, out.height / layout.canvasHeight);

  if (frameStyle === "story-blur-9x16") {
    drawBlurredBackdrop(ctx, photo, layout.canvasWidth, layout.canvasHeight);
  } else if (frameStyle !== "none") {
    const effectiveMatte =
      frameStyle === "marketplace-1x1" && matteColor === "linen"
        ? matteColors.linen
        : matteColors[matteColor];
    ctx.fillStyle = effectiveMatte;
    ctx.fillRect(0, 0, layout.canvasWidth, layout.canvasHeight);
  }

  if (frameStyle === "story-blur-9x16") {
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
    ctx.shadowBlur = Math.max(8, Math.round(Math.min(out.width, out.height) * 0.02));
    ctx.shadowOffsetY = Math.max(2, Math.round(out.height * 0.005));
    ctx.drawImage(
      photo,
      layout.drawX,
      layout.drawY,
      layout.drawWidth,
      layout.drawHeight,
    );
    ctx.restore();
  } else {
    ctx.drawImage(
      photo,
      layout.drawX,
      layout.drawY,
      layout.drawWidth,
      layout.drawHeight,
    );
  }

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
      { width: layout.canvasWidth, height: layout.canvasHeight },
      frameStyle === "story-blur-9x16" ? "charcoal" : matteColor,
    );
  }
  return out;
}
