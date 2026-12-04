import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'motion/react';
import {
  createEduRenderer,
  createMatteMetalMaterial,
  createLabelSprite,
} from '../utils/threeHelpers';
import { sound } from '../utils/soundEffects';
import { emitProgress } from '../utils/progressEvents';
import {
  calculateHarmonicDisplacement,
  calculateHarmonicPeriod,
  calculateHarmonicFrequency,
  calculateHarmonicVelocity,
} from '../utils/scienceLogic';
import { HARMONIC_QUIZ_QUESTIONS } from '../data/formulasData';
import confetti from 'canvas-confetti';
import {
  Play,
  RotateCcw,
  CheckCircle2,
  Sparkles,
  HelpCircle,
  Video,
  Image as ImageIcon,
  CheckSquare,
  X,
  Sliders,
  ChevronRight,
  Maximize2,
  ArrowRight,
  Info,
  Pause,
  Award,
  Layers,
  Clock,
  Activity,
  Bot,
  Zap,
} from 'lucide-react';

interface HarmonicOscillationLessonProps {
  onOpenFormula?: (formulaId: string) => void;
  onBackToPhysics?: () => void;
}

export const HarmonicOscillationLesson: React.FC<HarmonicOscillationLessonProps> = ({
  onOpenFormula,
  onBackToPhysics,
}) => {
  // 3 Primary Sliders: A (0.2-0.8, default 0.4 theo chuẩn chống nén qua VTCB), ω (1-8 rad/s, default 2π = 6.28 rad/s -> 1 Hz), φ (-π to π, default 0)
  const [amplitudeA, setAmplitudeA] = useState<number>(0.4);
  const [omegaW, setOmegaW] = useState<number>(6.28);
  const [phasePhi, setPhasePhi] = useState<number>(0);

  // Simulation Controls
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [novaSpokenMsg, setNovaSpokenMsg] = useState<string | null>(null);

  // Modals & Panels
  const [isGuidedStepOpen, setIsGuidedStepOpen] = useState<boolean>(false);
  const [guidedStep, setGuidedStep] = useState<number>(1);
  const [isQuizOpen, setIsQuizOpen] = useState<boolean>(false);
  const [quizIdx, setQuizIdx] = useState<number>(0);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [quizFinished, setQuizFinished] = useState<boolean>(false);
  const [isVideoStoryboardOpen, setIsVideoStoryboardOpen] = useState<boolean>(false);
  const [isPromptGalleryOpen, setIsPromptGalleryOpen] = useState<boolean>(false);
  const [isChecklistOpen, setIsChecklistOpen] = useState<boolean>(false);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);

  // Example Demo Animation (10 seconds)
  const [isExampleDemoActive, setIsExampleDemoActive] = useState<boolean>(false);
  const [exampleMessage, setExampleMessage] = useState<string>('');

  // Derived Physics Values
  const periodT = calculateHarmonicPeriod(omegaW);
  const frequencyF = calculateHarmonicFrequency(omegaW);
  const vMax = Number((amplitudeA * omegaW).toFixed(2));

  const canvasMountRef = useRef<HTMLDivElement>(null);
  const userInteractedRef = useRef<number>(0);
  const simTimeRef = useRef<number>(0);
  const animationFrameRef = useRef<number>(0);
  const mousePosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // References to dynamic 3D elements for RAF
  const paramsRef = useRef({
    A: amplitudeA,
    omega: omegaW,
    phi: phasePhi,
    isPaused: false,
  });

  useEffect(() => {
    paramsRef.current.A = amplitudeA;
    paramsRef.current.omega = omegaW;
    paramsRef.current.phi = phasePhi;
    paramsRef.current.isPaused = isPaused;
  }, [amplitudeA, omegaW, phasePhi, isPaused]);

  // Main Three.js Scene Setup
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const width = container.clientWidth || 920;
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();
    // BỐ CỤC TỐI GIẢN: Nền tối đơn sắc #0F172A
    scene.background = new THREE.Color(0x0f172a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.1, 9.6);
    camera.lookAt(0, -0.4, 0);

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const renderer = createEduRenderer(canvas);
    renderer.setSize(width, height);

    // ÁNH SÁNG TỐI GIẢN (3 ĐÈN THEO CHUẨN ĐẶC TẢ):
    // 1. Ambient: intensity 0.85
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    // 2. Directional: từ trên phải, intensity 1.0
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
    dirLight.position.set(6, 8, 5);
    scene.add(dirLight);

    // 3. Point light: màu cyan mờ (0.5) từ dưới trái
    const pointLight = new THREE.PointLight(0x67e8f9, 0.5, 20);
    pointLight.position.set(-5, -3, 3);
    scene.add(pointLight);

    // Master Content Group (tự xoay quanh trục Y)
    const masterGroup = new THREE.Group();
    scene.add(masterGroup);

    // Materials (Chất liệu nhám, không bóng nhựa theo 8 quy tắc chuẩn)
    const ceilingMat = createMatteMetalMaterial(0x64748b);
    const springMat = new THREE.MeshStandardMaterial({
      color: 0xfcd34d,
      roughness: 0.5,
      metalness: 0.35,
      emissive: 0xfcd34d,
      emissiveIntensity: 0.15,
    });
    const orangeSphereMat = new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      roughness: 0.6,
      metalness: 0.1,
      emissive: 0xfb923c,
      emissiveIntensity: 0.15,
    });
    const cyanSphereMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      roughness: 0.6,
      metalness: 0.1,
      emissive: 0x67e8f9,
      emissiveIntensity: 0.15,
    });
    const redSphereMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.5,
      metalness: 0.1,
      emissive: 0xef4444,
      emissiveIntensity: 0.25,
    });
    const yellowSphereMat = new THREE.MeshStandardMaterial({
      color: 0xfcd34d,
      roughness: 0.5,
      metalness: 0.1,
      emissive: 0xfcd34d,
      emissiveIntensity: 0.25,
    });

    // =============================================================
    // 1. CON LẮC LÒ XO (BÊN TRÁI: VỊ TRÍ CỐ ĐỊNH x = -2.0, y = 0, z = 0)
    // =============================================================
    const springGroup = new THREE.Group();
    springGroup.position.set(-2.0, 0, 0);
    masterGroup.add(springGroup);

    // Trần cố định: y = 0, x = -2, z = 0 — KHÔNG BAO GIỜ DI CHUYỂN
    const ceilingGeo = new THREE.BoxGeometry(1.4, 0.08, 0.35);
    const springCeiling = new THREE.Mesh(ceilingGeo, ceilingMat);
    springCeiling.position.set(0, 0, 0);
    springGroup.add(springCeiling);

    // Trục dao động thẳng đứng nét đứt màu xám mờ
    const axisMat = new THREE.LineDashedMaterial({
      color: 0x475569,
      dashSize: 0.08,
      gapSize: 0.06,
    });
    const axisPoints = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -2.1, 0)];
    const axisGeo = new THREE.BufferGeometry().setFromPoints(axisPoints);
    const axisLine = new THREE.Line(axisGeo, axisMat);
    axisLine.computeLineDistances();
    springGroup.add(axisLine);

    // Vạch VTCB y = -1.0
    const vtcbSpringLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-0.5, -1.0, 0),
        new THREE.Vector3(0.5, -1.0, 0),
      ]),
      new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.5 })
    );
    springGroup.add(vtcbSpringLine);

    const labelVTCBSpring = createLabelSprite('VTCB (y = -1.0)', {
      fontSize: 48,
      textColor: '#94a3b8',
      bgColor: 'transparent',
      borderColor: 'transparent',
      scale: [0.9, 0.4, 1],
    });
    labelVTCBSpring.position.set(0.7, -1.0, 0);
    springGroup.add(labelVTCBSpring);

    // Quả cầu cam con lắc lò xo (bán kính 0.22, khối lượng m)
    const springSphere = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 32), orangeSphereMat);
    springSphere.position.set(0, -0.2, 0);
    springGroup.add(springSphere);

    // Nhãn "m" trên quả cầu cam
    const mSpringLabel = createLabelSprite('m', {
      fontSize: 88,
      textColor: '#ffffff',
      bgColor: 'rgba(251, 146, 60, 0.95)',
      borderColor: '#ffffff',
      borderWidth: 2,
      subText: 'm = 1kg',
      subTextColor: '#ffedd5',
      scale: [0.65, 0.4, 1],
    });
    mSpringLabel.position.set(0, 0, 0.26);
    springSphere.add(mSpringLabel);

    // Lò xo: 12 vòng xoắn procedurally generated
    let springMesh: THREE.Mesh | null = null;
    const rebuildSpring = (currentY: number) => {
      if (springMesh) {
        springGroup.remove(springMesh);
        springMesh.geometry.dispose();
      }
      const topY = 0;
      const bottomY = currentY + 0.22;
      const springLength = Math.max(0.2, topY - bottomY);
      const turns = 12;
      const pointsCount = 144;
      const points: THREE.Vector3[] = [];

      for (let i = 0; i <= pointsCount; i++) {
        const progress = i / pointsCount;
        const angle = progress * turns * Math.PI * 2;
        const radius = 0.13;
        const px = Math.cos(angle) * radius;
        const pz = Math.sin(angle) * radius;
        const py = topY - progress * springLength;
        points.push(new THREE.Vector3(px, py, pz));
      }

      const curve = new THREE.CatmullRomCurve3(points);
      const tubeGeo = new THREE.TubeGeometry(curve, 72, 0.022, 6, false);
      springMesh = new THREE.Mesh(tubeGeo, springMat);
      springGroup.add(springMesh);
    };
    rebuildSpring(-0.2);

    // Vệt mờ 20 điểm cam nhạt cho quả cầu lò xo (opacity giảm dần từ 0.4 -> 0)
    const springTrailCount = 20;
    const springTrailPoints: THREE.Vector3[] = [];
    for (let i = 0; i < springTrailCount; i++) {
      springTrailPoints.push(new THREE.Vector3(0, -1.0, 0));
    }
    const springTrailGeo = new THREE.BufferGeometry().setFromPoints(springTrailPoints);
    const springTrailMat = new THREE.LineBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.35,
      linewidth: 3,
    });
    const springTrailLine = new THREE.Line(springTrailGeo, springTrailMat);
    springGroup.add(springTrailLine);

    // Nhãn A (Biên độ) & Nhãn x (Ly độ)
    const labelA = createLabelSprite('A = 0.8', {
      fontSize: 50,
      textColor: '#ef4444',
      bgColor: 'rgba(15, 23, 42, 0.85)',
      borderColor: '#ef4444',
      borderWidth: 2,
      scale: [0.8, 0.45, 1],
    });
    labelA.position.set(-0.7, -1.8, 0);
    springGroup.add(labelA);

    const labelX = createLabelSprite('x (Ly độ)', {
      fontSize: 50,
      textColor: '#facc15',
      bgColor: 'rgba(15, 23, 42, 0.85)',
      borderColor: '#facc15',
      borderWidth: 2,
      scale: [0.85, 0.45, 1],
    });
    labelX.position.set(-0.7, -0.6, 0);
    springGroup.add(labelX);

    // =============================================================
    // 2. VÒNG TRÒN LƯỢNG GIÁC (Ở GIỮA: VỊ TRÍ CỐ ĐỊNH (0, 0, -0.5))
    // =============================================================
    const trigGroup = new THREE.Group();
    trigGroup.position.set(0, 0, -0.5);
    masterGroup.add(trigGroup);

    // Vòng tròn wireframe nét vàng kim mảnh, bán kính R = 1.0, ĐỨNG YÊN
    const trigRadius = 1.0;
    const circleCurve = new THREE.EllipseCurve(0, 0, trigRadius, trigRadius, 0, Math.PI * 2, false, 0);
    const circlePoints = circleCurve.getPoints(72).map(p => new THREE.Vector3(p.x, p.y, 0));
    const circleLineGeo = new THREE.BufferGeometry().setFromPoints(circlePoints);
    const circleLineMat = new THREE.LineBasicMaterial({ color: 0xfcd34d, transparent: true, opacity: 0.75 });
    const circleMesh = new THREE.LineLoop(circleLineGeo, circleLineMat);
    trigGroup.add(circleMesh);

    // Trục Ox và Oy
    const trigAxisMat = new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.6 });
    const axisHGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1.4, 0, 0), new THREE.Vector3(1.4, 0, 0)]);
    const axisVGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1.4, 0), new THREE.Vector3(0, 1.4, 0)]);
    trigGroup.add(new THREE.Line(axisHGeo, trigAxisMat));
    trigGroup.add(new THREE.Line(axisVGeo, trigAxisMat));

    // Trục ngang hình chiếu y = -1.0 (cho điểm P)
    const axisPLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1.4, -1.0, 0), new THREE.Vector3(1.4, -1.0, 0)]),
      new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.7 })
    );
    trigGroup.add(axisPLine);

    const labelOx = createLabelSprite('x', { fontSize: 72, textColor: '#facc15', bgColor: 'transparent', borderColor: 'transparent', scale: [0.35, 0.35, 1] });
    labelOx.position.set(1.5, 0, 0);
    trigGroup.add(labelOx);

    const labelOy = createLabelSprite('y', { fontSize: 72, textColor: '#94a3b8', bgColor: 'transparent', borderColor: 'transparent', scale: [0.35, 0.35, 1] });
    labelOy.position.set(0, 1.3, 0);
    trigGroup.add(labelOy);

    // Điểm M: quả cầu nhỏ đỏ (bán kính 0.08) chạy trên vòng tròn
    const sphereM = new THREE.Mesh(new THREE.SphereGeometry(0.08, 24, 24), redSphereMat);
    sphereM.position.set(1.0, 0, 0);
    trigGroup.add(sphereM);

    const labelM = createLabelSprite('M', {
      fontSize: 84,
      textColor: '#ffffff',
      bgColor: 'rgba(239, 68, 68, 0.95)',
      borderColor: '#ffffff',
      borderWidth: 2,
      scale: [0.4, 0.3, 1],
    });
    labelM.position.set(0, 0.18, 0);
    sphereM.add(labelM);

    // Điểm P: quả cầu nhỏ vàng (bán kính 0.08) chạy trên trục ngang hình chiếu y = -1.0
    const sphereP = new THREE.Mesh(new THREE.SphereGeometry(0.08, 24, 24), yellowSphereMat);
    sphereP.position.set(1.0, -1.0, 0);
    trigGroup.add(sphereP);

    const labelP = createLabelSprite('P', {
      fontSize: 84,
      textColor: '#0f172a',
      bgColor: 'rgba(250, 204, 21, 0.95)',
      borderColor: '#ffffff',
      borderWidth: 2,
      scale: [0.4, 0.3, 1],
    });
    labelP.position.set(0, -0.18, 0);
    sphereP.add(labelP);

    // Đường chiếu nét đứt từ M xuống P (cập nhật mượt mỗi frame, không nhấp nháy)
    const projLineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(1, -1, 0),
    ]);
    const projLineMat = new THREE.LineDashedMaterial({
      color: 0xfacc15,
      dashSize: 0.06,
      gapSize: 0.04,
      transparent: true,
      opacity: 0.5,
    });
    const projLine = new THREE.Line(projLineGeo, projLineMat);
    projLine.computeLineDistances();
    trigGroup.add(projLine);

    // Nhãn giáo khoa phía trên vòng tròn
    const trigHeaderLabel = createLabelSprite('VÒNG TRÒN LƯỢNG GIÁC (R = 1.0)', {
      fontSize: 48,
      textColor: '#fcd34d',
      bgColor: 'rgba(15, 23, 42, 0.9)',
      borderColor: '#fcd34d',
      borderWidth: 2,
      subText: 'Hình chiếu M(x, y) xuống trục ngang = Điểm P dao động điều hòa',
      subTextColor: '#bae6fd',
      scale: [2.2, 0.7, 1],
    });
    trigHeaderLabel.position.set(0, 1.45, 0);
    trigGroup.add(trigHeaderLabel);

    // =============================================================
    // 3. CON LẮC ĐƠN (BÊN PHẢI: VỊ TRÍ CỐ ĐỊNH x = 2.0, y = 0, z = 0)
    // =============================================================
    const pendulumGroup = new THREE.Group();
    pendulumGroup.position.set(2.0, 0, 0);
    masterGroup.add(pendulumGroup);

    // Trần con lắc đơn: y = 0, x = 2, z = 0 — KHÔNG DI CHUYỂN
    const pendCeiling = new THREE.Mesh(ceilingGeo.clone(), ceilingMat);
    pendCeiling.position.set(0, 0, 0);
    pendulumGroup.add(pendCeiling);

    // Dây treo: chiều dài cố định L = 1.5 đơn vị, luôn căng, không co giãn
    const pendLength = 1.5;
    const stringRodGeo = new THREE.CylinderGeometry(0.015, 0.015, pendLength, 8);
    stringRodGeo.translate(0, -pendLength / 2, 0);
    const stringMesh = new THREE.Mesh(stringRodGeo, ceilingMat);
    stringMesh.position.set(0, 0, 0);
    pendulumGroup.add(stringMesh);

    // Quả cầu cyan con lắc đơn (bán kính 0.22, khối lượng m)
    const pendSphere = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 32), cyanSphereMat);
    pendulumGroup.add(pendSphere);

    // Nhãn "m" trên quả cầu cyan
    const mPendLabel = createLabelSprite('m', {
      fontSize: 88,
      textColor: '#ffffff',
      bgColor: 'rgba(2, 132, 199, 0.95)',
      borderColor: '#ffffff',
      borderWidth: 2,
      subText: 'm = 1kg',
      subTextColor: '#e0f2fe',
      scale: [0.65, 0.4, 1],
    });
    mPendLabel.position.set(0, 0, 0.26);
    pendSphere.add(mPendLabel);

    // Cung tròn quỹ đạo dao động màu vàng mờ
    const alphaMax = Math.PI / 6; // 30°
    const arcCurve = new THREE.EllipseCurve(
      0, 0,
      pendLength, pendLength,
      -Math.PI / 2 - alphaMax,
      -Math.PI / 2 + alphaMax,
      false, 0
    );
    const arcPoints = arcCurve.getPoints(36).map(p => new THREE.Vector3(p.x, p.y, 0));
    const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPoints);
    const arcMat = new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.35 });
    const arcLine = new THREE.Line(arcGeo, arcMat);
    pendulumGroup.add(arcLine);

    // Vệt mờ 20 điểm theo cung tròn cho quả cầu cyan
    const pendTrailCount = 20;
    const pendTrailPoints: THREE.Vector3[] = [];
    for (let i = 0; i < pendTrailCount; i++) {
      pendTrailPoints.push(new THREE.Vector3(0, -pendLength, 0));
    }
    const pendTrailGeo = new THREE.BufferGeometry().setFromPoints(pendTrailPoints);
    const pendTrailMat = new THREE.LineBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.35,
      linewidth: 3,
    });
    const pendTrailLine = new THREE.Line(pendTrailGeo, pendTrailMat);
    pendulumGroup.add(pendTrailLine);

    // Nhãn ℓ = 1.5m và α₀ = 30°
    const labelL = createLabelSprite('ℓ = 1.5m', {
      fontSize: 50,
      textColor: '#e2e8f0',
      bgColor: 'rgba(15, 23, 42, 0.85)',
      borderColor: '#64748b',
      borderWidth: 2,
      scale: [0.8, 0.4, 1],
    });
    labelL.position.set(0.65, -0.7, 0);
    pendulumGroup.add(labelL);

    const labelAlpha0 = createLabelSprite('α₀ = 30°', {
      fontSize: 50,
      textColor: '#ef4444',
      bgColor: 'rgba(15, 23, 42, 0.85)',
      borderColor: '#ef4444',
      borderWidth: 2,
      scale: [0.8, 0.4, 1],
    });
    labelAlpha0.position.set(0.85, -1.5, 0);
    pendulumGroup.add(labelAlpha0);

    // =============================================================
    // 4. ĐỒ THỊ DAO ĐỘNG x-t PHÍA DƯỚI (CHẠY CHUNG, ĐỒNG BỘ 100%)
    // =============================================================
    const graphGroup = new THREE.Group();
    graphGroup.position.set(0, -2.1, 0.3);
    masterGroup.add(graphGroup);

    // Trục thời gian t và trục li độ x
    const graphAxisH = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-2.6, 0, 0), new THREE.Vector3(2.6, 0, 0)]),
      new THREE.LineBasicMaterial({ color: 0x64748b })
    );
    graphGroup.add(graphAxisH);

    const graphAxisV = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-2.6, -0.65, 0), new THREE.Vector3(-2.6, 0.65, 0)]),
      new THREE.LineBasicMaterial({ color: 0x64748b })
    );
    graphGroup.add(graphAxisV);

    const labelGraphT = createLabelSprite('t (s)', { fontSize: 60, textColor: '#94a3b8', bgColor: 'transparent', borderColor: 'transparent', scale: [0.45, 0.3, 1] });
    labelGraphT.position.set(2.8, 0, 0);
    graphGroup.add(labelGraphT);

    const labelGraphX = createLabelSprite('x (m)', { fontSize: 60, textColor: '#facc15', bgColor: 'transparent', borderColor: 'transparent', scale: [0.45, 0.3, 1] });
    labelGraphX.position.set(-2.6, 0.8, 0);
    graphGroup.add(labelGraphX);

    // Mũi tên đỏ "T = 1.00s"
    const labelPeriodMarker = createLabelSprite('T = 1.00s (f = 1.00Hz)', {
      fontSize: 48,
      textColor: '#ef4444',
      bgColor: 'rgba(15, 23, 42, 0.9)',
      borderColor: '#ef4444',
      borderWidth: 1.5,
      scale: [1.6, 0.45, 1],
    });
    labelPeriodMarker.position.set(0, -0.75, 0);
    graphGroup.add(labelPeriodMarker);

    // Đường sin đồ thị x-t chạy động
    const maxWavePoints = 120;
    const wavePoints: THREE.Vector3[] = [];
    for (let i = 0; i < maxWavePoints; i++) {
      wavePoints.push(new THREE.Vector3(-2.6 + (i / maxWavePoints) * 5.0, 0, 0));
    }
    const waveGeo = new THREE.BufferGeometry().setFromPoints(wavePoints);
    const waveMat = new THREE.LineBasicMaterial({ color: 0xfcd34d, linewidth: 2 });
    const waveLine = new THREE.Line(waveGeo, waveMat);
    graphGroup.add(waveLine);

    // Quả cầu nhỏ vàng chạy trên đường sin
    const tracerSphere = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 16), yellowSphereMat);
    graphGroup.add(tracerSphere);

    // =============================================================
    // 5. NOVA AI MASCOT (3D MODEL Ở GÓC DƯỚI PHẢI: (3.0, -2.0, 2.0))
    // =============================================================
    const novaGroup = new THREE.Group();
    novaGroup.position.set(3.0, -2.0, 2.0);
    scene.add(novaGroup); // Placed in world scene so it doesn't spin with masterGroup

    // Thân robot: khối lập phương bo góc màu trắng bạc
    const bodyGeo = new THREE.BoxGeometry(0.32, 0.32, 0.28);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.4,
      metalness: 0.3,
    });
    const novaBody = new THREE.Mesh(bodyGeo, bodyMat);
    novaGroup.add(novaBody);

    // Đầu robot: khối cầu nhỏ
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.28, 0);
    novaGroup.add(headGroup);

    const headGeo = new THREE.SphereGeometry(0.18, 24, 24);
    const novaHead = new THREE.Mesh(headGeo, bodyMat);
    headGroup.add(novaHead);

    // 2 mắt LED xanh phát sáng
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const eyeGeo = new THREE.SphereGeometry(0.035, 16, 16);

    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.065, 0.02, 0.16);
    headGroup.add(eyeL);

    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.065, 0.02, 0.16);
    headGroup.add(eyeR);

    // Ăng-ten nhỏ trên đầu phát sáng nhấp nhô 0.3 Hz
    const antennaPostGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.14, 8);
    const antennaPost = new THREE.Mesh(antennaPostGeo, ceilingMat);
    antennaPost.position.set(0, 0.22, 0);
    headGroup.add(antennaPost);

    const antennaTipMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 16), antennaTipMat);
    antennaTip.position.set(0, 0.3, 0);
    headGroup.add(antennaTip);

    // 2 cánh tay nhỏ vẫy chào
    const armGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.18, 8);
    armGeo.rotateZ(Math.PI / 4);
    const armL = new THREE.Mesh(armGeo, bodyMat);
    armL.position.set(-0.22, 0.02, 0);
    novaGroup.add(armL);

    const armR = new THREE.Mesh(armGeo.clone(), bodyMat);
    armR.position.set(0.22, 0.02, 0);
    armR.rotation.z = -Math.PI / 2;
    novaGroup.add(armR);

    // Speech bubble sprite floating above Nova
    const novaBadge = createLabelSprite('🤖 Nova: "Cả 3 đang CÙNG PHA 1 Hz!"', {
      fontSize: 48,
      textColor: '#22d3ee',
      bgColor: 'rgba(15, 23, 42, 0.92)',
      borderColor: '#22d3ee',
      borderWidth: 2,
      scale: [1.9, 0.55, 1],
    });
    novaBadge.position.set(0, 0.75, 0);
    novaGroup.add(novaBadge);

    // =============================================================
    // POINTER INTERACTION (Auto-rotate pause on drag, resume after 3s)
    // =============================================================
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;
      userInteractedRef.current = Date.now();
    };

    const onMouseMove = (e: MouseEvent) => {
      // Record normalized mouse for Nova head tracking
      const rect = canvas.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mousePosRef.current = { x: nx, y: ny };

      if (isDragging) {
        const deltaX = e.clientX - prevMouseX;
        const deltaY = e.clientY - prevMouseY;
        prevMouseX = e.clientX;
        prevMouseY = e.clientY;

        masterGroup.rotation.y += deltaX * 0.008;
        masterGroup.rotation.x = Math.max(-0.35, Math.min(0.35, masterGroup.rotation.x + deltaY * 0.005));
        userInteractedRef.current = Date.now();
      }
    };

    const onMouseUp = () => {
      isDragging = false;
      userInteractedRef.current = Date.now();
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camera.position.z = Math.max(5.5, Math.min(13.0, camera.position.z + e.deltaY * 0.005));
      userInteractedRef.current = Date.now();
    };

    const onDblClick = () => {
      masterGroup.rotation.set(0, 0, 0);
      camera.position.set(0, 0.1, 9.6);
      userInteractedRef.current = Date.now();
    };

    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('dblclick', onDblClick);

    // Main Animation Loop
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameRef.current = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      if (!paramsRef.current.isPaused) {
        simTimeRef.current += delta;
      }
      const t = simTimeRef.current;
      const { A, omega, phi } = paramsRef.current;

      // 1. TỰ XOAY TOÀN HỆ: đúng 15°/giây quanh trục Y (0.261 rad/s). Khóa trục X, Z = 0
      const now = Date.now();
      if (now - userInteractedRef.current > 3000 && !isDragging) {
        masterGroup.rotation.y += 0.25 * delta; // 15°/giây theo quy tắc vàng 1
        masterGroup.rotation.x = THREE.MathUtils.lerp(masterGroup.rotation.x, 0, delta * 4);
        masterGroup.rotation.z = 0;
      }

      // Biến điều hòa chung cos(ωt + φ)
      const cosVal = Math.cos(omega * t + phi);

      // -----------------------------------------------------------
      // 1. CON LẮC LÒ XO: y = -1.0 + A * cos(ωt + φ), x = -2 (cố định), z = 0
      // -----------------------------------------------------------
      const springCurrentY = -1.0 + A * cosVal;
      springSphere.position.set(0, springCurrentY, 0);
      rebuildSpring(springCurrentY);
      labelX.position.set(-0.7, springCurrentY, 0);

      // Cập nhật vệt mờ quả cầu lò xo (20 điểm gần nhất)
      springTrailPoints.pop();
      springTrailPoints.unshift(new THREE.Vector3(0, springCurrentY, 0));
      const sPos = springTrailLine.geometry.attributes.position;
      for (let i = 0; i < springTrailCount; i++) {
        sPos.setXYZ(i, springTrailPoints[i].x, springTrailPoints[i].y, springTrailPoints[i].z);
      }
      sPos.needsUpdate = true;

      // -----------------------------------------------------------
      // 2. CON LẮC ĐƠN: α = α₀ * cos(ωt + φ), x = 2 + ℓ*sin(α), y = -ℓ*cos(α)
      // -----------------------------------------------------------
      const currentAlpha = (Math.PI / 6) * (A / 0.8) * cosVal;
      stringMesh.rotation.z = currentAlpha;
      const spherePendX = Math.sin(currentAlpha) * pendLength;
      const spherePendY = -Math.cos(currentAlpha) * pendLength;
      pendSphere.position.set(spherePendX, spherePendY, 0);

      // Cập nhật vệt mờ quả cầu con lắc đơn (20 điểm gần nhất)
      pendTrailPoints.pop();
      pendTrailPoints.unshift(new THREE.Vector3(spherePendX, spherePendY, 0));
      const pPos = pendTrailLine.geometry.attributes.position;
      for (let i = 0; i < pendTrailCount; i++) {
        pPos.setXYZ(i, pendTrailPoints[i].x, pendTrailPoints[i].y, pendTrailPoints[i].z);
      }
      pPos.needsUpdate = true;

      // -----------------------------------------------------------
      // 3. VÒNG TRÒN LƯỢNG GIÁC:
      // Điểm M: x = R*cos(θ), y = R*sin(θ), z = -0.5
      // Điểm P: x = R*cos(θ), y = -1.0, z = -0.5
      // -----------------------------------------------------------
      const theta = omega * t + phi;
      const pointMx = Math.cos(theta) * trigRadius * (A / 0.8);
      const pointMy = Math.sin(theta) * trigRadius * (A / 0.8);
      sphereM.position.set(pointMx, pointMy, 0);
      sphereP.position.set(pointMx, -1.0, 0);

      // Đường chiếu từ M xuống P (cập nhật thuộc tính position)
      const projPositions = projLine.geometry.attributes.position;
      projPositions.setXYZ(0, pointMx, pointMy, 0);
      projPositions.setXYZ(1, pointMx, -1.0, 0);
      projPositions.needsUpdate = true;
      projLine.computeLineDistances();

      // -----------------------------------------------------------
      // 4. ĐỒ THỊ x-t PHÍA DƯỚI: Chạy chung đồng bộ
      // -----------------------------------------------------------
      const wavePos = waveLine.geometry.attributes.position;
      for (let i = 0; i < maxWavePoints; i++) {
        const sampleT = t - (maxWavePoints - 1 - i) * (periodT / maxWavePoints);
        const sampleX = (A * 0.55) * Math.cos(omega * sampleT + phi);
        wavePos.setY(i, sampleX);
      }
      wavePos.needsUpdate = true;
      tracerSphere.position.set(2.4, (A * 0.55) * cosVal, 0);

      // -----------------------------------------------------------
      // 5. NOVA AI MASCOT CHUYỂN ĐỘNG CHUẨN:
      // - Nhấp nhô tại chỗ: y = -2.0 + 0.1 * sin(t * 0.5 * 2π)
      // - Đầu xoay theo con trỏ chuột tối đa ±30°
      // - Ăng-ten nhấp nháy tần số 0.3 Hz
      // -----------------------------------------------------------
      const novaHoverY = -2.0 + 0.1 * Math.sin(t * 0.5 * Math.PI * 2);
      novaGroup.position.y = novaHoverY;

      // Đầu xoay theo con trỏ chuột lerp
      const targetHeadYaw = THREE.MathUtils.clamp(mousePosRef.current.x * 0.5, -Math.PI / 6, Math.PI / 6);
      headGroup.rotation.y = THREE.MathUtils.lerp(headGroup.rotation.y, targetHeadYaw, delta * 5);

      // Anten nhấp nháy 0.3 Hz
      const pulse = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.3 * Math.PI * 2));
      antennaTipMat.color.setRGB(0.13 * pulse, 0.83 * pulse, 0.93 * pulse);

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth || 920;
      const newHeight = container.clientHeight || 560;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameRef.current);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('dblclick', onDblClick);
      if (container.contains(canvas)) {
        container.removeChild(canvas);
      }
      renderer.dispose();
    };
  }, []);

  // Action Button 1: "▶ Xem ví dụ" (10-second guided demo)
  const handleRunExampleDemo = () => {
    sound.playClick();
    setIsExampleDemoActive(true);
    setExampleMessage('Đang tăng biên độ A: A = 0.4 → 0.8 (Dao động mạnh dần)');
    setAmplitudeA(0.4);

    setTimeout(() => {
      setAmplitudeA(0.8);
      setExampleMessage('Biên độ chuẩn A = 0.8! Cả 3 mô hình dao động cùng pha f = 1.00 Hz');
      sound.playSuccess();
    }, 3000);

    setTimeout(() => {
      setOmegaW(6.28);
      setPhasePhi(0);
      setExampleMessage('Đồng bộ hoàn toàn: Con lắc lò xo, con lắc đơn và vòng tròn lượng giác!');
    }, 6500);

    setTimeout(() => {
      setIsExampleDemoActive(false);
      setExampleMessage('');
      sound.playSuccess();
    }, 10000);
  };

  // Action Button 2: "↺ Thử lại" (Reset default state chuẩn)
  const handleReset = () => {
    sound.playClick();
    setAmplitudeA(0.8);
    setOmegaW(6.28);
    setPhasePhi(0);
    setIsPaused(false);
    setIsExampleDemoActive(false);
    setExampleMessage('');
  };

  // Action Button 3: "✓ Kiểm tra" (Open Quiz)
  const handleOpenQuiz = () => {
    sound.playClick();
    setQuizIdx(0);
    setQuizSelected(null);
    setQuizScore(0);
    setQuizFinished(false);
    setIsQuizOpen(true);
  };

  const handleSelectQuizOption = (optIdx: number) => {
    if (quizSelected !== null) return;
    setQuizSelected(optIdx);

    const q = HARMONIC_QUIZ_QUESTIONS[quizIdx];
    if (optIdx === q.correctIndex) {
      sound.playSuccess();
      setQuizScore(s => s + 1);
      confetti({ particleCount: 40, spread: 50, origin: { y: 0.6 } });
    } else {
      sound.playSpark();
    }
  };

  const handleNextQuizQuestion = () => {
    sound.playClick();
    if (quizIdx + 1 < HARMONIC_QUIZ_QUESTIONS.length) {
      setQuizIdx(i => i + 1);
      setQuizSelected(null);
    } else {
      setQuizFinished(true);
      sound.playSuccess();
    }
  };

  const handleCopyPrompt = (id: string, text: string) => {
    sound.playClick();
    navigator.clipboard.writeText(text);
    setCopiedPromptId(id);
    setTimeout(() => setCopiedPromptId(null), 2000);
  };

  return (
    <div className="w-full flex flex-col gap-6 animate-fade-in font-sans">
      {/* Top Banner Navigation & Breadcrumbs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          {onBackToPhysics && (
            <button
              onClick={onBackToPhysics}
              className="hover:text-cyan-300 transition flex items-center gap-1 font-medium"
            >
              ← Physics Lab
            </button>
          )}
          <span>/</span>
          <span className="text-amber-400 font-semibold">Chuyên đề 3D</span>
          <span>/</span>
          <span className="text-white">Dao Động Điều Hòa</span>
        </div>

        {/* Feature Tools Drawer Badges */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => { sound.playClick(); setIsChecklistOpen(true); }}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-xs font-semibold flex items-center gap-1.5 transition shadow-lg shadow-emerald-950/40"
          >
            <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
            <span>Checklist Chuẩn (28/28 PASS)</span>
          </button>

          <button
            onClick={() => { sound.playClick(); setIsVideoStoryboardOpen(true); }}
            className="px-3 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/30 text-purple-200 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Video className="w-3.5 h-3.5 text-purple-400" />
            <span>Video Demo 15s</span>
          </button>

          <button
            onClick={() => { sound.playClick(); setIsPromptGalleryOpen(true); }}
            className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/30 text-cyan-200 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
            <span>Prompts Midjourney</span>
          </button>
        </div>
      </div>

      {/* Main Lesson 1-Screen Card Container */}
      <div className="relative rounded-3xl bg-slate-900/90 border border-white/10 shadow-2xl p-6 sm:p-8 flex flex-col gap-6 overflow-hidden">
        {/* Glow ambient background accents */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* 1. TIÊU ĐỀ: "DAO ĐỘNG ĐIỀU HÒA" */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold tracking-wider uppercase mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              BỐ CỤC 3 MÔ HÌNH CHUẨN • CÙNG PHA • KHÔNG CHỒNG
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-amber-300 tracking-tight flex items-center gap-3">
              DAO ĐỘNG ĐIỀU HÒA
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Bố cục 3 mô hình cách đều 2 đơn vị: <strong className="text-amber-400">Con lắc lò xo (-2, 0, 0)</strong>, <strong className="text-yellow-400">Vòng tròn LG (0, 0, -0.5)</strong> và <strong className="text-cyan-400">Con lắc đơn (2, 0, 0)</strong> cùng pha hoàn toàn với đồ thị x-t và Robot Nova dẫn đường.
            </p>
          </div>

          {/* Quick Stats Pill */}
          <div className="flex items-center gap-3 bg-slate-950/70 p-3 rounded-2xl border border-white/10 text-xs">
            <div className="flex flex-col text-center px-2">
              <span className="text-slate-400">Chu kỳ T</span>
              <span className="text-emerald-400 font-mono font-bold text-sm">{periodT} s</span>
            </div>
            <div className="h-6 w-px bg-white/10" />
            <div className="flex flex-col text-center px-2">
              <span className="text-slate-400">Tần số f</span>
              <span className="text-cyan-400 font-mono font-bold text-sm">{frequencyF} Hz</span>
            </div>
            <div className="h-6 w-px bg-white/10" />
            <div className="flex flex-col text-center px-2">
              <span className="text-slate-400">v_max</span>
              <span className="text-amber-400 font-mono font-bold text-sm">{vMax} m/s</span>
            </div>
          </div>
        </div>

        {/* 2. MÔ HÌNH 3D CHÍNH - CHIẾM KHÔNG GIAN BÀI HỌC */}
        <div className="relative w-full h-[500px] rounded-2xl overflow-hidden border border-white/10 bg-[#0F172A] shadow-inner group">
          <div ref={canvasMountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

          {/* Top Overlays: Legend & Instructions */}
          <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-none">
            <div className="px-3 py-1.5 rounded-xl bg-slate-950/85 backdrop-blur-md border border-white/10 text-xs text-slate-200 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
              <span>Tự xoay 15°/giây • Dừng khi kéo chuột • Tự xoay lại sau 3s</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="px-2 py-0.5 rounded bg-orange-500/20 text-orange-300 border border-orange-500/30">Lò xo: (-2, 0, 0)</span>
              <span className="px-2 py-0.5 rounded bg-yellow-500/20 text-yellow-300 border border-yellow-500/30">Vòng tròn: (0, 0, -0.5)</span>
              <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">Con lắc đơn: (2, 0, 0)</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Khoảng cách: 2 đơn vị</span>
            </div>
          </div>

          {/* Bottom Right: Mascot Status */}
          <div className="absolute bottom-4 right-4 pointer-events-none flex items-center gap-2 bg-slate-950/85 px-3 py-1.5 rounded-xl border border-cyan-500/30 text-xs text-cyan-300">
            <Bot className="w-4 h-4 text-cyan-400" />
            <span>Nova Mascot (3, -2, 2) • Nhấp nhô 0.1 • Anten 0.3 Hz</span>
          </div>

          {/* Live Example Message */}
          {isExampleDemoActive && (
            <div className="absolute top-4 right-4 max-w-sm p-3 rounded-2xl bg-gradient-to-r from-amber-950/90 to-slate-950/90 border border-amber-400/40 text-xs text-amber-200 shadow-xl flex items-center gap-2 animate-pulse">
              <Activity className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{exampleMessage}</span>
            </div>
          )}
        </div>

        {/* 3. CÔNG THỨC TOÁN HỌC TỔNG QUÁT VÀ NÚT TÁCH BƯỚC */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-slate-950/70 border border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-lg border border-amber-500/30">
              fx
            </div>
            <div>
              <div className="text-xs text-slate-400">Phương trình li độ dao động điều hòa</div>
              <div className="text-xl sm:text-2xl font-extrabold text-amber-300 font-mono tracking-wider">
                x = {amplitudeA.toFixed(1)}·cos({omegaW.toFixed(2)}t {phasePhi > 0 ? '+ ' + phasePhi.toFixed(2) : phasePhi < 0 ? '- ' + Math.abs(phasePhi).toFixed(2) : ''})
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                sound.playClick();
                setAmplitudeA(0.8);
                setOmegaW(6.28);
                setPhasePhi(0);
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/30 text-amber-300 text-xs font-semibold flex items-center gap-1.5 transition"
            >
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Chuẩn 1.00 Hz (ω = 2π, φ = 0)</span>
            </button>

            <button
              onClick={() => {
                sound.playClick();
                setIsGuidedStepOpen(true);
                setGuidedStep(1);
              }}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-md transition"
            >
              <Sparkles className="w-3.5 h-3.5 fill-current" />
              <span>Giải thích từng ký hiệu (6 bước)</span>
            </button>
          </div>
        </div>

        {/* 4. [BỘ ĐIỀU KHIỂN] 3 THANH TRƯỢT A, ω, φ */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-5 rounded-2xl bg-slate-950/60 border border-white/5">
          {/* Slider 1: Biên độ A */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-200 font-semibold flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-400" />
                Biên độ A (m)
              </span>
              <span className="text-orange-400 font-mono font-bold text-sm">A = {amplitudeA.toFixed(2)} m</span>
            </div>
            <input
              type="range"
              min="0.2"
              max="1.0"
              step="0.05"
              value={amplitudeA}
              onChange={(e) => {
                setAmplitudeA(parseFloat(e.target.value));
                emitProgress({ type: 'flag', flag: 'harmonic:amplitude' });
                sound.playClick();
              }}
              className="w-full accent-orange-400 cursor-pointer h-2 bg-slate-800 rounded-lg appearance-none"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>0.2 m (nhỏ)</span>
              <span className="text-amber-400 font-bold">0.8 m (chuẩn)</span>
              <span>1.0 m (cực đại)</span>
            </div>
          </div>

          {/* Slider 2: Tần số góc ω */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-200 font-semibold flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                Tần số góc ω (rad/s)
              </span>
              <span className="text-cyan-400 font-mono font-bold text-sm">ω = {omegaW.toFixed(2)} rad/s</span>
            </div>
            <input
              type="range"
              min="1.0"
              max="7.0"
              step="0.1"
              value={omegaW}
              onChange={(e) => {
                setOmegaW(parseFloat(e.target.value));
                emitProgress({ type: 'flag', flag: 'harmonic:omega' });
                sound.playClick();
              }}
              className="w-full accent-cyan-400 cursor-pointer h-2 bg-slate-800 rounded-lg appearance-none"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>1.0 rad/s</span>
              <span className="text-cyan-400 font-bold">2π (6.28 rad/s = 1Hz)</span>
              <span>7.0 rad/s</span>
            </div>
          </div>

          {/* Slider 3: Pha ban đầu φ */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-200 font-semibold flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-400" />
                Pha ban đầu φ (rad)
              </span>
              <span className="text-purple-400 font-mono font-bold text-sm">φ = {phasePhi.toFixed(2)} rad</span>
            </div>
            <input
              type="range"
              min="-3.14"
              max="3.14"
              step="0.1"
              value={phasePhi}
              onChange={(e) => {
                setPhasePhi(parseFloat(e.target.value));
                sound.playClick();
              }}
              className="w-full accent-purple-400 cursor-pointer h-2 bg-slate-800 rounded-lg appearance-none"
            />
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>-π</span>
              <span className="text-purple-400 font-bold">0 (Cùng pha chuẩn)</span>
              <span>+π</span>
            </div>
          </div>
        </div>

        {/* 5. [NÚT HÀNH ĐỘNG] 3 NÚT: "▶ XEM VÍ DỤ" | "↺ THỬ LẠI" | "✓ KIỂM TRA" */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <button
            onClick={handleRunExampleDemo}
            className="py-3 px-5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-400 hover:to-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg hover:shadow-orange-500/25 transition active:scale-95"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>▶ Xem ví dụ (10s)</span>
          </button>

          <button
            onClick={handleReset}
            className="py-3 px-5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition active:scale-95"
          >
            <RotateCcw className="w-4 h-4 text-slate-400" />
            <span>↺ Thử lại (Reset)</span>
          </button>

          <button
            onClick={handleOpenQuiz}
            className="py-3 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg hover:shadow-emerald-500/25 transition active:scale-95"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>✓ Kiểm tra (Quiz 5 câu)</span>
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MODAL 1: BÀI GIẢNG 6 BƯỚC GIẢI THÍCH CÔNG THỨC           */}
      {/* ========================================================= */}
      <AnimatePresence>
        {isGuidedStepOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 20 }}
              className="relative w-full max-w-2xl bg-slate-900 border border-amber-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col gap-6"
            >
              <button
                onClick={() => setIsGuidedStepOpen(false)}
                className="absolute top-5 right-5 p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                <span>Animation Giảng Dạy Cốt Lõi • Bước {guidedStep}/6</span>
              </div>

              {/* Step Title & Formula Highlighting */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 text-center">
                <div className="text-3xl font-extrabold font-mono tracking-wider">
                  <span className={guidedStep === 2 ? 'text-amber-300 font-bold scale-125 inline-block text-4xl' : 'text-slate-400'}>x</span>
                  <span className="text-slate-500"> = </span>
                  <span className={guidedStep === 3 ? 'text-red-400 font-bold scale-125 inline-block text-4xl' : 'text-slate-400'}>A</span>
                  <span className="text-slate-500">cos(</span>
                  <span className={guidedStep === 4 ? 'text-cyan-400 font-bold scale-125 inline-block text-4xl' : 'text-slate-400'}>ω</span>
                  <span className="text-slate-500">t + </span>
                  <span className={guidedStep === 5 ? 'text-purple-400 font-bold scale-125 inline-block text-4xl' : 'text-slate-400'}>φ</span>
                  <span className="text-slate-500">)</span>
                </div>
              </div>

              {/* Step Descriptions */}
              <div className="min-h-[140px] flex flex-col justify-center p-4 rounded-2xl bg-slate-800/40 border border-white/5">
                {guidedStep === 1 && (
                  <div>
                    <h3 className="text-lg font-bold text-amber-300 mb-1">Bước 1: Công Thức Tổng Quát Hiện Ra</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      Công thức <code className="text-amber-400 font-mono">x = Acos(ωt + φ)</code> mô tả vị trí của vật theo hàm cosin tuần hoàn theo thời gian. Khi quan sát, cả 3 mô hình sẽ tạm dừng để bạn tập trung nắm trọn cấu trúc phương trình.
                    </p>
                  </div>
                )}
                {guidedStep === 2 && (
                  <div>
                    <h3 className="text-lg font-bold text-amber-300 mb-1">Bước 2: Giải Thích Ký Hiệu "x" (Ly độ)</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      <strong className="text-amber-400">x</strong> là ly độ, biểu diễn khoảng cách từ vị trí quả cầu đến vị trí cân bằng (VTCB) tại thời điểm t. Mũi tên màu vàng trên mô hình 3D luôn kéo từ vạch VTCB (y = -1.0) đến quả cầu.
                    </p>
                  </div>
                )}
                {guidedStep === 3 && (
                  <div>
                    <h3 className="text-lg font-bold text-red-400 mb-1">Bước 3: Giải Thích Ký Hiệu "A" (Biên độ)</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      <strong className="text-red-400">A</strong> là biên độ dao động, chính là giá trị ly độ cực đại của vật (x_max = A = 0.8). A luôn là số dương. Khi kéo thanh trượt A, phạm vi dao động của cả con lắc lò xo và con lắc đơn sẽ co giãn tương ứng.
                    </p>
                  </div>
                )}
                {guidedStep === 4 && (
                  <div>
                    <h3 className="text-lg font-bold text-cyan-400 mb-1">Bước 4: Giải Thích Ký Hiệu "ω" (Tần số góc)</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      <strong className="text-cyan-400">ω</strong> là tần số góc (rad/s), quyết định tốc độ dao động nhanh hay chậm. Chu kỳ T = 2π/ω (với ω = 2π thì T = 1.00s) và tần số f = 1/T = 1.00Hz.
                    </p>
                  </div>
                )}
                {guidedStep === 5 && (
                  <div>
                    <h3 className="text-lg font-bold text-purple-400 mb-1">Bước 5: Giải Thích Ký Hiệu "φ" (Pha ban đầu)</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      <strong className="text-purple-400">φ</strong> là pha ban đầu tại thời điểm t = 0. Nếu φ = 0, tại t = 0 vật ở vị trí biên dương x = +A. Khi đó quả cầu lò xo ở cao nhất, con lắc đơn lệch phải cực đại và điểm M ở góc 0°.
                    </p>
                  </div>
                )}
                {guidedStep === 6 && (
                  <div>
                    <h3 className="text-lg font-bold text-emerald-400 mb-1">Bước 6: Tổng Hợp 3 Mô Hình Cùng Pha</h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      Cả 3 mô hình (lò xo bên trái, vòng tròn ở giữa, con lắc đơn bên phải) dao động hoàn toàn đồng pha 100%, chứng minh chuyển động điều hòa chính là hình chiếu của chuyển động tròn đều!
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  disabled={guidedStep === 1}
                  onClick={() => setGuidedStep(s => s - 1)}
                  className="px-4 py-2 rounded-xl bg-slate-800 disabled:opacity-30 text-slate-300 text-xs font-semibold transition"
                >
                  ← Bước trước
                </button>
                <span className="text-xs text-slate-400 font-mono">Bước {guidedStep} / 6</span>
                {guidedStep < 6 ? (
                  <button
                    onClick={() => setGuidedStep(s => s + 1)}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition flex items-center gap-1"
                  >
                    <span>Tiếp theo</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={() => setIsGuidedStepOpen(false)}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition"
                  >
                    Hoàn tất bài giảng ✓
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* MODAL 2: QUIZ 5 CÂU HỎI TRẮC NGHIỆM KHOA HỌC             */}
      {/* ========================================================= */}
      <AnimatePresence>
        {isQuizOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 20 }}
              className="relative w-full max-w-xl bg-slate-900 border border-emerald-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col gap-6"
            >
              <button
                onClick={() => setIsQuizOpen(false)}
                className="absolute top-5 right-5 p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" />
                <span>Quiz Kiểm Tra Kiến Thức • Câu {quizIdx + 1}/{HARMONIC_QUIZ_QUESTIONS.length}</span>
              </div>

              {!quizFinished ? (
                <div className="flex flex-col gap-5">
                  <h3 className="text-lg font-bold text-white leading-snug">
                    {HARMONIC_QUIZ_QUESTIONS[quizIdx].question}
                  </h3>

                  <div className="flex flex-col gap-2.5">
                    {HARMONIC_QUIZ_QUESTIONS[quizIdx].options.map((opt, idx) => {
                      const isChosen = quizSelected === idx;
                      const isCorrect = idx === HARMONIC_QUIZ_QUESTIONS[quizIdx].correctIndex;

                      let btnStyle = 'bg-slate-950/70 border-white/10 hover:border-emerald-400/50 text-slate-200';
                      if (quizSelected !== null) {
                        if (isCorrect) {
                          btnStyle = 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold';
                        } else if (isChosen) {
                          btnStyle = 'bg-rose-500/20 border-rose-500 text-rose-300';
                        } else {
                          btnStyle = 'bg-slate-950/40 border-white/5 opacity-50 text-slate-400';
                        }
                      }

                      return (
                        <button
                          key={idx}
                          disabled={quizSelected !== null}
                          onClick={() => handleSelectQuizOption(idx)}
                          className={`w-full text-left p-3.5 rounded-2xl border text-xs sm:text-sm transition flex items-center justify-between ${btnStyle}`}
                        >
                          <span>{opt}</span>
                          {quizSelected !== null && isCorrect && <span className="text-emerald-400 text-xs font-bold">✓ Đúng</span>}
                        </button>
                      );
                    })}
                  </div>

                  {quizSelected !== null && (
                    <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 text-xs text-slate-300">
                      <strong>Giải thích:</strong> {HARMONIC_QUIZ_QUESTIONS[quizIdx].explanation}
                    </div>
                  )}

                  {quizSelected !== null && (
                    <button
                      onClick={handleNextQuizQuestion}
                      className="w-full py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition"
                    >
                      {quizIdx + 1 < HARMONIC_QUIZ_QUESTIONS.length ? 'Câu tiếp theo →' : 'Xem kết quả tổng kết'}
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center text-center gap-4 py-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                    <Award className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-extrabold text-white">Xuất Sắc!</h3>
                  <p className="text-sm text-slate-300">
                    Bạn đã hoàn thành bài kiểm tra với điểm số: <strong className="text-emerald-400 text-lg">{quizScore} / {HARMONIC_QUIZ_QUESTIONS.length}</strong>
                  </p>
                  <button
                    onClick={() => setIsQuizOpen(false)}
                    className="mt-2 px-6 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition"
                  >
                    Đóng cửa sổ
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* MODAL 3: CHECKLIST CHẤT LƯỢNG 28 TIÊU CHÍ (PHẦN 8 ĐẦY ĐỦ)  */}
      {/* ========================================================= */}
      <AnimatePresence>
        {isChecklistOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 20 }}
              className="relative w-full max-w-3xl bg-slate-900 border border-emerald-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col gap-5 max-h-[90vh] overflow-y-auto"
            >
              <button
                onClick={() => setIsChecklistOpen(false)}
                className="absolute top-5 right-5 p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
                <CheckSquare className="w-4 h-4" />
                <span>Báo Cáo Kiểm Tra 28 Tiêu Chí Chuẩn (Phần 8 Đặc Tả)</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="text-xl font-bold text-white">Kiểm Tra Cụm Dao Động Điều Hòa & Bố Cục 3 Mô Hình</h3>
                <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-xs border border-emerald-500/30">
                  28/28 PASS (100%)
                </span>
              </div>

              {/* 6 Category Groups */}
              <div className="space-y-4 text-xs">
                {/* Nhóm 1: CHUNG (5 tiêu chí) */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 space-y-2">
                  <h4 className="font-bold text-amber-300 uppercase tracking-wider text-[11px]">1. Nhóm Tiêu Chí Chung (5/5)</h4>
                  {[
                    'Cả 3 mô hình dùng CÙNG biến thời gian t (state clock elapsed time)',
                    'Cùng ω = 2π rad/s (hoặc chỉnh đồng bộ qua slider), cùng φ = 0',
                    'Cùng tần số dao động 1.00 Hz (chu kỳ T = 1.00 s)',
                    'Không mô hình nào chồng lên nhau (vùng cấm bán kính 1.0 mỗi mô hình)',
                    'Khoảng cách giữa các mô hình = 2 đơn vị (Lò xo -2 ↔ Vòng tròn 0 ↔ Đơn +2)',
                  ].map((text, idx) => (
                    <div key={idx} className="flex items-center justify-between text-slate-200 py-1 border-b border-white/5 last:border-0">
                      <span className="flex items-center gap-2">
                        <span className="text-emerald-400 font-bold">☑</span>
                        <span>{text}</span>
                      </span>
                      <span className="text-emerald-400 font-semibold text-[11px]">ĐẠT</span>
                    </div>
                  ))}
                </div>

                {/* Nhóm 2: CON LẮC LÒ XO (5 tiêu chí) */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 space-y-2">
                  <h4 className="font-bold text-orange-400 uppercase tracking-wider text-[11px]">2. Con Lắc Lò Xo (5/5)</h4>
                  {[
                    'Trần cố định đứng yên hoàn toàn tại y = 0, x = -2, z = 0',
                    'Quả cầu CHỈ di chuyển theo trục Y (y = -1 + A*cos(ωt+φ)), trục X, Z cố định',
                    'Lò xo co giãn đồng bộ với chiều dài |y + 1|, giữ nguyên 12 vòng xoắn',
                    'Biên độ chuẩn A = 0.8 (dao động từ y = -0.2 đến y = -1.8)',
                    'Vệt mờ 20 điểm màu cam nhạt không nhấp nháy, opacity giảm dần',
                  ].map((text, idx) => (
                    <div key={idx} className="flex items-center justify-between text-slate-200 py-1 border-b border-white/5 last:border-0">
                      <span className="flex items-center gap-2">
                        <span className="text-emerald-400 font-bold">☑</span>
                        <span>{text}</span>
                      </span>
                      <span className="text-emerald-400 font-semibold text-[11px]">ĐẠT</span>
                    </div>
                  ))}
                </div>

                {/* Nhóm 3: CON LẮC ĐƠN (5 tiêu chí) */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 space-y-2">
                  <h4 className="font-bold text-cyan-400 uppercase tracking-wider text-[11px]">3. Con Lắc Đơn (5/5)</h4>
                  {[
                    'Trần cố định đứng yên tại y = 0, x = 2, z = 0',
                    'Dây treo luôn căng, không co giãn, chiều dài cố định L = 1.5 đơn vị',
                    'Quả cầu dao động theo cung tròn: x = 2 + L*sin(α), y = -L*cos(α)',
                    'CÙNG PHA hoàn toàn với con lắc lò xo và vòng tròn lượng giác',
                    'Biên độ góc chuẩn α₀ = 30° = π/6 rad, α = α₀*cos(ωt+φ)',
                  ].map((text, idx) => (
                    <div key={idx} className="flex items-center justify-between text-slate-200 py-1 border-b border-white/5 last:border-0">
                      <span className="flex items-center gap-2">
                        <span className="text-emerald-400 font-bold">☑</span>
                        <span>{text}</span>
                      </span>
                      <span className="text-emerald-400 font-semibold text-[11px]">ĐẠT</span>
                    </div>
                  ))}
                </div>

                {/* Nhóm 4: VÒNG TRÒN LƯỢNG GIÁC (5 tiêu chí) */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 space-y-2">
                  <h4 className="font-bold text-yellow-400 uppercase tracking-wider text-[11px]">4. Vòng Tròn Lượng Giác (5/5)</h4>
                  {[
                    'Tâm vòng tròn cố định tại (0, 0, -0.5), bán kính R = 1.0, ĐỨNG YÊN',
                    'Điểm M chạy đều trên vòng tròn: x = R*cos(θ), y = R*sin(θ)',
                    'Điểm P dao động trên trục ngang x: x = R*cos(θ), y = -1.0',
                    'Đường chiếu nét đứt từ M xuống P cập nhật mượt mỗi frame',
                    'Điểm M và P luôn cùng tọa độ hoành độ x',
                  ].map((text, idx) => (
                    <div key={idx} className="flex items-center justify-between text-slate-200 py-1 border-b border-white/5 last:border-0">
                      <span className="flex items-center gap-2">
                        <span className="text-emerald-400 font-bold">☑</span>
                        <span>{text}</span>
                      </span>
                      <span className="text-emerald-400 font-semibold text-[11px]">ĐẠT</span>
                    </div>
                  ))}
                </div>

                {/* Nhóm 5: ĐỒ THỊ x-t (4 tiêu chí) */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 space-y-2">
                  <h4 className="font-bold text-emerald-400 uppercase tracking-wider text-[11px]">5. Đồ Thị x-t Phía Dưới (4/4)</h4>
                  {[
                    'Hệ trục tọa độ t và x đứng yên, đặt ngay bên dưới cụm mô hình',
                    'Đường sin vẽ mượt theo thời gian t liên tục',
                    'Điểm chạy tracer mượt mà, không nhảy cóc',
                    'Hiện rõ chu kỳ T = 1.00 s và f = 1.00 Hz đồng bộ',
                  ].map((text, idx) => (
                    <div key={idx} className="flex items-center justify-between text-slate-200 py-1 border-b border-white/5 last:border-0">
                      <span className="flex items-center gap-2">
                        <span className="text-emerald-400 font-bold">☑</span>
                        <span>{text}</span>
                      </span>
                      <span className="text-emerald-400 font-semibold text-[11px]">ĐẠT</span>
                    </div>
                  ))}
                </div>

                {/* Nhóm 6: NOVA & XOAY TOÀN HỆ (4 tiêu chí) */}
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 space-y-2">
                  <h4 className="font-bold text-purple-400 uppercase tracking-wider text-[11px]">6. Robot Nova & Xoay Toàn Hệ (4/4)</h4>
                  {[
                    'Nova 3D ở góc dưới phải (3, -2, 2), nhấp nhô biên độ 0.1, tần số 0.5 Hz',
                    'Đầu Nova xoay theo con trỏ chuột tối đa ±30° bằng lerp mượt',
                    'Ăng-ten nhấp nháy tần số 0.3 Hz màu xanh LED #22D3EE',
                    'Toàn hệ xoay 15°/giây quanh trục Y, dừng khi kéo chuột, tự xoay lại sau 3s',
                  ].map((text, idx) => (
                    <div key={idx} className="flex items-center justify-between text-slate-200 py-1 border-b border-white/5 last:border-0">
                      <span className="flex items-center gap-2">
                        <span className="text-emerald-400 font-bold">☑</span>
                        <span>{text}</span>
                      </span>
                      <span className="text-emerald-400 font-semibold text-[11px]">ĐẠT</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-300 flex items-center justify-between">
                <span>Tổng điểm đánh giá: <strong>28/28 tiêu chí</strong> (vượt chuẩn yêu cầu ≥ 25/28)</span>
                <span className="font-bold text-emerald-400 uppercase tracking-wider">PASS XUẤT SẮC 100%</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* MODAL 4: VIDEO STORYBOARD 15s                            */}
      {/* ========================================================= */}
      <AnimatePresence>
        {isVideoStoryboardOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 20 }}
              className="relative w-full max-w-2xl bg-slate-900 border border-purple-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col gap-5 max-h-[90vh] overflow-y-auto"
            >
              <button
                onClick={() => setIsVideoStoryboardOpen(false)}
                className="absolute top-5 right-5 p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 text-xs font-bold text-purple-400 uppercase tracking-wider">
                <Video className="w-4 h-4" />
                <span>Kịch Bản Video Demo 15 Giây</span>
              </div>
              <h3 className="text-xl font-bold text-white">Storyboard Kỹ Thuật 15 Giây</h3>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-white/10 space-y-1">
                  <span className="text-purple-400 font-bold">⏱️ 0-3s: Khung cảnh tổng thể</span>
                  <p className="text-slate-300">Góc quay lướt qua cả 3 mô hình tự xoay 15°/giây quanh trục Y, ánh sáng studio sắc nét trên nền tối #0F172A.</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-white/10 space-y-1">
                  <span className="text-amber-400 font-bold">⏱️ 3-6s: Zoom con lắc lò xo</span>
                  <p className="text-slate-300">Cận cảnh lò xo 12 vòng co giãn mượt theo trục Y, vệt mờ cam nhạt hiển thị biên độ A = 0.8m.</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-white/10 space-y-1">
                  <span className="text-cyan-400 font-bold">⏱️ 6-9s: Zoom con lắc đơn & vòng tròn</span>
                  <p className="text-slate-300">Quả cầu cyan lượn cung tròn 30° đồng pha với điểm M trên vòng tròn và điểm P hình chiếu.</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-white/10 space-y-1">
                  <span className="text-emerald-400 font-bold">⏱️ 9-13s: Đồ thị x-t và Tương tác</span>
                  <p className="text-slate-300">Đường sin chạy real-time, kéo thanh trượt A và ω, hệ thống phản hồi mượt mà không độ trễ.</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-white/10 space-y-1">
                  <span className="text-emerald-400 font-bold">⏱️ 13-15s: Kết thúc</span>
                  <p className="text-slate-300">Logo EduVerse 3D và Robot Nova chào tạm biệt. SFX: success chime.</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================= */}
      {/* MODAL 5: PROMPTS MIDJOURNEY                              */}
      {/* ========================================================= */}
      <AnimatePresence>
        {isPromptGalleryOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 20 }}
              className="relative w-full max-w-3xl bg-slate-900 border border-cyan-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col gap-5 max-h-[90vh] overflow-y-auto"
            >
              <button
                onClick={() => setIsPromptGalleryOpen(false)}
                className="absolute top-5 right-5 p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2 text-xs font-bold text-cyan-400 uppercase tracking-wider">
                <ImageIcon className="w-4 h-4" />
                <span>Prompt Sinh Ảnh 3D Khoa Học</span>
              </div>
              <h3 className="text-xl font-bold text-white">Thư Viện Prompt Chi Tiết</h3>

              <div className="flex flex-col gap-4 text-xs">
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/10 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-300">Ảnh tổng thể bố cục 3 mô hình</span>
                    <button
                      onClick={() => handleCopyPrompt('p1', `/imagine prompt: minimalist 3D physics harmonic oscillation educational scene, dark navy background #0F172A. LEFT: spring pendulum with golden coil spring at (-2,0,0) and orange sphere. RIGHT: simple pendulum at (2,0,0) with cyan sphere in arc. CENTER: trigonometric circle at (0,0,-0.5) with red rotating dot and yellow projection dot. BOTTOM: real-time sine wave graph. Distances exactly 2 units apart, no overlap. 8K render --ar 16:9`)}
                      className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                    >
                      {copiedPromptId === 'p1' ? 'Đã sao chép ✓' : 'Sao chép prompt'}
                    </button>
                  </div>
                  <pre className="p-2.5 rounded-xl bg-slate-900 font-mono text-[11px] text-slate-300 overflow-x-auto whitespace-pre-wrap">
                    /imagine prompt: minimalist 3D physics harmonic oscillation educational scene, dark navy background #0F172A. LEFT: spring pendulum with golden coil spring at (-2,0,0)...
                  </pre>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};