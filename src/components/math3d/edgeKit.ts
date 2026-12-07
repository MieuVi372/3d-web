import * as THREE from 'three';
import { ResolvedGeometryDoc } from '../../utils/geometryDoc';
import { V3, cross, len, mul, sub, unit } from '../../utils/geometryOps';
import { createLabelSprite } from '../../utils/threeHelpers';

export interface EdgeKitOptions {
  showCoordinates: boolean;
  showLengths?: boolean;
  hiddenLineDepth: boolean;
  selectedVertexIds?: string[];
  hoveredEdgeIndex?: number | null;
}

export interface EdgeKitHandle {
  group: THREE.Group;
  vertexMeshes: THREE.Mesh[];
  edgeHitboxes: THREE.Mesh[];
  faceMeshes: THREE.Mesh[];
  pulsingRings: THREE.Mesh[];
  updateZoomScale: (camDist: number, t: number) => void;
}

let sharedHaloTex: THREE.CanvasTexture | null = null;
function getHaloTexture(): THREE.CanvasTexture {
  if (sharedHaloTex) return sharedHaloTex;
  const cvs = document.createElement('canvas');
  cvs.width = 64;
  cvs.height = 64;
  const ctx = cvs.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.4, 'rgba(125, 211, 252, 0.45)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  sharedHaloTex = new THREE.CanvasTexture(cvs);
  sharedHaloTex.colorSpace = THREE.SRGBColorSpace;
  return sharedHaloTex;
}

const UP = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();

function setCylinderMatrix(
  mat4: THREE.Matrix4,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number
): void {
  _dir.copy(p2).sub(p1);
  const dist = _dir.length();
  if (dist < 1e-5) {
    mat4.makeScale(0, 0, 0);
    return;
  }
  _mid.copy(p1).add(p2).multiplyScalar(0.5);
  _quat.setFromUnitVectors(UP, _dir.divideScalar(dist));
  _scale.set(radius, dist, radius);
  mat4.compose(_mid, _quat, _scale);
}

interface SegmentRecord {
  p1: THREE.Vector3;
  p2: THREE.Vector3;
  baseRadius: number;
  color?: string;
}

function buildDashSegments(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  dashLen = 0.12,
  gapLen = 0.08
): [THREE.Vector3, THREE.Vector3][] {
  const segs: [THREE.Vector3, THREE.Vector3][] = [];
  const total = p1.distanceTo(p2);
  if (total < 1e-4) return segs;
  const dir = p2.clone().sub(p1).normalize();
  let cur = 0;
  while (cur < total) {
    const end = Math.min(total, cur + dashLen);
    segs.push([
      p1.clone().addScaledVector(dir, cur),
      p1.clone().addScaledVector(dir, end),
    ]);
    cur += dashLen + gapLen;
  }
  return segs;
}

/**
 * Builds crisp 3D cylinder edges (visible solid + depth-tested 3D hidden dashes),
 * fan-triangulated 3D cross-section polygons, vector arrows, right-angle markers, and detailed vertex sprites.
 */
