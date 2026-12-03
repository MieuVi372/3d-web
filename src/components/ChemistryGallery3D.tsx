import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createEduRenderer,
  createMatteAtomMaterial,
  createMatteMetalMaterial,
  createLabelSprite,
} from '../utils/threeHelpers';
import { sound } from '../utils/soundEffects';
import {
  Atom,
  Grid,
  Link,
  Flame,
  Wine,
  FlaskRound,
  ShieldAlert,
  BatteryCharging,
  Layers,
  Sparkles,
  Info,
  RotateCcw,
} from 'lucide-react';

export type ChemModelType =
  | 'p20_bohr'
  | 'p21_periodic'
  | 'p22_bonds'
  | 'p23_hydrocarbons'
  | 'p24_alcohol_phenol'
  | 'p25_aldehyde_acid'
  | 'p26_metal_lattice'
  | 'p27_corrosion'
  | 'p28_electrolysis';

interface ChemModelMeta {
  id: ChemModelType;
  grade: '10' | '11' | '12';
  title: string;
  subtitle: string;
  promptNum: number;
  label: string;
  icon: any;
  color: string;
}

const CHEM_MODELS: ChemModelMeta[] = [
  {
    id: 'p20_bohr',
    grade: '10',
    title: 'Cấu Tạo Nguyên Tử Bohr',
    subtitle: 'Hạt nhân proton + neutron & 3 lớp orbital electron',
    promptNum: 20,
    label: 'Z = p = e',
    icon: Atom,
    color: 'from-amber-500 to-red-500',
  },
  {
    id: 'p21_periodic',
    grade: '10',
    title: 'Bảng Tuần Hoàn 3D Nổi',
    subtitle: 'Khối lập phương phân loại kim loại, phi kim & khí hiếm',
    promptNum: 21,
    label: 'Chu kỳ = số lớp e',
    icon: Grid,
    color: 'from-blue-500 to-indigo-500',
  },
  {
    id: 'p22_bonds',
    grade: '10',
    title: '3 Loại Liên Kết Hóa Học',
    subtitle: 'Liên kết Ion, Cộng hóa trị & Kim loại cạnh nhau',
    promptNum: 22,
    label: 'Ion • CHT • Kim Loại',
    icon: Link,
    color: 'from-emerald-500 to-teal-500',
  },
  {
    id: 'p23_hydrocarbons',
    grade: '11',
    title: 'Ankan, Anken, Ankin',
    subtitle: 'CH₄ (đơn vàng), C₂H₄ (đôi cam), C₂H₂ (ba đỏ)',
    promptNum: 23,
    label: 'Đơn (vàng) • Đôi (cam) • Ba (đỏ)',
    icon: Flame,
    color: 'from-orange-500 to-amber-500',
  },
  {
    id: 'p24_alcohol_phenol',
    grade: '11',
    title: 'Ancol & Phenol',
    subtitle: 'Ethanol C₂H₅OH và Phenol C₆H₅OH nhóm -OH phát sáng đỏ',
    promptNum: 24,
    label: '-OH phát sáng đỏ',
    icon: Wine,
    color: 'from-rose-500 to-pink-500',
  },
  {
    id: 'p25_aldehyde_acid',
    grade: '11',
    title: 'Andehit & Axit Cacboxylic',
    subtitle: 'Nhóm -CHO phát sáng vàng và -COOH phát sáng đỏ',
    promptNum: 25,
    label: '-CHO (vàng) & -COOH (đỏ)',
    icon: FlaskRound,
    color: 'from-yellow-500 to-lime-500',
  },
  {
    id: 'p26_metal_lattice',
    grade: '12',
    title: 'Kim Loại & Biển Electron',
    subtitle: 'Mạng tinh thể cation đỏ & biển e⁻ tự do chuyển động',
    promptNum: 26,
    label: 'e⁻ tự do (Biển electron)',
    icon: Layers,
    color: 'from-red-500 to-rose-600',
  },
  {
    id: 'p27_corrosion',
    grade: '12',
    title: 'Ăn Mòn Kim Loại (Rỉ Sắt)',
    subtitle: 'Fe xám bị O₂ & H₂O tấn công tạo gỉ Fe₂O₃·nH₂O',
    promptNum: 27,
    label: 'Fe → Fe²⁺ + 2e⁻',
    icon: ShieldAlert,
    color: 'from-amber-700 to-orange-800',
  },
  {
    id: 'p28_electrolysis',
    grade: '12',
    title: 'Bình Điện Phân',
    subtitle: 'Anot (+) hút ion âm, Catot (-) nhận ion dương & nhận e⁻',
    promptNum: 28,
    label: 'Catot (-) ← ion dương',
    icon: BatteryCharging,
    color: 'from-cyan-500 to-blue-600',
  },
];

