import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'motion/react';
import {
  createEduRenderer,
  createMatteAtomMaterial,
  createMatteMetalMaterial,
  createLabelSprite,
} from '../utils/threeHelpers';
import { sound } from '../utils/soundEffects';
import {
  parseToTutorProblem,
  SAMPLE_TUTOR_PROBLEMS,
  TutorProblem,
} from '../utils/tutorData';
import { analyzeProblemWithFallback } from '../services/aiService';
import {
  Bot,
  Sparkles,
  ArrowRight,
  RotateCcw,
  Sliders,
  HelpCircle,
  CheckCircle2,
  Send,
  Zap,
  Layers,
  ChevronRight,
  X,
  Camera,
  Mic,
  ZoomIn,
  ZoomOut,
  Play,
  Pause,
  BookOpen,
  AlertTriangle,
  PlusCircle,
  FileText,
  Lightbulb,
} from 'lucide-react';

interface AiProblemSolverProps {
  onGoToFullLesson?: (subject: string) => void;
  initialPrompt?: string;
}

export const AiProblemSolver: React.FC<AiProblemSolverProps> = ({ onGoToFullLesson, initialPrompt }) => {
  // Navigation / 3-Page Workflow State
  // 'input' = Trang 1: Nhap de
  // 'confirm' = Trang 2: AI doc hieu de & xac nhan
  // 'solution' = Trang 3: 3D + Giai chi tiet
  const [solverPage, setSolverPage] = useState<'input' | 'confirm' | 'solution'>(
    initialPrompt ? 'confirm' : 'input'
  );

  const [inputText, setInputText] = useState<string>(
    initialPrompt || 'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Gọi M là trung điểm SC. Tìm giao tuyến của (ABM) và (SBD).'
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingStep, setLoadingStep] = useState<string>('');

  // Current analyzed tutor problem
  const [tutorProblem, setTutorProblem] = useState<TutorProblem>(() =>
    parseToTutorProblem(
      initialPrompt || 'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Gọi M là trung điểm SC. Tìm giao tuyến của (ABM) và (SBD).'
    )
  );

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      setInputText(initialPrompt);
      const parsed = parseToTutorProblem(initialPrompt);
      setTutorProblem(parsed);
      setSolverPage('confirm');
    }
  }, [initialPrompt]);

  // Active assistant tool tab in solution view
  const [activeSupportTab, setActiveSupportTab] = useState<'none' | 'simpler' | 'mistakes' | 'similar'>('none');

  // 3D Viewport Controls
  const [isRotating, setIsRotating] = useState<boolean>(true);
  const [zoomLevel, setZoomLevel] = useState<number>(7.5);
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const userInteractingRef = useRef<boolean>(false);
  const lastMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const masterGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  // OCR modal simulation
  const [showOcrModal, setShowOcrModal] = useState<boolean>(false);
  const [ocrScanning, setOcrScanning] = useState<boolean>(false);

  // Voice recognition simulation
  const [isListening, setIsListening] = useState<boolean>(false);

  const [uploadedImgName, setUploadedImgName] = useState<string | null>(null);
  const [solverNotice, setSolverNotice] = useState<string | null>(null);

  // Step 1 -> Step 2: Trigger AI Analysis via unified aiService (with 10s AbortController timeout & fallback)
  const handleAnalyzeProblem = async () => {
    if (!inputText.trim()) return;
    sound.playWhoosh();
    setSolverNotice(null);
    setIsLoading(true);
    setLoadingStep('🔍 Đang đọc hiểu câu chữ & cấu trúc đề bài tiếng Việt...');

    const msgTimer = window.setTimeout(() => {
      setLoadingStep('🧠 Nhận diện dạng toán & chuẩn bị mô hình 3D trực quan...');
    }, 550);

    try {
      const response = await analyzeProblemWithFallback(inputText, { useRemoteApi: false });
      window.clearTimeout(msgTimer);
      setTutorProblem(response.problem);
      if (response.fallbackTriggered && response.notice) {
        setSolverNotice(response.notice);
      }
      setIsLoading(false);
      setSolverPage('confirm');
      sound.playSuccess();
    } catch {
      window.clearTimeout(msgTimer);
      setTutorProblem(parseToTutorProblem(inputText));
      setSolverNotice('🤖 AI đang bận một chút, mình chuyển sang lời giải trực quan cục bộ nhé!');
      setIsLoading(false);
      setSolverPage('confirm');
    }
  };

  // Step 2 -> Step 3: Student Confirms AI understood correctly
  const handleConfirmAndProceed = () => {
    sound.playSpark();
    setSolverPage('solution'); // Move to Page 3
    setActiveSupportTab('none');
  };

  // Step 2 -> Step 1: Student wants to edit the prompt
  const handleEditInput = () => {
    sound.playClick();
    setSolverPage('input');
  };

  // OCR Simulation
  const handleSimulateOcr = (sampleText: string) => {
    setOcrScanning(true);
    sound.playWhoosh();
    setTimeout(() => {
      setInputText(sampleText);
      setOcrScanning(false);
      setShowOcrModal(false);
      sound.playSuccess();
    }, 1200);
  };

  // Voice Simulation
  const handleSimulateVoice = () => {
    setIsListening(true);
    sound.playSpark();
    setTimeout(() => {
      setInputText(
        'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Gọi M là trung điểm SC. Tìm giao tuyến của (ABM) và (SBD).'
      );
      setIsListening(false);
      sound.playSuccess();
    }, 1500);
  };

  // -------------------------------------------------------------------------
  // 3D Three.js Model Renderer for Current Problem
  // Strict 8 Golden Rules: 15°/s Y auto-rotation, matte materials (roughness 0.6),
  // dark #0F172A background, 3 balanced lights, absolute coords.
  // -------------------------------------------------------------------------
  useEffect(() => {
    if (solverPage !== 'solution') return;
    const container = canvasMountRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a); // Golden Rule: #0F172A

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(2.8, 2.2, zoomLevel);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const renderer = createEduRenderer(canvas);
    renderer.setSize(width, height);

    // 3 balanced lights (Golden Rule: max 3 lights)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(6, 8, 6);
    scene.add(dirLight);

    const softFillLight = new THREE.PointLight(0x38bdf8, 0.6, 20);
    softFillLight.position.set(-6, -2, 4);
    scene.add(softFillLight);

    const masterGroup = new THREE.Group();
    scene.add(masterGroup);
    masterGroupRef.current = masterGroup;

    // Standard matte materials
    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.6,
      metalness: 0.1,
    });
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.5,
      metalness: 0.1,
      emissive: 0xef4444,
      emissiveIntensity: 0.35,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.4,
      metalness: 0.2,
      emissive: 0xfacc15,
      emissiveIntensity: 0.45,
    });
    const cyanPlaneMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      roughness: 0.4,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const purplePlaneMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      roughness: 0.4,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const animatedObjects: { update: (time: number, dt: number) => void }[] = [];

    // Helper: Create cylinder edge connecting 2 points
    const createEdgeTube = (p1: THREE.Vector3, p2: THREE.Vector3, mat: THREE.Material, radius = 0.03) => {
      const dir = new THREE.Vector3().subVectors(p2, p1);
      const len = dir.length();
      const geom = new THREE.CylinderGeometry(radius, radius, len, 16);
      const mesh = new THREE.Mesh(geom, mat);
      const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      mesh.position.copy(mid);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      masterGroup.add(mesh);
      return mesh;
    };

    // Helper: Create sphere point
    const createPointMarker = (pos: THREE.Vector3, mat: THREE.Material, radius = 0.1, label?: string) => {
      const geom = new THREE.SphereGeometry(radius, 24, 24);
      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.copy(pos);
      masterGroup.add(mesh);

      if (label) {
        const sprite = createLabelSprite(label, {
          fontSize: 64,
          textColor: '#ffffff',
          bgColor: 'rgba(15, 23, 42, 0.85)',
          scale: [0.65, 0.35, 1],
        });
        sprite.position.set(0, radius + 0.2, 0);
        mesh.add(sprite);
      }
      return mesh;
    };

    // =========================================================================
    // MODEL TYPE 1: PYRAMID S.ABCD (SPATIAL GEOMETRY INTERSECTION)
    // =========================================================================
    if (tutorProblem.modelType === 'pyramid') {
      const S = new THREE.Vector3(0, 2.2, 0);
      const A = new THREE.Vector3(-1.8, -1.2, 1.2);
      const B = new THREE.Vector3(-0.6, -1.2, -1.4);
      const C = new THREE.Vector3(1.8, -1.2, -1.4);
      const D = new THREE.Vector3(0.6, -1.2, 1.2);

      // Base Center O (intersection of AC and BD)
      const O = new THREE.Vector3(0, -1.2, -0.1);

      // Midpoint M on SC
      const M = new THREE.Vector3().addVectors(S, C).multiplyScalar(0.5);

      // Point I (intersection of AM and SO in triangle SAC = Centroid)
      const I = new THREE.Vector3().add(S).add(A).add(C).multiplyScalar(1 / 3);

      // Draw Base Edges
      createEdgeTube(A, B, edgeMat);
      createEdgeTube(B, C, edgeMat);
      createEdgeTube(C, D, edgeMat);
      createEdgeTube(D, A, edgeMat);

      // Draw Lateral Edges
      createEdgeTube(S, A, edgeMat);
      createEdgeTube(S, B, edgeMat);
      createEdgeTube(S, C, edgeMat);
      createEdgeTube(S, D, edgeMat);

      // Base diagonals AC and BD
      const dashMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6 });
      createEdgeTube(A, C, dashMat, 0.018);
      createEdgeTube(B, D, dashMat, 0.018);

      // Height Axis SO
      createEdgeTube(S, O, new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 }), 0.022);

      // Line AM
      createEdgeTube(A, M, new THREE.MeshStandardMaterial({ color: 0xc084fc, roughness: 0.5 }), 0.024);

      // Glowing Intersection Line BI (Yellow Glow)
      const biMesh = createEdgeTube(B, I, goldMat, 0.05);

      // Glowing pulse animation on Intersection Line BI
      animatedObjects.push({
        update: (time) => {
          const s = 1.0 + Math.sin(time * 3) * 0.15;
          biMesh.scale.set(s, 1, s);
        },
      });

      // Translucent Plane SBD
      const sbdGeom = new THREE.BufferGeometry();
      const sbdVertices = new Float32Array([
        S.x, S.y, S.z,
        B.x, B.y, B.z,
        D.x, D.y, D.z,
      ]);
      sbdGeom.setAttribute('position', new THREE.BufferAttribute(sbdVertices, 3));
      sbdGeom.computeVertexNormals();
      const sbdMesh = new THREE.Mesh(sbdGeom, cyanPlaneMat);
      masterGroup.add(sbdMesh);

      // Translucent Plane ABM
      const abmGeom = new THREE.BufferGeometry();
      const abmVertices = new Float32Array([
        A.x, A.y, A.z,
        B.x, B.y, B.z,
        M.x, M.y, M.z,
      ]);
      abmGeom.setAttribute('position', new THREE.BufferAttribute(abmVertices, 3));
      abmGeom.computeVertexNormals();
      const abmMesh = new THREE.Mesh(abmGeom, purplePlaneMat);
      masterGroup.add(abmMesh);

      // Vertex Markers
      createPointMarker(S, edgeMat, 0.1, 'S (Đỉnh)');
      createPointMarker(A, edgeMat, 0.09, 'A');
      createPointMarker(B, edgeMat, 0.09, 'B (Điểm 1)');
      createPointMarker(C, edgeMat, 0.09, 'C');
      createPointMarker(D, edgeMat, 0.09, 'D');
      createPointMarker(O, new THREE.MeshStandardMaterial({ color: 0x38bdf8 }), 0.08, 'O');

      // Key Highlights: Red Point M & Gold Point I
      const mPoint = createPointMarker(M, redMat, 0.13, 'M (Trung điểm SC)');
      const iPoint = createPointMarker(I, goldMat, 0.14, 'I = AM ∩ SO');

      // Pulse Point M
      animatedObjects.push({
        update: (time) => {
          const pulse = 1.0 + Math.sin(time * 4) * 0.2;
          mPoint.scale.set(pulse, pulse, pulse);
          iPoint.scale.set(pulse, pulse, pulse);
        },
      });

      // Top Header 3D Formula
      const titleSprite = createLabelSprite('(ABM) ∩ (SBD) = BI', {
        fontSize: 70,
        textColor: '#facc15',
        bgColor: 'rgba(15, 23, 42, 0.9)',
        borderColor: '#facc15',
        scale: [1.8, 0.65, 1],
      });
      titleSprite.position.set(0, 2.8, 0);
      masterGroup.add(titleSprite);
    }

    // =========================================================================
    // MODEL TYPE 1B: TETRAHEDRON / PRISM / BOX (FULL 4 GEOMETRY SOLIDS)
    // =========================================================================
    else if (
      tutorProblem.modelType === 'tetrahedron' ||
      tutorProblem.modelType === 'prism' ||
      tutorProblem.modelType === 'box'
    ) {
      if (tutorProblem.modelType === 'tetrahedron') {
        const A = new THREE.Vector3(0, 2.0, 0);
        const B = new THREE.Vector3(-1.6, -1.0, 1.1);
        const C = new THREE.Vector3(1.6, -1.0, 1.1);
        const D = new THREE.Vector3(0, -1.0, -1.6);
        const M = new THREE.Vector3().addVectors(A, B).multiplyScalar(0.5);
        const N = new THREE.Vector3().addVectors(A, C).multiplyScalar(0.5);
        const P = new THREE.Vector3().lerpVectors(A, D, 2 / 3);
        [
          [A, B], [A, C], [A, D], [B, C], [C, D], [D, B],
        ].forEach(([u, v]) => createEdgeTube(u, v, edgeMat));
        createEdgeTube(M, N, goldMat, 0.045);
        createEdgeTube(N, P, goldMat, 0.045);
        createEdgeTube(P, M, goldMat, 0.045);
        createPointMarker(A, edgeMat, 0.09, 'A');
        createPointMarker(B, edgeMat, 0.09, 'B');
        createPointMarker(C, edgeMat, 0.09, 'C');
        createPointMarker(D, edgeMat, 0.09, 'D');
        createPointMarker(M, redMat, 0.11, 'M');
        createPointMarker(N, redMat, 0.11, 'N');
        createPointMarker(P, goldMat, 0.11, 'P');
      } else if (tutorProblem.modelType === 'prism') {
        const A = new THREE.Vector3(-1.3, -1.1, 0.9);
        const B = new THREE.Vector3(1.3, -1.1, 0.9);
        const C = new THREE.Vector3(0, -1.1, -1.3);
        const A1 = new THREE.Vector3(-1.3, 1.6, 0.9);
        const B1 = new THREE.Vector3(1.3, 1.6, 0.9);
        const C1 = new THREE.Vector3(0, 1.6, -1.3);
        [
          [A, B], [B, C], [C, A],
          [A1, B1], [B1, C1], [C1, A1],
          [A, A1], [B, B1], [C, C1],
        ].forEach(([u, v]) => createEdgeTube(u, v, edgeMat));
        createEdgeTube(A1, B, goldMat, 0.045);
        createEdgeTube(B, C, goldMat, 0.045);
        createEdgeTube(C, A1, goldMat, 0.045);
        createPointMarker(A, edgeMat, 0.08, 'A');
        createPointMarker(B, edgeMat, 0.08, 'B');
        createPointMarker(C, edgeMat, 0.08, 'C');
        createPointMarker(A1, redMat, 0.1, "A'");
        createPointMarker(B1, edgeMat, 0.08, "B'");
        createPointMarker(C1, edgeMat, 0.08, "C'");
      } else {
        const pts: [string, THREE.Vector3][] = [
          ['A', new THREE.Vector3(-1.3, -1.1, 1.1)],
          ['B', new THREE.Vector3(1.3, -1.1, 1.1)],
          ['C', new THREE.Vector3(1.3, -1.1, -1.1)],
          ['D', new THREE.Vector3(-1.3, -1.1, -1.1)],
          ["A'", new THREE.Vector3(-1.1, 1.4, 1.3)],
          ["B'", new THREE.Vector3(1.5, 1.4, 1.3)],
          ["C'", new THREE.Vector3(1.5, 1.4, -0.9)],
          ["D'", new THREE.Vector3(-1.1, 1.4, -0.9)],
        ];
        const edgeIdx = [
          [0, 1], [1, 2], [2, 3], [3, 0],
          [4, 5], [5, 6], [6, 7], [7, 4],
          [0, 4], [1, 5], [2, 6], [3, 7],
        ];
        edgeIdx.forEach(([i, j]) => createEdgeTube(pts[i][1], pts[j][1], edgeMat));
        createEdgeTube(pts[0][1], pts[6][1], goldMat, 0.045);
        pts.forEach(([lbl, p], idx) => createPointMarker(p, idx === 0 || idx === 6 ? redMat : edgeMat, 0.085, lbl));
      }
    }

    // =========================================================================
    // MODEL TYPE 2: HARMONIC OSCILLATOR
    // =========================================================================
    else if (tutorProblem.modelType === 'harmonic') {
      const ceiling = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.4), edgeMat);
      ceiling.position.set(0, 1.8, 0);
      masterGroup.add(ceiling);

      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 32, 32),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5, emissive: 0xf97316, emissiveIntensity: 0.3 })
      );
      masterGroup.add(sphere);

      let springMesh: THREE.Mesh | null = null;
      animatedObjects.push({
        update: (time) => {
          const y = 0.8 * Math.cos(2 * Math.PI * time);
          sphere.position.y = y;

          if (springMesh) {
            masterGroup.remove(springMesh);
            springMesh.geometry.dispose();
          }

          const topY = 1.75;
          const botY = y + 0.35;
          const len = topY - botY;
          const points: THREE.Vector3[] = [];
          for (let i = 0; i <= 80; i++) {
            const t = i / 80;
            const angle = t * 10 * Math.PI * 2;
            const px = Math.cos(angle) * 0.16;
            const pz = Math.sin(angle) * 0.16;
            const py = topY - t * len;
            points.push(new THREE.Vector3(px, py, pz));
          }
          const curve = new THREE.CatmullRomCurve3(points);
          const tubeGeo = new THREE.TubeGeometry(curve, 60, 0.025, 8, false);
          springMesh = new THREE.Mesh(tubeGeo, goldMat);
          masterGroup.add(springMesh);
        },
      });

      const topLabel = createLabelSprite(tutorProblem.latexFormula, {
        fontSize: 66,
        textColor: '#facc15',
        bgColor: 'rgba(15, 23, 42, 0.9)',
        scale: [1.8, 0.65, 1],
      });
      topLabel.position.set(0, 2.3, 0);
      masterGroup.add(topLabel);
    }

    // =========================================================================
    // MODEL TYPE 3: PARABOLA
    // =========================================================================
    else if (tutorProblem.modelType === 'parabola') {
      const curvePoints: THREE.Vector3[] = [];
      for (let x = -2.2; x <= 2.2; x += 0.08) {
        const y = 0.9 * (x * x) - 1.2;
        curvePoints.push(new THREE.Vector3(x, y, 0));
      }
      const curve = new THREE.CatmullRomCurve3(curvePoints);
      const tubeGeo = new THREE.TubeGeometry(curve, 80, 0.06, 12, false);
      const tubeMesh = new THREE.Mesh(
        tubeGeo,
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.4, roughness: 0.4 })
      );
      masterGroup.add(tubeMesh);

      // Vertex
      const vertex = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 24), goldMat);
      vertex.position.set(0, -1.2, 0);
      masterGroup.add(vertex);

      const vertexLabel = createLabelSprite('Đỉnh I(0, 0)', { fontSize: 60, scale: [1.1, 0.5, 1] });
      vertexLabel.position.set(0, -0.4, 0);
      vertex.add(vertexLabel);

      // Axes
      const axisMat = new THREE.LineBasicMaterial({ color: 0x64748b });
      const ox = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-3, -1.2, 0), new THREE.Vector3(3, -1.2, 0)]),
        axisMat
      );
      const oy = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -2.2, 0), new THREE.Vector3(0, 2.2, 0)]),
        axisMat
      );
      masterGroup.add(ox);
      masterGroup.add(oy);
    }

    // =========================================================================
    // MODEL TYPE 4: CIRCUIT (OHM'S LAW)
    // =========================================================================
    else if (tutorProblem.modelType === 'circuit') {
      const batt = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.2, 24), redMat);
      batt.position.set(-1.8, 0, 0);
      masterGroup.add(batt);

      const res = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 1.2, 0.6),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 })
      );
      res.position.set(1.8, 0, 0);
      masterGroup.add(res);

      const wireGeom = new THREE.CylinderGeometry(0.04, 0.04, 3.6, 12);
      const wireTop = new THREE.Mesh(wireGeom, edgeMat);
      wireTop.rotation.z = Math.PI / 2;
      wireTop.position.set(0, 1.0, 0);
      masterGroup.add(wireTop);

      const wireBot = new THREE.Mesh(wireGeom, edgeMat);
      wireBot.rotation.z = Math.PI / 2;
      wireBot.position.set(0, -1.0, 0);
      masterGroup.add(wireBot);
    }

    // =========================================================================
    // MODEL TYPE 5: WATER MOLECULE (CHEMISTRY)
    // =========================================================================
    else {
      // Oxygen (Red)
      const oxygen = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 32), redMat);
      oxygen.position.set(0, 0, 0);
      masterGroup.add(oxygen);

      const angle = (104.5 * Math.PI) / 180;
      const hDist = 1.2;

      // Hydrogen 1
      const h1Pos = new THREE.Vector3(Math.cos(angle / 2) * hDist, -Math.sin(angle / 2) * hDist, 0);
      const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 24), edgeMat);
      h1.position.copy(h1Pos);
      masterGroup.add(h1);
      createEdgeTube(new THREE.Vector3(0, 0, 0), h1Pos, edgeMat, 0.04);

      // Hydrogen 2
      const h2Pos = new THREE.Vector3(-Math.cos(angle / 2) * hDist, -Math.sin(angle / 2) * hDist, 0);
      const h2 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 24), edgeMat);
      h2.position.copy(h2Pos);
      masterGroup.add(h2);
      createEdgeTube(new THREE.Vector3(0, 0, 0), h2Pos, edgeMat, 0.04);

      const angleLabel = createLabelSprite('104.5°', { fontSize: 60, scale: [0.85, 0.45, 1] });
      angleLabel.position.set(0, -0.6, 0.3);
      masterGroup.add(angleLabel);
    }

    // Animation Loop
    let animId: number;
    let lastTime = performance.now();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      // 15°/sec auto-rotation strictly around Y axis
      if (isRotating && !userInteractingRef.current) {
        masterGroup.rotation.y += 0.2618 * dt; // 15 deg/sec = 0.2618 rad/sec
      }

      animatedObjects.forEach((obj) => obj.update(now * 0.001, dt));
      renderer.render(scene, camera);
    };

    animate();

    // Mouse Interaction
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
      cancelAnimationFrame(animId);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      renderer.dispose();
      if (container.contains(canvas)) {
        container.removeChild(canvas);
      }
    };
  }, [solverPage, tutorProblem, isRotating, zoomLevel]);

  // Handle Zoom
  const handleZoom = (delta: number) => {
    sound.playClick();
    setZoomLevel((prev) => Math.max(3.5, Math.min(11, prev + delta)));
  };

  const handleResetCamera = () => {
    sound.playClick();
    if (masterGroupRef.current) {
      masterGroupRef.current.rotation.set(0, 0, 0);
    }
    setZoomLevel(7.5);
  };

  return (
    <div className="w-full flex flex-col gap-8" data-testid="ai-problem-solver-root">
      {/* ========================================================================= */}
      {/* TRANG 1: MÀN HÌNH NHẬP ĐỀ (BƯỚC 1) */}
      {/* ========================================================================= */}
      {solverPage === 'input' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-6 md:p-10 rounded-3xl bg-gradient-to-b from-slate-900 via-slate-900/90 to-slate-950 border border-white/10 shadow-2xl flex flex-col items-center text-center gap-6 relative overflow-hidden"
        >
          {/* Glowing background accent */}
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-cyan-500/10 blur-[100px] pointer-events-none rounded-full" />

          {/* Header */}
          <div className="flex flex-col items-center gap-2 z-10">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-500 to-amber-400 p-0.5 shadow-xl shadow-cyan-500/20 flex items-center justify-center">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center text-2xl">
                🤖
              </div>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <span>EduVerse AI</span>
              <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                Gia Sư 3D
              </span>
            </h2>
            <p className="text-slate-300 text-sm max-w-xl leading-relaxed">
              "Nhập đề bài Toán / Lý / Hóa bất kỳ (Lớp 9-12) — AI đọc hiểu, tự động vẽ mô hình 3D và viết hướng giải chi tiết như gia sư dạy kèm"
            </p>
          </div>

          {/* Ô Nhập Lớn Cao >= 120px */}
          <div className="w-full max-w-3xl z-10 flex flex-col gap-3">
            <div className="relative rounded-2xl bg-slate-950/90 border border-white/15 focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-500/30 transition shadow-inner">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="📝 Dán đề bài của bạn vào đây (VD: Cho hình chóp S.ABCD đáy là hình bình hành. Gọi M là trung điểm SC. Tìm giao tuyến của (ABM) và (SBD)...)"
                rows={4}
                className="w-full h-[130px] p-4 bg-transparent text-white placeholder-slate-400 text-sm sm:text-base resize-none focus:outline-none leading-relaxed"
              />
              {inputText && (
                <button
                  onClick={() => setInputText('')}
                  className="absolute top-3 right-3 text-slate-400 hover:text-white transition"
                  title="Xóa văn bản"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Thanh công cụ phụ: Tải ảnh đề & Nói đề bài */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowOcrModal(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-200 transition border border-white/10 flex items-center gap-1.5 active:scale-95"
                >
                  <Camera className="w-3.5 h-3.5 text-cyan-400" />
                  <span>📎 Tải ảnh đề</span>
                </button>
                <button
                  onClick={handleSimulateVoice}
                  className={`px-3.5 py-1.5 rounded-xl ${
                    isListening ? 'bg-red-500/20 text-red-300 border-red-500/40 animate-pulse' : 'bg-slate-800/80 hover:bg-slate-700 text-slate-200 border-white/10'
                  } text-xs transition border flex items-center gap-1.5 active:scale-95`}
                >
                  <Mic className="w-3.5 h-3.5 text-amber-400" />
                  <span>{isListening ? 'Đang nghe đề bài...' : '🎤 Nói đề bài'}</span>
                </button>
              </div>

              <span className="text-xs text-slate-400">Nhấn đề mẫu bên dưới để thử ngay</span>
            </div>

            {/* 5 Chip Gợi Ý Đề Bài Mẫu Chuẩn */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <span className="text-xs text-slate-400 font-medium">Gợi ý:</span>
              {SAMPLE_TUTOR_PROBLEMS.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    sound.playClick();
                    setInputText(item.prompt);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-white/5 hover:border-cyan-400/40 text-xs text-slate-200 transition active:scale-95 flex items-center gap-1.5 shadow-sm group"
                >
                  <span>{item.icon}</span>
                  <span className="group-hover:text-cyan-300 transition-colors">{item.label}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950/80 text-cyan-300 border border-cyan-800/40 font-mono">
                    {item.gradeBadge}
                  </span>
                </button>
              ))}
            </div>

            {/* NÚT CTA LỚN: AI PHÂN TÍCH ĐỀ BÀI */}
            <div className="pt-3 flex justify-center">
              <button
                onClick={handleAnalyzeProblem}
                disabled={isLoading || !inputText.trim()}
                className="px-9 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-white font-extrabold text-base shadow-xl shadow-cyan-500/25 transition active:scale-95 disabled:opacity-50 flex items-center gap-2.5 group cursor-pointer"
              >
                <Bot className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                <span>{isLoading ? 'ĐANG ĐỌC HIỂU ĐỀ BÀI...' : '🤖 AI PHÂN TÍCH ĐỀ BÀI →'}</span>
                <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
              </button>
            </div>
          </div>

          {/* Loading Animation 2-3s */}
          <AnimatePresence>
            {isLoading && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="w-full max-w-xl p-5 rounded-2xl bg-slate-950/90 border border-cyan-500/30 flex items-center justify-center gap-4 text-center shadow-xl z-20"
              >
                <div className="w-6 h-6 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin shrink-0" />
                <p className="text-cyan-300 font-semibold text-xs sm:text-sm animate-pulse">{loadingStep}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* TRANG 2: MÀN HÌNH AI ĐỌC HIỂU ĐỀ & XÁC NHẬN (BƯỚC 2) */}
      {/* ========================================================================= */}
      {solverPage === 'confirm' && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-3xl mx-auto w-full p-6 sm:p-8 rounded-3xl bg-slate-900 border border-cyan-500/30 shadow-2xl flex flex-col gap-6 relative overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-2xl">
              🧠
            </div>
            <div>
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider font-semibold">
                Bước 2 / 5 • AI Đọc Hiểu & Xác Nhận
              </span>
              <h3 className="text-lg sm:text-xl font-bold text-white">
                Chào bạn! Mình hiểu đề bài như sau, bạn xem đúng chưa nhé:
              </h3>
            </div>
          </div>

          {/* 3 Hộp bóc tách dữ liệu */}
          <div className="grid grid-cols-1 gap-4">
            {/* 1. Dạng bài */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/5 space-y-1.5">
              <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
                <span>📐</span>
                <span>DẠNG BÀI:</span>
                <span className="ml-auto text-xs font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/50">
                  {tutorProblem.grade}
                </span>
              </div>
              <p className="text-white font-medium text-sm pl-6">{tutorProblem.problemType}</p>
            </div>

            {/* 2. Đề bài cho */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/5 space-y-2">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <span>📋</span>
                <span>ĐỀ BÀI CHO (GIẢ THIẾT):</span>
              </div>
              <ul className="space-y-1.5 pl-6 text-xs sm:text-sm text-slate-300 list-disc list-outside">
                {tutorProblem.givenData.map((item, idx) => (
                  <li key={idx} className="leading-relaxed">{item}</li>
                ))}
              </ul>
            </div>

            {/* 3. Cần tìm */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/5 space-y-1.5">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                <span>🎯</span>
                <span>CẦN TÌM / YÊU CẦU:</span>
              </div>
              <p className="text-white font-medium text-sm pl-6 leading-relaxed">
                {tutorProblem.findTarget}
              </p>
            </div>
          </div>

          {/* 2 Nút Hành Động */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
            <button
              onClick={handleEditInput}
              className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs sm:text-sm font-semibold transition border border-white/10 flex items-center gap-2 active:scale-95 cursor-pointer"
            >
              <span>✏️ Có chỗ sai, sửa lại</span>
            </button>

            <button
              onClick={handleConfirmAndProceed}
              className="px-7 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-sm sm:text-base shadow-lg shadow-emerald-500/25 transition active:scale-95 flex items-center gap-2 cursor-pointer"
            >
              <span>✅ Đúng rồi, vẽ hình 3D và giảng bài đi!</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}

      {/* ========================================================================= */}
      {/* TRANG 3: MÀN HÌNH 3D + LỜI GIẢI GIA SƯ + TƯƠNG TÁC (BƯỚC 3, 4, 5) */}
      {/* ========================================================================= */}
      {solverPage === 'solution' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-6"
        >
          {/* Top Bar Navigation */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  sound.playClick();
                  setSolverPage('input');
                }}
                className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 border border-white/10 transition flex items-center gap-1.5 active:scale-95 cursor-pointer"
              >
                <span>← Nhập đề khác</span>
              </button>

              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                    {tutorProblem.subjectName} • {tutorProblem.grade}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                  {tutorProblem.title}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2 font-mono text-xs sm:text-sm text-amber-300 bg-slate-950 px-3.5 py-2 rounded-xl border border-white/10">
              <span>{tutorProblem.latexFormula}</span>
            </div>
          </div>

          {/* Hai Cột Split Screen */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* CỘT PHẢI / TRÊN: 3D MODEL CANVAS (7 Columns) */}
            <div className="lg:col-span-7 flex flex-col gap-3">
              <div className="relative h-[480px] rounded-3xl overflow-hidden border border-white/10 bg-[#0F172A] shadow-2xl flex flex-col">
                {/* Canvas Container */}
                <div ref={canvasMountRef} className="w-full flex-1 cursor-grab active:cursor-grabbing" />

                {/* 3D Floating Control Toolbar */}
                <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-slate-950/80 backdrop-blur-md p-1.5 rounded-2xl border border-white/10 z-10">
                  <button
                    onClick={() => setIsRotating((r) => !r)}
                    className={`p-2 rounded-xl text-xs font-bold transition ${
                      isRotating ? 'bg-cyan-500/20 text-cyan-300' : 'bg-slate-800 text-slate-400'
                    }`}
                    title={isRotating ? 'Tạm dừng xoay' : 'Tiếp tục xoay'}
                  >
                    {isRotating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => handleZoom(-1)}
                    className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition"
                    title="Phóng to"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleZoom(1)}
                    className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition"
                    title="Thu nhỏ"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={handleResetCamera}
                    className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 transition"
                    title="Reset góc nhìn"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Bottom Status & Color Legend */}
                <div className="p-3 bg-slate-950/90 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1 text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
                      <span>Điểm M (Trung điểm)</span>
                    </span>
                    <span className="flex items-center gap-1 text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 inline-block" />
                      <span>Giao tuyến BI</span>
                    </span>
                    <span className="flex items-center gap-1 text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full bg-cyan-400/50 inline-block" />
                      <span>Mặt phẳng (SBD)</span>
                    </span>
                  </div>
                  <span className="text-cyan-400 font-mono text-[11px]">Kéo chuột xoay • 15°/s</span>
                </div>
              </div>
            </div>

            {/* CỘT PHẢI: LỜI GIẢI TỪNG BƯỚC + 3 DÒNG TÓM TẮT (5 Columns) */}
            <div className="lg:col-span-5 flex flex-col gap-3 max-h-[480px] overflow-y-auto pr-1">
              {/* 3 Dòng Tóm Tắt Theo Yêu Cầu */}
              <div className="p-3.5 rounded-2xl bg-[#0F172A] border border-white/10 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-cyan-400 font-bold">
                  <span>📐</span>
                  <span className="uppercase text-[11px] tracking-wider text-slate-400">Dạng bài:</span>
                  <span className="text-white font-semibold">{tutorProblem.problemType}</span>
                </div>
                <div className="flex items-start gap-2 text-amber-300">
                  <span className="shrink-0 mt-0.5">📋</span>
                  <div>
                    <span className="uppercase text-[11px] tracking-wider text-slate-400 mr-1.5 font-bold">Cho:</span>
                    <span className="text-slate-200">{tutorProblem.givenData.join('; ')}</span>
                  </div>
                </div>
                <div className="flex items-start gap-2 text-emerald-400">
                  <span className="shrink-0 mt-0.5">🎯</span>
                  <div>
                    <span className="uppercase text-[11px] tracking-wider text-slate-400 mr-1.5 font-bold">Tìm:</span>
                    <span className="text-white font-semibold">{tutorProblem.findTarget}</span>
                  </div>
                </div>
              </div>

              {/* Lời mở đầu thân thiện của gia sư */}
              <div className="p-3.5 rounded-2xl bg-cyan-950/40 border border-cyan-500/20 text-xs text-slate-200 leading-relaxed flex items-start gap-2.5">
                <Lightbulb className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <p>{tutorProblem.tutorIntro}</p>
              </div>

              {/* Các bước giải sư phạm */}
              <div className="space-y-3">
                {tutorProblem.steps.map((step) => (
                  <div
                    key={step.stepNum}
                    className="p-4 rounded-2xl bg-slate-900/90 border border-white/5 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                        Bước {step.stepNum}
                      </span>
                      <h4 className="font-bold text-white text-xs sm:text-sm">{step.title}</h4>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-950/70 border border-white/5 text-[11px] text-amber-300/90 leading-relaxed">
                      <strong className="text-amber-400">💡 Lý do: </strong>
                      <span>{step.whyReason.replace(/^TẠI SAO:\s*/i, '')}</span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      <strong className="text-white">Cách làm: </strong>
                      {step.explanation}
                    </p>

                    <div className="font-mono text-xs text-cyan-300 font-semibold bg-slate-950 p-2 rounded-lg border border-cyan-500/10">
                      <strong className="text-emerald-400">Kết quả: </strong>
                      {step.calculation}
                    </div>
                  </div>
                ))}
              </div>

              {/* Hộp Kết Luận Đóng Khung Nổi Bật */}
              <div className="p-4 rounded-2xl bg-emerald-950/40 border-2 border-emerald-500/40 text-emerald-200 text-xs sm:text-sm font-semibold flex items-start gap-2.5 shadow-lg">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="block text-white font-bold mb-0.5">KẾT LUẬN CUỐI CÙNG:</span>
                  <p className="font-mono text-emerald-300 font-bold">{tutorProblem.conclusion}</p>
                </div>
              </div>

              {/* Mẹo Nhớ 2-4 Dòng */}
              {(tutorProblem.memoryTips?.length ?? 0) > 0 && (
                <div className="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-100 space-y-1.5">
                  <div className="font-bold text-amber-300 flex items-center gap-1.5">
                    <span>💡 MẸO NHỚ NHANH</span>
                  </div>
                  {tutorProblem.memoryTips!.map((tip, tIdx) => (
                    <p key={tIdx} className="leading-relaxed text-slate-200">
                      {tip}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ======================================================================= */}
          {/* BƯỚC 5: 3 NÚT HỖ TRỢ GIA SƯ & KHUNG Q&A CHAT */}
          {/* ======================================================================= */}
          <div className="p-6 rounded-3xl bg-slate-900/90 border border-white/10 flex flex-col gap-5">
            {/* 3 Nút hỗ trợ nhanh */}
            <div className="flex flex-wrap items-center gap-3 border-b border-white/10 pb-4">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">
                Trợ giúp gia sư:
              </span>
              <button
                onClick={() => {
                  sound.playClick();
                  setActiveSupportTab((prev) => (prev === 'simpler' ? 'none' : 'simpler'));
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 active:scale-95 cursor-pointer ${
                  activeSupportTab === 'simpler'
                    ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25'
                    : 'bg-slate-800 text-amber-300 hover:bg-slate-700 border border-amber-500/30'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>📚 Giải thích đơn giản hơn</span>
              </button>

              <button
                onClick={() => {
                  sound.playClick();
                  setActiveSupportTab((prev) => (prev === 'mistakes' ? 'none' : 'mistakes'));
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 active:scale-95 cursor-pointer ${
                  activeSupportTab === 'mistakes'
                    ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/25'
                    : 'bg-slate-800 text-rose-300 hover:bg-slate-700 border border-rose-500/30'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>❓ Chưa hiểu chỗ nào? (Lưu ý dễ sai)</span>
              </button>

              <button
                onClick={() => {
                  sound.playClick();
                  setActiveSupportTab((prev) => (prev === 'similar' ? 'none' : 'similar'));
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 active:scale-95 cursor-pointer ${
                  activeSupportTab === 'similar'
                    ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/25'
                    : 'bg-slate-800 text-cyan-300 hover:bg-slate-700 border border-cyan-500/30'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>➕ Cho ví dụ tương tự</span>
              </button>
            </div>

            {/* Nội dung tương ứng của tab trợ giúp */}
            <AnimatePresence mode="wait">
              {activeSupportTab === 'simpler' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="p-5 rounded-2xl bg-amber-950/40 border border-amber-500/30 space-y-2 text-xs sm:text-sm text-slate-200 leading-relaxed"
                >
                  <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                    <span>💡</span>
                    <span>ẨN DỤ ĐỜI THƯỜNG: {tutorProblem.simplerExplanation.analogy}</span>
                  </div>
                  <p>{tutorProblem.simplerExplanation.description}</p>
                </motion.div>
              )}

              {activeSupportTab === 'mistakes' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="p-5 rounded-2xl bg-rose-950/40 border border-rose-500/30 space-y-2 text-xs sm:text-sm text-slate-200 leading-relaxed"
                >
                  <div className="flex items-center gap-2 text-rose-400 font-bold text-sm">
                    <span>⚠️</span>
                    <span>3 LỖI DỄ BỊ 0 ĐIỂM KHI LÀM BÀI NÀY:</span>
                  </div>
                  <ul className="space-y-1.5 pl-5 list-disc">
                    {tutorProblem.commonMistakes.map((mis, mIdx) => (
                      <li key={mIdx}>{mis}</li>
                    ))}
                  </ul>
                </motion.div>
              )}

              {activeSupportTab === 'similar' && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="p-5 rounded-2xl bg-cyan-950/40 border border-cyan-500/30 space-y-2 text-xs sm:text-sm text-slate-200 leading-relaxed"
                >
                  <div className="flex items-center gap-2 text-cyan-400 font-bold text-sm">
                    <span>📝</span>
                    <span>{tutorProblem.similarProblem.title}</span>
                  </div>
                  <p className="font-medium text-white">{tutorProblem.similarProblem.question}</p>
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-white/5 space-y-1 text-xs">
                    <p className="text-amber-300"><strong>Gợi ý:</strong> {tutorProblem.similarProblem.hints}</p>
                    <p className="text-emerald-300 font-mono"><strong>Đáp án:</strong> {tutorProblem.similarProblem.solution}</p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ======================================================================= */}
          {/* Ô NHẬP ĐỀ MỚI Ở DƯỚI (Layout chuẩn: Trái 3D, Phải Lời giải, Dưới Ô nhập đề mới) */}
          {/* ======================================================================= */}
          <div className="p-6 rounded-3xl bg-[#1E293B] border border-white/10 flex flex-col gap-4 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Bot className="w-4 h-4 text-[#FB923C]" />
                <span>Nhập đề bài mới (Toán / Lý / Hóa lớp 9-12)</span>
              </h3>
              <span className="text-[11px] text-slate-400">AI đọc hiểu → tóm tắt 3 dòng → vẽ 3D</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  rows={2}
                  placeholder="Dán đề bài tiếp theo của bạn vào đây (VD: Một con lắc lò xo có k = 100 N/m, m = 1kg dao động...)..."
                  className="w-full bg-[#0F172A] text-white placeholder-slate-400 rounded-xl p-3 text-xs sm:text-sm border border-white/10 focus:outline-none focus:border-[#FB923C] focus:ring-1 focus:ring-[#FB923C] transition resize-none leading-relaxed"
                />
              </div>
              <button
                onClick={handleAnalyzeProblem}
                disabled={isLoading || !inputText.trim()}
                className="h-11 sm:h-auto px-6 rounded-xl bg-[#FB923C] hover:bg-orange-400 text-slate-950 font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer shrink-0 disabled:opacity-50 active:scale-95 shadow-md"
              >
                <Bot className="w-4 h-4" />
                <span>🤖 AI GIẢI ĐỀ MỚI</span>
              </button>
            </div>

            {/* Chip gợi ý đề mẫu chuẩn */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] text-slate-400 font-medium">Đề bài mẫu:</span>
              {SAMPLE_TUTOR_PROBLEMS.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    sound.playClick();
                    setInputText(item.prompt);
                    const parsed = parseToTutorProblem(item.prompt);
                    setTutorProblem(parsed);
                    setSolverPage('confirm');
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-[#0F172A] hover:bg-white/10 border border-white/5 text-[11px] text-slate-300 hover:text-white transition active:scale-95 flex items-center gap-1.5"
                >
                  <span>{item.icon}</span>
                  <span>{item.label}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-300 font-mono">
                    {item.gradeBadge}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* OCR Modal Simulation */}
      <AnimatePresence>
        {showOcrModal && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-slate-900 border border-white/10 p-6 rounded-3xl max-w-md w-full shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Camera className="w-4 h-4 text-cyan-400" />
                  Tải Ảnh Đề Bài (OCR Tự Động)
                </h3>
                <button onClick={() => setShowOcrModal(false)} className="text-slate-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                Tải ảnh chụp đề bài từ máy tính / điện thoại hoặc chọn ảnh mẫu từ sách giáo khoa để AI quét chữ:
              </p>

              <label className="block w-full p-3 rounded-xl border border-dashed border-cyan-500/50 bg-slate-950/70 hover:bg-slate-800/60 text-center cursor-pointer text-xs text-cyan-300 font-semibold transition">
                <span>📁 Chọn file ảnh đề bài từ máy (.png, .jpg, .webp)</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setUploadedImgName(file.name);
                      handleSimulateOcr(
                        `[Đã quét từ ảnh: ${file.name}] Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Gọi M là trung điểm SC. Tìm giao tuyến của (ABM) và (SBD).`
                      );
                    }
                  }}
                />
              </label>

              {uploadedImgName && (
                <div className="text-[11px] text-emerald-300 font-mono">✓ Đã nạp ảnh: {uploadedImgName}</div>
              )}

              {solverNotice && (
                <div className="text-[11px] text-amber-300">{solverNotice}</div>
              )}

              <div className="space-y-2">
                <button
                  onClick={() =>
                    handleSimulateOcr(
                      'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Gọi M là trung điểm SC. Tìm giao tuyến của (ABM) và (SBD).'
                    )
                  }
                  disabled={ocrScanning}
                  className="w-full text-left p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition border border-white/5 flex items-center justify-between"
                >
                  <span>📷 Ảnh 1: Bài toán Hình chóp S.ABCD (Toán 11)</span>
                  <span className="text-cyan-400 font-mono text-[10px]">Chọn</span>
                </button>

                <button
                  onClick={() =>
                    handleSimulateOcr(
                      'Một con lắc lò xo dao động với A = 5cm, ω = 2π rad/s, φ = π/3 rad, viết phương trình dao động x(t) và tính vận tốc cực đại.'
                    )
                  }
                  disabled={ocrScanning}
                  className="w-full text-left p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition border border-white/5 flex items-center justify-between"
                >
                  <span>📷 Ảnh 2: Đề thi thử Dao động điều hòa (Lý 12)</span>
                  <span className="text-cyan-400 font-mono text-[10px]">Chọn</span>
                </button>
              </div>

              {ocrScanning && (
                <div className="p-3 rounded-xl bg-cyan-950/60 border border-cyan-500/30 text-xs text-cyan-300 text-center animate-pulse">
                  🔍 Đang quét nhận dạng chữ viết tay / in từ ảnh chụp...
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
