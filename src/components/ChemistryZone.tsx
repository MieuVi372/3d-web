import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createEduRenderer,
  createMatteAtomMaterial,
  createLabelSprite,
} from '../utils/threeHelpers';
import { sound } from '../utils/soundEffects';
import { matchReactionByAtoms, MatchedReaction } from '../utils/scienceLogic';
import confetti from 'canvas-confetti';
import { Sparkles, RotateCcw, FlaskConical, Atom } from 'lucide-react';
import { ChemistryGallery3D } from './ChemistryGallery3D';
import { VirtualChemistryLab } from './VirtualChemistryLab';

interface PlacedAtom {
  id: string;
  symbol: string;
}

// 6 nguyên tử chuẩn hóa học theo Prompt 2
const ATOM_CONFIGS: Record<
  string,
  {
    name: string;
    valence: number;
    colorCss: string;
    textColorCss: string;
    colorHex: number;
    radius: number;
  }
> = {
  H: { name: 'Hydro', valence: 1, colorCss: '#F1F5F9', textColorCss: '#0f172a', colorHex: 0xf1f5f9, radius: 0.36 },
  O: { name: 'Oxy', valence: 2, colorCss: '#EF4444', textColorCss: '#ffffff', colorHex: 0xef4444, radius: 0.48 },
  C: { name: 'Cacbon', valence: 4, colorCss: '#1F2937', textColorCss: '#ffffff', colorHex: 0x1f2937, radius: 0.50 },
  N: { name: 'Nitơ', valence: 3, colorCss: '#3B82F6', textColorCss: '#ffffff', colorHex: 0x3b82f6, radius: 0.48 },
  Na: { name: 'Natri', valence: 1, colorCss: '#A855F7', textColorCss: '#ffffff', colorHex: 0xa855f7, radius: 0.65 },
  Cl: { name: 'Clo', valence: 1, colorCss: '#22C55E', textColorCss: '#ffffff', colorHex: 0x22c55e, radius: 0.60 },
};

const ATOM_KEYS = ['H', 'O', 'C', 'N', 'Na', 'Cl'];

interface ChemistryZoneProps {
  onOpenFormula: (formulaId: string) => void;
}

