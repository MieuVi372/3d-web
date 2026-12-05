/**
 * geometryOps — hình học vector thuần TypeScript (không phụ thuộc three / DOM).
 * Dùng cho: điểm chia tỉ lệ, mặt phẳng qua 3 điểm, giao tuyến 2 mặt phẳng,
 * giao điểm đường–mặt, bao lồi của khối, và THIẾT DIỆN = mặt phẳng ∩ khối lồi.
 */

export type V3 = [number, number, number];

export const EPS = 1e-7;

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => {
  const l = len(a);
  return l < 1e-12 ? [0, 0, 0] : mul(a, 1 / l);
};

export const lerp3 = (a: V3, b: V3, t: number): V3 => add(a, mul(sub(b, a), t));
export const midpoint = (a: V3, b: V3): V3 => lerp3(a, b, 0.5);
export const centroid = (pts: V3[]): V3 => {
  const s = pts.reduce<V3>((acc, p) => add(acc, p), [0, 0, 0]);
  return mul(s, 1 / pts.length);
};

/** I ∈ AB sao cho IA = k·IB  ⇒  I = (A + k·B)/(1 + k)  (tham số t = k/(1+k) tính từ A). */
export const divideByRatio = (a: V3, b: V3, k: number): V3 => lerp3(a, b, k / (1 + k));

// ---------------------------------------------------------------------------
// Mặt phẳng: n·x + d = 0, n là vectơ pháp tuyến đơn vị
// ---------------------------------------------------------------------------
export interface Plane {
  n: V3;
  d: number;
}

export function planeFrom3(a: V3, b: V3, c: V3): Plane | null {
  const n = cross(sub(b, a), sub(c, a));
  if (len(n) < 1e-9) return null; // 3 điểm thẳng hàng
  const nu = unit(n);
  return { n: nu, d: -dot(nu, a) };
}

/** Ax + By + Cz + D = 0 */
export function planeFromEquation(A: number, B: number, C: number, D: number): Plane | null {
  const l = Math.hypot(A, B, C);
  if (l < 1e-12) return null;
  return { n: [A / l, B / l, C / l], d: D / l };
}

export const signedDist = (pl: Plane, p: V3): number => dot(pl.n, p) + pl.d;
export const projectOnPlane = (pl: Plane, p: V3): V3 => sub(p, mul(pl.n, signedDist(pl, p)));

/** Giao điểm đường thẳng (p0 + t·dir) với mặt phẳng; null nếu song song. */
export function linePlane(p0: V3, dir: V3, pl: Plane): V3 | null {
  const denom = dot(pl.n, dir);
  if (Math.abs(denom) < 1e-12) return null;
  const t = -signedDist(pl, p0) / denom;
  return add(p0, mul(dir, t));
}

/** Giao tuyến 2 mặt phẳng: một điểm + vectơ chỉ phương u = n1 × n2; null nếu song song/trùng. */
export function planePlane(p1: Plane, p2: Plane): { point: V3; dir: V3 } | null {
  const u = cross(p1.n, p2.n);
  const uu = dot(u, u);
  if (uu < 1e-12) return null;
  const h1 = -p1.d;
  const h2 = -p2.d;
  const point = mul(add(mul(cross(p2.n, u), h1), mul(cross(u, p1.n), h2)), 1 / uu);
  return { point, dir: unit(u) };
}

// ---------------------------------------------------------------------------
// Bao lồi (brute force, đủ cho ≤ ~16 đỉnh của khối chóp/lăng trụ/hộp)
// ---------------------------------------------------------------------------
export interface Hull {
  /** Mỗi mặt là vòng chỉ số đỉnh, đã sắp xếp quanh mặt và hướng pháp tuyến ra ngoài. */
  faces: number[][];
  /** Cạnh thật của khối (không có đường chéo của mặt). */
  edges: [number, number][];
}

