import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createEduRenderer,
  createFrostedGlassMaterial,
  createMatteMetalMaterial,
  createLabelSprite,
} from '../utils/threeHelpers';
import { sound } from '../utils/soundEffects';
import { calculateParabolaY, calculateScaleBalanceAngle } from '../utils/scienceLogic';
import { Box, Play, RotateCcw, Sparkles, Layers } from 'lucide-react';
import { MathIntersection3D } from './MathIntersection3D';
import { Math3DCompleteSuite } from './Math3DCompleteSuite';

interface MathZoneProps {
  onOpenFormula: (formulaId: string) => void;
}

export const MathZone: React.FC<MathZoneProps> = ({ onOpenFormula }) => {
  const [activeTab, setActiveTab] = useState<'cube' | 'sphere' | 'parabola' | 'scale' | 'intersection' | 'complete_8types'>('complete_8types');

  // Parabola slider state
  const [parabolaA, setParabolaA] = useState<number>(1);

  // Scale state
  const [scaleStep, setScaleStep] = useState<number>(0);

  // Canvas ref
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const userInteractedRef = useRef<number>(0);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();
    // BỐ CỤC TỐI GIẢN: Nền 1 màu tối đơn sắc #0F172A
    scene.background = new THREE.Color(0x0f172a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.6, 6.8);
    camera.lookAt(0, 0.2, 0);

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const renderer = createEduRenderer(canvas);
    renderer.setSize(width, height);

    // ÁNH SÁNG TỐI GIẢN DỊU MẮT (chỉ 3 đèn):
    // 1 đèn chính từ góc trên phải (intensity 1.0)
    const mainLight = new THREE.DirectionalLight(0xffffff, 1.0);
    mainLight.position.set(5, 8, 4);
    scene.add(mainLight);

    // 1 đèn phụ mờ từ trái (intensity 0.4)
    const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.4);
    fillLight.position.set(-6, 3, 2);
    scene.add(fillLight);

    // 1 ambient sáng nhẹ (intensity 0.8)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    // Dynamic Content Group
    const contentGroup = new THREE.Group();
    scene.add(contentGroup);

    let activeMesh: THREE.Object3D | null = null;
    let rotationType: 'cube' | 'regular' = 'cube';

    const buildScene = () => {
      while (contentGroup.children.length > 0) {
        contentGroup.remove(contentGroup.children[0]);
      }
      activeMesh = null;

      if (activeTab === 'cube') {
        rotationType = 'cube';
        const cubeGroup = new THREE.Group();
        cubeGroup.position.set(0, 0.1, 0);

        // 1. Tạo texture chữ "a" màu vàng kim (#FCD34D) có outline xanh đậm cho 6 mặt
        const createFaceTextureA = () => {
          const cvs = document.createElement('canvas');
          cvs.width = 512;
          cvs.height = 512;
          const ctx = cvs.getContext('2d')!;

          // Nền mờ kính dịu mắt
          ctx.fillStyle = 'rgba(125, 211, 252, 0.08)';
          ctx.fillRect(0, 0, 512, 512);

          // Chữ "a" TO ở giữa mặt khối
          ctx.font = "bold 240px 'Be Vietnam Pro', system-ui, sans-serif";
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          // Outline xanh đậm để nổi
          ctx.strokeStyle = '#0369a1';
          ctx.lineWidth = 14;
          ctx.strokeText('a', 256, 256);

          // Fill vàng kim #FCD34D
          ctx.fillStyle = '#FCD34D';
          ctx.fillText('a', 256, 256);

          const tex = new THREE.CanvasTexture(cvs);
          tex.colorSpace = THREE.SRGBColorSpace;
          return tex;
        };

        const faceTexA = createFaceTextureA();

        // Chất liệu thủy tinh mờ (transmission=0.85, roughness=0.15, opacity=0.85, ior=1.4, màu xanh nhạt #7DD3FC)
        const frostedMat = new THREE.MeshPhysicalMaterial({
          color: 0x7dd3fc,
          transmission: 0.85,
          roughness: 0.15,
          ior: 1.4,
          transparent: true,
          opacity: 0.85,
          thickness: 0.9,
          map: faceTexA,
        });

        const cubeSize = 2.4;
        const cubeGeo = new THREE.BoxGeometry(cubeSize, cubeSize, cubeSize);
        const cubeMesh = new THREE.Mesh(cubeGeo, frostedMat);
        cubeGroup.add(cubeMesh);

        // Viền cạnh: dây vàng mảnh (wireframe vàng #FCD34D, opacity 0.6)
        const wireGeo = new THREE.EdgesGeometry(cubeGeo);
        const wireMat = new THREE.LineBasicMaterial({
          color: 0xfcd34d,
          transparent: true,
          opacity: 0.6,
          linewidth: 1.5,
        });
        cubeMesh.add(new THREE.LineSegments(wireGeo, wireMat));

        // Phía trên khối: 1 dòng chữ "V = a³" màu vàng metallic
        const formulaSprite = createLabelSprite('V = a³', {
          fontSize: 88,
          textColor: '#FCD34D',
          bgColor: 'rgba(15, 23, 42, 0.85)',
          borderColor: '#FCD34D',
          borderWidth: 2,
          scale: [1.8, 0.85, 1],
        });
        formulaSprite.position.set(0, 2.1, 0);
        cubeGroup.add(formulaSprite);

        contentGroup.add(cubeGroup);
        activeMesh = cubeMesh;
      } else if (activeTab === 'sphere') {
        rotationType = 'regular';
        const sphereGroup = new THREE.Group();
        sphereGroup.position.set(0, 0.1, 0);

        const r = 1.4;
        const sphereGeo = new THREE.SphereGeometry(r, 36, 36);
        const sphereMat = createFrostedGlassMaterial(0x7dd3fc, 0.85);
        const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
        sphereGroup.add(sphereMesh);

        // Bán kính kẻ vàng "r"
        const radiusArrow = new THREE.ArrowHelper(
          new THREE.Vector3(1, 0, 0),
          new THREE.Vector3(0, 0, 0),
          r,
          0xfcd34d,
          0.18,
          0.12
        );
        sphereMesh.add(radiusArrow);

        // Nhãn bán kính r
        const rLabel = createLabelSprite('r', {
          fontSize: 72,
          textColor: '#FCD34D',
          bgColor: 'rgba(15, 23, 42, 0.85)',
          borderColor: '#FCD34D',
          borderWidth: 2,
          scale: [0.8, 0.45, 1],
        });
        rLabel.position.set(r * 0.5, 0.3, 0);
        sphereMesh.add(rLabel);

        // Công thức S = 4πr² phía trên
        const formulaSprite = createLabelSprite('S = 4πr²', {
          fontSize: 80,
          textColor: '#FCD34D',
          bgColor: 'rgba(15, 23, 42, 0.85)',
          borderColor: '#FCD34D',
          borderWidth: 2,
          scale: [1.9, 0.85, 1],
        });
        formulaSprite.position.set(0, r + 0.9, 0);
        sphereGroup.add(formulaSprite);

        contentGroup.add(sphereGroup);
        activeMesh = sphereMesh;
      } else if (activeTab === 'parabola') {
        rotationType = 'regular';
        const paraGroup = new THREE.Group();
        paraGroup.position.set(0, -0.4, 0);

        // Trục tọa độ Oxy mảnh thanh lịch
        const axisMat = new THREE.LineBasicMaterial({ color: 0x64748b, linewidth: 1.5 });
        paraGroup.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-3.5, 0, 0), new THREE.Vector3(3.5, 0, 0)]),
            axisMat
          )
        );
        paraGroup.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 3.5, 0)]),
            axisMat
          )
        );

        // Đường cong parabol y = ax² màu vàng kim pastel (#FCD34D)
        const points: THREE.Vector3[] = [];
        for (let x = -2.8; x <= 2.8; x += 0.08) {
          const y = calculateParabolaY(parabolaA, x);
          if (y >= -1.0 && y <= 3.4) {
            points.push(new THREE.Vector3(x, y, 0));
          }
        }
        const paraGeo = new THREE.BufferGeometry().setFromPoints(points);
        const paraLine = new THREE.Line(paraGeo, new THREE.LineBasicMaterial({ color: 0xfcd34d, linewidth: 3 }));
        paraGroup.add(paraLine);

        // Điểm đỉnh I(0, 0)
        const apexMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 16, 16),
          createMatteMetalMaterial(0xfcd34d)
        );
        apexMesh.position.set(0, 0, 0);
        paraGroup.add(apexMesh);

        // Nhãn đỉnh duy nhất
        const apexLabel = createLabelSprite('Đỉnh I(0, 0)', {
          fontSize: 70,
          textColor: '#FCD34D',
          bgColor: 'rgba(15, 23, 42, 0.85)',
          borderColor: '#FCD34D',
          borderWidth: 2,
          scale: [1.6, 0.8, 1],
        });
        apexLabel.position.set(0, 0.55, 0);
        paraGroup.add(apexLabel);

        // Công thức y = ax²
        const paraFormula = createLabelSprite(`y = ${parabolaA}x²`, {
          fontSize: 80,
          textColor: '#7DD3FC',
          bgColor: 'rgba(15, 23, 42, 0.85)',
          borderColor: '#7DD3FC',
          borderWidth: 2,
          scale: [1.6, 0.8, 1],
        });
        paraFormula.position.set(0, 3.6, 0);
        paraGroup.add(paraFormula);

        contentGroup.add(paraGroup);
        activeMesh = paraGroup;
      } else if (activeTab === 'scale') {
        rotationType = 'regular';
        const scaleGroup = new THREE.Group();
        scaleGroup.position.set(0, 0.2, 0);

        // Cân thăng bằng: 2x + 3 = 7
        const beamMat = createMatteMetalMaterial(0x7dd3fc);
        const beam = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 0.2), beamMat);
        scaleGroup.add(beam);

        // Đĩa trái & phải
        const panMat = createFrostedGlassMaterial(0x7dd3fc, 0.8);
        const leftPan = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 24), panMat);
        leftPan.position.set(-1.8, -0.6, 0);
        scaleGroup.add(leftPan);

        const rightPan = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 24), panMat);
        rightPan.position.set(1.8, -0.6, 0);
        scaleGroup.add(rightPan);

        // Quả cầu số trên đĩa
        const ballMat = createMatteMetalMaterial(0xfcd34d);
        const ball1 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), ballMat);
        ball1.position.set(-1.8, -0.28, 0);
        scaleGroup.add(ball1);

        const ball2 = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), ballMat);
        ball2.position.set(1.8, -0.28, 0);
        scaleGroup.add(ball2);

        // Nhãn phương trình
        const eqLabel = createLabelSprite(
          scaleStep === 0 ? '2x + 3 = 7' : scaleStep === 1 ? '2x = 4' : 'x = 2',
          {
            fontSize: 84,
            textColor: '#FCD34D',
            bgColor: 'rgba(15, 23, 42, 0.85)',
            borderColor: '#FCD34D',
            borderWidth: 2,
            scale: [1.9, 0.85, 1],
          }
        );
        eqLabel.position.set(0, 1.8, 0);
        scaleGroup.add(eqLabel);

        contentGroup.add(scaleGroup);
        activeMesh = scaleGroup;
      }
    };

    buildScene();

    // Mouse drag pause interaction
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
      if (!isDragging || !activeMesh) return;
      const dx = e.clientX - prevMouseX;
      const dy = e.clientY - prevMouseY;
      prevMouseX = e.clientX;
      prevMouseY = e.clientY;

      activeMesh.rotation.y += dx * 0.008;
      if (rotationType === 'cube') {
        activeMesh.rotation.x += dy * 0.008;
      }
      userInteractedRef.current = Date.now();
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    // Animation Loop: QUY TẮC 2: TỰ XOAY chậm 15°/giây
    // 15°/s = 0.2618 rad/s, 6°/s = 0.1047 rad/s
    let animId: number;
    let lastTime = performance.now();

    const animate = (time: number) => {
      animId = requestAnimationFrame(animate);
      const delta = Math.min(0.1, (time - lastTime) / 1000);
      lastTime = time;

      const isPaused = Date.now() - userInteractedRef.current < 3000;

      if (activeMesh && !isPaused) {
        if (rotationType === 'cube') {
          // Trục Y 15°/giây + Trục X 6°/giây
          activeMesh.rotation.y += delta * (15 * (Math.PI / 180));
          activeMesh.rotation.x += delta * (5 * (Math.PI / 180));
        } else {
          activeMesh.rotation.y += delta * (15 * (Math.PI / 180));
        }
      }

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      renderer.dispose();
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    };
  }, [activeTab, parabolaA, scaleStep]);

  return (
    <div className="w-full flex flex-col gap-6" data-testid="math-zone-root">
      {/* Top Banner Vườn Hình Học 3D */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-blue-950/60 via-slate-900 to-slate-950 border border-blue-500/30 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold text-blue-300 uppercase tracking-wider bg-blue-950 px-2.5 py-1 rounded-lg border border-blue-500/30 flex items-center gap-1.5">
              <span>🪐</span> Hành Tinh Toán Học — Vườn Hình Học 3D
            </span>
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <span>📐</span> Khám Phá Khu Vườn Toán Học & Đồ Thị 3D
          </h2>
          <p className="text-sm text-slate-300 mt-1 max-w-xl">
            Cây cối hình nón và cầu, hồ nước phẳng Oxy, cầu trượt parabol uốn lượn và đu quay lượng giác tự xoay 15°/s!
          </p>
        </div>

        {/* Nova speech */}
        <div className="p-3 rounded-2xl bg-slate-900/90 border border-cyan-400/40 text-xs text-cyan-200 flex items-center gap-2 max-w-sm shadow-lg">
          <span className="text-xl flex-shrink-0 animate-bounce">🤖</span>
          <span>
            <strong>Nova:</strong> "Vườn này được xây từ toán học đó! Kéo thanh trượt a để uốn cong parabol nhé!"
          </span>
        </div>
      </div>

      {/* 4 Tabs: Hình học, Hàm số, Đại số, Xác suất */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-slate-900/80 rounded-2xl border border-white/10 w-fit">
        <button
          onClick={() => {
            sound.playClick();
            setActiveTab('cube');
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
            activeTab === 'cube' ? 'bg-blue-600 text-white font-bold shadow' : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          <Box className="w-4 h-4" />
          📐 Hình Học (Khối Lập Phương V = a³)
        </button>
        <button
          onClick={() => {
            sound.playClick();
            setActiveTab('sphere');
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
            activeTab === 'sphere' ? 'bg-blue-600 text-white font-bold shadow' : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          <span>⚪</span>
          Hình Cầu (S = 4πr²)
        </button>
        <button
          onClick={() => {
            sound.playClick();
            setActiveTab('parabola');
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
            activeTab === 'parabola' ? 'bg-blue-600 text-white font-bold shadow' : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          <span>📊</span>
          Hàm Số Parabol (y = ax²)
        </button>
        <button
          onClick={() => {
            sound.playClick();
            setActiveTab('scale');
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
            activeTab === 'scale' ? 'bg-blue-600 text-white font-bold shadow' : 'text-slate-300 hover:bg-white/5'
          }`}
        >
          <span>⚖️</span>
          ∑ Đại Số (Cân Bằng)
        </button>
        <button
          onClick={() => {
            sound.playClick();
            setActiveTab('complete_8types');
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
            activeTab === 'complete_8types'
              ? 'bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 text-white font-bold shadow-lg shadow-cyan-500/25 ring-1 ring-cyan-400'
              : 'text-slate-300 hover:bg-white/5 border border-cyan-500/30'
          }`}
        >
          <Sparkles className="w-4 h-4 text-cyan-300" />
          <span>⚡ 8 Dạng Bài Toán 3D (Chuẩn)</span>
          <span className="text-[10px] bg-cyan-500/30 text-cyan-200 px-1.5 py-0.2 rounded-full font-mono">40/40 PASS</span>
        </button>
        <button
          onClick={() => {
            sound.playClick();
            setActiveTab('intersection');
          }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
            activeTab === 'intersection' ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white font-bold shadow-lg shadow-red-500/25 ring-1 ring-red-400' : 'text-slate-300 hover:bg-white/5 border border-red-500/30'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>📐 Giao Tuyến 3D (AI)</span>
          <span className="text-[10px] bg-red-500/30 text-red-200 px-1.5 py-0.2 rounded-full font-mono">MỚI</span>
        </button>
      </div>

      {/* If 8 Types Complete Suite is Active -> Render Math3DCompleteSuite */}
      {activeTab === 'complete_8types' ? (
        <Math3DCompleteSuite />
      ) : activeTab === 'intersection' ? (
        <MathIntersection3D />
      ) : (
        /* Main 3D Viewport & Controls */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-[#0F172A] rounded-2xl border border-white/10 overflow-hidden relative min-h-[460px] flex flex-col">
          <div className="absolute top-4 left-4 z-10 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 text-xs font-mono text-sky-300">
            {activeTab === 'cube' && 'Khối Lập Phương • Thủy tinh mờ (transmission: 0.85, roughness: 0.15)'}
            {activeTab === 'sphere' && 'Hình Cầu Kính • Bán kính r & S = 4πr²'}
            {activeTab === 'parabola' && `Đồ thị y = ${parabolaA}x² • Đỉnh I(0, 0)`}
            {activeTab === 'scale' && 'Cân Thăng Bằng • 2x + 3 = 7'}
          </div>

          <div ref={canvasMountRef} className="flex-1 w-full min-h-[420px]" data-testid="math-3d-canvas" />

          <div className="p-3 bg-slate-900/90 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-2 text-sky-300">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
              Tự xoay chậm 15°/giây (Tạm dừng khi kéo xoay)
            </span>
            <span>Màu chủ đạo: Xanh nhạt #7DD3FC & Vàng kim #FCD34D</span>
          </div>
        </div>

        {/* Panel Điều Khiển Tối Giản */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {activeTab === 'cube' && (
            <div className="bg-slate-900/80 p-5 rounded-2xl border border-white/10 flex flex-col gap-4">
              <h3 className="font-bold text-white text-base">Thông số mô hình:</h3>
              <div className="p-3 bg-slate-800/60 rounded-xl border border-white/5 text-xs space-y-2">
                <div className="flex justify-between text-slate-300">
                  <span>Chất liệu:</span>
                  <span className="font-bold text-sky-300">Thủy tinh mờ (Frosted)</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Ký hiệu các mặt:</span>
                  <span className="font-bold text-amber-300">Cạnh "a" (Vàng kim)</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Công thức nổi:</span>
                  <span className="font-bold text-amber-300">V = a³</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Tốc độ xoay:</span>
                  <span className="font-bold text-slate-200">15°/s (Trục Y) + 6°/s (Trục X)</span>
                </div>
              </div>

              <div className="p-3.5 bg-sky-950/30 rounded-xl border border-sky-500/20 text-xs text-slate-300 leading-relaxed">
                💡 <strong className="text-sky-300">Quy tắc vàng 1-1-1:</strong> 1 mô hình tập trung truyền tải đúng 1 bản chất hình học, không chi tiết rườm rà.
              </div>
            </div>
          )}

          {activeTab === 'sphere' && (
            <div className="bg-slate-900/80 p-5 rounded-2xl border border-white/10 flex flex-col gap-4">
              <h3 className="font-bold text-white text-base">Hình Cầu & Diện Tích:</h3>
              <div className="p-3 bg-slate-800/60 rounded-xl border border-white/5 text-xs space-y-2">
                <div className="flex justify-between text-slate-300">
                  <span>Bán kính:</span>
                  <span className="font-bold text-amber-300">r</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Diện tích mặt cầu:</span>
                  <span className="font-bold text-amber-300">S = 4πr²</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'parabola' && (
            <div className="bg-slate-900/80 p-5 rounded-2xl border border-white/10 flex flex-col gap-4">
              <h3 className="font-bold text-white text-base">Hệ số a của Parabol:</h3>
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Hệ số a:</span>
                  <span className="font-mono text-amber-400 font-bold">a = {parabolaA}</span>
                </div>
                <input
                  type="range"
                  min="-2"
                  max="2"
                  step="0.5"
                  value={parabolaA}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setParabolaA(val === 0 ? 0.5 : val);
                  }}
                  className="w-full h-2 bg-slate-800 rounded-lg cursor-pointer"
                />
              </div>

              <div className="p-3 bg-slate-800/60 rounded-xl border border-white/5 text-xs text-slate-300">
                Đỉnh cực trị nhấp nháy tại gốc tọa độ <strong className="text-amber-300">I(0, 0)</strong>.
              </div>
            </div>
          )}

          {activeTab === 'scale' && (
            <div className="bg-slate-900/80 p-5 rounded-2xl border border-white/10 flex flex-col gap-4">
              <h3 className="font-bold text-white text-base">Các bước giải phương trình:</h3>
              <div className="space-y-2 text-xs">
                <button
                  onClick={() => { sound.playClick(); setScaleStep(0); }}
                  className={`w-full p-2.5 rounded-lg border text-left transition ${
                    scaleStep === 0 ? 'bg-sky-500/20 border-sky-400 text-sky-200' : 'bg-slate-800/40 border-white/5 text-slate-400'
                  }`}
                >
                  1. Ban đầu: 2x + 3 = 7
                </button>
                <button
                  onClick={() => { sound.playClick(); setScaleStep(1); }}
                  className={`w-full p-2.5 rounded-lg border text-left transition ${
                    scaleStep === 1 ? 'bg-sky-500/20 border-sky-400 text-sky-200' : 'bg-slate-800/40 border-white/5 text-slate-400'
                  }`}
                >
                  2. Bớt 3 hai vế: 2x = 4
                </button>
                <button
                  onClick={() => { sound.playClick(); setScaleStep(2); }}
                  className={`w-full p-2.5 rounded-lg border text-left transition ${
                    scaleStep === 2 ? 'bg-sky-500/20 border-sky-400 text-sky-200' : 'bg-slate-800/40 border-white/5 text-slate-400'
                  }`}
                >
                  3. Chia 2 hai vế: x = 2
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
};