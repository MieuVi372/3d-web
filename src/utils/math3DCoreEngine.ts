/**
 * Pure Math & Physics Calculation Engine for 8 Core 3D Types in EduVerse
 * Adheres strictly to:
 * - Parametric interpolation: M = t*A + (1-t)*B
 * - Cross product plane normals: n = (N - M) x (P - M)
 * - 200 points smooth curves & TubeGeometry profiles
 * - Exact intersection algorithms
 * - Fresnel phasor calculations
 * - Newtonian projectile & elastic collision dynamics
 */

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

// 1. DẠNG 1: HÌNH HỌC KHÔNG GIAN
export function interpolateEdgePoint(A: Point3D, B: Point3D, t: number): Point3D {
  const clampedT = Math.max(0, Math.min(1, t));
  return {
    x: clampedT * A.x + (1 - clampedT) * B.x,
    y: clampedT * A.y + (1 - clampedT) * B.y,
    z: clampedT * A.z + (1 - clampedT) * B.z,
  };
}

export function computePlaneNormal(M: Point3D, N: Point3D, P: Point3D): Point3D {
  const v1 = { x: N.x - M.x, y: N.y - M.y, z: N.z - M.z };
  const v2 = { x: P.x - M.x, y: P.y - M.y, z: P.z - M.z };
  const nx = v1.y * v2.z - v1.z * v2.y;
  const ny = v1.z * v2.x - v1.x * v2.z;
  const nz = v1.x * v2.y - v1.y * v2.x;
  const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

// 2. DẠNG 2: HÀM SỐ 3D
export function computeParabolaPoints(a: number, b: number = 0, c: number = 0, count: number = 200): Point3D[] {
  const pts: Point3D[] = [];
  const minX = -4;
  const maxX = 4;
  for (let i = 0; i <= count; i++) {
    const x = minX + (i / count) * (maxX - minX);
    const y = a * x * x + b * x + c;
    pts.push({ x, y, z: 0 });
  }
  return pts;
}

export function computeCubicPoints(a: number, b: number, c: number, d: number, count: number = 200): {
  points: Point3D[];
  extrema: Point3D[];
} {
  const pts: Point3D[] = [];
  const minX = -3.5;
  const maxX = 3.5;
  for (let i = 0; i <= count; i++) {
    const x = minX + (i / count) * (maxX - minX);
    const y = a * Math.pow(x, 3) + b * Math.pow(x, 2) + c * x + d;
    pts.push({ x, y, z: 0 });
  }
  // y' = 3ax² + 2bx + c = 0
  const deltaPrime = 4 * b * b - 12 * a * c;
  const extrema: Point3D[] = [];
  if (deltaPrime > 0 && Math.abs(a) > 1e-5) {
    const x1 = (-2 * b + Math.sqrt(deltaPrime)) / (6 * a);
    const x2 = (-2 * b - Math.sqrt(deltaPrime)) / (6 * a);
    const y1 = a * Math.pow(x1, 3) + b * Math.pow(x1, 2) + c * x1 + d;
    const y2 = a * Math.pow(x2, 3) + b * Math.pow(x2, 2) + c * x2 + d;
    extrema.push({ x: x1, y: y1, z: 0 }, { x: x2, y: y2, z: 0 });
  }
  return { points: pts, extrema };
}

// 3. DẠNG 3: VECTƠ 3D
export function computeVectorAngle(u: Point3D, v: Point3D): number {
  const dot = u.x * v.x + u.y * v.y + u.z * v.z;
  const lenU = Math.sqrt(u.x * u.x + u.y * u.y + u.z * u.z) || 1;
  const lenV = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) || 1;
  const cosAlpha = Math.max(-1, Math.min(1, dot / (lenU * lenV)));
  return Math.acos(cosAlpha); // in radians
}

export function computeParallelogramSum(u: Point3D, v: Point3D): Point3D {
  return {
    x: u.x + v.x,
    y: u.y + v.y,
    z: u.z + v.z,
  };
}

