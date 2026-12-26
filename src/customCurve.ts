export type CurvePoint = { x: number; y: number };

/**
 * Evaluates a monotone cubic Hermite spline (Fritsch-Carlson) for arbitrary
 * control points in [0, 255] into a 256-entry lookup table.
 */
export function buildCustomCurveLut(points: CurvePoint[]): Uint8Array {
  const lut = new Uint8Array(256);
  const sorted = [...points]
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    .map((p) => ({
      x: Math.max(0, Math.min(255, p.x)),
      y: Math.max(0, Math.min(255, p.y)),
    }))
    .sort((a, b) => a.x - b.x);

  // Deduplicate identical x coordinates.
  const pts: CurvePoint[] = [];
  for (const p of sorted) {
    if (!pts.length || p.x > pts[pts.length - 1].x + 0.5) pts.push(p);
    else pts[pts.length - 1] = p;
  }

  if (pts.length < 2) {
    for (let i = 0; i < 256; i++) lut[i] = i;
    return lut;
  }

  const n = pts.length;
  const dx: number[] = [];
  const dy: number[] = [];
  const m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1].x - pts[i].x;
    dy[i] = pts[i + 1].y - pts[i].y;
    m[i] = dy[i] / dx[i];
  }

  const tangents = new Array<number>(n).fill(0);
  tangents[0] = m[0];
  tangents[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) {
      tangents[i] = 0;
    } else {
      tangents[i] = (m[i - 1] + m[i]) / 2;
    }
  }

  for (let i = 0; i < n - 1; i++) {
    if (Math.abs(m[i]) < 1e-6) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / m[i];
      const b = tangents[i + 1] / m[i];
      const h = Math.hypot(a, b);
      if (h > 3) {
        const s = 3 / h;
        tangents[i] = s * a * m[i];
        tangents[i + 1] = s * b * m[i];
      }
    }
  }

  let seg = 0;
  for (let x = 0; x < 256; x++) {
    if (x <= pts[0].x) {
      lut[x] = Math.round(pts[0].y);
      continue;
    }
    if (x >= pts[n - 1].x) {
      lut[x] = Math.round(pts[n - 1].y);
      continue;
    }
    while (seg < n - 2 && x > pts[seg + 1].x) seg++;
    const t = (x - pts[seg].x) / dx[seg];
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    const y =
      h00 * pts[seg].y +
      h10 * dx[seg] * tangents[seg] +
      h01 * pts[seg + 1].y +
      h11 * dx[seg] * tangents[seg + 1];
    lut[x] = Math.max(0, Math.min(255, Math.round(y)));
  }
  return lut;
}