export function convexHull(pts: V3[]): Hull {
  const n = pts.length;
  const seen = new Set<string>();
  const faces: number[][] = [];
  if (n < 4) return { faces, edges: [] };
  const c = centroid(pts);

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        const nn = cross(sub(pts[j], pts[i]), sub(pts[k], pts[i]));
        if (len(nn) < 1e-9) continue;
        const nu = unit(nn);
        let pos = 0;
        let neg = 0;
        const onPlane: number[] = [];
        for (let m = 0; m < n; m++) {
          const s = dot(nu, sub(pts[m], pts[i]));
          if (s > EPS) pos++;
          else if (s < -EPS) neg++;
          else onPlane.push(m);
        }
        if (pos > 0 && neg > 0) continue; // không phải mặt tựa
        const key = onPlane.join(',');
        if (seen.has(key)) continue;
        seen.add(key);

        // Sắp xếp vòng đỉnh quanh tâm mặt, pháp tuyến hướng ra ngoài
        const outward = dot(nu, sub(pts[i], c)) >= 0 ? nu : mul(nu, -1);
        const fc = centroid(onPlane.map((m) => pts[m]));
        const e1 = unit(sub(pts[onPlane[0]], fc));
        const e2 = cross(outward, e1);
        const ring = [...onPlane].sort((a, b) => {
          const da = sub(pts[a], fc);
          const db = sub(pts[b], fc);
          return Math.atan2(dot(da, e2), dot(da, e1)) - Math.atan2(dot(db, e2), dot(db, e1));
        });
        faces.push(ring);
      }
    }
  }

  const edgeSet = new Set<string>();
  const edges: [number, number][] = [];
  for (const f of faces) {
    for (let i = 0; i < f.length; i++) {
      const a = f[i];
      const b = f[(i + 1) % f.length];
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edges.push([Math.min(a, b), Math.max(a, b)]);
      }
    }
  }
  return { faces, edges };
}

// ---------------------------------------------------------------------------
// Thiết diện = mặt phẳng ∩ khối lồi, trả về đa giác đã sắp xếp (rỗng nếu chỉ chạm)
// ---------------------------------------------------------------------------
export function sectionPolygon(pl: Plane, pts: V3[], edges: [number, number][]): V3[] {
  const out: V3[] = [];
  const pushUnique = (p: V3) => {
    if (!out.some((q) => len(sub(p, q)) < 1e-6)) out.push(p);
  };

  for (const [i, j] of edges) {
    const si = signedDist(pl, pts[i]);
    const sj = signedDist(pl, pts[j]);
    if (Math.abs(si) <= EPS) pushUnique(pts[i]);
    if (Math.abs(sj) <= EPS) pushUnique(pts[j]);
    if ((si > EPS && sj < -EPS) || (si < -EPS && sj > EPS)) {
      pushUnique(lerp3(pts[i], pts[j], si / (si - sj)));
    }
  }
  if (out.length < 3) return [];

  const c = centroid(out);
  const e1 = unit(sub(out[0], c));
  const e2 = cross(pl.n, e1);
  return out.sort((a, b) => {
    const da = sub(a, c);
    const db = sub(b, c);
    return Math.atan2(dot(da, e2), dot(da, e1)) - Math.atan2(dot(db, e2), dot(db, e1));
  });
}

// ---------------------------------------------------------------------------
// Hình chiếu vuông góc lên đường thẳng & đơn giản hoá nét vẽ tay
// ---------------------------------------------------------------------------

/** Hình chiếu vuông góc của điểm P lên đường thẳng AB và tham số t (t=0 tại A, t=1 tại B). */
export function projectPointOnLine(p: V3, a: V3, b: V3): { foot: V3; t: number; dist: number } {
  const ab = sub(b, a);
  const abSq = dot(ab, ab);
  if (abSq < 1e-12) return { foot: [...a], t: 0, dist: len(sub(p, a)) };
  const t = dot(sub(p, a), ab) / abSq;
  const foot = lerp3(a, b, t);
  return { foot, t, dist: len(sub(p, foot)) };
}

