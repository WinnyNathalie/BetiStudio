import { it, expect } from "vitest";
import { pack, unpack } from "./backup";
import { initialEdit } from "./engine";
const photo = new Blob([new Uint8Array([1, 0, 255, 127])], {
  type: "image/png",
});
it("preserves the original bytes and the complete editable state", async () => {
  const edit = initialEdit();
  Object.assign(edit, { ratio: "free", rotation: 270, flipY: true });
  edit.frame.width = 68;
  edit.frame.angle = -1.5;
  edit.adjustments.exposure = 0.45;
  const restored = await unpack(await pack(photo, "Café 🌿", edit));
  expect(restored.name).toBe("Café 🌿");
  expect(restored.edit).toEqual(edit);
  expect(restored.source.type).toBe(photo.type);
  expect(await restored.source.arrayBuffer()).toEqual(
    await photo.arrayBuffer(),
  );
});
it("rejects truncation, unknown versions and changed original data", async () => {
  const file = await pack(photo, "Photo", initialEdit());
  await expect(unpack(file.slice(0, -1))).rejects.toThrow();
  await expect(unpack(new Blob(["BETI0002", file.slice(8)]))).rejects.toThrow();
  await expect(
    unpack(new Blob([file.slice(0, -5), "x", file.slice(-4)])),
  ).rejects.toThrow(/damaged/);
});
it("rejects invalid settings", async () => {
  const edit = initialEdit();
  await expect(
    pack(photo, "Photo", { ...edit, rotation: 89 }),
  ).rejects.toThrow();
  await expect(
    pack(photo, "Photo", { ...edit, frame: { ...edit.frame, width: 0 } }),
  ).rejects.toThrow();
  edit.adjustments.exposure = 4;
  await expect(pack(photo, "Photo", edit)).rejects.toThrow();
});