export const ChemistryGallery3D: React.FC = () => {
  const [activeModel, setActiveModel] = useState<ChemModelType>('p20_bohr');
  const [filterGrade, setFilterGrade] = useState<'all' | '10' | '11' | '12'>('all');

  // Interactive controls per model
  const [bohrZ, setBohrZ] = useState<number>(6); // Carbon by default
  const [metalElecSpeed, setMetalElecSpeed] = useState<number>(1.0);
  const [corrosionStage, setCorrosionStage] = useState<number>(1.0); // 0 to 2
  const [electrolysisVoltage, setElectrolysisVoltage] = useState<number>(1.2);

  const canvasMountRef = useRef<HTMLDivElement>(null);
  const userInteractingRef = useRef<boolean>(false);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const currentMeta = CHEM_MODELS.find((m) => m.id === activeModel) || CHEM_MODELS[0];

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a); // Dark #0F172A

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 7.0);
    camera.lookAt(0, -0.05, 0);

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const renderer = createEduRenderer(canvas);
    renderer.setSize(width, height);

    // 3 Standard Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
    dirLight.position.set(6, 8, 5);
    scene.add(dirLight);

    const pointLight = new THREE.PointLight(0x38bdf8, 0.5, 18);
    pointLight.position.set(-5, -2, 4);
    scene.add(pointLight);

    // Master rotating group (15°/second = ~0.0044 rad/frame at 60fps)
    const masterGroup = new THREE.Group();
    scene.add(masterGroup);

    // Reusable Materials (Matte, non-plastic per rules)
    const redMat = createMatteAtomMaterial(0xef4444); // Protons / Cations
    const grayMat = createMatteMetalMaterial(0x64748b); // Neutrons / Fe
    const yellowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.1,
      roughness: 0.4,
      emissive: 0xfacc15,
      emissiveIntensity: 0.35,
    }); // Electrons
    const carbonMat = createMatteAtomMaterial(0x1e293b); // Carbon
    const hydrogenMat = createMatteAtomMaterial(0xf8fafc); // Hydrogen
    const oxygenMat = createMatteAtomMaterial(0xef4444); // Oxygen
    const sodiumMat = createMatteAtomMaterial(0xa855f7); // Na
    const chlorineMat = createMatteAtomMaterial(0x22c55e); // Cl

    // Animated objects collection for RAF
    const animatedElectrons: { mesh: THREE.Mesh; radius: number; speed: number; angle: number; tilt: number }[] = [];
    const movingParticles: { mesh: THREE.Mesh; update: (delta: number) => void }[] = [];

    // =========================================================================
    // BUILD CHOSEN MODEL
    // =========================================================================

    // -------------------------------------------------------------------------
    // PROMPT 20: CẤU TẠO NGUYÊN TỬ BOHR
    // -------------------------------------------------------------------------
    if (activeModel === 'p20_bohr') {
      const topLabel = createLabelSprite('Z = p = e', {
        fontSize: 72,
        textColor: '#facc15',
        bgColor: 'rgba(15, 23, 42, 0.9)',
        borderColor: '#facc15',
        borderWidth: 2,
        subText: `Z = ${bohrZ} (p = ${bohrZ}, e = ${bohrZ})`,
        scale: [1.3, 0.65, 1],
      });
      topLabel.position.set(0, 1.85, 0);
      masterGroup.add(topLabel);

      // Nucleus: cluster of protons (red) + neutrons (gray)
      const nucleusGroup = new THREE.Group();
      masterGroup.add(nucleusGroup);

      const clusterCount = Math.max(6, bohrZ * 2);
      const nucleusRadius = 0.45;
      for (let i = 0; i < clusterCount; i++) {
        const phi = Math.acos(-1 + (2 * i) / clusterCount);
        const theta = Math.sqrt(clusterCount * Math.PI) * phi;
        const r = nucleusRadius * (0.6 + Math.random() * 0.4);
        const px = r * Math.sin(phi) * Math.cos(theta);
        const py = r * Math.sin(phi) * Math.sin(theta);
        const pz = r * Math.cos(phi);

        const isProton = i % 2 === 0;
        const sphereGeo = new THREE.SphereGeometry(0.12, 16, 16);
        const sphere = new THREE.Mesh(sphereGeo, isProton ? redMat : grayMat);
        sphere.position.set(px, py, pz);
        nucleusGroup.add(sphere);
      }

      // Orbital shells (K = 2e, L = 8e, M = 8e)
      const shells = [
        { radius: 1.1, eCount: Math.min(2, bohrZ), name: 'K (n=1)' },
        { radius: 1.7, eCount: Math.min(8, Math.max(0, bohrZ - 2)), name: 'L (n=2)' },
        { radius: 2.3, eCount: Math.min(8, Math.max(0, bohrZ - 10)), name: 'M (n=3)' },
      ];

      shells.forEach((shell, sIdx) => {
        if (sIdx > 0 && bohrZ <= 2) return;
        if (sIdx > 1 && bohrZ <= 10) return;

        // Orbital wire ring
        const ringGeo = new THREE.BufferGeometry().setFromPoints(
          new THREE.EllipseCurve(0, 0, shell.radius, shell.radius, 0, Math.PI * 2, false, 0).getPoints(64).map(p => new THREE.Vector3(p.x, 0, p.y))
        );
        const ringMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.45 });
        const ring = new THREE.LineLoop(ringGeo, ringMat);
        // Tilt each orbital slightly for dynamic 3D depth
        ring.rotation.x = sIdx * 0.35;
        ring.rotation.z = sIdx * 0.25;
        masterGroup.add(ring);

        // Orbiting yellow electrons
        for (let e = 0; e < shell.eCount; e++) {
          const eMesh = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), yellowMat);
          masterGroup.add(eMesh);
          animatedElectrons.push({
            mesh: eMesh,
            radius: shell.radius,
            speed: (2.4 - sIdx * 0.5),
            angle: (e / shell.eCount) * Math.PI * 2,
            tilt: sIdx * 0.35,
          });
        }
      });
    }

    // -------------------------------------------------------------------------
    // PROMPT 21: BẢNG TUẦN HOÀN 3D NỔI
    // -------------------------------------------------------------------------
    else if (activeModel === 'p21_periodic') {
      const topLabel = createLabelSprite('Chu kỳ = số lớp e', {
        fontSize: 70,
        textColor: '#38bdf8',
        bgColor: 'rgba(15, 23, 42, 0.9)',
        borderColor: '#38bdf8',
        borderWidth: 2,
        subText: 'Xanh: Kim loại | Vàng: Phi kim | Tím: Khí hiếm',
        scale: [1.6, 0.75, 1],
      });
      topLabel.position.set(0, 1.85, 0);
      masterGroup.add(topLabel);

      // Representative 3D elements in periods 1 to 3
      const sampleElements = [
        // Period 1
        { s: 'H', z: 1, type: 'nonmetal', c: 0, r: 0 },
        { s: 'He', z: 2, type: 'noble', c: 7, r: 0 },
        // Period 2
        { s: 'Li', z: 3, type: 'metal', c: 0, r: 1 },
        { s: 'Be', z: 4, type: 'metal', c: 1, r: 1 },
        { s: 'B', z: 5, type: 'nonmetal', c: 2, r: 1 },
        { s: 'C', z: 6, type: 'nonmetal', c: 3, r: 1 },
        { s: 'N', z: 7, type: 'nonmetal', c: 4, r: 1 },
        { s: 'O', z: 8, type: 'nonmetal', c: 5, r: 1 },
        { s: 'F', z: 9, type: 'nonmetal', c: 6, r: 1 },
        { s: 'Ne', z: 10, type: 'noble', c: 7, r: 1 },
        // Period 3
        { s: 'Na', z: 11, type: 'metal', c: 0, r: 2 },
        { s: 'Mg', z: 12, type: 'metal', c: 1, r: 2 },
        { s: 'Al', z: 13, type: 'metal', c: 2, r: 2 },
        { s: 'Si', z: 14, type: 'nonmetal', c: 3, r: 2 },
        { s: 'P', z: 15, type: 'nonmetal', c: 4, r: 2 },
        { s: 'S', z: 16, type: 'nonmetal', c: 5, r: 2 },
        { s: 'Cl', z: 17, type: 'nonmetal', c: 6, r: 2 },
        { s: 'Ar', z: 18, type: 'noble', c: 7, r: 2 },
      ];

      const colorsByType: Record<string, number> = {
        metal: 0x38bdf8, // Blue/cyan
        nonmetal: 0xfacc15, // Yellow
        noble: 0xa855f7, // Purple
      };

      const tableGroup = new THREE.Group();
      tableGroup.position.set(-2.8, 0.4, 0);
      masterGroup.add(tableGroup);

      sampleElements.forEach((el) => {
        const colHex = colorsByType[el.type];
        const cubeMat = new THREE.MeshStandardMaterial({
          color: colHex,
          metalness: 0.3,
          roughness: 0.4,
          emissive: colHex,
          emissiveIntensity: 0.15,
        });

        const boxGeo = new THREE.BoxGeometry(0.65, 0.65, 0.3);
        const boxMesh = new THREE.Mesh(boxGeo, cubeMat);
        boxMesh.position.set(el.c * 0.8, -el.r * 0.85, 0);
        tableGroup.add(boxMesh);

        // Border line
        const edge = new THREE.LineSegments(
          new THREE.EdgesGeometry(boxGeo),
          new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 })
        );
        boxMesh.add(edge);

        // Symbol label
        const lbl = createLabelSprite(el.s, {
          fontSize: 76,
          textColor: '#ffffff',
          bgColor: 'transparent',
          borderColor: 'transparent',
          subText: `Z=${el.z}`,
          subTextColor: '#e2e8f0',
          scale: [0.55, 0.35, 1],
        });
        lbl.position.set(0, 0, 0.18);
        boxMesh.add(lbl);
      });
    }

    // -------------------------------------------------------------------------
    // PROMPT 22: 3 LOẠI LIÊN KẾT HÓA HỌC
    // -------------------------------------------------------------------------
    else if (activeModel === 'p22_bonds') {
      // 1. Liên kết Ion (Trái - x = -2.8)
      const ionGroup = new THREE.Group();
      ionGroup.position.set(-2.8, 0, 0);
      masterGroup.add(ionGroup);

      const naSphere = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 24), sodiumMat);
      naSphere.position.set(-0.7, 0, 0);
      ionGroup.add(naSphere);
      const naLbl = createLabelSprite('Na⁺', { fontSize: 72, scale: [0.55, 0.35, 1] });
      naLbl.position.set(0, 0, 0.42);
      naSphere.add(naLbl);

      const clSphere = new THREE.Mesh(new THREE.SphereGeometry(0.48, 24, 24), chlorineMat);
      clSphere.position.set(0.7, 0, 0);
      ionGroup.add(clSphere);
      const clLbl = createLabelSprite('Cl⁻', { fontSize: 72, scale: [0.55, 0.35, 1] });
      clLbl.position.set(0, 0, 0.52);
      clSphere.add(clLbl);

      // Flying golden electron from Na to Cl
      const flyingE = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), yellowMat);
      ionGroup.add(flyingE);
      let eProgress = 0;
      movingParticles.push({
        mesh: flyingE,
        update: (dt) => {
          eProgress = (eProgress + dt * 0.8) % 1;
          flyingE.position.x = -0.7 + eProgress * 1.4;
          flyingE.position.y = Math.sin(eProgress * Math.PI) * 0.35;
        },
      });

      const ionLbl = createLabelSprite('Liên kết Ion', {
        fontSize: 60,
        textColor: '#a855f7',
        bgColor: 'rgba(15, 23, 42, 0.9)',
        scale: [1.1, 0.5, 1],
      });
      ionLbl.position.set(0, -1.2, 0);
      ionGroup.add(ionLbl);

      // 2. Liên kết Cộng hóa trị (Giữa - x = 0)
      const covGroup = new THREE.Group();
      covGroup.position.set(0, 0, 0);
      masterGroup.add(covGroup);

      const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 24), hydrogenMat);
      h1.position.set(-0.6, 0, 0);
      covGroup.add(h1);
      const h1Lbl = createLabelSprite('H', { fontSize: 72, textColor: '#0f172a', scale: [0.45, 0.35, 1] });
      h1Lbl.position.set(0, 0, 0.38);
      h1.add(h1Lbl);

      const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 24), hydrogenMat);
      h2.position.set(0.6, 0, 0);
      covGroup.add(h2);
      const h2Lbl = createLabelSprite('H', { fontSize: 72, textColor: '#0f172a', scale: [0.45, 0.35, 1] });
      h2Lbl.position.set(0, 0, 0.38);
      h2.add(h2Lbl);

      // Shared bond tube (Góp chung e-)
      const bondCyl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 1.2, 16),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.2, roughness: 0.3, emissive: 0xfacc15, emissiveIntensity: 0.3 })
      );
      bondCyl.rotation.z = Math.PI / 2;
      covGroup.add(bondCyl);

      const covLbl = createLabelSprite('Cộng Hóa Trị', {
        fontSize: 60,
        textColor: '#38bdf8',
        bgColor: 'rgba(15, 23, 42, 0.9)',
        scale: [1.1, 0.5, 1],
      });
      covLbl.position.set(0, -1.2, 0);
      covGroup.add(covLbl);

      // 3. Liên kết Kim loại (Phải - x = 2.8)
      const metGroup = new THREE.Group();
      metGroup.position.set(2.8, 0, 0);
      masterGroup.add(metGroup);

      // Lattice of positive ions (red)
      for (let ix = -0.5; ix <= 0.5; ix += 1.0) {
        for (let iy = -0.4; iy <= 0.4; iy += 0.8) {
          const ionSphere = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), redMat);
          ionSphere.position.set(ix, iy, 0);
          metGroup.add(ionSphere);
        }
      }

      // Sea of freely moving electrons
      for (let k = 0; k < 6; k++) {
        const eFree = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), yellowMat);
        metGroup.add(eFree);
        const offset = Math.random() * Math.PI * 2;
        movingParticles.push({
          mesh: eFree,
          update: (dt) => {
            const t = Date.now() * 0.003 + offset;
            eFree.position.set(Math.cos(t) * 0.7, Math.sin(t * 1.5) * 0.5, Math.sin(t) * 0.3);
          },
        });
      }

      const metLbl = createLabelSprite('Kim Loại', {
        fontSize: 60,
        textColor: '#ef4444',
        bgColor: 'rgba(15, 23, 42, 0.9)',
        scale: [1.0, 0.5, 1],
      });
      metLbl.position.set(0, -1.2, 0);
      metGroup.add(metLbl);
    }

    // -------------------------------------------------------------------------
    // PROMPT 23: ANKAN, ANKEN, ANKIN
    // -------------------------------------------------------------------------
    else if (activeModel === 'p23_hydrocarbons') {
      // 1. Ankan CH4 (Trái - x = -2.8, liên kết đơn vàng)
      const ch4Group = new THREE.Group();
      ch4Group.position.set(-2.8, 0, 0);
      masterGroup.add(ch4Group);

      const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 24), carbonMat);
      ch4Group.add(c1);

      const hDirs = [
        new THREE.Vector3(1, 1, 1).normalize(),
        new THREE.Vector3(-1, -1, 1).normalize(),
        new THREE.Vector3(-1, 1, -1).normalize(),
        new THREE.Vector3(1, -1, -1).normalize(),
      ];

      hDirs.forEach((dir) => {
        const hMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), hydrogenMat);
        hMesh.position.copy(dir.clone().multiplyScalar(0.75));
        ch4Group.add(hMesh);

        // Yellow single bond
        const bondGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.75, 8);
        const bondMesh = new THREE.Mesh(bondGeo, new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.3 }));
        bondMesh.position.copy(dir.clone().multiplyScalar(0.375));
        bondMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        ch4Group.add(bondMesh);
      });

      const ch4Lbl = createLabelSprite('CH₄ (Ankan)', { fontSize: 60, scale: [1.1, 0.5, 1] });
      ch4Lbl.position.set(0, -1.2, 0);
      ch4Group.add(ch4Lbl);

      // 2. Anken C2H4 (Giữa - x = 0, liên kết đôi cam)
      const c2h4Group = new THREE.Group();
      c2h4Group.position.set(0, 0, 0);
      masterGroup.add(c2h4Group);

      const cA = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), carbonMat);
      cA.position.set(-0.5, 0, 0);
      c2h4Group.add(cA);

      const cB = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), carbonMat);
      cB.position.set(0.5, 0, 0);
      c2h4Group.add(cB);

      // Double bond (2 orange cylinders)
      const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 0.3 });
      [-0.08, 0.08].forEach((offY) => {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 8), orangeMat);
        cyl.rotation.z = Math.PI / 2;
        cyl.position.set(0, offY, 0);
        c2h4Group.add(cyl);
      });

      // 4 H atoms
      [
        [-0.9, 0.45],
        [-0.9, -0.45],
        [0.9, 0.45],
        [0.9, -0.45],
      ].forEach(([hx, hy]) => {
        const hMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), hydrogenMat);
        hMesh.position.set(hx, hy, 0);
        c2h4Group.add(hMesh);
      });

      const c2h4Lbl = createLabelSprite('C₂H₄ (Anken)', { fontSize: 60, scale: [1.1, 0.5, 1] });
      c2h4Lbl.position.set(0, -1.2, 0);
      c2h4Group.add(c2h4Lbl);

      // 3. Ankin C2H2 (Phải - x = 2.8, liên kết ba đỏ)
      const c2h2Group = new THREE.Group();
      c2h2Group.position.set(2.8, 0, 0);
      masterGroup.add(c2h2Group);

      const cX = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), carbonMat);
      cX.position.set(-0.45, 0, 0);
      c2h2Group.add(cX);

      const cY = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 24), carbonMat);
      cY.position.set(0.45, 0, 0);
      c2h2Group.add(cY);

      // Triple bond (3 red cylinders)
      const redBondMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.4 });
      [
        [0, 0.08, 0],
        [0, -0.08, 0],
        [0, 0, 0.08],
      ].forEach(([bx, by, bz]) => {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), redBondMat);
        cyl.rotation.z = Math.PI / 2;
        cyl.position.set(bx, by, bz);
        c2h2Group.add(cyl);
      });

      // 2 H atoms linear
      [-1.0, 1.0].forEach((hx) => {
        const hMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), hydrogenMat);
        hMesh.position.set(hx, 0, 0);
        c2h2Group.add(hMesh);
      });

      const c2h2Lbl = createLabelSprite('C₂H₂ (Ankin)', { fontSize: 60, scale: [1.1, 0.5, 1] });
      c2h2Lbl.position.set(0, -1.2, 0);
      c2h2Group.add(c2h2Lbl);
    }

    // -------------------------------------------------------------------------
    // PROMPT 24: ANCOL & PHENOL
    // -------------------------------------------------------------------------
    else if (activeModel === 'p24_alcohol_phenol') {
      // 1. Ethanol C2H5OH (Trái - x = -2.2)
      const ethGroup = new THREE.Group();
      ethGroup.position.set(-2.2, 0, 0);
      masterGroup.add(ethGroup);

      const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 20), carbonMat);
      c1.position.set(-0.8, 0, 0);
      ethGroup.add(c1);

      const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 20), carbonMat);
      c2.position.set(-0.2, 0, 0);
      ethGroup.add(c2);

      // -OH functional group glowing red
      const oMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, emissive: 0xef4444, emissiveIntensity: 0.6 })
      );
      oMesh.position.set(0.4, 0.3, 0);
      ethGroup.add(oMesh);

      const hMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), hydrogenMat);
      hMesh.position.set(0.8, 0.45, 0);
      ethGroup.add(hMesh);

      const ohEthLbl = createLabelSprite('-OH (Đỏ)', {
        fontSize: 70,
        textColor: '#ef4444',
        bgColor: 'rgba(239, 68, 68, 0.2)',
        borderColor: '#ef4444',
        scale: [0.85, 0.45, 1],
      });
      ohEthLbl.position.set(0.6, 0.8, 0);
      ethGroup.add(ohEthLbl);

      const ethLbl = createLabelSprite('Ethanol (C₂H₅OH)', { fontSize: 60, scale: [1.3, 0.55, 1] });
      ethLbl.position.set(0, -1.2, 0);
      ethGroup.add(ethLbl);

      // 2. Phenol C6H5OH (Phải - x = 2.2, benzene ring + OH)
      const phenGroup = new THREE.Group();
      phenGroup.position.set(2.2, 0, 0);
      masterGroup.add(phenGroup);

      // Benzene hexagon ring
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const cx = Math.cos(angle) * 0.75;
        const cy = Math.sin(angle) * 0.75;
        const cRing = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), carbonMat);
        cRing.position.set(cx, cy, 0);
        phenGroup.add(cRing);
      }

      // -OH attached to top carbon
      const oPhen = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, emissive: 0xef4444, emissiveIntensity: 0.6 })
      );
      oPhen.position.set(0, 1.3, 0);
      phenGroup.add(oPhen);

      const hPhen = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), hydrogenMat);
      hPhen.position.set(0.35, 1.5, 0);
      phenGroup.add(hPhen);

      const phenLbl = createLabelSprite('Phenol (C₆H₅OH)', { fontSize: 60, scale: [1.3, 0.55, 1] });
      phenLbl.position.set(0, -1.2, 0);
      phenGroup.add(phenLbl);
    }

    // -------------------------------------------------------------------------
    // PROMPT 25: ANDEHIT & AXIT CACBOXYLIC
    // -------------------------------------------------------------------------
    else if (activeModel === 'p25_aldehyde_acid') {
      // 1. Andehit -CHO (Trái - x = -2.2, phát sáng vàng)
      const aldGroup = new THREE.Group();
      aldGroup.position.set(-2.2, 0, 0);
      masterGroup.add(aldGroup);

      const cAld = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 20), carbonMat);
      aldGroup.add(cAld);

      // Glowing yellow C=O and -H
      const oAld = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, emissive: 0xfacc15, emissiveIntensity: 0.6 })
      );
      oAld.position.set(0.4, 0.45, 0);
      aldGroup.add(oAld);

      const hAld = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), hydrogenMat);
      hAld.position.set(0.5, -0.4, 0);
      aldGroup.add(hAld);

      const aldLbl = createLabelSprite('-CHO (Andehit)', {
        fontSize: 66,
        textColor: '#facc15',
        bgColor: 'rgba(250, 204, 21, 0.2)',
        borderColor: '#facc15',
        scale: [1.2, 0.55, 1],
      });
      aldLbl.position.set(0, -1.2, 0);
      aldGroup.add(aldLbl);

      // 2. Axit -COOH (Phải - x = 2.2, phát sáng đỏ)
      const acidGroup = new THREE.Group();
      acidGroup.position.set(2.2, 0, 0);
      masterGroup.add(acidGroup);

      const cAcid = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 20), carbonMat);
      acidGroup.add(cAcid);

      const oDouble = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, emissive: 0xef4444, emissiveIntensity: 0.6 })
      );
      oDouble.position.set(0.4, 0.45, 0);
      acidGroup.add(oDouble);

      const oSingle = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 20, 20),
        new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, emissive: 0xef4444, emissiveIntensity: 0.6 })
      );
      oSingle.position.set(0.45, -0.35, 0);
      acidGroup.add(oSingle);

      const acidLbl = createLabelSprite('-COOH (Axit)', {
        fontSize: 66,
        textColor: '#ef4444',
        bgColor: 'rgba(239, 68, 68, 0.2)',
        borderColor: '#ef4444',
        scale: [1.2, 0.55, 1],
      });
      acidLbl.position.set(0, -1.2, 0);
      acidGroup.add(acidLbl);
    }

    // -------------------------------------------------------------------------
    // PROMPT 26: KIM LOẠI & BIỂN ELECTRON
    // -------------------------------------------------------------------------
    else if (activeModel === 'p26_metal_lattice') {
      const topLabel = createLabelSprite('e⁻ tự do (Biển electron)', {
        fontSize: 70,
        textColor: '#facc15',
        bgColor: 'rgba(15, 23, 42, 0.9)',
        borderColor: '#facc15',
        borderWidth: 2,
        subText: 'Cation kim loại (đỏ) + Electron tự do (vàng)',
        scale: [1.6, 0.7, 1],
      });
      topLabel.position.set(0, 1.85, 0);
      masterGroup.add(topLabel);

      // 3x3x3 Cubic Lattice of red metal cations
      const latticeGroup = new THREE.Group();
      masterGroup.add(latticeGroup);

      const spacing = 0.9;
      for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) {
          for (let z = -1; z <= 1; z++) {
            const cation = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), redMat);
            cation.position.set(x * spacing, y * spacing, z * spacing);
            latticeGroup.add(cation);
          }
        }
      }

      // Sea of freely moving yellow electron particles
      for (let i = 0; i < 30; i++) {
        const eFree = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), yellowMat);
        masterGroup.add(eFree);

        const vx = (Math.random() - 0.5) * 1.5;
        const vy = (Math.random() - 0.5) * 1.5;
        const vz = (Math.random() - 0.5) * 1.5;
        let px = (Math.random() - 0.5) * 2.2;
        let py = (Math.random() - 0.5) * 2.2;
        let pz = (Math.random() - 0.5) * 2.2;

        movingParticles.push({
          mesh: eFree,
          update: (dt) => {
            px += vx * dt * metalElecSpeed;
            py += vy * dt * metalElecSpeed;
            pz += vz * dt * metalElecSpeed;
            if (Math.abs(px) > 1.4) px = -px;
            if (Math.abs(py) > 1.4) py = -py;
            if (Math.abs(pz) > 1.4) pz = -pz;
            eFree.position.set(px, py, pz);
          },
        });
      }
    }

    // -------------------------------------------------------------------------
    // PROMPT 27: ĂN MÒN KIM LOẠI (RỈ SẮT)
    // -------------------------------------------------------------------------
    else if (activeModel === 'p27_corrosion') {
      const topLabel = createLabelSprite('Fe → Fe²⁺ + 2e⁻', {
        fontSize: 70,
        textColor: '#f97316',
        bgColor: 'rgba(15, 23, 42, 0.9)',
        borderColor: '#f97316',
        borderWidth: 2,
        subText: 'Ăn mòn sắt trong không khí ẩm (O₂ + H₂O)',
        scale: [1.5, 0.7, 1],
      });
      topLabel.position.set(0, 1.85, 0);
      masterGroup.add(topLabel);

      // Iron bar (gray metal #64748B)
      const barGeo = new THREE.BoxGeometry(3.6, 0.7, 1.2);
      const ironBar = new THREE.Mesh(barGeo, grayMat);
      ironBar.position.set(0, -0.3, 0);
      masterGroup.add(ironBar);

      // Rust crust layers Fe2O3.nH2O (brown-red #9A3412 / #B45309)
      const rustMat = new THREE.MeshStandardMaterial({
        color: 0x9a3412,
        roughness: 0.9,
        metalness: 0.05,
      });

      for (let r = 0; r < 14; r++) {
        const rx = -1.4 + Math.random() * 2.8;
        const rz = -0.4 + Math.random() * 0.8;
        const rustPatch = new THREE.Mesh(
          new THREE.SphereGeometry(0.16 + Math.random() * 0.14, 12, 12),
          rustMat
        );
        rustPatch.scale.set(1.4, 0.5 * corrosionStage, 1.2);
        rustPatch.position.set(rx, 0.08, rz);
        masterGroup.add(rustPatch);
      }

      // Attacking O2 (red pairs) and H2O (blue) molecules
      for (let m = 0; m < 5; m++) {
        const o2Group = new THREE.Group();
        const oA = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), oxygenMat);
        oA.position.set(-0.1, 0, 0);
        const oB = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), oxygenMat);
        oB.position.set(0.1, 0, 0);
        o2Group.add(oA);
        o2Group.add(oB);
        masterGroup.add(o2Group);

        const seed = m * 1.3;
        movingParticles.push({
          mesh: o2Group as any,
          update: (dt) => {
            const t = Date.now() * 0.002 + seed;
            o2Group.position.set(Math.cos(t) * 1.5, 0.8 + Math.sin(t * 2) * 0.4, Math.sin(t) * 0.8);
          },
        });
      }
    }

    // -------------------------------------------------------------------------
    // PROMPT 28: BÌNH ĐIỆN PHÂN
    // -------------------------------------------------------------------------
    else if (activeModel === 'p28_electrolysis') {
      const topLabel = createLabelSprite('Catot (-) ← ion dương', {
        fontSize: 66,
        textColor: '#38bdf8',
        bgColor: 'rgba(15, 23, 42, 0.9)',
        borderColor: '#38bdf8',
        borderWidth: 2,
        subText: 'Anot (+) nhường e⁻ | Catot (-) nhận e⁻',
        scale: [1.6, 0.7, 1],
      });
      topLabel.position.set(0, 1.85, 0);
      masterGroup.add(topLabel);

      // Glass tank container
      const tankGeo = new THREE.BoxGeometry(3.2, 2.0, 1.8);
      const tankMat = new THREE.MeshPhysicalMaterial({
        color: 0x93c5fd,
        transmission: 0.9,
        transparent: true,
        opacity: 0.35,
        roughness: 0.1,
      });
      const tankMesh = new THREE.Mesh(tankGeo, tankMat);
      tankMesh.position.set(0, -0.2, 0);
      masterGroup.add(tankMesh);

      // Anode (+) (Red copper bar - left)
      const anodeMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 1.6, 0.4),
        new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.7, roughness: 0.3 })
      );
      anodeMesh.position.set(-0.9, 0, 0);
      masterGroup.add(anodeMesh);

      const anodeLbl = createLabelSprite('Anot (+)', { fontSize: 60, scale: [0.75, 0.4, 1] });
      anodeLbl.position.set(0, 0.9, 0);
      anodeMesh.add(anodeLbl);

      // Cathode (-) (Silver/blue bar - right)
      const cathodeMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 1.6, 0.4),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.7, roughness: 0.3 })
      );
      cathodeMesh.position.set(0.9, 0, 0);
      masterGroup.add(cathodeMesh);

      const cathodeLbl = createLabelSprite('Catot (-)', { fontSize: 60, scale: [0.75, 0.4, 1] });
      cathodeLbl.position.set(0, 0.9, 0);
      cathodeMesh.add(cathodeLbl);

      // Migrating cations (+) moving toward cathode (-), anions (-) moving toward anode (+)
      for (let i = 0; i < 8; i++) {
        const isCation = i % 2 === 0;
        const ion = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 12, 12),
          isCation ? sodiumMat : chlorineMat
        );
        masterGroup.add(ion);

        let prog = Math.random();
        movingParticles.push({
          mesh: ion,
          update: (dt) => {
            prog = (prog + dt * 0.4 * electrolysisVoltage) % 1;
            // Cations move right to Cathode, Anions move left to Anode
            const targetX = isCation ? 0.8 : -0.8;
            const startX = isCation ? -0.4 : 0.4;
            ion.position.set(startX + prog * (targetX - startX), -0.7 + (i % 3) * 0.5, (i % 2 - 0.5) * 0.6);
          },
        });
      }
    }

    // =========================================================================
    // ANIMATION & INTERACTION LOOP
    // =========================================================================
    let animationFrameId: number;
    let lastTime = performance.now();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      // 8 Golden Rules: Mọi mô hình tự xoay 15°/giây (~0.26 rad/s) CHỈ quanh trục Y
      if (!userInteractingRef.current) {
        masterGroup.rotation.y += 0.26 * dt;
        masterGroup.rotation.x = THREE.MathUtils.lerp(masterGroup.rotation.x, 0, dt * 4);
        masterGroup.rotation.z = 0;
      }

      // Update orbiting electrons (Bohr)
      animatedElectrons.forEach((item) => {
        item.angle += item.speed * dt;
        const px = Math.cos(item.angle) * item.radius;
        const pz = Math.sin(item.angle) * item.radius;
        item.mesh.position.set(px, pz * Math.sin(item.tilt), pz * Math.cos(item.tilt));
      });

      // Update custom moving particles
      movingParticles.forEach((p) => p.update(dt));

      renderer.render(scene, camera);
    };

    animate();

    // Mouse Drag to Orbit
    const onMouseDown = (e: MouseEvent) => {
      userInteractingRef.current = true;
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!userInteractingRef.current) return;
      const dx = e.clientX - lastMouseRef.current.x;
      const dy = e.clientY - lastMouseRef.current.y;
      masterGroup.rotation.y += dx * 0.008;
      masterGroup.rotation.x = Math.max(-0.4, Math.min(0.4, masterGroup.rotation.x + dy * 0.005));
      lastMouseRef.current = { x: e.clientX, y: e.clientY };
    };

    const onMouseUp = () => {
      userInteractingRef.current = false;
    };

    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      cancelAnimationFrame(animationFrameId);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      renderer.dispose();
      if (container.contains(canvas)) {
        container.removeChild(canvas);
      }
    };
  }, [activeModel, bohrZ, metalElecSpeed, corrosionStage, electrolysisVoltage]);

  const filteredModels =
    filterGrade === 'all'
      ? CHEM_MODELS
      : CHEM_MODELS.filter((m) => m.grade === filterGrade);

  return (
    <div className="flex flex-col gap-5">
      {/* Grade Filters & Model Picker */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900/90 border border-white/10">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-slate-400 mr-1">Bộ Lọc:</span>
          <button
            onClick={() => setFilterGrade('all')}
            className={`px-3 py-1 rounded-xl text-xs font-semibold transition ${
              filterGrade === 'all' ? 'bg-cyan-500 text-slate-950 shadow' : 'text-slate-400 hover:bg-white/5'
            }`}
          >
            Tất Cả (9 Mô Hình)
          </button>
          <button
            onClick={() => setFilterGrade('10')}
            className={`px-3 py-1 rounded-xl text-xs font-semibold transition ${
              filterGrade === '10' ? 'bg-emerald-500 text-slate-950 shadow' : 'text-slate-400 hover:bg-white/5'
            }`}
          >
            Lớp 10 (Nguyên tử & BTH)
          </button>
          <button
            onClick={() => setFilterGrade('11')}
            className={`px-3 py-1 rounded-xl text-xs font-semibold transition ${
              filterGrade === '11' ? 'bg-orange-500 text-slate-950 shadow' : 'text-slate-400 hover:bg-white/5'
            }`}
          >
            Lớp 11 (Hóa Hữu Cơ)
          </button>
          <button
            onClick={() => setFilterGrade('12')}
            className={`px-3 py-1 rounded-xl text-xs font-semibold transition ${
              filterGrade === '12' ? 'bg-rose-500 text-white shadow' : 'text-slate-400 hover:bg-white/5'
            }`}
          >
            Lớp 12 (Kim Loại & Điện Phân)
          </button>
        </div>

        <div className="text-xs text-slate-400 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span>Tự xoay 15°/s • Kéo chuột để đổi góc nhìn</span>
        </div>
      </div>

      {/* Model Selection Tabs Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
        {filteredModels.map((item) => {
          const Icon = item.icon;
          const isActive = activeModel === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                sound.playClick();
                setActiveModel(item.id);
              }}
              className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 text-center transition ${
                isActive
                  ? 'bg-slate-800 border-cyan-400 shadow-lg shadow-cyan-500/10'
                  : 'bg-slate-900/60 border-white/5 hover:border-white/20 text-slate-400 hover:text-white'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                  isActive ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800 text-slate-400'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-bold line-clamp-1">{item.title}</span>
              <span className="text-[9px] font-mono text-slate-400">P{item.promptNum}</span>
            </button>
          );
        })}
      </div>

      {/* 3D Canvas + Interactive Right Control Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Main 3D Canvas (3 columns) */}
        <div className="lg:col-span-3 relative h-[480px] rounded-3xl overflow-hidden border border-white/10 bg-[#0F172A] shadow-2xl">
          <div ref={canvasMountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          {/* Top Floating Badge */}
          <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-slate-900/90 text-cyan-300 border border-cyan-500/30">
              Prompt {currentMeta.promptNum} • Lớp {currentMeta.grade}
            </span>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-slate-900/90 text-amber-300 border border-white/10">
              {currentMeta.label}
            </span>
          </div>
        </div>

        {/* Right Interaction Panel (1 column) */}
        <div className="p-5 rounded-3xl bg-slate-900/80 border border-white/10 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Lớp {currentMeta.grade}
              </span>
              <h3 className="font-bold text-white text-base">{currentMeta.title}</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">{currentMeta.subtitle}</p>

            {/* Dynamic Controls based on chosen model */}
            {activeModel === 'p20_bohr' && (
              <div className="space-y-3">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Số hiệu Z (Proton/Electron):</span>
                  <span className="font-mono text-amber-300 font-bold">{bohrZ}</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="18"
                  value={bohrZ}
                  onChange={(e) => setBohrZ(parseInt(e.target.value, 10))}
                  className="w-full h-2 bg-slate-800 rounded-lg cursor-pointer accent-amber-400"
                />
                <div className="text-[11px] text-slate-400">
                  {bohrZ === 1 && 'Hydro (H): 1p, 1e (Lớp K: 1e)'}
                  {bohrZ === 2 && 'Heli (He): 2p, 2e (Lớp K bão hòa 2e)'}
                  {bohrZ === 6 && 'Cacbon (C): 6p, 6e (K: 2e, L: 4e)'}
                  {bohrZ === 8 && 'Oxy (O): 8p, 8e (K: 2e, L: 6e)'}
                  {bohrZ === 11 && 'Natri (Na): 11p, 11e (K: 2e, L: 8e, M: 1e)'}
                  {bohrZ === 17 && 'Clo (Cl): 17p, 17e (K: 2e, L: 8e, M: 7e)'}
                  {bohrZ > 2 && bohrZ !== 6 && bohrZ !== 8 && bohrZ !== 11 && bohrZ !== 17 && `Nguyên tố Z=${bohrZ}`}
                </div>
              </div>
            )}

            {activeModel === 'p26_metal_lattice' && (
              <div className="space-y-3">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Tốc độ di chuyển electron:</span>
                  <span className="font-mono text-yellow-300 font-bold">{metalElecSpeed}x</span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="3"
                  step="0.2"
                  value={metalElecSpeed}
                  onChange={(e) => setMetalElecSpeed(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg cursor-pointer accent-yellow-400"
                />
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Các hạt electron tự do chuyển động hỗn loạn không ngừng trong toàn bộ mạng tinh thể kim loại, giải thích tính dẫn điện, dẫn nhiệt và ánh kim.
                </p>
              </div>
            )}

            {activeModel === 'p27_corrosion' && (
              <div className="space-y-3">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Mức độ ăn mòn & rỉ sét:</span>
                  <span className="font-mono text-orange-400 font-bold">{Math.round(corrosionStage * 50)}%</span>
                </div>
                <input
                  type="range"
                  min="0.2"
                  max="2"
                  step="0.2"
                  value={corrosionStage}
                  onChange={(e) => setCorrosionStage(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg cursor-pointer accent-orange-500"
                />
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Khí O₂ và hơi ẩm H₂O tác dụng oxy hóa Fe thành Fe²⁺ rồi tạo thành gỉ sắt xốp màu nâu đỏ Fe₂O₃·nH₂O.
                </p>
              </div>
            )}

            {activeModel === 'p28_electrolysis' && (
              <div className="space-y-3">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Tốc độ điện phân (Hiệu điện thế):</span>
                  <span className="font-mono text-cyan-300 font-bold">{electrolysisVoltage} V</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="3.0"
                  step="0.2"
                  value={electrolysisVoltage}
                  onChange={(e) => setElectrolysisVoltage(parseFloat(e.target.value))}
                  className="w-full h-2 bg-slate-800 rounded-lg cursor-pointer accent-cyan-400"
                />
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Tại cực âm (Catot): Cation nhận e⁻ (quá trình khử). Tại cực dương (Anot): Anion nhường e⁻ (quá trình oxy hóa).
                </p>
              </div>
            )}

            {activeModel === 'p22_bonds' && (
              <div className="p-3 bg-slate-800/60 rounded-xl border border-white/5 text-xs text-slate-300 space-y-1.5">
                <div>• <strong>Ion:</strong> Chênh lệch độ âm điện lớn, Na nhường 1e⁻ cho Cl.</div>
                <div>• <strong>Cộng Hóa Trị:</strong> Góp chung đôi electron liên kết.</div>
                <div>• <strong>Kim Loại:</strong> Lực hút tĩnh điện giữa ion dương và biển e⁻ tự do.</div>
              </div>
            )}

            {activeModel === 'p23_hydrocarbons' && (
              <div className="p-3 bg-slate-800/60 rounded-xl border border-white/5 text-xs text-slate-300 space-y-1.5">
                <div>• <strong>Liên kết đơn (Ankan):</strong> Màu vàng (1 liên kết σ bền).</div>
                <div>• <strong>Liên kết đôi (Anken):</strong> Màu cam (1 liên kết σ + 1 liên kết π kém bền).</div>
                <div>• <strong>Liên kết ba (Ankin):</strong> Màu đỏ (1 liên kết σ + 2 liên kết π).</div>
              </div>
            )}

            {activeModel === 'p24_alcohol_phenol' && (
              <div className="p-3 bg-slate-800/60 rounded-xl border border-white/5 text-xs text-slate-300 space-y-1.5">
                <div>• <strong>Ethanol:</strong> Nhóm -OH đính vào gốc no C₂H₅-.</div>
                <div>• <strong>Phenol:</strong> Nhóm -OH đính trực tiếp vào vòng Benzen, làm tăng tính axit.</div>
              </div>
            )}

            {activeModel === 'p25_aldehyde_acid' && (
              <div className="p-3 bg-slate-800/60 rounded-xl border border-white/5 text-xs text-slate-300 space-y-1.5">
                <div>• <strong>-CHO (Andehit):</strong> Phát sáng vàng, tham gia phản ứng tráng bạc.</div>
                <div>• <strong>-COOH (Axit):</strong> Phát sáng đỏ, làm quỳ tím hóa đỏ và tác dụng bazơ.</div>
              </div>
            )}

            {activeModel === 'p21_periodic' && (
              <div className="p-3 bg-slate-800/60 rounded-xl border border-white/5 text-xs text-slate-300 space-y-1.5">
                <div>• <strong>Kim loại (Xanh):</strong> Nhóm IA, IIA, IIIA (nhường e⁻).</div>
                <div>• <strong>Phi kim (Vàng):</strong> Nhóm IVA, VA, VIA, VIIA (nhận e⁻).</div>
                <div>• <strong>Khí hiếm (Tím):</strong> Nhóm VIIIA (vỏ ngoài bão hòa bền vững).</div>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span>8 Quy Tắc Vàng</span>
            <span className="text-cyan-400 font-mono">15°/s Y-Axis</span>
          </div>
        </div>
      </div>
    </div>
  );
};
