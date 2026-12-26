import { adjustPixels, type Adjustments } from "./engine";
import type { PixelWorkerRequest, PixelWorkerResponse } from "./renderWorker";

type PendingJob = {
  id: number;
  resolve: (pixels: Uint8ClampedArray | null) => void;
};

let worker: Worker | null = null;
let workerUnavailable = false;
let nextRequestId = 1;
let latestRequestId = 0;
let activeJob: PendingJob | null = null;

function ensureWorker(): Worker | null {
  if (workerUnavailable || typeof Worker === "undefined") return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL("./renderWorker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = (event: MessageEvent<PixelWorkerResponse>) => {
      const { id, buffer } = event.data;
      if (activeJob && activeJob.id === id) {
        const job = activeJob;
        activeJob = null;
        if (id === latestRequestId) {
          job.resolve(new Uint8ClampedArray(buffer));
        } else {
          job.resolve(null);
        }
      }
    };
    worker.onerror = () => {
      workerUnavailable = true;
      worker?.terminate();
      worker = null;
      if (activeJob) {
        activeJob.resolve(null);
        activeJob = null;
      }
    };
    return worker;
  } catch {
    workerUnavailable = true;
    return null;
  }
}

/**
 * Processes pixel data off the main thread using Transferable ArrayBuffer
 * with latest-request-wins cancellation and automatic synchronous fallback.
 */
export function adjustPixelsAsync(
  pixels: Uint8ClampedArray,
  width: number,
  adjustments: Adjustments,
): Promise<Uint8ClampedArray | null> {
  const id = nextRequestId++;
  latestRequestId = id;

  const w = ensureWorker();
  if (!w) {
    adjustPixels(pixels, adjustments, width);
    return Promise.resolve(id === latestRequestId ? pixels : null);
  }

  // Cancel any stale in-flight consumer immediately.
  if (activeJob) {
    activeJob.resolve(null);
    activeJob = null;
  }

  const copy = new Uint8ClampedArray(pixels);
  const req: PixelWorkerRequest = {
    id,
    buffer: copy.buffer,
    width,
    adjustments,
  };

  return new Promise((resolve) => {
    activeJob = { id, resolve };
    w.postMessage(req, [copy.buffer]);
  });
}

export function disposeRenderWorker() {
  if (worker) {
    worker.terminate();
    worker = null;
  }
  if (activeJob) {
    activeJob.resolve(null);
    activeJob = null;
  }
}
