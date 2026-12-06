import type { GeometryProblem } from '../data/geometryProblemsData.ts';
import type { Hull, Plane, V3 } from './geometryOps.ts';
import {
  centroid,
  convexHull,
  divideByRatio,
  dot,
  len,
  linePlane,
  midpoint,
  planeFrom3,
  planeFromEquation,
  planePlane,
  projectPointOnLine,
  sectionPolygon,
  sub,
  unit,
} from './geometryOps.ts';

export type PointDef =
  | { k: 'free'; p: V3 }
  | { k: 'mid'; a: string; b: string }
  | { k: 'ratio'; a: string; b: string; ratioK: number } // IA = k * IB => t = k / (1 + k) from A
  | { k: 'centroid'; of: string[] }
  | { k: 'perpFoot'; p: string; a: string; b: string } // Foot of perpendicular from p onto line ab
  | { k: 'linePlane'; a: string; b: string; planeId: string };

export interface DocPoint {
  id: string;
  label: string;
  def: PointDef;
  role?: string;
  color?: string;
}

export interface DocEdge {
  a: string;
  b: string;
  role?: 'solid' | 'aux';
  forceDashed?: boolean;
  color?: string;
  extended?: boolean;
}

export interface DocFilledFace {
  id: string;
  vertices: string[];
  color: string;
  opacity?: number;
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
  filledFaces?: DocFilledFace[];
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
  color?: string;
}

export interface ResolvedSection {
  planeId: string;
  label?: string;
  polygon: V3[];
  plane: Plane;
}

export interface ResolvedEqualTick {
  p1: V3;
  p2: V3;
  count: 1 | 2;
}

export interface ResolvedBisector {
  p1: V3;
  p2: V3;
  lineLabel: string;
  baseLabel: string;
  midpointId: string;
}

export interface ResolvedFilledFace {
  id: string;
  vertices: string[];
  coords: V3[];
  color: string;
  opacity: number;
}

export interface ResolvedGeometryDoc {
  points: ResolvedPoint[];
  coordsMap: Map<string, V3>;
  center: V3;
  edges: {
    a: string;
    b: string;
    p1: V3;
    p2: V3;
    role: 'solid' | 'aux';
    forceDashed?: boolean;
    color?: string;
    extended?: boolean;
  }[];
  filledFaces: ResolvedFilledFace[];
  hull: Hull;
  hullPoints: V3[];
  sections: ResolvedSection[];
  arrows: { id: string; from: V3; dir: V3; label?: string; color: number }[];
  rightAngles: { pVertex: V3; pA: V3; pB: V3; isAuto?: boolean }[];
  equalTicks: ResolvedEqualTick[];
  bisectors: ResolvedBisector[];
  autoSummary: string[];
  intersections: DocIntersection[];
  highlightSegments: [V3, V3][];
}

