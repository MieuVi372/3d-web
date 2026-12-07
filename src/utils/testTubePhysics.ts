import * as THREE from 'three';

export type ChemicalPresetCategory = 'clear' | 'rich' | 'indicator';

export interface ChemicalVisualPreset {
  id: string;
  formula: string;
  name: string;
  category: ChemicalPresetCategory;
  colorHex: number;
  colorCss: string;
  isClear?: boolean;
}

/**
 * Strict 4-layer liquid & lighting rules so chemicals look deep, glossy, and never washed out
 */
export const LIQUID_LAYER_SPEC = {
  // Layer 1: Main liquid body
  mainRadius: 0.123,
  mainTransmission: 0.5, // <= 0.6 strictly (no pastel washout)
  mainThickness: 0.4,
  mainRoughness: 0.25, // >= 0.25 strictly
  attenuationDarken: 0.4, // 40% darker Beer-Lambert attenuation
  attenuationDistance: 0.15,
  emissiveIntensity: 0.15,

  // Layer 2: Dense inner core (always visible optical depth)
  coreRadius: 0.1,
  coreDarken: 0.5, // 50% darker
  coreOpacity: 0.6,
  coreRoughness: 0.35,

  // Layer 3: Meniscus top surface
  meniscusDarken: 0.2, // 20% darker
  meniscusRoughness: 0.25,

  // Layer 4: Two dark contrast rings (top meniscus + bottom curve)
  ringDarken: 0.6, // 60% darker
  ringRadius: 0.121,
  ringTubeRadius: 0.0045,

  // Scene constraints
  backgroundHex: 0x0f172a,
  maxTotalLightIntensity: 2.0,
  precipitateCount: 300,
  bubbleCount: 80,
  zoomMin: 2.0,
  zoomMax: 10.0,
} as const;

/**
 * 12 realistic laboratory chemical colors (2 transparent, 7 rich colored, 3 pH indicators)
 */
export const CHEMICAL_VISUAL_PRESETS: ChemicalVisualPreset[] = [
  // Transparent (2)
  {
    id: 'HCl',
    formula: 'HCl',
    name: 'Axit clohidric (trong suốt)',
    category: 'clear',
    colorHex: 0xe0f2fe,
    colorCss: '#E0F2FE',
    isClear: true,
  },
  {
    id: 'NaOH',
    formula: 'NaOH',
    name: 'Natri hidroxit (trong suốt)',
    category: 'clear',
    colorHex: 0xf0f9ff,
    colorCss: '#F0F9FF',
    isClear: true,
  },
  // Rich colored solutions (7)
  {
    id: 'CuSO4',
    formula: 'CuSO₄',
    name: 'Đồng(II) sunfat (xanh lam đậm)',
    category: 'rich',
    colorHex: 0x0284c7,
    colorCss: '#0284C7',
  },
  {
    id: 'FeCl3',
    formula: 'FeCl₃',
    name: 'Sắt(III) clorua (vàng nâu đậm)',
    category: 'rich',
    colorHex: 0xb45309,
    colorCss: '#B45309',
  },
  {
    id: 'FeSO4',
    formula: 'FeSO₄',
    name: 'Sắt(II) sunfat (xanh lục nhạt)',
    category: 'rich',
    colorHex: 0x65a30d,
    colorCss: '#65A30D',
  },
  {
    id: 'CuCl2',
    formula: 'CuCl₂',
    name: 'Đồng(II) clorua (xanh lục đậm)',
    category: 'rich',
    colorHex: 0x059669,
    colorCss: '#059669',
  },
  {
    id: 'KMnO4',
    formula: 'KMnO₄',
    name: 'Thuốc tím (tím đậm)',
    category: 'rich',
    colorHex: 0x6d28d9,
    colorCss: '#6D28D9',
  },
  {
    id: 'I2',
    formula: 'I₂',
    name: 'Dung dịch Iot (nâu vàng đậm)',
    category: 'rich',
    colorHex: 0x78350f,
    colorCss: '#78350F',
  },
  {
    id: 'K2Cr2O7',
    formula: 'K₂Cr₂O₇',
    name: 'Kali đicromat (cam đỏ đậm)',
    category: 'rich',
    colorHex: 0xea580c,
    colorCss: '#EA580C',
  },
  // Indicators (3)
  {
    id: 'Phenol',
    formula: 'Phenolphtalein',
    name: 'Phenolphtalein (hồng kiềm)',
    category: 'indicator',
    colorHex: 0xdb2777,
    colorCss: '#DB2777',
  },
  {
    id: 'LitmusAcid',
    formula: 'Quỳ axit',
    name: 'Chỉ thị quỳ môi trường axit (đỏ)',
    category: 'indicator',
    colorHex: 0xdc2626,
    colorCss: '#DC2626',
  },
  {
    id: 'LitmusBase',
    formula: 'Quỳ bazơ',
    name: 'Chỉ thị quỳ môi trường bazơ (xanh)',
    category: 'indicator',
    colorHex: 0x2563eb,
    colorCss: '#2563EB',
  },
];