/** Ramer-Douglas-Peucker simplification for 3D freehand strokes. */
export function simplifyStroke3D(pts: V3[], epsilon = 0.24): V3[] {
  if (pts.length <= 2) return pts;
  const first = pts[0];
  const last = pts[pts.length - 1];
  let maxDist = 0;
  let index = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const { dist } = projectPointOnLine(pts[i], first, last);
    if (dist > maxDist) {
      maxDist = dist;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = simplifyStroke3D(pts.slice(0, index + 1), epsilon);
    const right = simplifyStroke3D(pts.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

// ---------------------------------------------------------------------------
// Chiếu phẳng 3D → 2D & Định lí Menelaus cho mặt phẳng (ABC)
// ---------------------------------------------------------------------------
export interface PlanarFrame2D {
  origin: V3;
  e1: V3;
  e2: V3;
  normal: V3;
}

export function buildPlaneFrame(a: V3, b: V3, c: V3): PlanarFrame2D | null {
  const e1 = unit(sub(b, a));
  if (len(e1) < 1e-6) return null;
  const n = cross(e1, sub(c, a));
  if (len(n) < 1e-6) return null;
  const normal = unit(n);
  const e2 = unit(cross(normal, e1));
  return { origin: [...a], e1, e2, normal };
}

export function projectTo2D(frame: PlanarFrame2D, p: V3): [number, number] {
  const rel = sub(p, frame.origin);
  return [dot(rel, frame.e1), dot(rel, frame.e2)];
}

export interface MenelausResult {
  parallel: boolean;
  frame: PlanarFrame2D;
  a2d: [number, number];
  b2d: [number, number];
  c2d: [number, number];
  m3d: V3;
  n3d: V3;
  m2d: [number, number];
  n2d: [number, number];
  p3d: V3 | null;
  p2d: [number, number] | null;
  sBC: number | null; // parameter along BC: P = lerp3(B, C, sBC)
  ratios: {
    maOverMb: number;
    pbOverPc: number | null;
    ncOverNa: number;
    product: number | null;
  };
}

/**
 * Given 3D triangle (A, B, C), point M = lerp(A, B, tAB), point N = lerp(A, C, tAC):
 * projects triangle into an orthonormal 2D plane coordinate system and computes Menelaus
 * intersection P = MN ∩ BC plus the exact ratio product (MA/MB)*(PB/PC)*(NC/NA) = 1.
 */
export function computeMenelausTheorem(
  a: V3,
  b: V3,
  c: V3,
  tAB: number,
  tAC: number
): MenelausResult | null {
  const frame = buildPlaneFrame(a, b, c);
  if (!frame) return null;
  const t1 = Math.max(0.05, Math.min(0.95, tAB));
  const t2 = Math.max(0.05, Math.min(0.95, tAC));
  const m3d = lerp3(a, b, t1);
  const n3d = lerp3(a, c, t2);
  const a2d = projectTo2D(frame, a);
  const b2d = projectTo2D(frame, b);
  const c2d = projectTo2D(frame, c);
  const m2d = projectTo2D(frame, m3d);
  const n2d = projectTo2D(frame, n3d);

  const maOverMb = t1 / (1 - t1);
  const ncOverNa = (1 - t2) / t2;

  if (Math.abs(t1 - t2) < 1e-4) {
    return {
      parallel: true,
      frame,
      a2d,
      b2d,
      c2d,
      m3d,
      n3d,
      m2d,
      n2d,
      p3d: null,
      p2d: null,
      sBC: null,
      ratios: { maOverMb, pbOverPc: null, ncOverNa, product: null },
    };
  }

  // Intersection P = B + s*(C - B) of transversal MN with line BC
  const sBC = ((t1 - 1) * t2) / (t1 - t2);
  const p3d = lerp3(b, c, sBC);
  const p2d = projectTo2D(frame, p3d);
  const pb = len(sub(p3d, b));
  const pc = len(sub(p3d, c));
  const pbOverPc = pc > 1e-9 ? pb / pc : null;
  const product = pbOverPc !== null ? maOverMb * pbOverPc * ncOverNa : null;

  return {
    parallel: false,
    frame,
    a2d,
    b2d,
    c2d,
    m3d,
    n3d,
    m2d,
    n2d,
    p3d,
    p2d,
    sBC,
    ratios: { maOverMb, pbOverPc, ncOverNa, product },
  };
}
