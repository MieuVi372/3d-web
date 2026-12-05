import type { GeometryProblem } from '../data/geometryProblemsData.ts';
import type { Hull, Plane, V3 } from './geometryOps.ts';
import {
  centroid,
  convexHull,
  divideByRatio,
  len,
  linePlane,
  midpoint,
  planeFrom3,
  planeFromEquation,
  planePlane,
  sectionPolygon,
  sub,
} from './geometryOps.ts';

export type PointDef =
  | { k: 'free'; p: V3 }
  | { k: 'mid'; a: string; b: string }
  | { k: 'ratio'; a: string; b: string; ratioK: number } // IA = k * IB => t = k / (1 + k) from A
  | { k: 'centroid'; of: string[] }
  | { k: 'linePlane'; a: string; b: string; planeId: string };

export interface DocPoint {
  id: string;
  label: string;
  def: PointDef;
  role?: string;
}

export interface DocEdge {
  a: string;
  b: string;
  role?: 'solid' | 'aux';
  forceDashed?: boolean;
}

export type DocPlane =
  | { id: string; through: [string, string, string]; label?: string }
  | { id: string; eq: [number, number, number, number]; label?: string };

export interface DocArrow {
  id: string;
  from: string | V3;
  dir: V3;
  label?: string;
  color?: number;
}

export interface DocRightAngle {
  vertex: string;
  a: string;
  b: string;
}

export interface DocIntersection {
  id: string;
  label: string;
  coords: V3;
}

export interface GeometryDoc {
  points: DocPoint[];
  edges: DocEdge[];
  planes: DocPlane[];
  arrows?: DocArrow[];
  rightAngles?: DocRightAngle[];
  intersections?: DocIntersection[];
  /** Optional explicit highlighted line segments (e.g. intersection lines when no closed polygon) */
  highlightLines?: [string, string][];
  /** Optional curved surface overlay (preserved for sphere/cone/cylinder problems) */
  curvedOverlay?: {
    kind: 'sphere_plane' | 'surfaces';
    params?: Record<string, number>;
  };
}

export interface ResolvedPoint {
  id: string;
  label: string;
  coords: V3;
  def: PointDef;
  isDerived: boolean;
  role?: string;
}

export interface ResolvedSection {
  planeId: string;
  label?: string;
  polygon: V3[];
  plane: Plane;
}

export interface ResolvedGeometryDoc {
  points: ResolvedPoint[];
  coordsMap: Map<string, V3>;
  edges: { a: string; b: string; p1: V3; p2: V3; role: 'solid' | 'aux'; forceDashed?: boolean }[];
  hull: Hull;
  hullPoints: V3[];
  sections: ResolvedSection[];
  arrows: { id: string; from: V3; dir: V3; label?: string; color: number }[];
  rightAngles: { pVertex: V3; pA: V3; pB: V3 }[];
  intersections: DocIntersection[];
  highlightSegments: [V3, V3][];
}

/**
 * Resolves all dependent points, plane equations, convex hull, and 3D cross-section polygons.
 */