export const PRECIPITATE_COLOR_MAP: Record<string, number> = {
  'Cu(OH)2': 0x38bdf8,
  'Fe(OH)3': 0xb45309,
  AgCl: 0xf1f5f9,
  BaSO4: 0xffffff,
  CaCO3: 0xf8fafc,
};

export const GAS_BUBBLE_COLOR_MAP: Record<string, number> = {
  H2: 0xffffff,
  CO2: 0xf1f5f9,
  Cl2: 0xfde68a,
  NO2: 0xb45309,
};

export type PrecipitateStage = 'burst' | 'suspend' | 'settle' | 'stable';

/**
 * 4-stage precipitate lifecycle: burst (0-0.45s) -> suspend (0.45-1.45s) -> settle (1.45-3.8s) -> stable (>=3.8s)
 */
export function getPrecipitateStage(elapsedSec: number): PrecipitateStage {
  if (elapsedSec < 0.45) return 'burst';
  if (elapsedSec < 1.45) return 'suspend';
  if (elapsedSec < 3.8) return 'settle';
  return 'stable';
}

export interface PrecipitateTimelineProfile {
  stageNum: 1 | 2 | 3 | 4 | 5;
  stageName: 'burst' | 'suspend' | 'brownian' | 'settle' | 'stable';
  activeCount: number;
  turbidity: number; // 0 (clear) .. 1 (cloudy)
  sedimentThickness: number;
  flashAlpha: number;
}

/** 5-stage precipitate lifecycle matching EduVerse FX choreography (0 -> 12s). */
export function getPrecipitateStageProfile(elapsedSec: number): PrecipitateTimelineProfile {
  const t = Math.max(0, elapsedSec);
  if (t < 0.5) {
    return {
      stageNum: 1,
      stageName: 'burst',
      activeCount: 20,
      turbidity: 0.15 + (t / 0.5) * 0.25,
      sedimentThickness: 0.02,
      flashAlpha: 1 - t / 0.5,
    };
  }
  if (t < 2.0) {
    const k = (t - 0.5) / 1.5;
    return {
      stageNum: 2,
      stageName: 'suspend',
      activeCount: Math.round(20 + 180 * k),
      turbidity: 0.4 + 0.25 * k,
      sedimentThickness: 0.03,
      flashAlpha: 0,
    };
  }
  if (t < 5.0) {
    const k = (t - 2.0) / 3.0;
    return {
      stageNum: 3,
      stageName: 'brownian',
      activeCount: Math.round(200 + 100 * k),
      turbidity: 0.65 - 0.1 * k,
      sedimentThickness: 0.04,
      flashAlpha: 0,
    };
  }
  if (t < 10.0) {
    const k = (t - 5.0) / 5.0;
    return {
      stageNum: 4,
      stageName: 'settle',
      activeCount: 300,
      turbidity: 0.55 - 0.37 * k,
      sedimentThickness: 0.04 + 0.04 * k,
      flashAlpha: 0,
    };
  }
  return {
    stageNum: 5,
    stageName: 'stable',
    activeCount: 300,
    turbidity: 0.05,
    sedimentThickness: 0.08,
    flashAlpha: 0,
  };
}

