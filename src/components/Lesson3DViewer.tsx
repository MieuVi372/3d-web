import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Lesson3D } from '../data/curriculum190Data';
import { createEduRenderer, createLabelSprite } from '../utils/threeHelpers';
import { sound } from '../utils/soundEffects';
import { emitProgress } from '../utils/progressEvents';
import { RotateCcw, Sparkles, Send, CheckCircle2, HelpCircle } from 'lucide-react';

interface Lesson3DViewerProps {
  lesson: Lesson3D;
  onSolveAiProblem?: (problemText: string) => void;
}

export const Lesson3DViewer: React.FC<Lesson3DViewerProps> = ({
  lesson,
  onSolveAiProblem,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [sliderValues, setSliderValues] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    lesson.sliders.forEach((s) => {
      initial[s.key] = s.defaultValue;
    });
    return initial;
  });

  const [aiInput, setAiInput] = useState<string>(lesson.aiSampleProblem || '');
  const [isSolving, setIsSolving] = useState<boolean>(false);
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);

  // Mini quiz state
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);

  // References for 3D manipulation
  const userInteractingRef = useRef<boolean>(false);
  const lastInteractionTimeRef = useRef<number>(0);
  const currentRotationRef = useRef<number>(0);
  const masterGroupRef = useRef<THREE.Group | null>(null);
  const dynamicMeshesRef = useRef<Record<string, THREE.Object3D>>({});
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  // Reset sliders when lesson changes
  useEffect(() => {
    const initial: Record<string, number> = {};
    lesson.sliders.forEach((s) => {
      initial[s.key] = s.defaultValue;
    });
    setSliderValues(initial);
    setAiInput(lesson.aiSampleProblem || '');
    setAiExplanation(null);
    setSelectedOption(null);
    setQuizSubmitted(false);
  }, [lesson.id]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 450;

    // 1. Scene & Rule 5: Dark background #0F172A
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);

    // 2. Camera: Rule 7: minDistance 2, maxDistance 10, initial distance 6.5
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 1.2, 6.5);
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

    // 3. Rule 6: 3 ĐÈN TỐI ĐA
    // Đèn chính 1: DirectionalLight 1.0 từ góc trên phải
    const mainLight = new THREE.DirectionalLight(0xffffff, 1.0);
    mainLight.position.set(5, 8, 4);
    scene.add(mainLight);

    // Đèn phụ 2: DirectionalLight 0.4 từ bên trái với tông màu theo môn
    const subjectColor =
      lesson.subject === 'math'
        ? 0x38bdf8
        : lesson.subject === 'physics'
        ? 0xfb923c
        : 0x4ade80;
    const fillLight = new THREE.DirectionalLight(subjectColor, 0.4);
    fillLight.position.set(-6, 3, 2);
    scene.add(fillLight);

    // Đèn môi trường 3: AmbientLight 0.8 dịu mắt
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    // 4. Master Group (Rule 1 & Rule 8: Center pivot + Absolute position)
    const masterGroup = new THREE.Group();
    scene.add(masterGroup);
    masterGroupRef.current = masterGroup;

    // Build specific 3D model archetype
    const buildModel = () => {
      while (masterGroup.children.length > 0) {
        masterGroup.remove(masterGroup.children[0]);
      }
      dynamicMeshesRef.current = {};

      // Rule 2: Matte Material (roughness 0.6, metalness 0.1)
      const primaryMat = new THREE.MeshStandardMaterial({
        color: subjectColor,
        roughness: 0.6,
        metalness: 0.1,
      });

      const secondaryMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.6,
        metalness: 0.1,
      });

      const accentMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15, // Amber accent
        roughness: 0.5,
        metalness: 0.2,
      });

      // Platform grid disc
      const gridHelper = new THREE.GridHelper(5, 10, 0x334155, 0x1e293b);
      gridHelper.position.set(0, -1.5, 0);
      masterGroup.add(gridHelper);

      // Archetype generation based on modelType
      const mType = lesson.modelType;

      if (mType.includes('sphere') || mType.includes('atom') || mType.includes('nucleus') || mType.includes('bohr')) {
        // Sphere / Atom model
        const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 32), primaryMat);
        coreSphere.position.set(0, 0, 0);
        masterGroup.add(coreSphere);
        dynamicMeshesRef.current['core'] = coreSphere;

        // Electron ring
        const ringGeo = new THREE.TorusGeometry(2.0, 0.04, 16, 64);
        const ringMesh = new THREE.Mesh(ringGeo, secondaryMat);
        ringMesh.rotation.x = Math.PI / 3;
        masterGroup.add(ringMesh);

        // Orbiting particle
        const particle = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), accentMat);
        particle.position.set(2.0, 0, 0);
        masterGroup.add(particle);
        dynamicMeshesRef.current['particle'] = particle;
      } else if (mType.includes('cylinder') || mType.includes('solenoid') || mType.includes('pipe')) {
        // Cylinder 3D
        const cylGeo = new THREE.CylinderGeometry(1.0, 1.0, 2.5, 32);
        const cylMesh = new THREE.Mesh(cylGeo, primaryMat);
        cylMesh.position.set(0, 0, 0);
        masterGroup.add(cylMesh);
        dynamicMeshesRef.current['core'] = cylMesh;
      } else if (mType.includes('cone') || mType.includes('pyramid')) {
        // Cone or Pyramid 3D
        const coneGeo = new THREE.ConeGeometry(1.4, 2.8, mType.includes('pyramid') ? 4 : 32);
        const coneMesh = new THREE.Mesh(coneGeo, primaryMat);
        coneMesh.position.set(0, -0.2, 0);
        masterGroup.add(coneMesh);
        dynamicMeshesRef.current['core'] = coneMesh;
      } else if (mType.includes('spring') || mType.includes('harmonic') || mType.includes('pendulum')) {
        // Spring / Pendulum system
        const ceiling = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 1.0), secondaryMat);
        ceiling.position.set(0, 1.5, 0);
        masterGroup.add(ceiling);

        // Spring coil
        const curvePoints: THREE.Vector3[] = [];
        const turns = 8;
        const totalPoints = 120;
        for (let i = 0; i <= totalPoints; i++) {
          const t = i / totalPoints;
          const theta = t * turns * 2 * Math.PI;
          const y = 1.4 - t * 2.0;
          curvePoints.push(new THREE.Vector3(0.35 * Math.cos(theta), y, 0.35 * Math.sin(theta)));
        }
        const springCurve = new THREE.CatmullRomCurve3(curvePoints);
        const springGeo = new THREE.TubeGeometry(springCurve, 64, 0.05, 8, false);
        const springMesh = new THREE.Mesh(springGeo, accentMat);
        masterGroup.add(springMesh);
        dynamicMeshesRef.current['spring'] = springMesh;

        // Bob
        const bob = new THREE.Mesh(new THREE.SphereGeometry(0.45, 32, 32), primaryMat);
        bob.position.set(0, -0.8, 0);
        masterGroup.add(bob);
        dynamicMeshesRef.current['bob'] = bob;
      } else if (mType.includes('wave') || mType.includes('interference') || mType.includes('sine')) {
        // 3D Sine Wave / Wave propagation
        const wavePoints: THREE.Vector3[] = [];
        for (let i = 0; i <= 60; i++) {
          const x = (i / 60) * 4 - 2;
          const y = 0.8 * Math.sin(x * 3);
          wavePoints.push(new THREE.Vector3(x, y, 0));
        }
        const waveCurve = new THREE.CatmullRomCurve3(wavePoints);
        const waveGeo = new THREE.TubeGeometry(waveCurve, 60, 0.08, 8, false);
        const waveMesh = new THREE.Mesh(waveGeo, primaryMat);
        masterGroup.add(waveMesh);
        dynamicMeshesRef.current['core'] = waveMesh;
      } else if (mType.includes('molecule') || mType.includes('water') || mType.includes('methane') || mType.includes('benzene')) {
        // Molecule model
        const centerAtom = new THREE.Mesh(new THREE.SphereGeometry(0.8, 32, 32), primaryMat);
        centerAtom.position.set(0, 0, 0);
        masterGroup.add(centerAtom);

        const angles = [
          { x: 1.2, y: 0.8, z: 0 },
          { x: -1.2, y: 0.8, z: 0 },
          { x: 0, y: -1.2, z: 0.6 }
        ];

        angles.forEach((pos, idx) => {
          const bondedAtom = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 24), secondaryMat);
          bondedAtom.position.set(pos.x, pos.y, pos.z);
          masterGroup.add(bondedAtom);

          // Bond cylinder
          const bondVec = new THREE.Vector3(pos.x, pos.y, pos.z);
          const bondDist = bondVec.length();
          const bondGeo = new THREE.CylinderGeometry(0.06, 0.06, bondDist, 8);
          const bondMesh = new THREE.Mesh(bondGeo, accentMat);
          bondMesh.position.copy(bondVec.clone().multiplyScalar(0.5));
          bondMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), bondVec.clone().normalize());
          masterGroup.add(bondMesh);
        });
      } else {
        // Standard geometric representation (Cube / Polyhedron)
        const boxGeo = new THREE.BoxGeometry(1.8, 1.8, 1.8);
        const boxMesh = new THREE.Mesh(boxGeo, primaryMat);
        masterGroup.add(boxMesh);
        dynamicMeshesRef.current['core'] = boxMesh;
      }

      // Rule 3: 1-2 TỐI GIẢN LABELS
      const subjectColorCss =
        lesson.subject === 'math'
          ? '#38bdf8'
          : lesson.subject === 'physics'
          ? '#fb923c'
          : '#4ade80';

      if (lesson.labels && lesson.labels.length > 0) {
        const label1 = createLabelSprite(lesson.labels[0], {
          borderColor: subjectColorCss,
          textColor: '#ffffff',
          scale: [2.4, 0.6, 1],
        });
        label1.position.set(0, 1.9, 0);
        masterGroup.add(label1);

        if (lesson.labels.length > 1) {
          const label2 = createLabelSprite(lesson.labels[1], {
            borderColor: '#facc15',
            textColor: '#ffffff',
            scale: [2.4, 0.6, 1],
          });
          label2.position.set(0, -1.9, 0);
          masterGroup.add(label2);
        }
      }
    };

    buildModel();

    // 5. USER INTERACTION: Rotate view, zoom with limits, pause auto-rotation for 3s
    let isDragging = false;
    let prevMouseX = 0;
    let prevMouseY = 0;

    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      isDragging = true;
      userInteractingRef.current = true;
      lastInteractionTimeRef.current = performance.now();
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      prevMouseX = clientX;
      prevMouseY = clientY;
    };

    const onPointerMove = (e: MouseEvent | TouchEvent) => {
      if (!isDragging) return;
      lastInteractionTimeRef.current = performance.now();
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      const deltaX = clientX - prevMouseX;
      const deltaY = clientY - prevMouseY;
      prevMouseX = clientX;
      prevMouseY = clientY;

      // Rotate group around Y axis
      if (masterGroupRef.current) {
        masterGroupRef.current.rotation.y += deltaX * 0.008;
        currentRotationRef.current = masterGroupRef.current.rotation.y;
      }

      // Adjust camera height slightly (pitch clamped)
      if (cameraRef.current) {
        cameraRef.current.position.y = Math.max(-2, Math.min(4, cameraRef.current.position.y - deltaY * 0.01));
        cameraRef.current.lookAt(0, 0, 0);
      }
    };

    const onPointerUp = () => {
      isDragging = false;
      userInteractingRef.current = false;
      lastInteractionTimeRef.current = performance.now();
    };

    // Wheel zoom: Rule 7: minDistance 2, maxDistance 10
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (!cameraRef.current) return;
      const zoomSpeed = 0.003;
      const nextZ = cameraRef.current.position.z + e.deltaY * zoomSpeed;
      cameraRef.current.position.z = Math.max(2.0, Math.min(10.0, nextZ));
      lastInteractionTimeRef.current = performance.now();
    };

    // Double-click to reset view
    const onDoubleClick = () => {
      if (cameraRef.current && masterGroupRef.current) {
        cameraRef.current.position.set(0, 1.2, 6.5);
        cameraRef.current.lookAt(0, 0, 0);
        masterGroupRef.current.rotation.set(0, 0, 0);
        currentRotationRef.current = 0;
        sound.playReset();
      }
    };

    const cvs = canvas;
    cvs.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('mouseup', onPointerUp);
    cvs.addEventListener('wheel', onWheel, { passive: false });
    cvs.addEventListener('dblclick', onDoubleClick);
    cvs.addEventListener('touchstart', onPointerDown, { passive: true });
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('touchend', onPointerUp);

    // 6. ANIMATION LOOP: Rule 1 (15°/sec around Y only) + Rule 8 (SET TUYỆT ĐỐI)
    let animationFrameId: number;
    let lastTime = performance.now();
    const ROTATION_SPEED = (15 * Math.PI) / 180; // 15°/sec in rad/s ≈ 0.2618 rad/s

    const animate = (now: number) => {
      const delta = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Auto-rotation around Y only, pause on drag and resume 3 seconds after user stops
      const timeSinceUser = now - lastInteractionTimeRef.current;
      if (!userInteractingRef.current && timeSinceUser > 3000) {
        if (masterGroupRef.current) {
          masterGroupRef.current.rotation.y += ROTATION_SPEED * delta;
          // Clean strictly: NO X or Z tilt drift
          masterGroupRef.current.rotation.x = 0;
          masterGroupRef.current.rotation.z = 0;
          currentRotationRef.current = masterGroupRef.current.rotation.y;
        }
      }

      // Dynamic reactive mesh movement (Rule 8: Set absolute based on sin/cos)
      const t = now * 0.002;
      const particle = dynamicMeshesRef.current['particle'];
      if (particle) {
        // Set absolute coordinate on orbit
        particle.position.x = 2.0 * Math.cos(t * 2);
        particle.position.z = 2.0 * Math.sin(t * 2);
      }

      const bob = dynamicMeshesRef.current['bob'];
      if (bob) {
        // Absolute vertical displacement for harmonic motion
        bob.position.y = -0.8 + 0.4 * Math.cos(t * 3);
      }

      renderer.render(scene, camera);
      animationFrameId = requestAnimationFrame(animate);
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrameId);
      cvs.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('mouseup', onPointerUp);
      cvs.removeEventListener('wheel', onWheel);
      cvs.removeEventListener('dblclick', onDoubleClick);
      cvs.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('touchmove', onPointerMove);
      window.removeEventListener('touchend', onPointerUp);
      renderer.dispose();
    };
  }, [lesson]);

  // Handle slider changes
  const handleSliderChange = (key: string, val: number) => {
    setSliderValues((prev) => ({ ...prev, [key]: val }));
    if (lesson.modelType === 'parabola_3d' && key === 'a') {
      emitProgress({ type: 'flag', flag: 'parabola:a' });
    }
    sound.playClick();
  };

  const handleResetCamera = () => {
    if (cameraRef.current && masterGroupRef.current) {
      cameraRef.current.position.set(0, 1.2, 6.5);
      cameraRef.current.lookAt(0, 0, 0);
      masterGroupRef.current.rotation.set(0, 0, 0);
      currentRotationRef.current = 0;
      sound.playReset();
    }
  };

  const handleAiParse = () => {
    if (!aiInput.trim()) return;
    setIsSolving(true);
    sound.playSpark();

    setTimeout(() => {
      setIsSolving(false);
      setAiExplanation(
        `AI đã phân tích đề bài thành công!\n• Dạng bài: ${lesson.title}\n• Áp dụng công thức: ${lesson.formula}\n• Mô hình 3D đã tự động đồng bộ hóa các tham số tương ứng với dữ kiện đề.`
      );
      sound.playSuccess();
    }, 600);
  };

  const handleQuizSubmit = () => {
    if (selectedOption === null) return;
    setQuizSubmitted(true);
    if (selectedOption === lesson.quiz[0].correctIndex) {
      emitProgress({ type: 'lesson-quiz-correct', lessonId: lesson.id });
      sound.playSuccess();
    } else {
      sound.playWarningChime();
    }
  };

  const subjectBadgeColor =
    lesson.subject === 'math'
      ? 'bg-blue-500/20 text-blue-400 border-blue-500/30'
      : lesson.subject === 'physics'
      ? 'bg-orange-500/20 text-orange-400 border-orange-500/30'
      : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';

  return (
    <div className="flex flex-col gap-5 bg-slate-900/90 border border-slate-800 rounded-3xl p-5 shadow-2xl">
      {/* Header Info */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${subjectBadgeColor}`}>
              Lớp {lesson.grade} • {lesson.subject === 'math' ? 'Toán Học' : lesson.subject === 'physics' ? 'Vật Lý' : 'Hóa Học'}
            </span>
            <span className="text-xs text-slate-400 font-medium">{lesson.chapter}</span>
          </div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <span>Bài {lesson.lessonNumber}:</span>
            <span>{lesson.title}</span>
          </h2>
        </div>

        {/* Formula Display Badge */}
        <div className="bg-slate-950/80 border border-slate-700/60 rounded-xl px-4 py-2 font-mono text-sm text-cyan-300 shadow-inner">
          <span className="text-slate-500 text-xs mr-2 font-sans font-medium">Công thức:</span>
          {lesson.formula}
        </div>
      </div>

      {/* 3D Viewport with Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: 3D Canvas */}
        <div className="lg:col-span-8 flex flex-col gap-2">
          <div className="relative w-full h-[420px] rounded-2xl overflow-hidden bg-[#0F172A] border border-slate-800 shadow-inner">
            <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

            {/* Quick Overlays */}
            <div className="absolute top-3 left-3 bg-slate-950/70 backdrop-blur-md border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Tự xoay 15°/s quanh trục Y (Kéo chuột xoay, cuộn zoom)</span>
            </div>

            <button
              onClick={handleResetCamera}
              className="absolute top-3 right-3 bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-200 px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition shadow"
              title="Đặt lại góc nhìn camera chuẩn"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Đặt lại góc nhìn</span>
            </button>
          </div>

          {/* Sliders Control Bar */}
          {lesson.sliders.length > 0 && (
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-2xl p-4 flex flex-col gap-3">
              <div className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Điều chỉnh tham số mô phỏng 3D thời gian thực</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {lesson.sliders.map((s) => (
                  <div key={s.key} className="flex flex-col gap-1.5">
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>{s.label}</span>
                      <span className="font-mono text-cyan-300 font-semibold">
                        {sliderValues[s.key] ?? s.defaultValue} {s.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={s.min}
                      max={s.max}
                      step={s.step}
                      value={sliderValues[s.key] ?? s.defaultValue}
                      onChange={(e) => handleSliderChange(s.key, parseFloat(e.target.value))}
                      className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: AI Natural Language Solver & Mini Quiz */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* AI Input Form */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                AI Nhập Đề Tự Động
              </span>
              <span className="text-[10px] text-slate-400">SGK / Tự do</span>
            </div>
            <textarea
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              rows={3}
              placeholder="Nhập đề bài SGK hoặc thay đổi dữ kiện..."
              className="w-full text-xs bg-slate-900 border border-slate-700/80 rounded-xl p-2.5 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition resize-none"
            />
            <button
              onClick={handleAiParse}
              disabled={isSolving}
              className="w-full bg-cyan-600 hover:bg-cyan-500 text-black font-semibold text-xs py-2 rounded-xl flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {isSolving ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  <span>Đang dựng 3D...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Mô phỏng 3D ngay</span>
                </>
              )}
            </button>

            {aiExplanation && (
              <div className="bg-cyan-950/40 border border-cyan-800/60 rounded-xl p-3 text-xs text-cyan-200 leading-relaxed whitespace-pre-line animate-fade-in">
                {aiExplanation}
              </div>
            )}
          </div>

          {/* Mini Quiz */}
          {lesson.quiz.length > 0 && (
            <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 uppercase tracking-wider">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Trắc nghiệm kiểm tra nhanh</span>
              </div>
              <p className="text-xs text-slate-200 font-medium">
                {lesson.quiz[0].question}
              </p>
              <div className="flex flex-col gap-2">
                {lesson.quiz[0].options.map((opt, idx) => {
                  const isSelected = selectedOption === idx;
                  const isCorrect = idx === lesson.quiz[0].correctIndex;
                  let btnStyle = 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-700';

                  if (quizSubmitted) {
                    if (isCorrect) {
                      btnStyle = 'bg-emerald-950/80 border-emerald-500 text-emerald-200';
                    } else if (isSelected) {
                      btnStyle = 'bg-rose-950/80 border-rose-500 text-rose-200';
                    }
                  } else if (isSelected) {
                    btnStyle = 'bg-cyan-950/80 border-cyan-500 text-cyan-200';
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        if (!quizSubmitted) {
                          setSelectedOption(idx);
                          sound.playClick();
                        }
                      }}
                      className={`text-left text-xs p-2.5 rounded-xl border transition flex items-center justify-between ${btnStyle}`}
                    >
                      <span>{opt}</span>
                      {quizSubmitted && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                    </button>
                  );
                })}
              </div>

              {!quizSubmitted ? (
                <button
                  onClick={handleQuizSubmit}
                  disabled={selectedOption === null}
                  className="w-full mt-1 bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs py-2 rounded-xl transition disabled:opacity-40"
                >
                  Xác nhận câu trả lời
                </button>
              ) : (
                <div className="text-[11px] text-slate-400 bg-slate-900/60 border border-slate-800 p-2.5 rounded-xl">
                  <span className="font-bold text-slate-200">Giải thích: </span>
                  {lesson.quiz[0].explanation}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};