import {
  emptyMask,
  maxMasks,
  pointCount,
  localKeys,
  localControls,
  maxPoints,
  maxStrokes,
  type Mask,
} from "./mask";
import { gradingKeys } from "./finishing";
import { curveKeys, hslKeys } from "./color";
import { basicNeutral, initialEdit, type Edit } from "./engine";
import { parseRecipe, keys } from "./recipes";

const magic = "BETI0001";
const prefixLength = 12;
const invalid = "Invalid or damaged BetiStudio backup.";
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });
const types = ["image/jpeg", "image/png", "image/webp"];
const ratios = [
  "original",
  "free",
  "1:1",
  "4:5",
  "3:4",
  "4:3",
  "3:2",
  "2:3",
  "9:16",
  "16:9",
];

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
function record(value: unknown, fields: string[]): Record<string, unknown> {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    Object.keys(value).length !== fields.length ||
    fields.some((field) => !Object.hasOwn(value, field))
  )
    throw Error(invalid);
  return value as Record<string, unknown>;
}
function numberIn(value: unknown, min: number, max: number) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < min ||
    value > max
  )
    throw Error(invalid);
  return value;
}
const headerLimit = 4 * 1024 * 1024;
function validateMask(value: unknown) {
  const fields = Object.keys(emptyMask);
  for (const key of ["gradient", "hidden"])
    if (value && typeof value === "object" && Object.hasOwn(value, key))
      fields.push(key);
  const raw = record(value, fields);
  if (!Array.isArray(raw.strokes) || raw.strokes.length > maxStrokes)
    throw Error(invalid);
  const mask: Mask = { ...emptyMask, strokes: [] };
  for (const key of localKeys)
    mask[key] = numberIn(raw[key], -localControls[key], localControls[key]);
  if ("hidden" in raw) {
    if (typeof raw.hidden !== "boolean") throw Error(invalid);
    mask.hidden = raw.hidden;
  }
  if ("gradient" in raw) {
    const g = record(raw.gradient, ["kind", "points", "invert", "feather"]);
    if (
      (g.kind !== "Linear" && g.kind !== "Radial") ||
      typeof g.invert !== "boolean" ||
      !Array.isArray(g.points) ||
      ![0, 4].includes(g.points.length) ||
      raw.strokes.length
    )
      throw Error(invalid);
    mask.gradient = {
      kind: g.kind,
      points: g.points.map((n) => numberIn(n, -80000000, 80000000)),
      invert: g.invert,
      feather: numberIn(g.feather, 0, 100),
    };
  }
  let remaining = maxPoints;
  for (const item of raw.strokes) {
    const { points, diameter, feather, erase } = record(item, [
      "points",
      "diameter",
      "feather",
      "erase",
    ]);
    if (
      typeof erase !== "boolean" ||
      !Array.isArray(points) ||
      !points.length ||
      points.length % 2 ||
      points.length > remaining * 2
    )
      throw Error(invalid);
    remaining -= points.length / 2;
    mask.strokes.push({
      erase,
      diameter: numberIn(diameter, 0.001, 80000000),
      feather: numberIn(feather, 0, 100),
      points: points.map((n) => numberIn(n, -80000000, 80000000)),
    });
  }
  return mask;
}
function validateEdit(value: unknown): Edit {
  const names = Object.keys(initialEdit());
  if (value && typeof value === "object" && Object.hasOwn(value, "mask"))
    names.push("mask");
  if (value && typeof value === "object" && Object.hasOwn(value, "masks")) {
    if (names.includes("mask")) throw Error(invalid);
    names.push("masks");
  }
  const edit = record(value, names);
  let masks: Mask[] | undefined;
  if ("masks" in edit) {
    if (!Array.isArray(edit.masks) || edit.masks.length > maxMasks)
      throw Error(invalid);
    masks = edit.masks.map(validateMask);
    const strokes = masks.flatMap((m) => m.strokes);
    if (strokes.length > maxStrokes || pointCount(strokes) > maxPoints)
      throw Error(invalid);
  }
  const frame = record(edit.frame, ["width", "height", "x", "y", "angle"]);
  const { ratio, rotation, flipX, flipY } = edit;
  if (
    typeof ratio !== "string" ||
    !ratios.includes(ratio) ||
    typeof rotation !== "number" ||
    ![0, 90, 180, 270].includes(rotation) ||
    typeof flipX !== "boolean" ||
    typeof flipY !== "boolean"
  )
    throw Error(invalid);
  const previous = Object.keys(basicNeutral);
  const count =
    edit.adjustments && typeof edit.adjustments === "object"
      ? Object.keys(edit.adjustments).length
      : 0;
  const curves = [...previous, ...hslKeys, ...curveKeys];
  const graded = [...curves, ...gradingKeys, "vignette", "grain"];
  const fields = [previous, curves, graded, keys].find(
    (list) => list.length === count,
  );
  if (!fields) throw Error(invalid);
  const { adjustments } = parseRecipe(
    JSON.stringify({
      schemaVersion: 1,
      name: "Backup",
      adjustments: record(edit.adjustments, fields),
    }),
  );
  return {
    ...(masks ? { masks } : {}),
    ...(Object.hasOwn(edit, "mask") ? { mask: validateMask(edit.mask) } : {}),
    ratio,
    rotation,
    flipX,
    flipY,
    adjustments: { ...initialEdit().adjustments, ...adjustments },
    frame: {
      width: numberIn(frame.width, 5, 100),
      height: numberIn(frame.height, 5, 100),
      x: numberIn(frame.x, 0, 100),
      y: numberIn(frame.y, 0, 100),
      angle: numberIn(frame.angle, -45, 45),
    },
  };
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
      edit: validateEdit(edit),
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
  const validated = validateEdit(edit);
  const expected = new DataView(await file.slice(-4).arrayBuffer()).getUint32(
    0,
  );
  if ((await checksum(file.slice(0, -4))) !== expected) throw Error(invalid);
  return { name, source: file.slice(start, -4, type), edit: validated };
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