export interface BubbleTimelineProfile {
  stageNum: 1 | 2 | 3 | 4;
  activeCount: number;
  solidScale: number;
  rateMultiplier: number;
}

/** 4-stage gas evolution lifecycle (0 -> 12s): 10 -> 80 -> peak -> taper off. */
export function getBubbleStageProfile(elapsedSec: number): BubbleTimelineProfile {
  const t = Math.max(0, elapsedSec);
  if (t < 1.0) {
    return { stageNum: 1, activeCount: 10, solidScale: 1.0, rateMultiplier: 0.85 };
  }
  if (t < 3.0) {
    const k = (t - 1.0) / 2.0;
    return {
      stageNum: 2,
      activeCount: Math.round(10 + 70 * k),
      solidScale: 1.0 - 0.5 * k,
      rateMultiplier: 1.25,
    };
  }
  if (t < 8.0) {
    const k = (t - 3.0) / 5.0;
    return {
      stageNum: 3,
      activeCount: 80,
      solidScale: Math.max(0, 0.5 - 0.5 * k),
      rateMultiplier: 1.8,
    };
  }
  const k = Math.min(1, (t - 8.0) / 4.0);
  return {
    stageNum: 4,
    activeCount: Math.max(8, Math.round(80 * (1 - 0.75 * k))),
    solidScale: 0,
    rateMultiplier: 0.65,
  };
}

export interface ColorTimelineProfile {
  stageNum: 1 | 2 | 3 | 4;
  progress: number; // 0..1 smooth lerp
  metalCoating: number; // 0..1 for displacement
}

/** 4-stage color transition: instant (0.5s) for indicators, smooth (3-6s) for reactions. */
export function getColorStageProfile(
  elapsedSec: number,
  isIndicator: boolean = false
): ColorTimelineProfile {
  const t = Math.max(0, elapsedSec);
  if (isIndicator) {
    const p = Math.min(1, t / 0.5);
    return { stageNum: p < 1 ? 2 : 4, progress: p, metalCoating: 0 };
  }
  if (t < 0.5) return { stageNum: 1, progress: (t / 0.5) * 0.15, metalCoating: 0 };
  if (t < 3.0) {
    const k = (t - 0.5) / 2.5;
    return { stageNum: 2, progress: 0.15 + 0.6 * k, metalCoating: k * 0.35 };
  }
  if (t < 6.0) {
    const k = (t - 3.0) / 3.0;
    return { stageNum: 3, progress: 0.75 + 0.25 * k, metalCoating: 0.35 + 0.65 * k };
  }
  return { stageNum: 4, progress: 1.0, metalCoating: 1.0 };
}

export interface ExothermicTimelineProfile {
  stageNum: 1 | 2 | 3 | 4;
  emissive: number;
  steamFactor: number;
  heatWaveFactor: number;
}

/** 4-stage exothermic heat timeline (0 -> 10s). */
export function getExothermicStageProfile(
  elapsedSec: number,
  extreme: boolean = false
): ExothermicTimelineProfile {
  const t = Math.max(0, elapsedSec);
  if (t < 1.0) return { stageNum: 1, emissive: 0.2, steamFactor: 0.2, heatWaveFactor: 0.15 };
  if (t < 5.0) {
    return {
      stageNum: 2,
      emissive: extreme ? 0.55 : 0.4,
      steamFactor: 0.75,
      heatWaveFactor: 0.55,
    };
  }
  if (t < 7.0) {
    return {
      stageNum: 3,
      emissive: extreme ? 0.7 : 0.5,
      steamFactor: 1.0,
      heatWaveFactor: 0.9,
    };
  }
  const cool = Math.min(1, (t - 7.0) / 3.0);
  return {
    stageNum: 4,
    emissive: (extreme ? 0.7 : 0.5) * (1 - 0.8 * cool),
    steamFactor: 1.0 * (1 - 0.75 * cool),
    heatWaveFactor: 0.9 * (1 - 0.8 * cool),
  };
}

