export type CubeLut = {
  title: string;
  size: number;
  domainMin: [number, number, number];
  domainMax: [number, number, number];
  /** Flat RGB Float32Array of length size * size * size * 3 */
  table: Float32Array;
};

const MAX_LUT_BYTES = 8 * 1024 * 1024;
const encoder = new TextEncoder();

export function parseCubeLut(
  input: string,
  fallbackTitle = "Custom LUT",
): CubeLut {
  if (encoder.encode(input).byteLength > MAX_LUT_BYTES) {
    throw Error("LUT file exceeds 8 MB.");
  }
  const lines = input.split(/\r?\n/);
  let title = fallbackTitle;
  let size = 0;
  let domainMin: [number, number, number] = [0, 0, 0];
  let domainMax: [number, number, number] = [1, 1, 1];
  const values: number[] = [];

  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;
    if (line.startsWith("TITLE")) {
      const m = line.match(/^TITLE\s+"?([^"]+)"?$/i);
      if (m?.[1]) title = m[1].trim().slice(0, 80);
      continue;
    }
    if (line.startsWith("LUT_3D_SIZE")) {
      if(size||!/^LUT_3D_SIZE\s+\d+$/.test(line))throw Error("Invalid LUT size declaration.");
      const n = Number(line.split(/\s+/)[1]);
      if (!Number.isInteger(n) || n < 2 || n > 65) {
        throw Error("LUT_3D_SIZE must be an integer between 2 and 65.");
      }
      size = n;
      continue;
    }
    if (line.startsWith("DOMAIN_MIN")) {
      const parts = line.split(/\s+/).slice(1).map(Number);
      if(parts.length!==3||!parts.every(Number.isFinite)) throw Error("Invalid LUT domain.");
      {
        domainMin = [parts[0], parts[1], parts[2]];
      }
      continue;
    }
    if (line.startsWith("DOMAIN_MAX")) {
      const parts = line.split(/\s+/).slice(1).map(Number);
      if(parts.length!==3||!parts.every(Number.isFinite)) throw Error("Invalid LUT domain.");
      {
        domainMax = [parts[0], parts[1], parts[2]];
      }
      continue;
    }
    if (/^[A-Z_]+/.test(line)) throw Error("Unsupported LUT directive.");
    const nums = line.split(/\s+/).map(Number);
    if (nums.length !== 3 || !nums.every(Number.isFinite)) {
      throw Error("Invalid RGB triple in .cube LUT file.");
    }
    values.push(nums[0], nums[1], nums[2]);
  }

  if (!size) throw Error("Missing LUT_3D_SIZE in .cube file.");
  const expected = size * size * size * 3;
  if (values.length !== expected) {
    throw Error(
      `Expected ${size * size * size} RGB entries for ${size}³ LUT, found ${Math.floor(values.length / 3)}.`,
    );
  }
  if (
    domainMax.some((n, i) => n <= domainMin[i]) ||
    values.some((v) => !Number.isFinite(Math.fround(v)))
  )
    throw Error("Invalid LUT domain or sample.");
  return {
    title,
    size,
    domainMin,
    domainMax,
    table: new Float32Array(values),
  };
}

/**
 * Applies a 3D .cube LUT using trilinear interpolation with intensity blending (0..100).
 */
export function applyCubeLut(
  pixels: Uint8ClampedArray,
  lut: CubeLut,
  intensity = 100,
): void {
  const alpha = Math.max(0, Math.min(100, intensity)) / 100;
  if (alpha <= 0) return;
  const s = lut.size;
  const s1 = s - 1;
  const table = lut.table;
  const [minR, minG, minB] = lut.domainMin;
  const spanR = Math.max(1e-6, lut.domainMax[0] - minR);
  const spanG = Math.max(1e-6, lut.domainMax[1] - minG);
  const spanB = Math.max(1e-6, lut.domainMax[2] - minB);

  const sample = (ri: number, gi: number, bi: number, c: number) =>
    table[((bi * s + gi) * s + ri) * 3 + c];

  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue;
    const r = Math.max(0, Math.min(1, (pixels[i] / 255 - minR) / spanR)) * s1;
    const g =
      Math.max(0, Math.min(1, (pixels[i + 1] / 255 - minG) / spanG)) * s1;
    const b =
      Math.max(0, Math.min(1, (pixels[i + 2] / 255 - minB) / spanB)) * s1;

    const r0 = Math.floor(r),
      r1 = Math.min(s1, r0 + 1),
      fr = r - r0;
    const g0 = Math.floor(g),
      g1 = Math.min(s1, g0 + 1),
      fg = g - g0;
    const b0 = Math.floor(b),
      b1 = Math.min(s1, b0 + 1),
      fb = b - b0;

    for (let c = 0; c < 3; c++) {
      const c000 = sample(r0, g0, b0, c);
      const c100 = sample(r1, g0, b0, c);
      const c010 = sample(r0, g1, b0, c);
      const c110 = sample(r1, g1, b0, c);
      const c001 = sample(r0, g0, b1, c);
      const c101 = sample(r1, g0, b1, c);
      const c011 = sample(r0, g1, b1, c);
      const c111 = sample(r1, g1, b1, c);

      const c00 = c000 + (c100 - c000) * fr;
      const c10 = c010 + (c110 - c010) * fr;
      const c01 = c001 + (c101 - c001) * fr;
      const c11 = c011 + (c111 - c011) * fr;
      const c0 = c00 + (c10 - c00) * fg;
      const c1 = c01 + (c11 - c01) * fg;
      const out = Math.max(0, Math.min(1, c0 + (c1 - c0) * fb)) * 255;
      pixels[i + c] = Math.round(pixels[i + c] + (out - pixels[i + c]) * alpha);
    }
  }
}