export function resolveGeometryDoc(doc: GeometryDoc): ResolvedGeometryDoc {
  const coordsMap = new Map<string, V3>();
  const resolvedPoints: ResolvedPoint[] = [];

  // Pass 1: free points
  for (const pt of doc.points) {
    if (pt.def.k === 'free') {
      coordsMap.set(pt.id, [...pt.def.p]);
      resolvedPoints.push({
        id: pt.id,
        label: pt.label,
        coords: [...pt.def.p],
        def: pt.def,
        isDerived: false,
        role: pt.role,
      });
    }
  }

  // Pass 2: iterative resolution for mid, ratio, centroid (up to 4 passes for chained dependencies)
  const pending = doc.points.filter((p) => p.def.k !== 'free' && p.def.k !== 'linePlane');
  for (let pass = 0; pass < 4; pass++) {
    for (const pt of pending) {
      if (coordsMap.has(pt.id)) continue;
      if (pt.def.k === 'mid') {
        const pa = coordsMap.get(pt.def.a);
        const pb = coordsMap.get(pt.def.b);
        if (pa && pb) {
          const c = midpoint(pa, pb);
          coordsMap.set(pt.id, c);
          resolvedPoints.push({ id: pt.id, label: pt.label, coords: c, def: pt.def, isDerived: true, role: pt.role });
        }
      } else if (pt.def.k === 'ratio') {
        const pa = coordsMap.get(pt.def.a);
        const pb = coordsMap.get(pt.def.b);
        if (pa && pb) {
          const c = divideByRatio(pa, pb, pt.def.ratioK);
          coordsMap.set(pt.id, c);
          resolvedPoints.push({ id: pt.id, label: pt.label, coords: c, def: pt.def, isDerived: true, role: pt.role });
        }
      } else if (pt.def.k === 'centroid') {
        const list = pt.def.of.map((id) => coordsMap.get(id)).filter(Boolean) as V3[];
        if (list.length === pt.def.of.length && list.length > 0) {
          const c = centroid(list);
          coordsMap.set(pt.id, c);
          resolvedPoints.push({ id: pt.id, label: pt.label, coords: c, def: pt.def, isDerived: true, role: pt.role });
        }
      }
    }
  }

  // Resolve planes
  const planeMap = new Map<string, { plane: Plane; label?: string }>();
  for (const pl of doc.planes) {
    if ('through' in pl) {
      const [idA, idB, idC] = pl.through;
      const a = coordsMap.get(idA);
      const b = coordsMap.get(idB);
      const c = coordsMap.get(idC);
      if (a && b && c) {
        const resolved = planeFrom3(a, b, c);
        if (resolved) planeMap.set(pl.id, { plane: resolved, label: pl.label });
      }
    } else {
      const resolved = planeFromEquation(pl.eq[0], pl.eq[1], pl.eq[2], pl.eq[3]);
      if (resolved) planeMap.set(pl.id, { plane: resolved, label: pl.label });
    }
  }

  // Pass 3: linePlane intersection points
  for (const pt of doc.points) {
    if (pt.def.k === 'linePlane' && !coordsMap.has(pt.id)) {
      const pa = coordsMap.get(pt.def.a);
      const pb = coordsMap.get(pt.def.b);
      const plObj = planeMap.get(pt.def.planeId);
      if (pa && pb && plObj) {
        const hit = linePlane(pa, sub(pb, pa), plObj.plane);
        if (hit) {
          coordsMap.set(pt.id, hit);
          resolvedPoints.push({ id: pt.id, label: pt.label, coords: hit, def: pt.def, isDerived: true, role: pt.role });
        }
      }
    }
  }

  // Build resolved edges
  const edges = doc.edges
    .map((e) => {
      const p1 = coordsMap.get(e.a);
      const p2 = coordsMap.get(e.b);
      if (!p1 || !p2) return null;
      return { a: e.a, b: e.b, p1, p2, role: e.role ?? 'solid', forceDashed: e.forceDashed };
    })
    .filter(Boolean) as ResolvedGeometryDoc['edges'];

  // Compute convex hull from free structural vertices (or all vertices if < 4 free)
  const freePts = resolvedPoints.filter((p) => !p.isDerived).map((p) => p.coords);
  const hullPoints = freePts.length >= 4 ? freePts : resolvedPoints.map((p) => p.coords);
  const hull = hullPoints.length >= 4 ? convexHull(hullPoints) : { faces: [], edges: [] };

  // Compute 3D cross-section polygons using hull edges (or explicit solid edges)
  const sectionEdgeIndices: [number, number][] =
    hull.edges.length > 0
      ? hull.edges
      : doc.edges
          .filter((e) => (e.role ?? 'solid') === 'solid')
          .map((e) => {
            const i1 = hullPoints.findIndex((p) => coordsMap.get(e.a) && len(sub(p, coordsMap.get(e.a)!)) < 1e-5);
            const i2 = hullPoints.findIndex((p) => coordsMap.get(e.b) && len(sub(p, coordsMap.get(e.b)!)) < 1e-5);
            return [i1, i2] as [number, number];
          })
          .filter(([i1, i2]) => i1 >= 0 && i2 >= 0);

  const sections: ResolvedSection[] = [];
  for (const [planeId, info] of planeMap.entries()) {
    const poly = hullPoints.length >= 4 ? sectionPolygon(info.plane, hullPoints, sectionEdgeIndices) : [];
    sections.push({ planeId, label: info.label, polygon: poly, plane: info.plane });
  }

  // Arrows (vectors / normals)
  const arrows = (doc.arrows ?? [])
    .map((arr) => {
      const fromVec = Array.isArray(arr.from) ? arr.from : coordsMap.get(arr.from);
      if (!fromVec) return null;
      return {
        id: arr.id,
        from: fromVec,
        dir: arr.dir,
        label: arr.label,
        color: arr.color ?? 0x38bdf8,
      };
    })
    .filter(Boolean) as ResolvedGeometryDoc['arrows'];

  // Right angle markers
  const rightAngles = (doc.rightAngles ?? [])
    .map((ra) => {
      const pv = coordsMap.get(ra.vertex);
      const pa = coordsMap.get(ra.a);
      const pb = coordsMap.get(ra.b);
      if (!pv || !pa || !pb) return null;
      return { pVertex: pv, pA: pa, pB: pb };
    })
    .filter(Boolean) as ResolvedGeometryDoc['rightAngles'];

  // Highlight line segments
  const highlightSegments: [V3, V3][] = (doc.highlightLines ?? [])
    .map(([a, b]) => {
      const pa = coordsMap.get(a);
      const pb = coordsMap.get(b);
      return pa && pb ? ([pa, pb] as [V3, V3]) : null;
    })
    .filter(Boolean) as [V3, V3][];

  // Auto-add plane-plane intersection lines if multiple planes exist
  if (sections.length >= 2) {
    const p1 = sections[0].plane;
    const p2 = sections[1].plane;
    const inter = planePlane(p1, p2);
    if (inter) {
      const pStart: V3 = [
        inter.point[0] - inter.dir[0] * 2.4,
        inter.point[1] - inter.dir[1] * 2.4,
        inter.point[2] - inter.dir[2] * 2.4,
      ];
      const pEnd: V3 = [
        inter.point[0] + inter.dir[0] * 2.4,
        inter.point[1] + inter.dir[1] * 2.4,
        inter.point[2] + inter.dir[2] * 2.4,
      ];
      highlightSegments.push([pStart, pEnd]);
    }
  }

  return {
    points: resolvedPoints,
    coordsMap,
    edges,
    hull,
    hullPoints,
    sections,
    arrows,
    rightAngles,
    intersections: doc.intersections ?? [],
    highlightSegments,
  };
}

