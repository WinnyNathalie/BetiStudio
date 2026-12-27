import { afterEach, expect, it, vi } from "vitest";
import { createRenderClient } from "./renderClient";
import type { PixelWorkerRequest } from "./renderWorker";
import { neutral } from "./engine";

class Channel {
  messages: PixelWorkerRequest[] = [];
  onmessage!: (event: { data: PixelWorkerRequest }) => void;
  onerror!: (event: Event) => void;
  terminate = vi.fn();
  postMessage(message: PixelWorkerRequest, transfer: ArrayBuffer[]) {
    this.messages.push(structuredClone(message, { transfer }));
  }
  reply(index: number) {
    this.onmessage({ data: this.messages[index] });
  }
}
function setup() {
  const channel = new Channel();
  vi.stubGlobal(
    "Worker",
    class {
      constructor() {
        return channel;
      }
    },
  );
  const client = createRenderClient();
  const run = (n: number) =>
    client.run(new Uint8ClampedArray([n, 20, 30, 255]), 1, {}, () => {
      throw Error("unexpected recovery");
    });
  return { client, channel, run };
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("bounds a burst, settles obsolete requests, ignores duplicate replies and cancels on disposal", async () => {
  const { client, channel, run } = setup();
  const burst = Array.from({ length: 100 }, (_, i) => run(i));
  expect(await Promise.all(burst.slice(0, -1))).toEqual(Array(99).fill(null));
  expect(channel.messages).toHaveLength(1);
  channel.reply(0);
  expect(channel.messages).toHaveLength(2);
  channel.reply(0);
  channel.reply(1);
  expect((await burst.at(-1))?.[0]).toBe(99);
  const a = run(1),
    b = run(2);
  client.dispose();
  expect(await Promise.all([a, b])).toEqual([null, null]);
  expect(channel.terminate).toHaveBeenCalledOnce();
});

it.each(["error", "timeout", "delivery", "constructor"])(
  "recovers after %s",
  async (mode) => {
    vi.useFakeTimers();
    const { client, channel } = setup();
    if (mode === "delivery")
      channel.postMessage = () => {
        throw Error("blocked");
      };
    if (mode === "constructor")
      vi.stubGlobal(
        "Worker",
        class {
          constructor() {
            throw Error("blocked");
          }
        },
      );
    const pixels = new Uint8ClampedArray([64, 64, 64, 255]);
    const recover = vi.fn(() => new Uint8ClampedArray([64, 64, 64, 255]));
    const result = client.run(
      pixels,
      1,
      { adjustments: { ...neutral, exposure: 1 } },
      recover,
    );
    if (mode === "error") channel.onerror(new Event("error"));
    if (mode === "timeout") vi.advanceTimersByTime(16000);
    expect((await result)?.[0]).toBeGreaterThan(64);
    expect(recover).toHaveBeenCalledTimes(
      mode === "error" || mode === "timeout" ? 1 : 0,
    );
    client.dispose();
  },
);

it("never runs fallback on cancelled work and isolates sessions", async () => {
  const a = setup();
  const stale = a.run(1),
    latest = a.run(2);
  const b = setup();
  const other = b.run(3);
  a.channel.onerror(new Event("error"));
  expect(await stale).toBeNull();
  expect((await latest)?.[0]).toBe(2);
  a.client.dispose();
  b.channel.reply(0);
  expect((await other)?.[0]).toBe(3);
  b.client.dispose();
});