export interface GlowTimelineProfile {
  stageNum: 1 | 2 | 3 | 4;
  emissive: number;
  lightIntensity: number;
  smokeFactor: number;
}

/** 4-stage luminescence / combustion timeline (0 -> 15s). */
export function getGlowStageProfile(elapsedSec: number): GlowTimelineProfile {
  const t = Math.max(0, elapsedSec);
  if (t < 2.0) return { stageNum: 1, emissive: 0.2, lightIntensity: 0.3, smokeFactor: 0.25 };
  if (t < 6.0) return { stageNum: 2, emissive: 0.4, lightIntensity: 0.55, smokeFactor: 0.8 };
  if (t < 10.0) return { stageNum: 3, emissive: 0.5, lightIntensity: 0.8, smokeFactor: 1.0 };
  const fade = Math.min(1, (t - 10.0) / 5.0);
  return {
    stageNum: 4,
    emissive: 0.5 * (1 - 0.85 * fade),
    lightIntensity: 0.8 * (1 - 0.85 * fade),
    smokeFactor: 1.0 * (1 - 0.85 * fade),
  };
}

export interface StopperPressureResult {
  pressureAtm: number;
  popped: boolean;
}

export const STOPPER_POP_THRESHOLD_ATM = 2.2;

/**
 * Computes internal gas pressure inside a stoppered test tube.
 * Pressure builds when gas reactions occur or temperature exceeds 55°C; pops at >= 2.2 atm.
 */
export function computeStopperPressure(
  currentAtm: number,
  dtSec: number,
  hasGasGeneration: boolean,
  temperatureC: number,
  isStoppered: boolean
): StopperPressureResult {
  if (!isStoppered) {
    return { pressureAtm: 1.0, popped: false };
  }

  let rate = 0;
  if (hasGasGeneration) {
    rate += 0.58; // Gas evolution rapidly raises internal pressure
  }
  if (temperatureC > 55) {
    rate += (temperatureC - 55) * 0.015; // Thermal vapor expansion
  }

  const nextAtm =
    rate > 0
      ? Math.min(2.6, currentAtm + rate * dtSec)
      : Math.max(1.0, currentAtm - 0.12 * dtSec);

  return {
    pressureAtm: Number(nextAtm.toFixed(3)),
    popped: nextAtm >= STOPPER_POP_THRESHOLD_ATM,
  };
}

/**
 * S-curve titration color transition: faint tint before equivalence, sharp flip at equivalence drop count.
 */
export function computeTitrationColor(
  drops: number,
  baseColorHex: number,
  targetColorHex: number,
  equivalenceDrops: number = 5
): number {
  if (drops <= 0) return baseColorHex;
  const x = (drops - equivalenceDrops) * 1.45;
  const sigmoid = 1 / (1 + Math.exp(-x));
  return lerpHexColor(baseColorHex, targetColorHex, sigmoid);
}

/**
 * Generates a 2D closed profile of points for a LatheGeometry test tube:
 * - Total height: 1.2 units
 * - Outer radius: 0.15 units (diameter 0.30)
 * - Wall thickness: 0.02 units (inner radius 0.13)
 * - Rounded hemispherical bottom & gently flared mouth lip
 */
