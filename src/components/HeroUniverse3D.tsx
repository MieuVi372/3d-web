import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createEduRenderer, createMatteMetalMaterial, createLabelSprite } from '../utils/threeHelpers';
import { sound } from '../utils/soundEffects';
import { Sparkles, Compass, Rocket, Volume2 } from 'lucide-react';

interface HeroUniverse3DProps {
  onSelectRealm: (realm: 'math' | 'physics' | 'chemistry') => void;
  onOpenMissions?: () => void;
}

export const HeroUniverse3D: React.FC<HeroUniverse3DProps> = ({
  onSelectRealm,
  onOpenMissions,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const realmSelectRef = useRef(onSelectRealm);
  realmSelectRef.current = onSelectRealm;

  const [hoveredPlanet, setHoveredPlanet] = useState<string | null>(null);
  const [novaSpeech, setNovaSpeech] = useState<string>('Chào bạn! Hôm nay khám phá gì? 🚀');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 650;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a); // Deep dark space #0F172A
    scene.fog = new THREE.FogExp2(0x0f172a, 0.015);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.8, 14.5);
    camera.lookAt(0, 0, 0);

    const canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    const renderer = createEduRenderer(canvas);
    renderer.setSize(width, height);

    // -----------------------------------------------------------------------
    // HÀNG TRĂM NGÔI SAO LẤP LÁNH (TWINKLING STARS FIELD)
    // -----------------------------------------------------------------------
    const starCount = 450;
    const starPos = new Float32Array(starCount * 3);
    const starSizes = new Float32Array(starCount);

    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 55;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 35;
      starPos[i * 3 + 2] = -5 - Math.random() * 30;
      starSizes[i] = 1.0 + Math.random() * 2.5;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('size', new THREE.BufferAttribute(starSizes, 1));

    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.15,
      transparent: true,
      opacity: 0.85,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Space Nebula Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const mainSun = new THREE.DirectionalLight(0xfffaed, 1.4);
    mainSun.position.set(5, 12, 10);
    scene.add(mainSun);

    const blueNebula = new THREE.PointLight(0x38bdf8, 1.2, 25);
    blueNebula.position.set(-8, 3, 4);
    scene.add(blueNebula);

    const orangeNebula = new THREE.PointLight(0xf97316, 1.2, 25);
    orangeNebula.position.set(8, 3, 4);
    scene.add(orangeNebula);

    const greenNebula = new THREE.PointLight(0x10b981, 1.2, 25);
    greenNebula.position.set(0, -4, 4);
    scene.add(greenNebula);

    // Planets Master Group
    const universeGroup = new THREE.Group();
    scene.add(universeGroup);

    // -----------------------------------------------------------------------
    // 1. 🪐 HÀNH TINH TOÁN (BLUE PLANET - TOP LEFT)
    // -----------------------------------------------------------------------
    const mathPlanetGroup = new THREE.Group();
    mathPlanetGroup.position.set(-5.2, 1.8, 0);
    mathPlanetGroup.userData = { realm: 'math' };
    universeGroup.add(mathPlanetGroup);

    // Matte textured relief sphere
    const mathMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      roughness: 0.55,
      metalness: 0.15,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.25,
    });
    const mathSphere = new THREE.Mesh(new THREE.SphereGeometry(1.4, 32, 32), mathMat);
    mathPlanetGroup.add(mathSphere);

    // Saturn-like Rings (Inclined)
    const mathRingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
      roughness: 0.4,
    });
    const mathRing = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.5, 48), mathRingMat);
    mathRing.rotation.x = Math.PI / 2.6;
    mathRing.rotation.y = Math.PI / 8;
    mathPlanetGroup.add(mathRing);

    // Orbiting Geometric Polyhedron
    const icosa = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.35, 0),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, wireframe: true })
    );
    mathPlanetGroup.add(icosa);

    // -----------------------------------------------------------------------
    // 2. 🪐 HÀNH TINH LÝ (ORANGE PLANET - TOP RIGHT)
    // -----------------------------------------------------------------------
    const physicsPlanetGroup = new THREE.Group();
    physicsPlanetGroup.position.set(5.2, 1.8, 0);
    physicsPlanetGroup.userData = { realm: 'physics' };
    universeGroup.add(physicsPlanetGroup);

    const physicsMat = new THREE.MeshStandardMaterial({
      color: 0xea580c,
      roughness: 0.52,
      metalness: 0.2,
      emissive: 0xc2410c,
      emissiveIntensity: 0.25,
    });
    const physicsSphere = new THREE.Mesh(new THREE.SphereGeometry(1.4, 32, 32), physicsMat);
    physicsPlanetGroup.add(physicsSphere);

    // Orange Saturn-like Ring
    const physicsRingMat = new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
      roughness: 0.4,
    });
    const physicsRing = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.6, 48), physicsRingMat);
    physicsRing.rotation.x = Math.PI / 2.3;
    physicsRing.rotation.y = -Math.PI / 7;
    physicsPlanetGroup.add(physicsRing);

    // Orbiting Pendulum / Magnet
    const magnetMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.3, 0.08, 12, 24, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.6, roughness: 0.3 })
    );
    magnetMesh.position.set(0, 1.6, 0);
    physicsPlanetGroup.add(magnetMesh);

    // -----------------------------------------------------------------------
    // 3. 🪐 HÀNH TINH HÓA (GREEN / EMERALD PLANET - BOTTOM CENTER)
    // -----------------------------------------------------------------------
    const chemPlanetGroup = new THREE.Group();
    chemPlanetGroup.position.set(0, -2.2, 0.5);
    chemPlanetGroup.userData = { realm: 'chemistry' };
    universeGroup.add(chemPlanetGroup);

    const chemMat = new THREE.MeshStandardMaterial({
      color: 0x059669,
      roughness: 0.5,
      metalness: 0.15,
      emissive: 0x047857,
      emissiveIntensity: 0.28,
    });
    const chemSphere = new THREE.Mesh(new THREE.SphereGeometry(1.5, 32, 32), chemMat);
    chemPlanetGroup.add(chemSphere);

    // Green emerald ring
    const chemRingMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
      roughness: 0.4,
    });
    const chemRing = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.7, 48), chemRingMat);
    chemRing.rotation.x = Math.PI / 2.4;
    chemPlanetGroup.add(chemRing);

    // Orbiting Electron rings
    const eRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.8, 0.02, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.6 })
    );
    eRing1.rotation.y = Math.PI / 3;
    chemPlanetGroup.add(eRing1);

    const eSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    chemPlanetGroup.add(eSphere);

    // -----------------------------------------------------------------------
    // 4. 🤖 AI MASCOT — "NOVA" FLOATING IN CENTER
    // -----------------------------------------------------------------------
    const novaGroup = new THREE.Group();
    novaGroup.position.set(0, 0.35, 1.5);
    novaGroup.scale.setScalar(0.75);
    universeGroup.add(novaGroup);

    const novaSilverMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.4,
      metalness: 0.35,
    });
    const novaDarkMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.5,
      metalness: 0.5,
    });

    // Body: rounded box
    const novaBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.4), novaSilverMat);
    novaGroup.add(novaBody);

    // Belly light
    const novaCore = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    novaCore.position.set(0, 0, 0.201);
    novaGroup.add(novaCore);

    // Head
    const novaHeadGroup = new THREE.Group();
    novaHeadGroup.position.set(0, 0.44, 0);
    novaGroup.add(novaHeadGroup);

    const novaHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 24), novaSilverMat);
    novaHeadGroup.add(novaHead);

    // Visor
    const novaVisor = new THREE.Mesh(
      new THREE.SphereGeometry(0.27, 20, 20, 0, Math.PI, Math.PI / 4, Math.PI / 2),
      novaDarkMat
    );
    novaVisor.rotation.y = -Math.PI / 2;
    novaVisor.position.set(0, 0, 0.03);
    novaHeadGroup.add(novaVisor);

    // Glowing LED Blue Eyes
    const ledEyeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.8,
    });
    const eyeL = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.05, 8, 12), ledEyeMat);
    eyeL.position.set(-0.09, 0.02, 0.25);
    novaHeadGroup.add(eyeL);

    const eyeR = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.05, 8, 12), ledEyeMat);
    eyeR.position.set(0.09, 0.02, 0.25);
    novaHeadGroup.add(eyeR);

    // Antenna with pulsating light
    const antennaStem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 8), novaDarkMat);
    antennaStem.position.set(0, 0.35, 0);
    novaHeadGroup.add(antennaStem);

    const antennaTip = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 1.5 })
    );
    antennaTip.position.set(0, 0.45, 0);
    novaHeadGroup.add(antennaTip);

    // Waving Right Arm
    const novaRightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.18, 8, 12), novaSilverMat);
    novaRightArm.position.set(0.36, 0.08, 0);
    novaGroup.add(novaRightArm);

    const novaLeftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.18, 8, 12), novaSilverMat);
    novaLeftArm.position.set(-0.36, 0.08, 0);
    novaGroup.add(novaLeftArm);

    // -----------------------------------------------------------------------
    // RAYCASTING & INTERACTION
    // -----------------------------------------------------------------------
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let currentHover: THREE.Group | null = null;

    const planetGroups = [mathPlanetGroup, physicsPlanetGroup, chemPlanetGroup];

    const onPointerMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(
        [mathSphere, physicsSphere, chemSphere, novaBody],
        false
      );

      if (intersects.length > 0) {
        const hit = intersects[0].object;
        let root = hit.parent;
        while (root && root.parent && root.parent !== universeGroup) {
          root = root.parent;
        }

        if (root && root.userData.realm) {
          if (currentHover !== root) {
            currentHover = root as THREE.Group;
            const rName = root.userData.realm;
            setHoveredPlanet(rName);
            canvas.style.cursor = 'pointer';

            if (rName === 'math') {
              setNovaSpeech('Hành tinh Toán kìa! Khám phá Vườn Hình Học 3D nhé! 📐');
            } else if (rName === 'physics') {
              setNovaSpeech('Hành tinh Lý đây rồi! Bay vào Sân Chơi Vật Lý nào! ⚡');
            } else if (rName === 'chemistry') {
              setNovaSpeech('Hành tinh Hóa Học tuyệt đẹp! Xưởng Phép Thuật Xanh đang chờ bạn! 🧪');
            }
          }
        }
      } else {
        if (currentHover !== null) {
          currentHover = null;
          setHoveredPlanet(null);
          canvas.style.cursor = 'default';
          setNovaSpeech('Chào bạn! Hôm nay khám phá gì? 🚀');
        }
      }
    };

    const onClick = () => {
      if (currentHover && currentHover.userData.realm) {
        sound.playWhoosh();
        realmSelectRef.current(currentHover.userData.realm);
      }
    };

    canvas.addEventListener('mousemove', onPointerMove);
    canvas.addEventListener('click', onClick);

    // -----------------------------------------------------------------------
    // ANIMATION LOOP (Quy tắc vàng: delta time, 10°/giây trục Y, vị trí cố định)
    // -----------------------------------------------------------------------
    let animId: number;
    let clock = new THREE.Clock();
    let isUserInteracting = false;
    let lastInteractTime = 0;

    canvas.addEventListener('mousedown', () => {
      isUserInteracting = true;
      lastInteractTime = Date.now();
    });
    window.addEventListener('mouseup', () => {
      isUserInteracting = false;
      lastInteractTime = Date.now();
    });

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.1); // Clamp delta to avoid spikes
      const t = clock.getElapsedTime();

      // Quy tắc 7: Tạm dừng auto-xoay 3s khi người dùng tương tác
      const canAutoRotate = !isUserInteracting && (Date.now() - lastInteractTime > 3000);

      if (canAutoRotate) {
        // Quy tắc 1: Xoay chuẩn 10°/giây quanh trục Y (0.174 rad/s) với delta time
        mathSphere.rotation.y += dt * 0.174;
        physicsSphere.rotation.y += dt * 0.174;
        chemSphere.rotation.y += dt * 0.174;
      }

      // Quy tắc 3: Mỗi hành tinh ở VỊ TRÍ CỐ ĐỊNH, không bay lung tung
      mathPlanetGroup.position.set(-5.2, 1.8, 0);
      physicsPlanetGroup.position.set(5.2, 1.8, 0);
      chemPlanetGroup.position.set(0, -2.2, 0.5);

      // Vành đai xoay nhẹ 5°/giây (0.087 rad/s)
      mathRing.rotation.z += dt * 0.087;
      physicsRing.rotation.z -= dt * 0.087;
      chemRing.rotation.z += dt * 0.087;

      // Orbiting sub-items quanh quỹ đạo đều chuẩn toán học
      icosa.position.x = Math.cos(t * 1.5) * 2.2;
      icosa.position.z = Math.sin(t * 1.5) * 2.2;
      icosa.rotation.y += dt * 0.25;

      magnetMesh.rotation.y = Math.sin(t * 1.2) * 0.4;

      eSphere.position.x = Math.cos(t * 2.0) * 1.8;
      eSphere.position.z = Math.sin(t * 2.0) * 1.8;

      // Nova Mascot ở giữa nhấp nhô nhẹ 0.1 đơn vị, 0.5 Hz theo công thức
      novaGroup.position.set(0, 0.35 + 0.1 * Math.sin(t * Math.PI), 1.5);
      novaRightArm.rotation.z = 0.3 + 0.25 * Math.sin(t * 3.0);
      antennaTip.scale.setScalar(1 + 0.15 * Math.sin(t * 2.0));

      // Sao lấp lánh nhẹ
      starMat.opacity = 0.75 + 0.15 * Math.sin(t * 1.5);

      // Quy tắc 5: Dùng LERP mượt phóng to 1.1 khi hover trong 0.3s
      planetGroups.forEach((grp) => {
        const isTarget = grp === currentHover;
        const targetScale = isTarget ? 1.1 : 1.0;
        grp.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), dt * 5.0);
      });

      // Smooth camera parallax
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, mouse.x * 1.0, dt * 3.0);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 1.8 + mouse.y * 0.5, dt * 3.0);
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };

    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('mousemove', onPointerMove);
      canvas.removeEventListener('click', onClick);
      if (container.contains(canvas)) {
        container.removeChild(canvas);
      }
      renderer.dispose();
      starGeo.dispose();
      starMat.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-[680px] md:h-[750px] overflow-hidden bg-[#0F172A] rounded-3xl border border-white/10 shadow-2xl flex flex-col justify-between p-6">
      {/* 3D WebGL Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0 z-0" data-testid="universe-3d-canvas" />

      {/* Top HUD: Cosmic Header & Planet Legend */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-4 pointer-events-none">
        <div className="pointer-events-auto bg-slate-900/85 backdrop-blur-md px-5 py-3 rounded-2xl border border-white/10 shadow-xl">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
              Vũ Trụ Tri Thức 3D Tương Tác
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <span>🌌</span> EDUVERSE UNIVERSE
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            3 Hành Tinh Tri Thức Tự Xoay 15°/s • Khám phá cùng Robot Nova
          </p>
        </div>

        {/* 3 Planet Direct Badges */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 bg-slate-900/80 backdrop-blur-md p-1.5 rounded-2xl border border-white/10 shadow-lg">
          <button
            onClick={() => {
              sound.playClick();
              onSelectRealm('math');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition border flex items-center gap-1.5 ${
              hoveredPlanet === 'math'
                ? 'bg-blue-600 text-white border-blue-400 shadow-md scale-105'
                : 'bg-slate-800/80 text-blue-300 border-blue-500/20 hover:bg-slate-800'
            }`}
          >
            <span>🪐</span>
            <span>TOÁN (Hành tinh Xanh)</span>
          </button>

          <button
            onClick={() => {
              sound.playClick();
              onSelectRealm('physics');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition border flex items-center gap-1.5 ${
              hoveredPlanet === 'physics'
                ? 'bg-orange-600 text-white border-orange-400 shadow-md scale-105'
                : 'bg-slate-800/80 text-orange-300 border-orange-500/20 hover:bg-slate-800'
            }`}
          >
            <span>🪐</span>
            <span>LÝ (Hành tinh Cam)</span>
          </button>

          <button
            onClick={() => {
              sound.playClick();
              onSelectRealm('chemistry');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition border flex items-center gap-1.5 ${
              hoveredPlanet === 'chemistry'
                ? 'bg-emerald-600 text-white border-emerald-400 shadow-md scale-105'
                : 'bg-slate-800/80 text-emerald-300 border-emerald-500/20 hover:bg-slate-800'
            }`}
          >
            <span>🪐</span>
            <span>HÓA (Hành tinh Lục)</span>
          </button>
        </div>
      </div>

      {/* Floating Planet Cards Info Overlays (Top Left / Right / Bottom) */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-3 pointer-events-none my-auto">
        {/* TOAN */}
        <div
          onClick={() => {
            sound.playWhoosh();
            onSelectRealm('math');
          }}
          className={`pointer-events-auto p-3.5 rounded-2xl backdrop-blur-md border transition-all cursor-pointer flex flex-col justify-between max-w-xs ${
            hoveredPlanet === 'math'
              ? 'bg-blue-950/80 border-blue-400 shadow-xl shadow-blue-500/20 scale-105'
              : 'bg-slate-900/60 border-white/10 hover:border-blue-400/50'
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">🪐</span>
            <div>
              <h3 className="font-extrabold text-sm text-blue-300">HÀNH TINH TOÁN</h3>
              <span className="text-[10px] text-slate-400">Vườn Hình Học 3D</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-300 line-clamp-2">
            • Hình học không gian • Đồ thị Parabol y = ax² • Đu quay lượng giác
          </p>
          <span className="text-[10px] font-bold text-blue-400 mt-2 flex items-center gap-1">
            Click vào hành tinh để zoom vào →
          </span>
        </div>

        {/* Center: NOVA DIALOGUE BUBBLE */}
        <div className="pointer-events-auto mx-auto max-w-sm p-4 rounded-3xl bg-slate-900/90 border border-cyan-400/50 shadow-2xl backdrop-blur-xl text-center flex flex-col items-center gap-2 animate-bounce">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-[10px] font-black uppercase text-cyan-300 tracking-wider">
              🤖 NOVA — AI MASCOT DẪN ĐƯỜNG
            </span>
          </div>
          <p className="text-xs font-bold text-white leading-relaxed">
            "{novaSpeech}"
          </p>
        </div>

        {/* LY */}
        <div
          onClick={() => {
            sound.playWhoosh();
            onSelectRealm('physics');
          }}
          className={`pointer-events-auto p-3.5 rounded-2xl backdrop-blur-md border transition-all cursor-pointer flex flex-col justify-between max-w-xs ml-auto ${
            hoveredPlanet === 'physics'
              ? 'bg-orange-950/80 border-orange-400 shadow-xl shadow-orange-500/20 scale-105'
              : 'bg-slate-900/60 border-white/10 hover:border-orange-400/50'
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xl">🪐</span>
            <div>
              <h3 className="font-extrabold text-sm text-orange-300">HÀNH TINH LÝ</h3>
              <span className="text-[10px] text-slate-400">Sân Chơi Vật Lý 3D</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-300 line-clamp-2">
            • Xích đu con lắc • Lò xo dao động x = Acos(ωt + φ) • Từ trường nam châm
          </p>
          <span className="text-[10px] font-bold text-orange-400 mt-2 flex items-center gap-1">
            Click vào hành tinh để zoom vào →
          </span>
        </div>
      </div>

      {/* Bottom Action Bar with BIG GOLDEN BUTTON [🚀 BẮT ĐẦU HÀNH TRÌNH] */}
      <div className="relative z-10 flex flex-col sm:flex-row items-center justify-between gap-4 pointer-events-none">
        {/* HOA Quick Badge on Bottom Left */}
        <div
          onClick={() => {
            sound.playWhoosh();
            onSelectRealm('chemistry');
          }}
          className={`pointer-events-auto p-3 rounded-2xl backdrop-blur-md border transition-all cursor-pointer flex items-center gap-3 ${
            hoveredPlanet === 'chemistry'
              ? 'bg-emerald-950/80 border-emerald-400 shadow-xl shadow-emerald-500/20 scale-105'
              : 'bg-slate-900/70 border-white/10 hover:border-emerald-400/50'
          }`}
        >
          <span className="text-2xl">🪐</span>
          <div>
            <h3 className="font-extrabold text-xs text-emerald-300">HÀNH TINH HÓA HỌC</h3>
            <span className="text-[10px] text-slate-300">Xưởng Phép Thuật: Nguyên tử • Phản ứng • Hữu cơ</span>
          </div>
        </div>

        {/* Center: BIG GOLDEN BUTTON */}
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            onClick={() => {
              sound.playSuccess();
              onSelectRealm('chemistry');
            }}
            className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-slate-950 text-sm font-black tracking-wide shadow-[0_0_30px_rgba(245,158,11,0.5)] hover:shadow-[0_0_40px_rgba(245,158,11,0.7)] hover:scale-105 active:scale-95 transition-all flex items-center gap-2.5"
          >
            <Rocket className="w-4 h-4 text-slate-950 animate-bounce" />
            <span>🚀 BẮT ĐẦU HÀNH TRÌNH</span>
          </button>

          {onOpenMissions && (
            <button
              onClick={() => {
                sound.playClick();
                onOpenMissions();
              }}
              className="px-4 py-3.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-amber-300 text-xs font-bold border border-amber-500/30 backdrop-blur-md transition active:scale-95 flex items-center gap-1.5"
            >
              <span>⭐ Nhiệm vụ (10)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
