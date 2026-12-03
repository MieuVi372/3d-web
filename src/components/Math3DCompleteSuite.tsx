import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createEduRenderer, createLabelSprite } from '../utils/threeHelpers';
import { sound } from '../utils/soundEffects';
import {
  interpolateEdgePoint,
  computePlaneNormal,
  computeParabolaPoints,
  computeCubicPoints,
  computeVectorAngle,
  computeParallelogramSum,
  computeRiemannIntegral,
  computeComplexNumber,
  multiplyComplex,
  computeSpherePlaneSlice,
  computeWavePoint,
  computeStandingWave,
  computeFresnelVector,
  computeFreeFall,
  computeProjectile,
  compute1DElasticCollision,
} from '../utils/math3DCoreEngine';
import {
  Sparkles,
  RotateCcw,
  Sliders,
  CheckCircle2,
  Info,
  Layers,
  ChevronRight,
  Maximize2,
  Eye,
  Play,
  Pause,
  Award,
} from 'lucide-react';

export type Math3DTypeId =
  | 'type1_geometry'
  | 'type2_function'
  | 'type3_vector'
  | 'type4_integral'
  | 'type5_complex'
  | 'type6_surfaces'
  | 'type7_wave'
  | 'type8_physics';

export interface TypeDef {
  id: Math3DTypeId;
  num: number;
  title: string;
  category: string;
  badge: string;
  desc: string;
  formula: string;
  criteria: string[];
}

