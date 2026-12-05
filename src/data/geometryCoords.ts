export type Vec3Tuple = [number, number, number];

export const CANONICAL_SHAPES = {
  tetrahedron: {
    A: [0, 0, 0] as Vec3Tuple,
    B: [1, 0, 0] as Vec3Tuple,
    C: [0.5, 0.866, 0] as Vec3Tuple,
    D: [0.5, 0.289, 0.816] as Vec3Tuple,
  },
  pyramid: {
    A: [0, 0, 0] as Vec3Tuple,
    B: [1, 0, 0] as Vec3Tuple,
    C: [1, 1, 0] as Vec3Tuple,
    D: [0, 1, 0] as Vec3Tuple,
    S: [0.5, 0.5, 1.2] as Vec3Tuple,
  },
  prism: {
    A: [0, 0, 0] as Vec3Tuple,
    B: [1, 0, 0] as Vec3Tuple,
    C: [0.5, 0.866, 0] as Vec3Tuple,
    A1: [0, 0, 1] as Vec3Tuple,
    B1: [1, 0, 1] as Vec3Tuple,
    C1: [0.5, 0.866, 1] as Vec3Tuple,
  },
  box: {
    A: [0, 0, 0] as Vec3Tuple,
    B: [1, 0, 0] as Vec3Tuple,
    C: [1, 1, 0] as Vec3Tuple,
    D: [0, 1, 0] as Vec3Tuple,
    A1: [0, 0, 1] as Vec3Tuple,
    B1: [1, 0, 1] as Vec3Tuple,
    C1: [1, 1, 1] as Vec3Tuple,
    D1: [0, 1, 1] as Vec3Tuple,
  },
} as const;

export const midpointCoord = (a: Vec3Tuple, b: Vec3Tuple): Vec3Tuple => [
  (a[0] + b[0]) / 2,
  (a[1] + b[1]) / 2,
  (a[2] + b[2]) / 2,
];

/** Point M on AB such that AM/MB = k */
export const divideRatioCoord = (a: Vec3Tuple, b: Vec3Tuple, k: number): Vec3Tuple => [
  (a[0] + k * b[0]) / (1 + k),
  (a[1] + k * b[1]) / (1 + k),
  (a[2] + k * b[2]) / (1 + k),
];

export const triangleCentroidCoord = (a: Vec3Tuple, b: Vec3Tuple, c: Vec3Tuple): Vec3Tuple => [
  (a[0] + b[0] + c[0]) / 3,
  (a[1] + b[1] + c[1]) / 3,
  (a[2] + b[2] + c[2]) / 3,
];

export const tetraCentroidCoord = (
  a: Vec3Tuple,
  b: Vec3Tuple,
  c: Vec3Tuple,
  d: Vec3Tuple
): Vec3Tuple => [
  (a[0] + b[0] + c[0] + d[0]) / 4,
  (a[1] + b[1] + c[1] + d[1]) / 4,
  (a[2] + b[2] + c[2] + d[2]) / 4,
];
