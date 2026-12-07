import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
  Crosshair,
  Plus,
  Move,
  Save,
  Camera,
  Share2,
  Menu,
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
const STORAGE_KEY = 'eduverse_math3d_doc_v1';

const PAINT_SWATCHES = [
  { name: 'Đỏ nổi', hex: '#EF4444' },
  { name: 'Xanh đen', hex: '#1E293B' },
  { name: 'Xanh dương', hex: '#0284C7' },
  { name: 'Xanh ngọc', hex: '#059669' },
  { name: 'Cam đậm', hex: '#EA580C' },
  { name: 'Tím', hex: '#7C3AED' },
];

const AI_FALLBACK_SAMPLES = [
  {
    label: 'Mẫu 1: Tứ diện & Thiết diện',
    prompt:
      'Cho tứ diện ABCD. Gọi M, N lần lượt là trung điểm AB, CD. P là điểm trên AD sao cho AP = 2PD. Tìm thiết diện cắt bởi mp(MNP).',
  },
  {
    label: 'Mẫu 2: Hình chóp đáy bình hành',
    prompt:
      'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành tâm O. Gọi M là trung điểm SA, N là trung điểm SB. Tìm giao tuyến của mp(OMN) và mp(SCD).',
  },
  {
    label: 'Mẫu 3: Hình hộp chữ nhật',
    prompt:
      'Cho hình hộp ABCD.A\'B\'C\'D\'. Gọi M là trung điểm AB, N là trung điểm BC. Xác định mặt phẳng cắt (MNB\').',
  },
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

function loadInitialDrawDoc(): GeometryDoc {
  try {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash;
      if (hash.startsWith('#math3d=')) {
        const encoded = decodeURIComponent(hash.slice('#math3d='.length));
        const json = decodeURIComponent(escape(atob(encoded)));
        const parsed = JSON.parse(json) as GeometryDoc;
        if (parsed && Array.isArray(parsed.points) && Array.isArray(parsed.edges)) {
          return parsed;
        }
      }
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as GeometryDoc;
        if (parsed && Array.isArray(parsed.points) && Array.isArray(parsed.edges)) {
          return parsed;
        }
      }
    }
  } catch {
    // Fallback cleanly to default preset
  }
  return createPresetGeometryDoc('tetrahedron');
}

