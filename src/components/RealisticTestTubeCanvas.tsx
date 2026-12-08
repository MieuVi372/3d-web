import React, { useEffect, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  LIQUID_LAYER_SPEC,
  buildTestTubeLatheProfile,
  computeMeniscusSurfaceY,
  darkenHexColor,
  getPrecipitateStageProfile,
  getBubbleStageProfile,
  getGlowStageProfile,
} from '../utils/testTubePhysics';
import { isBoiling } from '../utils/labPhysics';
import { createBench } from './lab3d/createBench';
import { createLamp } from './lab3d/createLamp';
import { createBottle, HoverPreview, PourCommand } from './lab3d/createBottle';
import { createStirRod } from './lab3d/createStirRod';
import { createGraduationOverlay, createLabFxPool } from './lab3d/labFx';

export interface RealisticTestTubeProps {
  fillLevel: number; // 0..1
  liquidColorHex: number;
  isClearLiquid?: boolean;
  colorLerpSec?: number; // Custom liquid color transition duration (default 0.5s, 5.0s for Fe+CuSO4)
  pourColorHex?: number | null;
  isPouring?: boolean;
  pour?: PourCommand | null;
  hoverReagent?: HoverPreview | null;
  dragOver?: boolean;
  shakeNonce?: number; // Incrementing triggers 1s shake animation
  stirNonce?: number; // Incrementing triggers glass stir rod animation
  temperatureC?: number; // Real-time temperature slider (15..100°C)
  isHeating?: boolean;
  lampOn?: boolean;
  isGlowing?: boolean; // Chemiluminescence pulsing point light + emissive
  glowColorHex?: number | null; // Optional custom glow color (e.g. #22C55E green for P+O2)
  glowPulseHz?: number; // Custom glow pulse frequency in Hz (e.g. 2Hz for P+O2)
  hasBubbles?: boolean;
  bubbleColorHex?: number;
  hasPrecipitate?: boolean;
  precipitateColorHex?: number;
  hasFumes?: boolean;
  fumeColorHex?: number;
  fumeDirection?: 'up' | 'down'; // White rises ('up'), heavy Cl2/NO2 sinks ('down')
  solidColorHex?: number | null;
  solidDissolve?: boolean; // Shrinks solid chunk scale 1.0 -> 0.3 over 10s
  solidCoatColorHex?: number | null; // Coats solid chunk with new metal color over 5s
  // Titration dropper
  dropNonce?: number;
  dropColorHex?: number;
  showDropper?: boolean;
  // Stopper + pressure pop
  isStoppered?: boolean;
  pressureAtm?: number;
  stopperPopNonce?: number;
  autoRotate?: boolean;
  onTubeClick?: () => void;
  onPourImpact?: (nonce: number) => void;
  onPick?: (part: 'tube' | 'lamp' | 'stopper') => void;
  onRegisterCapture?: (captureFn: () => string | null) => void;
}

const isSoftwareGlEnv = (): boolean => {
  if (typeof document === 'undefined') return true;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
};

