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

const invalid = "Invalid or damaged BetiStudio backup.";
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

export function record(
  value: unknown,
  fields: string[],
): Record<string, unknown> {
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

function validateMask(value: unknown) {
  const fields = Object.keys(emptyMask);
  for (const key of ["gradient", "hidden", "range", "id", "name", "inverted"])
    if (value && typeof value === "object" && Object.hasOwn(value, key))
      fields.push(key);
  const raw = record(value, fields);
  if (!Array.isArray(raw.strokes) || raw.strokes.length > maxStrokes)
    throw Error(invalid);
  const mask: Mask = { ...emptyMask, strokes: [] };
  for (const key of ["name", "id"] as const)
    if (key in raw) {
      const v = raw[key];
      if (typeof v !== "string" || !v.trim() || v.length > 80)
        throw Error(invalid);
      mask[key] = v;
    }
  if ("inverted" in raw) {
    if (typeof raw.inverted !== "boolean") throw Error(invalid);
    mask.inverted = raw.inverted;
  }
  if ("range" in raw) {
    if (raw.strokes.length || "gradient" in raw) throw Error(invalid);
    const color = (raw.range as { kind?: string } | null)?.kind === "Color";
    const v = record(
      raw.range,
      color
        ? ["kind", "r", "g", "b", "tolerance", "feather"]
        : ["kind", "minLuma", "maxLuma", "feather"],
    );
    if (color)
      mask.range = {
        kind: "Color",
        r: numberIn(v.r, 0, 255),
        g: numberIn(v.g, 0, 255),
        b: numberIn(v.b, 0, 255),
        tolerance: numberIn(v.tolerance, 5, 120),
        feather: numberIn(v.feather, 0, 60),
      };
    else {
      if (v.kind !== "Luminance") throw Error(invalid);
      const minLuma = numberIn(v.minLuma, 0, 255);
      mask.range = {
        kind: "Luminance",
        minLuma,
        maxLuma: numberIn(v.maxLuma, minLuma, 255),
        feather: numberIn(v.feather, 0, 80),
      };
    }
  }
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
  const names = ["adjustments", "frame", "ratio", "rotation", "flipX", "flipY"];
  for (const key of ["denoise", "perspective", "lut", "retouch", "curves"])
    if (value && typeof value === "object" && Object.hasOwn(value, key))
      names.push(key);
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
    const ids = masks.map((m) => m.id).filter(Boolean);
    if (new Set(ids).size !== ids.length) throw Error(invalid);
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
    ...advanced(edit),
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

import type { CubeLut } from "./lut";

function advanced(edit: Record<string, unknown>) {
  const result: Partial<Edit> = {};
  if ("curves" in edit) {
    const channels = ["curve", "redCurve", "greenCurve", "blueCurve"] as const;
    const raw = record(
      edit.curves,
      channels.filter((k) => Object.hasOwn(edit.curves ?? {}, k)),
    );
    result.curves = {};
    for (const k of channels)
      if (k in raw) {
        const list = raw[k];
        if (!Array.isArray(list) || list.length < 2 || list.length > 32)
          throw Error(invalid);
        let previous = -1;
        result.curves[k] = list.map((item, i) => {
          const v = record(item, ["x", "y"]);
          const x = numberIn(v.x, previous + 1, 255);
          if (
            !Number.isInteger(x) ||
            (!i && x !== 0) ||
            (i === list.length - 1 && x !== 255)
          )
            throw Error(invalid);
          previous = x;
          return { x, y: numberIn(v.y, 0, 255) };
        });
      }
  }
  if ("denoise" in edit) {
    const d = record(edit.denoise, ["luminance", "color", "detail"]);
    result.denoise = {
      luminance: numberIn(d.luminance, 0, 100),
      color: numberIn(d.color, 0, 100),
      detail: numberIn(d.detail, 0, 100),
    };
  }
  if ("perspective" in edit) {
    const p = record(edit.perspective, [
      "horizontal",
      "vertical",
      "distortion",
    ]);
    result.perspective = {
      vertical: numberIn(p.vertical, -50, 50),
      horizontal: numberIn(p.horizontal, -50, 50),
      distortion: numberIn(p.distortion, -50, 50),
    };
  }
  if ("retouch" in edit) {
    if (!Array.isArray(edit.retouch) || edit.retouch.length > 1000)
      throw Error(invalid);
    result.retouch = edit.retouch.map((item) => {
      const r = record(item, [
        "id",
        "mode",
        "targetX",
        "targetY",
        "sourceX",
        "sourceY",
        "radiusPct",
        "feather",
        "opacity",
      ]);
      if (
        typeof r.id !== "string" ||
        !r.id ||
        r.id.length > 256 ||
        (r.mode !== "clone" && r.mode !== "heal")
      )
        throw Error(invalid);
      return {
        id: r.id,
        mode: r.mode,
        targetX: numberIn(r.targetX, 0, 1),
        targetY: numberIn(r.targetY, 0, 1),
        sourceX: numberIn(r.sourceX, 0, 1),
        sourceY: numberIn(r.sourceY, 0, 1),
        radiusPct: numberIn(r.radiusPct, 0.5, 100),
        feather: numberIn(r.feather, 0, 100),
        opacity: numberIn(r.opacity, 10, 100),
      };
    });
  }
  if ("lut" in edit) {
    const config = record(edit.lut, ["enabled", "intensity", "lut"]);
    if (typeof config.enabled !== "boolean") throw Error(invalid);
    const lut = record(config.lut, [
      "title",
      "size",
      "domainMin",
      "domainMax",
      "table",
    ]);
    const size = numberIn(lut.size, 2, 65);
    if (
      !Number.isInteger(size) ||
      typeof lut.title !== "string" ||
      lut.title.length > 1024
    )
      throw Error(invalid);
    function domain(value: unknown): CubeLut["domainMin"] {
      if (
        !Array.isArray(value) ||
        value.length !== 3 ||
        !value.every(Number.isFinite)
      )
        throw Error(invalid);
      return [value[0], value[1], value[2]];
    }
    const domainMin = domain(lut.domainMin),
      domainMax = domain(lut.domainMax);
    if (domainMax.some((v, i) => v <= domainMin[i])) throw Error(invalid);
    const count = 3 * size ** 3;
    const table = readTable(lut.table, count);
    if (!table.every(Number.isFinite)) throw Error(invalid);
    result.lut = {
      enabled: config.enabled,
      intensity: numberIn(config.intensity, 0, 100),
      lut: { title: lut.title, size, domainMin, domainMax, table },
    };
  }
  return result;
}
function readTable(value: unknown, count: number) {
  if (value instanceof Float32Array && value.length === count) return value;
  if (typeof value === "string" && value.length === ((4 * count) / 3) * 4) {
    const raw = atob(value);
    if (raw.length !== count * 4) throw Error(invalid);
    const bytes = Uint8Array.from(raw, (c) => c.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    return Float32Array.from({ length: count }, (_, i) =>
      view.getFloat32(i * 4, true),
    );
  }
  // Phase 08 workspace snapshots serialized typed arrays as indexed objects.
  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === count
  ) {
    const data = value as Record<number, unknown>;
    return Float32Array.from({ length: count }, (_, i) =>
      numberIn(data[i], -Number.MAX_VALUE, Number.MAX_VALUE),
    );
  }
  throw Error(invalid);
}
function writeTable(table: Float32Array) {
  const bytes = new Uint8Array(table.length * 4),
    view = new DataView(bytes.buffer);
  table.forEach((n, i) => view.setFloat32(i * 4, n, true));
  let raw = "";
  for (let i = 0; i < bytes.length; i += 8192)
    raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(raw);
}
export function encodeEdit(input: Edit) {
  const edit = validateEdit(
    Object.fromEntries(
      Object.entries(input).filter(([, v]) => v !== undefined),
    ),
  );
  const config = edit.lut;
  return {
    editVersion: 2,
    ...edit,
    ...(config
      ? {
          lut: {
            ...config,
            lut: { ...config.lut, table: writeTable(config.lut.table) },
          },
        }
      : {}),
  };
}
export function decodeEdit(value: unknown): Edit {
  if (value && typeof value === "object" && "editVersion" in value) {
    const { editVersion, ...rest } = value;
    if (editVersion !== 2) throw Error(invalid);
    return validateEdit(rest);
  }
  if (value && typeof value === "object" && !Array.isArray(value))
    return validateEdit(
      Object.fromEntries(
        Object.entries(value).filter(([, v]) => v !== undefined),
      ),
    );
  return validateEdit(value);
}

// Local edits are plain records, arrays and Float32 LUTs. Compare the
// structured values without serializing a large table for each autosave.
export function sameEdit(a: Edit, b: Edit): boolean {
  function equal(x: unknown, y: unknown): boolean {
    if (x === y) return true;
    if (!x || !y || typeof x !== "object" || typeof y !== "object") return false;
    if (x instanceof Float32Array || y instanceof Float32Array) {
      if (!(x instanceof Float32Array && y instanceof Float32Array) || x.length !== y.length)
        return false;
      for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
      return true;
    }
    if (Array.isArray(x) || Array.isArray(y))
      return Array.isArray(x) && Array.isArray(y) &&
        x.length === y.length && x.every((item, i) => equal(item, y[i]));
    const left = x as Record<string, unknown>;
    const right = y as Record<string, unknown>;
    return Object.keys(left).every(k => equal(left[k], right[k])) &&
      Object.keys(right).every(k => right[k] === undefined || Object.hasOwn(left, k));
  }
  return equal(a, b);
}