export const ChemistryZone: React.FC<ChemistryZoneProps> = ({ onOpenFormula }) => {
  const [activeView, setActiveView] = useState<'virtual_lab' | 'gallery' | 'workbench'>('virtual_lab');

  // Bàn ghép nguyên tử
  const [placedAtoms, setPlacedAtoms] = useState<PlacedAtom[]>([
    { id: '1', symbol: 'H' },
    { id: '2', symbol: 'H' },
    { id: '3', symbol: 'O' },
  ]);

  // Kết quả phản ứng
  const [reactionState, setReactionState] = useState<{
    tested: boolean;
    success: boolean;
    equation: string;
    message: string;
  }>({
    tested: false,
    success: false,
    equation: '',
    message: '',
  });

  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [isGlowing, setIsGlowing] = useState<boolean>(false);

  const canvasMountRef = useRef<HTMLDivElement>(null);
  const atomsGroupRef = useRef<THREE.Group | null>(null);
  const atomMeshesRef = useRef<THREE.Mesh[]>([]);

  // Thêm nguyên tử vào bàn ghép
  const handleAddAtom = (symbol: string) => {
    sound.playBubble();
    const newAtom: PlacedAtom = {
      id: `${symbol}-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      symbol,
    };
    setPlacedAtoms((prev) => [...prev, newAtom]);
    setReactionState({ tested: false, success: false, equation: '', message: '' });
  };

  // Xóa nguyên tử
  const handleRemoveAtom = (id: string) => {
    sound.playSpark();
    setPlacedAtoms((prev) => prev.filter((a) => a.id !== id));
    setReactionState({ tested: false, success: false, equation: '', message: '' });
  };

  // Làm lại
  const handleReset = () => {
    sound.playClick();
    setPlacedAtoms([]);
    setReactionState({ tested: false, success: false, equation: '', message: '' });
  };

  // Bấm nút PHẢN ỨNG
  const handleTriggerReaction = () => {
    const symbols = placedAtoms.map((a) => a.symbol);
    const result: MatchedReaction = matchReactionByAtoms(symbols);

    if (result.matched) {
      sound.playSuccess();
      setIsGlowing(true);
      setTimeout(() => setIsGlowing(false), 1200);
      try {
        confetti({ particleCount: 40, spread: 50, origin: { y: 0.6 } });
      } catch {
        // Confetti fallback
      }
      setReactionState({
        tested: true,
        success: true,
        equation: result.equation,
        message: '🎉 Chính xác!',
      });
    } else {
      sound.playSpark();
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 350);
      setReactionState({
        tested: true,
        success: false,
        equation: '',
        message: '❌ Kiểm tra lại hóa trị',
      });
    }
  };

  useEffect(() => {
    if (activeView !== 'workbench') return;
    const container = canvasMountRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 450;

    const scene = new THREE.Scene();
    // BỐ CỤC TỐI GIẢN: Nền tối đơn sắc #1E293B
    scene.background = new THREE.Color(0x1e293b);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 2.2, 5.8);
    camera.lookAt(0, 0.35, 0);

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const renderer = createEduRenderer(canvas);
    renderer.setSize(width, height);

    // ÁNH SÁNG TỐI GIẢN:
    // 1 ambient sáng 0.9
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    // 1 directional từ trên phải, intensity 1.2
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(5, 7, 4);
    scene.add(dirLight);

    // 1 point light màu tím mờ (0.6) ở dưới trái (tạo chiều sâu)
    const purplePoint = new THREE.PointLight(0xc4b5fd, 0.6, 15);
    purplePoint.position.set(-4, -2, 3);
    scene.add(purplePoint);

    // Nhóm chứa các nguyên tử
    const stageGroup = new THREE.Group();
    stageGroup.position.set(0, 0.35, 0);
    scene.add(stageGroup);
    atomsGroupRef.current = stageGroup;

    atomMeshesRef.current = [];

    // XẾP THÀNH VÒNG TRÒN ĐỀU quanh tâm
    const total = placedAtoms.length;
    const ringRadius = Math.max(1.2, 0.35 * total);

    placedAtoms.forEach((atom, idx) => {
      const cfg = ATOM_CONFIGS[atom.symbol] || ATOM_CONFIGS.H;
      const angle = total === 1 ? 0 : (idx / total) * Math.PI * 2;
      const x = total === 1 ? 0 : Math.cos(angle) * ringRadius;
      const z = total === 1 ? 0 : Math.sin(angle) * ringRadius;

      // Quả cầu nhám (meshStandardMaterial, metalness: 0.1, roughness: 0.6, emissive: cùng màu color, emissiveIntensity: 0.15)
      const mat = createMatteAtomMaterial(cfg.colorHex);
      if (isGlowing) {
        mat.emissive = new THREE.Color(0xfacc15);
        mat.emissiveIntensity = 0.8;
      }

      const sphereGeo = new THREE.SphereGeometry(cfg.radius, 32, 32);
      const sphere = new THREE.Mesh(sphereGeo, mat);
      sphere.position.set(x, 0, z);
      sphere.userData = { id: atom.id, symbol: atom.symbol, baseRadius: cfg.radius };

      // Chữ ký hiệu TO ở giữa (font 0.9 x bán kính) nhô ra hoặc sprite
      const isWhiteAtom = atom.symbol === 'H';
      const spriteLabel = createLabelSprite(atom.symbol, {
        fontSize: 88,
        textColor: isWhiteAtom ? '#0f172a' : '#ffffff',
        bgColor: isWhiteAtom ? 'rgba(255, 255, 255, 0.9)' : 'rgba(15, 23, 42, 0.85)',
        borderColor: isWhiteAtom ? '#0f172a' : '#ffffff',
        borderWidth: 2,
        scale: [cfg.radius * 1.5, cfg.radius * 0.8, 1],
      });
      spriteLabel.position.set(0, 0, cfg.radius + 0.08);
      sphere.add(spriteLabel);

      stageGroup.add(sphere);
      atomMeshesRef.current.push(sphere);
    });

    // Raycaster để click / hover nguyên tử trên bàn
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let hoveredMesh: THREE.Mesh | null = null;

    const onPointerMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(atomMeshesRef.current);

      if (intersects.length > 0) {
        const hit = intersects[0].object as THREE.Mesh;
        if (hoveredMesh !== hit) {
          if (hoveredMesh) hoveredMesh.scale.set(1, 1, 1);
          hoveredMesh = hit;
          // Hover phóng to 1.15 lần
          hoveredMesh.scale.set(1.15, 1.15, 1.15);
        }
      } else {
        if (hoveredMesh) {
          hoveredMesh.scale.set(1, 1, 1);
          hoveredMesh = null;
        }
      }
    };

    const onClickCanvas = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(atomMeshesRef.current);

      if (intersects.length > 0) {
        const hit = intersects[0].object as THREE.Mesh;
        const targetId = hit.userData.id;
        if (targetId) {
          handleRemoveAtom(targetId);
        }
      }
    };

    canvas.addEventListener('mousemove', onPointerMove);
    canvas.addEventListener('click', onClickCanvas);

    // Animation Loop: TỰ XOAY khi có >= 1 nguyên tử (0.3 rad/s quanh trục Y)
    let animId: number;
    let lastT = performance.now();

    const animate = (t: number) => {
      animId = requestAnimationFrame(animate);
      const delta = Math.min(0.1, (t - lastT) / 1000);
      lastT = t;

      if (stageGroup && placedAtoms.length > 0) {
        stageGroup.rotation.y += delta * 0.3; // 0.3 rad/s quanh trục Y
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
      canvas.removeEventListener('mousemove', onPointerMove);
      canvas.removeEventListener('click', onClickCanvas);
      renderer.dispose();
      if (canvas.parentNode) {
        canvas.parentNode.removeChild(canvas);
      }
    };
  }, [placedAtoms, isGlowing, activeView]);

  return (
    <div className="w-full flex flex-col gap-6" data-testid="chem-zone-root">
      {/* 3 Thành Phố (Chương) Trên Hành Tinh Hóa */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-950 border border-emerald-500/30 shadow-2xl flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider bg-emerald-950 px-2.5 py-1 rounded-lg border border-emerald-500/30 flex items-center gap-1.5">
                <span>🪐</span> Hành Tinh Hóa Học — Xưởng Phép Thuật Xanh
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Khám Phá 3 Thành Phố Tri Thức & Phòng Thí Nghiệm Sống
            </h2>
          </div>

          {/* Nova Speech Bubble */}
          <div className="p-3 rounded-2xl bg-slate-900/90 border border-cyan-400/40 text-xs text-cyan-200 flex items-center gap-2 max-w-md shadow-lg">
            <span className="text-xl flex-shrink-0 animate-bounce">🤖</span>
            <span>
              <strong>Nova:</strong> "Đây là xưởng phép thuật của mình! Chọn thành phố hoặc kéo hóa chất vào ống nghiệm nhé!"
            </span>
          </div>
        </div>

        {/* 3 Thành Phố Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div
            onClick={() => {
              sound.playClick();
              setActiveView('gallery');
            }}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
              activeView === 'gallery'
                ? 'bg-emerald-950/80 border-emerald-400 shadow-lg scale-102 ring-1 ring-emerald-500/30'
                : 'bg-slate-900/70 border-white/10 hover:border-emerald-400/50 hover:bg-slate-800'
            }`}
          >
            <div>
              <span className="text-[10px] uppercase font-bold text-emerald-400 block mb-0.5">Thành phố 1</span>
              <h4 className="font-extrabold text-sm text-white">🏙️ NGUYÊN TỬ & BTH</h4>
              <p className="text-[11px] text-slate-300 mt-1">
                Mô hình Bohr Z=p=e, Bảng tuần hoàn 3D nổi, 3 loại liên kết Ion - CHT - Kim loại.
              </p>
            </div>
            <span className="text-[11px] font-bold text-emerald-400 mt-1 flex items-center gap-1">
              {activeView === 'gallery' ? 'Đang mở' : 'Vào thành phố →'}
            </span>
          </div>

          <div
            onClick={() => {
              sound.playClick();
              setActiveView('virtual_lab');
            }}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
              activeView === 'virtual_lab'
                ? 'bg-emerald-950/80 border-emerald-400 shadow-lg scale-102 ring-1 ring-emerald-500/30'
                : 'bg-slate-900/70 border-white/10 hover:border-emerald-400/50 hover:bg-slate-800'
            }`}
          >
            <div>
              <span className="text-[10px] uppercase font-bold text-cyan-400 block mb-0.5">Thành phố 2</span>
              <h4 className="font-extrabold text-sm text-white">⚗️ PHÒNG THÍ NGHIỆM SỐNG</h4>
              <p className="text-[11px] text-slate-300 mt-1">
                Kệ 18 hóa chất, ống nghiệm trong suốt transmission 0.9, sủi bọt, kết tủa, sổ tay tự động.
              </p>
            </div>
            <span className="text-[11px] font-bold text-cyan-400 mt-1 flex items-center gap-1">
              {activeView === 'virtual_lab' ? 'Đang mở' : 'Vào thành phố →'}
            </span>
          </div>

          <div
            onClick={() => {
              sound.playClick();
              setActiveView('workbench');
            }}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
              activeView === 'workbench'
                ? 'bg-emerald-950/80 border-emerald-400 shadow-lg scale-102 ring-1 ring-emerald-500/30'
                : 'bg-slate-900/70 border-white/10 hover:border-emerald-400/50 hover:bg-slate-800'
            }`}
          >
            <div>
              <span className="text-[10px] uppercase font-bold text-purple-400 block mb-0.5">Thành phố 3</span>
              <h4 className="font-extrabold text-sm text-white">⚛️ BÀN GHÉP NGUYÊN TỬ</h4>
              <p className="text-[11px] text-slate-300 mt-1">
                Tự do kéo thả nguyên tử H, O, C, N, Na, Cl, kiểm tra hóa trị và tạo phân tử mới.
              </p>
            </div>
            <span className="text-[11px] font-bold text-purple-400 mt-1 flex items-center gap-1">
              {activeView === 'workbench' ? 'Đang mở' : 'Vào thành phố →'}
            </span>
          </div>
        </div>
      </div>

      {activeView === 'virtual_lab' && <VirtualChemistryLab />}

      {activeView === 'gallery' && <ChemistryGallery3D />}

      {activeView === 'workbench' && (
        <div className="flex flex-col gap-6">
          {/* Top Banner Tối Giản */}
          <div className="p-6 rounded-2xl bg-slate-900/80 border border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider bg-emerald-950/80 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                  Hóa Học 3D • Reaction Builder
                </span>
              </div>
              <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                <span>⚗️</span> Ghép Phản Ứng Hóa Học Tự Xoay
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Click nguyên tử bên trái để đưa vào bàn xoay 3D, sau đó bấm "PHẢN ỨNG" để kiểm tra phương trình!
              </p>
            </div>
          </div>

          {/* 3-Column Layout: Trái (Kho) - Giữa (Bàn 3D) - Phải (Kết quả) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* 🅰️ KHO NGUYÊN TỬ (Panel trái - 3 cols) */}
            <div className="lg:col-span-3 bg-slate-900/80 p-5 rounded-2xl border border-white/10 flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="font-bold text-white text-sm uppercase tracking-wide">Kho Nguyên Tử</h3>

            <span className="text-xs text-slate-400">Click để thêm</span>
          </div>

          <div className="flex flex-col gap-2.5">
            {ATOM_KEYS.map((sym) => {
              const cfg = ATOM_CONFIGS[sym];
              return (
                <button
                  key={sym}
                  onClick={() => handleAddAtom(sym)}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-white/5 transition-all active:scale-95 text-left group"
                >
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shadow-sm flex-shrink-0"
                    style={{ backgroundColor: cfg.colorCss, color: cfg.textColorCss }}
                  >
                    {sym}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-slate-100 group-hover:text-emerald-300 transition-colors">
                      {cfg.name}
                    </span>
                    <span className="text-xs text-slate-400">Hóa trị {cfg.valence}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-auto pt-3 border-t border-white/5 text-[11px] text-slate-400 leading-relaxed">
            💡 Gợi ý phản ứng mẫu:
            <br />• 2H + 1O (Nước H₂O)
            <br />• 1Na + 1Cl (Muối NaCl)
            <br />• 1C + 2O (CO₂)
            <br />• 1N + 3H (NH₃)
            <br />• 1C + 4H (CH₄)
          </div>
        </div>

        {/* 🅱️ BÀN GHÉP 3D (Panel giữa - 6 cols) */}
        <div
          className={`lg:col-span-6 bg-[#1E293B] rounded-2xl border border-white/10 overflow-hidden relative min-h-[460px] flex flex-col transition-transform ${
            isShaking ? 'translate-x-1 animate-pulse' : ''
          }`}
        >
          <div className="absolute top-4 left-4 z-10 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/10 text-xs font-mono text-emerald-300">
            Số nguyên tử trên bàn: {placedAtoms.length} | Tự xoay 0.3 rad/s
          </div>

          <div ref={canvasMountRef} className="flex-1 w-full min-h-[420px]" data-testid="chem-3d-canvas" />

          {placedAtoms.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-slate-400 text-sm bg-slate-900/85 px-4 py-2 rounded-xl border border-white/10 shadow-lg">
                👈 Click nguyên tử bên trái để bắt đầu
              </span>
            </div>
          )}

          <div className="p-3 bg-slate-900/90 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span>Click quả cầu trên bàn để xóa</span>
            <span className="text-emerald-300 font-medium">Hover: Phóng to 1.15x</span>
          </div>
        </div>

        {/* 🅲 PANEL KẾT QUẢ (Panel phải - 3 cols) */}
        <div className="lg:col-span-3 bg-slate-900/80 p-5 rounded-2xl border border-white/10 flex flex-col gap-4">
          <h3 className="font-bold text-white text-sm uppercase tracking-wide">Kết quả</h3>

          {/* Ô phương trình (cao 80px, font mono 18px) */}
          <div className="h-20 bg-slate-950/80 rounded-xl border border-white/10 flex items-center justify-center text-center p-3">
            {reactionState.tested && reactionState.success ? (
              <span className="font-mono text-lg font-bold text-white tracking-wide">
                {reactionState.equation}
              </span>
            ) : (
              <span className="font-mono text-sm text-slate-400">
                {reactionState.tested ? '---' : 'Chưa có phản ứng'}
              </span>
            )}
          </div>

          {/* Phản hồi trạng thái */}
          {reactionState.tested && (
            <div
              className={`p-3 rounded-xl border text-sm font-bold text-center transition-all ${
                reactionState.success
                  ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-400'
                  : 'bg-rose-950/60 border-rose-500/40 text-rose-400'
              }`}
            >
              {reactionState.message}
            </div>
          )}

          {/* Nút hành động */}
          <div className="flex flex-col gap-2 mt-auto">
            {/* Nút PHẢN ỨNG TO (cao 48px, gradient xanh lá -> teal) */}
            <button
              onClick={handleTriggerReaction}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold text-base shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <span>⚗️</span> PHẢN ỨNG
            </button>

            {/* Nút Làm lại (cao 36px) */}
            <button
              onClick={handleReset}
              className="w-full h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-white/5 transition-all flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              ↺ Làm lại
            </button>
          </div>

          {/* Danh sách nguyên tử đang có */}
          <div className="pt-3 border-t border-white/5">
            <span className="text-xs text-slate-400 block mb-2">Đang có trên bàn:</span>
            <div className="flex flex-wrap gap-1.5">
              {placedAtoms.length === 0 ? (
                <span className="text-xs text-slate-400 italic">Trống</span>
              ) : (
                placedAtoms.map((a) => (
                  <span
                    key={a.id}
                    onClick={() => handleRemoveAtom(a.id)}
                    className="cursor-pointer text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-800 border border-white/10 text-slate-200 hover:bg-rose-900/60 hover:text-rose-200 transition"
                    title="Click để xóa"
                  >
                    {a.symbol} ×
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )}
</div>
);
};
