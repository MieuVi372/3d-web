/**
 * labPhysics — các hàm THUẦN (không three/DOM) cho phòng thí nghiệm hóa học:
 *   1) vạch chia mL khớp đúng hình học ống nghiệm trong RealisticTestTubeCanvas
 *   2) mô hình nhiệt: đèn cồn đốt nóng, tự nguội dần
 *   3) pH ước lượng + màu chỉ thị (quỳ tím, phenolphtalein, metyl da cam, vạn năng)
 */

// ---------------------------------------------------------------------------
// 1) Vạch chia mL — hằng số lấy từ RealisticTestTubeCanvas.tsx
//    (liquidRadius 0.123, tâm bán cầu đáy y=0.146, totalLiquidHeight = max(0.15, fill*0.96), fill ≤ 0.92)
// ---------------------------------------------------------------------------
export const TUBE_VOLUME = {
  radius: 0.123,
  centerY: 0.146,
  bottomY: 0.146 - 0.123,
  heightScale: 0.96,
  minVisibleHeight: 0.15,
  minVisibleFill: 0.015,
  maxFill: 0.92,
  capacityMl: 20,
} as const;

const { radius: R, centerY: CY, bottomY: BY } = TUBE_VOLUME;
const CYL_AREA = Math.PI * R * R;
const HEMI_VOL = (2 / 3) * Math.PI * R ** 3;

/** Thể tích (đơn vị cảnh³) chất lỏng tới độ cao y (tính từ đáy ống). */
function volumeAtHeight(h: number): number {
  if (h <= BY) return 0;
  if (h <= CY) {
    const c = h - BY; // chỏm cầu
    return (Math.PI * c * c * (3 * R - c)) / 3;
  }
  return HEMI_VOL + CYL_AREA * (h - CY);
}

const V_MAX = volumeAtHeight(TUBE_VOLUME.maxFill * TUBE_VOLUME.heightScale);

/** Độ cao mặt thoáng (đúng công thức của renderer). */
export const fillToHeight = (fill: number): number =>
  fill <= TUBE_VOLUME.minVisibleFill
    ? 0
    : Math.max(TUBE_VOLUME.minVisibleHeight, fill * TUBE_VOLUME.heightScale);

export const heightToMl = (h: number): number => (volumeAtHeight(h) / V_MAX) * TUBE_VOLUME.capacityMl;

/** Độ cao y ứng với V mL (nghịch đảo của heightToMl). */
export function mlToHeight(ml: number): number {
  const v = (Math.max(0, ml) / TUBE_VOLUME.capacityMl) * V_MAX;
  if (v >= HEMI_VOL) return CY + (v - HEMI_VOL) / CYL_AREA;
  let lo = 0;
  let hi: number = R; // chiều cao chỏm c ∈ [0, R]
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const vm = (Math.PI * mid * mid * (3 * R - mid)) / 3;
    if (vm < v) lo = mid;
    else hi = mid;
  }
  return BY + (lo + hi) / 2;
}

export const fillToMl = (fill: number): number => heightToMl(fillToHeight(fill));
export const mlToFill = (ml: number): number => mlToHeight(ml) / TUBE_VOLUME.heightScale;

export interface GraduationTick {
  ml: number;
  y: number; // toạ độ y trong hệ của testTubeGroup
  major: boolean; // vạch dài có số (mỗi 5 mL)
  label?: string;
}

/**
 * Danh sách vạch cho texture/mesh thang đo: ngắn mỗi 1 mL, dài + số mỗi 5 mL.
 * Bắt đầu từ 2 mL: renderer luôn vẽ nguyên bán cầu đáy (≈2 mL) nên lượng nhỏ hơn không thể hiển thị đúng.
 */
export function buildGraduationTicks(maxMl = TUBE_VOLUME.capacityMl, minMl = 2): GraduationTick[] {
  const ticks: GraduationTick[] = [];
  for (let ml = minMl; ml <= maxMl; ml++) {
    const major = ml % 5 === 0;
    ticks.push({ ml, y: mlToHeight(ml), major, label: major ? String(ml) : undefined });
  }
  return ticks;
}

// ---------------------------------------------------------------------------
// 2) Mô hình nhiệt: đèn cồn cấp công suất không đổi, nguội theo Newton, chặn ở điểm sôi
// ---------------------------------------------------------------------------
export interface ThermalOptions {
  lampOn: boolean;
  ambientC?: number; // 25
  heatCps?: number; // °C/giây khi đèn cháy (7 ≈ 11 s từ 25→100 °C)
  coolPerSec?: number; // hệ số nguội Newton (0.03 ≈ 100→40 °C trong ~50 s)
  boilC?: number; // 100: nước sôi thì nhiệt độ dừng tăng
  stopperedAndHot?: boolean; // dành cho gắn với computeStopperPressure
}

export function stepTemperature(tempC: number, dtSec: number, o: ThermalOptions): number {
  const ambient = o.ambientC ?? 25;
  const heat = o.lampOn ? o.heatCps ?? 7 : 0;
  const cool = (o.coolPerSec ?? 0.03) * (tempC - ambient);
  const next = tempC + (heat - cool) * dtSec;
  return Math.min(o.boilC ?? 100, Math.max(ambient - 10, next));
}

