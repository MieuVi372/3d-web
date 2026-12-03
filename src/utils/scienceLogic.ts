/**
 * Pure calculation logic for EduVerse 3D (Math, Physics, Chemistry)
 * Decoupled from React UI and Three.js for deterministic testing.
 */

// MATH LOGIC
export function calculateRectangleArea(a: number, b: number): number {
  if (a < 0 || b < 0) return 0;
  return a * b;
}

export function calculateCubeVolume(a: number): number {
  if (a < 0) return 0;
  return Math.pow(a, 3);
}

export function calculateSphereVolume(r: number): number {
  if (r < 0) return 0;
  return (4 / 3) * Math.PI * Math.pow(r, 3);
}

export function calculateSphereSurfaceArea(r: number): number {
  if (r < 0) return 0;
  return 4 * Math.PI * Math.pow(r, 2);
}

export function calculateParabolaY(a: number, x: number): number {
  return a * Math.pow(x, 2);
}

export function calculateScaleBalanceAngle(leftMass: number, rightMass: number): number {
  const diff = rightMass - leftMass;
  // returns angle in radians, clamped between -0.35 and 0.35 rad (~20 deg)
  const maxAngle = 0.35;
  const sensitivity = 0.08;
  const rawAngle = diff * sensitivity;
  return Math.max(-maxAngle, Math.min(maxAngle, rawAngle));
}

// PHYSICS LOGIC
export function calculateOhmsCurrent(voltage: number, resistance: number): number {
  if (resistance <= 0) return 0;
  return Number((voltage / resistance).toFixed(2));
}

export function calculateElectricPower(voltage: number, current: number): number {
  return Number((voltage * current).toFixed(2));
}

export function calculateForce(mass: number, acceleration: number): number {
  if (mass < 0) return 0;
  return Number((mass * acceleration).toFixed(2));
}

export function calculateWaveDisplacement(
  amplitude: number,
  wavelength: number,
  frequency: number,
  x: number,
  time: number
): number {
  if (wavelength <= 0) return 0;
  const k = (2 * Math.PI) / wavelength;
  const omega = 2 * Math.PI * frequency;
  return amplitude * Math.sin(k * x - omega * time);
}

export function calculateMagneticForce(strength: number, distance: number): number {
  if (distance <= 0) return strength;
  return Number((strength / (distance * distance)).toFixed(3));
}

// HARMONIC OSCILLATION (DAO ĐỘNG ĐIỀU HÒA) LOGIC
export function calculateHarmonicDisplacement(A: number, omega: number, time: number, phi: number): number {
  return Number((A * Math.cos(omega * time + phi)).toFixed(4));
}

export function calculateHarmonicVelocity(A: number, omega: number, time: number, phi: number): number {
  return Number((-A * omega * Math.sin(omega * time + phi)).toFixed(4));
}

export function calculateHarmonicAcceleration(A: number, omega: number, time: number, phi: number): number {
  return Number((-omega * omega * (A * Math.cos(omega * time + phi))).toFixed(4));
}

export function calculateHarmonicPeriod(omega: number): number {
  if (omega <= 0) return 0;
  return Number(((2 * Math.PI) / omega).toFixed(3));
}

export function calculateHarmonicFrequency(omega: number): number {
  if (omega <= 0) return 0;
  return Number((omega / (2 * Math.PI)).toFixed(3));
}

export function calculateSimplePendulumAngle(alpha0Rad: number, omega: number, time: number, phi: number): number {
  return Number((alpha0Rad * Math.cos(omega * time + phi)).toFixed(4));
}

// CHEMISTRY LOGIC
export type MatterState = 'solid' | 'liquid' | 'gas';

export function getWaterMatterState(temperatureCelsius: number): MatterState {
  if (temperatureCelsius < 0) return 'solid';
  if (temperatureCelsius >= 100) return 'gas';
  return 'liquid';
}

export interface ReactionAtomCount {
  H?: number;
  O?: number;
  C?: number;
  N?: number;
  Na?: number;
  Cl?: number;
  Fe?: number;
  [key: string]: number | undefined;
}