export function buildTestTubeLatheProfile(): THREE.Vector2[] {
  const outerR = 0.15;
  const innerR = 0.13;
  const totalH = 1.2;
  const flareStartH = 1.12;
  const flareOuterR = 0.172;
  const points: THREE.Vector2[] = [];

  const bottomSteps = 10;
  for (let i = 0; i <= bottomSteps; i++) {
    const theta = -Math.PI / 2 + (i / bottomSteps) * (Math.PI / 2);
    const r = Math.cos(theta) * outerR;
    const y = outerR + Math.sin(theta) * outerR;
    points.push(new THREE.Vector2(Math.max(0, r), Math.max(0, y)));
  }

  points.push(new THREE.Vector2(outerR, 0.65));
  points.push(new THREE.Vector2(outerR, flareStartH));

  // Flared borosilicate rim with crisp 0.005 thick beveled lip
  points.push(new THREE.Vector2(outerR + 0.007, 1.155));
  points.push(new THREE.Vector2(flareOuterR, 1.195));
  points.push(new THREE.Vector2(flareOuterR - 0.005, totalH));
  points.push(new THREE.Vector2(flareOuterR - 0.012, totalH - 0.004));
  points.push(new THREE.Vector2(innerR + 0.005, 1.175));

  points.push(new THREE.Vector2(innerR, flareStartH));
  points.push(new THREE.Vector2(innerR, 0.65));
  points.push(new THREE.Vector2(innerR, outerR));

  // Inner bottom curve arches slightly inward like hand-blown glass
  for (let i = bottomSteps; i >= 0; i--) {
    const theta = -Math.PI / 2 + (i / bottomSteps) * (Math.PI / 2);
    const r = Math.cos(theta) * innerR;
    const archLift = (1 - Math.cos(theta)) * 0.006;
    const y = outerR + Math.sin(theta) * innerR + archLift;
    points.push(new THREE.Vector2(Math.max(0, r), Math.max(0.02, y)));
  }

  return points;
}

/**
 * Computes concave meniscus + wave surface displacement Y for liquid top cap.
 */
export function computeMeniscusSurfaceY(
  x: number,
  z: number,
  maxRadius: number,
  time: number,
  shakeAmplitude: number = 0,
  pourRipple: number = 0
): number {
  const r = Math.sqrt(x * x + z * z);
  const normR = Math.min(1, r / Math.max(0.0001, maxRadius));

  // Concave meniscus climbing the borosilicate glass wall
  const meniscusHeight = -0.007 + 0.024 * Math.pow(normR, 2.7);

  // Subtle ambient capillary wave
  const idleWave =
    0.0038 * Math.sin(x * 24 + time * 2.2) * Math.cos(z * 24 + time * 1.9);

  // Inward wave + directional slosh on shake
  const shakeWave =
    shakeAmplitude > 0.0005
      ? shakeAmplitude *
        (0.026 * Math.sin((1 - normR) * 14 - time * 15) +
          0.034 * (x / Math.max(0.001, maxRadius)) * Math.sin(time * 16))
      : 0;

  // Outward concentric ring on pour / titration droplet impact
  const pourWave =
    pourRipple > 0.0005
      ? pourRipple * 0.018 * Math.cos(normR * 20 - time * 18) * Math.exp(-normR * 2.0)
      : 0;

  return meniscusHeight + idleWave + shakeWave + pourWave;
}

/**
 * Darkens a hex color by a factor (0..1) for 4-layer optical depth
 */
export function darkenHexColor(hex: number, factor: number = 0.4): number {
  const col = new THREE.Color(hex);
  col.multiplyScalar(Math.max(0, 1 - factor));
  return col.getHex();
}

/**
 * Lightens a hex color toward white by a percentage (0..1)
 */
export function lightenHexColor(hex: number, amount: number = 0.12): number {
  const col = new THREE.Color(hex);
  col.lerp(new THREE.Color(0xffffff), Math.min(1, Math.max(0, amount)));
  return col.getHex();
}

/**
 * Smoothly interpolates between two hex colors (0.5s color mixing & titration)
 */
export function lerpHexColor(fromHex: number, toHex: number, alpha: number): number {
  const t = Math.min(1, Math.max(0, alpha));
  const c1 = new THREE.Color(fromHex);
  const c2 = new THREE.Color(toHex);
  c1.lerp(c2, t);
  return c1.getHex();
}