/**
 * Converts a curated SGK GeometryProblem into a GeometryDoc,
 * computing derived points (like tetra-02 point I on AB) accurately from definitions.
 */
export function problemToGeometryDoc(problem: GeometryProblem): GeometryDoc {
  const points: DocPoint[] = problem.points.map((p) => {
    // Fix hand-typed tetra-02 point I = 1/3 along AB (AI = 1/3 AB => IA = 0.5 * IB)
    if (problem.id === 'tetra-02' && p.name === 'I') {
      return {
        id: p.name,
        label: p.name,
        def: { k: 'ratio', a: 'A', b: 'B', ratioK: 0.5 },
        role: p.formula,
      };
    }
    return {
      id: p.name,
      label: p.name,
      def: { k: 'free', p: p.coords },
      role: p.formula,
    };
  });

  const edges: DocEdge[] = problem.edges.map((e) => ({
    a: e.from,
    b: e.to,
    role: e.dashed ? 'aux' : 'solid',
    forceDashed: e.dashed,
  }));

  const planes: DocPlane[] = [];
  const highlightLines: [string, string][] = [];
  const intersections: DocIntersection[] = [];

  const elem = problem.intersectionElements;
  if (elem.type === 'polygon' && elem.vertices && elem.vertices.length >= 3) {
    planes.push({
      id: 'section-plane',
      through: [elem.vertices[0], elem.vertices[1], elem.vertices[2]],
      label: elem.description,
    });
  } else if (elem.type === 'line' && elem.vertices && elem.vertices.length >= 2) {
    highlightLines.push([elem.vertices[0], elem.vertices[1]]);
  } else if (elem.vertices && elem.vertices.length === 1) {
    const pt = problem.points.find((p) => p.name === elem.vertices![0]);
    if (pt) {
      intersections.push({ id: pt.name, label: elem.description, coords: pt.coords });
    }
  }

  return { points, edges, planes, highlightLines, intersections };
}