// 4. DẠNG 4: TÍCH PHÂN 3D
export function computeRiemannIntegral(
  f: (x: number) => number,
  a: number,
  b: number,
  n: number = 50
): { area: number; volume: number; bars: { x: number; width: number; height: number }[] } {
  const dx = (b - a) / n;
  let area = 0;
  let volume = 0;
  const bars: { x: number; width: number; height: number }[] = [];

  for (let i = 0; i < n; i++) {
    const xMid = a + (i + 0.5) * dx;
    const y = Math.max(0, f(xMid));
    area += y * dx;
    volume += Math.PI * y * y * dx; // V = pi * integral(y² dx)
    bars.push({ x: xMid, width: dx * 0.92, height: y });
  }

  return { area: Number(area.toFixed(3)), volume: Number(volume.toFixed(3)), bars };
}

// 5. DẠNG 5: SỐ PHỨC 3D
export function computeComplexNumber(re: number, im: number): {
  modulus: number;
  argument: number;
  coords: Point3D;
} {
  const modulus = Math.sqrt(re * re + im * im);
  const argument = Math.atan2(im, re); // [-pi, pi]
  return {
    modulus: Number(modulus.toFixed(3)),
    argument: Number(argument.toFixed(3)),
    coords: { x: re, y: im, z: 0 },
  };
}

export function multiplyComplex(z1: { re: number; im: number }, z2: { re: number; im: number }) {
  return {
    re: z1.re * z2.re - z1.im * z2.im,
    im: z1.re * z2.im + z1.im * z2.re,
  };
}

// 6. DẠNG 6: MẶT CẦU, NÓN, TRỤ
export function computeSpherePlaneSlice(
  sphereRadius: number,
  planeDist: number
): { hasIntersection: boolean; circleRadius: number } {
  if (Math.abs(planeDist) > sphereRadius) {
    return { hasIntersection: false, circleRadius: 0 };
  }
  const r = Math.sqrt(sphereRadius * sphereRadius - planeDist * planeDist);
  return { hasIntersection: true, circleRadius: Number(r.toFixed(3)) };
}

// 7. DẠNG 7: ĐỒ THỊ DAO ĐỘNG
export function computeWavePoint(
  amplitude: number,
  omega: number,
  k: number,
  x: number,
  t: number
): number {
  return amplitude * Math.cos(omega * t - k * x);
}

export function computeStandingWave(
  amplitude: number,
  omega: number,
  k: number,
  x: number,
  t: number
): number {
  // 2A sin(kx) cos(wt)
  return 2 * amplitude * Math.sin(k * x) * Math.cos(omega * t);
}

export function computeFresnelVector(magnitude: number, phase: number, omega: number, t: number): Point3D {
  const angle = omega * t + phase;
  return {
    x: magnitude * Math.cos(angle),
    y: magnitude * Math.sin(angle),
    z: 0,
  };
}

// 8. DẠNG 8: MÔ PHỎNG VẬT LÝ
export function computeFreeFall(y0: number, g: number, t: number): number {
  return Math.max(0, y0 - 0.5 * g * t * t);
}

export function computeProjectile(
  v0: number,
  angleRad: number,
  h0: number,
  g: number,
  t: number
): Point3D {
  const x = v0 * Math.cos(angleRad) * t;
  const y = Math.max(0, h0 + v0 * Math.sin(angleRad) * t - 0.5 * g * t * t);
  return { x, y, z: 0 };
}

export function compute1DElasticCollision(
  m1: number,
  v1: number,
  m2: number,
  v2: number
): { v1Final: number; v2Final: number } {
  const v1Final = ((m1 - m2) * v1 + 2 * m2 * v2) / (m1 + m2);
  const v2Final = ((m2 - m1) * v2 + 2 * m1 * v1) / (m1 + m2);
  return {
    v1Final: Number(v1Final.toFixed(3)),
    v2Final: Number(v2Final.toFixed(3)),
  };
}
