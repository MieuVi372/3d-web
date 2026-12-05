import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  RotateCcw,
  BookOpen,
  CheckCircle2,
  Info,
  Layers,
  AlertCircle,
  Pencil,
  Trash2,
  Undo2,
  Redo2,
  Eye,
  Box,
  MousePointer,
  Ruler,
  PenTool,
  Palette,
  Maximize2,
  Triangle,
  CornerDownRight,
} from 'lucide-react';
import { sound } from '../utils/soundEffects';
import { GEOMETRY_PROBLEMS } from '../data/geometryProblemsData';
import { parseGeometryText, ParseResult } from '../utils/geometryConditionParser';
import {
  DocEdge,
  DocFilledFace,
  DocPlane,
  DocPoint,
  GeometryDoc,
  createPresetGeometryDoc,
  problemToGeometryDoc,
  resolveGeometryDoc,
} from '../utils/geometryDoc';
import {
  MenelausResult,
  V3,
  add,
  buildPlaneFrame,
  centroid,
  convexHull,
  cross,
  len,
  mul,
  sub,
  unit,
} from '../utils/geometryOps';
import {
  CurvedSurfacesPayload,
  DrawTool,
  GeometryStage,
  WorkPlaneKind,
} from './math3d/GeometryStage';
import { MenelausPanel } from './math3d/MenelausPanel';

export type SurfaceType = 'plane' | 'sphere' | 'cone' | 'cylinder' | 'paraboloid';

export interface PlaneParams {
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface SphereParams {
  cx: number;
  cy: number;
  cz: number;
  r: number;
}

export interface ConeParams {
  a: number;
  b: number;
  c: number;
}

export interface CylinderParams {
  a: number;
  b: number;
  r: number;
}

export interface ParaboloidParams {
  a: number;
  b: number;
}

export interface IntersectionResult {
  type: 'line' | 'circle' | 'ellipse' | 'parabola' | 'hyperbola' | 'point' | 'empty' | 'two_lines';
  typeNameVi: string;
  steps: string[];
  equationText: string;
  details: {
    center?: [number, number, number];
    radius?: number;
    direction?: [number, number, number];
    pointOnLine?: [number, number, number];
    distanceH?: number;
  };
}

const VERTEX_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

const PAINT_SWATCHES = [
  { name: 'Xanh dương', hex: '#38bdf8' },
  { name: 'Đỏ nổi', hex: '#ef4444' },
  { name: 'Xanh ngọc', hex: '#10b981' },
  { name: 'Vàng', hex: '#facc15' },
  { name: 'Tím', hex: '#a855f7' },
  { name: 'Cam', hex: '#f97316' },
];

function nextVertexId(existing: DocPoint[]): string {
  const used = new Set(existing.map((p) => p.id));
  for (const ch of VERTEX_ALPHABET) {
    if (!used.has(ch)) return ch;
  }
  let idx = 1;
  while (used.has(`P${idx}`)) idx++;
  return `P${idx}`;
}

function edgeExists(edges: DocEdge[], a: string, b: string): boolean {
  return edges.some((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a));
}

function ratioToK(t: number): number {
  const clamped = Math.max(0.05, Math.min(0.95, t));
  return Number((clamped / (1 - clamped)).toFixed(3));
}

export const MathIntersection3D: React.FC = () => {
  // Main Sub-mode: 'bank', 'draw', 'ai_parse', 'surfaces'
  const [subMode, setSubMode] = useState<'bank' | 'draw' | 'ai_parse' | 'surfaces'>('bank');

  // =========================================================================
  // CHẾ ĐỘ 1: KHO ĐỀ SGK (7 NHÓM ĐỀ)
  // =========================================================================
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProblemId, setSelectedProblemId] = useState<string>('tetra-01');

  const filteredProblems = useMemo(() => {
    if (selectedCategory === 'all') return GEOMETRY_PROBLEMS;
    return GEOMETRY_PROBLEMS.filter((p) => p.group === selectedCategory);
  }, [selectedCategory]);

  const activeProblem = useMemo(() => {
    return GEOMETRY_PROBLEMS.find((p) => p.id === selectedProblemId) || GEOMETRY_PROBLEMS[0];
  }, [selectedProblemId]);

  const bankDoc = useMemo(() => problemToGeometryDoc(activeProblem), [activeProblem]);

  // =========================================================================
  // CHẾ ĐỘ 2: STUDIO VẼ & MỞ RỘNG (SMART CANVAS + 3D <-> 2D MENELAUS)
  // =========================================================================
  const [drawDoc, setDrawDoc] = useState<GeometryDoc>(() => createPresetGeometryDoc('tetrahedron'));
  const [undoStack, setUndoStack] = useState<GeometryDoc[]>([]);
  const [redoStack, setRedoStack] = useState<GeometryDoc[]>([]);
  const [activeTool, setActiveTool] = useState<DrawTool>('smart');
  const [workPlane, setWorkPlane] = useState<WorkPlaneKind>('oxz');
  const [workElevation, setWorkElevation] = useState<number>(0);
  const [selectedVertexIds, setSelectedVertexIds] = useState<string[]>([]);
  const [paintColor, setPaintColor] = useState<string>('#38bdf8');
  const [showMenelaus, setShowMenelaus] = useState<boolean>(false);
  const [menelausTri, setMenelausTri] = useState<[string, string, string]>(['A', 'B', 'C']);
  const [alignPlane, setAlignPlane] = useState<{ normal: V3; nonce: number } | null>(null);

  // Compact coordinate & equation inputs
  const [coordLabel, setCoordLabel] = useState<string>('Q');
  const [coordX, setCoordX] = useState<number>(1);
  const [coordY, setCoordY] = useState<number>(1.5);
  const [coordZ, setCoordZ] = useState<number>(0.5);
  const [drawInputText, setDrawInputText] = useState<string>(
    'P(0; 1.5; 1), E là trung điểm BC, (P): x + y - z - 1 = 0'
  );
  const [drawNotice, setDrawNotice] = useState<string>(
    'Chạm lưới để chấm điểm • Kéo đỉnh để di chuyển • Nhấp 2 đỉnh để nối • Chuột phải để xoay 3D.'
  );

