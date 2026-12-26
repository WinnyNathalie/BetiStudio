import { expect, it } from "vitest";
import { encodeEdit, decodeEdit } from "./editCodec";
import { initialEdit, type Edit } from "./engine";
import { parseCubeLut } from "./lut";
import { pack, unpack } from "./backup";
const lut = parseCubeLut("LUT_3D_SIZE 2\n" + "0.1 0.2 0.3\n".repeat(8));
const edit: Edit = {
  ...initialEdit(),
  lut: { lut, enabled: true, intensity: 80 },
  denoise: { luminance: 10, color: 5, detail: 50 },
  perspective: { vertical: 10, horizontal: 0, distortion: 0 },
  retouch: [
    {
      id: "a",
      mode: "clone",
      targetX: 0.2,
      targetY: 0.4,
      sourceX: 0.3,
      sourceY: 0.1,
      radiusPct: 5,
      opacity: 80,
      feather: 30,
    },
  ],
};
it("preserves advanced edits across binary backup and legacy indexed LUT JSON", async () => {
  const photo = new Blob(["bytes"], { type: "image/jpeg" });
  const restored = await unpack(await pack(photo, "LUT", edit));
  expect(restored.edit).toEqual(edit);
  expect(restored.edit.lut?.lut.table).toBeInstanceOf(Float32Array);
  expect(decodeEdit(JSON.parse(JSON.stringify(edit)))).toEqual(edit);
  expect(await restored.source.text()).toBe("bytes");
});
it("rejects malformed advanced edits", () => {
  for (const patch of [
    { editVersion: 8 },
    { perspective: { ...edit.perspective, vertical: 51 } },
    { retouch: [{}] },
    { denoise: { ...edit.denoise, color: 101 } },
    {
      lut: {
        ...edit.lut,
        lut: { ...lut, table: new Float32Array(24).fill(NaN) },
      },
    },
    { lut: { ...edit.lut, lut: { ...lut, table: "bad" } } },
  ])
    expect(() => decodeEdit({ ...encodeEdit(edit), ...patch })).toThrow();
});
