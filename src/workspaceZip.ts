// BetiStudio emits single-disk ZIP32 STORE. Keep photo payloads as Blob slices.
export const maxArchive = 512 * 1024 * 1024,
  maxManifest = 32 * 1024 * 1024,
  maxPhoto = 64 * 1024 * 1024,
  maxProjects = 500;
export type Progress = {
  signal?: AbortSignal;
  onProgress?: (stage: string, done: number, total: number) => void;
};
export function check(o: Progress, stage?: string, done = 0, total = 1) {
  if (stage) o.onProgress?.(stage, done, total);
  if (o.signal?.aborted)
    throw new DOMException("Workspace operation cancelled.", "AbortError");
}
function requireZip(ok: boolean) {
  if (!ok) throw Error("Invalid, unsupported or oversized workspace ZIP.");
}
const table = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1;
  return n;
});
export function crc32Bytes(bytes: Uint8Array, previous = 0) {
  let crc = ~previous;
  for (let i = 0; i < bytes.length; i++)
    crc = table[(crc ^ bytes[i]) & 255] ^ (crc >>> 8);
  return ~crc >>> 0;
}
export async function checksum(blob: Blob, o: Progress, label: string) {
  let crc = 0;
  const step = 256 * 1024;
  for (let i = 0; i < blob.size; i += step) {
    check(o, label, i, blob.size);
    crc = crc32Bytes(
      new Uint8Array(await blob.slice(i, i + step).arrayBuffer()),
      crc,
    );
  }
  check(o, label, blob.size, blob.size);
  return crc;
}
export type Part = { name: string; blob: Blob; crc: number };
function header(part: Part, offset?: number) {
  const central = offset !== undefined,
    base = central ? 46 : 30,
    delta = central ? 2 : 0;
  const buf = new ArrayBuffer(base + part.name.length),
    v = new DataView(buf);
  v.setUint32(0, central ? 0x02014b50 : 0x04034b50, true);
  if (central) {
    v.setUint16(4, 20, true);
    v.setUint32(42, offset, true);
  }
  v.setUint16(4 + delta, 20, true);
  v.setUint16(12 + delta, 33, true);
  v.setUint32(14 + delta, part.crc, true);
  v.setUint32(18 + delta, part.blob.size, true);
  v.setUint32(22 + delta, part.blob.size, true);
  v.setUint16(26 + delta, part.name.length, true);
  new Uint8Array(buf, base).set(new TextEncoder().encode(part.name));
  return buf;
}
export function assemble(parts: Part[]) {
  const files: BlobPart[] = [],
    directory: ArrayBuffer[] = [];
  let offset = 0,
    size = 0;
  for (const part of parts) {
    const local = header(part),
      entry = header(part, offset);
    files.push(local, part.blob);
    directory.push(entry);
    offset += local.byteLength + part.blob.size;
    size += entry.byteLength;
  }
  requireZip(
    offset + size + 22 <= maxArchive && parts.length <= maxProjects + 1,
  );
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, parts.length, true);
  end.setUint16(10, parts.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new Blob([...files, ...directory, end.buffer], {
    type: "application/octet-stream",
  });
}
async function expand(blob: Blob, size: number, o: Progress) {
  if (typeof DecompressionStream === "undefined")
    throw Error("This browser cannot read compressed archives.");
  const stream = blob
    .stream()
    .pipeThrough(new DecompressionStream("deflate-raw"))
    .getReader();
  const parts: Blob[] = [];
  let total = 0;
  try {
    while (true) {
      check(o);
      const { done, value } = await stream.read();
      if (done) break;
      total += value.length;
      requireZip(total <= size);
      parts.push(new Blob([value]));
    }
    requireZip(total === size);
    return new Blob(parts);
  } finally {
    await stream.cancel().catch(() => {});
  }
}
export async function readZip(file: Blob, o: Progress) {
  requireZip(file.size >= 22 && file.size <= maxArchive);
  const view = async (start: number, n: number) =>
    new DataView(await file.slice(start, start + n).arrayBuffer());
  const end = await view(file.size - 22, 22);
  const count = end.getUint16(10, true),
    length = end.getUint32(12, true),
    start = end.getUint32(16, true);
  requireZip(
    end.getUint32(0, true) === 0x06054b50 &&
      !end.getUint32(4, true) &&
      !end.getUint16(20, true) &&
      count === end.getUint16(8, true) &&
      count > 0 &&
      count <= maxProjects + 1 &&
      length <= count * 256 &&
      start + length + 22 === file.size,
  );
  const dir = await view(start, length),
    entries = new Map<string, Part>();
  let cursor = 0,
    offset = 0,
    total = 0;
  const decode = (v: DataView, i: number, n: number) =>
    new TextDecoder("utf8", { fatal: true }).decode(
      new Uint8Array(v.buffer, i, n),
    );
  for (let i = 0; i < count; i++) {
    check(o, "Checking ZIP entries", i, count);
    const u = (n: number) => dir.getUint16(cursor + n, true),
      d = (n: number) => dir.getUint32(cursor + n, true);
    const n = u(28),
      packed = d(20),
      size = d(24),
      crc = d(16),
      method = u(10);
    requireZip(
      d(0) === 0x02014b50 &&
        d(42) === offset &&
        u(8) === 0 &&
        (method === 0 || method === 8) &&
        !u(30) &&
        !u(32) &&
        !u(34) &&
        n > 0 &&
        n <= 180,
    );
    const name = decode(dir, cursor + 46, n);
    total += size;
    requireZip(
      !entries.has(name) &&
        (name === "manifest.json"
          ? size <= maxManifest
          : /^originals\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(name) &&
            size <= maxPhoto) &&
        size > 0 &&
        packed > 0 &&
        total <= maxArchive &&
        offset + 30 + n + packed <= start &&
        (method === 8 || packed === size),
    );
    const local = await view(offset, 30 + n);
    requireZip(
      local.getUint32(0, true) === 0x04034b50 &&
        !local.getUint16(6, true) &&
        local.getUint16(8, true) === method &&
        local.getUint32(14, true) === crc &&
        local.getUint32(18, true) === packed &&
        local.getUint32(22, true) === size &&
        local.getUint16(26, true) === n &&
        !local.getUint16(28, true) &&
        decode(local, 30, n) === name,
    );
    offset += 30 + n;
    const data = file.slice(offset, offset + packed);
    const blob = method === 8 ? await expand(data, size, o) : data;
    if ((await checksum(blob, o, "Checking " + name)) !== crc)
      throw Error("ZIP checksum mismatch: " + name);
    entries.set(name, { name, blob, crc });
    offset += packed;
    cursor += 46 + n;
  }
  requireZip(
    cursor === length && offset === start && entries.has("manifest.json"),
  );
  return entries;
}