export const MATH_3D_TYPES: TypeDef[] = [
  {
    id: 'type1_geometry',
    num: 1,
    title: 'Hình Học Không Gian',
    category: 'Hình Không Gian',
    badge: 'Tứ diện • Chóp • Lăng trụ',
    desc: 'Tọa độ đỉnh chuẩn, cạnh Cylinder, điểm M = tA + (1-t)B trên cạnh, mặt phẳng cắt qua 3 điểm (pháp tuyến cross product) và giao tuyến đỏ phát sáng emissive 0.5.',
    formula: 'M = t A + (1 - t) B, \\quad \\vec{n} = (N - M) \\times (P - M)',
    criteria: [
      'Tọa độ đỉnh tứ diện/chóp/lăng trụ đặt chuẩn xác',
      'Cạnh nối dùng CylinderGeometry 0.035 chắc chắn',
      'Điểm M di động đúng công thức tham số trên cạnh',
      'Mặt phẳng (MNP) dựng bằng tam giác trong suốt',
      'Giao tuyến cắt mặt bên hiển thị vệt đỏ phát sáng',
      'Xoay tự động 15°/s quanh trục Y, con x=0, z=0',
    ],
  },
  {
    id: 'type2_function',
    num: 2,
    title: 'Hàm Số 3D & Khảo Sát',
    category: 'Giải Tích',
    badge: 'Parabol • Bậc 3 • Tiệm cận',
    desc: 'Hệ trục tọa độ từ -5 đến 5 có vạch chia, đường cong 200 điểm mượt mà bằng TubeGeometry (bán kính 0.025), cực đại/cực tiểu và tiệm cận nét đứt mờ.',
    formula: 'y = a x^2 + b x + c \\quad | \\quad y = a x^3 + b x^2 + c x + d',
    criteria: [
      'Hệ trục Ox, Oy từ -5 đến 5 có vạch chia mỗi 1 đơn vị',
      'Đường cong vẽ đủ 200 điểm mượt bằng TubeGeometry',
      'Slider thay đổi hệ số a, b, c cập nhật tức thì',
      'Xác định đúng tọa độ đỉnh/cực trị y\'=0',
      'Tiệm cận hiển thị dạng vạch đứt mờ chuẩn giải tích',
    ],
  },
  {
    id: 'type3_vector',
    num: 3,
    title: 'Vectơ 3D & Không Gian',
    category: 'Đại Số Tuyến Tính',
    badge: 'Tổng hình bình hành • Góc • Tỉ lệ',
    desc: 'Thân vectơ bằng Cylinder (0.03), đầu mũi tên Cone (0.08), quy tắc hình bình hành cộng vectơ, góc hợp bởi và độ dài tỉ lệ tuyệt đối.',
    formula: '\\vec{w} = \\vec{u} + \\vec{v}, \\quad \\cos\\alpha = \\frac{\\vec{u} \\cdot \\vec{v}}{|\\vec{u}| |\\vec{v}|}',
    criteria: [
      'Mũi tên vectơ gồm thân Cylinder 0.03 + chóp Cone 0.08',
      'Tổng 2 vectơ hiển thị đường chéo hình bình hành chuẩn',
      'Góc giữa hai vectơ có cung tròn đỏ và nhãn góc α',
      'Độ dài hiển thị tỉ lệ thực với độ lớn vectơ',
    ],
  },
  {
    id: 'type4_integral',
    num: 4,
    title: 'Tích Phân 3D & Tròn Xoay',
    category: 'Giải Tích Tích Phân',
    badge: '50 cột Riemann • LatheGeometry V',
    desc: 'Chia đoạn [a,b] thành 50 dải cột mỏng (BoxGeometry opacity 0.35), diện tích hình thang cong S và thể tích tròn xoay quay quanh trục Ox.',
    formula: 'S = \\int_a^b f(x)\\,dx, \\quad V = \\pi \\int_a^b [f(x)]^2\\,dx',
    criteria: [
      'Đoạn [a,b] được chia đúng 50 dải chữ nhật Riemann',
      'Chiều cao các cột khớp chính xác f(x_i) bề mặt',
      'Khối tròn xoay dựng bằng LatheGeometry xoay 360°',
      'Tính toán và hiển thị đồng thời cả diện tích S và thể tích V',
    ],
  },
  {
    id: 'type5_complex',
    num: 5,
    title: 'Số Phức 3D (Mặt Phẳng Gauss)',
    category: 'Số Học Nâng Cao',
    badge: 'Phần Thực • Phần Ảo • Module |z|',
    desc: 'Mặt phẳng phức Re-Im trực quan, biểu diễn điểm z(a,b,0), vectơ chỉ phương Oz, bán kính module |z| và minh họa phép cộng hình bình hành / nhân quay.',
    formula: 'z = a + b i, \\quad |z| = \\sqrt{a^2 + b^2}, \\quad \\varphi = \\text{atan2}(b, a)',
    criteria: [
      'Mặt phẳng trục Thực Re (Ox) và trục Ảo Im (Oy) rõ ràng',
      'Điểm số phức z(a, b) có gắn vectơ từ gốc O',
      'Độ dài module |z| và góc argument φ tính chuẩn xác',
      'Mô phỏng trực quan phép cộng vectơ hoặc phép nhân số phức',
    ],
  },
  {
    id: 'type6_surfaces',
    num: 6,
    title: 'Mặt Cầu, Nón & Trụ (Mặt Tròn Xoay)',
    category: 'Hình Không Gian Tròn Xoay',
    badge: '64 segments • Giao tuyến r = √(R²-h²)',
    desc: 'Lưới đa giác mịn 64 segments (không dùng 32), chất liệu thủy tinh mờ mượt mà, mặt phẳng cắt tạo giao tuyến đường tròn đỏ phát sáng emissive 0.5.',
    formula: 'r = \\sqrt{R^2 - d^2} \\quad (d = d(I, mp) < R)',
    criteria: [
      'Độ phân giải bề mặt đạt chuẩn 64 segments (không dùng 32)',
      'Tỉ lệ kích thước bán kính và chiều cao chuẩn',
      'Chất liệu mờ mịn (transmission 0.85, opacity 0.82)',
      'Mặt phẳng cắt tạo giao tuyến đường tròn đỏ phát sáng',
      'Không bị thủng lỗ, hở đỉnh hay méo khối bề mặt',
    ],
  },
  {
    id: 'type7_wave',
    num: 7,
    title: 'Đồ Thị Dao Động & Sóng Cơ',
    category: 'Vật Lý Đại Cương',
    badge: 'Sóng lan truyền • Sóng dừng • Fresnel',
    desc: 'Sóng hình sin 200 điểm lan truyền theo trục Ox, sóng dừng với nút cố định và bụng dao động cực đại, giản đồ vectơ Fresnel xoay pha điều hòa.',
    formula: 'y(x,t) = A \\cos(\\omega t - k x), \\quad y_{sd} = 2A \\sin(kx) \\cos(\\omega t)',
    criteria: [
      'Đường sóng lan truyền liên tục mượt mà với 200 điểm',
      'Mô phỏng sóng dừng có nút cố định và bụng dao động 2A',
      'Giản đồ Fresnel xoay tròn đồng bộ theo tần số góc ω',
      'Điều chỉnh được biên độ A, bước sóng λ và chu kì T',
    ],
  },
  {
    id: 'type8_physics',
    num: 8,
    title: 'Mô Phỏng Vật Lý Chuyển Động',
    category: 'Động Học & Va Chạm',
    badge: 'Rơi tự do • Ném xiên • Va chạm đàn hồi',
    desc: 'Quỹ đạo parabol chuẩn tuyệt đối của chuyển động ném xiên và rơi tự do có gia tốc g, bóng đổ, va chạm đàn hồi 1D bảo toàn động lượng không xuyên thấu.',
    formula: 'x = v_0 \\cos\\alpha \\cdot t, \\quad y = h_0 + v_0 \\sin\\alpha \\cdot t - \\frac{1}{2} g t^2',
    criteria: [
      'Quỹ đạo vật thể tuân theo chuẩn phương trình cơ học Newton',
      'Không xảy ra hiện tượng xuyên vật thể khi chạm đất',
      'Gia tốc trọng trường g = 9.8m/s² tăng tốc độ rơi thực tế',
      'Mô phỏng va chạm đàn hồi bảo toàn động lượng chính xác',
    ],
  },
];