export const MathIntersection3D: React.FC = () => {
  // Primary mode switch: 'draw' (Vẽ tay), 'ai_parse' (AI vẽ), 'menelaus' (Manelau 3D<->2D), 'bank' (Kho đề SGK), 'surfaces' (5 Mặt cong)
  const [subMode, setSubMode] = useState<'draw' | 'ai_parse' | 'menelaus' | 'bank' | 'surfaces'>('draw');

  // =========================================================================
  // CHẾ ĐỘ KHO ĐỀ SGK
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
  // CHẾ ĐỘ VẼ TAY & MANELAU (3D <-> 2D)
  // =========================================================================
  const [docHistory, setDocHistory] = useState<{ history: GeometryDoc[]; index: number }>(() => ({
    history: [loadInitialDrawDoc()],
    index: 0,
  }));
  const drawDoc = docHistory.history[docHistory.index];
  const canUndo = docHistory.index > 0;
  const canRedo = docHistory.index < docHistory.history.length - 1;
  const [toolbarOpen, setToolbarOpen] = useState<boolean>(false);
  const toolbarTouchStartXRef = useRef<number | null>(null);
  const [activeTool, setActiveTool] = useState<DrawTool>('smart');
  const [workPlane, setWorkPlane] = useState<WorkPlaneKind>('oxz');
  const [workElevation, setWorkElevation] = useState<number>(0);
  const [selectedVertexIds, setSelectedVertexIds] = useState<string[]>([]);
  const [paintColor, setPaintColor] = useState<string>('#EF4444');
  const [renamingVertexId, setRenamingVertexId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState<string>('');
  const [showDrawGuide, setShowDrawGuide] = useState<boolean>(true);
  const [menelausTri, setMenelausTri] = useState<[string, string, string]>(['A', 'B', 'C']);
  const [alignPlane, setAlignPlane] = useState<{ normal: V3; nonce: number } | null>(null);

  // Inputs
  const [coordLabel, setCoordLabel] = useState<string>('Q');
  const [coordX, setCoordX] = useState<number>(1);
  const [coordY, setCoordY] = useState<number>(1.5);
  const [coordZ, setCoordZ] = useState<number>(0.5);
  const [drawInputText, setDrawInputText] = useState<string>(
    'P(0; 1.5; 1), E là trung điểm BC, (P): x + y - z - 1 = 0'
  );
  const [drawNotice, setDrawNotice] = useState<string>(
    'Chạm lưới đặt điểm • Kéo đỉnh di chuyển • Chọn 2 điểm vẽ cạnh • Chọn 3 điểm vẽ mặt.'
  );

  // Persist drawDoc to localStorage automatically
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(drawDoc));
    } catch {
      // ignore storage quota
    }
  }, [drawDoc]);

  const commitDrawDoc = useCallback((updater: (prev: GeometryDoc) => GeometryDoc) => {
    setDocHistory((prevState) => {
      const current = prevState.history[prevState.index];
      const next = updater(current);
      const sliced = prevState.history.slice(0, prevState.index + 1);
      const nextHistory = [...sliced, next].slice(-50);
      return { history: nextHistory, index: nextHistory.length - 1 };
    });
  }, []);

  const handleUndo = useCallback(() => {
    setDocHistory((prevState) => {
      if (prevState.index <= 0) return prevState;
      return { ...prevState, index: prevState.index - 1 };
    });
    setSelectedVertexIds([]);
    sound.playClick();
    setDrawNotice('Đã hoàn tác (Undo).');
  }, []);

  const handleRedo = useCallback(() => {
    setDocHistory((prevState) => {
      if (prevState.index >= prevState.history.length - 1) return prevState;
      return { ...prevState, index: prevState.index + 1 };
    });
    setSelectedVertexIds([]);
    sound.playClick();
    setDrawNotice('Đã làm lại (Redo).');
  }, []);

  const handleResetDrawing = useCallback(() => {
    commitDrawDoc(() => createPresetGeometryDoc('empty'));
    setSelectedVertexIds([]);
    setResetSignal((n) => n + 1);
    sound.playReset();
    setDrawNotice('Đã xóa hết hình vẽ và đặt lại góc nhìn.');
  }, [commitDrawDoc]);

  useEffect(() => {
    if (subMode !== 'draw' && subMode !== 'menelaus') setSelectedVertexIds([]);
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
      setDrawNotice(`Đã đặt điểm ${placedId}(${coords[0]}; ${coords[1]}; ${coords[2]}).`);
    },
    [commitDrawDoc]
  );

  const handleMoveStart = useCallback(() => {
    setDocHistory((prevState) => {
      const current = prevState.history[prevState.index];
      const snapshot: GeometryDoc = {
        ...current,
        points: current.points.map((p) => ({
          ...p,
          def: p.def.k === 'free' ? { k: 'free', p: [...p.def.p] as V3 } : p.def,
        })),
      };
      const sliced = prevState.history.slice(0, prevState.index + 1);
      const nextHistory = [...sliced, snapshot].slice(-50);
      return { history: nextHistory, index: nextHistory.length - 1 };
    });
  }, []);

  const handleMoveFreePoint = useCallback((id: string, coords: V3) => {
    setDocHistory((prevState) => {
      const current = prevState.history[prevState.index];
      const updated: GeometryDoc = {
        ...current,
        points: current.points.map((pt) =>
          pt.id === id && pt.def.k === 'free' ? { ...pt, def: { k: 'free', p: coords } } : pt
        ),
      };
      const nextHistory = [...prevState.history];
      nextHistory[prevState.index] = updated;
      return { ...prevState, history: nextHistory };
    });
  }, []);

  const handleSelectVertex = useCallback(
    (id: string) => {
      if (activeTool === 'drop_perp') {
        setSelectedVertexIds([id]);
        sound.playClick();
        setDrawNotice(`Đã chọn ${id}. Nhấp vào cạnh để hạ đường vuông góc ⊥.`);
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
          setSubMode('menelaus');
          sound.playSuccess();
          setDrawNotice(`Đã chiếu phẳng mặt (${next.join('')}) sang 2D Menelaus.`);
          return [];
        });
        return;
      }

      if (activeTool === 'add_plane') {
        setSelectedVertexIds((prev) => {
          if (prev.includes(id)) return prev.filter((x) => x !== id);
          const next = [...prev, id];
          if (next.length < 3) {
            setDrawNotice(`Vẽ mặt: đã chọn ${next.join(', ')} (${next.length}/3 đỉnh).`);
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
            filledFaces: [
              ...(doc.filledFaces ?? []).filter((f) => f.id !== `face-${p1}${p2}${p3}`),
              { id: `face-${p1}${p2}${p3}`, vertices: [p1, p2, p3], color: '#F97316', opacity: 0.24 },
            ],
          }));
          sound.playSuccess();
          setDrawNotice(`Đã dựng mặt (${p1}${p2}${p3}).`);
          return [];
        });
        return;
      }

      // Connect two vertices ('smart' or 'add_edge')
      setSelectedVertexIds((prev) => {
        if (prev.length === 0) {
          setDrawNotice(`Đang chọn ${id} — chọn điểm thứ 2 để vẽ cạnh.`);
          return [id];
        }
        const first = prev[0];
        if (first === id) return [];
        commitDrawDoc((doc) => {
          if (edgeExists(doc.edges, first, id)) return doc;
          return { ...doc, edges: [...doc.edges, { a: first, b: id }] };
        });
        sound.playSuccess();
        setDrawNotice(`Đã nối cạnh ${first}${id}.`);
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
      setDrawNotice(`Đã thêm điểm ${newId} trên cạnh ${a}${b}.`);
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
          nextFaces = currentFaces.filter((_, i) => i !== existsIdx);
        } else if (existsIdx >= 0) {
          nextFaces = currentFaces.map((f, i) => (i === existsIdx ? { ...f, color: paintColor } : f));
        } else {
          nextFaces = [
            ...currentFaces,
            { id: `face-${sortedKey}`, vertices: target.vertices, color: paintColor, opacity: 0.25 },
          ];
        }
        return { ...prev, filledFaces: nextFaces };
      });
      sound.playClick();
      setDrawNotice(
        target.kind === 'face'
          ? `Đã tô mặt (${target.vertices.join('')}).`
          : target.kind === 'edge'
            ? `Đã tô màu cạnh ${target.a}${target.b}.`
            : `Đã tô màu đỉnh ${target.id}.`
      );
    },
    [commitDrawDoc, paintColor]
  );

  const handleDeleteTarget = useCallback(
    (
      target:
        | { kind: 'vertex'; id: string }
        | { kind: 'edge'; a: string; b: string }
        | { kind: 'face'; vertices: string[] }
    ) => {
      if (target.kind === 'vertex') {
        const removedIds = new Set<string>([target.id]);
        commitDrawDoc((prev) => {
          // Cascade removal to derived points that depend on removed vertices
          let changed = true;
          while (changed) {
            changed = false;
            for (const pt of prev.points) {
              if (removedIds.has(pt.id)) continue;
              const d = pt.def;
              const depends =
                (d.k === 'mid' && (removedIds.has(d.a) || removedIds.has(d.b))) ||
                (d.k === 'ratio' && (removedIds.has(d.a) || removedIds.has(d.b))) ||
                (d.k === 'centroid' && d.of.some((id) => removedIds.has(id))) ||
                (d.k === 'perpFoot' && (removedIds.has(d.p) || removedIds.has(d.a) || removedIds.has(d.b))) ||
                (d.k === 'linePlane' && (removedIds.has(d.a) || removedIds.has(d.b)));
              if (depends) {
                removedIds.add(pt.id);
                changed = true;
              }
            }
          }
          return {
            ...prev,
            points: prev.points.filter((pt) => !removedIds.has(pt.id)),
            edges: prev.edges.filter((e) => !removedIds.has(e.a) && !removedIds.has(e.b)),
            planes: prev.planes.filter((pl) =>
              'through' in pl ? !pl.through.some((id) => removedIds.has(id)) : true
            ),
            filledFaces: (prev.filledFaces ?? []).filter((f) => !f.vertices.some((id) => removedIds.has(id))),
            rightAngles: (prev.rightAngles ?? []).filter(
              (r) => !removedIds.has(r.vertex) && !removedIds.has(r.a) && !removedIds.has(r.b)
            ),
            highlightLines: (prev.highlightLines ?? []).filter(
              ([a, b]) => !removedIds.has(a) && !removedIds.has(b)
            ),
          };
        });
        setSelectedVertexIds((sel) => sel.filter((id) => id !== target.id));
        sound.playClick();
        setDrawNotice(`Đã xóa đỉnh ${target.id} và các đối tượng liên quan.`);
        return;
      }

      if (target.kind === 'edge') {
        commitDrawDoc((prev) => ({
          ...prev,
          edges: prev.edges.filter(
            (e) => !((e.a === target.a && e.b === target.b) || (e.a === target.b && e.b === target.a))
          ),
        }));
        sound.playClick();
        setDrawNotice(`Đã xóa cạnh ${target.a}${target.b}.`);
        return;
      }

      const sortedKey = [...target.vertices].sort().join('-');
      commitDrawDoc((prev) => ({
        ...prev,
        filledFaces: (prev.filledFaces ?? []).filter((f) => [...f.vertices].sort().join('-') !== sortedKey),
      }));
      sound.playClick();
      setDrawNotice(`Đã bỏ tô mặt (${target.vertices.join('')}).`);
    },
    [commitDrawDoc]
  );

  // Keyboard shortcuts: Ctrl+Z / Y / S, T (toggle right toolbar), Escape, Delete/Backspace
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key.toLowerCase() === 't' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setToolbarOpen((v) => !v);
        return;
      }

      if (e.key === 'Escape') {
        setToolbarOpen(false);
        setSelectedVertexIds([]);
        setActiveTool('smart');
        return;
      }

      if (subMode !== 'draw' && subMode !== 'menelaus') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(drawDoc));
          sound.playSuccess();
          setDrawNotice('Đã lưu hình vẽ vào localStorage (Ctrl+S).');
        } catch {
          // ignore
        }
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedVertexIds.length === 1) {
        e.preventDefault();
        handleDeleteTarget({ kind: 'vertex', id: selectedVertexIds[0] });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [subMode, handleUndo, handleRedo, handleDeleteTarget, drawDoc, selectedVertexIds]);

  const handleStartRenameVertex = useCallback(
    (id: string) => {
      if (subMode !== 'draw' && subMode !== 'menelaus') return;
      const pt = drawDoc.points.find((p) => p.id === id);
      setRenamingVertexId(id);
      setRenameDraft(pt?.label || id);
      sound.playClick();
    },
    [drawDoc.points, subMode]
  );

  const handleConfirmRenameVertex = useCallback(() => {
    if (!renamingVertexId) return;
    const oldId = renamingVertexId;
    const trimmed = renameDraft.trim().slice(0, 8);
    setRenamingVertexId(null);
    if (!trimmed) return;

    const collision = drawDoc.points.some((p) => p.id !== oldId && p.id === trimmed);
    const nextId = collision ? oldId : trimmed;
    const swap = (v: string) => (v === oldId ? nextId : v);

    commitDrawDoc((prev) => ({
      ...prev,
      points: prev.points.map((pt) => {
        const d = pt.def;
        const nextDef =
          d.k === 'mid'
            ? { ...d, a: swap(d.a), b: swap(d.b) }
            : d.k === 'ratio'
              ? { ...d, a: swap(d.a), b: swap(d.b) }
              : d.k === 'centroid'
                ? { ...d, of: d.of.map(swap) }
                : d.k === 'perpFoot'
                  ? { ...d, p: swap(d.p), a: swap(d.a), b: swap(d.b) }
                  : d.k === 'linePlane'
                    ? { ...d, a: swap(d.a), b: swap(d.b) }
                    : d;
        return pt.id === oldId
          ? { ...pt, id: nextId, label: trimmed, def: nextDef }
          : { ...pt, def: nextDef };
      }),
      edges: prev.edges.map((e) => ({ ...e, a: swap(e.a), b: swap(e.b) })),
      planes: prev.planes.map((pl) =>
        'through' in pl ? { ...pl, through: pl.through.map(swap) as [string, string, string] } : pl
      ),
      filledFaces: prev.filledFaces?.map((f) => ({ ...f, vertices: f.vertices.map(swap) })),
      rightAngles: prev.rightAngles?.map((r) => ({
        vertex: swap(r.vertex),
        a: swap(r.a),
        b: swap(r.b),
      })),
      highlightLines: prev.highlightLines?.map(([a, b]) => [swap(a), swap(b)] as [string, string]),
      arrows: prev.arrows?.map((ar) =>
        typeof ar.from === 'string' ? { ...ar, from: swap(ar.from) } : ar
      ),
    }));

    if (nextId !== oldId) {
      setSelectedVertexIds((sel) => sel.map(swap));
      setMenelausTri((tri) => tri.map(swap) as [string, string, string]);
    }
    sound.playSuccess();
    setDrawNotice(`Đã đổi tên đỉnh ${oldId} → ${trimmed}.`);
  }, [commitDrawDoc, drawDoc.points, renameDraft, renamingVertexId]);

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
        setDrawNotice(`Đỉnh ${pointId} đã nằm trên ${a}${b}. Chọn đỉnh khác.`);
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
          if (u !== w && !edgeExists(nextEdges, u, w)) nextEdges.push({ a: u, b: w });
        }
        if (closed && strokeIds.length >= 3) {
          const first = strokeIds[0];
          const last = strokeIds[strokeIds.length - 1];
          if (first !== last && !edgeExists(nextEdges, last, first)) nextEdges.push({ a: last, b: first });
        }
        return { ...prev, points: nextPoints, edges: nextEdges };
      });
      sound.playSuccess();
      setDrawNotice(closed ? `Đã nhận diện hình khép kín (${vertices.length} đỉnh).` : `Đã dựng nét vẽ tay (${vertices.length - 1} đoạn).`);
    },
    [commitDrawDoc]
  );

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
        nextPoints.push({ id: apexId, label: apexId, def: { k: 'free', p: apexCoord }, role: 'Đỉnh chóp 3D' });
        for (const bp of basePts) {
          if (!edgeExists(nextEdges, apexId, bp.id)) nextEdges.push({ a: apexId, b: bp.id });
        }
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
    setDrawNotice(kind === 'pyramid' ? 'Đã nâng thành Hình Chóp 3D.' : 'Đã nâng thành Lăng Trụ 3D.');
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
    setDrawNotice(`Đã đặt ${cleanId}(${coords[0]}; ${coords[1]}; ${coords[2]}).`);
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
      setDrawNotice('Cần ít nhất 4 điểm không đồng phẳng để tạo khung khối.');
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

  // Save / Capture PNG / Share Link
  const handleSaveLocal = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(drawDoc));
      sound.playSuccess();
      setDrawNotice('Đã lưu hình vẽ hiện tại vào localStorage.');
    } catch {
      setDrawNotice('Không thể lưu vào trình duyệt lúc này.');
    }
  };

  const handleShareLink = async () => {
    try {
      const payload = JSON.stringify(drawDoc);
      const b64 = btoa(unescape(encodeURIComponent(payload)));
      const url = `${window.location.origin}${window.location.pathname}#math3d=${encodeURIComponent(b64)}`;
      window.history.replaceState(null, '', `#math3d=${encodeURIComponent(b64)}`);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      sound.playSuccess();
      setDrawNotice('Đã tạo và sao chép liên kết chia sẻ hình 3D!');
    } catch {
      setDrawNotice('Đã gắn liên kết chia sẻ trên thanh địa chỉ.');
    }
  };

  // =========================================================================
  // CHẾ ĐỘ AI VẼ + TIMEOUT 10s FALLBACK -> VẼ TAY + COOLDOWN 60s
  // =========================================================================
  const [userInputText, setUserInputText] = useState<string>(
    'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành tâm O. Gọi M là trung điểm cạnh SA, N là trung điểm cạnh SB. Tìm giao tuyến của mp(SAB) và mp(SCD), và giao tuyến của mp(OMN) với mp(SCD).'
  );
  const [answeredClarifications, setAnsweredClarifications] = useState<Record<string, string>>({});
  const [aiParseResult, setAiParseResult] = useState<ParseResult>(() => parseGeometryText(userInputText));
  const [isAiAnalyzing, setIsAiAnalyzing] = useState<boolean>(false);
  const [aiFallbackBanner, setAiFallbackBanner] = useState<string | null>(null);
  const [aiInputHint, setAiInputHint] = useState<string | null>(null);
  const [aiCooldownSec, setAiCooldownSec] = useState<number>(0);

  useEffect(() => {
    if (aiCooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setAiCooldownSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [aiCooldownSec]);

  const triggerAiFallback = useCallback((reasonMsg?: string) => {
    setIsAiAnalyzing(false);
    setAiCooldownSec(60);
    setSubMode('draw'); // Automatically switch to Vẽ tay WITHOUT losing drawDoc
    setAiFallbackBanner(
      reasonMsg ||
        'Trợ lý AI đã hết thời gian chờ (10 giây) — hệ thống tự động chuyển sang Vẽ tay và giữ nguyên toàn bộ hình bạn đang dựng. Hãy chọn 1 đề mẫu gợi ý hoặc thử lại AI sau 60 giây.'
    );
    setDrawNotice('Đã chuyển sang Vẽ tay và bảo toàn hình vẽ hiện tại.');
  }, []);

  const handleRunAiParse = (
    clarificationsOverride?: Record<string, string>,
    simulateTimeout = false,
    promptOverride?: string
  ) => {
    if (aiCooldownSec > 0 && !simulateTimeout) return;
    setAiFallbackBanner(null);
    setAiInputHint(null);

    const activePrompt = promptOverride ?? userInputText;
    const trimmed = activePrompt.trim();

    if (simulateTimeout) {
      setIsAiAnalyzing(true);
      window.setTimeout(() => {
        triggerAiFallback();
      }, 10000);
      return;
    }

    // FIX (Lỗi 1): Short input shows an inline friendly hint without locking AI for 60s or kicking the user out
    if (trimmed.length < 5) {
      setAiInputHint(
        trimmed.length === 0
          ? 'Hãy nhập đề bài hình học trước khi phân tích (VD: Cho tứ diện ABCD có M là trung điểm AB).'
          : `Đang nhận nội dung "${trimmed}" — hãy nhập mô tả rõ hơn (VD: Cho tứ diện ABCD có M là trung điểm AB) rồi bấm AI phân tích.`
      );
      sound.playClick();
      return;
    }

    // 10s timeout guard wrapping live parse
    setIsAiAnalyzing(true);
    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        triggerAiFallback();
      }
    }, 10000);

    try {
      const result = parseGeometryText(activePrompt, clarificationsOverride ?? answeredClarifications);
      if (!settled) {
        settled = true;
        window.clearTimeout(timeoutId);
        setAiParseResult(result);
        setIsAiAnalyzing(false);
        setAiInputHint(null);
        sound.playSuccess();
        setDrawNotice('AI đã phân tích xong và dựng hình 3D.');
      }
    } catch {
      if (!settled) {
        settled = true;
        window.clearTimeout(timeoutId);
        triggerAiFallback();
      }
    }
  };

  // =========================================================================
  // CHẾ ĐỘ 5 MẶT CONG
  // =========================================================================
  const [surface1Type, setSurface1Type] = useState<SurfaceType>('plane');
  const [surface2Type, setSurface2Type] = useState<SurfaceType>('sphere');
  const [plane1, setPlane1] = useState<PlaneParams>({ a: 1, b: 1, c: 1, d: 0 });
  const [sphere1, setSphere1] = useState<SphereParams>({ cx: 0, cy: 0, cz: 0, r: 2 });
  const [cone1] = useState<ConeParams>({ a: 1, b: 1, c: 1 });
  const [cylinder1] = useState<CylinderParams>({ a: 1, b: 1, r: 1.5 });
  const [plane2, setPlane2] = useState<PlaneParams>({ a: 1, b: -1, c: 0, d: 0 });
  const [sphere2, setSphere2] = useState<SphereParams>({ cx: 0, cy: 0, cz: 0, r: 2 });

  // Viewport Shared Controls (autoRotate defaults TRUE at 15 deg/s!)
  const [isChecklistOpen, setIsChecklistOpen] = useState<boolean>(false);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [showCoordinates, setShowCoordinates] = useState<boolean>(false);
  const [showLengths, setShowLengths] = useState<boolean>(false);
  const [hiddenLineDepth, setHiddenLineDepth] = useState<boolean>(true);
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [captureSignal, setCaptureSignal] = useState<number>(0);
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
    if (subMode === 'draw' || subMode === 'menelaus') return drawDoc;
    if (subMode === 'ai_parse') return aiParseResult.geometryDoc;
    return null;
  }, [subMode, bankDoc, drawDoc, aiParseResult]);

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
    const baseDoc = subMode === 'draw' || subMode === 'menelaus' ? drawDoc : activeDoc || drawDoc;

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
        role: `Trên ${aId}${bId}`,
        color: '#EA580C',
      });
      upsertPt({
        id: nId,
        label: 'N',
        def: { k: 'ratio', a: aId, b: cId, ratioK: kAC },
        role: `Trên ${aId}${cId}`,
        color: '#EA580C',
      });
      upsertPt({
        id: pId,
        label: 'I',
        def: {
          k: 'free',
          p: [Number(res.p3d![0].toFixed(2)), Number(res.p3d![1].toFixed(2)), Number(res.p3d![2].toFixed(2))],
        },
        role: `I = MN ∩ ${bId}${cId}`,
        color: '#EF4444',
      });

      const updatedEdges = edges.map((e) =>
        (e.a === bId && e.b === cId) || (e.a === cId && e.b === bId) ? { ...e, extended: true } : e
      );
      if (!edgeExists(updatedEdges, mId, pId)) updatedEdges.push({ a: mId, b: pId, color: '#EF4444' });
      if (!edgeExists(updatedEdges, bId, pId)) updatedEdges.push({ a: bId, b: pId, role: 'aux', color: '#64748B' });

      const filteredInter = inters.filter((it) => it.id !== pId);
      filteredInter.push({ id: pId, label: `I = MN ∩ ${bId}${cId}`, coords: res.p3d! });

      return { ...baseDoc, points: pts, edges: updatedEdges, intersections: filteredInter };
    });

    sound.playSuccess();
    setDrawNotice(`Đã đẩy cát tuyến MN và giao điểm I = MN ∩ ${bId}${cId} vào hình 3D.`);
  };

  const handleCaptureSnapshot = (dataUrl: string) => {
    try {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'eduverse-hinh-3d.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      sound.playSuccess();
      setDrawNotice('Đã chụp và tải ảnh PNG mô hình 3D.');
    } catch {
      setDrawNotice('Không thể tạo file ảnh tải xuống.');
    }
  };

  const viewportBadge = useMemo(() => {
    if (subMode === 'bank') {
      return {
        title: activeProblem.intersectionElements.description,
        sub: activeProblem.title,
      };
    }
    if (subMode === 'draw' || subMode === 'menelaus') {
      return {
        title: `Không gian 3D (${resolvedDrawDoc.points.length} đỉnh • ${resolvedDrawDoc.edges.length} cạnh)`,
        sub: drawNotice,
      };
    }
    if (subMode === 'ai_parse') {
      return {
        title: aiParseResult.solidTypeNameVi,
        sub: `${aiParseResult.geometryDoc.points.length} điểm & ${aiParseResult.geometryDoc.edges.length} cạnh`,
      };
    }
    return {
      title: calculationResult.typeNameVi,
      sub: calculationResult.equationText,
    };
  }, [subMode, activeProblem, resolvedDrawDoc, drawNotice, aiParseResult, calculationResult]);

  return (
    <div className="flex flex-col gap-4 w-full bg-white text-slate-900 p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-sm">
      {/* Header Clean Flat White */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] border border-slate-200 flex items-center justify-center text-xl">
            📐
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Hình Học Không Gian 3D — Vẽ Tay, AI & Menelaus
            </h2>
            <p className="text-xs text-slate-600">
              Chuẩn bảng sáng: Điểm đỏ #EF4444, cạnh #1E293B, tự xoay 15°/s, hỗ trợ cảm ứng & tự nhận diện ⊥ / trung trực.
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsChecklistOpen(true)}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#F1F5F9] hover:bg-slate-200 text-slate-800 border border-slate-300 transition flex items-center gap-1.5 w-fit"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-orange-500" />
          <span>Checklist 35 Tiêu Chí</span>
        </button>
      </div>

      {/* 2-ROW TOOLBAR (#F1F5F9 background, Orange active, Neutral Gray normal) */}
      <div className="bg-[#F1F5F9] border border-slate-200 rounded-2xl p-2.5 flex flex-col gap-2">
        {/* ROW 1: Mode Switch + Save/Capture/Share */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'draw' as const, label: 'Vẽ tay', icon: <Pencil className="w-3.5 h-3.5" /> },
              { id: 'ai_parse' as const, label: 'AI vẽ', icon: <Sparkles className="w-3.5 h-3.5" /> },
              { id: 'menelaus' as const, label: 'Manelau (2D)', icon: <Triangle className="w-3.5 h-3.5" /> },
              { id: 'bank' as const, label: 'Kho đề SGK', icon: <BookOpen className="w-3.5 h-3.5" /> },
              { id: 'surfaces' as const, label: '5 Mặt cong', icon: <Layers className="w-3.5 h-3.5" /> },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  sound.playClick();
                  setSubMode(m.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                  subMode === m.id
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          {/* Persistence & Export Actions */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={handleUndo}
              disabled={!canUndo}
              title="Hoàn tác (Ctrl+Z)"
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-700 disabled:opacity-40 flex items-center gap-1"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Undo</span>
            </button>
            <button
              onClick={handleRedo}
              disabled={!canRedo}
              title="Làm lại (Ctrl+Y)"
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-700 disabled:opacity-40 flex items-center gap-1"
            >
              <Redo2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Redo</span>
            </button>
            <button
              onClick={handleSaveLocal}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-800 flex items-center gap-1"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Lưu</span>
            </button>
            <button
              onClick={() => setCaptureSignal((n) => n + 1)}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-800 flex items-center gap-1"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Chụp</span>
            </button>
            <button
              onClick={handleShareLink}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-800 flex items-center gap-1"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Chia sẻ</span>
            </button>
          </div>
        </div>

        {/* ROW 2: Drawing Tools (Điểm, Cạnh, Mặt, Di chuyển + extras) & Viewport Controls */}
        <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-200 overflow-x-auto sm:overflow-visible flex-nowrap sm:flex-wrap">
          <div className="flex items-center gap-1 shrink-0 sm:shrink sm:flex-wrap">
            {[
              { id: 'add_point' as const, label: 'Điểm', icon: <Crosshair className="w-3 h-3" /> },
              { id: 'add_edge' as const, label: 'Cạnh', icon: <Plus className="w-3 h-3" /> },
              { id: 'add_plane' as const, label: 'Mặt', icon: <Layers className="w-3 h-3" /> },
              { id: 'move_point' as const, label: 'Di chuyển', icon: <Move className="w-3 h-3" /> },
              { id: 'delete' as const, label: 'Xóa', icon: <Trash2 className="w-3 h-3" /> },
              { id: 'smart' as const, label: 'Tự do', icon: <MousePointer className="w-3 h-3" /> },
              { id: 'freehand' as const, label: 'Vẽ nét', icon: <PenTool className="w-3 h-3" /> },
              { id: 'paint' as const, label: 'Tô màu', icon: <Palette className="w-3 h-3" /> },
              { id: 'extend' as const, label: 'Mở rộng', icon: <Maximize2 className="w-3 h-3" /> },
              { id: 'perp_bisector' as const, label: 'Trung trực', icon: <Ruler className="w-3 h-3" /> },
              { id: 'drop_perp' as const, label: 'Hạ ⊥', icon: <CornerDownRight className="w-3 h-3" /> },
            ].map((t) => {
              const isActive = (subMode === 'draw' || subMode === 'menelaus') && activeTool === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    sound.playClick();
                    if (subMode !== 'draw' && subMode !== 'menelaus') setSubMode('draw');
                    setActiveTool(t.id);
                    setSelectedVertexIds([]);
                  }}
                  className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition flex items-center gap-1 ${
                    isActive
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            <button
              onClick={() => setShowCoordinates((v) => !v)}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition ${
                showCoordinates ? 'bg-orange-500 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
              }`}
            >
              (x;y;z)
            </button>
            <button
              onClick={() => setShowLengths((v) => !v)}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition flex items-center gap-1 ${
                showLengths ? 'bg-orange-500 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
              }`}
            >
              <Ruler className="w-3 h-3" />
              <span>Độ dài</span>
            </button>
            <button
              onClick={() => setHiddenLineDepth((v) => !v)}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition flex items-center gap-1 ${
                hiddenLineDepth ? 'bg-orange-500 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>Nét khuất</span>
            </button>
            <button
              onClick={() => setAutoRotate((v) => !v)}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition flex items-center gap-1 ${
                autoRotate ? 'bg-orange-500 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
              }`}
            >
              <RotateCcw className="w-3 h-3" />
              <span>Xoay 15°/s</span>
            </button>
            <button
              onClick={() => {
                setResetSignal((n) => n + 1);
                sound.playReset();
              }}
              title="Đặt lại góc camera"
              className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-200 hover:bg-slate-300 text-slate-800"
            >
              Reset góc
            </button>
            <button
              onClick={handleResetDrawing}
              title="Xóa toàn bộ hình đang vẽ và đặt lại góc nhìn"
              className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-100 hover:bg-rose-200 text-rose-800"
            >
              Xóa hết
            </button>
          </div>
        </div>
      </div>

      {/* Paint Swatches when Paint Tool Active */}
      {activeTool === 'paint' && (subMode === 'draw' || subMode === 'menelaus') && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F1F5F9] border border-slate-200 w-fit">
          <span className="text-xs font-semibold text-slate-700">Chọn màu tô đỉnh / cạnh / mặt:</span>
          {PAINT_SWATCHES.map((sw) => (
            <button
              key={sw.hex}
              onClick={() => setPaintColor(sw.hex)}
              title={sw.name}
              className={`w-5 h-5 rounded-full border-2 transition ${
                paintColor === sw.hex ? 'border-orange-500 scale-125' : 'border-slate-300'
              }`}
              style={{ backgroundColor: sw.hex }}
            />
          ))}
        </div>
      )}

      {/* AI Timeout Friendly Fallback Banner (never uses "lỗi") */}
      {aiFallbackBanner && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-col gap-2.5">
          <div className="flex items-start gap-2 text-xs text-amber-900 font-medium">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{aiFallbackBanner}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {AI_FALLBACK_SAMPLES.map((sp) => (
              <button
                key={sp.label}
                onClick={() => {
                  setUserInputText(sp.prompt);
                  const res = parseGeometryText(sp.prompt);
                  setAiParseResult(res);
                  commitDrawDoc(() => res.geometryDoc);
                  setAiFallbackBanner(null);
                  sound.playSuccess();
                  setDrawNotice(`Đã dựng nhanh ${sp.label}.`);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-amber-300 text-slate-800 hover:bg-amber-100"
              >
                {sp.label}
              </button>
            ))}
            <button
              disabled={aiCooldownSec > 0}
              onClick={() => handleRunAiParse()}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-orange-500 text-white disabled:bg-slate-300 disabled:text-slate-600 ml-auto"
            >
              {aiCooldownSec > 0 ? `Thử lại AI (${aiCooldownSec}s)` : 'Thử lại AI'}
            </button>
          </div>
        </div>
      )}

      {/* Bank Category Pills */}
      {subMode === 'bank' && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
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
              className={`px-3 py-1.5 rounded-xl font-semibold shrink-0 transition ${
                selectedCategory === cat.id
                  ? 'bg-orange-500 text-white'
                  : 'bg-[#F1F5F9] text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      )}

      {/* MAIN RESPONSIVE WORKSPACE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {subMode === 'bank' && (
            <div className="flex flex-col gap-2 max-h-[540px] overflow-y-auto pr-1">
              {filteredProblems.map((problem) => {
                const isSelected = problem.id === selectedProblemId;
                return (
                  <div
                    key={problem.id}
                    onClick={() => {
                      sound.playClick();
                      setSelectedProblemId(problem.id);
                    }}
                    className={`p-3.5 rounded-2xl border transition cursor-pointer flex flex-col gap-1 ${
                      isSelected
                        ? 'bg-orange-50 border-orange-400 shadow-sm'
                        : 'bg-[#F8FAFC] border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-[10px] font-bold text-orange-600 uppercase">{problem.groupNameVi}</span>
                    <h4 className="text-xs font-bold text-slate-900">{problem.title}</h4>
                    <p className="text-[11px] text-slate-600 line-clamp-2">{problem.description}</p>
                  </div>
                );
              })}
            </div>
          )}

          {subMode === 'menelaus' && menelausData && (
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
            />
          )}

          {(subMode === 'draw' || subMode === 'menelaus') && (
            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 uppercase">Mẫu Hình & Mở Rộng</span>
                <span className="text-[10px] text-slate-500 font-mono">Tự lưu localStorage</span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'tetrahedron' as const, label: 'Tứ diện' },
                  { id: 'pyramid' as const, label: 'Chóp' },
                  { id: 'prism' as const, label: 'Lăng trụ' },
                  { id: 'box' as const, label: 'Hình hộp' },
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
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-800"
                  >
                    {pr.label}
                  </button>
                ))}
                <button
                  onClick={() => handleExtrude3D('pyramid')}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-orange-500 text-white hover:bg-orange-600"
                >
                  + Nâng Chóp
                </button>
                <button
                  onClick={() => handleExtrude3D('prism')}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-700 text-white hover:bg-slate-800"
                >
                  + Nâng Lăng Trụ
                </button>
                <button
                  onClick={handleBuildConvexHullEdges}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-200 hover:bg-slate-300 text-slate-800 flex items-center gap-1"
                >
                  <Box className="w-3 h-3" />
                  Khung khối
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                <div className="flex gap-1">
                  {(['oxz', 'oxy', 'oyz'] as const).map((wp) => (
                    <button
                      key={wp}
                      onClick={() => setWorkPlane(wp)}
                      className={`flex-1 py-1 rounded-lg text-[11px] font-mono font-bold ${
                        workPlane === wp ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {wp.toUpperCase()}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-mono font-bold text-slate-700">h={workElevation.toFixed(1)}</span>
                  <input
                    type="range"
                    min={-2.5}
                    max={2.5}
                    step={0.5}
                    value={workElevation}
                    onChange={(e) => setWorkElevation(Number(e.target.value))}
                    className="w-full accent-orange-500 cursor-pointer"
                  />
                </div>
              </div>

              {/* Coordinates + Prompt Input */}
              <div className="pt-2 border-t border-slate-200 flex flex-col gap-2">
                <span className="text-[11px] font-bold text-slate-700">Nhập tọa độ P(x;y;z) hoặc lệnh vẽ:</span>
                <div className="grid grid-cols-5 gap-1.5">
                  <input
                    type="text"
                    value={coordLabel}
                    onChange={(e) => setCoordLabel(e.target.value)}
                    className="bg-white border border-slate-300 rounded-lg px-1.5 py-1 text-xs font-mono text-center font-bold text-slate-900"
                  />
                  <input
                    type="number"
                    step="0.5"
                    value={coordX}
                    onChange={(e) => setCoordX(Number(e.target.value))}
                    className="bg-white border border-slate-300 rounded-lg px-1 py-1 text-xs font-mono text-center text-slate-900"
                  />
                  <input
                    type="number"
                    step="0.5"
                    value={coordY}
                    onChange={(e) => setCoordY(Number(e.target.value))}
                    className="bg-white border border-slate-300 rounded-lg px-1 py-1 text-xs font-mono text-center text-slate-900"
                  />
                  <input
                    type="number"
                    step="0.5"
                    value={coordZ}
                    onChange={(e) => setCoordZ(Number(e.target.value))}
                    className="bg-white border border-slate-300 rounded-lg px-1 py-1 text-xs font-mono text-center text-slate-900"
                  />
                  <button
                    onClick={handleAddCoordVertex}
                    className="py-1 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold"
                  >
                    + Điểm
                  </button>
                </div>

                <textarea
                  rows={2}
                  value={drawInputText}
                  onChange={(e) => setDrawInputText(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl p-2 text-xs font-mono text-slate-900 resize-none"
                />
                <button
                  onClick={handleApplyDrawCommand}
                  className="w-full py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold"
                >
                  Tự vẽ theo nhập liệu
                </button>
              </div>
            </div>
          )}

          {subMode === 'ai_parse' && (
            <div className="flex flex-col gap-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleRunAiParse();
                }}
                className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900 uppercase">Nhập đề bài hình học</span>
                  <button
                    type="submit"
                    disabled={aiCooldownSec > 0 || isAiAnalyzing}
                    className="px-3.5 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 disabled:bg-slate-300 disabled:text-slate-600 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {aiCooldownSec > 0
                        ? `Thử lại AI (${aiCooldownSec}s)`
                        : isAiAnalyzing
                          ? 'Đang phân tích...'
                          : 'AI phân tích'}
                    </span>
                  </button>
                </div>

                <textarea
                  rows={4}
                  value={userInputText}
                  onChange={(e) => {
                    setUserInputText(e.target.value);
                    if (aiInputHint) setAiInputHint(null);
                  }}
                  placeholder="Gõ đề bài: tứ diện, hình chóp, lăng trụ, hình hộp..."
                  className="w-full bg-white border border-slate-300 rounded-xl p-2.5 text-xs text-slate-900 font-mono resize-none focus:border-orange-500 focus:outline-none"
                />

                {aiInputHint && (
                  <p className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                    {aiInputHint}
                  </p>
                )}

                {/* 3 Clickable Sample Prompts */}
                <div className="flex flex-wrap gap-1.5">
                  {AI_FALLBACK_SAMPLES.map((s) => (
                    <button
                      type="button"
                      key={s.label}
                      onClick={() => {
                        setUserInputText(s.prompt);
                        setAiInputHint(null);
                        handleRunAiParse(undefined, false, s.prompt);
                      }}
                      className="px-2 py-1 rounded-lg text-[11px] bg-slate-200 hover:bg-slate-300 text-slate-800 font-medium"
                    >
                      {s.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      triggerAiFallback(
                        'Đã đạt giới hạn chờ AI (10s) — hệ thống tự chuyển sang Vẽ tay và giữ nguyên hình vẽ hiện tại.'
                      )
                    }
                    className="px-2 py-1 rounded-lg text-[11px] bg-amber-100 hover:bg-amber-200 text-amber-900 font-medium ml-auto"
                    title="Kiểm tra cơ chế chuyển về Vẽ tay khi AI hết hạn 10s"
                  >
                    Test hết hạn 10s
                  </button>
                </div>
              </form>

              {/* AI Tóm tắt hiểu đề trước khi vẽ */}
              <div className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-slate-200 text-xs text-slate-800 space-y-1">
                <div className="font-bold text-orange-600 text-[11px] uppercase">AI hiểu đề (Tóm tắt trước khi vẽ):</div>
                {aiParseResult.understandingSummary.map((item, idx) => (
                  <p key={idx}>• {item}</p>
                ))}
              </div>

              {(aiParseResult.missingInfoQuestions.length > 0 || aiParseResult.ambiguities.length > 0) && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 space-y-2 text-xs">
                  <div className="font-bold text-amber-900">Làm rõ thêm thông tin:</div>
                  {aiParseResult.missingInfoQuestions.concat(aiParseResult.ambiguities).map((q) => (
                    <div key={q.id} className="space-y-1">
                      <p className="font-semibold text-slate-900">{q.question}</p>
                      {q.options.map((opt, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            const next = { ...answeredClarifications, [q.id]: opt };
                            setAnsweredClarifications(next);
                            handleRunAiParse(next);
                          }}
                          className={`block w-full p-1.5 rounded-lg text-left text-[11px] mb-1 ${
                            answeredClarifications[q.id] === opt
                              ? 'bg-orange-500 text-white font-semibold'
                              : 'bg-white border border-slate-200 text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {subMode === 'surfaces' && (
            <div className="flex flex-col gap-3">
              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 uppercase">Mặt Thứ Nhất</span>
                  <select
                    value={surface1Type}
                    onChange={(e) => setSurface1Type(e.target.value as SurfaceType)}
                    className="bg-white border border-slate-300 rounded-lg text-xs text-slate-900 px-2 py-1"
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
                        className="bg-white border border-slate-300 rounded-lg text-center text-xs font-mono py-1 text-slate-900"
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
                        className="bg-white border border-slate-300 rounded-lg text-center text-xs font-mono py-1 text-slate-900"
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 uppercase">Mặt Thứ Hai</span>
                  <select
                    value={surface2Type}
                    onChange={(e) => setSurface2Type(e.target.value as SurfaceType)}
                    className="bg-white border border-slate-300 rounded-lg text-xs text-slate-900 px-2 py-1"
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
                        className="bg-white border border-slate-300 rounded-lg text-center text-xs font-mono py-1 text-slate-900"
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
                        className="bg-white border border-slate-300 rounded-lg text-center text-xs font-mono py-1 text-slate-900"
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (8 cols): #F8FAFC IVORY 3D VIEWPORT */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="relative w-full h-[540px] rounded-2xl overflow-hidden border border-slate-300 bg-[#F8FAFC] shadow-sm">
            <GeometryStage
              doc={activeDoc}
              surfaces={surfacesPayload}
              autoRotate={autoRotate}
              showCoordinates={showCoordinates}
              showLengths={showLengths}
              hiddenLineDepth={hiddenLineDepth}
              activeTool={subMode === 'draw' || subMode === 'menelaus' ? activeTool : 'orbit'}
              workPlane={workPlane}
              workElevation={workElevation}
              selectedVertexIds={selectedVertexIds}
              resetSignal={resetSignal}
              captureSignal={captureSignal}
              alignPlane={alignPlane}
              onCaptureSnapshot={handleCaptureSnapshot}
              onPlacePoint={handlePlacePoint}
              onMoveStart={handleMoveStart}
              onMoveFreePoint={handleMoveFreePoint}
              onSelectVertex={handleSelectVertex}
              onClickEdge={handleClickEdge}
              onPaintTarget={handlePaintTarget}
              onDeleteTarget={handleDeleteTarget}
              onRenameVertex={handleStartRenameVertex}
              onToggleExtendEdge={handleToggleExtendEdge}
              onSelectFaceForMenelaus={(tri) => {
                setMenelausTri(tri);
                setSubMode('menelaus');
                sound.playSuccess();
                setDrawNotice(`Đã chiếu phẳng mặt (${tri.join('')}) sang 2D Menelaus.`);
              }}
              onBuildPerpBisector={handleBuildPerpBisector}
              onDropPerp={handleDropPerp}
              onCompleteFreehandStroke={handleCompleteFreehandStroke}
              onHoverInfo={setHoverInfo}
              onOpenToolbar={() => setToolbarOpen(true)}
              onCloseToolbar={() => setToolbarOpen(false)}
            />

            {/* Top-right Always-Visible Compact Menu Icon (40x40px, opens slide-in toolbar) */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setToolbarOpen((v) => !v);
              }}
              aria-label="Mở thanh công cụ nhanh"
              title="Công cụ vẽ nhanh (Chuột phải / phím T / giữ 0.5s)"
              className={`absolute top-3 right-3 z-20 w-10 h-10 rounded-full border shadow-sm flex items-center justify-center transition ${
                toolbarOpen
                  ? 'bg-[#FB923C] border-orange-500 text-white'
                  : 'bg-[#F1F5F9]/95 border-slate-300 text-slate-700 hover:bg-orange-100'
              }`}
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Hidden Slide-In Vertical Right Toolbar (60px wide, 80% height, 0.3s ease-out) */}
            <div
              role="toolbar"
              aria-label="Thanh công cụ vẽ nhanh 3D"
              aria-hidden={!toolbarOpen}
              onTouchStart={(e) => {
                toolbarTouchStartXRef.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                const startX = toolbarTouchStartXRef.current;
                const endX = e.changedTouches[0]?.clientX ?? null;
                toolbarTouchStartXRef.current = null;
                if (startX !== null && endX !== null && endX - startX > 35) {
                  setToolbarOpen(false);
                }
              }}
              className={`absolute right-2 top-1/2 -translate-y-1/2 z-30 w-[60px] h-[80%] max-h-[436px] rounded-2xl bg-[#F1F5F9]/95 border border-slate-300 shadow-lg flex flex-col items-center justify-between py-2 transition-transform duration-300 ease-out overflow-y-auto ${
                toolbarOpen ? 'translate-x-0 pointer-events-auto' : 'translate-x-[140%] pointer-events-none'
              }`}
            >
              {(
                [
                  {
                    id: 'draw_mode',
                    label: 'Vẽ tay',
                    active: subMode === 'draw' && activeTool === 'smart',
                    icon: <Pencil className="w-5 h-5" />,
                    onClick: () => {
                      setSubMode('draw');
                      setActiveTool('smart');
                      setSelectedVertexIds([]);
                    },
                  },
                  {
                    id: 'add_point',
                    label: 'Điểm',
                    active: subMode === 'draw' && activeTool === 'add_point',
                    icon: <Crosshair className="w-5 h-5" />,
                    onClick: () => {
                      setSubMode('draw');
                      setActiveTool('add_point');
                      setSelectedVertexIds([]);
                    },
                  },
                  {
                    id: 'add_edge',
                    label: 'Cạnh',
                    active: subMode === 'draw' && activeTool === 'add_edge',
                    icon: <Plus className="w-5 h-5" />,
                    onClick: () => {
                      setSubMode('draw');
                      setActiveTool('add_edge');
                      setSelectedVertexIds([]);
                    },
                  },
                  {
                    id: 'add_plane',
                    label: 'Mặt',
                    active: subMode === 'draw' && activeTool === 'add_plane',
                    icon: <Layers className="w-5 h-5" />,
                    onClick: () => {
                      setSubMode('draw');
                      setActiveTool('add_plane');
                      setSelectedVertexIds([]);
                    },
                  },
                  {
                    id: 'move_point',
                    label: 'Di chuyển',
                    active: subMode === 'draw' && activeTool === 'move_point',
                    icon: <Move className="w-5 h-5" />,
                    onClick: () => {
                      setSubMode('draw');
                      setActiveTool('move_point');
                      setSelectedVertexIds([]);
                    },
                  },
                  {
                    id: 'delete',
                    label: 'Xóa',
                    active: subMode === 'draw' && activeTool === 'delete',
                    icon: <Trash2 className="w-5 h-5" />,
                    onClick: () => {
                      setSubMode('draw');
                      setActiveTool('delete');
                      setSelectedVertexIds([]);
                    },
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-label={item.label}
                  onClick={() => {
                    sound.playClick();
                    item.onClick();
                  }}
                  className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition shadow-xs ${
                    item.active
                      ? 'bg-[#FB923C] text-white'
                      : 'bg-white text-slate-700 hover:bg-orange-100 border border-slate-200'
                  }`}
                >
                  {item.icon}
                </button>
              ))}

              <button
                type="button"
                title="Hoàn tác (Undo)"
                aria-label="Hoàn tác (Undo)"
                disabled={!canUndo}
                onClick={handleUndo}
                className="w-11 h-11 rounded-full bg-white text-slate-700 hover:bg-orange-100 border border-slate-200 disabled:opacity-40 flex items-center justify-center shrink-0 transition"
              >
                <Undo2 className="w-5 h-5" />
              </button>

              <button
                type="button"
                title="Xóa hết & Reset"
                aria-label="Xóa hết và đặt lại"
                onClick={() => {
                  handleResetDrawing();
                  setToolbarOpen(false);
                }}
                className="w-11 h-11 rounded-full bg-white text-rose-700 hover:bg-rose-100 border border-slate-200 flex items-center justify-center shrink-0 transition"
              >
                <RotateCcw className="w-5 h-5" />
              </button>

              <button
                type="button"
                title="Lưu hình"
                aria-label="Lưu hình"
                onClick={() => {
                  handleSaveLocal();
                  setToolbarOpen(false);
                }}
                className="w-11 h-11 rounded-full bg-white text-slate-700 hover:bg-orange-100 border border-slate-200 flex items-center justify-center shrink-0 transition"
              >
                <Save className="w-5 h-5" />
              </button>
            </div>

            {/* Top-left Clean Light Status */}
            <div className="absolute top-3 left-3 flex flex-col gap-1 pointer-events-none max-w-[70%]">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/95 text-slate-900 border border-slate-300 shadow-sm w-fit">
                {viewportBadge.title}
              </span>
              <span className="text-[11px] font-mono text-slate-700 bg-white/90 px-2.5 py-0.5 rounded-md border border-slate-200 truncate">
                {hoverInfo || viewportBadge.sub}
              </span>
            </div>

            {/* Inline Vertex Rename Overlay (double-click any vertex) */}
            {renamingVertexId && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleConfirmRenameVertex();
                }}
                className="absolute top-3 right-14 z-20 flex items-center gap-1.5 bg-white/95 border border-orange-400 rounded-xl px-2.5 py-1.5 shadow-md"
              >
                <span className="text-[11px] font-bold text-slate-700">Đổi tên {renamingVertexId} →</span>
                <input
                  autoFocus
                  value={renameDraft}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setRenamingVertexId(null);
                  }}
                  maxLength={8}
                  className="w-16 px-2 py-0.5 rounded-lg border border-slate-300 text-xs font-mono font-bold text-slate-900 bg-white focus:outline-none focus:border-orange-500"
                />
                <button
                  type="submit"
                  className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-orange-500 text-white hover:bg-orange-600"
                >
                  Lưu
                </button>
                <button
                  type="button"
                  onClick={() => setRenamingVertexId(null)}
                  className="px-1.5 py-0.5 rounded-lg text-[11px] font-semibold bg-slate-200 text-slate-700 hover:bg-slate-300"
                >
                  Hủy
                </button>
              </form>
            )}

            {/* First-time Draw Guide Tooltip */}
            {showDrawGuide && subMode === 'draw' && (
              <div className="hidden sm:flex absolute bottom-3 right-3 z-10 items-center gap-2 bg-white/95 border border-slate-200 rounded-xl px-3 py-1.5 shadow-sm text-[11px] text-slate-700">
                <span>👆 Click đặt điểm • 📏 Chọn 2 điểm vẽ cạnh • 🔷 Chọn 3 điểm vẽ mặt • ✋ Kéo di chuyển</span>
                <button
                  type="button"
                  onClick={() => setShowDrawGuide(false)}
                  aria-label="Đóng hướng dẫn"
                  className="text-slate-400 hover:text-slate-700 font-bold ml-1"
                >
                  ×
                </button>
              </div>
            )}

            {/* Bottom-left Compact Legend */}
            <div className="hidden sm:flex absolute bottom-3 left-3 items-center gap-3 bg-white/90 px-3 py-1 rounded-xl border border-slate-200 text-[11px] font-semibold text-slate-800 pointer-events-none">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444]"></span>Đỉnh (#EF4444)
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-0.5 bg-[#1E293B]"></span>Cạnh (#1E293B)
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-500"></span>Điểm dựng
              </span>
            </div>
          </div>

          {/* BELOW VIEWPORT */}
          {subMode === 'bank' && (
            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex flex-col gap-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-orange-500" />
                <span>Lời Giải Chi Tiết ({activeProblem.groupNameVi})</span>
              </h3>
              {activeProblem.steps.map((step, idx) => (
                <p key={idx} className="text-xs text-slate-700 font-mono">
                  <strong>{idx + 1}.</strong> {step}
                </p>
              ))}
              {activeProblem.tip && (
                <div className="p-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
                  <span>{activeProblem.tip}</span>
                </div>
              )}
            </div>
          )}

          {(subMode === 'draw' || subMode === 'menelaus') && (
            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 flex flex-col gap-2.5">
              {resolvedDrawDoc.autoSummary.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-700 uppercase mr-1">Tự nhận diện:</span>
                  {resolvedDrawDoc.autoSummary.map((item, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-lg text-[11px] font-mono bg-white text-slate-800 border border-slate-300 font-semibold"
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
                    className="flex items-center justify-between px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-mono"
                  >
                    <span className="truncate text-slate-900">
                      <strong className="text-[#EF4444]">{pt.label}</strong>{' '}
                      <span className="text-slate-600 text-[10px]">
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
                      className="text-slate-400 hover:text-red-500 ml-1"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {subMode === 'ai_parse' && (
            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-1.5">
              <h4 className="text-xs font-bold text-slate-900 uppercase">Các bước suy luận</h4>
              {aiParseResult.recommendedSteps.map((st, idx) => (
                <p key={idx} className="text-xs text-slate-700 font-mono">
                  <strong>{idx + 1}.</strong> {st}
                </p>
              ))}
            </div>
          )}

          {subMode === 'surfaces' && (
            <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-1.5">
              <h4 className="text-xs font-bold text-slate-900 uppercase">Lời giải mặt cong</h4>
              {calculationResult.steps.map((st, idx) => (
                <p key={idx} className="text-xs text-slate-700 font-mono">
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
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl bg-white border border-slate-300 p-6 shadow-2xl flex flex-col gap-4 text-slate-800"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-900">Checklist Chuẩn Module Toán Hình 3D (35/35)</h3>
                <button
                  onClick={() => setIsChecklistOpen(false)}
                  className="px-3 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-xs font-bold text-slate-800"
                >
                  Đóng
                </button>
              </div>
              <div className="space-y-1.5 text-xs">
                <p>☑ Giao diện: Nền trang #FFFFFF, canvas #F8FAFC, điểm #EF4444, cạnh #1E293B, chữ đen đậm rõ</p>
                <p>☑ Toolbar 2 hàng trên nền #F1F5F9, nút active cam, nút thường xám, không loè loẹt</p>
                <p>☑ AI vẽ: Ô nhập + "AI phân tích", tóm tắt hiểu đề, vẽ 4 loại hình (tứ diện, chóp, lăng trụ, hộp)</p>
                <p>☑ Vẽ tay: Điểm, Cạnh, Mặt, Di chuyển, Undo/Redo, Lưu (localStorage), Chụp PNG, Chia sẻ URL</p>
                <p>☑ Camera Manelau: Tự xoay 15°/s, xoay 360°, zoom 2–10, dblclick reset, polar 30°–150°, 2 ngón zoom</p>
                <p>☑ Fallback AI: Quá hạn 10s tự chuyển Vẽ tay, giữ hình, 3 đề mẫu, "Thử lại AI" disabled 60s, thông báo thân thiện</p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
