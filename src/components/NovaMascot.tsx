import React, { useState, useEffect, useRef } from 'react';
import * as THREE from 'three';
import { sound } from '../utils/soundEffects';
import { Sparkles, MessageSquare, X, ChevronUp, ChevronDown, Award, Volume2, HelpCircle } from 'lucide-react';

interface NovaMascotProps {
  currentRealm?: 'hero' | 'math' | 'physics' | 'chemistry' | 'ai' | 'curriculum';
  starsCount?: number;
  lastAction?: { type: 'success' | 'mistake' | 'idle' | 'explore'; message?: string };
  onOpenMissions?: () => void;
}

const NOVA_QUOTES: Record<string, string[]> = {
  curriculum: [
    'Chào mừng bạn đến Kho 190 Bài Học 3D Chuẩn SGK Lớp 9 - 12!',
    'Mỗi bài học đều có mô hình 3D tự xoay quanh trục Y và thanh trượt trực quan!',
    'Bạn có thể nhập bất kì đề bài SGK nào vào ô AI để xem phân tích 3D ngay lập tức!',
    'Làm đúng trắc nghiệm cuối bài để nhận thêm sao thưởng nhé! ⭐',
  ],
  hero: [
    'Chào bạn! Mình là Nova, bạn đồng hành học Toán, Lý, Hóa 3D ở EduVerse!',
    'Dán một đề bài vào ô nhập đề, mình sẽ cùng bạn xem hình 3D và lời giải nhé!',
    'Chưa có đề trong tay? Bấm thử một đề mẫu như hình chóp S.ABCD hay con lắc lò xo!',
    'Làm nhiệm vụ và Thử thách khoa học để nhận sao ⭐ và lên cấp nhé!',
  ],
  chemistry: [
    'Chào mừng đến Xưởng Phép Thuật Hóa Học! Kéo hóa chất vào ống nghiệm đi nào!',
    'Thử cho NaOH vào lọ CuSO₄ xem hiện tượng kết tủa xanh lam tuyệt đẹp nhé!',
    'Cẩn thận với axit đặc và khí độc nha, luôn quan sát bảng cảnh báo an toàn!',
    'Đỉnh! Bạn làm rất chuẩn! Sổ tay thí nghiệm đã tự động ghi lại rồi đấy!',
  ],
  physics: [
    'Sân chơi Vật Lý đây rồi! Xích đu chính là con lắc đơn dao động điều hòa đấy!',
    'Kéo thử thanh trượt biên độ A và tần số góc omega xem sóng uốn lượn thế nào!',
    'Vật lý có mặt ở khắp mọi nơi, từ đu quay đến lực hấp dẫn giữa các hành tinh!',
    'Thử làm Thử thách khoa học 6 câu để kiếm thêm ngôi sao tri thức ⭐ nhé!',
  ],
  math: [
    'Chào bạn đến khu Hình học không gian! Chọn một đề rồi xoay hình để xem giao tuyến nhé!',
    'Nét liền là cạnh nhìn thấy, nét đứt là cạnh bị che, giống hệt hình trong sách giáo khoa!',
    'Toán học là ngôn ngữ của vũ trụ, từ tỉ lệ vàng đến mặt phẳng tọa độ Oxy!',
  ],
  ai: [
    'Đây là EduVerse AI siêu thông minh! Nhập bất kỳ đề bài tiếng Việt nào là AI vẽ 3D ngay!',
    'Gõ thử "Dao động điều hòa A = 5cm" hoặc "Khảo sát parabol y = 2x²" xem sao!',
  ],
};

