import { adjustPixels, type Adjustments } from "./engine";

export type PixelWorkerRequest = {
  id: number;
  buffer: ArrayBuffer;
  width: number;
  adjustments: Adjustments;
};

export type PixelWorkerResponse = {
  id: number;
  buffer: ArrayBuffer;
};

self.onmessage = (event: MessageEvent<PixelWorkerRequest>) => {
  const { id, buffer, width, adjustments } = event.data;
  const pixels = new Uint8ClampedArray(buffer);
  adjustPixels(pixels, adjustments, width);
  const reply: PixelWorkerResponse = { id, buffer: pixels.buffer };
  (self as unknown as Worker).postMessage(reply, [pixels.buffer]);
};