export const isBoiling = (tempC: number, boilC = 100): boolean => tempC >= boilC - 0.5;

// ---------------------------------------------------------------------------
// 3) pH ước lượng + màu chỉ thị
// ---------------------------------------------------------------------------
export interface PhInput {
  id: string;
  volumeMl: number;
  molarity: number; // mol/L
}

/** hệ số proton (axit) / hydroxit (bazơ) và pK cho chất yếu. Mở rộng theo REAGENTS_SHELF. */
export const ACID_BASE_TABLE: Record<string, { kind: 'acid' | 'base'; n: number; pK?: number }> = {
  HCl: { kind: 'acid', n: 1 },
  HNO3: { kind: 'acid', n: 1 },
  H2SO4: { kind: 'acid', n: 2 },
  CH3COOH: { kind: 'acid', n: 1, pK: 4.76 },
  NaOH: { kind: 'base', n: 1 },
  KOH: { kind: 'base', n: 1 },
  Ba_OH_2: { kind: 'base', n: 2 },
  NH3: { kind: 'base', n: 1, pK: 4.75 },
};

/** "Dung dịch 2M" → 2. Không có số mol/L → trả về fallback. */
export function parseMolarity(text: string | undefined, fallback = 1): number {
  const m = text?.match(/(\d+(?:[.,]\d+)?)\s*M\b/i);
  return m ? parseFloat(m[1].replace(',', '.')) : fallback;
}

/**
 * Ước lượng pH của hỗn hợp: cộng đương lượng axit/bazơ mạnh; chất yếu đứng một mình dùng pK.
 * Không có axit/bazơ nào → 7 (trung tính).
 */
export function estimatePH(items: PhInput[]): number {
  let hMol = 0; // mmol H⁺ (mL × mol/L = mmol)
  let ohMol = 0;
  let totalMl = 0;
  let weakOnly: { kind: 'acid' | 'base'; pK: number; c: number } | null = null;
  let strongOrMixed = false;

  for (const it of items) {
    const info = ACID_BASE_TABLE[it.id];
    totalMl += it.volumeMl;
    if (!info) continue;
    const mmol = it.volumeMl * it.molarity * info.n;
    if (info.kind === 'acid') hMol += mmol;
    else ohMol += mmol;
    if (info.pK !== undefined) weakOnly = { kind: info.kind, pK: info.pK, c: it.molarity };
    else strongOrMixed = true;
  }
  if (totalMl <= 0 || (hMol === 0 && ohMol === 0)) return 7;

  const lone = weakOnly as { kind: 'acid' | 'base'; pK: number; c: number } | null;
  if (lone && !strongOrMixed && (hMol === 0 || ohMol === 0)) {
    const pH = lone.kind === 'acid' ? 0.5 * (lone.pK - Math.log10(lone.c)) : 14 - 0.5 * (lone.pK - Math.log10(lone.c));
    return clamp(pH, 0, 14);
  }
  const net = (hMol - ohMol) / totalMl; // mol/L
  if (Math.abs(net) < 1e-9) return 7;
  return clamp(net > 0 ? -Math.log10(net) : 14 + Math.log10(-net), 0, 14);
}

export type IndicatorKind = 'litmus' | 'phenolphthalein' | 'methylOrange' | 'universal';

type Stop = [pH: number, hex: number];
const INDICATOR_STOPS: Record<IndicatorKind, Stop[]> = {
  // Quỳ tím: đỏ ≤4.5 → tím 6.5 → xanh ≥8.3
  litmus: [[4.5, 0xdc2626], [6.5, 0x7c3aed], [8.3, 0x2563eb]],
  // Phenolphtalein: không màu ≤8.2 → hồng sen 10
  phenolphthalein: [[8.2, 0xe0f2fe], [10, 0xdb2777]],
  // Metyl da cam: đỏ ≤3.1 → cam 3.8 → vàng ≥4.4
  methylOrange: [[3.1, 0xdc2626], [3.8, 0xf97316], [4.4, 0xfacc15]],
  // Vạn năng
  universal: [[1, 0xdc2626], [3, 0xf97316], [5, 0xfacc15], [7, 0x22c55e], [9, 0x3b82f6], [11, 0x6366f1], [13, 0x7c3aed]],
};

function lerpHex(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return (r << 16) | (g << 8) | bl;
}

export function indicatorColor(kind: IndicatorKind, pH: number): number {
  const stops = INDICATOR_STOPS[kind];
  if (pH <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (pH <= stops[i][0]) {
      const [p0, c0] = stops[i - 1];
      const [p1, c1] = stops[i];
      return lerpHex(c0, c1, (pH - p0) / (p1 - p0));
    }
  }
  return stops[stops.length - 1][1];
}

/** Phenolphtalein ở môi trường axit/trung tính là dung dịch trong suốt → dùng cho isClearLiquid. */
export const isIndicatorClear = (kind: IndicatorKind, pH: number): boolean =>
  kind === 'phenolphthalein' && pH <= 8.2;

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
