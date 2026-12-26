import { record, decodeEdit, encodeEdit } from "./editCodec";
import type { Edit } from "./engine";
const headerLimit = 12 * 1024 * 1024;
const magic = "BETI0001";
const prefixLength = 12;
const invalid = "Invalid or damaged BetiStudio backup.";
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
const types = ["image/jpeg", "image/png", "image/webp"];
function uint32(value: number) {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value);
  return bytes;
}
// Detect accidental corruption without loading the entire original into memory.
const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1;
  return n;
});
async function checksum(blob: Blob) {
  let crc = 0xffffffff;
  const reader = blob.stream().getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      for (let i = 0; i < value.length; i++)
        crc = table[(crc ^ value[i]) & 255] ^ (crc >>> 8);
    }
  } finally {
    reader.releaseLock();
  }
  return ~crc >>> 0;
}
export async function pack(source: Blob, name: string, edit: Edit) {
  if (
    !name.trim() ||
    name.length > 100 ||
    !types.includes(source.type) ||
    !source.size
  )
    throw Error("Cannot back up this project.");
  const header = encoder.encode(
    JSON.stringify({
      name,
      type: source.type,
      size: source.size,
      edit: encodeEdit(edit),
    }),
  );
  if (header.length > headerLimit) throw Error(invalid);
  const body = new Blob([magic, uint32(header.length), header, source]);
  return new Blob([body, uint32(await checksum(body))], {
    type: "application/octet-stream",
  });
}
export async function unpack(file: Blob) {
  if (file.size <= prefixLength + 4) throw Error(invalid);
  const prefix = await file.slice(0, prefixLength).arrayBuffer();
  if (new TextDecoder().decode(prefix.slice(0, 8)) !== magic)
    throw Error("Choose a supported BetiStudio .beti backup.");
  const length = new DataView(prefix).getUint32(8);
  const start = prefixLength + length;
  if (length > headerLimit || start >= file.size - 4) throw Error(invalid);
  let data: unknown;
  try {
    data = JSON.parse(
      decoder.decode(await file.slice(prefixLength, start).arrayBuffer()),
    );
  } catch {
    throw Error(invalid);
  }
  const { name, type, size, edit } = record(data, [
    "name",
    "type",
    "size",
    "edit",
  ]);
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 100 ||
    typeof type !== "string" ||
    !types.includes(type) ||
    size !== file.size - start - 4
  )
    throw Error(invalid);

  const expected = new DataView(await file.slice(-4).arrayBuffer()).getUint32(
    0,
  );
  if ((await checksum(file.slice(0, -4))) !== expected) throw Error(invalid);
  return { name, source: file.slice(start, -4, type), edit: decodeEdit(edit) };
}
export async function downloadBackup(source: Blob, name: string, edit: Edit) {
  const blob = await pack(source, name, edit);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name.replace(/[\\/:*?"<>|]/g, "-") + ".beti";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
