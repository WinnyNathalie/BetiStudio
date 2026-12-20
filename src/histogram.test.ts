import { expect, it } from "vitest";
import { histogram } from "./histogram";
it("counts black, white and luma while ignoring fully transparent pixels", () => {
  const { total, bins } = histogram(
    new Uint8ClampedArray([
      0, 0, 0, 255, 255, 255, 255, 255, 255, 0, 0, 255, 0, 0, 0, 0,
    ]),
  );
  expect(total).toBe(3);
  expect([bins[0], bins[54], bins[255]]).toEqual([1, 1, 1]);
});