export function checkWaterReactionBalanced(
  h2Molecules: number,
  o2Molecules: number,
  h2oMolecules: number
): { isBalanced: boolean; reactantAtoms: ReactionAtomCount; productAtoms: ReactionAtomCount } {
  const reactantAtoms: ReactionAtomCount = {
    H: h2Molecules * 2,
    O: o2Molecules * 2,
  };
  const productAtoms: ReactionAtomCount = {
    H: h2oMolecules * 2,
    O: h2oMolecules * 1,
  };

  const isBalanced =
    reactantAtoms.H === productAtoms.H &&
    reactantAtoms.O === productAtoms.O &&
    (reactantAtoms.H ?? 0) > 0 &&
    (reactantAtoms.O ?? 0) > 0;

  return { isBalanced, reactantAtoms, productAtoms };
}

// ATOM ELEMENT DEFINITIONS (with scientific radius, valence & physical colors)
export interface AtomInfo {
  symbol: string;
  name: string;
  radius: number; // scaled atomic radius
  valence: number; // typical bond capacity
  colorHex: number;
  colorCss: string;
  textColor: string;
  description: string;
}

export const ATOM_ELEMENTS: Record<string, AtomInfo> = {
  H: { symbol: 'H', name: 'Hydro', radius: 0.35, valence: 1, colorHex: 0xf1f5f9, colorCss: '#f1f5f9', textColor: '#0f172a', description: 'Bán kính nhỏ nhất, hóa trị I' },
  O: { symbol: 'O', name: 'Oxy', radius: 0.58, valence: 2, colorHex: 0xef4444, colorCss: '#ef4444', textColor: '#ffffff', description: 'Đỏ ruby, hóa trị II' },
  C: { symbol: 'C', name: 'Cacbon', radius: 0.52, valence: 4, colorHex: 0x1e293b, colorCss: '#1e293b', textColor: '#38bdf8', description: 'Đen than, hóa trị IV' },
  N: { symbol: 'N', name: 'Nitơ', radius: 0.48, valence: 3, colorHex: 0x2563eb, colorCss: '#2563eb', textColor: '#ffffff', description: 'Xanh dương, hóa trị III' },
  Na: { symbol: 'Na', name: 'Natri', radius: 0.72, valence: 1, colorHex: 0xa855f7, colorCss: '#a855f7', textColor: '#ffffff', description: 'Kim loại kiềm, nhường 1 e⁻' },
  Cl: { symbol: 'Cl', name: 'Clo', radius: 0.65, valence: 1, colorHex: 0x84cc16, colorCss: '#84cc16', textColor: '#0f172a', description: 'Halogen, nhận 1 e⁻' },
  Fe: { symbol: 'Fe', name: 'Sắt', radius: 0.68, valence: 3, colorHex: 0x94a3b8, colorCss: '#94a3b8', textColor: '#0f172a', description: 'Kim loại chuyển tiếp, hóa trị II/III' },
};

export interface ReactionPreset {
  id: string;
  level: number;
  title: string;
  productName: string;
  equation: string;
  requiredAtoms: Record<string, number>;
  expectedBondsCount: number;
  hint: string;
}

export const REACTION_PRESETS: ReactionPreset[] = [
  {
    id: 'rx-water',
    level: 1,
    title: 'Tổng hợp Nước',
    productName: 'Nước (H₂O)',
    equation: '2H₂ + O₂ → 2H₂O',
    requiredAtoms: { H: 2, O: 1 },
    expectedBondsCount: 2,
    hint: 'Nguyên tử Oxy (hóa trị II) cần liên kết với 2 nguyên tử Hydro (hóa trị I) tạo góc 104.5°.',
  },
  {
    id: 'rx-salt',
    level: 1,
    title: 'Tạo Muối Ăn',
    productName: 'Natri Clorua (NaCl)',
    equation: 'Na + Cl → NaCl',
    requiredAtoms: { Na: 1, Cl: 1 },
    expectedBondsCount: 1,
    hint: 'Na nhường 1 electron cho Cl tạo thành liên kết ion bền vững giữa Na⁺ và Cl⁻.',
  },
  {
    id: 'rx-co2',
    level: 2,
    title: 'Khí Cacbonic',
    productName: 'Khí Cacbonic (CO₂)',
    equation: 'C + O₂ → CO₂',
    requiredAtoms: { C: 1, O: 2 },
    expectedBondsCount: 2,
    hint: 'Cacbon (hóa trị IV) tạo 2 liên kết đôi với 2 nguyên tử Oxy (O=C=O).',
  },
  {
    id: 'rx-nh3',
    level: 2,
    title: 'Tổng hợp Amoniac',
    productName: 'Amoniac (NH₃)',
    equation: 'N₂ + 3H₂ → 2NH₃',
    requiredAtoms: { N: 1, H: 3 },
    expectedBondsCount: 3,
    hint: 'Nitơ (hóa trị III) ở trung tâm liên kết với 3 nguyên tử Hydro.',
  },
  {
    id: 'rx-ch4',
    level: 3,
    title: 'Khí Metan',
    productName: 'Metan (CH₄)',
    equation: 'C + 4H → CH₄',
    requiredAtoms: { C: 1, H: 4 },
    expectedBondsCount: 4,
    hint: 'Cacbon ở trung tâm liên kết tứ diện đều với 4 nguyên tử Hydro.',
  },
];

