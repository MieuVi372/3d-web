import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshTransmissionMaterial, OrbitControls } from '@react-three/drei';
import {
  LIQUID_LAYER_SPEC,
  buildTestTubeLatheProfile,
  computeMeniscusSurfaceY,
  darkenHexColor,
  getBubbleStageProfile,
  getGlowStageProfile,
  getPrecipitateStageProfile,
} from '../utils/testTubePhysics';
import { isBoiling } from '../utils/labPhysics';
import type { HoverPreview, PourCommand } from './lab3d/createBottle';

export interface RealisticTestTubeProps {
  fillLevel: number; // 0..1
  liquidColorHex: number;
  isClearLiquid?: boolean;
  colorLerpSec?: number;
  pourColorHex?: number | null;
  isPouring?: boolean;
  pour?: PourCommand | null;
  hoverReagent?: HoverPreview | null;
  dragOver?: boolean;
  shakeNonce?: number;
  stirNonce?: number;
  temperatureC?: number;
  isHeating?: boolean;
  lampOn?: boolean;
  isGlowing?: boolean;
  glowColorHex?: number | null;
  glowPulseHz?: number;
  hasBubbles?: boolean;
  bubbleColorHex?: number;
  hasPrecipitate?: boolean;
  precipitateColorHex?: number;
  hasFumes?: boolean;
  fumeColorHex?: number;
  fumeDirection?: 'up' | 'down';
  solidColorHex?: number | null;
  solidDissolve?: boolean;
  solidCoatColorHex?: number | null;
  dropNonce?: number;
  dropColorHex?: number;
  showDropper?: boolean;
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

function buildPolarMeniscusGeometry(radius: number, radialSegs = 18, angularSegs = 48): THREE.BufferGeometry {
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

const CaptureBridge: React.FC<{
  onRegisterCapture?: (captureFn: () => string | null) => void;
}> = ({ onRegisterCapture }) => {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    onRegisterCapture?.(() => {
      try {
        gl.render(scene, camera);
        return gl.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    });
  }, [gl, scene, camera, onRegisterCapture]);
  return null;
};

/**
 * Fixed minimalist bench + simple 2-rod & 1-crossbar stand holding the single test tube
 */
const LabBenchAndStand: React.FC<{ lampOn: boolean }> = ({ lampOn }) => {
  return (
    <group>
      {/* Fixed Off-White Laboratory Workbench Top (grounded at bottom, never floating) */}
      <mesh position={[0, -0.78, 0]} receiveShadow>
        <boxGeometry args={[18, 0.36, 12]} />
        <meshStandardMaterial color="#E2E8F0" roughness={0.72} metalness={0.04} />
      </mesh>

      {/* Subtle darker bench trim mat directly under stand for crisp studio contrast */}
      <mesh position={[0, -0.598, -0.02]} receiveShadow>
        <boxGeometry args={[1.6, 0.008, 0.9]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.65} metalness={0.05} />
      </mesh>

      {/* Simple 2-Vertical-Rod + 1-Horizontal-Bar Stand behind & holding the single tube */}
      <group position={[0, 0, 0]}>
        {/* Wooden base block */}
        <mesh position={[0, -0.565, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.055, 0.34]} />
          <meshStandardMaterial color="#B08256" roughness={0.75} metalness={0.05} />
        </mesh>

        {/* Left vertical rod */}
        <mesh position={[-0.32, -0.1, -0.05]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.88, 24]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.28} metalness={0.8} />
        </mesh>

        {/* Right vertical rod */}
        <mesh position={[0.32, -0.1, -0.05]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.88, 24]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.28} metalness={0.8} />
        </mesh>

        {/* Single horizontal crossbar spanning between rods directly behind center tube */}
        <mesh position={[0, 0.24, -0.05]} castShadow>
          <boxGeometry args={[0.72, 0.036, 0.036]} />
          <meshStandardMaterial color="#8B5E3C" roughness={0.65} metalness={0.1} />
        </mesh>