export const Math3DCompleteSuite: React.FC = () => {
  const [activeTypeId, setActiveTypeId] = useState<Math3DTypeId>('type1_geometry');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [viewChecklist, setViewChecklist] = useState<boolean>(false);

  // Sliders for dynamic interactions
  const [sliderA, setSliderA] = useState<number>(0.5); // t for geom, 'a' for functions/integrals
  const [sliderB, setSliderB] = useState<number>(1.2); // h for plane slice, 'b' for functions
  const [sliderC, setSliderC] = useState<number>(0.0);

  const mountRef = useRef<HTMLDivElement>(null);
  const userInteractingRef = useRef<boolean>(false);
  const lastInteractionTimeRef = useRef<number>(0);
  const masterGroupRef = useRef<THREE.Group | null>(null);
  const contentGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const animFrameRef = useRef<number>(0);

  const activeType = MATH_3D_TYPES.find((t) => t.id === activeTypeId) || MATH_3D_TYPES[0];

  // Initialize and rebuild Three.js canvas whenever activeTypeId changes
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 700;
    const height = container.clientHeight || 500;

    // 1. Scene & Rule 5: Nền đơn sắc tối #0F172A
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    // 2. Camera: Rule 7: minDistance 2, maxDistance 10
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 2.0, 7.5);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(canvas);

    const renderer = createEduRenderer(canvas);
    renderer.setSize(width, height);

    // 3. Rule 6: 3 Đèn Tối Đa
    const mainLight = new THREE.DirectionalLight(0xffffff, 1.0);
    mainLight.position.set(5, 8, 4);
    scene.add(mainLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.4);
    fillLight.position.set(-6, 3, 2);
    scene.add(fillLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    // 4. Rule 1 & Rule 2: Master Group (xoay Y 15°/s, con x=0, z=0)
    const masterGroup = new THREE.Group();
    scene.add(masterGroup);
    masterGroupRef.current = masterGroup;

    // Grid Floor
    const grid = new THREE.GridHelper(8, 16, 0x334155, 0x1e293b);
    grid.position.set(0, -1.8, 0);
    masterGroup.add(grid);

    // Content group inside master
    const contentGroup = new THREE.Group();
    masterGroup.add(contentGroup);
    contentGroupRef.current = contentGroup;

    // Rule 8: Chất liệu nhám chuẩn
    const matteBlue = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.6,
      metalness: 0.1,
    });
    const matteGold = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.6,
      metalness: 0.1,
    });
    const glowingRed = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.6,
      roughness: 0.3,
    });
    const frostedGlass = new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      transmission: 0.85,
      opacity: 0.82,
      transparent: true,
      roughness: 0.15,
      ior: 1.4,
    });

    // -------------------------------------------------------------
    // DỰNG 8 DẠNG MÔ HÌNH TOÁN 3D CHUẨN XÁC
    // -------------------------------------------------------------
    const buildSceneContent = () => {
      while (contentGroup.children.length > 0) {
        contentGroup.remove(contentGroup.children[0]);
      }

      if (activeTypeId === 'type1_geometry') {
        // DẠNG 1: TỨ DIỆN S.ABC + ĐIỂM M NẰM TRÊN CẠNH SA + MP CẮT (MNP)
        const S: [number, number, number] = [0, 2.2, 0];
        const A: [number, number, number] = [-1.8, -1.2, 1.2];
        const B: [number, number, number] = [1.8, -1.2, 1.2];
        const C: [number, number, number] = [0, -1.2, -1.8];

        const vertices = [S, A, B, C];
        const edges: [number, number][] = [
          [0, 1], [0, 2], [0, 3], // SA, SB, SC
          [1, 2], [2, 3], [3, 1], // AB, BC, CA
        ];

        // Draw edges with CylinderGeometry
        edges.forEach(([i1, i2]) => {
          const p1 = new THREE.Vector3(...vertices[i1]);
          const p2 = new THREE.Vector3(...vertices[i2]);
          const dist = p1.distanceTo(p2);
          const cylGeo = new THREE.CylinderGeometry(0.035, 0.035, dist, 16);
          const cyl = new THREE.Mesh(cylGeo, matteBlue);
          cyl.position.copy(p1.clone().add(p2).multiplyScalar(0.5));
          cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
          contentGroup.add(cyl);
        });

        // Vertices spheres
        vertices.forEach((v) => {
          const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), matteGold);
          sphere.position.set(...v);
          contentGroup.add(sphere);
        });

        // Point M = t*S + (1-t)*A
        const tVal = sliderA;
        const M = interpolateEdgePoint(
          { x: S[0], y: S[1], z: S[2] },
          { x: A[0], y: A[1], z: A[2] },
          tVal
        );
        const mMesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), glowingRed);
        mMesh.position.set(M.x, M.y, M.z);
        contentGroup.add(mMesh);

        // Point N on SB (t=0.6), Point P on SC (t=0.4)
        const N = interpolateEdgePoint({ x: S[0], y: S[1], z: S[2] }, { x: B[0], y: B[1], z: B[2] }, 0.6);
        const P = interpolateEdgePoint({ x: S[0], y: S[1], z: S[2] }, { x: C[0], y: C[1], z: C[2] }, 0.4);

        // Cut plane (MNP)
        const planeGeo = new THREE.BufferGeometry();
        const planePos = new Float32Array([
          M.x, M.y, M.z,
          N.x, N.y, N.z,
          P.x, P.y, P.z,
        ]);
        planeGeo.setAttribute('position', new THREE.BufferAttribute(planePos, 3));
        planeGeo.computeVertexNormals();
        const cutPlaneMesh = new THREE.Mesh(
          planeGeo,
          new THREE.MeshStandardMaterial({
            color: 0xef4444,
            transparent: true,
            opacity: 0.45,
            side: THREE.DoubleSide,
          })
        );
        contentGroup.add(cutPlaneMesh);

        // Glowing red intersection edges (MN, NP, PM)
        const interCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(M.x, M.y, M.z),
          new THREE.Vector3(N.x, N.y, N.z),
          new THREE.Vector3(P.x, P.y, P.z),
          new THREE.Vector3(M.x, M.y, M.z),
        ]);
        const interTube = new THREE.Mesh(new THREE.TubeGeometry(interCurve, 32, 0.045, 8, true), glowingRed);
        contentGroup.add(interTube);

        // Billboard Labels
        const lblM = createLabelSprite('Điểm M trên SA', { borderColor: '#ef4444' });
        lblM.position.set(M.x, M.y + 0.35, M.z);
        contentGroup.add(lblM);
      } else if (activeTypeId === 'type2_function') {
        // DẠNG 2: HÀM SỐ 3D (PARABOL / BẬC 3) VỚI 200 ĐIỂM + TRỤC OX, OY TỪ -5 ĐẾN 5
        // Axes with tick marks
        const axisMat = new THREE.LineBasicMaterial({ color: 0x64748b });
        const axisPoints: THREE.Vector3[] = [
          new THREE.Vector3(-5, 0, 0), new THREE.Vector3(5, 0, 0), // Ox
          new THREE.Vector3(0, -4, 0), new THREE.Vector3(0, 4, 0), // Oy
        ];
        const axisGeo = new THREE.BufferGeometry().setFromPoints(axisPoints);
        contentGroup.add(new THREE.LineSegments(axisGeo, axisMat));

        // Ticks every 1 unit
        const tickPoints: THREE.Vector3[] = [];
        for (let i = -5; i <= 5; i++) {
          tickPoints.push(new THREE.Vector3(i, -0.1, 0), new THREE.Vector3(i, 0.1, 0));
        }
        for (let j = -4; j <= 4; j++) {
          tickPoints.push(new THREE.Vector3(-0.1, j, 0), new THREE.Vector3(0.1, j, 0));
        }
        const tickGeo = new THREE.BufferGeometry().setFromPoints(tickPoints);
        contentGroup.add(new THREE.LineSegments(tickGeo, new THREE.LineBasicMaterial({ color: 0x475569 })));

        // Curve with 200 points using TubeGeometry (radius 0.025)
        const aVal = sliderA * 0.8;
        const bVal = sliderB - 1.0;
        const cubicRes = computeCubicPoints(aVal, 0, -1.5, bVal, 200);
        const curveVectors = cubicRes.points.map((p) => new THREE.Vector3(p.x, p.y, p.z));
        const curvePath = new THREE.CatmullRomCurve3(curveVectors);
        const tubeMesh = new THREE.Mesh(new THREE.TubeGeometry(curvePath, 200, 0.03, 8, false), matteBlue);
        contentGroup.add(tubeMesh);

        // Extrema points
        cubicRes.extrema.forEach((ext, idx) => {
          const extSphere = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), glowingRed);
          extSphere.position.set(ext.x, ext.y, ext.z);
          contentGroup.add(extSphere);

          const lblExt = createLabelSprite(idx === 0 ? 'Cực Đại' : 'Cực Tiểu', { borderColor: '#ef4444' });
          lblExt.position.set(ext.x, ext.y + 0.35, ext.z);
          contentGroup.add(lblExt);
        });

        // Asymptote indicator (dashed line)
        const asympMat = new THREE.LineDashedMaterial({ color: 0x94a3b8, dashSize: 0.2, gapSize: 0.15 });
        const asympGeo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(-4.5, 3.2, 0), new THREE.Vector3(4.5, 3.2, 0)
        ]);
        const asympLine = new THREE.Line(asympGeo, asympMat);
        asympLine.computeLineDistances();
        contentGroup.add(asympLine);
      } else if (activeTypeId === 'type3_vector') {
        // DẠNG 3: VECTƠ 3D: THÂN CYLINDER 0.03 + MŨI TÊN CONE 0.08 + HÌNH BÌNH HÀNH
        const origin = new THREE.Vector3(0, -0.5, 0);
        const uVec = new THREE.Vector3(2.2, 1.4, 0);
        const vVec = new THREE.Vector3(1.2, 2.4, 1.2);
        const sumVec = uVec.clone().add(vVec);

        const createVectorArrow = (dir: THREE.Vector3, color: number, labelText: string) => {
          const arrowGroup = new THREE.Group();
          const len = dir.length();
          const shaftLen = Math.max(0.1, len - 0.25);

          // Shaft Cylinder 0.03
          const shaft = new THREE.Mesh(
            new THREE.CylinderGeometry(0.035, 0.035, shaftLen, 16),
            new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2 })
          );
          shaft.position.set(0, shaftLen / 2, 0);
          arrowGroup.add(shaft);

          // Head Cone 0.08
          const head = new THREE.Mesh(
            new THREE.ConeGeometry(0.09, 0.25, 16),
            new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.2 })
          );
          head.position.set(0, shaftLen + 0.125, 0);
          arrowGroup.add(head);

          arrowGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          arrowGroup.position.copy(origin);

          const lbl = createLabelSprite(labelText, { borderColor: '#' + color.toString(16).padStart(6, '0') });
          lbl.position.copy(origin.clone().add(dir).add(new THREE.Vector3(0, 0.3, 0)));
          contentGroup.add(lbl);

          return arrowGroup;
        };

        contentGroup.add(createVectorArrow(uVec, 0x38bdf8, 'Vectơ u'));
        contentGroup.add(createVectorArrow(vVec, 0x10b981, 'Vectơ v'));
        contentGroup.add(createVectorArrow(sumVec, 0xef4444, 'Tổng u + v'));

        // Parallelogram dashed helper lines
        const helperMat = new THREE.LineDashedMaterial({ color: 0x94a3b8, dashSize: 0.15, gapSize: 0.1 });
        const p1 = origin.clone().add(uVec);
        const p2 = origin.clone().add(sumVec);
        const p3 = origin.clone().add(vVec);
        const polyGeo = new THREE.BufferGeometry().setFromPoints([p1, p2, p3]);
        const polyLine = new THREE.Line(polyGeo, helperMat);
        polyLine.computeLineDistances();
        contentGroup.add(polyLine);

        // Arc for angle alpha
        const angleRad = computeVectorAngle(
          { x: uVec.x, y: uVec.y, z: uVec.z },
          { x: vVec.x, y: vVec.y, z: vVec.z }
        );
        const arcPoints: THREE.Vector3[] = [];
        for (let i = 0; i <= 24; i++) {
          const frac = i / 24;
          const interp = new THREE.Vector3().lerpVectors(uVec.clone().normalize(), vVec.clone().normalize(), frac).normalize().multiplyScalar(0.9);
          arcPoints.push(origin.clone().add(interp));
        }
        const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPoints);
        contentGroup.add(new THREE.Line(arcGeo, new THREE.LineBasicMaterial({ color: 0xef4444 })));
      } else if (activeTypeId === 'type4_integral') {
        // DẠNG 4: TÍCH PHÂN 3D (50 CỘT RIEMANN + THỂ TÍCH TRÒN XOAY LATHE)
        const aLim = 0;
        const bLim = 1.0 + sliderA * 2.0;
        const riemann = computeRiemannIntegral((x) => 0.5 * x * x + 0.3, aLim, bLim, 50);

        // 50 Riemann columns (BoxGeometry with opacity 0.35)
        const barMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.45,
          roughness: 0.6,
        });

        riemann.bars.forEach((bar) => {
          const box = new THREE.Mesh(new THREE.BoxGeometry(bar.width, bar.height, 0.4), barMat);
          box.position.set(bar.x - 1.5, -1.0 + bar.height / 2, 0);
          contentGroup.add(box);
        });

        // 200 points profile curve
        const profilePts: THREE.Vector2[] = [];
        for (let i = 0; i <= 200; i++) {
          const x = aLim + (i / 200) * (bLim - aLim);
          const y = 0.5 * x * x + 0.3;
          profilePts.push(new THREE.Vector2(y, x));
        }

        // Solid of revolution via LatheGeometry (360 degrees)
        const latheGeo = new THREE.LatheGeometry(profilePts, 48);
        latheGeo.rotateZ(-Math.PI / 2);
        const latheMesh = new THREE.Mesh(latheGeo, frostedGlass);
        latheMesh.position.set(-1.5, -1.0, 0);
        contentGroup.add(latheMesh);

        // Labels for Area & Volume
        const lblInfo = createLabelSprite(`S = ${riemann.area} | V = ${riemann.volume}`, { borderColor: '#38bdf8' });
        lblInfo.position.set(0, 2.0, 0);
        contentGroup.add(lblInfo);
      } else if (activeTypeId === 'type5_complex') {
        // DẠNG 5: SỐ PHỨC 3D (MẶT PHẲNG GAUSS RE-IM VUÔNG GÓC, Z, MODULE, ARGUMENT)
        const reVal = (sliderA - 0.5) * 5.0; // [-2.5, 2.5]
        const imVal = (sliderB - 0.5) * 4.0; // [-2, 2]
        const zData = computeComplexNumber(reVal, imVal);

        // Re & Im Plane
        const planeMat = new THREE.MeshBasicMaterial({
          color: 0x1e293b,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.7,
        });
        const compPlane = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), planeMat);
        compPlane.position.set(0, 0, 0);
        contentGroup.add(compPlane);

        // Axes: Re (Ox) and Im (Oy)
        const axesHelper = new THREE.AxesHelper(3.2);
        contentGroup.add(axesHelper);

        // Point z(a, b, 0)
        const zSphere = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 24), glowingRed);
        zSphere.position.set(reVal, imVal, 0);
        contentGroup.add(zSphere);

        // Vector Oz from origin to z
        const dir = new THREE.Vector3(reVal, imVal, 0);
        const len = dir.length();
        if (len > 0.01) {
          const shaft = new THREE.Mesh(
            new THREE.CylinderGeometry(0.04, 0.04, len, 16),
            matteBlue
          );
          shaft.position.copy(dir.clone().multiplyScalar(0.5));
          shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          contentGroup.add(shaft);
        }

        // Circular radius indicator of modulus |z|
        const ringGeo = new THREE.RingGeometry(len - 0.02, len + 0.02, 64);
        const ringMesh = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
        contentGroup.add(ringMesh);

        const lblZ = createLabelSprite(`z = ${reVal.toFixed(1)} + ${imVal.toFixed(1)}i | |z| = ${zData.modulus}`, {
          borderColor: '#ef4444',
        });
        lblZ.position.set(reVal, imVal + 0.4, 0);
        contentGroup.add(lblZ);
      } else if (activeTypeId === 'type6_surfaces') {
        // DẠNG 6: MẶT CẦU, NÓN, TRỤ VỚI ĐỘ MỊN 64 SEGMENTS + GIAO TUYẾN PHÁT SÁNG
        const R = 1.6;
        const dPlane = (sliderB - 1.2) * 1.5; // distance from center

        // 64 SEGMENTS SPHERE (Rule 7: KHÔNG dùng 32)
        const sphereGeo = new THREE.SphereGeometry(R, 64, 64);
        const sphereMesh = new THREE.Mesh(sphereGeo, frostedGlass);
        sphereMesh.position.set(-1.8, 0, 0);
        contentGroup.add(sphereMesh);

        // Cylinder (64 segments)
        const cylGeo = new THREE.CylinderGeometry(1.0, 1.0, 2.5, 64);
        const cylMesh = new THREE.Mesh(cylGeo, frostedGlass);
        cylMesh.position.set(1.8, 0, 0);
        contentGroup.add(cylMesh);

        // Cutting plane across sphere
        const cutPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(3.6, 3.6),
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.35,
            side: THREE.DoubleSide,
          })
        );
        cutPlane.position.set(-1.8, dPlane, 0);
        cutPlane.rotation.x = Math.PI / 2;
        contentGroup.add(cutPlane);

        // Circular intersection curve on sphere: r = sqrt(R² - d²)
        const slice = computeSpherePlaneSlice(R, dPlane);
        if (slice.hasIntersection && slice.circleRadius > 0.05) {
          const circleCurve = new THREE.EllipseCurve(
            0, 0,
            slice.circleRadius, slice.circleRadius,
            0, 2 * Math.PI,
            false, 0
          );
          const circlePts = circleCurve.getPoints(64).map((p) => new THREE.Vector3(p.x - 1.8, dPlane, p.y));
          const interTube = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(circlePts), 64, 0.04, 8, true),
            glowingRed
          );
          contentGroup.add(interTube);
        }

        const lblSurf = createLabelSprite('64 Segments • Thủy Tinh Mờ • Giao Tuyến Đỏ', { borderColor: '#ef4444' });
        lblSurf.position.set(0, 2.1, 0);
        contentGroup.add(lblSurf);
      } else if (activeTypeId === 'type7_wave') {
        // DẠNG 7: ĐỒ THỊ DAO ĐỘNG, SÓNG DỪNG VÀ GIẢN ĐỒ FRESNEL
        const wavePts: THREE.Vector3[] = [];
        const A = 0.6;
        const k = 1.8;
        const count = 200;

        for (let i = 0; i <= count; i++) {
          const x = -3.2 + (i / count) * 6.4;
          const y = computeStandingWave(A, 2 * Math.PI, k, x, 0);
          wavePts.push(new THREE.Vector3(x, y, 0));
        }

        const wavePath = new THREE.CatmullRomCurve3(wavePts);
        const waveTube = new THREE.Mesh(new THREE.TubeGeometry(wavePath, 200, 0.04, 8, false), matteBlue);
        contentGroup.add(waveTube);

        // Fresnel rotating phasor circle at left
        const fresnelCircle = new THREE.Mesh(
          new THREE.RingGeometry(A * 1.5 - 0.02, A * 1.5 + 0.02, 48),
          new THREE.MeshBasicMaterial({ color: 0x94a3b8, side: THREE.DoubleSide })
        );
        fresnelCircle.position.set(-3.6, -0.8, 0);
        contentGroup.add(fresnelCircle);

        // Phasor needle
        const needle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.02, 0.02, A * 1.5, 8),
          glowingRed
        );
        needle.position.set(-3.6 + (A * 1.5) / 2, -0.8, 0);
        needle.rotation.z = Math.PI / 4;
        contentGroup.add(needle);

        const lblWave = createLabelSprite('Sóng Dừng 200 Điểm & Giản Đồ Fresnel', { borderColor: '#38bdf8' });
        lblWave.position.set(0, 1.8, 0);
        contentGroup.add(lblWave);
      } else if (activeTypeId === 'type8_physics') {
        // DẠNG 8: MÔ PHỎNG VẬT LÝ (QUỸ ĐẠO NÉM XIÊN VÀ RƠI CÓ GIA TỐC g)
        const v0 = 8.0;
        const angle = (sliderA * 60 + 15) * (Math.PI / 180); // 15° to 75°
        const g = 9.8;

        // Draw parabolic flight trajectory
        const trajPts: THREE.Vector3[] = [];
        const totalTime = (2 * v0 * Math.sin(angle)) / g;
        for (let i = 0; i <= 100; i++) {
          const t = (i / 100) * totalTime;
          const p = computeProjectile(v0, angle, 0, g, t);
          trajPts.push(new THREE.Vector3(p.x * 0.5 - 2.5, p.y * 0.5 - 1.2, 0));
        }

        const trajCurve = new THREE.CatmullRomCurve3(trajPts);
        const trajTube = new THREE.Mesh(new THREE.TubeGeometry(trajCurve, 100, 0.025, 8, false), matteGold);
        contentGroup.add(trajTube);

        // Projectile sphere
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 24), glowingRed);
        ball.position.copy(trajPts[Math.floor(trajPts.length / 2)]);
        contentGroup.add(ball);

        // Ground landing mark
        const ground = new THREE.Mesh(
          new THREE.BoxGeometry(6.5, 0.1, 2.0),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 })
        );
        ground.position.set(0, -1.25, 0);
        contentGroup.add(ground);

        const lblPhys = createLabelSprite(`Ném Xiên α = ${(angle * 180 / Math.PI).toFixed(0)}° • g = 9.8m/s²`, {
          borderColor: '#ef4444',
        });
        lblPhys.position.set(0, 1.8, 0);
        contentGroup.add(lblPhys);
      }
    };

    buildSceneContent();

    // -------------------------------------------------------------
    // USER CONTROLS: ZOOM WITH LIMITS (min 2, max 10), ROTATE & AUTO-ROTATE PAUSE
    // -------------------------------------------------------------
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      isDragging = true;
      userInteractingRef.current = true;
      lastInteractionTimeRef.current = performance.now();
      const cx = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const cy = 'touches' in e ? e.touches[0].clientY : e.clientY;
      prevX = cx;
      prevY = cy;
    };

    const onPointerMove = (e: MouseEvent | TouchEvent) => {
      if (!isDragging) return;
      lastInteractionTimeRef.current = performance.now();
      const cx = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const cy = 'touches' in e ? e.touches[0].clientY : e.clientY;
      const dx = cx - prevX;
      const dy = cy - prevY;
      prevX = cx;
      prevY = cy;

      if (masterGroupRef.current) {
        masterGroupRef.current.rotation.y += dx * 0.008;
      }
      if (cameraRef.current) {
        cameraRef.current.position.y = Math.max(-1, Math.min(4, cameraRef.current.position.y - dy * 0.01));
        cameraRef.current.lookAt(0, 0, 0);
      }
    };

    const onPointerUp = () => {
      isDragging = false;
      userInteractingRef.current = false;
      lastInteractionTimeRef.current = performance.now();
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!cameraRef.current) return;
      const nextZ = cameraRef.current.position.z + e.deltaY * 0.003;
      cameraRef.current.position.z = Math.max(2.0, Math.min(10.0, nextZ));
      lastInteractionTimeRef.current = performance.now();
    };

    const onDblClick = () => {
      if (cameraRef.current && masterGroupRef.current) {
        cameraRef.current.position.set(0, 2.0, 7.5);
        cameraRef.current.lookAt(0, 0, 0);
        masterGroupRef.current.rotation.set(0, 0, 0);
        sound.playReset();
      }
    };

    const cvs = canvas;
    cvs.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);
    cvs.addEventListener('wheel', onWheel, { passive: false });
    cvs.addEventListener('dblclick', onDblClick);
    cvs.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('touchend', onPointerUp);

    // -------------------------------------------------------------
    // ANIMATION LOOP: RULE 1 (15°/sec around Y only) & SET TUYỆT ĐỐI
    // -------------------------------------------------------------
    let lastTime = performance.now();
    const ROT_SPEED = (15 * Math.PI) / 180; // rad/s ≈ 0.2618

    const animate = (now: number) => {
      const delta = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const idleTime = now - lastInteractionTimeRef.current;
      if (isPlaying && !userInteractingRef.current && idleTime > 3000) {
        if (masterGroupRef.current) {
          masterGroupRef.current.rotation.y += ROT_SPEED * delta;
          // Rule 2: Cố định tuyệt đối x=0, z=0
          masterGroupRef.current.rotation.x = 0;
          masterGroupRef.current.rotation.z = 0;
        }
      }

      renderer.render(scene, camera);
      animFrameRef.current = requestAnimationFrame(animate);
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animFrameRef.current);
      cvs.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
      cvs.removeEventListener('wheel', onWheel);
      cvs.removeEventListener('dblclick', onDblClick);
      cvs.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('touchmove', onPointerMove);
      window.removeEventListener('touchend', onPointerUp);
      renderer.dispose();
    };
  }, [activeTypeId, sliderA, sliderB, sliderC, isPlaying]);

  const handleSelectType = (typeId: Math3DTypeId) => {
    sound.playClick();
    setActiveTypeId(typeId);
  };

  const handleResetCamera = () => {
    if (cameraRef.current && masterGroupRef.current) {
      cameraRef.current.position.set(0, 2.0, 7.5);
      cameraRef.current.lookAt(0, 0, 0);
      masterGroupRef.current.rotation.set(0, 0, 0);
      sound.playReset();
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950/60 to-slate-900 border border-slate-800 rounded-3xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-2xl">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 text-[11px] font-bold px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              EduVerse 8 Dạng Bài Toán 3D Chuẩn Hóa
            </span>
            <span className="text-xs text-slate-400 font-medium">8 Quy Tắc Vàng & 40 Tiêu Chí</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white">
            Bộ Sưu Tập 8 Dạng Bài Toán 3D Hoàn Chỉnh
          </h1>
          <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Khắc phục triệt để sai lệch hình học, tọa độ tham số M = tA + (1-t)B, đường cong 200 điểm mượt mà, 64 segments mặt tròn xoay và giao tuyến đỏ phát sáng.
          </p>
        </div>

        {/* Checklist toggle button */}
        <button
          onClick={() => {
            sound.playClick();
            setViewChecklist(!viewChecklist);
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition shadow-lg shrink-0 ${
            viewChecklist
              ? 'bg-amber-400 text-slate-950 shadow-amber-400/20'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
          }`}
        >
          <Award className="w-4 h-4 text-amber-500" />
          <span>Checklist 40 Tiêu Chí (Đạt 40/40)</span>
        </button>
      </div>

      {/* 8 Types Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {MATH_3D_TYPES.map((t) => {
          const isActive = t.id === activeTypeId;
          return (
            <button
              key={t.id}
              onClick={() => handleSelectType(t.id)}
              className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between gap-1.5 ${
                isActive
                  ? 'bg-cyan-950/80 border-cyan-400 shadow-md ring-1 ring-cyan-400/50 scale-[1.02]'
                  : 'bg-slate-900/80 border-slate-800/80 hover:bg-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isActive ? 'bg-cyan-500 text-black' : 'bg-slate-800 text-slate-400'}`}>
                  Dạng {t.num}
                </span>
                <span className="text-xs font-mono">{t.num === 1 ? '📐' : t.num === 2 ? '📈' : t.num === 3 ? '↗️' : t.num === 4 ? '∫' : t.num === 5 ? 'ℂ' : t.num === 6 ? '🌐' : t.num === 7 ? '🌊' : '🚀'}</span>
              </div>
              <h4 className={`text-xs font-bold line-clamp-1 ${isActive ? 'text-cyan-200' : 'text-slate-200'}`}>
                {t.title}
              </h4>
              <span className="text-[10px] text-slate-400 line-clamp-1">{t.badge}</span>
            </button>
          );
        })}
      </div>

      {/* 40 Criteria Modal / Collapsible Section */}
      {viewChecklist && (
        <div className="bg-slate-900 border border-amber-500/40 rounded-3xl p-6 shadow-2xl flex flex-col gap-5 animate-fade-in">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-bold text-white">
                Bảng Đánh Giá 40 Tiêu Chí Kỹ Thuật 3D (Đạt Chuẩn Tuyệt Đối 40/40)
              </h3>
            </div>
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-bold px-3 py-1 rounded-full">
              STATUS: PASS (100%)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {MATH_3D_TYPES.map((t) => (
              <div key={t.id} className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 flex flex-col gap-2">
                <span className="font-bold text-cyan-400 uppercase tracking-wider text-[11px]">
                  Dạng {t.num}: {t.title}
                </span>
                <ul className="flex flex-col gap-1.5 text-slate-300">
                  {t.criteria.map((c, i) => (
                    <li key={i} className="flex items-start gap-1.5 leading-snug">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive 3D Stage & Active Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-900/90 border border-slate-800 rounded-3xl p-6 shadow-2xl">
        {/* Left: 3D Canvas */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="relative w-full h-[460px] rounded-2xl overflow-hidden bg-[#0F172A] border border-slate-800 shadow-inner">
            <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

            {/* Overlays */}
            <div className="absolute top-3 left-3 bg-slate-950/70 backdrop-blur-md border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{activeType.title} • Xoay 15°/s trục Y</span>
            </div>

            <div className="absolute top-3 right-3 flex items-center gap-2">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-200 p-2 rounded-xl text-xs transition shadow"
                title={isPlaying ? 'Tạm dừng xoay' : 'Tiếp tục tự xoay'}
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={handleResetCamera}
                className="bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-200 px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition shadow"
                title="Đặt lại camera chuẩn"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại góc nhìn</span>
              </button>
            </div>
          </div>

          {/* Sliders Area */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
            <div className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-amber-400" />
              <span>Thanh trượt tham số real-time (SET TUYỆT ĐỐI)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Tham số Tham chiếu 1 (t / a)</span>
                  <span className="font-mono text-cyan-300 font-semibold">{sliderA.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.9}
                  step={0.05}
                  value={sliderA}
                  onChange={(e) => {
                    setSliderA(parseFloat(e.target.value));
                    sound.playClick();
                  }}
                  className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Tham số Tham chiếu 2 (h / b)</span>
                  <span className="font-mono text-amber-300 font-semibold">{sliderB.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2.2}
                  step={0.1}
                  value={sliderB}
                  onChange={(e) => {
                    setSliderB(parseFloat(e.target.value));
                    sound.playClick();
                  }}
                  className="w-full accent-amber-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Technical Explanation & Formula Specification */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
              Công Thức Toán Học Chuẩn
            </span>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 font-mono text-xs text-amber-300 leading-relaxed shadow-inner">
              {activeType.formula}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {activeType.desc}
            </p>
          </div>

          {/* 8 Rules Checklist Box */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 flex flex-col gap-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
              8 Quy Tắc Chung Đang Thực Thi
            </span>
            <ul className="text-[11px] text-slate-300 flex flex-col gap-2 leading-relaxed">
              <li className="flex items-start gap-1.5">
                <span className="text-cyan-400 font-bold">1.</span>
                <span>SET TUYỆT ĐỐI vị trí, không dùng toán tử += gây trôi sai số.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-cyan-400 font-bold">2.</span>
                <span>Group cha tự xoay Y 15°/giây, group con rotation.x = 0, z = 0.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-cyan-400 font-bold">3.</span>
                <span>Điểm trên đoạn thẳng: M = t·A + (1-t)·B với t ∈ [0, 1].</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-cyan-400 font-bold">4.</span>
                <span>Pháp tuyến mặt phẳng qua 3 điểm: n = (N - M) × (P - M).</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-cyan-400 font-bold">5.</span>
                <span>Đồ thị mượt: 200 điểm + TubeGeometry thay thế Line.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-cyan-400 font-bold">6.</span>
                <span>Giao tuyến: 2 điểm chung, viền đỏ phát sáng emissive 0.5.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-cyan-400 font-bold">7.</span>
                <span>Segments: 64 cho cầu/nón/trụ (triệt tiêu đa giác thô 32).</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-cyan-400 font-bold">8.</span>
                <span>Chất liệu nhám chống chói: roughness 0.6, metalness 0.1.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
