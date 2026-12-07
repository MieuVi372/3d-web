import React, { useEffect, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { GeometryDoc, resolveGeometryDoc } from '../../utils/geometryDoc';
import { V3, simplifyStroke3D } from '../../utils/geometryOps';
import { createEduRenderer, disposeHierarchy } from '../../utils/threeHelpers';
import { buildGeometryVisuals, EdgeKitHandle } from './edgeKit';

export type DrawTool =
  | 'smart'
  | 'orbit'
  | 'freehand'
  | 'paint'
  | 'extend'
  | 'add_point'
  | 'add_edge'
  | 'split_edge'
  | 'add_plane'
  | 'perp_bisector'
  | 'drop_perp'
  | 'menelaus'
  | 'delete'
  | 'move_point';

export type WorkPlaneKind = 'oxz' | 'oxy' | 'oyz';

export interface CurvedSurfacesPayload {
  surface1Type: 'plane' | 'sphere' | 'cone' | 'cylinder' | 'paraboloid';
  surface2Type: 'plane' | 'sphere' | 'cone' | 'cylinder' | 'paraboloid';
  plane1: { a: number; b: number; c: number; d: number };
  sphere1: { cx: number; cy: number; cz: number; r: number };
  cone1: { a: number; b: number; c: number };
  cylinder1: { a: number; b: number; r: number };
  plane2: { a: number; b: number; c: number; d: number };
  sphere2: { cx: number; cy: number; cz: number; r: number };
  resultType: string;
  resultDetails: {
    center?: [number, number, number];
    radius?: number;
    direction?: [number, number, number];
    pointOnLine?: [number, number, number];
  };
}

export interface GeometryStageProps {
  doc: GeometryDoc | null;
  surfaces?: CurvedSurfacesPayload | null;
  autoRotate: boolean;
  showCoordinates: boolean;
  showLengths?: boolean;
  hiddenLineDepth: boolean;
  activeTool: DrawTool;
  workPlane: WorkPlaneKind;
  workElevation: number;
  selectedVertexIds: string[];
  resetSignal?: number;
  captureSignal?: number;
  alignPlane?: { normal: V3; nonce: number } | null;
  onCaptureSnapshot?: (dataUrl: string) => void;
  onPlacePoint?: (coords: V3) => void;
  onMoveFreePoint?: (id: string, coords: V3) => void;
  /** Called once at the start of each vertex drag so the parent can snapshot Undo history */
  onMoveStart?: (id: string) => void;
  onSelectVertex?: (id: string) => void;
  onClickEdge?: (a: string, b: string, ratioT: number) => void;
  onPaintTarget?: (target: { kind: 'vertex'; id: string } | { kind: 'edge'; a: string; b: string } | { kind: 'face'; vertices: string[] }) => void;
  onDeleteTarget?: (target: { kind: 'vertex'; id: string } | { kind: 'edge'; a: string; b: string } | { kind: 'face'; vertices: string[] }) => void;
  onRenameVertex?: (id: string) => void;
  onToggleExtendEdge?: (a: string, b: string) => void;
  onSelectFaceForMenelaus?: (vertices: [string, string, string]) => void;
  onBuildPerpBisector?: (a: string, b: string, workPlane: WorkPlaneKind) => void;
  onDropPerp?: (pointId: string, a: string, b: string) => void;
  onCompleteFreehandStroke?: (vertices: V3[], closed: boolean) => void;
  onHoverInfo?: (info: string | null) => void;
  /** Opened via right-click (desktop) or 0.5s long-press (mobile) */
  onOpenToolbar?: () => void;
  /** Closed when clicking canvas outside the hidden toolbar */
  onCloseToolbar?: () => void;
}

function snapHalf(v: number): number {
  return Math.round(v * 2) / 2;
}

/**
 * Persistent single-mount Three.js Geometry Stage.
 * Never destroys/recreates WebGLRenderer when doc, tools, or parameters change;
 * orbits the camera cleanly and renders crisp 3D cylinder edges + interactive drawing aids.
 */
export const GeometryStage: React.FC<GeometryStageProps> = (props) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const contentGroupRef = useRef<THREE.Group | null>(null);
  const kitRef = useRef<EdgeKitHandle | null>(null);
  const gridHelperRef = useRef<THREE.GridHelper | null>(null);
  const snapRingRef = useRef<THREE.Mesh | null>(null);
  const previewLineRef = useRef<THREE.Mesh | null>(null);
  const camStateRef = useRef({ yaw: 0.45, pitch: 0.32, dist: 6.8 });
  const targetCamStateRef = useRef({ yaw: 0.45, pitch: 0.32, dist: 6.8 });
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const resolvedRef = useRef<ReturnType<typeof resolveGeometryDoc> | null>(null);

  const propsRef = useRef(props);
  useLayoutEffect(() => {
    propsRef.current = props;
  });

  // 1. Mount Three.js stage ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 700;
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8fafc);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 120);
    cameraRef.current = camera;

    const updateCam = () => {
      const { yaw, pitch, dist } = camStateRef.current;
      camera.position.set(
        dist * Math.sin(yaw) * Math.cos(pitch),
        dist * Math.sin(pitch),
        dist * Math.cos(yaw) * Math.cos(pitch)
      );
      camera.lookAt(0, 0, 0);
    };
    updateCam();

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(canvas);

    const renderer = createEduRenderer(canvas);
    renderer.setSize(width, height);
    rendererRef.current = renderer;

    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(6, 9, 5);
    scene.add(dirLight);
    const fillLight = new THREE.PointLight(0xe2e8f0, 0.4, 18);
    fillLight.position.set(-5, -2, 4);
    scene.add(fillLight);

    // Subtle ivory-slate working grid + clean axes
    const gridHelper = new THREE.GridHelper(8, 16, 0xcbd5e1, 0xe2e8f0);
    gridHelper.position.y = propsRef.current.workElevation;
    scene.add(gridHelper);
    gridHelperRef.current = gridHelper;

    const axesHelper = new THREE.AxesHelper(1.2);
    axesHelper.position.set(-3.4, -1.45, -3.4);
    scene.add(axesHelper);

    // Snap cursor ring for direct 3D drawing
    const snapRingGeo = new THREE.RingGeometry(0.08, 0.13, 24);
    const snapRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthTest: false,
    });
    const snapRing = new THREE.Mesh(snapRingGeo, snapRingMat);
    snapRing.rotation.x = -Math.PI / 2;
    snapRing.visible = false;
    snapRing.renderOrder = 10;
    scene.add(snapRing);
    snapRingRef.current = snapRing;

    // Live edge preview cylinder when drawing an edge
    const prevGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 8);
    const prevMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.75,
    });
    const prevMesh = new THREE.Mesh(prevGeo, prevMat);
    prevMesh.visible = false;
    scene.add(prevMesh);
    previewLineRef.current = prevMesh;

    // Live freehand sketch trail line
    const freehandGeo = new THREE.BufferGeometry();
    const freehandMat = new THREE.LineBasicMaterial({ color: 0x34d399 });
    const freehandLine = new THREE.Line(freehandGeo, freehandMat);
    freehandLine.visible = false;
    freehandLine.renderOrder = 11;
    scene.add(freehandLine);

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);
    contentGroupRef.current = contentGroup;

    // Pointer / Raycaster / Multi-Touch Pinch Zoom
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const activePointers = new Map<number, { x: number; y: number }>();
    let prevPinchDist: number | null = null;
    let isOrbitDragging = false;
    let isFreehandDrawing = false;
    let freehandPts: V3[] = [];
    let draggingPointId: string | null = null;
    let dragStartedNotified = false;
    const dragPlane = new THREE.Plane();
    const dragOffset = new THREE.Vector3();
    const dragCamDir = new THREE.Vector3();
    const dragHitTmp = new THREE.Vector3();
    let longPressTimer: number | null = null;
    let longPressTriggered = false;
    const clearLongPress = () => {
      if (longPressTimer !== null) {
        window.clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    };
    let downPos = { x: 0, y: 0 };
    let lastPos = { x: 0, y: 0 };
    let lastInteract = 0;
    let lastHoverText: string | null = null;

    const MAX_PITCH = Math.PI / 3; // Polar angle 30 deg .. 150 deg (prevents flipping)

    const emitHover = (text: string | null) => {
      if (text !== lastHoverText) {
        lastHoverText = text;
        propsRef.current.onHoverInfo?.(text);
      }
    };

    const getWorkPlaneObj = (): THREE.Plane => {
      const p = propsRef.current;
      if (p.workPlane === 'oxy') return new THREE.Plane(new THREE.Vector3(0, 0, 1), -p.workElevation);
      if (p.workPlane === 'oyz') return new THREE.Plane(new THREE.Vector3(1, 0, 0), -p.workElevation);
      return new THREE.Plane(new THREE.Vector3(0, 1, 0), -p.workElevation);
    };

    const raycastWorkPlane = (clientX: number, clientY: number, shiftSnapHalf = true): V3 | null => {
      const rect = canvas.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hit = new THREE.Vector3();
      if (!raycaster.ray.intersectPlane(getWorkPlaneObj(), hit)) return null;
      const clampCoord = (v: number) => Math.max(-4, Math.min(4, shiftSnapHalf ? snapHalf(v) : Number(v.toFixed(2))));
      return [clampCoord(hit.x), clampCoord(hit.y), clampCoord(hit.z)];
    };

    /**
     * FIX (Lỗi 3 — điểm không kéo được): vertex spheres are only ~0.05 world units
     * (≈6px on screen), so ray-vs-sphere picking almost always missed and the press
     * fell through to camera orbit. Pick the nearest vertex in SCREEN space instead,
     * with a generous tolerance (18px mouse / 26px touch).
     */
    const _projVec = new THREE.Vector3();
    const pickVertexScreen = (
      clientX: number,
      clientY: number,
      pointerType: string = 'mouse',
      freeOnly = false
    ): { id: string; isDerived: boolean } | null => {
      const kit = kitRef.current;
      if (!kit) return null;
      const rect = canvas.getBoundingClientRect();
      const tol = pointerType === 'touch' ? 26 : 18;
      let best: { id: string; isDerived: boolean } | null = null;
      let bestD = tol;
      for (const mesh of kit.vertexMeshes) {
        const ud = mesh.userData as { vertexId?: string; isDerived?: boolean };
        if (!ud.vertexId) continue;
        if (freeOnly && ud.isDerived) continue;
        mesh.getWorldPosition(_projVec);
        _projVec.project(camera);
        if (_projVec.z > 1) continue; // behind camera
        const sx = rect.left + ((_projVec.x + 1) / 2) * rect.width;
        const sy = rect.top + ((1 - _projVec.y) / 2) * rect.height;
        const d = Math.hypot(sx - clientX, sy - clientY);
        if (d < bestD) {
          bestD = d;
          best = { id: ud.vertexId, isDerived: Boolean(ud.isDerived) };
        }
      }
      return best;
    };

    const updateFreehandTrail = (pts: V3[]) => {
      if (pts.length < 2) {
        freehandLine.visible = false;
        return;
      }
      const arr = new Float32Array(pts.length * 3);
      for (let i = 0; i < pts.length; i++) {
        arr[i * 3] = pts[i][0];
        arr[i * 3 + 1] = pts[i][1] + 0.02;
        arr[i * 3 + 2] = pts[i][2];
      }
      freehandGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      freehandGeo.computeBoundingSphere();
      freehandLine.visible = true;
    };

    const onPointerDown = (e: PointerEvent) => {
      clearLongPress();
      longPressTriggered = false;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        prevPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        isOrbitDragging = false;
        draggingPointId = null;
        isFreehandDrawing = false;
        return;
      }

      downPos = { x: e.clientX, y: e.clientY };
      lastPos = { x: e.clientX, y: e.clientY };
      lastInteract = Date.now();

      const cur = propsRef.current;
      // Right-click opens hidden vertical toolbar
      if (e.button === 2) {
        cur.onOpenToolbar?.();
        return;
      }

      // Close hidden toolbar when clicking/touching on canvas
      cur.onCloseToolbar?.();

      if (cur.activeTool === 'freehand') {
        const pt = raycastWorkPlane(e.clientX, e.clientY, false);
        if (pt) {
          isFreehandDrawing = true;
          freehandPts = [pt];
          updateFreehandTrail(freehandPts);
          canvas.setPointerCapture(e.pointerId);
          return;
        }
      }

      if ((cur.activeTool === 'move_point' || cur.activeTool === 'smart') && kitRef.current) {
        const picked = pickVertexScreen(e.clientX, e.clientY, e.pointerType, true);
        if (picked) {
          draggingPointId = picked.id;
          dragStartedNotified = false;
          // Camera-facing plane through the vertex eliminates vertical jump when dragging
          const coords = resolvedRef.current?.coordsMap.get(picked.id);
          if (coords) {
            const vPos = new THREE.Vector3(...coords);
            camera.getWorldDirection(dragCamDir);
            dragPlane.setFromNormalAndCoplanarPoint(dragCamDir.negate(), vPos);
            const rect = canvas.getBoundingClientRect();
            ndc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
            ndc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
            raycaster.setFromCamera(ndc, camera);
            if (raycaster.ray.intersectPlane(dragPlane, dragHitTmp)) {
              dragOffset.copy(vPos).sub(dragHitTmp);
            } else {
              dragOffset.set(0, 0, 0);
            }
          }
          canvas.setPointerCapture(e.pointerId);
          return;
        }
        if (cur.activeTool === 'move_point') {
          const derivedHit = pickVertexScreen(e.clientX, e.clientY, e.pointerType, false);
          if (derivedHit) {
            emitHover(`Điểm ${derivedHit.id} là điểm dựng (trung điểm/tỉ lệ) — kéo các đỉnh gốc để nó tự cập nhật.`);
          }
        }
      }

      // Mobile 0.5s long-press on canvas opens the hidden toolbar
      if (e.pointerType === 'touch') {
        longPressTimer = window.setTimeout(() => {
          longPressTriggered = true;
          isOrbitDragging = false;
          propsRef.current.onOpenToolbar?.();
        }, 500);
      }

      isOrbitDragging = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      const cur = propsRef.current;

      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activePointers.size === 2 && prevPinchDist !== null) {
        const pts = Array.from(activePointers.values());
        const pinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const delta = prevPinchDist - pinchDist;
        prevPinchDist = pinchDist;
        targetCamStateRef.current.dist = Math.max(2, Math.min(10, targetCamStateRef.current.dist + delta * 0.02));
        lastInteract = Date.now();
        return;
      }

      if (isFreehandDrawing) {
        const pt = raycastWorkPlane(e.clientX, e.clientY, false);
        if (pt) {
          const prev = freehandPts[freehandPts.length - 1];
          const stepDist = prev ? Math.hypot(pt[0] - prev[0], pt[1] - prev[1], pt[2] - prev[2]) : 99;
          if (stepDist >= 0.08) {
            freehandPts.push(pt);
            updateFreehandTrail(freehandPts);
          }
        }
        lastInteract = Date.now();
        return;
      }

      if (draggingPointId) {
        const moveDist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        if (moveDist < 3) return;
        const rect = canvas.getBoundingClientRect();
        ndc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        ndc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
        raycaster.setFromCamera(ndc, camera);
        if (raycaster.ray.intersectPlane(dragPlane, dragHitTmp)) {
          dragHitTmp.add(dragOffset);
          const snap01 = (v: number) =>
            Math.max(-4, Math.min(4, e.shiftKey ? Number(v.toFixed(2)) : Math.round(v * 10) / 10));
          const pt: V3 = [snap01(dragHitTmp.x), snap01(dragHitTmp.y), snap01(dragHitTmp.z)];
          // Snapshot once for Undo before the first real movement of this drag
          if (!dragStartedNotified) {
            dragStartedNotified = true;
            cur.onMoveStart?.(draggingPointId);
          }
          cur.onMoveFreePoint?.(draggingPointId, pt);
          emitHover(`Đang kéo ${draggingPointId}(${pt[0].toFixed(1)}; ${pt[1].toFixed(1)}; ${pt[2].toFixed(1)})`);
        }
        lastInteract = Date.now();
        return;
      }

      if (isOrbitDragging) {
        const dx = e.clientX - lastPos.x;
        const dy = e.clientY - lastPos.y;
        if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) {
          clearLongPress();
        }
        lastPos = { x: e.clientX, y: e.clientY };
        targetCamStateRef.current.yaw -= dx * 0.008;
        targetCamStateRef.current.pitch = Math.max(
          -MAX_PITCH,
          Math.min(MAX_PITCH, targetCamStateRef.current.pitch + dy * 0.006)
        );
        lastInteract = Date.now();
        return;
      }

      // Live Hover Inspection on vertices (screen-space) & edges
      if (kitRef.current && resolvedRef.current) {
        const hoveredV = pickVertexScreen(e.clientX, e.clientY, e.pointerType, false);
        if (hoveredV) {
          const pt = resolvedRef.current.points.find((p) => p.id === hoveredV.id);
          if (pt) {
            emitHover(
              `Đỉnh ${pt.label} (${pt.coords[0].toFixed(1)}; ${pt.coords[1].toFixed(1)}; ${pt.coords[2].toFixed(1)})${pt.role ? ` • ${pt.role}` : ''}`
            );
          }
        } else {
          const rect = canvas.getBoundingClientRect();
          ndc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
          ndc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
          raycaster.setFromCamera(ndc, camera);
          const eHits = raycaster.intersectObjects(kitRef.current.edgeHitboxes, false);
          if (eHits.length > 0) {
            const { a, b } = eHits[0].object.userData as { a: string; b: string };
            const cA = resolvedRef.current.coordsMap.get(a);
            const cB = resolvedRef.current.coordsMap.get(b);
            if (cA && cB) {
              const d = Math.hypot(cB[0] - cA[0], cB[1] - cA[1], cB[2] - cA[2]);
              emitHover(`Cạnh ${a}${b} • Độ dài = ${d.toFixed(2)}`);
            }
          } else {
            emitHover(null);
          }
        }
      }

      // Snap cursor preview when drawing
      if (
        cur.activeTool === 'smart' ||
        cur.activeTool === 'add_point' ||
        cur.activeTool === 'add_edge' ||
        cur.activeTool === 'freehand'
      ) {
        const pt = raycastWorkPlane(e.clientX, e.clientY, cur.activeTool !== 'freehand' && !e.shiftKey);
        if (pt) {
          snapRing.visible = true;
          snapRing.position.set(pt[0], pt[1] + 0.01, pt[2]);
          if (cur.workPlane === 'oxy') snapRing.rotation.set(0, 0, 0);
          else if (cur.workPlane === 'oyz') snapRing.rotation.set(0, Math.PI / 2, 0);
          else snapRing.rotation.set(-Math.PI / 2, 0, 0);

          if (
            (cur.activeTool === 'add_edge' || cur.activeTool === 'smart') &&
            cur.selectedVertexIds.length === 1 &&
            resolvedRef.current
          ) {
            const firstCoords = resolvedRef.current.coordsMap.get(cur.selectedVertexIds[0]);
            if (firstCoords) {
              const pA = new THREE.Vector3(...firstCoords);
              const pB = new THREE.Vector3(...pt);
              const d = pA.distanceTo(pB);
              if (d > 0.05) {
                prevMesh.visible = true;
                prevMesh.position.copy(pA).add(pB).multiplyScalar(0.5);
                prevMesh.scale.set(1, d, 1);
                prevMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pB.sub(pA).normalize());
              }
            }
          } else {
            prevMesh.visible = false;
          }
        } else {
          snapRing.visible = false;
          prevMesh.visible = false;
        }
      } else {
        snapRing.visible = false;
        prevMesh.visible = false;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      clearLongPress();
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) prevPinchDist = null;
      if (longPressTriggered) {
        longPressTriggered = false;
        return;
      }
      if (isFreehandDrawing) {
        isFreehandDrawing = false;
        freehandLine.visible = false;
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        if (freehandPts.length >= 2) {
          const first = freehandPts[0];
          const last = freehandPts[freehandPts.length - 1];
          const closeDist = Math.hypot(last[0] - first[0], last[1] - first[1], last[2] - first[2]);
          const isClosed = freehandPts.length >= 8 && closeDist < 0.65;
          const rawSimplified = simplifyStroke3D(isClosed ? freehandPts.slice(0, -1) : freehandPts, 0.28);
          const snappedVerts: V3[] = rawSimplified.map((v) => [snapHalf(v[0]), snapHalf(v[1]), snapHalf(v[2])]);
          // Deduplicate consecutive snapped vertices
          const cleaned: V3[] = [];
          for (const sv of snappedVerts) {
            const prev = cleaned[cleaned.length - 1];
            if (!prev || Math.hypot(sv[0] - prev[0], sv[1] - prev[1], sv[2] - prev[2]) > 0.25) {
              cleaned.push(sv);
            }
          }
          if (cleaned.length >= 2) {
            propsRef.current.onCompleteFreehandStroke?.(cleaned, isClosed && cleaned.length >= 3);
          }
        }
        freehandPts = [];
        return;
      }

      if (draggingPointId) {
        const draggedId = draggingPointId;
        draggingPointId = null;
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        // If mouse barely moved (< 6px), treat click on vertex as vertex selection in 'smart' mode
        const dragDist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
        if (dragDist < 6 && propsRef.current.activeTool === 'smart') {
          propsRef.current.onSelectVertex?.(draggedId);
        }
        return;
      }
      if (!isOrbitDragging) return;
      isOrbitDragging = false;
      lastInteract = Date.now();

      if (e.button === 2) return;
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist >= 6) return; // Dragged camera -> not a click

      const cur = propsRef.current;
      const rect = canvas.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);

      // 0. Paint or Delete tool: target vertex (screen-space), edge, or 3D face
      if (kitRef.current && (cur.activeTool === 'paint' || cur.activeTool === 'delete')) {
        const dispatch = cur.activeTool === 'paint' ? cur.onPaintTarget : cur.onDeleteTarget;
        const pickedV = pickVertexScreen(e.clientX, e.clientY, e.pointerType, false);
        if (pickedV) {
          dispatch?.({ kind: 'vertex', id: pickedV.id });
          return;
        }
        const eHits = raycaster.intersectObjects(kitRef.current.edgeHitboxes, false);
        if (eHits.length > 0) {
          const { a, b } = eHits[0].object.userData as { a: string; b: string };
          dispatch?.({ kind: 'edge', a, b });
          return;
        }
        const fHits = raycaster.intersectObjects(kitRef.current.faceMeshes, false);
        if (fHits.length > 0 && fHits[0].object.userData.vertices?.length >= 3) {
          dispatch?.({ kind: 'face', vertices: fHits[0].object.userData.vertices });
          return;
        }
        return;
      }

      // 0b. Menelaus 3D->2D face picker
      if (kitRef.current && cur.activeTool === 'menelaus') {
        const pickedV = pickVertexScreen(e.clientX, e.clientY, e.pointerType, false);
        if (pickedV) {
          cur.onSelectVertex?.(pickedV.id);
          return;
        }
        const fHits = raycaster.intersectObjects(kitRef.current.faceMeshes, false);
        if (fHits.length > 0 && fHits[0].object.userData.vertices?.length >= 3) {
          const verts = fHits[0].object.userData.vertices as string[];
          cur.onSelectFaceForMenelaus?.([verts[0], verts[1], verts[2]]);
          return;
        }
        return;
      }

      // 1. Check vertex click (screen-space tolerance so clicking vertices never misses)
      if (
        kitRef.current &&
        (cur.activeTool === 'smart' ||
          cur.activeTool === 'add_edge' ||
          cur.activeTool === 'add_plane' ||
          cur.activeTool === 'drop_perp' ||
          cur.activeTool === 'orbit')
      ) {
        const pickedV = pickVertexScreen(e.clientX, e.clientY, e.pointerType, false);
        if (pickedV) {
          cur.onSelectVertex?.(pickedV.id);
          return;
        }
      }

      // 2. Check edge click for extend, split_edge, smart-split, perp_bisector, or drop_perp
      if (
        kitRef.current &&
        (cur.activeTool === 'smart' ||
          cur.activeTool === 'extend' ||
          cur.activeTool === 'split_edge' ||
          cur.activeTool === 'perp_bisector' ||
          cur.activeTool === 'drop_perp')
      ) {
        const eHits = raycaster.intersectObjects(kitRef.current.edgeHitboxes, false);
        if (eHits.length > 0 && resolvedRef.current) {
          const hit = eHits[0];
          const { a, b } = hit.object.userData as { a: string; b: string };
          if (cur.activeTool === 'extend') {
            cur.onToggleExtendEdge?.(a, b);
            return;
          }
          if (cur.activeTool === 'perp_bisector') {
            cur.onBuildPerpBisector?.(a, b, cur.workPlane);
            return;
          }
          if (cur.activeTool === 'drop_perp') {
            if (cur.selectedVertexIds.length === 1) {
              cur.onDropPerp?.(cur.selectedVertexIds[0], a, b);
            } else {
              emitHover('Hãy nhấp chọn 1 đỉnh trước, sau đó nhấp cạnh để hạ đường vuông góc!');
            }
            return;
          }
          const cA = resolvedRef.current.coordsMap.get(a);
          const cB = resolvedRef.current.coordsMap.get(b);
          if (cA && cB) {
            const pA = new THREE.Vector3(...cA);
            const pB = new THREE.Vector3(...cB);
            const ab = pB.clone().sub(pA);
            const lenSq = ab.lengthSq() || 1;
            const rawT = Math.max(0.1, Math.min(0.9, hit.point.clone().sub(pA).dot(ab) / lenSq));
            const snaps = [1 / 3, 0.5, 2 / 3];
            let bestT = rawT;
            for (const s of snaps) {
              if (Math.abs(rawT - s) < 0.1) bestT = s;
            }
            cur.onClickEdge?.(a, b, bestT);
            return;
          }
        }
      }

      // 3. Place new free point on working plane ('add_point' or empty grid click in 'smart' mode)
      if (cur.activeTool === 'add_point' || cur.activeTool === 'smart') {
        const pt = raycastWorkPlane(e.clientX, e.clientY, !e.shiftKey);
        if (pt) {
          cur.onPlacePoint?.(pt);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetCamStateRef.current.dist = Math.max(2, Math.min(10, targetCamStateRef.current.dist + e.deltaY * 0.004));
      lastInteract = Date.now();
    };

    let lerpReset: { active: boolean; elapsed: number; yaw: number; pitch: number; dist: number } = {
      active: false,
      elapsed: 0,
      yaw: 0.45,
      pitch: 0.32,
      dist: 6.8,
    };

    const onDblClick = (e: MouseEvent) => {
      if (kitRef.current && propsRef.current.onRenameVertex) {
        const pickedV = pickVertexScreen(e.clientX, e.clientY, 'mouse', false);
        if (pickedV) {
          propsRef.current.onRenameVertex(pickedV.id);
          return;
        }
      }
      lerpReset = {
        active: true,
        elapsed: 0,
        yaw: camStateRef.current.yaw,
        pitch: camStateRef.current.pitch,
        dist: camStateRef.current.dist,
      };
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 700;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('dblclick', onDblClick);
    window.addEventListener('resize', onResize);

    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (document.hidden) {
        clock.getDelta();
        return;
      }
      const dt = Math.min(clock.getDelta(), 0.08);
      const t = clock.getElapsedTime();
      const cur = propsRef.current;

      if (lerpReset.active) {
        lerpReset.elapsed = Math.min(0.5, lerpReset.elapsed + dt);
        const k = lerpReset.elapsed / 0.5;
        const ease = 1 - Math.pow(1 - k, 3);
        const nextYaw = lerpReset.yaw + (0.45 - lerpReset.yaw) * ease;
        const nextPitch = lerpReset.pitch + (0.32 - lerpReset.pitch) * ease;
        const nextDist = lerpReset.dist + (6.8 - lerpReset.dist) * ease;
        camStateRef.current.yaw = nextYaw;
        camStateRef.current.pitch = nextPitch;
        camStateRef.current.dist = nextDist;
        targetCamStateRef.current.yaw = nextYaw;
        targetCamStateRef.current.pitch = nextPitch;
        targetCamStateRef.current.dist = nextDist;
        updateCam();
        if (k >= 1) lerpReset.active = false;
      } else {
        if (cur.autoRotate && !isOrbitDragging && !draggingPointId && Date.now() - lastInteract > 3000) {
          targetCamStateRef.current.yaw += dt * ((15 * Math.PI) / 180); // Exact 15 deg/s idle rotation
        }
        // OrbitControls-grade smooth damping (dampingFactor = 0.08 at 60fps)
        const damp = 1 - Math.pow(1 - 0.08, Math.max(0.1, dt * 60));
        const curCam = camStateRef.current;
        const tgtCam = targetCamStateRef.current;
        if (
          Math.abs(tgtCam.yaw - curCam.yaw) > 1e-5 ||
          Math.abs(tgtCam.pitch - curCam.pitch) > 1e-5 ||
          Math.abs(tgtCam.dist - curCam.dist) > 1e-5
        ) {
          curCam.yaw += (tgtCam.yaw - curCam.yaw) * damp;
          curCam.pitch += (tgtCam.pitch - curCam.pitch) * damp;
          curCam.dist += (tgtCam.dist - curCam.dist) * damp;
          updateCam();
        }
      }

      kitRef.current?.updateZoomScale(camStateRef.current.dist, t);
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      clearLongPress();
      cancelAnimationFrame(animId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('dblclick', onDblClick);
      window.removeEventListener('resize', onResize);
      disposeHierarchy(scene);
      snapRingGeo.dispose();
      snapRingMat.dispose();
      prevGeo.dispose();
      prevMat.dispose();
      freehandGeo.dispose();
      freehandMat.dispose();
      renderer.dispose();
    };
  }, []);

  // 2. Sync working grid orientation/elevation without destroying WebGL
  useEffect(() => {
    const grid = gridHelperRef.current;
    if (!grid) return;
    if (props.workPlane === 'oxy') {
      grid.rotation.set(Math.PI / 2, 0, 0);
      grid.position.set(0, 0, props.workElevation);
    } else if (props.workPlane === 'oyz') {
      grid.rotation.set(0, 0, Math.PI / 2);
      grid.position.set(props.workElevation, 0, 0);
    } else {
      grid.rotation.set(0, 0, 0);
      grid.position.set(0, props.workElevation, 0);
    }
  }, [props.workPlane, props.workElevation]);

  // 3. Reset camera, align to 2D plane, or capture PNG snapshot
  useEffect(() => {
    if (!props.resetSignal) return;
    camStateRef.current = { yaw: 0.45, pitch: 0.32, dist: 6.8 };
    targetCamStateRef.current = { yaw: 0.45, pitch: 0.32, dist: 6.8 };
    const cam = cameraRef.current;
    if (cam) {
      const { yaw, pitch, dist } = camStateRef.current;
      cam.position.set(
        dist * Math.sin(yaw) * Math.cos(pitch),
        dist * Math.sin(pitch),
        dist * Math.cos(yaw) * Math.cos(pitch)
      );
      cam.lookAt(0, 0, 0);
    }
  }, [props.resetSignal]);

  useEffect(() => {
    if (!props.captureSignal || !rendererRef.current || !sceneRef.current || !cameraRef.current) return;
    rendererRef.current.render(sceneRef.current, cameraRef.current);
    const dataUrl = rendererRef.current.domElement.toDataURL('image/png');
    propsRef.current.onCaptureSnapshot?.(dataUrl);
  }, [props.captureSignal]);

  useEffect(() => {
    if (!props.alignPlane) return;
    const [nx, ny, nz] = props.alignPlane.normal;
    const lenN = Math.hypot(nx, ny, nz) || 1;
    const ux = nx / lenN;
    const uy = ny / lenN;
    const uz = nz / lenN;
    const yaw = Math.atan2(ux, uz);
    const maxPitch = Math.PI / 3;
    const pitch = Math.max(-maxPitch, Math.min(maxPitch, Math.asin(Math.max(-0.98, Math.min(0.98, uy)))));
    camStateRef.current = { yaw, pitch, dist: 6.0 };
    targetCamStateRef.current = { yaw, pitch, dist: 6.0 };
    const cam = cameraRef.current;
    if (cam) {
      const dist = camStateRef.current.dist;
      cam.position.set(
        dist * Math.sin(yaw) * Math.cos(pitch),
        dist * Math.sin(pitch),
        dist * Math.cos(yaw) * Math.cos(pitch)
      );
      cam.lookAt(0, 0, 0);
    }
  }, [props.alignPlane]);

  // 4. Rebuild ONLY contentGroup when doc, surfaces, or visual toggles change
  useEffect(() => {
    const cg = contentGroupRef.current;
    if (!cg) return;

    while (cg.children.length > 0) {
      const child = cg.children[0];
      cg.remove(child);
      disposeHierarchy(child);
    }
    kitRef.current = null;
    resolvedRef.current = null;

    if (props.doc) {
      const resolved = resolveGeometryDoc(props.doc);
      resolvedRef.current = resolved;
      const kit = buildGeometryVisuals(resolved, {
        showCoordinates: props.showCoordinates,
        showLengths: props.showLengths,
        hiddenLineDepth: props.hiddenLineDepth,
        selectedVertexIds: props.selectedVertexIds,
      });
      kitRef.current = kit;
      cg.add(kit.group);
    } else if (props.surfaces) {
      const s = props.surfaces;
      const mat1 = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.32,
        roughness: 0.4,
        metalness: 0.1,
        side: THREE.DoubleSide,
      });

      if (s.surface1Type === 'plane') {
        const { a, b, c, d } = s.plane1;
        const mesh1 = new THREE.Mesh(new THREE.PlaneGeometry(5, 5, 16, 16), mat1);
        const normal = new THREE.Vector3(a, b, c).normalize();
        mesh1.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
        const dist = -d / (Math.hypot(a, b, c) || 1);
        mesh1.position.copy(normal.clone().multiplyScalar(dist));
        cg.add(mesh1);
      } else if (s.surface1Type === 'sphere') {
        const mesh1 = new THREE.Mesh(new THREE.SphereGeometry(s.sphere1.r, 48, 48), mat1);
        mesh1.position.set(s.sphere1.cx, s.sphere1.cy, s.sphere1.cz);
        cg.add(mesh1);
      } else if (s.surface1Type === 'cone') {
        cg.add(new THREE.Mesh(new THREE.ConeGeometry(s.cone1.a * 1.8, 3.6, 48, 1, true), mat1));
      } else if (s.surface1Type === 'cylinder') {
        cg.add(new THREE.Mesh(new THREE.CylinderGeometry(s.cylinder1.r, s.cylinder1.r, 4.0, 48, 1, true), mat1));
      }

      const mat2 = new THREE.MeshStandardMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0.32,
        roughness: 0.4,
        metalness: 0.1,
        side: THREE.DoubleSide,
      });

      if (s.surface2Type === 'sphere') {
        const mesh2 = new THREE.Mesh(new THREE.SphereGeometry(s.sphere2.r, 48, 48), mat2);
        mesh2.position.set(s.sphere2.cx, s.sphere2.cy, s.sphere2.cz);
        cg.add(mesh2);
      } else if (s.surface2Type === 'plane') {
        const { a, b, c, d } = s.plane2;
        const mesh2 = new THREE.Mesh(new THREE.PlaneGeometry(5, 5, 16, 16), mat2);
        const normal = new THREE.Vector3(a, b, c).normalize();
        mesh2.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
        const dist = -d / (Math.hypot(a, b, c) || 1);
        mesh2.position.copy(normal.clone().multiplyScalar(dist));
        cg.add(mesh2);
      }

      const glowMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      });

      if (s.resultType === 'circle' && s.resultDetails.radius) {
        const torusMesh = new THREE.Mesh(new THREE.TorusGeometry(s.resultDetails.radius, 0.04, 16, 64), glowMat);
        const c = s.resultDetails.center || [0, 0, 0];
        const dir = s.resultDetails.direction || [0, 1, 0];
        torusMesh.position.set(c[0], c[1], c[2]);
        torusMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...dir).normalize());
        cg.add(torusMesh);
      } else if (s.resultType === 'line' && s.resultDetails.direction) {
        const u = new THREE.Vector3(...s.resultDetails.direction).normalize();
        const p = new THREE.Vector3(...(s.resultDetails.pointOnLine || [0, 0, 0]));
        const p1 = p.clone().addScaledVector(u, -3.0);
        const p2 = p.clone().addScaledVector(u, 3.0);
        cg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p1, p2), 20, 0.04, 8, false), glowMat));
      }
    }
  }, [props.doc, props.surfaces, props.showCoordinates, props.showLengths, props.hiddenLineDepth, props.selectedVertexIds]);

  return (
    <div
      ref={mountRef}
      data-testid="geometry-stage-canvas"
      onContextMenu={(e) => e.preventDefault()}
      className={`w-full h-full ${
        props.activeTool === 'orbit' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
      }`}
    />
  );
};