        {/* Simple clamp collar hugging the center test tube */}
        <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.205, 0.014, 16, 48]} />
          <meshStandardMaterial color="#64748B" roughness={0.32} metalness={0.78} />
        </mesh>
      </group>

      {/* Subtle clean heating flame underneath tube ONLY when user clicks Alcohol Lamp */}
      {lampOn && (
        <group position={[0, -0.52, 0]}>
          <mesh position={[0, 0.04, 0]}>
            <coneGeometry args={[0.045, 0.11, 16]} />
            <meshBasicMaterial color="#FB923C" transparent opacity={0.85} depthWrite={false} />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <coneGeometry args={[0.024, 0.065, 16]} />
            <meshBasicMaterial color="#38BDF8" transparent opacity={0.9} depthWrite={false} />
          </mesh>
        </group>
      )}
    </group>
  );
};

interface LiquidProps {
  fillLevel: number;
  colorHex: number;
  isClearLiquid: boolean;
  colorLerpSec: number;
  isGlowing: boolean;
  glowColorHex: number | null;
  glowPulseHz: number;
  hasPrecipitate: boolean;
  shakeTimerRef: React.MutableRefObject<number>;
  pourRippleRef: React.MutableRefObject<number>;
  pptElapsedRef: React.MutableRefObject<number>;
  liveMetricsRef: React.MutableRefObject<{ fill: number; meniscusY: number; hasLiquid: boolean }>;
}

/**
 * Dedicated Liquid component: body (radius 0.122 < inner glass 0.13) + curved concave meniscus.
 */
