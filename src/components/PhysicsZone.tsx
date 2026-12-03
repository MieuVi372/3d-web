import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createEduRenderer,
  createMatteMetalMaterial,
  createFrostedGlassMaterial,
  createLabelSprite,
} from '../utils/threeHelpers';
import { sound } from '../utils/soundEffects';
import { calculateOhmsCurrent, calculateElectricPower, calculateForce } from '../utils/scienceLogic';
import { HarmonicOscillationLesson } from './HarmonicOscillationLesson';
import { Magnet, Zap, Waves, Rocket, Sparkles } from 'lucide-react';

interface PhysicsZoneProps {
  onOpenFormula: (formulaId: string) => void;
}

export const PhysicsZone: React.FC<PhysicsZoneProps> = ({ onOpenFormula }) => {
  const [activeTab, setActiveTab] = useState<'harmonic' | 'magnet' | 'electricity' | 'mechanics'>('harmonic');

  // Electricity State
  const [voltageU, setVoltageU] = useState<number>(12);
  const [resistanceR, setResistanceR] = useState<number>(4);

  // Mechanics State
  const [massM, setMassM] = useState<number>(5);
  const [accelA, setAccelA] = useState<number>(2);

  const currentI = calculateOhmsCurrent(voltageU, resistanceR);
  const powerP = calculateElectricPower(voltageU, currentI);
  const forceF = calculateForce(massM, accelA);

  const canvasMountRef = useRef<HTMLDivElement>(null);
  const userInteractedRef = useRef<number>(0);

  useEffect(() => {
    if (activeTab === 'harmonic') return;
    const container = canvasMountRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();
    // BỐ CỤC TỐI GIẢN: Nền đơn sắc #0F172A
    scene.background = new THREE.Color(0x0f172a);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.8, 7.8);
    camera.lookAt(0, 0.4, 0);

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const renderer = createEduRenderer(canvas);
    renderer.setSize(width, height);

    // ÁNH SÁNG TỐI GIẢN DỊU MẮT (3 đèn):
    // 1 đèn chính từ góc trên phải (intensity 1.0)
    const mainLight = new THREE.DirectionalLight(0xffffff, 1.0);
    mainLight.position.set(5, 8, 4);
    scene.add(mainLight);

    // 1 đèn phụ mờ từ trái (intensity 0.4)
    const fillLight = new THREE.DirectionalLight(0xfb923c, 0.4);
    fillLight.position.set(-6, 3, 2);
    scene.add(fillLight);

    // 1 ambient sáng nhẹ (intensity 0.8)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const contentGroup = new THREE.Group();
    scene.add(contentGroup);

    let activeMesh: THREE.Object3D | null = null;

    const buildPhysicsScene = () => {
      while (contentGroup.children.length > 0) {
        contentGroup.remove(contentGroup.children[0]);
      }
      activeMesh = null;

      if (activeTab === 'magnet') {
        const magGroup = new THREE.Group();
        magGroup.position.set(0, -0.35, 0);

        // Nam châm chữ U kim loại nhám (metalness=0.3, roughness=0.5)
        const gap = 2.0;
        const halfGap = gap / 2;
        const uCurve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(-halfGap, 0, 0),
          new THREE.Vector3(0, 2.0, 0),
          new THREE.Vector3(halfGap, 0, 0)
        );
        const uTubeGeo = new THREE.TubeGeometry(uCurve, 36, 0.35, 16, false);
        const uTubeMat = createMatteMetalMaterial(0x475569);
        magGroup.add(new THREE.Mesh(uTubeGeo, uTubeMat));

        // Cực N (Bắc) màu đỏ cam nhạt (#FB923C)
        const poleN = new THREE.Mesh(
          new THREE.BoxGeometry(0.7, 0.8, 0.7),
          createMatteMetalMaterial(0xfb923c)
        );
        poleN.position.set(-halfGap, -0.4, 0);
        magGroup.add(poleN);

        const labelN = createLabelSprite('N', {
          fontSize: 88,
          textColor: '#ffffff',
          bgColor: 'rgba(251, 146, 60, 0.95)',
          borderColor: '#ffffff',
          borderWidth: 3,
          subText: 'Cực Bắc',
          subTextColor: '#ffedd5',
          scale: [0.85, 0.5, 1],
        });
        labelN.position.set(-halfGap, -0.4, 0.45);
        magGroup.add(labelN);

        // Cực S (Nam) màu xanh cyan (#67E8F9)
        const poleS = new THREE.Mesh(
          new THREE.BoxGeometry(0.7, 0.8, 0.7),
          createMatteMetalMaterial(0x0284c7)
        );
        poleS.position.set(halfGap, -0.4, 0);
        magGroup.add(poleS);

        const labelS = createLabelSprite('S', {
          fontSize: 88,
          textColor: '#ffffff',
          bgColor: 'rgba(2, 132, 199, 0.95)',
          borderColor: '#ffffff',
          borderWidth: 3,
          subText: 'Cực Nam',
          subTextColor: '#e0f2fe',
          scale: [0.85, 0.5, 1],
        });
        labelS.position.set(halfGap, -0.4, 0.45);
        magGroup.add(labelS);

        // Đường sức từ màu cyan dịu mắt
        for (let j = 0; j < 4; j++) {
          const bend = -0.35 - j * 0.4;
          const fluxCurve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(-halfGap, -0.4, 0),
            new THREE.Vector3(0, bend, 0),
            new THREE.Vector3(halfGap, -0.4, 0)
          );
          const lineGeo = new THREE.TubeGeometry(fluxCurve, 24, 0.03, 8, false);
          const lineMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.75 });
          magGroup.add(new THREE.Mesh(lineGeo, lineMat));
        }

        // Nhãn từ trường B phía trên - gọn gàng vừa vặn trong khung hình
        const bLabel = createLabelSprite('Từ Trường B', {
          fontSize: 48,
          textColor: '#67E8F9',
          bgColor: 'rgba(15, 23, 42, 0.9)',
          borderColor: '#67E8F9',
          borderWidth: 3,
          subText: 'Đường Sức Khép Kín (N → S)',
          subTextColor: '#bae6fd',
          scale: [1.8, 0.9, 1],
        });
        bLabel.position.set(0, 1.85, 0);
        magGroup.add(bLabel);

        contentGroup.add(magGroup);
        activeMesh = magGroup;
      } else if (activeTab === 'electricity') {
        const electGroup = new THREE.Group();
        electGroup.position.set(0, 0.2, 0);

        // Dây dẫn mạch điện kim loại nhám
        const wireMat = createMatteMetalMaterial(0xfb923c);
        const wireCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-2.6, -0.5, 0),
          new THREE.Vector3(-2.6, 1.2, 0),
          new THREE.Vector3(0, 1.2, 0),
          new THREE.Vector3(2.6, 1.2, 0),
          new THREE.Vector3(2.6, -0.5, 0),
          new THREE.Vector3(0, -0.5, 0),
        ], true);
        const wireGeo = new THREE.TubeGeometry(wireCurve, 48, 0.07, 12, true);
        electGroup.add(new THREE.Mesh(wireGeo, wireMat));

        // Nguồn điện pin U = 12V
        const battMat = createMatteMetalMaterial(0xfb923c);
        const batt = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.9, 20), battMat);
        batt.position.set(-2.6, 0.35, 0);
        electGroup.add(batt);

        const battLabel = createLabelSprite(`U = ${voltageU}V`, {
          fontSize: 80,
          textColor: '#FB923C',
          bgColor: 'rgba(15, 23, 42, 0.85)',
          borderColor: '#FB923C',
          borderWidth: 2,
          scale: [1.4, 0.7, 1],
        });
        battLabel.position.set(-2.6, 1.2, 0.4);
        electGroup.add(battLabel);

        // Điện trở R = 4Ω
        const resMat = createMatteMetalMaterial(0x67e8f9);
        const res = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 20), resMat);
        res.position.set(2.6, 0.35, 0);
        electGroup.add(res);

        const resLabel = createLabelSprite(`R = ${resistanceR}Ω`, {
          fontSize: 80,
          textColor: '#67E8F9',
          bgColor: 'rgba(15, 23, 42, 0.85)',
          borderColor: '#67E8F9',
          borderWidth: 2,
          scale: [1.4, 0.7, 1],
        });
        resLabel.position.set(2.6, 1.2, 0.4);
        electGroup.add(resLabel);

        // Bóng đèn phát sáng I = U/R
        const bulbMat = createFrostedGlassMaterial(0xfef08a, 0.9);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 24), bulbMat);
        bulb.position.set(0, 1.2, 0);
        electGroup.add(bulb);

        // Nhãn định luật Ôm I = U / R
        const ohmLabel = createLabelSprite(`I = U/R = ${currentI} A`, {
          fontSize: 84,
          textColor: '#FCD34D',
          bgColor: 'rgba(15, 23, 42, 0.85)',
          borderColor: '#FCD34D',
          borderWidth: 2,
          subText: `Công suất P = ${powerP} W`,
          scale: [2.0, 0.95, 1],
        });
        ohmLabel.position.set(0, 2.3, 0);
        electGroup.add(ohmLabel);

        contentGroup.add(electGroup);
        activeMesh = electGroup;
      } else if (activeTab === 'mechanics') {
        const mechGroup = new THREE.Group();
        mechGroup.position.set(0, 0.2, 0);

        // Khối vật thể khối lượng m
        const blockMat = createMatteMetalMaterial(0xfb923c);
        const block = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.2), blockMat);
        mechGroup.add(block);

        // Mũi tên lực F
        const arrowF = new THREE.ArrowHelper(
          new THREE.Vector3(1, 0, 0),
          new THREE.Vector3(0.8, 0, 0),
          1.8,
          0x67e8f9,
          0.3,
          0.2
        );
        mechGroup.add(arrowF);

        // Nhãn F = m · a
        const fLabel = createLabelSprite(`F = m · a = ${forceF} N`, {
          fontSize: 84,
          textColor: '#67E8F9',
          bgColor: 'rgba(15, 23, 42, 0.85)',
          borderColor: '#67E8F9',
          borderWidth: 2,
          subText: `m = ${massM} kg, a = ${accelA} m/s²`,
          scale: [2.2, 1.0, 1],
        });
        fLabel.position.set(0, 1.7, 0);
        mechGroup.add(fLabel);

        contentGroup.add(mechGroup);
        activeMesh = mechGroup;
      }
    };

    buildPhysicsScene();

    // Mouse drag interaction pause
    let isDragging = false;
    let prevMouseX = 0;

    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      prevMouseX = e.clientX;
      userInteractedRef.current = Date.now();
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging || !activeMesh) return;
      const dx = e.clientX - prevMouseX;
      prevMouseX = e.clientX;
      activeMesh.rotation.y += dx * 0.008;
      userInteractedRef.current = Date.now();
    };

    const onMouseUp = () => {
      isDragging = false;
    };

    canvas.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    // Animation Loop: TỰ XOAY chậm 15°/giây quanh trục Y
    let animId: number;
    let lastTime = performance.now();

    const animate = (time: number) => {
      animId = requestAnimationFrame(animate);
      const delta = Math.min(0.1, (time - lastTime) / 1000);
      lastTime = time;

      const isPaused = Date.now() - userInteractedRef.current < 3000;

      if (activeMesh && !isPaused) {
        activeMesh.rotation.y += delta * (15 * (Math.PI / 180));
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
  }, [activeTab, voltageU, resistanceR, massM, accelA]);

  return (
    <div className="w-full flex flex-col gap-6" data-testid="physics-zone-root">
      {/* Top Banner Sân Chơi Vật Lý 3D */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-orange-950/60 via-slate-900 to-slate-950 border border-orange-500/30 shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold text-orange-300 uppercase tracking-wider bg-orange-950 px-2.5 py-1 rounded-lg border border-orange-500/30 flex items-center gap-1.5">
              <span>🪐</span> Hành Tinh Vật Lý — Sân Chơi Vật Lý 3D
            </span>
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <span>⚡</span> Khám Phá Sân Chơi Vật Lý Tương Tác 3D
          </h2>
          <p className="text-sm text-slate-300 mt-1 max-w-xl">
            Xích đu = con lắc đơn, Lò xo = dao động điều hòa, Bập bênh = đòn bẩy momen lực, Nam châm = từ trường!
          </p>
        </div>

        {/* Nova speech */}
        <div className="p-3 rounded-2xl bg-slate-900/90 border border-cyan-400/40 text-xs text-cyan-200 flex items-center gap-2 max-w-sm shadow-lg">
          <span className="text-xl flex-shrink-0 animate-bounce">🤖</span>
          <span>
            <strong>Nova:</strong> "Sân chơi này vận hành bằng vật lý! Đẩy mạnh hơn = biên độ lớn hơn đó!"
          </span>
        </div>
      </div>

      {/* Top Tabs Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/80 p-2 rounded-2xl border border-white/10">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('harmonic');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
              activeTab === 'harmonic' ? 'bg-orange-500 text-slate-950 font-bold shadow-lg shadow-orange-500/20' : 'text-slate-300 hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-4 h-4 text-slate-950" />
            <span>🎢 Dao Động & Sóng (Con Lắc Lò Xo & Xích Đu)</span>
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('magnet');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
              activeTab === 'magnet' ? 'bg-orange-500 text-slate-950 font-bold shadow' : 'text-slate-300 hover:bg-white/5'
            }`}
          >
            <Magnet className="w-4 h-4" />
            🧲 Từ Trường (Nam Châm N / S)
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('electricity');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
              activeTab === 'electricity' ? 'bg-orange-500 text-slate-950 font-bold shadow' : 'text-slate-300 hover:bg-white/5'
            }`}
          >
            <Zap className="w-4 h-4" />
            ⚡ Điện (Định Luật Ôm I = U / R)
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('mechanics');
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
              activeTab === 'mechanics' ? 'bg-orange-500 text-slate-950 font-bold shadow' : 'text-slate-300 hover:bg-white/5'
            }`}
          >
            <Rocket className="w-4 h-4" />
            🚀 Cơ Học (F = m · a & Đòn Bẩy)
          </button>
        </div>

        <button
          onClick={() => {
            sound.playClick();
            onOpenFormula(activeTab === 'harmonic' ? 'phys-harmonic-oscillation' : 'phys-newton-second');
          }}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-400 to-amber-300 hover:from-orange-300 hover:to-amber-200 text-slate-950 font-bold text-xs shadow-md transition active:scale-95 flex items-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {activeTab === 'harmonic' ? 'Chi Tiết x = Acos(ωt + φ)' : 'Giải Thích F = m · a'}
        </button>
      </div>

      {/* Conditional View: Harmonic Oscillation Master Lesson OR Other Labs */}
      {activeTab === 'harmonic' ? (
        <HarmonicOscillationLesson
          onOpenFormula={onOpenFormula}
          onBackToPhysics={() => setActiveTab('magnet')}
        />
      ) : (
        <div className="flex flex-col gap-6">
          {/* Banner for Magnet / Electricity / Mechanics */}
          <div className="p-6 rounded-2xl bg-slate-900/80 border border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold text-orange-400 uppercase tracking-wider bg-orange-950/80 px-2.5 py-1 rounded-lg border border-orange-500/20">
                  Vật Lý 3D • Kim Loại Nhám
                </span>
              </div>
              <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                <span>⚡</span> Nam Châm & Định Luật Vật Lý Tự Xoay
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Kim loại nhám không chói mắt, tự xoay 15°/giây, màu chủ đạo Đỏ cam #FB923C & Cyan #67E8F9.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 bg-[#0F172A] rounded-2xl border border-white/10 overflow-hidden relative min-h-[460px] flex flex-col">
              <div className="absolute top-4 left-4 z-10 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 text-xs font-mono text-orange-300">
                {activeTab === 'magnet' && 'Nam Châm U Kim Loại Nhám • Cực N & S • Tự xoay 15°/s'}
                {activeTab === 'electricity' && `Mạch Điện • U = ${voltageU}V, R = ${resistanceR}Ω, I = ${currentI}A`}
                {activeTab === 'mechanics' && `Định luật II Newton • F = ${forceF}N (m = ${massM}kg, a = ${accelA}m/s²)`}
              </div>

          <div ref={canvasMountRef} className="flex-1 w-full min-h-[420px]" data-testid="physics-3d-canvas" />

          <div className="p-3 bg-slate-900/90 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-2 text-orange-300">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
              Tự xoay chậm 15°/giây (Tạm dừng khi kéo xoay)
            </span>
            <span>Màu chủ đạo: Đỏ cam #FB923C & Xanh cyan #67E8F9</span>
          </div>
        </div>

        {/* Panel Điều Khiển Tối Giản */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {activeTab === 'magnet' && (
            <div className="bg-slate-900/80 p-5 rounded-2xl border border-white/10 flex flex-col gap-4">
              <h3 className="font-bold text-white text-base">Từ Trường & Nam Châm U:</h3>
              <div className="p-3 bg-slate-800/60 rounded-xl border border-white/5 text-xs space-y-2">
                <div className="flex justify-between text-slate-300">
                  <span>Chất liệu:</span>
                  <span className="font-bold text-orange-300">Kim loại nhám (roughness 0.5)</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Cực Bắc (N):</span>
                  <span className="font-bold text-orange-400">Đỏ cam pastel #FB923C</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Cực Nam (S):</span>
                  <span className="font-bold text-cyan-400">Xanh cyan #67E8F9</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Đường sức từ B:</span>
                  <span className="font-bold text-slate-200">Khép kín, ra Bắc vào Nam</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'electricity' && (
            <div className="bg-slate-900/80 p-5 rounded-2xl border border-white/10 flex flex-col gap-4">
              <h3 className="font-bold text-white text-base">Thông số mạch điện:</h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Hiệu điện thế U:</span>
                    <span className="font-mono text-orange-400 font-bold">{voltageU} V</span>
                  </div>
                  <input
                    type="range"
                    min="3"
                    max="24"
                    step="1"
                    value={voltageU}
                    onChange={(e) => setVoltageU(parseInt(e.target.value, 10))}
                    className="w-full h-2 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Điện trở R:</span>
                    <span className="font-mono text-cyan-400 font-bold">{resistanceR} Ω</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="12"
                    step="1"
                    value={resistanceR}
                    onChange={(e) => setResistanceR(parseInt(e.target.value, 10))}
                    className="w-full h-2 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>

                <div className="p-3 bg-slate-800/60 rounded-xl border border-white/5 text-xs text-slate-300">
                  Dòng điện: <strong className="text-yellow-300">{currentI} A</strong> | Công suất: <strong className="text-yellow-300">{powerP} W</strong>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'mechanics' && (
            <div className="bg-slate-900/80 p-5 rounded-2xl border border-white/10 flex flex-col gap-4">
              <h3 className="font-bold text-white text-base">Lực & Gia Tốc (F = m · a):</h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Khối lượng m:</span>
                    <span className="font-mono text-orange-400 font-bold">{massM} kg</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="20"
                    step="1"
                    value={massM}
                    onChange={(e) => setMassM(parseInt(e.target.value, 10))}
                    className="w-full h-2 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Gia tốc a:</span>
                    <span className="font-mono text-cyan-400 font-bold">{accelA} m/s²</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="1"
                    value={accelA}
                    onChange={(e) => setAccelA(parseInt(e.target.value, 10))}
                    className="w-full h-2 bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>

                <div className="p-3 bg-slate-800/60 rounded-xl border border-white/5 text-xs text-slate-300">
                  Lực tác dụng: <strong className="text-cyan-300">{forceF} N</strong>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
      )}
    </div>
  );
};
