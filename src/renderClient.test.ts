import { describe, expect, it } from "vitest";
import { adjustPixels, neutral } from "./engine";
import { adjustPixelsAsync } from "./renderClient";

describe("renderClient adjustPixelsAsync", () => {
  it("falls back synchronously when Worker is unavailable and matches adjustPixels", async () => {
    const sample = new Uint8ClampedArray([
      40, 90, 160, 255,
      180, 120, 60, 255,
      250, 240, 230, 255,
      10, 20, 30, 255,
    ]);
    const expected = new Uint8ClampedArray(sample);
    const adj = {
      ...neutral,
      exposure: 0.4,
      contrast: 15,
      highlights: -20,
      shadows: 25,
      temperature: 12,
      vibrance: 18,
    };
    adjustPixels(expected, adj, 2);

    const actual = await adjustPixelsAsync(sample, 2, adj);
    expect(actual).not.toBeNull();
    expect(Array.from(actual!)).toEqual(Array.from(expected));
  });
});