export const NovaMascot: React.FC<NovaMascotProps> = ({
  currentRealm = 'hero',
  starsCount = 18,
  lastAction,
  onOpenMissions,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [currentSpeech, setCurrentSpeech] = useState<string>(
    'Chào bạn! Mình là Nova! Hôm nay chúng ta cùng khám phá điều gì mới nào? 🚀'
  );
  const [speechIndex, setSpeechIndex] = useState<number>(0);
  const [isDancing, setIsDancing] = useState<boolean>(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const robotGroupRef = useRef<THREE.Group | null>(null);
  const leftArmRef = useRef<THREE.Mesh | null>(null);
  const rightArmRef = useRef<THREE.Mesh | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const eyesMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  // Update speech when realm changes or action occurs
  useEffect(() => {
    const quotes = NOVA_QUOTES[currentRealm] || NOVA_QUOTES.hero;
    const nextQuote = quotes[speechIndex % quotes.length];
    setCurrentSpeech(nextQuote);
  }, [currentRealm, speechIndex]);

  useEffect(() => {
    if (lastAction?.message) {
      setCurrentSpeech(lastAction.message);
      if (lastAction.type === 'success') {
        setIsDancing(true);
        setTimeout(() => setIsDancing(false), 2500);
      }
    }
  }, [lastAction]);

  // Next speech quote
  const handleNextQuote = () => {
    sound.playClick();
    const quotes = NOVA_QUOTES[currentRealm] || NOVA_QUOTES.hero;
    const nextIdx = (speechIndex + 1) % quotes.length;
    setSpeechIndex(nextIdx);
    setCurrentSpeech(quotes[nextIdx]);
  };

  // -------------------------------------------------------------------------
  // Render 3D Robot Nova
  // -------------------------------------------------------------------------
  useEffect(() => {
    const container = canvasRef.current;
    if (!container) return;

    const width = 110;
    const height = 110;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    camera.position.set(0, 0.4, 2.5);
    camera.lookAt(0, 0.1, 0);

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Studio lighting for cute robot
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
    keyLight.position.set(3, 4, 3);
    scene.add(keyLight);

    const cyanRim = new THREE.PointLight(0x38bdf8, 1.5, 10);
    cyanRim.position.set(-2, 1, 2);
    scene.add(cyanRim);

    // Master Robot Group
    const robotGroup = new THREE.Group();
    robotGroupRef.current = robotGroup;
    scene.add(robotGroup);

    // Silver-white matte PBR material
    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.35,
      roughness: 0.4,
    });

    const darkAccentMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.5,
      roughness: 0.5,
    });

    // 1. Torso: Rounded box
    const torsoGeo = new THREE.BoxGeometry(0.5, 0.45, 0.4);
    const torso = new THREE.Mesh(torsoGeo, silverMat);
    torso.position.set(0, 0, 0);
    robotGroup.add(torso);

    // Belly core screen / power light
    const coreGeo = new THREE.CircleGeometry(0.1, 16);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.set(0, 0, 0.201);
    robotGroup.add(core);

    // 2. Head: Sphere with dark visor
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.42, 0);
    robotGroup.add(headGroup);
    headRef.current = headGroup;

    const headGeo = new THREE.SphereGeometry(0.28, 24, 24);
    const head = new THREE.Mesh(headGeo, silverMat);
    headGroup.add(head);

    // Dark Visor Face plate
    const visorGeo = new THREE.SphereGeometry(0.27, 20, 20, 0, Math.PI, Math.PI / 4, Math.PI / 2);
    const visor = new THREE.Mesh(visorGeo, darkAccentMat);
    visor.rotation.y = -Math.PI / 2;
    visor.position.set(0, 0, 0.03);
    headGroup.add(visor);

    // Glowing LED Blue Eyes
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    eyesMatRef.current = eyeMat;

    const eyeGeo = new THREE.CapsuleGeometry(0.04, 0.05, 8, 12);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.09, 0.02, 0.25);
    headGroup.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.09, 0.02, 0.25);
    headGroup.add(rightEye);

    // Antenna on head with pulsing light
    const antPole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.18, 8), darkAccentMat);
    antPole.position.set(0, 0.32, 0);
    headGroup.add(antPole);

    const antTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 1.2 })
    );
    antTip.position.set(0, 0.41, 0);
    headGroup.add(antTip);

    // 3. Arms: Cute floating capsules that wave
    const armGeo = new THREE.CapsuleGeometry(0.05, 0.16, 8, 12);

    const leftArm = new THREE.Mesh(armGeo, silverMat);
    leftArm.position.set(-0.35, 0.05, 0);
    robotGroup.add(leftArm);
    leftArmRef.current = leftArm;

    const rightArm = new THREE.Mesh(armGeo, silverMat);
    rightArm.position.set(0.35, 0.05, 0);
    robotGroup.add(rightArm);
    rightArmRef.current = rightArm;

    // Thruster ring at bottom
    const thruster = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.03, 8, 16), darkAccentMat);
    thruster.rotation.x = Math.PI / 2;
    thruster.position.set(0, -0.25, 0);
    robotGroup.add(thruster);

    // Blue thruster particle glow
    const thrustGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 })
    );
    thrustGlow.position.set(0, -0.32, 0);
    robotGroup.add(thrustGlow);

    // -----------------------------------------------------------------------
    // Animation Loop: 0.5 Hz hover (2s period), 0.1 amplitude, max 30° head tilt
    // -----------------------------------------------------------------------
    let animId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1);
      const t = clock.getElapsedTime();

      // Quy tắc 8: y = baseY + 0.1 * sin(t * Math.PI) (0.5 Hz, biên độ 0.1 đơn vị)
      robotGroup.position.y = 0.1 * Math.sin(t * Math.PI);
      robotGroup.rotation.y = THREE.MathUtils.lerp(robotGroup.rotation.y, 0.15 * Math.sin(t * 0.8), dt * 4);

      // Anten nhấp nháy nhẹ 0.3 Hz (omega = 2*pi*0.3 ~ 1.88)
      antTip.scale.setScalar(1 + 0.12 * Math.sin(t * 1.88));

      // Đầu xoay nhẹ nhìn theo chuyển động (giới hạn tối đa 30° = 0.52 rad)
      if (headRef.current) {
        headRef.current.rotation.y = THREE.MathUtils.clamp(0.25 * Math.sin(t * 1.0), -0.52, 0.52);
        headRef.current.rotation.z = THREE.MathUtils.clamp(0.06 * Math.sin(t * 1.2), -0.2, 0.2);
      }

      // Cánh tay vẫy nhẹ nhàng không giật
      if (rightArmRef.current) {
        if (isDancing) {
          rightArmRef.current.rotation.z = THREE.MathUtils.lerp(
            rightArmRef.current.rotation.z,
            Math.PI * 0.65 + Math.sin(t * 8) * 0.2,
            dt * 8
          );
          if (leftArmRef.current) {
            leftArmRef.current.rotation.z = THREE.MathUtils.lerp(
              leftArmRef.current.rotation.z,
              -Math.PI * 0.65 - Math.sin(t * 8) * 0.2,
              dt * 8
            );
          }
        } else {
          // Vẫy tay nhẹ
          rightArmRef.current.rotation.z = THREE.MathUtils.lerp(
            rightArmRef.current.rotation.z,
            0.3 + 0.2 * Math.sin(t * 2.5),
            dt * 5
          );
          if (leftArmRef.current) {
            leftArmRef.current.rotation.z = THREE.MathUtils.lerp(
              leftArmRef.current.rotation.z,
              -0.15 + 0.05 * Math.sin(t * 1.5),
              dt * 5
            );
          }
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      renderer.dispose();
      if (container.contains(canvas)) {
        container.removeChild(canvas);
      }
    };
  }, [isDancing]);

  return (
    <div
      className="fixed bottom-20 right-4 sm:right-6 z-40 max-w-sm flex flex-col items-end pointer-events-auto select-none"
      data-testid="nova-mascot"
    >
      {/* Speech Bubble Card */}
      {isExpanded && (
        <div className="relative mb-2.5 p-4 rounded-3xl bg-slate-900/95 border border-cyan-400/40 shadow-2xl backdrop-blur-xl text-slate-100 flex flex-col gap-2.5 animate-in fade-in slide-in-from-bottom-2 duration-200">
          {/* Header with Nova Name and Stars */}
          <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span className="text-xs font-black uppercase tracking-wider text-cyan-300">
                Nova — AI Dẫn Đường
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onOpenMissions}
                className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-bold hover:bg-amber-500/30 transition"
                title="Xem nhiệm vụ & Sao"
              >
                <span>⭐</span>
                <span>{starsCount}</span>
              </button>
              <button
                onClick={() => setIsExpanded(false)}
                className="text-slate-400 hover:text-white transition p-0.5"
                title="Thu gọn Nova"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Dialogue Text */}
          <p className="text-xs text-slate-200 leading-relaxed font-medium">
            "{currentSpeech}"
          </p>

          {/* Quick Actions */}
          <div className="flex items-center justify-between pt-1 text-[11px]">
            <button
              onClick={handleNextQuote}
              className="text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 transition active:scale-95"
            >
              <Sparkles className="w-3 h-3" />
              <span>Gợi ý tiếp theo →</span>
            </button>

            {onOpenMissions && (
              <button
                onClick={onOpenMissions}
                className="text-slate-400 hover:text-amber-300 transition flex items-center gap-1"
              >
                <Award className="w-3 h-3" />
                <span>Nhiệm vụ</span>
              </button>
            )}
          </div>

          {/* Chat bubble little arrow pointer */}
          <div className="absolute -bottom-2 right-12 w-4 h-4 bg-slate-900 border-r border-b border-cyan-400/40 transform rotate-45" />
        </div>
      )}

      {/* 3D Robot Nova Button Anchor */}
      <div className="flex items-center gap-2">
        {!isExpanded && (
          <button
            onClick={() => {
              sound.playClick();
              setIsExpanded(true);
            }}
            className="px-3 py-1.5 rounded-2xl bg-slate-900/90 border border-cyan-500/40 text-xs font-bold text-cyan-300 shadow-xl backdrop-blur-md flex items-center gap-1.5 hover:bg-slate-800 transition active:scale-95"
          >
            <span>💬 Nova ơi!</span>
          </button>
        )}

        {/* 3D Robot Container with Glow */}
        <div
          onClick={() => {
            sound.playBubble();
            setIsDancing(true);
            setIsExpanded(true);
            setTimeout(() => setIsDancing(false), 2000);
          }}
          className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-tr from-cyan-950/80 via-slate-900 to-indigo-950/80 border-2 border-cyan-400/60 shadow-[0_0_25px_rgba(56,189,248,0.4)] cursor-pointer flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
          title="Click vào Nova để nhận lời động viên!"
        >
          {/* Three.js Canvas Mount */}
          <div ref={canvasRef} className="w-full h-full pointer-events-none" />

          {/* Floating Stars badge */}
          <div className="absolute -top-1 -right-1 bg-amber-500 text-slate-950 text-[10px] font-black rounded-full px-1.5 py-0.5 border-2 border-slate-950 shadow-md flex items-center gap-0.5">
            <span>⭐</span>
            <span>{starsCount}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