function buildPolarMeniscusGeometry(radius: number, radialSegs = 14, angularSegs = 48): THREE.BufferGeometry {
  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  vertices.push(0, 0, 0);
  uvs.push(0.5, 0.5);

  for (let r = 1; r <= radialSegs; r++) {
    const rad = (r / radialSegs) * radius;
    for (let a = 0; a < angularSegs; a++) {
      const theta = (a / angularSegs) * Math.PI * 2;
      const x = Math.cos(theta) * rad;
      const z = Math.sin(theta) * rad;
      vertices.push(x, 0, z);
      uvs.push(0.5 + (x / radius) * 0.5, 0.5 + (z / radius) * 0.5);
    }
  }

  for (let a = 0; a < angularSegs; a++) {
    const next = (a + 1) % angularSegs;
    indices.push(0, 1 + next, 1 + a);
  }

  for (let r = 1; r < radialSegs; r++) {
    const ringStart = 1 + (r - 1) * angularSegs;
    const nextRingStart = 1 + r * angularSegs;
    for (let a = 0; a < angularSegs; a++) {
      const next = (a + 1) % angularSegs;
      const a0 = ringStart + a;
      const a1 = ringStart + next;
      const b0 = nextRingStart + a;
      const b1 = nextRingStart + next;
      indices.push(a0, a1, b1);
      indices.push(a0, b1, b0);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

export const RealisticTestTubeCanvas: React.FC<RealisticTestTubeProps> = (props) => {
  const mountRef = useRef<HTMLDivElement>(null);

  const stateRef = useRef({
    fillLevel: props.fillLevel,
    liquidColorHex: props.liquidColorHex,
    isClearLiquid: Boolean(props.isClearLiquid),
    colorLerpSec: props.colorLerpSec ?? 0.5,
    pourColorHex: props.pourColorHex ?? props.liquidColorHex,
    isPouring: Boolean(props.isPouring),
    hoverReagent: props.hoverReagent ?? null,
    dragOver: Boolean(props.dragOver),
    temperatureC: props.temperatureC ?? 25,
    isHeating: Boolean(props.isHeating),
    lampOn: Boolean(props.lampOn),
    isGlowing: Boolean(props.isGlowing),
    glowColorHex: props.glowColorHex ?? null,
    glowPulseHz: props.glowPulseHz ?? 1.0,
    hasBubbles: Boolean(props.hasBubbles),
    bubbleColorHex: props.bubbleColorHex ?? 0xffffff,
    hasPrecipitate: Boolean(props.hasPrecipitate),
    precipitateColorHex: props.precipitateColorHex ?? 0x38bdf8,
    hasFumes: Boolean(props.hasFumes),
    fumeColorHex: props.fumeColorHex ?? 0xb45309,
    fumeDirection: props.fumeDirection ?? 'up',
    solidColorHex: props.solidColorHex ?? null,
    solidDissolve: Boolean(props.solidDissolve),
    solidCoatColorHex: props.solidCoatColorHex ?? null,
    dropColorHex: props.dropColorHex ?? 0xdb2777,
    showDropper: Boolean(props.showDropper),
    isStoppered: Boolean(props.isStoppered),
    pressureAtm: props.pressureAtm ?? 1.0,
    autoRotate: props.autoRotate ?? true,
  });

  const shakeTimerRef = useRef<number>(0);
  const pourRippleRef = useRef<number>(0);
  const prevReactionSigRef = useRef<string>('');
  const prevShakeNonceRef = useRef<number>(props.shakeNonce ?? 0);
  const prevStirNonceRef = useRef<number>(props.stirNonce ?? 0);
  const prevPourNonceRef = useRef<number>(props.pour?.nonce ?? 0);
  const activePourNonceRef = useRef<number>(0);
  const pendingPourRef = useRef<PourCommand | null>(null);
  const pendingStirRef = useRef<boolean>(false);
  const pendingPopSparksRef = useRef<boolean>(false);
  const prevDropNonceRef = useRef<number>(props.dropNonce ?? 0);
  const prevPopNonceRef = useRef<number>(props.stopperPopNonce ?? 0);

  // Active falling titration droplet state
  const dropAnimRef = useRef({ active: false, y: 1.42, vy: 0 });
  // Active stopper pop trajectory state
  const stopperPopAnimRef = useRef({
    flying: false,
    y: 1.18,
    x: 0,
    vy: 0,
    vx: 0,
    rotZ: 0,
    timer: 0,
    burstPuff: 0,
  });

  const onTubeClickRef = useRef(props.onTubeClick);
  const onPourImpactRef = useRef(props.onPourImpact);
  const onPickRef = useRef(props.onPick);
  const onRegisterCaptureRef = useRef(props.onRegisterCapture);

  useLayoutEffect(() => {
    onTubeClickRef.current = props.onTubeClick;
    onPourImpactRef.current = props.onPourImpact;
    onPickRef.current = props.onPick;
    onRegisterCaptureRef.current = props.onRegisterCapture;

    stateRef.current = {
      fillLevel: props.fillLevel,
      liquidColorHex: props.liquidColorHex,
      isClearLiquid: Boolean(props.isClearLiquid),
      colorLerpSec: props.colorLerpSec ?? 0.5,
      pourColorHex: props.pourColorHex ?? props.liquidColorHex,
      isPouring: Boolean(props.isPouring),
      hoverReagent: props.hoverReagent ?? null,
      dragOver: Boolean(props.dragOver),
      temperatureC: props.temperatureC ?? 25,
      isHeating: Boolean(props.isHeating),
      lampOn: Boolean(props.lampOn),
      isGlowing: Boolean(props.isGlowing),
      glowColorHex: props.glowColorHex ?? null,
      glowPulseHz: props.glowPulseHz ?? 1.0,
      hasBubbles: Boolean(props.hasBubbles),
      bubbleColorHex: props.bubbleColorHex ?? 0xffffff,
      hasPrecipitate: Boolean(props.hasPrecipitate),
      precipitateColorHex: props.precipitateColorHex ?? 0x38bdf8,
      hasFumes: Boolean(props.hasFumes),
      fumeColorHex: props.fumeColorHex ?? 0xb45309,
      fumeDirection: props.fumeDirection ?? 'up',
      solidColorHex: props.solidColorHex ?? null,
      solidDissolve: Boolean(props.solidDissolve),
      solidCoatColorHex: props.solidCoatColorHex ?? null,
      dropColorHex: props.dropColorHex ?? 0xdb2777,
      showDropper: Boolean(props.showDropper),
      isStoppered: Boolean(props.isStoppered),
      pressureAtm: props.pressureAtm ?? 1.0,
      autoRotate: props.autoRotate ?? true,
    };

    if (props.isPouring) {
      pourRippleRef.current = 1.0;
    }
  });

  useEffect(() => {
    const nonce = props.shakeNonce ?? 0;
    if (nonce !== prevShakeNonceRef.current) {
      prevShakeNonceRef.current = nonce;
      shakeTimerRef.current = 1.0;
    }
  }, [props.shakeNonce]);

  useEffect(() => {
    const nonce = props.stirNonce ?? 0;
    if (nonce !== prevStirNonceRef.current) {
      prevStirNonceRef.current = nonce;
      pendingStirRef.current = true;
    }
  }, [props.stirNonce]);

  useEffect(() => {
    const cmd = props.pour;
    if (cmd && cmd.nonce !== prevPourNonceRef.current) {
      prevPourNonceRef.current = cmd.nonce;
      pendingPourRef.current = cmd;
    }
  }, [props.pour]);

  useEffect(() => {
    const nonce = props.dropNonce ?? 0;
    if (nonce !== prevDropNonceRef.current) {
      prevDropNonceRef.current = nonce;
      dropAnimRef.current = { active: true, y: 1.42, vy: -0.35 };
    }
  }, [props.dropNonce]);

  useEffect(() => {
    const nonce = props.stopperPopNonce ?? 0;
    if (nonce !== prevPopNonceRef.current) {
      prevPopNonceRef.current = nonce;
      stopperPopAnimRef.current = {
        flying: true,
        y: 1.18,
        x: 0,
        vy: 3.1,
        vx: 0.42,
        rotZ: 0,
        timer: 1.6,
        burstPuff: 1.0,
      };
      shakeTimerRef.current = 0.55;
      pendingPopSparksRef.current = true;
    }
  }, [props.stopperPopNonce]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = isSoftwareGlEnv();
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
    const reducedMotion =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const width = container.clientWidth || 560;
    const height = container.clientHeight || 500;

    // 1. Scene & Strict #0F172A Dark Backdrop
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(LIQUID_LAYER_SPEC.backgroundHex);

    // 2. Single Camera (360° orbit, zoom strictly clamped 1.6 - 10.0, pan disabled — ≥70vh hero framing)
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.05, 60);
    let camYaw = 0.25;
    let camPitch = 0.2;
    let camDist = 2.52;
    const targetLookAt = new THREE.Vector3(0, 0.16, 0);

    const updateCameraPos = () => {
      camera.position.set(
        targetLookAt.x + camDist * Math.sin(camYaw) * Math.cos(camPitch),
        targetLookAt.y + camDist * Math.sin(camPitch),
        targetLookAt.z + camDist * Math.cos(camYaw) * Math.cos(camPitch)
      );
      camera.lookAt(targetLookAt);
    };
    updateCameraPos();

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 4. Studio Environment Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.48;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 5. Subtle Bloom (GPU only)
    let composer: EffectComposer | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.16,
        0.35,
        0.9
      );
      composer.addPass(bloomPass);
    }

    // 6. Lighting — Total intensity STRICTLY <= 2.0 (0.25 + 0.85 + 0.30 + 0.30 = 1.70 base, + <=0.28 glow <= 1.98)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.25);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.85);
    keyLight.position.set(3, 5, 2.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.3);
    fillLight.position.set(-3, 2, 1);
    scene.add(fillLight);

    const rimLight = new THREE.PointLight(0x7dd3fc, 0.3, 10);
    rimLight.position.set(0, 0.4, -2);
    scene.add(rimLight);

    // Chemiluminescence internal point light (0 when off, pulses up to 0.28 when glowing)
    const glowLight = new THREE.PointLight(stateRef.current.liquidColorHex, 0, 3.5);
    glowLight.position.set(0, -0.2, 0.2);
    scene.add(glowLight);

    // -----------------------------------------------------------------------
    // ROOT GROUP & CAUSTIC FLOOR
    // -----------------------------------------------------------------------
    const masterGroup = new THREE.Group();
    scene.add(masterGroup);

    const causticUniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(stateRef.current.liquidColorHex) },
      uFill: { value: stateRef.current.fillLevel },
      uHeat: { value: 0 },
      uGlow: { value: 0 },
    };
    const causticMat = new THREE.ShaderMaterial({
      uniforms: causticUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform vec3 uColor;
        uniform float uFill;
        uniform float uHeat;
        uniform float uGlow;
        void main() {
          float r = length(vUv);
          if (r > 1.0) discard;
          float focal = exp(-r * r * 14.0) * (0.42 + uGlow * 0.35);
          float ring = exp(-pow((r - 0.34) * 9.0, 2.0)) * (0.35 + uGlow * 0.25);
          float ripple = 0.9 + 0.1 * sin(r * 22.0 - uTime * 2.5);
          float alpha = (focal + ring) * ripple * smoothstep(1.0, 0.45, r);
          alpha *= mix(0.28, 0.78, clamp(uFill * 1.4, 0.0, 1.0));
          vec3 col = mix(vec3(0.75, 0.92, 1.0), uColor, clamp(uFill * 1.25, 0.0, 0.92));
          col = mix(col, vec3(1.0, 0.42, 0.10), uHeat * 0.6);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const causticDisc = new THREE.Mesh(new THREE.CircleGeometry(0.45, 48), causticMat);
    causticDisc.rotation.x = -Math.PI / 2;
    causticDisc.position.set(0, -0.61, 0);
    masterGroup.add(causticDisc);

    // -----------------------------------------------------------------------
    // TEST TUBE GROUP (0..1.2 spans -0.58..+0.62)
    // -----------------------------------------------------------------------
    const testTubeGroup = new THREE.Group();
    testTubeGroup.name = 'testTube';
    testTubeGroup.position.set(0, -0.58, 0);
    masterGroup.add(testTubeGroup);

    // Procedural textures for borosilicate micro-scratches, liquid vertical depth gradient, and wispy sprite steam
    const microScratchCanvas = document.createElement('canvas');
    microScratchCanvas.width = 128;
    microScratchCanvas.height = 128;
    const msCtx = microScratchCanvas.getContext('2d');
    if (msCtx) {
      msCtx.fillStyle = '#808080';
      msCtx.fillRect(0, 0, 128, 128);
      msCtx.strokeStyle = 'rgba(255,255,255,0.18)';
      msCtx.lineWidth = 0.6;
      for (let i = 0; i < 42; i++) {
        const y0 = Math.random() * 128;
        msCtx.beginPath();
        msCtx.moveTo(Math.random() * 128, y0);
        msCtx.lineTo(Math.random() * 128, y0 + (Math.random() - 0.5) * 6);
        msCtx.stroke();
      }
    }
    const microScratchTex = new THREE.CanvasTexture(microScratchCanvas);
    microScratchTex.wrapS = THREE.RepeatWrapping;
    microScratchTex.wrapT = THREE.RepeatWrapping;

    const gradCanvas = document.createElement('canvas');
    gradCanvas.width = 64;
    gradCanvas.height = 128;
    const grCtx = gradCanvas.getContext('2d');
    if (grCtx) {
      const grad = grCtx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0.0, '#ffffff');
      grad.addColorStop(0.6, '#d6dee8');
      grad.addColorStop(1.0, '#9aa8ba');
      grCtx.fillStyle = grad;
      grCtx.fillRect(0, 0, 64, 128);
      // Soft swirl veins visible during mixing
      grCtx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      grCtx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        grCtx.beginPath();
        const x0 = (i / 6) * 64;
        grCtx.moveTo(x0, 0);
        grCtx.bezierCurveTo(x0 + 18, 42, x0 - 16, 86, x0 + 8, 128);
        grCtx.stroke();
      }
    }
    const liquidGradTex = new THREE.CanvasTexture(gradCanvas);
    liquidGradTex.colorSpace = THREE.SRGBColorSpace;
    liquidGradTex.wrapS = THREE.RepeatWrapping;
    liquidGradTex.wrapT = THREE.ClampToEdgeWrapping;

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 64;
    bumpCanvas.height = 64;
    const bpCtx = bumpCanvas.getContext('2d');
    if (bpCtx) {
      bpCtx.fillStyle = '#808080';
      bpCtx.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 240; i++) {
        const shade = Math.floor(80 + Math.random() * 140);
        bpCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
        bpCtx.fillRect(Math.random() * 64, Math.random() * 64, 2, 2);
      }
    }
    const sedimentBumpTex = new THREE.CanvasTexture(bumpCanvas);
    sedimentBumpTex.wrapS = THREE.RepeatWrapping;
    sedimentBumpTex.wrapT = THREE.RepeatWrapping;

    const smokeCanvas = document.createElement('canvas');
    smokeCanvas.width = 128;
    smokeCanvas.height = 128;
    const smCtx = smokeCanvas.getContext('2d');
    if (smCtx) {
      const rg = smCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
      rg.addColorStop(0.0, 'rgba(255, 255, 255, 0.85)');
      rg.addColorStop(0.45, 'rgba(235, 244, 255, 0.35)');
      rg.addColorStop(1.0, 'rgba(226, 232, 240, 0.0)');
      smCtx.fillStyle = rg;
      smCtx.fillRect(0, 0, 128, 128);
    }
    const smokeSpriteTex = new THREE.CanvasTexture(smokeCanvas);
    smokeSpriteTex.colorSpace = THREE.SRGBColorSpace;

    // 1. BOROSILICATE GLASS TUBE (transmission 0.98, ior 1.52, roughness 0.02, DoubleSide)
    const radialSegments = isMobile ? 40 : 64;
    const glassGeo = new THREE.LatheGeometry(buildTestTubeLatheProfile(), radialSegments);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fcff,
      transmission: isSoftwareGl ? 0 : 0.98,
      thickness: 0.15,
      roughness: 0.02,
      metalness: 0.0,
      ior: 1.52,
      clearcoat: 0.5,
      clearcoatRoughness: 0.02,
      reflectivity: 1.0,
      envMapIntensity: 1.2,
      attenuationColor: new THREE.Color(0xe0f2fe),
      attenuationDistance: 2.0,
      bumpMap: microScratchTex,
      bumpScale: 0.0012,
      transparent: true,
      opacity: isSoftwareGl ? 0.055 : 1.0,
      side: isSoftwareGl ? THREE.FrontSide : THREE.DoubleSide,
      depthWrite: false,
    });
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.name = 'TestTubeGlass';
    glassMesh.userData.pick = 'tube';
    glassMesh.renderOrder = 6;
    glassMesh.castShadow = !isSoftwareGl;
    testTubeGroup.add(glassMesh);

    // Workbench, 3-slot wooden rack, alcohol lamp, animated pour bottle, stir rod, mL graduation & FX pool
    const benchRig = createBench(glassGeo, glassMat, isSoftwareGl, isMobile);
    masterGroup.add(benchRig.group);

    const lampRig = createLamp();
    masterGroup.add(lampRig.group);
    testTubeGroup.add(lampRig.clampMesh);

    const bottleRig = createBottle();
    masterGroup.add(bottleRig.group);
    testTubeGroup.add(bottleRig.mouthRing);

    const stirRodRig = createStirRod();
    testTubeGroup.add(stirRodRig.group);

    const gradOverlay = createGraduationOverlay();
    testTubeGroup.add(gradOverlay.group);

    const fxPool = createLabFxPool(reducedMotion);
    masterGroup.add(fxPool.points);

    // Fresnel Rim Edge Highlight Shell
    const fresnelMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      uniforms: {
        uColor: { value: new THREE.Color(0xbae6fd) },
      },
      vertexShader: `
        varying vec3 vNormalW;
        varying vec3 vViewDirW;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vNormalW = normalize(mat3(modelMatrix) * normal);
          vViewDirW = normalize(cameraPosition - worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormalW;
        varying vec3 vViewDirW;
        uniform vec3 uColor;
        void main() {
          float ndotv = clamp(abs(dot(normalize(vNormalW), normalize(vViewDirW))), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 2.8);
          vec3 dispCol = mix(uColor, vec3(0.95, 0.98, 1.0), fresnel) + vec3(0.02, 0.0, -0.02) * fresnel;
          gl_FragColor = vec4(dispCol, fresnel * 0.72);
        }
      `,
    });
    const fresnelGlass = new THREE.Mesh(glassGeo, fresnelMat);
    fresnelGlass.scale.set(1.003, 1.001, 1.003);
    fresnelGlass.renderOrder = 7;
    testTubeGroup.add(fresnelGlass);

    // Dual Vertical Specular Reflection Streaks + Flared Mouth Lip Ring
    const streakGeo = new THREE.CylinderGeometry(0.151, 0.151, 0.96, 16, 1, true, 0.42, 0.14);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    });
    const streakMesh = new THREE.Mesh(streakGeo, streakMat);
    streakMesh.position.set(0, 0.64, 0);
    streakMesh.renderOrder = 8;
    testTubeGroup.add(streakMesh);

    const leftStreakGeo = new THREE.CylinderGeometry(0.151, 0.151, 0.94, 16, 1, true, -0.78, 0.07);
    const leftStreakMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    });
    const leftStreakMesh = new THREE.Mesh(leftStreakGeo, leftStreakMat);
    leftStreakMesh.position.set(0, 0.64, 0);
    leftStreakMesh.renderOrder = 8;
    testTubeGroup.add(leftStreakMesh);

    const lipRingGeo = new THREE.TorusGeometry(0.158, 0.0055, 10, radialSegments);
    const lipRingMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const lipRingMesh = new THREE.Mesh(lipRingGeo, lipRingMat);
    lipRingMesh.rotation.x = Math.PI / 2;
    lipRingMesh.position.set(0, 1.192, 0);
    lipRingMesh.renderOrder = 8;
    testTubeGroup.add(lipRingMesh);

    // -----------------------------------------------------------------------
    // 2. 4-LAYER LIQUID SYSTEM (Main + Dense Core + Meniscus + 2 Dark Rings)
    // -----------------------------------------------------------------------
    const liquidRadius = LIQUID_LAYER_SPEC.mainRadius; // 0.123
    const coreRadius = LIQUID_LAYER_SPEC.coreRadius; // 0.10
    const liquidGroup = new THREE.Group();
    liquidGroup.name = 'Liquid4Layer';
    testTubeGroup.add(liquidGroup);

    // LAYER 1 — Main Liquid Body: transmission 0.5, thickness 0.4, roughness 0.25,
    // attenuationColor 40% darker, attenuationDistance 0.15, emissive 0.15
    const liquidMat = new THREE.MeshPhysicalMaterial({
      color: stateRef.current.liquidColorHex,
      map: liquidGradTex,
      emissive: stateRef.current.liquidColorHex,
      emissiveIntensity: LIQUID_LAYER_SPEC.emissiveIntensity,
      transmission: isSoftwareGl ? 0 : LIQUID_LAYER_SPEC.mainTransmission,
      thickness: LIQUID_LAYER_SPEC.mainThickness,
      roughness: LIQUID_LAYER_SPEC.mainRoughness,
      metalness: 0.0,
      ior: 1.33,
      attenuationColor: new THREE.Color(
        darkenHexColor(stateRef.current.liquidColorHex, LIQUID_LAYER_SPEC.attenuationDarken)
      ),
      attenuationDistance: LIQUID_LAYER_SPEC.attenuationDistance,
      transparent: true,
      opacity: isSoftwareGl ? 0.74 : 0.94,
      envMapIntensity: 0.42,
      depthWrite: false,
    });

    const liquidDomeGeo = new THREE.SphereGeometry(
      liquidRadius,
      isMobile ? 24 : 36,
      16,
      0,
      Math.PI * 2,
      Math.PI / 2,
      Math.PI / 2
    );
    const liquidDome = new THREE.Mesh(liquidDomeGeo, liquidMat);
    liquidDome.position.set(0, 0.146, 0);
    liquidDome.renderOrder = 3;
    liquidGroup.add(liquidDome);

    const liquidColGeo = new THREE.CylinderGeometry(liquidRadius, liquidRadius, 1.0, isMobile ? 24 : 36, 1, true);
    const liquidCol = new THREE.Mesh(liquidColGeo, liquidMat);
    liquidCol.renderOrder = 3;
    liquidGroup.add(liquidCol);

    // LAYER 2 — Dense Inner Core: radius 0.10, color 50% darker, opacity 0.6, roughness 0.35
    const coreMat = new THREE.MeshStandardMaterial({
      color: darkenHexColor(stateRef.current.liquidColorHex, LIQUID_LAYER_SPEC.coreDarken),
      emissive: darkenHexColor(stateRef.current.liquidColorHex, LIQUID_LAYER_SPEC.coreDarken),
      emissiveIntensity: 0.12,
      roughness: LIQUID_LAYER_SPEC.coreRoughness,
      metalness: 0.0,
      transparent: true,
      opacity: LIQUID_LAYER_SPEC.coreOpacity,
      depthWrite: false,
    });
    const coreDomeGeo = new THREE.SphereGeometry(
      coreRadius,
      isMobile ? 20 : 28,
      12,
      0,
      Math.PI * 2,
      Math.PI / 2,
      Math.PI / 2
    );
    const coreDome = new THREE.Mesh(coreDomeGeo, coreMat);
    coreDome.position.set(0, 0.146, 0);
    coreDome.visible = false; // Removed artificial inner core
    coreDome.renderOrder = 1;
    liquidGroup.add(coreDome);

    const coreColGeo = new THREE.CylinderGeometry(coreRadius, coreRadius, 1.0, isMobile ? 20 : 28, 1, false);
    const coreCol = new THREE.Mesh(coreColGeo, coreMat);
    coreCol.visible = false; // Removed artificial inner core
    coreCol.renderOrder = 1;
    liquidGroup.add(coreCol);

    // LAYER 3 — Concave Meniscus Top Surface: 20% darker, roughness 0.25, gentle wave
    const meniscusGeo = buildPolarMeniscusGeometry(liquidRadius, 14, isMobile ? 32 : 48);
    const meniscusMat = new THREE.MeshPhysicalMaterial({
      color: darkenHexColor(stateRef.current.liquidColorHex, LIQUID_LAYER_SPEC.meniscusDarken),
      emissive: stateRef.current.liquidColorHex,
      emissiveIntensity: LIQUID_LAYER_SPEC.emissiveIntensity,
      transmission: isSoftwareGl ? 0 : 0.45,
      thickness: 0.12,
      roughness: LIQUID_LAYER_SPEC.meniscusRoughness,
      metalness: 0.0,
      ior: 1.33,
      transparent: true,
      opacity: isSoftwareGl ? 0.9 : 0.95,
      side: THREE.DoubleSide,
      envMapIntensity: 0.65,
      depthWrite: false,
    });
    const meniscusMesh = new THREE.Mesh(meniscusGeo, meniscusMat);
    meniscusMesh.renderOrder = 4;
    liquidGroup.add(meniscusMesh);

    // LAYER 4 — 2 Dark Contrast Torus Rings (Top Meniscus + Bottom Curve): 60% darker
    const darkRingGeo = new THREE.TorusGeometry(
      LIQUID_LAYER_SPEC.ringRadius,
      LIQUID_LAYER_SPEC.ringTubeRadius,
      10,
      isMobile ? 32 : 48
    );
    const darkRingMat = new THREE.MeshStandardMaterial({
      color: darkenHexColor(stateRef.current.liquidColorHex, LIQUID_LAYER_SPEC.ringDarken),
      roughness: 0.3,
      metalness: 0.0,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    const topDarkRing = new THREE.Mesh(darkRingGeo, darkRingMat);
    topDarkRing.rotation.x = Math.PI / 2;
    topDarkRing.visible = false; // Removed artificial dark ring
    topDarkRing.renderOrder = 5;
    liquidGroup.add(topDarkRing);

    const bottomDarkRing = new THREE.Mesh(darkRingGeo, darkRingMat);
    bottomDarkRing.rotation.x = Math.PI / 2;
    bottomDarkRing.position.set(0, 0.146, 0);
    bottomDarkRing.visible = false; // Removed artificial dark ring
    bottomDarkRing.renderOrder = 5;
    liquidGroup.add(bottomDarkRing);

    // Solid metal chunk at bottom (Zn / Cu)
    const solidGeo = new THREE.DodecahedronGeometry(0.032, 0);
    const solidMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.45,
      metalness: 0.65,
    });
    const solidMesh = new THREE.Mesh(solidGeo, solidMat);
    solidMesh.position.set(0.015, 0.06, -0.01);
    solidMesh.visible = false;
    solidMesh.renderOrder = 2;
    testTubeGroup.add(solidMesh);

    // -----------------------------------------------------------------------
    // 3. POUR STREAM + TITRATION PIPETTE DROPPER
    // -----------------------------------------------------------------------
    const pourCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 1.52, 0.02),
      new THREE.Vector3(0.04, 1.32, 0.01),
      new THREE.Vector3(0.01, 1.05, 0),
      new THREE.Vector3(0.0, 0.45, 0),
    ]);
    const pourGeo = new THREE.TubeGeometry(pourCurve, 24, 0.015, 12, false);
    const pourMat = new THREE.MeshPhysicalMaterial({
      color: 0x0284c7,
      roughness: 0.25,
      transparent: true,
      opacity: 0.88,
    });
    const pourMesh = new THREE.Mesh(pourGeo, pourMat);
    pourMesh.visible = false;
    pourMesh.renderOrder = 5;
    testTubeGroup.add(pourMesh);

    // Glass titration dropper nozzle positioned cleanly above mouth
    const dropperGroup = new THREE.Group();
    const dropperTipGeo = new THREE.CylinderGeometry(0.022, 0.007, 0.18, 16, 1, true);
    const dropperTipMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.1,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const dropperTip = new THREE.Mesh(dropperTipGeo, dropperTipMat);
    dropperTip.position.set(0, 1.52, 0);
    dropperGroup.add(dropperTip);

    const dropperBulbGeo = new THREE.SphereGeometry(0.032, 16, 12);
    const dropperBulbMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.65,
    });
    const dropperBulb = new THREE.Mesh(dropperBulbGeo, dropperBulbMat);
    dropperBulb.scale.set(1, 1.4, 1);
    dropperBulb.position.set(0, 1.65, 0);
    dropperGroup.add(dropperBulb);
    dropperGroup.visible = false;
    testTubeGroup.add(dropperGroup);

    // Falling titration droplet (teardrop stretched sphere)
    const dropletGeo = new THREE.SphereGeometry(0.016, 12, 12);
    const dropletMat = new THREE.MeshStandardMaterial({
      color: 0xdb2777,
      emissive: 0xdb2777,
      emissiveIntensity: 0.2,
      roughness: 0.25,
    });
    const dropletMesh = new THREE.Mesh(dropletGeo, dropletMat);
    dropletMesh.scale.set(0.85, 1.35, 0.85);
    dropletMesh.visible = false;
    dropletMesh.renderOrder = 5;
    testTubeGroup.add(dropletMesh);

    // -----------------------------------------------------------------------
    // 4. RUBBER STOPPER (Tapered Dark Rubber Bung + Pressure Pop Animation)
    // -----------------------------------------------------------------------
    const stopperGeo = new THREE.CylinderGeometry(0.145, 0.118, 0.13, 32);
    const stopperMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.78,
      metalness: 0.05,
    });
    const stopperMesh = new THREE.Mesh(stopperGeo, stopperMat);
    stopperMesh.position.set(0, 1.18, 0);
    stopperMesh.userData.pick = 'stopper';
    stopperMesh.visible = false;
    stopperMesh.renderOrder = 5;
    testTubeGroup.add(stopperMesh);

    // -----------------------------------------------------------------------
    // 5. PRECIPITATE (300 crystalline icosahedron grains 0.008-0.02, bump map, 20% squash)
    // -----------------------------------------------------------------------
    const PPT_COUNT = reducedMotion ? 150 : isMobile ? 150 : LIQUID_LAYER_SPEC.precipitateCount; // 300 desktop
    const pptGeo = new THREE.IcosahedronGeometry(0.012, 0);
    const pptMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.18,
      bumpMap: sedimentBumpTex,
      bumpScale: 0.004,
      roughness: 0.78,
      metalness: 0.04,
    });
    const pptInst = new THREE.InstancedMesh(pptGeo, pptMat, PPT_COUNT);
    pptInst.name = 'Precipitate';
    pptInst.visible = false;
    pptInst.renderOrder = 2;
    testTubeGroup.add(pptInst);

    let pptElapsedSec = 0;
    const pptState = Array.from({ length: PPT_COUNT }, () => {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * (liquidRadius - 0.015);
      const floorOffset = Math.max(0, 0.146 - Math.sqrt(Math.max(0, liquidRadius * liquidRadius - rad * rad)));
      return {
        x: Math.cos(ang) * rad,
        z: Math.sin(ang) * rad,
        y: 0.35,
        burstDirX: Math.cos(ang) * (0.14 + Math.random() * 0.18),
        burstDirZ: Math.sin(ang) * (0.14 + Math.random() * 0.18),
        burstDirY: (Math.random() - 0.35) * 0.32,
        swirlPhase: Math.random() * Math.PI * 2,
        targetY: 0.032 + floorOffset + Math.random() * 0.042,
        fallSpeed: 0.09 + Math.random() * 0.08,
        scale: 0.67 + Math.random() * 0.98, // ~0.008 - 0.020 radius grain variance
        rotX: Math.random() * Math.PI * 2,
        rotY: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 4.5,
      };
    });

    // -----------------------------------------------------------------------
    // 6. GAS BUBBLES (80 oblate specular bubbles + 3-5 splash droplets on burst)
    // -----------------------------------------------------------------------
    const BUBBLE_COUNT = isMobile ? 45 : LIQUID_LAYER_SPEC.bubbleCount; // 80 desktop
    const bubbleGeo = new THREE.SphereGeometry(0.011, 10, 8);
    const bubbleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.25,
      roughness: 0.05,
      metalness: 0.2,
      transparent: true,
      opacity: 0.9,
    });
    const bubbleInst = new THREE.InstancedMesh(bubbleGeo, bubbleMat, BUBBLE_COUNT);
    bubbleInst.name = 'Bubbles';
    bubbleInst.visible = false;
    bubbleInst.renderOrder = 4;
    testTubeGroup.add(bubbleInst);

    const SPLASH_COUNT = 28;
    const splashGeo = new THREE.SphereGeometry(0.0045, 6, 6);
    const splashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const splashInst = new THREE.InstancedMesh(splashGeo, splashMat, SPLASH_COUNT);
    splashInst.visible = false;
    splashInst.renderOrder = 5;
    testTubeGroup.add(splashInst);

    const splashState = Array.from({ length: SPLASH_COUNT }, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
    }));

    const bubbleState = Array.from({ length: BUBBLE_COUNT }, () => {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * (liquidRadius - 0.02);
      return {
        baseX: Math.cos(ang) * rad,
        baseZ: Math.sin(ang) * rad,
        y: 0.05 + Math.random() * 0.55,
        speed: 0.24 + Math.random() * 0.36,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleFreq: 5.5 + Math.random() * 3.5,
        scale: 0.6 + Math.random() * 0.85,
      };
    });

    // -----------------------------------------------------------------------
    // 7. WISPY SPRITE VAPOR & SMOKE + HEAT WAVE SHIMMER SHADER
    // -----------------------------------------------------------------------
    const FUME_COUNT = isMobile ? 24 : 42;
    const fumePosArr = new Float32Array(FUME_COUNT * 3);
    const fumePointsGeo = new THREE.BufferGeometry();
    fumePointsGeo.setAttribute('position', new THREE.BufferAttribute(fumePosArr, 3));
    const fumeMat = new THREE.PointsMaterial({
      map: smokeSpriteTex,
      color: 0xffffff,
      size: 0.24,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const fumeInst = new THREE.Points(fumePointsGeo, fumeMat);
    fumeInst.visible = false;
    fumeInst.renderOrder = 8;
    testTubeGroup.add(fumeInst);

    const fumeState = Array.from({ length: FUME_COUNT }, (_, idx) => {
      const ang = Math.random() * Math.PI * 2;
      return {
        angle: ang,
        offsetR: Math.random() * 0.07,
        life: idx / FUME_COUNT,
        speed: 0.28 + Math.random() * 0.22,
      };
    });

    // Heat wave shimmer shader cylinder above test tube mouth when temperature >= 60°C
    const heatWaveUniforms = {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
    };
    const heatWaveMat = new THREE.ShaderMaterial({
      uniforms: heatWaveUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 pos = position;
          pos.x += sin(pos.y * 18.0 - uTime * 7.0) * 0.014 * uv.y;
          pos.z += cos(pos.y * 16.0 - uTime * 6.0) * 0.014 * uv.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uIntensity;
        void main() {
          float wave = sin(vUv.y * 28.0 - uTime * 8.0) * 0.5 + 0.5;
          float fade = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
          float alpha = wave * fade * uIntensity * 0.28;
          vec3 col = mix(vec3(1.0, 0.65, 0.25), vec3(1.0, 0.92, 0.8), vUv.y);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const heatWaveGeo = new THREE.CylinderGeometry(0.19, 0.13, 0.52, 24, 16, true);
    const heatWaveMesh = new THREE.Mesh(heatWaveGeo, heatWaveMat);
    heatWaveMesh.position.set(0, 1.46, 0);
    heatWaveMesh.visible = false;
    heatWaveMesh.renderOrder = 7;
    testTubeGroup.add(heatWaveMesh);

    // Scratch helpers (zero GC inside animation loop)
    const dummy = new THREE.Object3D();
    const currentLiquidColor = new THREE.Color(stateRef.current.liquidColorHex);
    const targetLiquidColorObj = new THREE.Color(stateRef.current.liquidColorHex);
    const currentSolidColor = new THREE.Color(stateRef.current.solidColorHex ?? 0x94a3b8);
    const targetSolidColorObj = new THREE.Color(stateRef.current.solidColorHex ?? 0x94a3b8);
    const glowColorObj = new THREE.Color(stateRef.current.liquidColorHex);
    const coreColorObj = new THREE.Color();
    const meniscusColorObj = new THREE.Color();
    const ringColorObj = new THREE.Color();
    const attenColorObj = new THREE.Color();
    let currentFill = stateRef.current.fillLevel;
    let heatFactor = 0;
    let glowFactor = 0;
    let solidScale = 1.0;
    let lastSolidBaseHex: number | null = stateRef.current.solidColorHex;

    // Register synchronous high-res PNG capture callback for Lab Notebook [📸 Chụp]
    onRegisterCaptureRef.current?.(() => {
      if (disposed) return null;
      try {
        if (composer) {
          composer.render();
        } else {
          renderer.render(scene, camera);
        }
        return renderer.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    });

    // -----------------------------------------------------------------------
    // 360° ORBIT / ZOOM (2..10) / CLICK-TO-SHAKE CONTROLS
    // -----------------------------------------------------------------------
    let isDragging = false;
    let pointerDownPos = { x: 0, y: 0 };
    let lastPointerPos = { x: 0, y: 0 };
    let pinchDist = 0;

    const getTouchDist = (t1: Touch, t2: Touch) =>
      Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);

    const onPointerDown = (clientX: number, clientY: number) => {
      isDragging = true;
      pointerDownPos = { x: clientX, y: clientY };
      lastPointerPos = { x: clientX, y: clientY };
    };

    const onPointerMove = (clientX: number, clientY: number) => {
      if (!isDragging) return;
      const dx = clientX - lastPointerPos.x;
      const dy = clientY - lastPointerPos.y;
      camYaw -= dx * 0.008;
      camPitch = Math.max(-0.55, Math.min(1.05, camPitch + dy * 0.006));
      updateCameraPos();
      lastPointerPos = { x: clientX, y: clientY };
    };

    const raycaster = new THREE.Raycaster();
    const pickNdc = new THREE.Vector2();

    const onPointerUp = (clientX: number, clientY: number) => {
      if (!isDragging) return;
      isDragging = false;
      const dist = Math.hypot(clientX - pointerDownPos.x, clientY - pointerDownPos.y);
      if (dist < 6) {
        const rect = domElem.getBoundingClientRect();
        pickNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        pickNdc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
        raycaster.setFromCamera(pickNdc, camera);
        const hits = raycaster.intersectObjects([stopperMesh, lampRig.group, glassMesh], true);
        const picked = hits.find((h) => h.object.visible && h.object.userData?.pick)?.object.userData.pick as
          | 'tube'
          | 'lamp'
          | 'stopper'
          | undefined;

        if (picked === 'lamp') {
          onPickRef.current?.('lamp');
        } else if (picked === 'stopper') {
          onPickRef.current?.('stopper');
        } else {
          shakeTimerRef.current = 1.0;
          onPickRef.current?.('tube');
          onTubeClickRef.current?.();
        }
      }
    };

    const domElem = renderer.domElement;
    const handleMouseDown = (e: MouseEvent) => onPointerDown(e.clientX, e.clientY);
    const handleMouseMove = (e: MouseEvent) => onPointerMove(e.clientX, e.clientY);
    const handleMouseUp = (e: MouseEvent) => onPointerUp(e.clientX, e.clientY);
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      camDist = Math.max(1.6, Math.min(LIQUID_LAYER_SPEC.zoomMax, camDist + e.deltaY * 0.0025));
      updateCameraPos();
    };
    const handleDoubleClick = () => {
      camYaw = 0.25;
      camPitch = 0.2;
      camDist = 2.52;
      updateCameraPos();
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        onPointerDown(e.touches[0].clientX, e.touches[0].clientY);
      } else if (e.touches.length === 2) {
        isDragging = false;
        pinchDist = getTouchDist(e.touches[0], e.touches[1]);
      }
    };
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
      } else if (e.touches.length === 2) {
        const nextDist = getTouchDist(e.touches[0], e.touches[1]);
        camDist = Math.max(
          LIQUID_LAYER_SPEC.zoomMin,
          Math.min(LIQUID_LAYER_SPEC.zoomMax, camDist - (nextDist - pinchDist) * 0.01)
        );
        pinchDist = nextDist;
        updateCameraPos();
      }
    };
    const handleTouchEnd = (e: TouchEvent) => {
      if (e.changedTouches.length > 0 && isDragging) {
        onPointerUp(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      }
      isDragging = false;
    };

    domElem.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    domElem.addEventListener('wheel', handleWheel, { passive: false });
    domElem.addEventListener('dblclick', handleDoubleClick);
    domElem.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // -----------------------------------------------------------------------
    // RENDER LOOP (Software WebGL fence-paced + GPU requestAnimationFrame)
    // -----------------------------------------------------------------------
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      if (document.hidden) {
        lastTime = performance.now();
        frameId = window.setTimeout(tick, 300);
        return;
      }

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      const t = now * 0.001;
      const s = stateRef.current;

      // Trigger 4-stage precipitate cycle cleanly when reaction starts
      const reactionSig = `${s.hasPrecipitate}-${s.precipitateColorHex}`;
      if (reactionSig !== prevReactionSigRef.current) {
        prevReactionSigRef.current = reactionSig;
        if (s.hasPrecipitate) {
          pptElapsedSec = 0;
          const burstY = Math.max(0.24, currentFill * 0.55);
          pptState.forEach((p) => {
            p.x = (Math.random() - 0.5) * 0.04;
            p.z = (Math.random() - 0.5) * 0.04;
            p.y = burstY + (Math.random() - 0.5) * 0.06;
          });
        }
      }

      // 1. Auto-rotation around Y axis (12°/s, respects prefers-reduced-motion)
      if (s.autoRotate && !reducedMotion && !isDragging) {
        masterGroup.rotation.y += 0.21 * dt;
      }

      // Trigger pending animations cleanly inside tick
      if (pendingPourRef.current) {
        activePourNonceRef.current = pendingPourRef.current.nonce;
        bottleRig.triggerPour(pendingPourRef.current);
        pendingPourRef.current = null;
      }
      if (pendingStirRef.current) {
        stirRodRig.triggerStir();
        pendingStirRef.current = false;
      }
      if (pendingPopSparksRef.current) {
        fxPool.emitSparks(new THREE.Vector3(0, 0.65, 0), 0xfacc15, 24);
        pendingPopSparksRef.current = false;
      }

      // Alcohol lamp slide + test-tube lift (+0.30)
      const lampState = lampRig.update(dt, t, s.lampOn);
      testTubeGroup.position.y = -0.58 + lampState.tubeLiftY;

      // 2. Shake + Pressure vibration
      const pressureTremble =
        s.isStoppered && s.pressureAtm > 1.35
          ? Math.min(1, (s.pressureAtm - 1.35) / 0.85) * 0.012
          : 0;

      if (shakeTimerRef.current > 0) {
        shakeTimerRef.current = Math.max(0, shakeTimerRef.current - dt);
        const amp = shakeTimerRef.current;
        // Parabolic shake arc so liquid sloshes realistically toward walls
        const sx = Math.sin(t * 26) * 0.045 * amp;
        testTubeGroup.position.x = sx;
        testTubeGroup.position.y = -0.58 + lampState.tubeLiftY + sx * sx * 9.0;
        testTubeGroup.rotation.z = sx * 3.2;

      // Shaking kicks settled precipitate back into Stage 3 (Brownian suspension)!
        if (s.hasPrecipitate && pptElapsedSec > 2.5) {
          pptElapsedSec = 2.05;
          const topY = Math.max(0.22, currentFill * 0.92);
          pptState.forEach((p) => {
            if (Math.random() < 0.14 * amp) {
              p.y = Math.min(topY - 0.04, p.y + (0.14 + Math.random() * 0.3) * amp);
            }
          });
        }
      } else if (pressureTremble > 0) {
        testTubeGroup.rotation.z = Math.sin(t * 55) * pressureTremble * 2.2;
        testTubeGroup.position.x = Math.cos(t * 48) * pressureTremble;
      } else {
        testTubeGroup.rotation.z = THREE.MathUtils.lerp(testTubeGroup.rotation.z, 0, dt * 10);
        testTubeGroup.position.x = THREE.MathUtils.lerp(testTubeGroup.position.x, 0, dt * 10);
      }

      // 3. Pour / Titration ripple + fill interpolation
      if (s.isPouring) {
        pourRippleRef.current = 1.0;
      } else {
        pourRippleRef.current = Math.max(0, pourRippleRef.current - dt * 1.45);
      }
      currentFill = THREE.MathUtils.lerp(currentFill, Math.max(0, Math.min(0.92, s.fillLevel)), dt * 5.0);

      // 4. Heat & Luminescence factors
      const isHot = s.isHeating || s.temperatureC >= 60;
      const heatTarget = isHot ? Math.min(1, Math.max(0.45, (s.temperatureC - 45) / 55)) : 0;
      heatFactor = THREE.MathUtils.lerp(heatFactor, heatTarget, dt * 3.0);
      glowFactor = THREE.MathUtils.lerp(glowFactor, s.isGlowing ? 1 : 0, dt * 4.0);
      const glowPulse =
        glowFactor > 0.01 ? 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * (s.glowPulseHz || 1.0)) : 0;
      glowColorObj.setHex(s.glowColorHex ?? s.liquidColorHex);

      // Smooth liquid color transition (supports 0.5s default or 5.0s metal displacement transition)
      const lerpRate = 3.0 / Math.max(0.35, s.colorLerpSec || 0.5);
      targetLiquidColorObj.setHex(s.liquidColorHex);
      currentLiquidColor.lerp(targetLiquidColorObj, Math.min(1, dt * lerpRate));

      // Apply clean physical liquid material (colors deepened 20%, swirls during mixing)
      const pptProf = currentFill > 0.015 && s.hasPrecipitate ? getPrecipitateStageProfile(pptElapsedSec) : null;
      const glowProf = s.isGlowing ? getGlowStageProfile(t % 15) : null;
      const deepShade = s.isClearLiquid ? 1.0 : 0.8; // 20% richer hue
      liquidMat.color.copy(currentLiquidColor).multiplyScalar(deepShade);
      liquidMat.emissive.copy(s.isGlowing ? glowColorObj : currentLiquidColor);
      liquidMat.emissiveIntensity = s.isClearLiquid
        ? 0.06 + glowFactor * ((glowProf?.emissive ?? 0.2) + glowPulse * 0.28)
        : LIQUID_LAYER_SPEC.emissiveIntensity +
          glowFactor * ((glowProf?.emissive ?? 0.2) + glowPulse * 0.3);

      const dr = currentLiquidColor.r - targetLiquidColorObj.r;
      const dg = currentLiquidColor.g - targetLiquidColorObj.g;
      const db = currentLiquidColor.b - targetLiquidColorObj.b;
      const isMixingNow =
        s.isPouring || shakeTimerRef.current > 0.05 || dr * dr + dg * dg + db * db > 0.002;
      if (isMixingNow) {
        liquidGradTex.offset.x = (liquidGradTex.offset.x + dt * 0.25) % 1;
      }

      attenColorObj.copy(currentLiquidColor).multiplyScalar(1 - LIQUID_LAYER_SPEC.attenuationDarken);
      liquidMat.attenuationColor.copy(attenColorObj);
      liquidMat.transmission = isSoftwareGl ? 0 : s.isClearLiquid ? 0.58 : LIQUID_LAYER_SPEC.mainTransmission;
      // Cloudiness (turbidity) during precipitate Stage 2-3, clearing smoothly in Stage 4-5
      liquidMat.roughness = LIQUID_LAYER_SPEC.mainRoughness + (pptProf ? pptProf.turbidity * 0.32 : 0);
      liquidMat.opacity = s.isClearLiquid
        ? isSoftwareGl
          ? 0.24
          : 0.55
        : isSoftwareGl
        ? s.hasPrecipitate
          ? 0.56
          : 0.78
        : 0.94;

      // Meniscus top surface
      meniscusColorObj.copy(currentLiquidColor).multiplyScalar(deepShade * (1 - LIQUID_LAYER_SPEC.meniscusDarken));
      meniscusMat.color.copy(meniscusColorObj);
      meniscusMat.emissive.copy(s.isGlowing ? glowColorObj : currentLiquidColor);
      meniscusMat.emissiveIntensity = LIQUID_LAYER_SPEC.emissiveIntensity + glowFactor * glowPulse * 0.28;
      meniscusMat.opacity = s.isClearLiquid ? (isSoftwareGl ? 0.45 : 0.75) : isSoftwareGl ? 0.9 : 0.95;

      // Luminescence OR Alcohol Lamp internal PointLight (strictly capped <= 0.28 so total scene lights <= 1.98 <= 2.0)
      if (s.isGlowing) {
        glowLight.color.copy(glowColorObj);
        glowLight.position.set(0, -0.2 + lampState.tubeLiftY, 0.2);
        glowLight.intensity = glowFactor * (0.1 + glowPulse * 0.18);
      } else if (lampState.flameStrength > 0.02) {
        glowLight.color.setHex(0xfb923c);
        glowLight.position.set(0, -0.38, 0.15);
        glowLight.intensity = lampState.flameStrength * (0.18 + 0.08 * Math.sin(t * 20));
      } else {
        glowLight.intensity = 0;
      }

      // Update caustic floor (also glows warm amber under alcohol lamp)
      causticUniforms.uTime.value = t;
      causticUniforms.uColor.value.copy(s.isGlowing ? glowColorObj : currentLiquidColor);
      causticUniforms.uFill.value = currentFill;
      causticUniforms.uHeat.value = Math.max(heatFactor, lampState.flameStrength * 0.85);
      causticUniforms.uGlow.value = glowFactor * (0.6 + 0.4 * glowPulse);

      // 5. Scale 4-Layer Liquid Geometry + Meniscus Ripples
      const hasLiquid = currentFill > 0.015;
      liquidGroup.visible = hasLiquid;
      const totalLiquidHeight = Math.max(0.15, currentFill * 0.96);
      const colHeight = Math.max(0.005, totalLiquidHeight - 0.146);
      const meniscusBaseY = Math.max(0.148, totalLiquidHeight);

      // Animated pouring bottle + hover ghost + mouth glow + stir rod + mL readout
      const meniscusWorldY = testTubeGroup.position.y + (hasLiquid ? meniscusBaseY : 0.15);
      const bottleResult = bottleRig.update(
        dt,
        t,
        meniscusWorldY,
        s.hoverReagent,
        s.dragOver,
        () => {
          pourRippleRef.current = 1.0;
          if (activePourNonceRef.current > 0) {
            onPourImpactRef.current?.(activePourNonceRef.current);
          }
        }
      );
      const stirIntensity = stirRodRig.update(dt, hasLiquid ? meniscusBaseY : 0.35);
      gradOverlay.updateReadout(currentFill, meniscusBaseY);
      const activeRipple = Math.max(pourRippleRef.current, bottleResult.impactRipple, stirIntensity * 0.65);

      if (hasLiquid) {
        liquidCol.visible = totalLiquidHeight > 0.15;
        liquidCol.scale.set(1, colHeight, 1);
        liquidCol.position.set(0, 0.146 + colHeight * 0.5, 0);

        meniscusMesh.position.set(0, meniscusBaseY, 0);

        const posAttr = meniscusGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < posAttr.count; i++) {
          const vx = posAttr.getX(i);
          const vz = posAttr.getZ(i);
          const vy = computeMeniscusSurfaceY(
            vx,
            vz,
            liquidRadius,
            t,
            shakeTimerRef.current,
            activeRipple
          );
          posAttr.setY(i, vy);
        }
        posAttr.needsUpdate = true;
        meniscusGeo.computeVertexNormals();
      }

      // 6. Solid metal/mineral chunk (supports 10s shrinking dissolution & 5s surface coating)
      if (s.solidColorHex !== null && s.solidColorHex !== undefined) {
        solidMesh.visible = true;
        if (lastSolidBaseHex !== s.solidColorHex) {
          lastSolidBaseHex = s.solidColorHex;
          solidScale = 1.0;
          currentSolidColor.setHex(s.solidColorHex);
        }

        if (s.solidDissolve) {
          // Shrink smoothly from 1.0 -> 0.3 over 10 seconds
          solidScale = Math.max(0.3, solidScale - (0.7 / 10.0) * dt);
        } else {
          solidScale = THREE.MathUtils.lerp(solidScale, 1.0, dt * 4.0);
        }
        solidMesh.scale.setScalar(solidScale);

        if (s.solidCoatColorHex !== null && s.solidCoatColorHex !== undefined) {
          // Coat surface smoothly over ~5s (e.g., red-orange Cu on Fe or silver Ag on Cu)
          targetSolidColorObj.setHex(s.solidCoatColorHex);
          currentSolidColor.lerp(targetSolidColorObj, Math.min(1, dt * 0.65));
        } else {
          targetSolidColorObj.setHex(s.solidColorHex);
          currentSolidColor.lerp(targetSolidColorObj, Math.min(1, dt * 6.0));
        }
        solidMat.color.copy(currentSolidColor);
        solidMat.emissive.copy(s.isGlowing ? glowColorObj : currentSolidColor);
        solidMat.emissiveIntensity = s.isGlowing ? 0.35 + glowPulse * 0.45 : 0.04;
      } else {
        solidMesh.visible = false;
        lastSolidBaseHex = null;
        solidScale = 1.0;
      }

      // 7. Pouring stream & Titration dropper
      pourMesh.visible = s.isPouring;
      if (s.isPouring) {
        pourMat.color.setHex(s.pourColorHex);
        pourMesh.scale.set(1 + Math.sin(t * 25) * 0.08, 1, 1 + Math.cos(t * 25) * 0.08);
      }

      dropperGroup.visible = s.showDropper && !s.isStoppered;
      if (dropAnimRef.current.active) {
        dropletMesh.visible = true;
        dropletMat.color.setHex(s.dropColorHex);
        dropletMat.emissive.setHex(s.dropColorHex);
        dropAnimRef.current.vy -= 4.2 * dt; // Gravity
        dropAnimRef.current.y += dropAnimRef.current.vy * dt;
        dropletMesh.position.set(0, dropAnimRef.current.y, 0);
        const impactY = hasLiquid ? meniscusBaseY : 0.08;
        if (dropAnimRef.current.y <= impactY) {
          dropAnimRef.current.active = false;
          dropletMesh.visible = false;
          pourRippleRef.current = 1.0; // Concentric splash ripple!
        }
      } else {
        dropletMesh.visible = false;
      }

      // 8. Rubber Stopper seated OR flying off on pressure pop
      const pop = stopperPopAnimRef.current;
      if (pop.flying) {
        stopperMesh.visible = true;
        pop.vy -= 5.8 * dt;
        pop.y += pop.vy * dt;
        pop.x += pop.vx * dt;
        pop.rotZ -= 7.5 * dt;
        pop.timer -= dt;
        pop.burstPuff = Math.max(0, pop.burstPuff - dt * 1.4);
        stopperMesh.position.set(pop.x, pop.y, 0);
        stopperMesh.rotation.set(0, 0, pop.rotZ);
        if (pop.timer <= 0 || pop.y < -0.5) {
          pop.flying = false;
          stopperMesh.visible = false;
        }
      } else if (s.isStoppered) {
        stopperMesh.visible = true;
        const lift = Math.max(0, (s.pressureAtm - 1.2) * 0.025);
        stopperMesh.position.set(0, 1.18 + lift, 0);
        stopperMesh.rotation.set(0, 0, 0);
      } else {
        stopperMesh.visible = false;
      }

      // 9. PRECIPITATE (5-stage timeline: 20 burst -> 200 suspend -> 300 brownian -> settle -> 0.08 bed)
      const showPpt = hasLiquid && s.hasPrecipitate;
      pptInst.visible = showPpt;
      if (showPpt) {
        pptElapsedSec += dt;
        const prof = getPrecipitateStageProfile(pptElapsedSec);
        pptInst.count = Math.min(PPT_COUNT, Math.max(1, prof.activeCount));
        pptMat.color.setHex(s.precipitateColorHex);
        pptMat.emissive.setHex(s.precipitateColorHex);
        pptMat.emissiveIntensity =
          (s.precipitateColorHex >= 0xeeeeee ? 0.08 : 0.2) + prof.flashAlpha * 0.45;

        const maxR = liquidRadius - 0.015;
        const maxY = Math.max(0.18, totalLiquidHeight - 0.03);
        const stage = prof.stageName;

        for (let i = 0; i < pptInst.count; i++) {
          const p = pptState[i];
          if (stage === 'burst') {
            p.x += p.burstDirX * dt;
            p.z += p.burstDirZ * dt;
            p.y += p.burstDirY * dt;
          } else if (stage === 'suspend') {
            p.x += Math.sin(t * 2.5 + p.swirlPhase) * 0.02 * dt;
            p.z += Math.cos(t * 2.3 + p.swirlPhase) * 0.02 * dt;
            p.y += Math.sin(t * 1.8 + p.swirlPhase) * 0.014 * dt;
          } else if (stage === 'brownian') {
            p.x += Math.sin(t * 2.1 + p.swirlPhase) * 0.014 * dt;
            p.z += Math.cos(t * 1.9 + p.swirlPhase) * 0.014 * dt;
            if (p.y > p.targetY + prof.sedimentThickness) {
              p.y = Math.max(p.targetY, p.y - p.fallSpeed * 0.35 * dt);
            }
          } else if (stage === 'settle') {
            p.x += Math.sin(t * 1.8 + p.swirlPhase) * 0.006 * dt;
            p.z += Math.cos(t * 1.7 + p.swirlPhase) * 0.006 * dt;
            if (p.y > p.targetY) {
              p.y = Math.max(p.targetY, p.y - p.fallSpeed * 1.15 * dt);
            }
          } else {
            // Stage 5: 'stable' compacted 0.08 sediment bed at bottom
            const bedTop = Math.min(0.1, p.targetY + prof.sedimentThickness * 0.35);
            if (p.y > bedTop) {
              p.y = Math.max(p.targetY, p.y - p.fallSpeed * 0.8 * dt);
            }
          }

          // Clamp cleanly inside liquid wall & height
          const rNow = Math.hypot(p.x, p.z);
          if (rNow > maxR) {
            const scaleBack = maxR / rNow;
            p.x *= scaleBack;
            p.z *= scaleBack;
          }
          p.y = Math.max(p.targetY, Math.min(maxY, p.y));

          const stageScale = stage === 'burst' ? Math.min(1, pptElapsedSec * 3.0) : 1.0;
          const settled = p.y <= p.targetY + 0.012 && (stage === 'settle' || stage === 'stable');
          dummy.position.set(p.x, p.y, p.z);
          if (!settled) {
            dummy.rotation.set(p.rotX + t * p.rotSpeed, p.rotY + t * p.rotSpeed * 0.7, 0);
            dummy.scale.setScalar(p.scale * stageScale);
          } else {
            // Squash settled icosahedron crystal by 20% vertically onto the sediment bed
            dummy.rotation.set(p.rotX, p.rotY, 0);
            dummy.scale.set(p.scale * 1.1, p.scale * 0.8, p.scale * 1.1);
          }
          dummy.updateMatrix();
          pptInst.setMatrixAt(i, dummy.matrix);
        }
        dummy.rotation.set(0, 0, 0);
        pptInst.instanceMatrix.needsUpdate = true;
      }

      // 10. GAS BUBBLES (4-stage 10 -> 80 particles rising + wobble + 2x on shake + vanish at meniscus)
      const showBubbles = hasLiquid && (s.hasBubbles || isHot);
      bubbleInst.visible = showBubbles;
      if (showBubbles) {
        const bProf = getBubbleStageProfile(s.hasBubbles ? (pptElapsedSec || t % 12) : 4);
        bubbleInst.count = Math.min(BUBBLE_COUNT, Math.max(4, bProf.activeCount));
        const bCol = isHot && !s.hasBubbles ? 0xffffff : s.bubbleColorHex;
        bubbleMat.color.setHex(bCol);
        bubbleMat.emissive.setHex(bCol);
        const speedMult =
          (shakeTimerRef.current > 0 ? 2.0 : 1.0) *
          bProf.rateMultiplier *
          (isHot ? 1.3 + heatFactor * 0.8 : 1.0);
        const topY = Math.max(0.16, totalLiquidHeight - 0.008);

        for (let i = 0; i < bubbleInst.count; i++) {
          const b = bubbleState[i];
          const wobbleX = Math.sin(t * b.wobbleFreq + b.wobblePhase) * 0.012;
          const wobbleZ = Math.cos(t * b.wobbleFreq * 0.9 + b.wobblePhase) * 0.012;
          b.y += b.speed * speedMult * dt;
          if (b.y >= topY) {
            // Spawn 3-4 tiny splash droplets at the meniscus burst point
            let spawned = 0;
            for (let sIdx = 0; sIdx < SPLASH_COUNT && spawned < 3; sIdx++) {
              const sp = splashState[sIdx];
              if (!sp.active) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 0.06 + Math.random() * 0.09;
                sp.active = true;
                sp.x = b.baseX + wobbleX;
                sp.y = topY + 0.008;
                sp.z = b.baseZ + wobbleZ;
                sp.vx = Math.cos(ang) * spd;
                sp.vy = 0.22 + Math.random() * 0.16;
                sp.vz = Math.sin(ang) * spd;
                sp.life = 0.26;
                spawned++;
              }
            }
            b.y = 0.04 + Math.random() * 0.06;
          }
          // Oblate vertical flattening + hydrostatic pressure expansion as bubble rises toward surface
          const distToTop = topY - b.y;
          const popShrink = distToTop < 0.055 ? Math.max(0.05, distToTop / 0.055) : 1.0;
          const pressureExpand = 0.78 + 0.52 * (b.y / topY);
          const bs = b.scale * popShrink * pressureExpand * (isHot ? 1.12 : 1.0);

          dummy.position.set(b.baseX + wobbleX, b.y, b.baseZ + wobbleZ);
          dummy.scale.set(bs * 1.18, bs * 0.72, bs * 1.18);
          dummy.updateMatrix();
          bubbleInst.setMatrixAt(i, dummy.matrix);
        }
        bubbleInst.instanceMatrix.needsUpdate = true;
      }

      // 10b. Bubble pop micro splash droplets
      let anySplash = false;
      for (let i = 0; i < SPLASH_COUNT; i++) {
        const sp = splashState[i];
        if (!sp.active) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          splashInst.setMatrixAt(i, dummy.matrix);
          continue;
        }
        anySplash = true;
        sp.life -= dt;
        sp.vy -= 1.8 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.z += sp.vz * dt;
        if (sp.life <= 0) {
          sp.active = false;
          dummy.scale.setScalar(0);
        } else {
          dummy.position.set(sp.x, sp.y, sp.z);
          dummy.scale.setScalar(Math.min(1, sp.life / 0.26));
        }
        dummy.updateMatrix();
        splashInst.setMatrixAt(i, dummy.matrix);
      }
      splashInst.visible = anySplash;
      if (anySplash) splashInst.instanceMatrix.needsUpdate = true;

      // 11. WISPY SPRITE VAPOR / SMOKE + HEAT WAVE SHADER
      const showPopPuff = pop.burstPuff > 0.02;
      const showFumes = (!s.isStoppered && (s.hasFumes || (hasLiquid && isHot))) || showPopPuff;
      fumeInst.visible = showFumes;
      if (showFumes) {
        const sinking = !showPopPuff && s.hasFumes && s.fumeDirection === 'down';
        fumeMat.color.setHex(showPopPuff ? 0xe2e8f0 : s.hasFumes ? s.fumeColorHex : 0xf1f5f9);
        fumeMat.opacity = showPopPuff ? 0.48 * pop.burstPuff : s.hasFumes ? 0.45 : 0.3 * heatFactor;
        const posAttr = fumePointsGeo.getAttribute('position') as THREE.BufferAttribute;

        for (let i = 0; i < FUME_COUNT; i++) {
          const f = fumeState[i];
          f.life += f.speed * dt * (showPopPuff ? 1.8 : 0.85);
          if (f.life > 1) {
            f.life = 0;
          }

          if (sinking) {
            const radialSpread = 0.165 + f.life * 0.14;
            const fy = 1.21 - f.life * 0.95;
            const fx = Math.cos(f.angle + t * 0.4) * radialSpread;
            const fz = Math.sin(f.angle + t * 0.4) * radialSpread;
            posAttr.setXYZ(i, fx, fy, fz);
          } else {
            const fy = 1.18 + f.life * 0.78;
            const spread = f.offsetR + f.life * 0.11;
            const fx = Math.cos(f.angle + f.life * 1.5) * spread + Math.sin(t * 2 + i) * 0.024;
            const fz = Math.sin(f.angle + f.life * 1.5) * spread + Math.cos(t * 1.8 + i) * 0.024;
            posAttr.setXYZ(i, fx, fy, fz);
          }
        }
        posAttr.needsUpdate = true;
      }

      // Shimmering heat wave above mouth when hot + shared FX pool (lamp sparks & boiling steam)
      heatWaveMesh.visible = hasLiquid && heatFactor > 0.08 && !s.isStoppered;
      if (heatWaveMesh.visible) {
        heatWaveUniforms.uTime.value = t;
        heatWaveUniforms.uIntensity.value = heatFactor;
      }

      const boilingNow = hasLiquid && isBoiling(s.temperatureC) && !s.isStoppered;
      fxPool.update(
        dt,
        s.lampOn,
        boilingNow,
        new THREE.Vector3(0, testTubeGroup.position.y + 1.2, 0)
      );

      // Render frame
      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      domElem.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      domElem.removeEventListener('wheel', handleWheel);
      domElem.removeEventListener('dblclick', handleDoubleClick);
      domElem.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('resize', handleResize);

      glassGeo.dispose();
      glassMat.dispose();
      fresnelMat.dispose();
      streakGeo.dispose();
      streakMat.dispose();
      leftStreakGeo.dispose();
      leftStreakMat.dispose();
      lipRingGeo.dispose();
      lipRingMat.dispose();
      liquidDomeGeo.dispose();
      liquidColGeo.dispose();
      liquidMat.dispose();
      coreDomeGeo.dispose();
      coreColGeo.dispose();
      coreMat.dispose();
      meniscusGeo.dispose();
      meniscusMat.dispose();
      darkRingGeo.dispose();
      darkRingMat.dispose();
      solidGeo.dispose();
      solidMat.dispose();
      pourGeo.dispose();
      pourMat.dispose();
      dropperTipGeo.dispose();
      dropperTipMat.dispose();
      dropperBulbGeo.dispose();
      dropperBulbMat.dispose();
      dropletGeo.dispose();
      dropletMat.dispose();
      stopperGeo.dispose();
      stopperMat.dispose();
      bubbleGeo.dispose();
      bubbleMat.dispose();
      splashGeo.dispose();
      splashMat.dispose();
      pptGeo.dispose();
      pptMat.dispose();
      fumePointsGeo.dispose();
      fumeMat.dispose();
      microScratchTex.dispose();
      liquidGradTex.dispose();
      sedimentBumpTex.dispose();
      smokeSpriteTex.dispose();
      heatWaveGeo.dispose();
      heatWaveMat.dispose();
      causticDisc.geometry.dispose();
      causticMat.dispose();
      benchRig.dispose();
      lampRig.dispose();
      bottleRig.dispose();
      stirRodRig.dispose();
      gradOverlay.dispose();
      fxPool.dispose();
      envTarget.dispose();
      composer?.dispose();
      renderer.dispose();
      if (container.contains(domElem)) {
        container.removeChild(domElem);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="w-full h-full min-h-[440px] cursor-grab active:cursor-grabbing select-none"
      data-testid="realistic-test-tube-canvas"
    />
  );
};