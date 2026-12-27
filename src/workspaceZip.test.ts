import { expect, it } from "vitest";
import { unzipSync, zipSync, strToU8 } from "fflate";
import {
  assemble,
  crc32Bytes,
  readZip,
  checksum,
  maxPhoto,
} from "./workspaceZip";
function part(name: string, text = "{}") {
  const data = strToU8(text);
  return {
    name,
    blob: new Blob([new Uint8Array(data)]),
    crc: crc32Bytes(data),
  };
}
const manifest = part("manifest.json");
it("produces standard STORE files and rejects duplicate, unsafe and inconsistent entries", async () => {
  const archive = assemble([manifest, part("originals/a.png", "photo")]);
  const bytes = new Uint8Array(await archive.arrayBuffer());
  expect(unzipSync(bytes)["originals/a.png"]).toEqual(strToU8("photo"));
  expect((await readZip(archive, {})).size).toBe(2);
  for (const bad of [
    assemble([manifest, manifest]),
    assemble([manifest, part("../a")]),
    archive.slice(0, -1),
    assemble([{ ...manifest, crc: 0 }]),
  ]) {
    await expect(readZip(bad, {})).rejects.toThrow();
  }
  for (const offset of [
    6,
    14,
    18,
    22,
    26,
    30,
    bytes.length - 12,
    bytes.length - 6,
  ]) {
    const copy = bytes.slice();
    copy[offset] ^= 1;
    await expect(readZip(new Blob([copy]), {})).rejects.toThrow();
  }
});
it("bounds declarations before inflation and rejects expanded output beyond declarations", async () => {
  const bytes = new Uint8Array(
    zipSync({ "manifest.json": new Uint8Array(20000) }),
  );
  const view = new DataView(bytes.buffer);
  const directory = view.getUint32(bytes.length - 6, true);
  for (const size of [1, maxPhoto + 1]) {
    view.setUint32(directory + 24, size, true);
    view.setUint32(22, size, true);
    await expect(readZip(new Blob([bytes]), {})).rejects.toThrow();
  }
});
it("cancels between chunks and computes the standard CRC across boundaries", async () => {
  const data = new Uint8Array(600000).fill(5);
  expect(await checksum(new Blob([data]), {}, "test")).toBe(crc32Bytes(data));
  const ctrl = new AbortController();
  await expect(
    checksum(
      new Blob([data]),
      {
        signal: ctrl.signal,
        onProgress: (_, n) => {
          if (n > 0) ctrl.abort();
        },
      },
      "test",
    ),
  ).rejects.toMatchObject({ name: "AbortError" });
});