const Liquid: React.FC<LiquidProps> = ({
  fillLevel,
  colorHex,
  isClearLiquid,
  colorLerpSec,
  isGlowing,
  glowColorHex,
  glowPulseHz,
  hasPrecipitate,
  shakeTimerRef,
  pourRippleRef,
  pptElapsedRef,
  liveMetricsRef,
}) => {
  const liquidRadius = 0.122;
  const groupRef = useRef<THREE.Group>(null);
  const colRef = useRef<THREE.Mesh>(null);
  const meniscusRef = useRef<THREE.Mesh>(null);
  const domeMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const colMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const meniscusMatRef = useRef<THREE.MeshPhysicalMaterial>(null);

  const meniscusGeo = useMemo(() => buildPolarMeniscusGeometry(liquidRadius, 18, 48), []);
  useEffect(() => {
    return () => {
      meniscusGeo.dispose();
    };
  }, [meniscusGeo]);

  const currentFillRef = useRef<number>(fillLevel);
  const currentColorRef = useRef<THREE.Color>(new THREE.Color(colorHex));
  const targetColorObj = useMemo(() => new THREE.Color(), []);
  const attenColorObj = useMemo(() => new THREE.Color(), []);
  const glowColorObj = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const t = state.clock.elapsedTime;

    const targetFill = Math.max(0, Math.min(0.92, fillLevel));
    currentFillRef.current = THREE.MathUtils.lerp(currentFillRef.current, targetFill, Math.min(1, dt * 6.5));
    const fill = currentFillRef.current;
    const hasLiquid = fill > 0.015;

    const lerpRate = 3.0 / Math.max(0.35, colorLerpSec || 0.5);
    targetColorObj.setHex(colorHex);
    currentColorRef.current.lerp(targetColorObj, Math.min(1, dt * lerpRate));

    const glowFactor = isGlowing ? 1 : 0;
    const glowPulse = glowFactor > 0 ? 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * (glowPulseHz || 1.0)) : 0;
    glowColorObj.setHex(glowColorHex ?? colorHex);

    const pptProf = hasLiquid && hasPrecipitate ? getPrecipitateStageProfile(pptElapsedRef.current) : null;
    attenColorObj.copy(currentColorRef.current).multiplyScalar(0.8);

    for (const mat of [domeMatRef.current, colMatRef.current]) {
      if (!mat) continue;
      mat.color.copy(currentColorRef.current);
      mat.emissive.copy(isGlowing ? glowColorObj : currentColorRef.current);
      mat.emissiveIntensity = isClearLiquid
        ? 0.02 + glowFactor * ((getGlowStageProfile(t % 15)?.emissive ?? 0.2) + glowPulse * 0.25)
        : 0.1 + glowFactor * 0.28;
      mat.attenuationColor.copy(attenColorObj);
      mat.roughness = 0.1 + (pptProf ? pptProf.turbidity * 0.22 : 0);
      mat.opacity = isClearLiquid ? 0.45 : hasPrecipitate ? 0.78 : 0.9;
    }

    if (meniscusMatRef.current) {
      meniscusMatRef.current.color.copy(currentColorRef.current);
      meniscusMatRef.current.emissive.copy(isGlowing ? glowColorObj : currentColorRef.current);
      meniscusMatRef.current.emissiveIntensity = isClearLiquid ? 0.04 : 0.14 + glowFactor * glowPulse * 0.25;
      meniscusMatRef.current.opacity = isClearLiquid ? 0.58 : 0.85;
    }

    if (groupRef.current) groupRef.current.visible = hasLiquid;

    const totalLiquidHeight = Math.max(0.15, fill * 0.96);
    const colHeight = Math.max(0.005, totalLiquidHeight - 0.146);
    const meniscusBaseY = Math.max(0.148, totalLiquidHeight);

    liveMetricsRef.current.fill = fill;
    liveMetricsRef.current.meniscusY = meniscusBaseY;
    liveMetricsRef.current.hasLiquid = hasLiquid;

    if (hasLiquid && colRef.current && meniscusRef.current) {
      colRef.current.visible = totalLiquidHeight > 0.15;
      colRef.current.scale.set(1, colHeight, 1);
      colRef.current.position.set(0, 0.146 + colHeight * 0.5, 0);

      meniscusRef.current.position.set(0, meniscusBaseY, 0);
      const posAttr = meniscusGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        const rNorm = Math.min(1, Math.hypot(vx, vz) / liquidRadius);
        const concaveCurve = -0.011 + 0.036 * Math.pow(rNorm, 2.4);
        const gentleRipple = Math.sin(t * 2.6 + vx * 24 + vz * 18) * 0.002;
        const dynamicWave =
          shakeTimerRef.current > 0.001 || pourRippleRef.current > 0.001
            ? computeMeniscusSurfaceY(vx, vz, liquidRadius, t, shakeTimerRef.current, pourRippleRef.current) * 0.6
            : 0;
        posAttr.setY(i, concaveCurve + gentleRipple + dynamicWave);
      }
      posAttr.needsUpdate = true;
      meniscusGeo.computeVertexNormals();
    }
  });

  return (
    <group ref={groupRef} visible={fillLevel > 0.015}>
      <mesh position={[0, 0.146, 0]} renderOrder={1}>
        <sphereGeometry args={[liquidRadius, 36, 18, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshPhysicalMaterial
          ref={domeMatRef}
          color={colorHex}
          transmission={0.7}
          thickness={0.5}
          ior={1.33}
          roughness={0.1}
          metalness={0}
          attenuationColor={darkenHexColor(colorHex, 0.2)}
          attenuationDistance={0.5}
          transparent
          opacity={isClearLiquid ? 0.45 : 0.9}
        />
      </mesh>

      <mesh ref={colRef} renderOrder={1}>
        <cylinderGeometry args={[liquidRadius, liquidRadius, 1.0, 36, 1, true]} />
        <meshPhysicalMaterial
          ref={colMatRef}
          color={colorHex}
          transmission={0.7}
          thickness={0.5}
          ior={1.33}
          roughness={0.1}
          metalness={0}
          attenuationColor={darkenHexColor(colorHex, 0.2)}
          attenuationDistance={0.5}
          transparent
          opacity={isClearLiquid ? 0.45 : 0.9}
        />
      </mesh>

      <mesh ref={meniscusRef} geometry={meniscusGeo} renderOrder={1}>
        <meshPhysicalMaterial
          ref={meniscusMatRef}
          color={colorHex}
          roughness={0.05}
          metalness={0.1}
          transmission={0.5}
          ior={1.33}
          transparent
          opacity={isClearLiquid ? 0.58 : 0.85}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
};

interface InnerSceneProps extends RealisticTestTubeProps {
  isSoftwareGl: boolean;
}

const SingleTestTubeHero: React.FC<InnerSceneProps> = (props) => {
  const { isSoftwareGl } = props;
  const tubeGroupRef = useRef<THREE.Group>(null);
  const pourStreamRef = useRef<THREE.Mesh>(null);
  const pourMatRef = useRef<THREE.MeshPhysicalMaterial>(null);
  const solidMeshRef = useRef<THREE.Mesh>(null);
  const solidMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const pptInstRef = useRef<THREE.InstancedMesh>(null);
  const pptMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const bubbleInstRef = useRef<THREE.InstancedMesh>(null);
  const bubbleMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const fumePointsRef = useRef<THREE.Points>(null);
  const fumeMatRef = useRef<THREE.PointsMaterial>(null);

  const liquidRadius = 0.122;
  const pptCount = isSoftwareGl ? 140 : LIQUID_LAYER_SPEC.precipitateCount;
  const bubbleCount = isSoftwareGl ? 40 : LIQUID_LAYER_SPEC.bubbleCount;
  const fumeCount = 36;

  // Geometries memoized cleanly
  const glassGeo = useMemo(() => new THREE.LatheGeometry(buildTestTubeLatheProfile(), 64), []);
  const smokeTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      grad.addColorStop(0, 'rgba(255,255,255,0.85)');
      grad.addColorStop(0.5, 'rgba(226,232,240,0.35)');
      grad.addColorStop(1, 'rgba(226,232,240,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  const fumeGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fumeCount * 3), 3));
    return g;
  }, []);

  useEffect(() => {
    return () => {
      glassGeo.dispose();
      smokeTex.dispose();
      fumeGeo.dispose();
    };
  }, [glassGeo, smokeTex, fumeGeo]);

  // Shared live liquid metrics (written by <Liquid>, read by bubbles / precipitate / pour stream)
  const liveMetricsRef = useRef({
    fill: props.fillLevel,
    meniscusY: Math.max(0.148, props.fillLevel * 0.96),
    hasLiquid: props.fillLevel > 0.015,
  });
  const solidColorObj = useMemo(() => new THREE.Color(props.solidColorHex ?? 0x94a3b8), []);
  const targetSolidColorObj = useMemo(() => new THREE.Color(), []);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const shakeTimerRef = useRef<number>(0);
  const pourRippleRef = useRef<number>(0);
  const pptElapsedRef = useRef<number>(0);
  const lastPourNonceRef = useRef<number>(0);
  const lastDropNonceRef = useRef<number>(0);

  const pptState = useMemo(
    () =>
      Array.from({ length: pptCount }, () => {
        const ang = Math.random() * Math.PI * 2;
        const rad = Math.sqrt(Math.random()) * (liquidRadius - 0.015);
        const floorOffset = Math.max(0, 0.146 - Math.sqrt(Math.max(0, liquidRadius * liquidRadius - rad * rad)));
        return {
          x: Math.cos(ang) * rad,
          z: Math.sin(ang) * rad,
          y: 0.35,
          burstDirX: Math.cos(ang) * (0.12 + Math.random() * 0.16),
          burstDirZ: Math.sin(ang) * (0.12 + Math.random() * 0.16),
          burstDirY: (Math.random() - 0.35) * 0.28,
          swirlPhase: Math.random() * Math.PI * 2,
          targetY: 0.032 + floorOffset + Math.random() * 0.04,
          fallSpeed: 0.09 + Math.random() * 0.08,
          scale: 0.67 + Math.random() * 0.9,
          rotX: Math.random() * Math.PI * 2,
          rotY: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 4.5,
        };
      }),
    [pptCount, liquidRadius]
  );

  const bubbleState = useMemo(
    () =>
      Array.from({ length: bubbleCount }, () => {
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
      }),
    [bubbleCount, liquidRadius]
  );

  const fumeState = useMemo(
    () =>
      Array.from({ length: fumeCount }, (_, idx) => ({
        angle: (idx / fumeCount) * Math.PI * 2 + Math.random() * 0.5,
        offsetR: Math.random() * 0.075,
        life: Math.random(),
        speed: 0.35 + Math.random() * 0.32,
      })),
    []
  );

  // Trigger shake & pour ripple when props change
  useEffect(() => {
    if ((props.shakeNonce ?? 0) > 0 || (props.stirNonce ?? 0) > 0) {
      shakeTimerRef.current = 1.0;
    }
  }, [props.shakeNonce, props.stirNonce]);

  useEffect(() => {
    if (props.pour && props.pour.nonce !== lastPourNonceRef.current) {
      lastPourNonceRef.current = props.pour.nonce;
      pourRippleRef.current = 1.0;
      const timer = window.setTimeout(() => {
        props.onPourImpact?.(props.pour!.nonce);
      }, 220);
      return () => window.clearTimeout(timer);
    }
  }, [props.pour, props.onPourImpact]);

  useEffect(() => {
    if ((props.dropNonce ?? 0) > lastDropNonceRef.current) {
      lastDropNonceRef.current = props.dropNonce ?? 0;
      pourRippleRef.current = 0.85;
    }
  }, [props.dropNonce]);

  useEffect(() => {
    if (props.hasPrecipitate) {
      pptElapsedRef.current = 0;
      for (let i = 0; i < pptState.length; i++) {
        pptState[i].y = Math.max(0.18, liveMetricsRef.current.fill * 0.65);
      }
    }
  }, [props.hasPrecipitate, props.precipitateColorHex, pptState]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const t = state.clock.elapsedTime;

    // 1. Shake spring on single center tube
    if (shakeTimerRef.current > 0) {
      shakeTimerRef.current = Math.max(0, shakeTimerRef.current - dt);
    }
    if (pourRippleRef.current > 0) {
      pourRippleRef.current = Math.max(0, pourRippleRef.current - dt * 1.4);
    }
    if (tubeGroupRef.current) {
      const sAmp = shakeTimerRef.current;
      tubeGroupRef.current.rotation.z = sAmp > 0 ? Math.sin(t * 28) * 0.055 * sAmp : 0;
      tubeGroupRef.current.position.x = sAmp > 0 ? Math.sin(t * 24) * 0.015 * sAmp : 0;
    }

    const { hasLiquid, meniscusY: meniscusBaseY } = liveMetricsRef.current;

    // 4. Pour stream animation when clicking chemical button
    if (pourStreamRef.current && pourMatRef.current) {
      pourStreamRef.current.visible = Boolean(props.isPouring);
      if (props.isPouring) {
        const streamTopY = 1.48;
        const streamBottomY = hasLiquid ? meniscusBaseY : 0.1;
        const h = Math.max(0.15, streamTopY - streamBottomY);
        pourStreamRef.current.scale.set(1, h, 1);
        pourStreamRef.current.position.set(0, streamBottomY + h * 0.5, 0);
        pourMatRef.current.color.setHex(props.pourColorHex ?? props.liquidColorHex);
      }
    }

    // 5. Solid metal / reagent chunk at bottom
    if (solidMeshRef.current && solidMatRef.current) {
      const showSolid = props.solidColorHex !== null && props.solidColorHex !== undefined;
      solidMeshRef.current.visible = showSolid;
      if (showSolid) {
        targetSolidColorObj.setHex(props.solidCoatColorHex ?? props.solidColorHex ?? 0x94a3b8);
        solidColorObj.lerp(targetSolidColorObj, Math.min(1, dt * 1.2));
        solidMatRef.current.color.copy(solidColorObj);
      }
    }

    // 6. Precipitate 300 icosahedron crystals
    if (pptInstRef.current && pptMatRef.current) {
      const showPpt = hasLiquid && Boolean(props.hasPrecipitate);
      pptInstRef.current.visible = showPpt;
      if (showPpt) {
        pptElapsedRef.current += dt;
        const prof = getPrecipitateStageProfile(pptElapsedRef.current);
        pptMatRef.current.color.setHex(props.precipitateColorHex ?? 0x0284c7);
        pptMatRef.current.emissive.setHex(props.precipitateColorHex ?? 0x0284c7);

        for (let i = 0; i < pptCount; i++) {
          const p = pptState[i];
          if (i >= prof.activeCount) {
            dummy.scale.set(0.0001, 0.0001, 0.0001);
            dummy.updateMatrix();
            pptInstRef.current.setMatrixAt(i, dummy.matrix);
            continue;
          }

          const settledY = Math.min(p.targetY, Math.max(0.032, meniscusBaseY - 0.04));
          if (prof.stageNum === 1) {
            p.x += p.burstDirX * dt * 0.35;
            p.z += p.burstDirZ * dt * 0.35;
            p.y += p.burstDirY * dt * 0.35;
          } else if (prof.stageNum <= 3) {
            const swirlSpeed = prof.stageNum === 2 ? 1.8 : 1.05;
            p.x += Math.cos(t * 2.2 + p.swirlPhase) * swirlSpeed * 0.012 * dt;
            p.z += Math.sin(t * 2.2 + p.swirlPhase) * swirlSpeed * 0.012 * dt;
            p.y -= p.fallSpeed * dt * (prof.stageNum === 2 ? 0.25 : 0.45);
          } else {
            p.y = Math.max(settledY, p.y - p.fallSpeed * dt * 1.15);
          }

          const rr = Math.hypot(p.x, p.z);
          if (rr > liquidRadius - 0.015) {
            const clampScale = (liquidRadius - 0.015) / rr;
            p.x *= clampScale;
            p.z *= clampScale;
          }
          p.y = Math.max(settledY, Math.min(meniscusBaseY - 0.02, p.y));

          const isSettled = p.y <= settledY + 0.006;
          if (!isSettled) {
            p.rotX += p.rotSpeed * dt;
            p.rotY += p.rotSpeed * 0.8 * dt;
          }
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(p.rotX, p.rotY, 0);
          dummy.scale.set(p.scale, isSettled ? p.scale * 0.8 : p.scale, p.scale);
          dummy.updateMatrix();
          pptInstRef.current.setMatrixAt(i, dummy.matrix);
        }
        pptInstRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 7. Gas bubbles rising to concave meniscus
    const boilingNow = hasLiquid && isBoiling(props.temperatureC ?? 25);
    const showBubbles = hasLiquid && (Boolean(props.hasBubbles) || boilingNow);
    if (bubbleInstRef.current && bubbleMatRef.current) {
      bubbleInstRef.current.visible = showBubbles;
      if (showBubbles) {
        const bProf = getBubbleStageProfile(t % 12);
        bubbleMatRef.current.color.setHex(props.bubbleColorHex ?? 0xffffff);
        for (let i = 0; i < bubbleCount; i++) {
          const b = bubbleState[i];
          if (!boilingNow && i >= bProf.activeCount) {
            dummy.scale.set(0.0001, 0.0001, 0.0001);
            dummy.updateMatrix();
            bubbleInstRef.current.setMatrixAt(i, dummy.matrix);
            continue;
          }
          b.y += b.speed * (boilingNow ? 1.5 : 1.0) * dt;
          if (b.y > meniscusBaseY - 0.01) {
            b.y = 0.045 + Math.random() * 0.04;
          }
          const wobbleX = Math.sin(t * b.wobbleFreq + b.wobblePhase) * 0.012;
          const wobbleZ = Math.cos(t * b.wobbleFreq * 0.9 + b.wobblePhase) * 0.012;
          const sc = b.scale * (0.75 + 0.45 * (b.y / Math.max(0.2, meniscusBaseY)));
          dummy.position.set(b.baseX + wobbleX, b.y, b.baseZ + wobbleZ);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(sc * 1.08, sc * 0.85, sc * 1.08);
          dummy.updateMatrix();
          bubbleInstRef.current.setMatrixAt(i, dummy.matrix);
        }
        bubbleInstRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // 8. Soft vapor / fumes when hot or gas fumes emitted
    const isHot = (props.temperatureC ?? 25) >= 55 || Boolean(props.lampOn);
    const showFumes = !props.isStoppered && (Boolean(props.hasFumes) || (hasLiquid && isHot));
    if (fumePointsRef.current && fumeMatRef.current) {
      fumePointsRef.current.visible = showFumes;
      if (showFumes) {
        fumeMatRef.current.color.setHex(props.hasFumes ? props.fumeColorHex ?? 0xb45309 : 0x94a3b8);
        fumeMatRef.current.opacity = props.hasFumes ? 0.5 : 0.28;
        const posAttr = fumeGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < fumeCount; i++) {
          const f = fumeState[i];
          f.life += f.speed * dt;
          if (f.life > 1) f.life = 0;
          const fy = 1.18 + f.life * 0.72;
          const spread = f.offsetR + f.life * 0.1;
          posAttr.setXYZ(
            i,
            Math.cos(f.angle + f.life * 1.4) * spread,
            fy,
            Math.sin(f.angle + f.life * 1.4) * spread
          );
        }
        posAttr.needsUpdate = true;
      }
    }
  });

  return (
    <group
      ref={tubeGroupRef}
      position={[0, -0.46, 0]}
      scale={1.32}
      onClick={(e) => {
        e.stopPropagation();
        props.onTubeClick?.();
      }}
    >
      {/* DEDICATED LIQUID COMPONENT (Body + Curved Concave Meniscus) */}
      <Liquid
        fillLevel={props.fillLevel}
        colorHex={props.liquidColorHex}
        isClearLiquid={Boolean(props.isClearLiquid)}
        colorLerpSec={props.colorLerpSec ?? 0.5}
        isGlowing={Boolean(props.isGlowing)}
        glowColorHex={props.glowColorHex ?? null}
        glowPulseHz={props.glowPulseHz ?? 1.0}
        hasPrecipitate={Boolean(props.hasPrecipitate)}
        shakeTimerRef={shakeTimerRef}
        pourRippleRef={pourRippleRef}
        pptElapsedRef={pptElapsedRef}
        liveMetricsRef={liveMetricsRef}
      />

      {/* Solid Metal Chunk (Zn / Fe / Cu) */}
      <mesh ref={solidMeshRef} position={[0.015, 0.06, -0.01]} visible={false} renderOrder={1}>
        <dodecahedronGeometry args={[0.032, 0]} />
        <meshStandardMaterial ref={solidMatRef} color="#94A3B8" roughness={0.45} metalness={0.65} />
      </mesh>

      {/* Precipitate Crystals */}
      <instancedMesh ref={pptInstRef} args={[undefined, undefined, pptCount]} visible={false} renderOrder={1}>
        <icosahedronGeometry args={[0.012, 0]} />
        <meshStandardMaterial ref={pptMatRef} color="#0284C7" roughness={0.68} metalness={0.05} />
      </instancedMesh>

      {/* Gas Bubbles */}
      <instancedMesh ref={bubbleInstRef} args={[undefined, undefined, bubbleCount]} visible={false} renderOrder={2}>
        <sphereGeometry args={[0.011, 10, 8]} />
        <meshStandardMaterial
          ref={bubbleMatRef}
          color="#FFFFFF"
          emissive="#FFFFFF"
          emissiveIntensity={0.2}
          roughness={0.06}
          metalness={0.2}
          transparent
          opacity={0.9}
        />
      </instancedMesh>

      {/* Animated Pouring Liquid Stream */}
      <mesh ref={pourStreamRef} visible={false} renderOrder={2}>
        <cylinderGeometry args={[0.014, 0.02, 1.0, 14]} />
        <meshPhysicalMaterial
          ref={pourMatRef}
          color={props.pourColorHex ?? props.liquidColorHex}
          transmission={0.7}
          roughness={0.1}
          transparent
          opacity={0.86}
        />
      </mesh>

      {/* Rubber Stopper when sealed */}
      {props.isStoppered && (
        <mesh position={[0, 1.18, 0]} castShadow>
          <cylinderGeometry args={[0.145, 0.118, 0.13, 32]} />
          <meshStandardMaterial color="#334155" roughness={0.78} metalness={0.05} />
        </mesh>
      )}

      {/* Vapor / Fume Particles */}
      <points ref={fumePointsRef} geometry={fumeGeo} visible={false}>
        <pointsMaterial
          ref={fumeMatRef}
          map={smokeTex}
          color="#94A3B8"
          size={0.22}
          transparent
          opacity={0.35}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {/* CRYSTAL-CLEAR GLASS TUBE (Drei MeshTransmissionMaterial — Step 3 exact spec) */}
      <mesh geometry={glassGeo} castShadow receiveShadow renderOrder={3}>
        <MeshTransmissionMaterial
          transmission={1}
          thickness={0.5}
          roughness={0}
          ior={1.5}
          chromaticAberration={0.05}
          backside={true}
          color="#ffffff"
          samples={isSoftwareGl ? 4 : 8}
          resolution={isSoftwareGl ? 256 : 512}
        />
      </mesh>
    </group>
  );
};

export const RealisticTestTubeCanvas: React.FC<RealisticTestTubeProps> = (props) => {
  const isSoftwareGl = useMemo(() => isSoftwareGlEnv(), []);

  return (
    <div
      className="w-full h-full min-h-[400px] cursor-grab active:cursor-grabbing select-none bg-[#F8FAFC]"
      data-testid="realistic-test-tube-canvas"
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0.36, 0.52, 3.25], fov: 35, near: 0.05, far: 40 }}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        {/* Bright ivory laboratory background (#F8FAFC) + matching distance fog */}
        <color attach="background" args={['#F8FAFC']} />
        <fog attach="fog" args={['#F8FAFC', 6.5, 16]} />

        {/* Studio Environment Map using Drei <Environment> + local <Lightformer> panels (zero external CDN errors) */}
        <Environment resolution={256} frames={1} environmentIntensity={1.15}>
          <Lightformer
            form="rect"
            intensity={2.4}
            color="#FFF8F0"
            position={[0, 4.5, 2]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[9, 5, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.8}
            color="#BAE6FD"
            position={[-4.5, 1.6, 0.8]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[6, 4.5, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#FFFFFF"
            position={[4.5, 1.6, 0.8]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[6, 4.5, 1]}
          />
          <Lightformer
            form="rect"
            intensity={2.0}
            color="#FFFFFF"
            position={[0, 1.8, -4.5]}
            scale={[8, 5, 1]}
          />
          <Lightformer
            form="rect"
            intensity={0.95}
            color="#E2E8F0"
            position={[0, -3.5, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[10, 10, 1]}
          />
        </Environment>

        {/* 3 Studio Lights: Warm white top, Cool pale blue left, White back rim */}
        <ambientLight intensity={0.35} color="#FFFFFF" />
        <directionalLight
          position={[2.2, 5.4, 2.5]}
          intensity={2.0}
          color="#FFF8F0"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
        />
        <directionalLight position={[-3.8, 2.2, 1.5]} intensity={1.1} color="#BAE6FD" />
        <directionalLight position={[0, 1.8, -3.5]} intensity={1.5} color="#FFFFFF" />
        <spotLight position={[0, 1.35, -2.8]} intensity={3.5} angle={0.65} penumbra={0.6} color="#FFFFFF" />

        {/* Fixed Lab Bench + 2-Rod 1-Bar Stand */}
        <LabBenchAndStand lampOn={Boolean(props.lampOn)} />

        {/* Single Hero Transparent Test Tube + Curved-Meniscus Liquid */}
        <SingleTestTubeHero {...props} isSoftwareGl={isSoftwareGl} />

        {/* Smooth camera orbit clamped cleanly above the lab bench */}
        <OrbitControls
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minDistance={1.9}
          maxDistance={6.5}
          minPolarAngle={0.35}
          maxPolarAngle={Math.PI * 0.49}
          target={[0, 0.28, 0]}
        />

        <CaptureBridge onRegisterCapture={props.onRegisterCapture} />
      </Canvas>
    </div>
  );
};