/**
 * Resolves all dependent points, plane equations, convex hull, 3D cross-section polygons,
 * and automatic geometric constraints (right angles, midpoints / equal ticks, perpendicular bisectors).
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
        color: pt.color,
      });
    }
  }

  // Pass 2: iterative resolution for mid, ratio, centroid, perpFoot (up to 4 passes for chained dependencies)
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
          resolvedPoints.push({ id: pt.id, label: pt.label, coords: c, def: pt.def, isDerived: true, role: pt.role, color: pt.color });
        }
      } else if (pt.def.k === 'ratio') {
        const pa = coordsMap.get(pt.def.a);
        const pb = coordsMap.get(pt.def.b);
        if (pa && pb) {
          const c = divideByRatio(pa, pb, pt.def.ratioK);
          coordsMap.set(pt.id, c);
          resolvedPoints.push({ id: pt.id, label: pt.label, coords: c, def: pt.def, isDerived: true, role: pt.role, color: pt.color });
        }
      } else if (pt.def.k === 'centroid') {
        const list = pt.def.of.map((id) => coordsMap.get(id)).filter(Boolean) as V3[];
        if (list.length === pt.def.of.length && list.length > 0) {
          const c = centroid(list);
          coordsMap.set(pt.id, c);
          resolvedPoints.push({ id: pt.id, label: pt.label, coords: c, def: pt.def, isDerived: true, role: pt.role, color: pt.color });
        }
      } else if (pt.def.k === 'perpFoot') {
        const pp = coordsMap.get(pt.def.p);
        const pa = coordsMap.get(pt.def.a);
        const pb = coordsMap.get(pt.def.b);
        if (pp && pa && pb) {
          const { foot } = projectPointOnLine(pp, pa, pb);
          coordsMap.set(pt.id, foot);
          resolvedPoints.push({ id: pt.id, label: pt.label, coords: foot, def: pt.def, isDerived: true, role: pt.role, color: pt.color });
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
      return {
        a: e.a,
        b: e.b,
        p1,
        p2,
        role: e.role ?? 'solid',
        forceDashed: e.forceDashed,
        color: e.color,
        extended: e.extended,
      };
    })
    .filter(Boolean) as ResolvedGeometryDoc['edges'];

  // Resolve custom filled/shaded faces
  const filledFaces: ResolvedFilledFace[] = (doc.filledFaces ?? [])
    .map((ff) => {
      const coords = ff.vertices.map((id) => coordsMap.get(id)).filter(Boolean) as V3[];
      if (coords.length < 3 || coords.length !== ff.vertices.length) return null;
      return {
        id: ff.id,
        vertices: ff.vertices,
        coords,
        color: ff.color,
        opacity: ff.opacity ?? 0.28,
      };
    })
    .filter(Boolean) as ResolvedFilledFace[];

  const center: V3 = resolvedPoints.length > 0 ? centroid(resolvedPoints.map((p) => p.coords)) : [0, 0, 0];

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

  // Explicit + Auto-detected Right Angles, Midpoint Equal Ticks, and Perpendicular Bisectors
  const rightAngles: ResolvedGeometryDoc['rightAngles'] = [];
  const seenRightAngles = new Set<string>();
  const autoSummary: string[] = [];

  const pushRightAngle = (vId: string, aId: string, bId: string, pv: V3, pa: V3, pb: V3, isAuto = false) => {
    const pair = aId < bId ? `${aId}-${bId}` : `${bId}-${aId}`;
    const key = `${vId}:${pair}`;
    if (seenRightAngles.has(key)) return;
    seenRightAngles.add(key);
    rightAngles.push({ pVertex: pv, pA: pa, pB: pb, isAuto });
  };

  for (const ra of doc.rightAngles ?? []) {
    const pv = coordsMap.get(ra.vertex);
    const pa = coordsMap.get(ra.a);
    const pb = coordsMap.get(ra.b);
    if (pv && pa && pb) {
      pushRightAngle(ra.vertex, ra.a, ra.b, pv, pa, pb, false);
    }
  }

  // Auto right-angle from perpFoot points
  for (const pt of resolvedPoints) {
    if (pt.def.k === 'perpFoot') {
      const pp = coordsMap.get(pt.def.p);
      const pa = coordsMap.get(pt.def.a);
      const pb = coordsMap.get(pt.def.b);
      if (pp && pa && pb) {
        const armEnd = len(sub(pa, pt.coords)) > 0.12 ? { id: pt.def.a, p: pa } : { id: pt.def.b, p: pb };
        if (len(sub(pp, pt.coords)) > 0.1 && len(sub(armEnd.p, pt.coords)) > 0.1) {
          pushRightAngle(pt.id, pt.def.p, armEnd.id, pt.coords, pp, armEnd.p, true);
          autoSummary.push(`⊥ Tại ${pt.label} (${pt.def.p}${pt.label} ⊥ ${pt.def.a}${pt.def.b})`);
        }
      }
    }
  }

  // Auto right-angle from incident edges at every vertex (cos(theta) ~ 0)
  const adjMap = new Map<string, string[]>();
  for (const e of edges) {
    if (!adjMap.has(e.a)) adjMap.set(e.a, []);
    if (!adjMap.has(e.b)) adjMap.set(e.b, []);
    adjMap.get(e.a)!.push(e.b);
    adjMap.get(e.b)!.push(e.a);
  }
  for (const [vId, neighbors] of adjMap.entries()) {
    const pv = coordsMap.get(vId);
    if (!pv || neighbors.length < 2) continue;
    for (let i = 0; i < neighbors.length; i++) {
      for (let j = i + 1; j < neighbors.length; j++) {
        const aId = neighbors[i];
        const bId = neighbors[j];
        const pa = coordsMap.get(aId)!;
        const pb = coordsMap.get(bId)!;
        const va = sub(pa, pv);
        const vb = sub(pb, pv);
        if (len(va) < 0.15 || len(vb) < 0.15) continue;
        const cosTheta = Math.abs(dot(unit(va), unit(vb)));
        if (cosTheta < 0.035) {
          const prevCount = rightAngles.length;
          pushRightAngle(vId, aId, bId, pv, pa, pb, true);
          if (rightAngles.length > prevCount) {
            autoSummary.push(`⊥ Tại ${vId} (${vId}${aId} ⊥ ${vId}${bId})`);
          }
        }
      }
    }
  }

  // Auto midpoint & equal-tick detection (explicit def.k==='mid' OR geometric midpoint on segment)
  const equalTicks: ResolvedEqualTick[] = [];
  const midpointEdgeRecords: { midPt: ResolvedPoint; aId: string; bId: string; pA: V3; pB: V3 }[] = [];
  const seenMids = new Set<string>();
  let tickGroupCounter = 0;

  for (const e of edges) {
    const pA = e.p1;
    const pB = e.p2;
    if (len(sub(pB, pA)) < 0.2) continue;
    for (const pt of resolvedPoints) {
      if (pt.id === e.a || pt.id === e.b) continue;
      const isExplicitMid =
        pt.def.k === 'mid' &&
        ((pt.def.a === e.a && pt.def.b === e.b) || (pt.def.a === e.b && pt.def.b === e.a));
      let isGeoMid = false;
      if (!isExplicitMid) {
        const proj = projectPointOnLine(pt.coords, pA, pB);
        if (proj.dist < 0.03 && Math.abs(proj.t - 0.5) < 0.02) {
          isGeoMid = true;
        }
      }
      if (isExplicitMid || isGeoMid) {
        const edgeKey = e.a < e.b ? `${pt.id}:${e.a}-${e.b}` : `${pt.id}:${e.b}-${e.a}`;
        if (seenMids.has(edgeKey)) continue;
        seenMids.add(edgeKey);
        const tickCount: 1 | 2 = (tickGroupCounter % 2 === 0 ? 1 : 2);
        tickGroupCounter++;
        equalTicks.push({ p1: pA, p2: pt.coords, count: tickCount });
        equalTicks.push({ p1: pt.coords, p2: pB, count: tickCount });
        midpointEdgeRecords.push({ midPt: pt, aId: e.a, bId: e.b, pA, pB });
        autoSummary.push(`Trung điểm ${pt.label} (${e.a}${pt.label} = ${pt.label}${e.b})`);
      }
    }
  }

  // Auto Perpendicular Bisector detection: any edge (M, P) perpendicular to edge (A, B) at midpoint M
  const bisectors: ResolvedBisector[] = [];
  const seenBisectors = new Set<string>();
  for (const rec of midpointEdgeRecords) {
    const abDir = unit(sub(rec.pB, rec.pA));
    for (const e of edges) {
      const otherId = e.a === rec.midPt.id ? e.b : e.b === rec.midPt.id ? e.a : null;
      if (!otherId || otherId === rec.aId || otherId === rec.bId) continue;
      const pOther = coordsMap.get(otherId);
      if (!pOther) continue;
      const mpVec = sub(pOther, rec.midPt.coords);
      if (len(mpVec) < 0.15) continue;
      const cosPerp = Math.abs(dot(unit(mpVec), abDir));
      if (cosPerp < 0.045) {
        const bKey = `${otherId}-${rec.midPt.id}:${rec.aId}-${rec.bId}`;
        if (seenBisectors.has(bKey)) continue;
        seenBisectors.add(bKey);
        pushRightAngle(rec.midPt.id, otherId, rec.aId, rec.midPt.coords, pOther, rec.pA, true);
        bisectors.push({
          p1: rec.midPt.coords,
          p2: pOther,
          lineLabel: `${otherId}${rec.midPt.label}`,
          baseLabel: `${rec.aId}${rec.bId}`,
          midpointId: rec.midPt.id,
        });
        autoSummary.push(`Trung trực ${otherId}${rec.midPt.label} của ${rec.aId}${rec.bId}`);
      }
    }
  }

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
    center,
    edges,
    filledFaces,
    hull,
    hullPoints,
    sections,
    arrows,
    rightAngles,
    equalTicks,
    bisectors,
    autoSummary,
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
export function createPresetGeometryDoc(
  preset: 'tetrahedron' | 'pyramid' | 'prism' | 'box' | 'empty'
): GeometryDoc {
  if (preset === 'empty') {
    return { points: [], edges: [], planes: [] };
  }
  if (preset === 'box') {
    return {
      points: [
        { id: 'A', label: 'A', def: { k: 'free', p: [-1.1, -1.1, -1.1] } },
        { id: 'B', label: 'B', def: { k: 'free', p: [1.1, -1.1, -1.1] } },
        { id: 'C', label: 'C', def: { k: 'free', p: [1.1, -1.1, 1.1] } },
        { id: 'D', label: 'D', def: { k: 'free', p: [-1.1, -1.1, 1.1] } },
        { id: "A'", label: "A'", def: { k: 'free', p: [-1.1, 1.1, -1.1] } },
        { id: "B'", label: "B'", def: { k: 'free', p: [1.1, 1.1, -1.1] } },
        { id: "C'", label: "C'", def: { k: 'free', p: [1.1, 1.1, 1.1] } },
        { id: "D'", label: "D'", def: { k: 'free', p: [-1.1, 1.1, 1.1] } },
      ],
      edges: [
        { a: 'A', b: 'B' },
        { a: 'B', b: 'C' },
        { a: 'C', b: 'D' },
        { a: 'D', b: 'A' },
        { a: "A'", b: "B'" },
        { a: "B'", b: "C'" },
        { a: "C'", b: "D'" },
        { a: "D'", b: "A'" },
        { a: 'A', b: "A'" },
        { a: 'B', b: "B'" },
        { a: 'C', b: "C'" },
        { a: 'D', b: "D'" },
      ],
      planes: [{ id: 'diag', through: ['A', 'C', "B'"], label: "Mặt phẳng (ACB')" }],
    };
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