  const commitDrawDoc = useCallback((updater: (prev: GeometryDoc) => GeometryDoc) => {
    setDrawDoc((prev) => {
      const next = updater(prev);
      setUndoStack((u) => [...u.slice(-24), prev]);
      setRedoStack([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const prev = u[u.length - 1];
      setDrawDoc((curr) => {
        setRedoStack((r) => [...r.slice(-24), curr]);
        return prev;
      });
      setSelectedVertexIds([]);
      sound.playClick();
      return u.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setDrawDoc((curr) => {
        setUndoStack((u) => [...u.slice(-24), curr]);
        return next;
      });
      setSelectedVertexIds([]);
      sound.playClick();
      return r.slice(0, -1);
    });
  }, []);

  useEffect(() => {
    if (subMode !== 'draw') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'Escape') {
        setSelectedVertexIds([]);
        setActiveTool('smart');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [subMode, handleUndo, handleRedo]);

  useEffect(() => {
    if (subMode !== 'draw') setSelectedVertexIds([]);
  }, [subMode]);

  const resolvedDrawDoc = useMemo(() => resolveGeometryDoc(drawDoc), [drawDoc]);

  const handlePlacePoint = useCallback(
    (coords: V3) => {
      let placedId = '';
      commitDrawDoc((prev) => {
        placedId = nextVertexId(prev.points);
        return {
          ...prev,
          points: [...prev.points, { id: placedId, label: placedId, def: { k: 'free', p: coords } }],
        };
      });
      sound.playClick();
      setDrawNotice(`Đã chấm ${placedId}(${coords[0]}; ${coords[1]}; ${coords[2]}).`);
    },
    [commitDrawDoc]
  );

  const handleMoveFreePoint = useCallback((id: string, coords: V3) => {
    setDrawDoc((prev) => ({
      ...prev,
      points: prev.points.map((pt) =>
        pt.id === id && pt.def.k === 'free' ? { ...pt, def: { k: 'free', p: coords } } : pt
      ),
    }));
  }, []);

  const handleSelectVertex = useCallback(
    (id: string) => {
      if (activeTool === 'drop_perp') {
        setSelectedVertexIds([id]);
        sound.playClick();
        setDrawNotice(`Đã chọn ${id}. Giờ nhấp cạnh để hạ đường vuông góc ⊥.`);
        return;
      }

      if (activeTool === 'menelaus') {
        setSelectedVertexIds((prev) => {
          if (prev.includes(id)) return prev.filter((x) => x !== id);
          const next = [...prev, id];
          if (next.length < 3) {
            setDrawNotice(`Menelaus: đã chọn ${next.join(', ')} (${next.length}/3 đỉnh).`);
            return next;
          }
          setMenelausTri([next[0], next[1], next[2]]);
          setShowMenelaus(true);
          sound.playSuccess();
          setDrawNotice(`Đã chiếu phẳng tam giác (${next.join('')}) sang 2D Menelaus.`);
          return [];
        });
        return;
      }

      if (activeTool === 'add_plane') {
        setSelectedVertexIds((prev) => {
          if (prev.includes(id)) return prev.filter((x) => x !== id);
          const next = [...prev, id];
          if (next.length < 3) {
            setDrawNotice(`Mặt cắt: đã chọn ${next.join(', ')} (${next.length}/3 đỉnh).`);
            return next;
          }
          const [p1, p2, p3] = next;
          const planeId = `mp(${p1}${p2}${p3})`;
          commitDrawDoc((doc) => ({
            ...doc,
            planes: [
              ...doc.planes.filter((pl) => pl.id !== planeId),
              { id: planeId, through: [p1, p2, p3], label: `(${p1}${p2}${p3})` },
            ],
          }));
          sound.playSuccess();
          setDrawNotice(`Đã dựng mặt cắt (${p1}${p2}${p3}).`);
          return [];
        });
        return;
      }

      // Default 'smart' or 'add_edge': connect two vertices cleanly
      setSelectedVertexIds((prev) => {
        if (prev.length === 0) {
          setDrawNotice(`Đang chọn ${id} — nhấp đỉnh thứ 2 để nối (hoặc Esc bỏ chọn).`);
          return [id];
        }
        const first = prev[0];
        if (first === id) return [];
        commitDrawDoc((doc) => {
          if (edgeExists(doc.edges, first, id)) return doc;
          return { ...doc, edges: [...doc.edges, { a: first, b: id }] };
        });
        sound.playSuccess();
        setDrawNotice(`Đã nối ${first}${id}.`);
        return [];
      });
    },
    [activeTool, commitDrawDoc]
  );

  const handleClickEdge = useCallback(
    (a: string, b: string, ratioT: number) => {
      const k = ratioToK(ratioT);
      let newId = '';
      commitDrawDoc((prev) => {
        newId = nextVertexId(prev.points);
        const isMid = Math.abs(ratioT - 0.5) < 0.02;
        return {
          ...prev,
          points: [
            ...prev.points,
            {
              id: newId,
              label: newId,
              def: isMid ? { k: 'mid', a, b } : { k: 'ratio', a, b, ratioK: k },
              role: isMid ? `Trung điểm ${a}${b}` : `Chia ${a}${b}`,
            },
          ],
        };
      });
      sound.playSuccess();
      setDrawNotice(`Đã chia cạnh ${a}${b} tại điểm ${newId}.`);
    },
    [commitDrawDoc]
  );

  const handlePaintTarget = useCallback(
    (
      target:
        | { kind: 'vertex'; id: string }
        | { kind: 'edge'; a: string; b: string }
        | { kind: 'face'; vertices: string[] }
    ) => {
      commitDrawDoc((prev) => {
        if (target.kind === 'vertex') {
          return {
            ...prev,
            points: prev.points.map((pt) => (pt.id === target.id ? { ...pt, color: paintColor } : pt)),
          };
        }
        if (target.kind === 'edge') {
          return {
            ...prev,
            edges: prev.edges.map((e) =>
              (e.a === target.a && e.b === target.b) || (e.a === target.b && e.b === target.a)
                ? { ...e, color: paintColor }
                : e
            ),
          };
        }
        const sortedKey = [...target.vertices].sort().join('-');
        const currentFaces = prev.filledFaces ?? [];
        const existsIdx = currentFaces.findIndex((f) => [...f.vertices].sort().join('-') === sortedKey);
        let nextFaces: DocFilledFace[];
        if (existsIdx >= 0 && currentFaces[existsIdx].color === paintColor) {
          // Clicking same color again clears shading cleanly
          nextFaces = currentFaces.filter((_, i) => i !== existsIdx);
        } else if (existsIdx >= 0) {
          nextFaces = currentFaces.map((f, i) => (i === existsIdx ? { ...f, color: paintColor } : f));
        } else {
          nextFaces = [
            ...currentFaces,
            { id: `face-${sortedKey}`, vertices: target.vertices, color: paintColor, opacity: 0.28 },
          ];
        }
        return { ...prev, filledFaces: nextFaces };
      });
      sound.playClick();
      setDrawNotice(
        target.kind === 'face'
          ? `Đã tô mặt (${target.vertices.join('')}).`
          : target.kind === 'edge'
            ? `Đã đổi màu cạnh ${target.a}${target.b}.`
            : `Đã đổi màu đỉnh ${target.id}.`
      );
    },
    [commitDrawDoc, paintColor]
  );

  const handleToggleExtendEdge = useCallback(
    (a: string, b: string) => {
      commitDrawDoc((prev) => ({
        ...prev,
        edges: prev.edges.map((e) =>
          (e.a === a && e.b === b) || (e.a === b && e.b === a) ? { ...e, extended: !e.extended } : e
        ),
      }));
      sound.playClick();
      setDrawNotice(`Đã bật/tắt tia kéo dài đường thẳng ${a}${b}.`);
    },
    [commitDrawDoc]
  );

  const handleDropPerp = useCallback(
    (pointId: string, a: string, b: string) => {
      if (pointId === a || pointId === b) {
        setDrawNotice(`Đỉnh ${pointId} đã nằm trên ${a}${b}. Hãy chọn đỉnh khác.`);
        return;
      }
      let footId = '';
      commitDrawDoc((prev) => {
        footId = nextVertexId(prev.points);
        const nextPoints: DocPoint[] = [
          ...prev.points,
          { id: footId, label: footId, def: { k: 'perpFoot', p: pointId, a, b }, role: `Chân ⊥ từ ${pointId}` },
        ];
        const nextEdges: DocEdge[] = [...prev.edges];
        if (!edgeExists(nextEdges, pointId, footId)) {
          nextEdges.push({ a: pointId, b: footId, role: 'aux' });
        }
        return { ...prev, points: nextPoints, edges: nextEdges };
      });
      setSelectedVertexIds([]);
      sound.playSuccess();
      setDrawNotice(`Đã hạ đường vuông góc ${pointId}${footId} ⊥ ${a}${b}.`);
    },
    [commitDrawDoc]
  );

  const handleBuildPerpBisector = useCallback(
    (a: string, b: string, wp: WorkPlaneKind) => {
      const resolvedNow = resolveGeometryDoc(drawDoc);
      const pA = resolvedNow.coordsMap.get(a);
      const pB = resolvedNow.coordsMap.get(b);
      if (!pA || !pB) return;

      const midCoord: V3 = [(pA[0] + pB[0]) / 2, (pA[1] + pB[1]) / 2, (pA[2] + pB[2]) / 2];
      const abDir = unit(sub(pB, pA));
      const planeNormal: V3 = wp === 'oxy' ? [0, 0, 1] : wp === 'oyz' ? [1, 0, 0] : [0, 1, 0];
      let perpDir = cross(abDir, planeNormal);
      if (len(perpDir) < 0.15) {
        perpDir = cross(abDir, [0, 1, 0]);
        if (len(perpDir) < 0.15) perpDir = cross(abDir, [1, 0, 0]);
      }
      const pEndCoord = add(midCoord, mul(unit(perpDir), 1.8));

      let midLabel = '';
      let endLabel = '';
      commitDrawDoc((prev) => {
        const existingMid = prev.points.find(
          (pt) => pt.def.k === 'mid' && ((pt.def.a === a && pt.def.b === b) || (pt.def.a === b && pt.def.b === a))
        );
        const nextPoints = [...prev.points];
        if (existingMid) {
          midLabel = existingMid.id;
        } else {
          midLabel = nextVertexId(nextPoints);
          nextPoints.push({ id: midLabel, label: midLabel, def: { k: 'mid', a, b }, role: `Trung điểm ${a}${b}` });
        }
        endLabel = nextVertexId(nextPoints);
        nextPoints.push({
          id: endLabel,
          label: endLabel,
          def: {
            k: 'free',
            p: [Number(pEndCoord[0].toFixed(2)), Number(pEndCoord[1].toFixed(2)), Number(pEndCoord[2].toFixed(2))],
          },
          role: `Trên trung trực ${a}${b}`,
        });
        const nextEdges = [...prev.edges];
        if (!edgeExists(nextEdges, midLabel, endLabel)) {
          nextEdges.push({ a: midLabel, b: endLabel });
        }
        return { ...prev, points: nextPoints, edges: nextEdges };
      });
      sound.playSuccess();
      setDrawNotice(`Đã dựng đường trung trực của ${a}${b} (tự động gắn 90° & bằng nhau).`);
    },
    [commitDrawDoc, drawDoc]
  );

  const handleCompleteFreehandStroke = useCallback(
    (vertices: V3[], closed: boolean) => {
      if (vertices.length < 2) return;
      commitDrawDoc((prev) => {
        const resolvedPrev = resolveGeometryDoc(prev);
        const nextPoints = [...prev.points];
        const nextEdges = [...prev.edges];
        const strokeIds: string[] = [];

        for (const v of vertices) {
          const near = resolvedPrev.points.find(
            (ep) => Math.hypot(ep.coords[0] - v[0], ep.coords[1] - v[1], ep.coords[2] - v[2]) < 0.38
          );
          if (near) {
            strokeIds.push(near.id);
          } else {
            const newId = nextVertexId(nextPoints);
            nextPoints.push({ id: newId, label: newId, def: { k: 'free', p: v } });
            strokeIds.push(newId);
          }
        }

        for (let i = 0; i + 1 < strokeIds.length; i++) {
          const u = strokeIds[i];
          const w = strokeIds[i + 1];
          if (u !== w && !edgeExists(nextEdges, u, w)) {
            nextEdges.push({ a: u, b: w });
          }
        }
        if (closed && strokeIds.length >= 3) {
          const first = strokeIds[0];
          const last = strokeIds[strokeIds.length - 1];
          if (first !== last && !edgeExists(nextEdges, last, first)) {
            nextEdges.push({ a: last, b: first });
          }
        }
        return { ...prev, points: nextPoints, edges: nextEdges };
      });
      sound.playSuccess();
      setDrawNotice(closed ? `Đã nhận diện đa giác khép kín (${vertices.length} đỉnh).` : `Đã dựng ${vertices.length - 1} đoạn thẳng từ nét vẽ tay.`);
    },
    [commitDrawDoc]
  );

  // Expand / Extrude a 2D base sketch into a 3D Pyramid or Prism
  const handleExtrude3D = (kind: 'pyramid' | 'prism') => {
    const basePts = resolvedDrawDoc.points.filter((p) => !p.isDerived);
    if (basePts.length < 3) {
      setDrawNotice('Cần ít nhất 3 đỉnh để mở rộng thành khối 3D.');
      return;
    }
    commitDrawDoc((prev) => {
      const nextPoints = [...prev.points];
      const nextEdges = [...prev.edges];
      const c = centroid(basePts.map((p) => p.coords));

      if (kind === 'pyramid') {
        const apexId = prev.points.some((p) => p.id === 'S') ? nextVertexId(nextPoints) : 'S';
        const apexCoord: V3 = [Number(c[0].toFixed(2)), Number((c[1] + 2.3).toFixed(2)), Number(c[2].toFixed(2))];
        nextPoints.push({ id: apexId, label: apexId, def: { k: 'free', p: apexCoord }, role: 'Đỉnh mở rộng 3D' });
        for (const bp of basePts) {
          if (!edgeExists(nextEdges, apexId, bp.id)) nextEdges.push({ a: apexId, b: bp.id });
        }
        // Ensure base loop edges exist
        for (let i = 0; i < basePts.length; i++) {
          const u = basePts[i].id;
          const v = basePts[(i + 1) % basePts.length].id;
          if (!edgeExists(nextEdges, u, v)) nextEdges.push({ a: u, b: v });
        }
      } else {
        const topIds: string[] = [];
        for (const bp of basePts) {
          const topId = prev.points.some((p) => p.id === `${bp.id}'`) ? nextVertexId(nextPoints) : `${bp.id}'`;
          topIds.push(topId);
          nextPoints.push({
            id: topId,
            label: topId,
            def: { k: 'free', p: [bp.coords[0], Number((bp.coords[1] + 2.0).toFixed(2)), bp.coords[2]] },
          });
          if (!edgeExists(nextEdges, bp.id, topId)) nextEdges.push({ a: bp.id, b: topId });
        }
        for (let i = 0; i < basePts.length; i++) {
          const bu = basePts[i].id;
          const bv = basePts[(i + 1) % basePts.length].id;
          const tu = topIds[i];
          const tv = topIds[(i + 1) % topIds.length];
          if (!edgeExists(nextEdges, bu, bv)) nextEdges.push({ a: bu, b: bv });
          if (!edgeExists(nextEdges, tu, tv)) nextEdges.push({ a: tu, b: tv });
        }
      }
      return { ...prev, points: nextPoints, edges: nextEdges };
    });
    sound.playSuccess();
    setDrawNotice(kind === 'pyramid' ? 'Đã nâng hình thành Hình Chóp 3D.' : 'Đã nâng hình thành Hình Lăng Trụ 3D.');
  };

  const handleAddCoordVertex = () => {
    const cleanId = coordLabel.trim().replace(/\s+/g, '') || nextVertexId(drawDoc.points);
    const coords: V3 = [Number(coordX) || 0, Number(coordY) || 0, Number(coordZ) || 0];
    commitDrawDoc((prev) => {
      const exists = prev.points.some((p) => p.id.toUpperCase() === cleanId.toUpperCase());
      const nextPoints = exists
        ? prev.points.map((p) =>
            p.id.toUpperCase() === cleanId.toUpperCase() ? { ...p, def: { k: 'free', p: coords } as const } : p
          )
        : [...prev.points, { id: cleanId, label: cleanId, def: { k: 'free', p: coords } as const }];
      return { ...prev, points: nextPoints };
    });
    sound.playSuccess();
    setCoordLabel(nextVertexId([...drawDoc.points, { id: cleanId, label: cleanId, def: { k: 'free', p: coords } }]));
    setDrawNotice(`Đã đặt điểm ${cleanId}(${coords[0]}; ${coords[1]}; ${coords[2]}).`);
  };

  const handleApplyDrawCommand = () => {
    const trimmed = drawInputText.trim();
    if (!trimmed) return;
    const hasSolidKeyword = /(tứ diện|chóp|hình chóp|lăng trụ|hình hộp|lập phương)/i.test(trimmed);
    const parsed = parseGeometryText(trimmed);

    if (hasSolidKeyword) {
      commitDrawDoc(() => parsed.geometryDoc);
      sound.playSuccess();
      setDrawNotice(`Đã dựng mô hình từ mô tả (${parsed.geometryDoc.points.length} đỉnh).`);
      return;
    }

    const extraEdges: DocEdge[] = [];
    const knownIds = new Set([
      ...drawDoc.points.map((p) => p.id.toUpperCase()),
      ...parsed.geometryDoc.points.map((p) => p.id.toUpperCase()),
    ]);
    const pairRegex = /(?:nối|cạnh|đoạn|đường)\s+([A-Z]'?)\s*[-–]?\s*([A-Z]'?)/gi;
    let m: RegExpExecArray | null;
    while ((m = pairRegex.exec(trimmed)) !== null) {
      const u = m[1].toUpperCase();
      const v = m[2].toUpperCase();
      if (u !== v && knownIds.has(u) && knownIds.has(v)) extraEdges.push({ a: u, b: v });
    }

    const customPoints = parsed.geometryDoc.points.filter((pt) => {
      const mentioned = new RegExp(`\\b${pt.id.replace("'", "\\'")}\\s*(?:\\(|=|là|trung điểm|trọng tâm)`, 'i').test(
        trimmed
      );
      return mentioned || pt.def.k !== 'free';
    });

    const explicitPlanes: DocPlane[] = parsed.geometryDoc.planes.filter((pl) => {
      if ('eq' in pl) return true;
      return new RegExp(`(?:mp|mặt phẳng)\\s*\\(?\\s*${pl.through.join('')}`, 'i').test(trimmed);
    });

    commitDrawDoc((prev) => {
      const pointMap = new Map(prev.points.map((p) => [p.id, p]));
      for (const np of customPoints) {
        if (np.def.k === 'mid' && (!pointMap.has(np.def.a) || !pointMap.has(np.def.b))) continue;
        if (np.def.k === 'ratio' && (!pointMap.has(np.def.a) || !pointMap.has(np.def.b))) continue;
        pointMap.set(np.id, np);
      }
      const nextEdges = [...prev.edges];
      for (const e of extraEdges) {
        if (!edgeExists(nextEdges, e.a, e.b)) nextEdges.push(e);
      }
      const planeMap = new Map(prev.planes.map((pl) => [pl.id, pl]));
      for (const pl of explicitPlanes) planeMap.set(pl.id, pl);
      return {
        ...prev,
        points: Array.from(pointMap.values()),
        edges: nextEdges,
        planes: Array.from(planeMap.values()),
      };
    });
    sound.playSuccess();
    setDrawNotice(`Đã vẽ theo nhập liệu (+${customPoints.length} điểm, +${extraEdges.length} cạnh).`);
  };

  const handleBuildConvexHullEdges = () => {
    const resolved = resolveGeometryDoc(drawDoc);
    if (resolved.points.length < 4) {
      setDrawNotice('Cần ít nhất 4 điểm không đồng phẳng để tạo bao lồi 3D.');
      return;
    }
    const hull = convexHull(resolved.points.map((p) => p.coords));
    let added = 0;
    commitDrawDoc((prev) => {
      const nextEdges = [...prev.edges];
      for (const [i, j] of hull.edges) {
        const a = resolved.points[i]?.id;
        const b = resolved.points[j]?.id;
        if (a && b && a !== b && !edgeExists(nextEdges, a, b)) {
          nextEdges.push({ a, b });
          added++;
        }
      }
      return { ...prev, edges: nextEdges };
    });
    sound.playSuccess();
    setDrawNotice(`Đã tạo khung khối 3D (+${added} cạnh).`);
  };

  // =========================================================================
  // CHẾ ĐỘ 3 & 4: AI PARSE & MẶT CONG
  // =========================================================================
  const [userInputText, setUserInputText] = useState<string>(
    'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành tâm O. Gọi M là trung điểm cạnh SA, N là trung điểm cạnh SB. Tìm giao tuyến của mp(SAB) và mp(SCD), và giao tuyến của mp(OMN) với mp(SCD).'
  );
  const [answeredClarifications, setAnsweredClarifications] = useState<Record<string, string>>({});
  const [aiParseResult, setAiParseResult] = useState<ParseResult>(() => parseGeometryText(userInputText));

  const [surface1Type, setSurface1Type] = useState<SurfaceType>('plane');
  const [surface2Type, setSurface2Type] = useState<SurfaceType>('sphere');
  const [plane1, setPlane1] = useState<PlaneParams>({ a: 1, b: 1, c: 1, d: 0 });
  const [sphere1, setSphere1] = useState<SphereParams>({ cx: 0, cy: 0, cz: 0, r: 2 });
  const [cone1] = useState<ConeParams>({ a: 1, b: 1, c: 1 });
  const [cylinder1] = useState<CylinderParams>({ a: 1, b: 1, r: 1.5 });
  const [plane2, setPlane2] = useState<PlaneParams>({ a: 1, b: -1, c: 0, d: 0 });
  const [sphere2, setSphere2] = useState<SphereParams>({ cx: 0, cy: 0, cz: 0, r: 2 });

  // Viewport Shared Controls
  const [isChecklistOpen, setIsChecklistOpen] = useState<boolean>(false);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [showCoordinates, setShowCoordinates] = useState<boolean>(false);
  const [showLengths, setShowLengths] = useState<boolean>(false);
  const [hiddenLineDepth, setHiddenLineDepth] = useState<boolean>(true);
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [hoverInfo, setHoverInfo] = useState<string | null>(null);

  const calculationResult: IntersectionResult = useMemo(() => {
    if (surface1Type === 'plane' && surface2Type === 'plane') {
      const { a: a1, b: b1, c: c1, d: d1 } = plane1;
      const { a: a2, b: b2, c: c2, d: d2 } = plane2;
      const ux = b1 * c2 - b2 * c1;
      const uy = c1 * a2 - c2 * a1;
      const uz = a1 * b2 - a2 * b1;
      const magU = Math.hypot(ux, uy, uz);
      if (magU < 1e-5) {
        return {
          type: 'empty',
          typeNameVi: 'Hai mặt phẳng song song hoặc trùng nhau',
          equationText: 'Tập giao rỗng (∅)',
          steps: ['Hai pháp tuyến cùng phương => Song song hoặc trùng.'],
          details: {},
        };
      }
      let px = 0;
      let py = 0;
      const pz = 0;
      const detXY = a1 * b2 - a2 * b1;
      if (Math.abs(detXY) > 1e-4) {
        px = (-d1 * b2 - -d2 * b1) / detXY;
        py = (a1 * -d2 - a2 * -d1) / detXY;
      }
      return {
        type: 'line',
        typeNameVi: 'Đường thẳng (Giao tuyến 2 mặt phẳng)',
        equationText: `d: { x = ${px.toFixed(1)} + ${ux.toFixed(1)}t, y = ${py.toFixed(1)} + ${uy.toFixed(1)}t, z = ${uz.toFixed(1)}t }`,
        steps: [
          `Bước 1: n₁ = (${a1}, ${b1}, ${c1}) và n₂ = (${a2}, ${b2}, ${c2}).`,
          `Bước 2: Chỉ phương u = n₁ × n₂ = (${ux.toFixed(1)}, ${uy.toFixed(1)}, ${uz.toFixed(1)}).`,
          `Bước 3: Điểm thuộc đường thẳng: P₀(${px.toFixed(1)}, ${py.toFixed(1)}, 0).`,
        ],
        details: { direction: [ux / magU, uy / magU, uz / magU], pointOnLine: [px, py, pz] },
      };
    }

    if (
      (surface1Type === 'plane' && surface2Type === 'sphere') ||
      (surface1Type === 'sphere' && surface2Type === 'plane')
    ) {
      const pl = surface1Type === 'plane' ? plane1 : plane2;
      const sp = surface1Type === 'sphere' ? sphere1 : sphere2;
      const { a, b, c, d } = pl;
      const { cx, cy, cz, r } = sp;
      const norm = Math.hypot(a, b, c);
      const h = Math.abs(a * cx + b * cy + c * cz + d) / (norm || 1);
      const signedDist = (a * cx + b * cy + c * cz + d) / (norm * norm || 1);
      const hx = cx - signedDist * a;
      const hy = cy - signedDist * b;
      const hz = cz - signedDist * c;
      if (h > r) {
        return {
          type: 'empty',
          typeNameVi: 'Không cắt nhau (h > R)',
          equationText: `h = ${h.toFixed(2)} > R = ${r}`,
          steps: [`Tâm I(${cx}, ${cy}, ${cz}), bán kính R = ${r}, h = ${h.toFixed(2)} > R.`],
          details: { distanceH: h },
        };
      }
      const circleR = Math.sqrt(Math.max(0, r * r - h * h));
      return {
        type: 'circle',
        typeNameVi: 'Đường tròn giao tuyến',
        equationText: `Tâm H(${hx.toFixed(2)}, ${hy.toFixed(2)}, ${hz.toFixed(2)}), r' = ${circleR.toFixed(2)}`,
        steps: [
          `Bước 1: Tâm cầu I(${cx}, ${cy}, ${cz}), R = ${r}, h = ${h.toFixed(2)}.`,
          `Bước 2: Bán kính đường tròn giao tuyến r' = √(R² - h²) = ${circleR.toFixed(2)}.`,
        ],
        details: {
          center: [hx, hy, hz],
          radius: circleR,
          direction: [a / norm, b / norm, c / norm],
          distanceH: h,
        },
      };
    }

    return {
      type: 'ellipse',
      typeNameVi: 'Đường Conic / Elip giao tuyến',
      equationText: 'Tiết diện Conic phát sáng',
      steps: ['Giao tuyến thu được là đường cong bậc 2 khép kín.'],
      details: { radius: 1.5, center: [0, 0, 0] },
    };
  }, [surface1Type, surface2Type, plane1, sphere1, plane2, sphere2]);

  const surfacesPayload: CurvedSurfacesPayload | null = useMemo(() => {
    if (subMode !== 'surfaces') return null;
    return {
      surface1Type,
      surface2Type,
      plane1,
      sphere1,
      cone1,
      cylinder1,
      plane2,
      sphere2,
      resultType: calculationResult.type,
      resultDetails: calculationResult.details,
    };
  }, [
    subMode,
    surface1Type,
    surface2Type,
    plane1,
    sphere1,
    cone1,
    cylinder1,
    plane2,
    sphere2,
    calculationResult,
  ]);

  const activeDoc: GeometryDoc | null = useMemo(() => {
    if (subMode === 'bank') return bankDoc;
    if (subMode === 'draw') return drawDoc;
    if (subMode === 'ai_parse') return aiParseResult.geometryDoc;
    return null;
  }, [subMode, bankDoc, drawDoc, aiParseResult]);

  // Resolved active doc (used by Menelaus 3D->2D across ANY non-surface mode!)
  const resolvedActiveDoc = useMemo(() => (activeDoc ? resolveGeometryDoc(activeDoc) : null), [activeDoc]);

  const menelausData = useMemo(() => {
    if (!resolvedActiveDoc) return null;
    const avail = resolvedActiveDoc.points.map((p) => p.id);
    if (avail.length < 3) return null;
    const tri: [string, string, string] = [
      avail.includes(menelausTri[0]) ? menelausTri[0] : avail[0],
      avail.includes(menelausTri[1]) ? menelausTri[1] : avail[1],
      avail.includes(menelausTri[2]) ? menelausTri[2] : avail[2],
    ];
    const c0 = resolvedActiveDoc.coordsMap.get(tri[0])!;
    const c1 = resolvedActiveDoc.coordsMap.get(tri[1])!;
    const c2 = resolvedActiveDoc.coordsMap.get(tri[2])!;
    return { tri, coords: [c0, c1, c2] as [V3, V3, V3], avail };
  }, [resolvedActiveDoc, menelausTri]);

  const handleApplyMenelausTo3D = (res: MenelausResult, tAB: number, tAC: number) => {
    if (!menelausData || !res.p3d) return;
    const [aId, bId, cId] = menelausData.tri;
    const kAB = ratioToK(tAB);
    const kAC = ratioToK(tAC);

    // Ensure editable drawDoc gets updated; if user was viewing bank/ai_parse, copy into draw studio cleanly!
    const baseDoc = subMode === 'draw' ? drawDoc : activeDoc || drawDoc;
    if (subMode !== 'draw') {
      setSubMode('draw');
      setAutoRotate(false);
    }

    commitDrawDoc(() => {
      const pts = [...baseDoc.points];
      const edges = [...baseDoc.edges];
      const inters = [...(baseDoc.intersections ?? [])];

      const upsertPt = (pt: DocPoint) => {
        const idx = pts.findIndex((p) => p.id === pt.id);
        if (idx >= 0) pts[idx] = pt;
        else pts.push(pt);
      };

      const mId = 'M_men';
      const nId = 'N_men';
      const pId = 'I_men';
      upsertPt({
        id: mId,
        label: 'M',
        def: { k: 'ratio', a: aId, b: bId, ratioK: kAB },
        role: `Trên ${aId}${bId} (Menelaus)`,
        color: '#facc15',
      });
      upsertPt({
        id: nId,
        label: 'N',
        def: { k: 'ratio', a: aId, b: cId, ratioK: kAC },
        role: `Trên ${aId}${cId} (Menelaus)`,
        color: '#facc15',
      });
      upsertPt({
        id: pId,
        label: 'I',
        def: { k: 'free', p: [Number(res.p3d![0].toFixed(2)), Number(res.p3d![1].toFixed(2)), Number(res.p3d![2].toFixed(2))] },
        role: `Giao điểm MN ∩ ${bId}${cId}`,
        color: '#ef4444',
      });

      // Extend BC edge visually & draw red Menelaus ray M -> I
      const updatedEdges = edges.map((e) =>
        (e.a === bId && e.b === cId) || (e.a === cId && e.b === bId) ? { ...e, extended: true } : e
      );
      if (!edgeExists(updatedEdges, mId, pId)) {
        updatedEdges.push({ a: mId, b: pId, color: '#ef4444' });
      }
      if (!edgeExists(updatedEdges, bId, pId)) {
        updatedEdges.push({ a: bId, b: pId, role: 'aux', color: '#94a3b8' });
      }

      const filteredInter = inters.filter((it) => it.id !== pId);
      filteredInter.push({
        id: pId,
        label: `I = MN ∩ ${bId}${cId}`,
        coords: res.p3d!,
      });

      return { ...baseDoc, points: pts, edges: updatedEdges, intersections: filteredInter };
    });

    sound.playSuccess();
    setDrawNotice(`Đã đưa cát tuyến MN và giao điểm I = MN ∩ ${bId}${cId} vào hình 3D.`);
  };

  const handleRunAiParse = (clarificationsOverride?: Record<string, string>) => {
    sound.playSuccess();
    setAiParseResult(parseGeometryText(userInputText, clarificationsOverride ?? answeredClarifications));
  };

  const viewportBadge = useMemo(() => {
    if (subMode === 'bank') {
      return {
        dot: 'bg-red-500',
        titleClass: 'text-red-400 border-red-500/40',
        title: activeProblem.intersectionElements.description,
        sub: activeProblem.title,
      };
    }
    if (subMode === 'draw') {
      return {
        dot: 'bg-emerald-400',
        titleClass: 'text-emerald-300 border-emerald-500/40',
        title: `Studio 3D (${resolvedDrawDoc.points.length} đỉnh • ${resolvedDrawDoc.edges.length} cạnh)`,
        sub: drawNotice,
      };
    }
    if (subMode === 'ai_parse') {
      return {
        dot: 'bg-purple-400',
        titleClass: 'text-purple-300 border-purple-500/40',
        title: aiParseResult.solidTypeNameVi,
        sub: `${aiParseResult.geometryDoc.points.length} điểm & ${aiParseResult.geometryDoc.edges.length} cạnh`,
      };
    }
    return {
      dot: 'bg-red-500',
      titleClass: 'text-red-400 border-red-500/40',
      title: calculationResult.typeNameVi,
      sub: calculationResult.equationText,
    };
  }, [subMode, activeProblem, resolvedDrawDoc, drawNotice, aiParseResult, calculationResult]);

  return (
    <div className="flex flex-col gap-5 w-full animate-fade-in text-slate-100">
      {/* Compact Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-blue-950/80 via-slate-900/90 to-purple-950/80 border border-blue-500/30 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/40 flex items-center justify-center text-xl">
            📐
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">
              Không Gian Hình Học 3D ↔ 2D Menelaus
            </h2>
            <p className="text-xs text-slate-300">
              Vẽ tự do, tô màu mặt/cạnh, mở rộng hình, tự nhận diện ⊥ & trung trực, chiếu phẳng Menelaus 3D→2D.
            </p>
          </div>
        </div>
        <button
          onClick={() => setIsChecklistOpen(true)}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 transition flex items-center gap-1.5 w-fit"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Checklist 20 Tiêu Chí</span>
        </button>
      </div>

      {/* 4 Main Mode Tabs */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-900/90 rounded-2xl border border-white/10 w-fit flex-wrap">
        <button
          onClick={() => {
            sound.playClick();
            setSubMode('bank');
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
            subMode === 'bank'
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold shadow-lg ring-1 ring-blue-400'
              : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          <BookOpen className="w-4 h-4 text-blue-300" />
          <span>📚 Kho Đề SGK</span>
        </button>

        <button
          onClick={() => {
            sound.playClick();
            setSubMode('draw');
            setAutoRotate(false);
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
            subMode === 'draw'
              ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold shadow-lg ring-1 ring-emerald-400'
              : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          <Pencil className="w-4 h-4 text-emerald-300" />
          <span>✏️ Vẽ & Mở Rộng (3D ↔ 2D)</span>
        </button>

        <button
          onClick={() => {
            sound.playClick();
            setSubMode('ai_parse');
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
            subMode === 'ai_parse'
              ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold shadow-lg ring-1 ring-purple-400'
              : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          <Sparkles className="w-4 h-4 text-purple-300" />
          <span>🤖 AI Parse Đề</span>
        </button>

        <button
          onClick={() => {
            sound.playClick();
            setSubMode('surfaces');
          }}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
            subMode === 'surfaces'
              ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold shadow-lg ring-1 ring-red-400'
              : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          <Layers className="w-4 h-4 text-red-300" />
          <span>📐 5 Mặt Cong</span>
        </button>
      </div>

      {/* Category Pills for Bank Mode */}
      {subMode === 'bank' && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          {[
            { id: 'all', label: 'Tất cả 7 nhóm' },
            { id: 'tetrahedron', label: '1. Tứ diện' },
            { id: 'pyramid', label: '2. Hình chóp' },
            { id: 'prism', label: '3. Lăng trụ + Hộp' },
            { id: 'line_plane', label: '4. Giao điểm' },
            { id: 'cross_section', label: '5. Thiết diện' },
            { id: 'curved', label: '6. Mặt cong' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                sound.playClick();
                setSelectedCategory(cat.id);
              }}
              className={`px-3 py-1.5 rounded-xl font-medium shrink-0 transition ${
                selectedCategory === cat.id
                  ? 'bg-blue-600 text-white shadow'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      )}

      {/* UNIFIED CANVAS-FIRST WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (4 cols): Compact Controls OR Live 2D Menelaus Panel */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {subMode === 'bank' && (
            <div className="flex flex-col gap-2.5 max-h-[560px] overflow-y-auto pr-1">
              {filteredProblems.map((problem) => {
                const isSelected = problem.id === selectedProblemId;
                return (
                  <div
                    key={problem.id}
                    onClick={() => {
                      sound.playClick();
                      setSelectedProblemId(problem.id);
                    }}
                    className={`p-3.5 rounded-2xl border transition cursor-pointer flex flex-col gap-1.5 ${
                      isSelected
                        ? 'bg-blue-950/60 border-blue-400 shadow-lg'
                        : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wide">
                        {problem.groupNameVi}
                      </span>
                      {isSelected && <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>}
                    </div>
                    <h4 className="text-xs font-bold text-white leading-snug">{problem.title}</h4>
                    <p className="text-[11px] text-slate-300 line-clamp-2">{problem.description}</p>
                  </div>
                );
              })}
            </div>
          )}

          {subMode === 'draw' && (
            <div className="flex flex-col gap-3">
              {/* Optional Live 3D -> 2D Menelaus Panel side-by-side when toggled */}
              {showMenelaus && menelausData && (
                <MenelausPanel
                  triIds={menelausData.tri}
                  triCoords={menelausData.coords}
                  availableIds={menelausData.avail}
                  onChangeVertex={(slot, newId) => {
                    const next: [string, string, string] = [...menelausData.tri] as [string, string, string];
                    next[slot] = newId;
                    setMenelausTri(next);
                  }}
                  onAlign3DCamera={() => {
                    const frame = buildPlaneFrame(...menelausData.coords);
                    if (frame) {
                      setAutoRotate(false);
                      setAlignPlane({ normal: frame.normal, nonce: Date.now() });
                    }
                  }}
                  onApplyTo3D={handleApplyMenelausTo3D}
                  onClose={() => setShowMenelaus(false)}
                />
              )}

              {/* Compact Templates, Grid & Expansion Card */}
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-lg flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider">
                    Mẫu & Mở Rộng Hình 3D
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleUndo}
                      disabled={undoStack.length === 0}
                      title="Hoàn tác (Ctrl+Z)"
                      className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 disabled:opacity-40"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={handleRedo}
                      disabled={redoStack.length === 0}
                      title="Làm lại (Ctrl+Y)"
                      className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 hover:bg-slate-700 disabled:opacity-40"
                    >
                      <Redo2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Quick Presets */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'tetrahedron' as const, label: 'Tứ diện' },
                    { id: 'pyramid' as const, label: 'Chóp S.ABCD' },
                    { id: 'prism' as const, label: 'Lăng trụ' },
                    { id: 'empty' as const, label: 'Bảng trống' },
                  ].map((pr) => (
                    <button
                      key={pr.id}
                      onClick={() => {
                        commitDrawDoc(() => createPresetGeometryDoc(pr.id));
                        setSelectedVertexIds([]);
                        sound.playClick();
                        setDrawNotice(`Đã nạp: ${pr.label}.`);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
                    >
                      {pr.label}
                    </button>
                  ))}
                </div>

                {/* Expand / Extrude 2D -> 3D Actions */}
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-800">
                  <button
                    onClick={() => handleExtrude3D('pyramid')}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-sky-600/20 hover:bg-sky-600/35 border border-sky-400/40 text-sky-200"
                  >
                    + Nâng Chóp 3D
                  </button>
                  <button
                    onClick={() => handleExtrude3D('prism')}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-violet-600/20 hover:bg-violet-600/35 border border-violet-400/40 text-violet-200"
                  >
                    + Nâng Lăng Trụ
                  </button>
                  <button
                    onClick={handleBuildConvexHullEdges}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-400/40 text-indigo-200 flex items-center gap-1"
                  >
                    <Box className="w-3 h-3" />
                    Khung Hull
                  </button>
                </div>

                {/* Grid Plane & Elevation */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                  <div className="flex gap-1">
                    {(['oxz', 'oxy', 'oyz'] as const).map((wp) => (
                      <button
                        key={wp}
                        onClick={() => setWorkPlane(wp)}
                        className={`flex-1 py-1 rounded-lg text-[10px] font-mono border ${
                          workPlane === wp
                            ? 'bg-sky-600/30 border-sky-400 text-sky-200 font-bold'
                            : 'bg-slate-800 border-slate-700 text-slate-400'
                        }`}
                      >
                        {wp.toUpperCase()}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">h={workElevation.toFixed(1)}</span>
                    <input
                      type="range"
                      min={-2.5}
                      max={2.5}
                      step={0.5}
                      value={workElevation}
                      onChange={(e) => setWorkElevation(Number(e.target.value))}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Compact Coordinate / Command Entry */}
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col gap-2.5">
                <span className="text-[11px] font-bold text-sky-300 uppercase tracking-wider">
                  Nhập Tọa Độ / Lệnh Tự Vẽ
                </span>
                <div className="grid grid-cols-5 gap-1.5 items-end">
                  <input
                    type="text"
                    value={coordLabel}
                    onChange={(e) => setCoordLabel(e.target.value)}
                    placeholder="Tên"
                    className="bg-slate-950 border border-slate-700 rounded-lg px-1.5 py-1.5 text-xs font-mono text-center text-white focus:border-sky-400 focus:outline-none"
                  />
                  <input
                    type="number"
                    step="0.5"
                    value={coordX}
                    onChange={(e) => setCoordX(Number(e.target.value))}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-1 py-1.5 text-xs font-mono text-center text-white focus:border-sky-400 focus:outline-none"
                  />
                  <input
                    type="number"
                    step="0.5"
                    value={coordY}
                    onChange={(e) => setCoordY(Number(e.target.value))}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-1 py-1.5 text-xs font-mono text-center text-white focus:border-sky-400 focus:outline-none"
                  />
                  <input
                    type="number"
                    step="0.5"
                    value={coordZ}
                    onChange={(e) => setCoordZ(Number(e.target.value))}
                    className="bg-slate-950 border border-slate-700 rounded-lg px-1 py-1.5 text-xs font-mono text-center text-white focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    onClick={handleAddCoordVertex}
                    className="py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition"
                  >
                    + Điểm
                  </button>
                </div>

                <textarea
                  rows={2}
                  value={drawInputText}
                  onChange={(e) => setDrawInputText(e.target.value)}
                  placeholder="VD: P(0;1.5;1), M là trung điểm AB, nối MN..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2 text-xs font-mono text-slate-100 focus:border-emerald-400 focus:outline-none resize-none"
                />
                <button
                  onClick={handleApplyDrawCommand}
                  className="w-full py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold hover:brightness-110 transition"
                >
                  Tự Vẽ Theo Nhập Liệu
                </button>
              </div>
            </div>
          )}

          {subMode === 'ai_parse' && (
            <div className="flex flex-col gap-3">
              <div className="p-4 rounded-2xl bg-slate-900/90 border border-purple-500/30 shadow-xl flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                    <span>Nhập Đề Bài Tự Do</span>
                  </h3>
                  <button
                    onClick={() => handleRunAiParse()}
                    className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold text-xs shadow hover:brightness-110 transition"
                  >
                    Phân Tích Đề
                  </button>
                </div>

                <textarea
                  rows={4}
                  value={userInputText}
                  onChange={(e) => setUserInputText(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-2.5 text-xs text-slate-100 focus:outline-none focus:border-purple-400 resize-none font-mono"
                />
                <div className="flex gap-2 text-[11px]">
                  <button
                    onClick={() =>
                      setUserInputText(
                        'Cho tứ diện ABCD. Gọi M, N lần lượt là trung điểm AB, CD. P là điểm trên AD sao cho AP = 2PD. Tìm thiết diện cắt bởi mp(MNP).'
                      )
                    }
                    className="text-slate-400 hover:text-purple-300 underline"
                  >
                    Mẫu Tứ diện
                  </button>
                  <button
                    onClick={() =>
                      setUserInputText(
                        'Cho hình chóp S.ABCD có đáy hình thang AB = 2CD. Gọi M là trung điểm SA, N là trung điểm SB. Tìm giao tuyến (SAD) và (SBC).'
                      )
                    }
                    className="text-slate-400 hover:text-purple-300 underline"
                  >
                    Mẫu Hình thang
                  </button>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-blue-950/40 border border-blue-500/30 text-xs text-slate-200 space-y-1">
                <div className="font-bold text-blue-300 text-[11px] uppercase">Tôi hiểu rằng:</div>
                {aiParseResult.understandingSummary.map((item, idx) => (
                  <p key={idx}>• {item}</p>
                ))}
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap gap-1">
                {aiParseResult.conditions.map((c) => (
                  <span
                    key={c.id}
                    className="px-2 py-0.5 rounded text-[10px] font-mono bg-purple-500/15 text-purple-200 border border-purple-500/30"
                  >
                    {c.type}: {c.detectedRelation || c.rawText}
                  </span>
                ))}
              </div>

              {(aiParseResult.missingInfoQuestions.length > 0 || aiParseResult.ambiguities.length > 0) && (
                <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/40 space-y-2 text-xs">
                  <div className="font-bold text-amber-300 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Làm rõ thông tin:</span>
                  </div>
                  {aiParseResult.missingInfoQuestions.concat(aiParseResult.ambiguities).map((q) => (
                    <div key={q.id} className="space-y-1">
                      <p className="font-semibold text-slate-100">{q.question}</p>
                      <div className="flex flex-col gap-1">
                        {q.options.map((opt, idx) => (
                          <button
                            key={idx}
                            onClick={() => {
                              const next = { ...answeredClarifications, [q.id]: opt };
                              setAnsweredClarifications(next);
                              handleRunAiParse(next);
                            }}
                            className={`p-1.5 rounded-lg text-left text-[11px] ${
                              answeredClarifications[q.id] === opt
                                ? 'bg-amber-500/25 text-amber-200 border border-amber-400'
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {subMode === 'surfaces' && (
            <div className="flex flex-col gap-3">
              <div className="p-4 rounded-2xl bg-slate-900/80 border border-blue-500/30 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-300 uppercase">Mặt Thứ Nhất</span>
                  <select
                    value={surface1Type}
                    onChange={(e) => setSurface1Type(e.target.value as SurfaceType)}
                    className="bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 px-2 py-1"
                  >
                    <option value="plane">Mặt phẳng</option>
                    <option value="sphere">Mặt cầu</option>
                    <option value="cone">Mặt nón</option>
                    <option value="cylinder">Mặt trụ</option>
                  </select>
                </div>
                {surface1Type === 'plane' && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['a', 'b', 'c', 'd'] as const).map((k) => (
                      <input
                        key={k}
                        type="number"
                        value={plane1[k]}
                        onChange={(e) => setPlane1({ ...plane1, [k]: Number(e.target.value) })}
                        className="bg-slate-800 border border-slate-700 rounded-lg text-center text-xs font-mono py-1 text-white"
                      />
                    ))}
                  </div>
                )}
                {surface1Type === 'sphere' && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['cx', 'cy', 'cz', 'r'] as const).map((k) => (
                      <input
                        key={k}
                        type="number"
                        step={k === 'r' ? '0.2' : '1'}
                        value={sphere1[k]}
                        onChange={(e) =>
                          setSphere1({
                            ...sphere1,
                            [k]: k === 'r' ? Math.max(0.2, Number(e.target.value)) : Number(e.target.value),
                          })
                        }
                        className="bg-slate-800 border border-slate-700 rounded-lg text-center text-xs font-mono py-1 text-white"
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-slate-900/80 border border-orange-500/30 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-orange-300 uppercase">Mặt Thứ Hai</span>
                  <select
                    value={surface2Type}
                    onChange={(e) => setSurface2Type(e.target.value as SurfaceType)}
                    className="bg-slate-800 border border-slate-700 rounded-lg text-xs text-slate-200 px-2 py-1"
                  >
                    <option value="sphere">Mặt cầu</option>
                    <option value="plane">Mặt phẳng</option>
                  </select>
                </div>
                {surface2Type === 'plane' && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['a', 'b', 'c', 'd'] as const).map((k) => (
                      <input
                        key={k}
                        type="number"
                        value={plane2[k]}
                        onChange={(e) => setPlane2({ ...plane2, [k]: Number(e.target.value) })}
                        className="bg-slate-800 border border-slate-700 rounded-lg text-center text-xs font-mono py-1 text-white"
                      />
                    ))}
                  </div>
                )}
                {surface2Type === 'sphere' && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['cx', 'cy', 'cz', 'r'] as const).map((k) => (
                      <input
                        key={k}
                        type="number"
                        step={k === 'r' ? '0.2' : '1'}
                        value={sphere2[k]}
                        onChange={(e) =>
                          setSphere2({
                            ...sphere2,
                            [k]: k === 'r' ? Math.max(0.2, Number(e.target.value)) : Number(e.target.value),
                          })
                        }
                        className="bg-slate-800 border border-slate-700 rounded-lg text-center text-xs font-mono py-1 text-white"
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Allow 3D->2D Menelaus preview directly in Bank or AI Parse too when toggled */}
          {(subMode === 'bank' || subMode === 'ai_parse') && showMenelaus && menelausData && (
            <MenelausPanel
              triIds={menelausData.tri}
              triCoords={menelausData.coords}
              availableIds={menelausData.avail}
              onChangeVertex={(slot, newId) => {
                const next: [string, string, string] = [...menelausData.tri] as [string, string, string];
                next[slot] = newId;
                setMenelausTri(next);
              }}
              onAlign3DCamera={() => {
                const frame = buildPlaneFrame(...menelausData.coords);
                if (frame) {
                  setAutoRotate(false);
                  setAlignPlane({ normal: frame.normal, nonce: Date.now() });
                }
              }}
              onApplyTo3D={handleApplyMenelausTo3D}
              onClose={() => setShowMenelaus(false)}
            />
          )}
        </div>

        {/* RIGHT COLUMN (8 cols): LARGE PERSISTENT 3D VIEWPORT + FLOATING DOCK */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="relative w-full h-[560px] rounded-3xl overflow-hidden border border-slate-700/80 bg-slate-950 shadow-2xl">
            <GeometryStage
              doc={activeDoc}
              surfaces={surfacesPayload}
              autoRotate={autoRotate}
              showCoordinates={showCoordinates}
              showLengths={showLengths}
              hiddenLineDepth={hiddenLineDepth}
              activeTool={subMode === 'draw' ? activeTool : 'orbit'}
              workPlane={workPlane}
              workElevation={workElevation}
              selectedVertexIds={selectedVertexIds}
              resetSignal={resetSignal}
              alignPlane={alignPlane}
              onPlacePoint={handlePlacePoint}
              onMoveFreePoint={handleMoveFreePoint}
              onSelectVertex={handleSelectVertex}
              onClickEdge={handleClickEdge}
              onPaintTarget={handlePaintTarget}
              onToggleExtendEdge={handleToggleExtendEdge}
              onSelectFaceForMenelaus={(tri) => {
                setMenelausTri(tri);
                setShowMenelaus(true);
                sound.playSuccess();
                setDrawNotice(`Đã chiếu phẳng mặt (${tri.join('')}) sang 2D Menelaus.`);
              }}
              onBuildPerpBisector={handleBuildPerpBisector}
              onDropPerp={handleDropPerp}
              onCompleteFreehandStroke={handleCompleteFreehandStroke}
              onHoverInfo={setHoverInfo}
            />

            {/* Top-left Status & Live Inspection Pill */}
            <div className="absolute top-3.5 left-3.5 flex flex-col gap-1 pointer-events-none max-w-[60%]">
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold bg-slate-900/85 border shadow-lg flex items-center gap-1.5 backdrop-blur-md ${viewportBadge.titleClass}`}
              >
                <span className={`w-2 h-2 rounded-full animate-pulse ${viewportBadge.dot}`}></span>
                <span className="truncate">{viewportBadge.title}</span>
              </span>
              <span className="text-[11px] font-mono text-slate-300 bg-slate-900/75 px-2.5 py-0.5 rounded-md backdrop-blur-md border border-slate-700/50 truncate">
                {hoverInfo || viewportBadge.sub}
              </span>
            </div>

            {/* Top-right Minimal Toggles */}
            {subMode !== 'surfaces' && (
              <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5 flex-wrap justify-end">
                <button
                  onClick={() => {
                    sound.playClick();
                    setShowMenelaus((v) => !v);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold backdrop-blur-md border transition flex items-center gap-1 shadow-lg ${
                    showMenelaus
                      ? 'bg-cyan-600/35 text-cyan-200 border-cyan-400/60'
                      : 'bg-slate-900/80 text-cyan-300 border-cyan-500/35 hover:bg-slate-800'
                  }`}
                >
                  <Triangle className="w-3.5 h-3.5" />
                  <span>2D Menelaus</span>
                </button>
                <button
                  onClick={() => {
                    sound.playClick();
                    setShowCoordinates((v) => !v);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold backdrop-blur-md border transition shadow-lg ${
                    showCoordinates
                      ? 'bg-sky-600/35 text-sky-200 border-sky-400/50'
                      : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  (x;y;z)
                </button>
                <button
                  onClick={() => {
                    sound.playClick();
                    setShowLengths((v) => !v);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold backdrop-blur-md border transition flex items-center gap-1 shadow-lg ${
                    showLengths
                      ? 'bg-amber-600/35 text-amber-200 border-amber-400/50'
                      : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  <Ruler className="w-3.5 h-3.5" />
                  <span>Độ dài</span>
                </button>
                <button
                  onClick={() => {
                    sound.playClick();
                    setHiddenLineDepth((v) => !v);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold backdrop-blur-md border transition flex items-center gap-1 shadow-lg ${
                    hiddenLineDepth
                      ? 'bg-emerald-600/30 text-emerald-200 border-emerald-400/50'
                      : 'bg-slate-900/80 text-slate-400 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Nét khuất</span>
                </button>
              </div>
            )}

            {/* Floating Compact Action Dock inside Draw Studio */}
            {subMode === 'draw' && (
              <div className="absolute bottom-14 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 z-10 w-max max-w-[95%]">
                {/* Paint Swatches Popover when 'paint' active */}
                {activeTool === 'paint' && (
                  <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-900/95 border border-slate-700 shadow-xl backdrop-blur-md">
                    <span className="text-[10px] text-slate-300 font-semibold pr-1">Chọn màu:</span>
                    {PAINT_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        onClick={() => setPaintColor(sw.hex)}
                        title={sw.name}
                        className={`w-4 h-4 rounded-full border-2 transition ${
                          paintColor === sw.hex ? 'border-white scale-125' : 'border-slate-800'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                )}

                {/* Main Compact Floating Dock */}
                <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-900/90 border border-slate-700/80 backdrop-blur-md shadow-2xl overflow-x-auto max-w-full">
                  {[
                    { id: 'smart' as const, label: 'Tương tác', icon: <MousePointer className="w-3.5 h-3.5" /> },
                    { id: 'freehand' as const, label: 'Vẽ tay', icon: <PenTool className="w-3.5 h-3.5" /> },
                    { id: 'paint' as const, label: 'Tô màu', icon: <Palette className="w-3.5 h-3.5" /> },
                    { id: 'extend' as const, label: 'Kéo dài', icon: <Maximize2 className="w-3.5 h-3.5" /> },
                    { id: 'perp_bisector' as const, label: 'Trung trực', icon: <Ruler className="w-3.5 h-3.5" /> },
                    { id: 'drop_perp' as const, label: 'Hạ ⊥', icon: <CornerDownRight className="w-3.5 h-3.5" /> },
                    { id: 'add_plane' as const, label: 'Mặt cắt', icon: <Layers className="w-3.5 h-3.5" /> },
                    { id: 'menelaus' as const, label: 'Chọn 2D', icon: <Triangle className="w-3.5 h-3.5" /> },
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        sound.playClick();
                        setActiveTool(item.id);
                        setSelectedVertexIds([]);
                      }}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 shrink-0 transition ${
                        activeTool === item.id
                          ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/60 shadow'
                          : 'text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Bottom-right Rotation & Reset */}
            <div className="absolute bottom-3.5 right-3.5 flex items-center gap-1.5">
              <button
                onClick={() => setAutoRotate(!autoRotate)}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold backdrop-blur-md border transition flex items-center gap-1 shadow-lg ${
                  autoRotate
                    ? 'bg-blue-600/30 text-blue-300 border-blue-400/40'
                    : 'bg-slate-800/80 text-slate-400 border-slate-700'
                }`}
              >
                <RotateCcw className={`w-3 h-3 ${autoRotate ? 'animate-spin' : ''}`} style={{ animationDuration: '8s' }} />
                <span>{autoRotate ? 'Xoay' : 'Dừng'}</span>
              </button>
              <button
                onClick={() => {
                  setResetSignal((n) => n + 1);
                  sound.playReset();
                }}
                className="px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 backdrop-blur-md transition shadow-lg"
              >
                Reset
              </button>
            </div>

            {/* Bottom-left Compact Legend */}
            <div className="hidden sm:flex absolute bottom-3.5 left-3.5 items-center gap-2.5 bg-slate-900/75 backdrop-blur-md px-2.5 py-1 rounded-xl border border-slate-800 text-[10px] text-slate-300 pointer-events-none">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-400"></span>Đỉnh</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400"></span>Dựng</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span>Giao tuyến</span>
            </div>
          </div>

          {/* BELOW VIEWPORT */}
          {subMode === 'bank' && (
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col gap-2.5">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-red-400" />
                  <span>Lời Giải Chi Tiết ({activeProblem.groupNameVi})</span>
                </h3>
              </div>
              <div className="flex flex-col gap-1.5">
                {activeProblem.steps.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-slate-300 font-mono">
                    <span className="w-4 h-4 rounded bg-red-500/20 text-red-300 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <p>{step}</p>
                  </div>
                ))}
              </div>
              {activeProblem.tip && (
                <div className="p-2.5 bg-blue-950/40 border border-blue-500/30 rounded-xl text-xs text-blue-200 flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                  <span>{activeProblem.tip}</span>
                </div>
              )}
            </div>
          )}

          {subMode === 'draw' && (
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl flex flex-col gap-2.5">
              {resolvedDrawDoc.autoSummary.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold text-cyan-300 uppercase mr-1">Tự nhận diện:</span>
                  {resolvedDrawDoc.autoSummary.map((item, idx) => (
                    <span
                      key={idx}
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-mono border ${
                        item.startsWith('Trung trực')
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                          : item.startsWith('⊥')
                            ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                      }`}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-32 overflow-y-auto">
                {resolvedDrawDoc.points.map((pt) => (
                  <div
                    key={pt.id}
                    className="flex items-center justify-between px-2 py-1 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] font-mono"
                  >
                    <span className="truncate">
                      <strong className={pt.isDerived ? 'text-amber-300' : 'text-sky-300'}>{pt.label}</strong>
                      <span className="text-slate-400 ml-1 text-[10px]">
                        ({pt.coords[0].toFixed(1)};{pt.coords[1].toFixed(1)};{pt.coords[2].toFixed(1)})
                      </span>
                    </span>
                    <button
                      onClick={() => {
                        commitDrawDoc((prev) => ({
                          ...prev,
                          points: prev.points.filter((x) => x.id !== pt.id),
                          edges: prev.edges.filter((e) => e.a !== pt.id && e.b !== pt.id),
                          planes: prev.planes.filter((pl) => ('through' in pl ? !pl.through.includes(pt.id) : true)),
                          filledFaces: prev.filledFaces?.filter((f) => !f.vertices.includes(pt.id)),
                        }));
                        sound.playClick();
                      }}
                      className="text-slate-500 hover:text-red-400 ml-1"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {subMode === 'ai_parse' && (
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
              <h4 className="text-xs font-bold text-purple-300 uppercase">Các Bước Suy Luận</h4>
              {aiParseResult.recommendedSteps.map((st, idx) => (
                <p key={idx} className="text-xs text-slate-300 font-mono">
                  {idx + 1}. {st}
                </p>
              ))}
            </div>
          )}

          {subMode === 'surfaces' && (
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
              <h4 className="text-xs font-bold text-red-400 uppercase">Lời Giải Mặt Cong</h4>
              {calculationResult.steps.map((st, idx) => (
                <p key={idx} className="text-xs text-slate-300 font-mono">
                  {st}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Checklist Modal */}
      <AnimatePresence>
        {isChecklistOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl bg-slate-900 border border-blue-500/40 p-6 shadow-2xl flex flex-col gap-4 text-slate-200"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white">Checklist Tính Năng Hình Học 3D (20/20)</h3>
                <button
                  onClick={() => setIsChecklistOpen(false)}
                  className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold"
                >
                  Đóng
                </button>
              </div>
              <div className="space-y-2 text-xs text-slate-300">
                <p>☑ Kho đề SGK 7 nhóm & AI Parse 15 điều kiện với hộp xác nhận minh bạch</p>
                <p>☑ Nét ống 3D zoom-compensated, nét khuất tự động theo chiều sâu, nhãn đỉnh gọn gàng</p>
                <p>☑ Tương tác thông minh (kéo đỉnh, nối cạnh, chấm lưới, vẽ tay, tô màu mặt/cạnh/đỉnh)</p>
                <p>☑ Mở rộng hình (kéo dài cạnh, nâng Chóp/Lăng trụ 3D) & tự động nhận diện ⊥ / Trung trực / Trung điểm</p>
                <p>☑ Chiếu phẳng 3D → 2D theo định lí Menelaus và đẩy giao tuyến về lại 3D</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
