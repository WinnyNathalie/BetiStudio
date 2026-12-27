import { applyPixelPlan, type Adjustments, type PixelPlan } from "./engine";
import type { PixelWorkerRequest, PixelWorkerResponse } from "./renderWorker";

type Job = {
  request: PixelWorkerRequest;
  bytes: number;
  recover: () => Uint8ClampedArray<ArrayBuffer>;
  resolve: (value: Uint8ClampedArray<ArrayBuffer> | null) => void;
  reject: (error: unknown) => void;
  cancelled: boolean;
};

// One channel per editor. Only one message can be outstanding in the worker.
export function createRenderClient() {
  let worker: Worker | undefined;
  let disabled = false;
  let sequence = 0;
  let active: Job | undefined;
  let next: Job | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;

  function stop() {
    clearTimeout(timeout);
    worker?.terminate();
    worker = undefined;
  }
  function fallback(job: Job) {
    if (job.cancelled) return;
    try {
      // The original ImageData may already belong to a failed worker.
      const { buffer, width, plan } = job.request;
      const pixels = buffer.byteLength
        ? new Uint8ClampedArray(buffer)
        : job.recover();
      applyPixelPlan(pixels, width, plan);
      job.resolve(pixels);
    } catch (error) {
      job.reject(error);
    }
  }
  function failed() {
    stop();
    disabled = true;
    const job = active;
    active = undefined;
    if (job) fallback(job);
    pump();
  }
  function pump() {
    if (active || !next) return;
    const job = next;
    next = undefined;
    if (disabled || typeof Worker === "undefined") return fallback(job);
    active = job;
    try {
      if (!worker) {
        const channel = new Worker(
          new URL("./renderWorker.ts", import.meta.url),
          { type: "module" },
        );
        worker = channel;
        channel.onerror = channel.onmessageerror = (event: Event) => {
          event.preventDefault();
          if (channel === worker) failed();
        };
        channel.onmessage = ({ data }: MessageEvent<PixelWorkerResponse>) => {
          if (channel !== worker || !active) return;
          if (data?.id !== active.request.id) {
            if (data?.id < active.request.id) return;
            return failed();
          }
          if (
            !(data.buffer instanceof ArrayBuffer) ||
            data.buffer.byteLength !== active.bytes
          )
            return failed();
          clearTimeout(timeout);
          if (!active.cancelled)
            active.resolve(new Uint8ClampedArray(data.buffer));
          active = undefined;
          pump();
        };
      }
      // Silent worker exits don't always dispatch an error.
      timeout = setTimeout(failed, job.bytes > 8_000_000 ? 120000 : 15000);
      worker.postMessage(job.request, [job.request.buffer]);
    } catch {
      failed();
    }
  }
  function cancel() {
    next?.resolve(null);
    next = undefined;
    if (active) {
      active.cancelled = true;
      active.resolve(null);
      // Don't let an obsolete large native inspection stall a drag.
      if (active.bytes > 8_000_000) {
        stop();
        active = undefined;
      }
    }
  }
  function run(
    pixels: Uint8ClampedArray<ArrayBuffer>,
    width: number,
    plan: PixelPlan,
    recover: Job["recover"],
  ) {
    cancel();
    return new Promise<Uint8ClampedArray<ArrayBuffer> | null>(
      (resolve, reject) => {
        next = {
          request: { id: ++sequence, buffer: pixels.buffer, width, plan },
          bytes: pixels.byteLength,
          recover,
          resolve,
          reject,
          cancelled: false,
        };
        pump();
      },
    );
  }
  return {
    run,
    cancel,
    dispose() {
      cancel();
      stop();
      active = undefined;
    },
  };
}

// Compatibility entry point for adjustment-only callers. Keep their source attached.
export async function adjustPixelsAsync(
  pixels: Uint8ClampedArray,
  width: number,
  adjustments: Adjustments,
) {
  const client = createRenderClient();
  try {
    return await client.run(pixels.slice(), width, { adjustments }, () =>
      pixels.slice(),
    );
  } finally {
    client.dispose();
  }
}