/**
 * Validates whether the workbench atoms and bonds match a target reaction preset
 */
export function validateReactionWorkbench(
  placedAtoms: { id: string; symbol: string }[],
  bonds: { from: string; to: string }[],
  preset: ReactionPreset
): { isValid: boolean; message: string } {
  // Count atoms on workbench
  const counts: Record<string, number> = {};
  placedAtoms.forEach((a) => {
    counts[a.symbol] = (counts[a.symbol] || 0) + 1;
  });

  // Verify atom counts
  for (const [sym, req] of Object.entries(preset.requiredAtoms)) {
    if ((counts[sym] || 0) < req) {
      return {
        isValid: false,
        message: `Thiếu nguyên tử ${sym}: Cần ít nhất ${req} nguyên tử ${sym} trên bàn ghép!`,
      };
    }
  }

  // Verify bond counts
  if (bonds.length < preset.expectedBondsCount) {
    return {
      isValid: false,
      message: `Chưa đủ liên kết: Cần nối ${preset.expectedBondsCount} liên kết giữa các nguyên tử!`,
    };
  }

  return {
    isValid: true,
    message: `Phản ứng hoàn tất! Đã tạo thành ${preset.productName} thành công.`,
  };
}

export interface MatchedReaction {
  matched: boolean;
  equation: string;
  name: string;
  message: string;
}

export function matchReactionByAtoms(atomSymbols: string[]): MatchedReaction {
  if (atomSymbols.length === 0) {
    return {
      matched: false,
      equation: '',
      name: '',
      message: 'Bàn ghép đang trống',
    };
  }

  const counts: Record<string, number> = {};
  atomSymbols.forEach((s) => {
    counts[s] = (counts[s] || 0) + 1;
  });

  const keys = Object.keys(counts);
  const h = counts.H || 0;
  const o = counts.O || 0;
  const c = counts.C || 0;
  const n = counts.N || 0;
  const na = counts.Na || 0;
  const cl = counts.Cl || 0;

  // Water: 2H + 1O or 4H + 2O
  if (keys.length === 2 && ((h === 2 && o === 1) || (h === 4 && o === 2))) {
    return {
      matched: true,
      equation: '2H₂ + O₂ → 2H₂O',
      name: 'Nước (H₂O)',
      message: 'Chính xác!',
    };
  }

  // Salt: 1Na + 1Cl
  if (keys.length === 2 && na === 1 && cl === 1) {
    return {
      matched: true,
      equation: 'Na + Cl → NaCl',
      name: 'Natri Clorua (NaCl)',
      message: 'Chính xác!',
    };
  }

  // Carbon dioxide: 1C + 2O
  if (keys.length === 2 && c === 1 && o === 2) {
    return {
      matched: true,
      equation: 'C + O₂ → CO₂',
      name: 'Khí Cacbonic (CO₂)',
      message: 'Chính xác!',
    };
  }

  // Ammonia: 1N + 3H or 2N + 6H
  if (keys.length === 2 && ((n === 1 && h === 3) || (n === 2 && h === 6))) {
    return {
      matched: true,
      equation: 'N₂ + 3H₂ → 2NH₃',
      name: 'Amoniac (NH₃)',
      message: 'Chính xác!',
    };
  }

  // Methane: 1C + 4H
  if (keys.length === 2 && c === 1 && h === 4) {
    return {
      matched: true,
      equation: 'C + 2H₂ → CH₄',
      name: 'Khí Metan (CH₄)',
      message: 'Chính xác!',
    };
  }

  return {
    matched: false,
    equation: '',
    name: '',
    message: 'Kiểm tra lại hóa trị',
  };
}