export function buildGeometryVisuals(
  resolved: ResolvedGeometryDoc,
  options: EdgeKitOptions
): EdgeKitHandle {
  const group = new THREE.Group();
  group.name = 'GeometryVisuals';
  const vertexMeshes: THREE.Mesh[] = [];
  const edgeHitboxes: THREE.Mesh[] = [];
  const faceMeshes: THREE.Mesh[] = [];
  const pulsingRings: THREE.Mesh[] = [];

  const unitCylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);

  // 1. Depth-only Convex Hull Occluder + Pickable Face Hitboxes
  if (options.hiddenLineDepth && resolved.hull.faces.length >= 4 && resolved.hullPoints.length >= 4) {
    const posArr: number[] = [];
    for (const face of resolved.hull.faces) {
      for (let i = 1; i + 1 < face.length; i++) {
        const a = resolved.hullPoints[face[0]];
        const b = resolved.hullPoints[face[i]];
        const c = resolved.hullPoints[face[i + 1]];
        posArr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      }
    }
    if (posArr.length >= 9) {
      const hullGeo = new THREE.BufferGeometry();
      hullGeo.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
      hullGeo.computeVertexNormals();
      const occluderMat = new THREE.MeshBasicMaterial({
        colorWrite: false,
        depthWrite: true,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: 3.5,
        polygonOffsetUnits: 3.5,
      });
      const occluder = new THREE.Mesh(hullGeo, occluderMat);
      occluder.renderOrder = -1;
      group.add(occluder);

      // Subtle translucent body tint so faces read clearly in 3D space
      const shellMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.05,
        roughness: 0.7,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const shell = new THREE.Mesh(hullGeo, shellMat);
      shell.renderOrder = 0;
      group.add(shell);
    }

    // Individual invisible face meshes so users can click any solid face to shade/color or project 2D Menelaus
    const facePickMat = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
    const hullVertexIds = resolved.hullPoints.map((hp) => {
      const found = resolved.points.find((pt) => len(sub(pt.coords, hp)) < 1e-4);
      return found?.id;
    });
    for (const face of resolved.hull.faces) {
      const vertIds = face.map((idx) => hullVertexIds[idx]).filter(Boolean) as string[];
      if (vertIds.length < 3) continue;
      const triVerts: number[] = [];
      for (let i = 1; i + 1 < face.length; i++) {
        const a = resolved.hullPoints[face[0]];
        const b = resolved.hullPoints[face[i]];
        const c = resolved.hullPoints[face[i + 1]];
        triVerts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      }
      const fGeo = new THREE.BufferGeometry();
      fGeo.setAttribute('position', new THREE.Float32BufferAttribute(triVerts, 3));
      const fMesh = new THREE.Mesh(fGeo, facePickMat);
      fMesh.userData = { pickType: 'face', vertices: vertIds };
      group.add(fMesh);
      faceMeshes.push(fMesh);
    }
  }

  // 1b. User-Shaded / Colored Faces
  for (const ff of resolved.filledFaces) {
    if (ff.coords.length < 3) continue;
    const triVerts: number[] = [];
    for (let i = 1; i + 1 < ff.coords.length; i++) {
      const a = ff.coords[0];
      const b = ff.coords[i];
      const c = ff.coords[i + 1];
      triVerts.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    }
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(triVerts, 3));
    fGeo.computeVertexNormals();
    const fMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(ff.color),
      transparent: true,
      opacity: ff.opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const fMesh = new THREE.Mesh(fGeo, fMat);
    fMesh.renderOrder = 2;
    fMesh.userData = { pickType: 'face', vertices: ff.vertices, faceId: ff.id };
    group.add(fMesh);
    faceMeshes.push(fMesh);
  }

  // 2. Collect visible & hidden/dashed/extended cylinder segments
  const solidVisibleSegs: SegmentRecord[] = [];
  const hiddenDashSegs: SegmentRecord[] = [];
  const auxDashSegs: SegmentRecord[] = [];
  const extendedSegs: SegmentRecord[] = [];

  const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });

  resolved.edges.forEach((edge, eIdx) => {
    const p1 = new THREE.Vector3(...edge.p1);
    const p2 = new THREE.Vector3(...edge.p2);
    const isHovered = options.hoveredEdgeIndex === eIdx;
    const baseR = isHovered ? 0.038 : edge.role === 'aux' ? 0.018 : 0.025;
    const edgeColor = edge.color || '#1E293B';

    if (edge.role === 'aux' || edge.forceDashed) {
      for (const [d1, d2] of buildDashSegments(p1, p2, 0.12, 0.08)) {
        auxDashSegs.push({ p1: d1, p2: d2, baseRadius: 0.018, color: edge.color || '#64748B' });
      }
    } else {
      solidVisibleSegs.push({ p1, p2, baseRadius: baseR, color: edgeColor });
      if (options.hiddenLineDepth) {
        for (const [d1, d2] of buildDashSegments(p1, p2, 0.12, 0.08)) {
          hiddenDashSegs.push({
            p1: d1,
            p2: d2,
            baseRadius: baseR + 0.0008,
            color: edge.color || '#64748B',
          });
        }
      }
    }

    // Extended dashed rays past both endpoints (helpful for intersections / Menelaus)
    if (edge.extended && p1.distanceTo(p2) > 0.05) {
      const dir = p2.clone().sub(p1).normalize();
      const p1Ext = p1.clone().addScaledVector(dir, -2.6);
      const p2Ext = p2.clone().addScaledVector(dir, 2.6);
      for (const [d1, d2] of buildDashSegments(p1Ext, p1, 0.12, 0.09)) {
        extendedSegs.push({ p1: d1, p2: d2, baseRadius: 0.017, color: edge.color || '#f472b6' });
      }
      for (const [d1, d2] of buildDashSegments(p2, p2Ext, 0.12, 0.09)) {
        extendedSegs.push({ p1: d1, p2: d2, baseRadius: 0.017, color: edge.color || '#f472b6' });
      }
    }

    // Invisible slightly wider cylinder hitbox for edge clicking / splitting
    const hitLen = p1.distanceTo(p2);
    if (hitLen > 0.05) {
      const hitGeo = new THREE.CylinderGeometry(0.09, 0.09, hitLen, 6);
      const hitMesh = new THREE.Mesh(hitGeo, hitboxMat);
      hitMesh.position.copy(p1).add(p2).multiplyScalar(0.5);
      hitMesh.quaternion.setFromUnitVectors(UP, p2.clone().sub(p1).normalize());
      hitMesh.userData = { pickType: 'edge', edgeIndex: eIdx, a: edge.a, b: edge.b };
      group.add(hitMesh);
      edgeHitboxes.push(hitMesh);
    }
  });

  // 3. Collect red glowing cross-section polygon borders & highlight segments
  const redVisibleSegs: SegmentRecord[] = [];
  const redDashSegs: SegmentRecord[] = [];

  for (const sec of resolved.sections) {
    const poly = sec.polygon;
    if (poly.length >= 3) {
      // Fan-triangulate 3D polygon directly in world coordinates (fixes horizontal ShapeGeometry bug!)
      const triVerts: number[] = [];
      for (let i = 1; i + 1 < poly.length; i++) {
        triVerts.push(
          poly[0][0], poly[0][1], poly[0][2],
          poly[i][0], poly[i][1], poly[i][2],
          poly[i + 1][0], poly[i + 1][1], poly[i + 1][2]
        );
      }
      const fillGeo = new THREE.BufferGeometry();
      fillGeo.setAttribute('position', new THREE.Float32BufferAttribute(triVerts, 3));
      fillGeo.computeVertexNormals();
      const fillMat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
        depthTest: false,
      });
      const fillMesh = new THREE.Mesh(fillGeo, fillMat);
      fillMesh.renderOrder = 3;
      group.add(fillMesh);

      for (let i = 0; i < poly.length; i++) {
        const a = new THREE.Vector3(...poly[i]);
        const b = new THREE.Vector3(...poly[(i + 1) % poly.length]);
        redVisibleSegs.push({ p1: a, p2: b, baseRadius: 0.036 });
        if (options.hiddenLineDepth) {
          for (const [d1, d2] of buildDashSegments(a, b, 0.12, 0.08)) {
            redDashSegs.push({ p1: d1, p2: d2, baseRadius: 0.024 });
          }
        }
      }
    }
  }

  for (const [h1, h2] of resolved.highlightSegments) {
    const a = new THREE.Vector3(...h1);
    const b = new THREE.Vector3(...h2);
    redVisibleSegs.push({ p1: a, p2: b, baseRadius: 0.038 });
    if (options.hiddenLineDepth) {
      for (const [d1, d2] of buildDashSegments(a, b, 0.12, 0.08)) {
        redDashSegs.push({ p1: d1, p2: d2, baseRadius: 0.025 });
      }
    }
  }

  // Instantiate InstancedMeshes for crisp 1-draw-call edge rendering
  const instancedBatches: { mesh: THREE.InstancedMesh; segs: SegmentRecord[] }[] = [];
  const makeBatch = (
    segs: SegmentRecord[],
    mat: THREE.Material,
    renderOrder: number
  ) => {
    if (segs.length === 0) return;
    const inst = new THREE.InstancedMesh(unitCylGeo, mat, segs.length);
    inst.renderOrder = renderOrder;
    const m4 = new THREE.Matrix4();
    const tmpCol = new THREE.Color();
    segs.forEach((s, idx) => {
      setCylinderMatrix(m4, s.p1, s.p2, s.baseRadius);
      inst.setMatrixAt(idx, m4);
      if (s.color) {
        tmpCol.set(s.color);
        inst.setColorAt(idx, tmpCol);
      }
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    group.add(inst);
    instancedBatches.push({ mesh: inst, segs });
  };

  makeBatch(
    solidVisibleSegs,
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.6,
      metalness: 0.1,
      emissive: 0x0f172a,
      emissiveIntensity: 0.12,
    }),
    2
  );

  makeBatch(
    hiddenDashSegs,
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      depthFunc: THREE.GreaterDepth,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      transparent: true,
      opacity: 0.68,
    }),
    1
  );

  makeBatch(
    auxDashSegs,
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.75,
    }),
    1
  );

  makeBatch(
    extendedSegs,
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
    }),
    2
  );

  makeBatch(
    redVisibleSegs,
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    }),
    4
  );

  makeBatch(
    redDashSegs,
    new THREE.MeshBasicMaterial({
      color: 0xf87171,
      depthFunc: THREE.GreaterDepth,
      depthWrite: false,
      transparent: true,
      opacity: 0.85,
    }),
    5
  );

  // 4. Right-angle perpendicular square markers (auto + explicit)
  const rightMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  resolved.rightAngles.forEach((ra) => {
    const uA = unit(sub(ra.pA, ra.pVertex));
    const uB = unit(sub(ra.pB, ra.pVertex));
    const size = 0.28;
    const pV = new THREE.Vector3(...ra.pVertex);
    const p1 = pV.clone().add(new THREE.Vector3(...mul(uA, size)));
    const p2 = pV.clone().add(new THREE.Vector3(...mul(uB, size)));
    const pCorner = p1.clone().add(new THREE.Vector3(...mul(uB, size)));
    const m4 = new THREE.Matrix4();
    [
      [p1, pCorner],
      [p2, pCorner],
    ].forEach(([s, e]) => {
      const mesh = new THREE.Mesh(unitCylGeo, rightMat);
      setCylinderMatrix(m4, s, e, 0.017);
      mesh.applyMatrix4(m4);
      group.add(mesh);
    });
  });

  // 4b. Equal-length tick marks (| / ||) on segments split at midpoint
  if (resolved.equalTicks.length > 0) {
    const tickMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xfacc15,
      emissiveIntensity: 0.55,
      roughness: 0.35,
    });
    const m4 = new THREE.Matrix4();
    resolved.equalTicks.forEach((tk) => {
      const p1 = new THREE.Vector3(...tk.p1);
      const p2 = new THREE.Vector3(...tk.p2);
      const segVec = p2.clone().sub(p1);
      const segLen = segVec.length();
      if (segLen < 0.2) return;
      const dir = segVec.normalize();
      // Find a clean orthogonal vector for tick bar
      const ref = Math.abs(dir.y) < 0.85 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const ortho = new THREE.Vector3().crossVectors(dir, ref).normalize();
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      const offsets = tk.count === 2 ? [-0.045, 0.045] : [0];
      offsets.forEach((off) => {
        const center = mid.clone().addScaledVector(dir, off);
        const tA = center.clone().addScaledVector(ortho, 0.11);
        const tB = center.clone().addScaledVector(ortho, -0.11);
        const tickMesh = new THREE.Mesh(unitCylGeo, tickMat);
        setCylinderMatrix(m4, tA, tB, 0.015);
        tickMesh.applyMatrix4(m4);
        group.add(tickMesh);
      });
    });
  }

  // 4c. Auto-detected Perpendicular Bisector highlights & badges
  if (resolved.bisectors.length > 0) {
    const bisMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.6,
      roughness: 0.3,
    });
    const m4 = new THREE.Matrix4();
    resolved.bisectors.forEach((bis) => {
      const a = new THREE.Vector3(...bis.p1);
      const b = new THREE.Vector3(...bis.p2);
      const bar = new THREE.Mesh(unitCylGeo, bisMat);
      setCylinderMatrix(m4, a, b, 0.032);
      bar.applyMatrix4(m4);
      bar.renderOrder = 3;
      group.add(bar);

      const mid = a.clone().add(b).multiplyScalar(0.5);
      const lbl = createLabelSprite(`⊥ ${bis.baseLabel}`, {
        fontSize: 42,
        textColor: '#047857',
        noBox: true,
        outlineColor: 'rgba(255, 255, 255, 0.94)',
        width: 320,
        height: 110,
        scale: [0.58, 0.2, 1],
      });
      lbl.position.copy(mid).add(new THREE.Vector3(0, 0.16, 0));
      lbl.renderOrder = 8;
      group.add(lbl);
    });
  }

  // 4d. Optional compact edge length labels
  if (options.showLengths) {
    resolved.edges.forEach((edge) => {
      if (edge.role === 'aux') return;
      const p1 = new THREE.Vector3(...edge.p1);
      const p2 = new THREE.Vector3(...edge.p2);
      const d = p1.distanceTo(p2);
      if (d < 0.2) return;
      const mid = p1.clone().add(p2).multiplyScalar(0.5);
      const lbl = createLabelSprite(d.toFixed(1), {
        fontSize: 46,
        textColor: '#0f172a',
        noBox: true,
        outlineColor: 'rgba(255, 255, 255, 0.94)',
        width: 190,
        height: 95,
        scale: [0.3, 0.15, 1],
      });
      lbl.position.copy(mid).add(new THREE.Vector3(0, 0.1, 0));
      lbl.renderOrder = 7;
      group.add(lbl);
    });
  }

  // 5. Vector arrows (Shaft cylinder + Cone head + Label)
  resolved.arrows.forEach((arr) => {
    const dirV = new THREE.Vector3(...arr.dir);
    const arrowLen = Math.max(0.4, dirV.length());
    const normDir = dirV.clone().normalize();
    const fromV = new THREE.Vector3(...arr.from);
    const endV = fromV.clone().addScaledVector(normDir, arrowLen);

    const arrowMat = new THREE.MeshStandardMaterial({
      color: arr.color,
      emissive: arr.color,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    });
    const shaftLen = Math.max(0.15, arrowLen - 0.18);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, shaftLen, 10), arrowMat);
    shaft.position.copy(fromV).addScaledVector(normDir, shaftLen / 2);
    shaft.quaternion.setFromUnitVectors(UP, normDir);
    group.add(shaft);

    const head = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.18, 12), arrowMat);
    head.position.copy(fromV).addScaledVector(normDir, shaftLen + 0.09);
    head.quaternion.setFromUnitVectors(UP, normDir);
    group.add(head);

    if (arr.label) {
      const lbl = createLabelSprite(arr.label, {
        fontSize: 44,
        textColor: '#7dd3fc',
        bgColor: 'rgba(15, 23, 42, 0.88)',
        borderColor: '#38bdf8',
        borderWidth: 2,
        scale: [0.85, 0.42, 1],
      });
      lbl.position.copy(endV).add(new THREE.Vector3(0, 0.2, 0));
      group.add(lbl);
    }
  });

  // 6. Vertices (jewel-compact spheres + tight halo + clean outward no-box typography)
  const haloTex = getHaloTexture();
  const selectedSet = new Set(options.selectedVertexIds ?? []);
  const centerVec = new THREE.Vector3(...resolved.center);

  resolved.points.forEach((pt) => {
    const isSelected = selectedSet.has(pt.id);
    const defaultCol = pt.isDerived ? '#EA580C' : '#EF4444';
    const colStr = isSelected ? '#F97316' : pt.color || defaultCol;
    const colObj = new THREE.Color(colStr);
    const sphereMat = new THREE.MeshStandardMaterial({
      color: colObj,
      emissive: colObj,
      emissiveIntensity: isSelected ? 0.55 : 0.2,
      roughness: 0.3,
      depthTest: !pt.isDerived,
    });
    const sphereRadius = isSelected ? 0.068 : pt.isDerived ? 0.044 : 0.052;
    const sphereGeo = new THREE.SphereGeometry(sphereRadius, 16, 16);
    const sphere = new THREE.Mesh(sphereGeo, sphereMat);
    sphere.position.set(...pt.coords);
    sphere.renderOrder = pt.isDerived ? 6 : 4;
    sphere.userData = { pickType: 'vertex', vertexId: pt.id, isDerived: pt.isDerived };
    group.add(sphere);
    vertexMeshes.push(sphere);

    const haloMat = new THREE.SpriteMaterial({
      map: haloTex,
      color: colObj,
      transparent: true,
      opacity: isSelected ? 0.55 : 0.22,
      depthWrite: false,
      depthTest: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(isSelected ? 0.22 : 0.14, isSelected ? 0.22 : 0.14, 1);
    halo.position.set(...pt.coords);
    halo.renderOrder = 5;
    group.add(halo);

    const coordSub = options.showCoordinates
      ? `(${pt.coords[0].toFixed(1)};${pt.coords[1].toFixed(1)};${pt.coords[2].toFixed(1)})`
      : undefined;
    const lbl = createLabelSprite(pt.label, {
      fontSize: coordSub ? 52 : 66,
      textColor: isSelected ? '#C2410C' : '#0F172A',
      noBox: true,
      outlineColor: 'rgba(255, 255, 255, 0.95)',
      subText: coordSub,
      subTextColor: '#334155',
      width: coordSub ? 460 : 180,
      height: coordSub ? 200 : 140,
      scale: coordSub ? [0.64, 0.28, 1] : [0.28, 0.19, 1],
    });
    // Place label smartly outward from figure centroid so points stay crisp and unobscured
    const posVec = new THREE.Vector3(...pt.coords);
    const outDir = posVec.clone().sub(centerVec);
    if (outDir.lengthSq() < 0.01) outDir.set(0.4, 1, 0.3);
    outDir.normalize();
    lbl.position.copy(posVec).addScaledVector(outDir, 0.19).add(new THREE.Vector3(0, 0.08, 0));
    lbl.renderOrder = 7;
    group.add(lbl);
  });

  // 7. Pulsing Intersection Ring Markers (I = d ∩ (P))
  resolved.intersections.forEach((inter) => {
    const ringGeo = new THREE.RingGeometry(0.11, 0.15, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthTest: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(...inter.coords);
    ring.renderOrder = 8;
    group.add(ring);
    pulsingRings.push(ring);

    const lbl = createLabelSprite(inter.label, {
      fontSize: 44,
      textColor: '#fca5a5',
      bgColor: 'rgba(127, 29, 29, 0.85)',
      borderColor: '#ef4444',
      borderWidth: 2,
      scale: [1.1, 0.46, 1],
    });
    lbl.position.set(inter.coords[0], inter.coords[1] + 0.32, inter.coords[2]);
    lbl.renderOrder = 9;
    group.add(lbl);
  });

  // Dispose unused unitCylGeo if no meshes used it
  if (
    instancedBatches.length === 0 &&
    resolved.rightAngles.length === 0 &&
    resolved.equalTicks.length === 0 &&
    resolved.bisectors.length === 0
  ) {
    unitCylGeo.dispose();
  }

  return {
    group,
    vertexMeshes,
    edgeHitboxes,
    faceMeshes,
    pulsingRings,
    updateZoomScale: (camDist: number, t: number) => {
      const zoomFactor = Math.max(0.75, Math.min(1.65, Math.sqrt(Math.max(2, camDist) / 6.8)));
      const m4 = new THREE.Matrix4();
      for (const batch of instancedBatches) {
        batch.segs.forEach((s, idx) => {
          setCylinderMatrix(m4, s.p1, s.p2, s.baseRadius * zoomFactor);
          batch.mesh.setMatrixAt(idx, m4);
        });
        batch.mesh.instanceMatrix.needsUpdate = true;
      }
      for (const ring of pulsingRings) {
        const pulse = 1 + 0.18 * Math.sin(t * 4.5);
        ring.scale.setScalar(pulse);
      }
    },
  };
}
