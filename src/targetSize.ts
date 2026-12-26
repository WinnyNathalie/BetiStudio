export type TargetSizeResult = {
  blob: Blob;
  qualityUsed: number;
  actualBytes: number;
  exceedsTarget: boolean;
  note?: string;
};

function encodeCanvas(
  canvas: HTMLCanvasElement,
  format: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, format, quality));
}

/**
 * Encodes a canvas using bounded binary search on quality (0.35..0.98)
 * to meet a requested byte budget for JPEG/WebP without silently downscaling.
 */
export async function encodeToTargetSize(
  canvas: HTMLCanvasElement,
  format: string,
  initialQuality: number,
  targetBytes: number | null,
  signal?: AbortSignal,
): Promise<TargetSizeResult> {
  async function encode(quality: number) {
    signal?.throwIfAborted();
    const blob = await encodeCanvas(canvas, format, quality);
    signal?.throwIfAborted();
    if (!blob || blob.type !== format)
      throw Error("This browser cannot export the selected format.");
    return blob;
  }
  if (!targetBytes || targetBytes <= 0 || format === "image/png") {
    const blob = await encode(initialQuality);

    return {
      blob,
      qualityUsed: initialQuality,
      actualBytes: blob.size,
      exceedsTarget: Boolean(targetBytes && blob.size > targetBytes),
      note:
        targetBytes && format === "image/png"
          ? "PNG is lossless and ignores quality reduction. Switch to JPEG or WebP for target file sizes."
          : undefined,
    };
  }

  // First check requested quality.
  const initialBlob = await encode(initialQuality);

  if (initialBlob.size <= targetBytes) {
    return {
      blob: initialBlob,
      qualityUsed: initialQuality,
      actualBytes: initialBlob.size,
      exceedsTarget: false,
    };
  }

  let low = 0.35;
  let high = Math.min(0.98, initialQuality);
  let bestBlob: Blob | null = null;
  let bestQuality = low;

  // Bounded 6-step binary search.
  for (let i = 0; i < 6; i++) {
    const mid = Number(((low + high) / 2).toFixed(3));
    const candidate = await encode(mid);

    if (candidate.size <= targetBytes) {
      bestBlob = candidate;
      bestQuality = mid;
      low = mid;
    } else {
      high = mid;
    }
  }

  if (bestBlob) {
    return {
      blob: bestBlob,
      qualityUsed: bestQuality,
      actualBytes: bestBlob.size,
      exceedsTarget: false,
    };
  }

  // Even at minimum quality (35%), file exceeds target; never silently downscale.
  const minBlob = await encode(0.35);
  const finalBlob = minBlob;
  return {
    blob: finalBlob,
    qualityUsed: 0.35,
    actualBytes: finalBlob.size,
    exceedsTarget: finalBlob.size > targetBytes,
    note:
      finalBlob.size > targetBytes
        ? "Minimum quality still exceeds target size. Reduce output dimensions explicitly to shrink further."
        : undefined,
  };
}