// ------------------------------------------------------------------
// EDUVERSE AI: NATURAL LANGUAGE PROBLEM PARSER & MODEL GENERATOR
// ------------------------------------------------------------------
export interface ParsedAiProblem {
  subject: 'math' | 'physics' | 'chemistry';
  topic: string;
  title: string;
  latexFormula: string;
  variables: Record<string, number>;
  steps: { title: string; explanation: string; calculation: string }[];
  followUps: { question: string; answer: string }[];
  templateId: 'harmonic' | 'circuit' | 'parabola' | 'bohr_atom' | 'water_molecule' | 'reaction';
}

export function parseNaturalLanguageProblem(input: string): ParsedAiProblem {
  const text = input.toLowerCase().trim();

  // 1. DAO ĐỘNG ĐIỀU HÒA (Harmonic Oscillation)
  if (
    text.includes('dao động') ||
    text.includes('điều hòa') ||
    text.includes('con lắc') ||
    text.includes('cos') ||
    text.includes('biên độ') ||
    text.includes('omega') ||
    text.includes('pha ban đầu')
  ) {
    // Extract A
    const aMatch = text.match(/a\s*=\s*([0-9.]+)/i) || text.match(/biên độ\s*([0-9.]+)/i);
    const A = aMatch ? parseFloat(aMatch[1]) : 0.8;

    // Extract omega
    let omega = 3.14;
    if (text.includes('2pi') || text.includes('2π')) {
      omega = 6.28;
    } else {
      const wMatch = text.match(/ω\s*=\s*([0-9.]+)/i) || text.match(/omega\s*=\s*([0-9.]+)/i);
      if (wMatch) omega = parseFloat(wMatch[1]);
    }

    // Extract phi
    let phi = 0;
    if (text.includes('pi/3') || text.includes('π/3')) phi = Number((Math.PI / 3).toFixed(2));
    else if (text.includes('pi/2') || text.includes('π/2')) phi = Number((Math.PI / 2).toFixed(2));
    else if (text.includes('pi') || text.includes('π')) phi = Number(Math.PI.toFixed(2));

    const T = calculateHarmonicPeriod(omega);
    const f = calculateHarmonicFrequency(omega);
    const vMax = Number((A * omega).toFixed(2));
    const aMax = Number((A * omega * omega).toFixed(2));

    return {
      subject: 'physics',
      topic: 'harmonic_oscillation',
      title: 'Dao Động Điều Hòa (Con Lắc Lò Xo & Con Lắc Đơn)',
      latexFormula: `x = ${A}\\cos(${omega}t ${phi > 0 ? '+ ' + phi : phi < 0 ? '- ' + Math.abs(phi) : ''})`,
      variables: { A, omega, phi, T, f, vMax, aMax },
      steps: [
        {
          title: 'Bước 1: Xác định các đại lượng đặc trưng',
          explanation: `Biên độ A = ${A} m, tần số góc ω = ${omega} rad/s, pha ban đầu φ = ${phi} rad.`,
          calculation: `T = 2π / ω = (2 × 3.1416) / ${omega} ≈ ${T} s | f = 1 / T ≈ ${f} Hz`,
        },
        {
          title: 'Bước 2: Viết phương trình dao động điều hòa',
          explanation: 'Dạng chuẩn của phương trình li độ là x = A·cos(ωt + φ).',
          calculation: `x = ${A} · cos(${omega}t ${phi >= 0 ? '+' : ''}${phi})`,
        },
        {
          title: 'Bước 3: Vận tốc và gia tốc cực đại',
          explanation: 'Vận tốc đạt cực đại tại vị trí cân bằng (x = 0). Gia tốc cực đại tại hai biên.',
          calculation: `v_max = ω·A = ${omega} × ${A} = ${vMax} m/s | a_max = ω²·A = ${aMax} m/s²`,
        },
      ],
      followUps: [
        {
          question: 'Tại sao φ lại quyết định trạng thái lúc t = 0?',
          answer: `Vì khi t = 0, x(0) = A·cos(φ). Nếu φ = 0 thì x(0) = A (ở biên dương). Nếu φ = π/2 thì x(0) = 0 và vật đang đi theo chiều âm.`,
        },
        {
          question: 'Mối liên hệ giữa con lắc lò xo và vòng tròn lượng giác là gì?',
          answer: 'Dao động điều hòa chính là hình chiếu của một chất điểm chuyển động tròn đều bán kính R = A, tốc độ góc ω lên trục đường kính Ox.',
        },
      ],
      templateId: 'harmonic',
    };
  }

  // 2. TOÁN HỌC: HÀM SỐ BẬC 2 / PARABOL
  if (
    text.includes('parabol') ||
    text.includes('bậc 2') ||
    text.includes('x^2') ||
    text.includes('x²') ||
    text.includes('hàm số')
  ) {
    const aMatch = text.match(/y\s*=\s*([0-9.-]+)\s*x/i) || text.match(/a\s*=\s*([0-9.-]+)/i);
    const a = aMatch ? parseFloat(aMatch[1]) : 1;
    const vertexY = 0;

    return {
      subject: 'math',
      topic: 'quadratic_function',
      title: 'Đồ Thị Hàm Bậc 2 Parabol y = ax²',
      latexFormula: `y = ${a}x^2`,
      variables: { a, vertexX: 0, vertexY },
      steps: [
        {
          title: 'Bước 1: Xác định hệ số và bề lõm',
          explanation: `Hệ số a = ${a}. Do ${a > 0 ? 'a > 0 nên bề lõm hướng lên trên' : 'a < 0 nên bề lõm úp xuống dưới'}.`,
          calculation: `Đỉnh Parabol: I(0, 0) | Trục đối xứng: x = 0 (trục tung Oy)`,
        },
        {
          title: 'Bước 2: Bảng giá trị đặc biệt',
          explanation: 'Tính các điểm đối xứng qua trục Oy để vẽ đồ thị.',
          calculation: `x = -2 → y = ${a * 4} | x = -1 → y = ${a} | x = 1 → y = ${a} | x = 2 → y = ${a * 4}`,
        },
        {
          title: 'Bước 3: Chiều biến thiên',
          explanation: a > 0 ? 'Hàm số nghịch biến trên (-∞, 0) và đồng biến trên (0, +∞).' : 'Hàm số đồng biến trên (-∞, 0) và nghịch biến trên (0, +∞).',
          calculation: `Giá trị ${a > 0 ? 'nhỏ nhất' : 'lớn nhất'} tại x = 0 là y = 0.`,
        },
      ],
      followUps: [
        {
          question: 'Điều gì xảy ra khi |a| càng lớn?',
          answer: 'Khi |a| càng lớn, hai nhánh parabol càng co hẹp và ôm sát vào trục tung Oy. Khi |a| nhỏ, parabol mở rộng ra hai bên.',
        },
      ],
      templateId: 'parabola',
    };
  }

  // 3. VẬT LÝ: ĐỊNH LUẬT ÔM / MẠCH ĐIỆN
  if (text.includes('ôm') || text.includes('ohm') || text.includes('điện trở') || text.includes('u =') || text.includes('hiệu điện thế')) {
    const uMatch = text.match(/u\s*=\s*([0-9.]+)/i);
    const rMatch = text.match(/r\s*=\s*([0-9.]+)/i);
    const U = uMatch ? parseFloat(uMatch[1]) : 12;
    const R = rMatch ? parseFloat(rMatch[1]) : 4;
    const I = calculateOhmsCurrent(U, R);
    const P = calculateElectricPower(U, I);

    return {
      subject: 'physics',
      topic: 'ohms_law',
      title: 'Định Luật Ôm Cho Đoạn Mạch Thuần Điện Trở',
      latexFormula: `I = \\frac{U}{R} = \\frac{${U}}{${R}} = ${I} A`,
      variables: { U, R, I, P },
      steps: [
        {
          title: 'Bước 1: Tóm tắt đề bài',
          explanation: `Hiệu điện thế U = ${U} V; Điện trở R = ${R} Ω.`,
          calculation: 'Mạch kín đơn giản chạy dòng 1 chiều',
        },
        {
          title: 'Bước 2: Áp dụng định luật Ôm',
          explanation: 'Cường độ dòng điện tỉ lệ thuận với hiệu điện thế và tỉ lệ nghịch với điện trở.',
          calculation: `I = U / R = ${U} / ${R} = ${I} A`,
        },
        {
          title: 'Bước 3: Tính công suất tỏa nhiệt Joule-Lenz',
          explanation: 'Công suất tiêu thụ trên điện trở biến đổi hoàn toàn thành nhiệt năng.',
          calculation: `P = U × I = ${U} × ${I} = ${P} W`,
        },
      ],
      followUps: [
        {
          question: 'Nếu tăng điện trở R lên gấp đôi thì dòng I thay đổi thế nào?',
          answer: `Vì I = U / R, nếu giữ nguyên U mà R tăng gấp đôi thì dòng điện I sẽ giảm đi một nửa.`,
        },
      ],
      templateId: 'circuit',
    };
  }

  // 4. HÓA HỌC: NGUYÊN TỬ BOHR / NGUYÊN TỐ
  if (text.includes('nguyên tử') || text.includes('bohr') || text.includes('proton') || text.includes('electron') || text.includes('z =')) {
    const zMatch = text.match(/z\s*=\s*([0-9]+)/i);
    const Z = zMatch ? parseInt(zMatch[1], 10) : 6;

    return {
      subject: 'chemistry',
      topic: 'bohr_atom',
      title: `Cấu Tạo Nguyên Tử Theo Mô Hình Bohr (Z = ${Z})`,
      latexFormula: `Z = p = e = ${Z}`,
      variables: { Z, p: Z, e: Z, n: Z },
      steps: [
        {
          title: 'Bước 1: Hạt nhân nguyên tử',
          explanation: `Hạt nhân gồm ${Z} proton mang điện tích dương và khoảng ${Z} neutron trung hòa xếp thành cụm đặc khít ở tâm.`,
          calculation: `Điện tích hạt nhân: +${Z}e`,
        },
        {
          title: 'Bước 2: Vỏ nguyên tử và các lớp orbital',
          explanation: `Có tổng cộng ${Z} electron mang điện tích âm chuyển động trên các quỹ đạo tròn quanh hạt nhân.`,
          calculation: `Lớp K (n=1): tối đa 2e | Lớp L (n=2): tối đa 8e | Lớp M (n=3): tối đa 18e`,
        },
        {
          title: 'Bước 3: Cấu hình electron',
          explanation: 'Các electron được điền từ phân mức năng lượng thấp đến cao.',
          calculation: Z <= 2 ? `1s^${Z}` : Z <= 10 ? `1s² 2s² 2p^${Z - 4}` : `[Ne] 3s...`,
        },
      ],
      followUps: [
        {
          question: 'Vì sao nguyên tử trung hòa về điện?',
          answer: 'Vì số hạt proton mang điện tích dương trong hạt nhân bằng đúng số hạt electron mang điện tích âm ở lớp vỏ: Z = p = e.',
        },
      ],
      templateId: 'bohr_atom',
    };
  }

  // 5. HÓA HỌC: PHẢN ỨNG TỔNG HỢP / NƯỚC / DUNG DỊCH (MẶC ĐỊNH HÓA)
  return {
    subject: 'chemistry',
    topic: 'reaction_synthesis',
    title: 'Phản Ứng Hóa Học & Cấu Tạo Phân Tử Nước H₂O',
    latexFormula: '2H_2 + O_2 \\longrightarrow 2H_2O',
    variables: { H: 4, O: 2, H2O: 2 },
    steps: [
      {
        title: 'Bước 1: Xác định chất tham gia và sản phẩm',
        explanation: 'Khí Hydro (H₂) tác dụng với khí Oxy (O₂) tạo thành Nước (H₂O).',
        calculation: 'Chất phản ứng: 2 phân tử H₂ + 1 phân tử O₂ → Sản phẩm: 2 phân tử H₂O',
      },
      {
        title: 'Bước 2: Định luật bảo toàn khối lượng',
        explanation: 'Tổng số nguyên tử của từng nguyên tố trước và sau phản ứng phải bằng nhau.',
        calculation: 'Vế trái: 4 nguyên tử H + 2 nguyên tử O = Vế phải: 4 nguyên tử H + 2 nguyên tử O',
      },
      {
        title: 'Bước 3: Hình học phân tử nước',
        explanation: 'Phân tử H₂O có cấu trúc gấp khúc do 2 cặp electron không liên kết của Oxy đẩy 2 liên kết O-H.',
        calculation: 'Góc liên kết H-O-H xấp xỉ 104.5°',
      },
    ],
    followUps: [
      {
        question: 'Tại sao góc liên kết H-O-H lại là 104.5° thay vì 109.5°?',
        answer: 'Nguyên tử Oxy có lai hóa sp³. Hai cặp electron không liên kết chiếm thể tích lớn hơn và tạo lực đẩy mạnh hơn, ép góc liên kết H-O-H từ 109.5° góc tứ diện chuẩn xuống còn 104.5°.',
      },
    ],
    templateId: 'water_molecule',
  };
}
