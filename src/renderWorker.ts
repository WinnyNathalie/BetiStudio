import { applyPixelPlan, type PixelPlan } from "./engine";

export type PixelWorkerRequest = {
  id: number;
  buffer: ArrayBuffer;
  width: number;
  plan: PixelPlan;
};
export type PixelWorkerResponse = Pick<PixelWorkerRequest, "id" | "buffer">;

self.onmessage = ({ data }: MessageEvent<PixelWorkerRequest>) => {
  const { id, buffer, width, plan } = data;
  applyPixelPlan(new Uint8ClampedArray(buffer), width, plan);
  const reply: PixelWorkerResponse = { id, buffer };
  (self as unknown as Worker).postMessage(reply, [buffer]);
};