/**
 * Starter GeometryDoc templates for Interactive Drawing Studio
 */
export function createPresetGeometryDoc(preset: 'tetrahedron' | 'pyramid' | 'prism' | 'empty'): GeometryDoc {
  if (preset === 'empty') {
    return { points: [], edges: [], planes: [] };
  }
  if (preset === 'tetrahedron') {
    return {
      points: [
        { id: 'A', label: 'A', def: { k: 'free', p: [0, 2.1, 0] } },
        { id: 'B', label: 'B', def: { k: 'free', p: [-1.7, -1.0, 1.1] } },
        { id: 'C', label: 'C', def: { k: 'free', p: [1.7, -1.0, 1.1] } },
        { id: 'D', label: 'D', def: { k: 'free', p: [0, -1.0, -1.7] } },
        { id: 'M', label: 'M', def: { k: 'mid', a: 'A', b: 'B' }, role: 'Trung điểm AB' },
        { id: 'N', label: 'N', def: { k: 'mid', a: 'A', b: 'C' }, role: 'Trung điểm AC' },
        { id: 'P', label: 'P', def: { k: 'ratio', a: 'A', b: 'D', ratioK: 2 }, role: 'AP = 2PD' },
      ],
      edges: [
        { a: 'A', b: 'B' },
        { a: 'A', b: 'C' },
        { a: 'A', b: 'D' },
        { a: 'B', b: 'C' },
        { a: 'C', b: 'D' },
        { a: 'D', b: 'B' },
      ],
      planes: [{ id: 'MNP', through: ['M', 'N', 'P'], label: 'Mặt phẳng (MNP)' }],
    };
  }
  if (preset === 'prism') {
    return {
      points: [
        { id: 'A', label: 'A', def: { k: 'free', p: [-1.4, -1.1, 1.0] } },
        { id: 'B', label: 'B', def: { k: 'free', p: [1.4, -1.1, 1.0] } },
        { id: 'C', label: 'C', def: { k: 'free', p: [0, -1.1, -1.4] } },
        { id: "A'", label: "A'", def: { k: 'free', p: [-1.4, 1.6, 1.0] } },
        { id: "B'", label: "B'", def: { k: 'free', p: [1.4, 1.6, 1.0] } },
        { id: "C'", label: "C'", def: { k: 'free', p: [0, 1.6, -1.4] } },
      ],
      edges: [
        { a: 'A', b: 'B' },
        { a: 'B', b: 'C' },
        { a: 'C', b: 'A' },
        { a: "A'", b: "B'" },
        { a: "B'", b: "C'" },
        { a: "C'", b: "A'" },
        { a: 'A', b: "A'" },
        { a: 'B', b: "B'" },
        { a: 'C', b: "C'" },
      ],
      planes: [{ id: 'cut', through: ["A'", 'B', 'C'], label: "Mặt phẳng (A'BC)" }],
    };
  }
  // pyramid S.ABCD
  return {
    points: [
      { id: 'S', label: 'S', def: { k: 'free', p: [0, 2.3, 0] } },
      { id: 'A', label: 'A', def: { k: 'free', p: [-1.8, -1.0, 1.2] } },
      { id: 'B', label: 'B', def: { k: 'free', p: [1.5, -1.0, 1.2] } },
      { id: 'C', label: 'C', def: { k: 'free', p: [1.3, -1.0, -1.1] } },
      { id: 'D', label: 'D', def: { k: 'free', p: [-1.3, -1.0, -1.1] } },
      { id: 'M', label: 'M', def: { k: 'mid', a: 'S', b: 'C' }, role: 'Trung điểm SC' },
    ],
    edges: [
      { a: 'S', b: 'A' },
      { a: 'S', b: 'B' },
      { a: 'S', b: 'C' },
      { a: 'S', b: 'D' },
      { a: 'A', b: 'B' },
      { a: 'B', b: 'C' },
      { a: 'C', b: 'D' },
      { a: 'D', b: 'A' },
    ],
    planes: [{ id: 'ABM', through: ['A', 'B', 'M'], label: 'Mặt phẳng (ABM)' }],
    rightAngles: [],
  };
}
