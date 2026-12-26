import { expect, it } from "vitest";
import { exportPlan } from "./exportPlan";

const photo = { width: 1200, height: 900 };

it("rejects oversized intermediate images even if the border reduces the result", () => {
  const plan = exportPlan(photo, "custom", 6000, "border-4");
  expect(plan.output).toEqual({ width: 5604, height: 4282 });
  expect(plan.invalid).toBe(true);
});
it("rejects a square frame that exceeds the limit on a valid photo", () => {
  expect(
    exportPlan({ width: 6000, height: 4000 }, "original", 0, "marketplace-1x1")
      .invalid,
  ).toBe(true);
});
it("accepts exactly 24 MP without a frame", () => {
  expect(
    exportPlan({ width: 6000, height: 4000 }, "original", 0, "none").invalid,
  ).toBe(false);
});
it("keeps the source dimensions for larger non-custom presets", () => {
  expect(exportPlan(photo, "2048", 0, "none").output).toEqual(photo);
});
it("rejects very wide panoramas and very tall portraits above 10,000 px", () => {
  expect(exportPlan({ width: 12000, height: 1000 }, "original", 0, "none").invalid).toBe(true);
  expect(exportPlan({ width: 1000, height: 12000 }, "original", 0, "none").invalid).toBe(true);
});
it("rejects empty, negative, zero, fractional, and NaN custom dimensions", () => {
  expect(exportPlan(photo, "custom", 0, "none").invalid).toBe(true);
  expect(exportPlan(photo, "custom", -500, "none").invalid).toBe(true);
  expect(exportPlan(photo, "custom", 1234.5, "none").invalid).toBe(true);
  expect(exportPlan(photo, "custom", Number.NaN, "none").invalid).toBe(true);
});

