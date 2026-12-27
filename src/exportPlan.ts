import { computeFramedDimensions, type FrameStyle } from "./brand";
import { outputSize, validCanvasSize } from "./engine";

export function exportPlan(
  crop: { width: number; height: number } | null,
  size: string,
  longEdge: number,
  frameStyle: FrameStyle,
) {
  const limit =
    size === "original"
      ? Infinity
      : size === "custom"
        ? longEdge
        : Number(size);
  const baseOutput = crop ? outputSize(crop, limit, size === "custom") : null;
  const framedLayout = baseOutput
    ? computeFramedDimensions(baseOutput.width, baseOutput.height, frameStyle)
    : null;
  const output = framedLayout
    ? { width: framedLayout.canvasWidth, height: framedLayout.canvasHeight }
    : null;
  const invalid =
    !validCanvasSize(baseOutput) ||
    !validCanvasSize(output) ||
    (size === "custom" && (!Number.isInteger(longEdge) || longEdge < 1));
  return { limit, baseOutput, output, invalid };
}
