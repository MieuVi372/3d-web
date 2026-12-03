/**
 * AI Auto-Detect Chemistry Reaction Engine (10 Reaction Groups + 5-Step Priority Decision)
 * Pure TypeScript module — zero DOM dependencies, fully unit-tested.
 */

export type SubstancePhysicalState = 'lỏng' | 'rắn' | 'khí';

export interface TubeSubstanceEntry {
  id: string;
  formula: string;
  name: string;
  volume: number; // Estimated volume/mol unit per pour (e.g., 0.25)
  order: number; // 1-based insertion order
  state: SubstancePhysicalState;
}

export type ReactionEffectKind =
  | 'precipitate'
  | 'color_change'
  | 'gas_bubble'
  | 'glow'
  | 'heat'
  | 'neutralization'
  | 'fume';

export interface AiReactionRecord {
  id: string;
  group: number; // 1..10
  groupLabel: string;
  reactants: [string, string];
  /**
   * Priority 1 (highest visibility) to 5 (gentle neutralization):
   * 1: Kết tủa
   * 2: Đổi màu mạnh / Phủ kim loại / Chỉ thị
   * 3: Sủi bọt khí / Tỏa khói
   * 4: Phát sáng / Tỏa nhiệt mạnh
   * 5: Trung hòa êm dịu
   */
  priority: 1 | 2 | 3 | 4 | 5;
  reactionTypeLabel: string;
  equation: string;
  title: string;
  observations: string[];
  explanation: string;
  effect: {
    kind: ReactionEffectKind;
    liquidColorHex: number;
    isClearLiquid?: boolean;
    colorLerpSec?: number; // e.g., 5s for Fe + CuSO4
    precipitateColorHex?: number;
    gasColorHex?: number;
    fumeColorHex?: number;
    fumeDirection?: 'up' | 'down';
    hasFumes?: boolean;
    hasBubbles?: boolean;
    isGlowing?: boolean;
    glowColorHex?: number;
    glowPulseHz?: number;
    solidDissolve?: boolean; // Scale 1 -> 0.3 over 10s
    solidCoatColorHex?: number; // Metal surface coating (e.g., red Cu or silver Ag)
    tempDeltaC: number;
  };
  friendlySuggestion?: string;
  safetyNote?: string;
}

export interface NonReactionRule {
  pair: [string, string];
  message: string;
  suggestion: string;
}

export interface FriendlyNotice {
  kind: 'no_reaction' | 'weak_reaction' | 'too_many' | 'unknown_chemical' | 'info';
  message: string;
  suggestion: string;
}

export interface AiScanResult {
  substances: TubeSubstanceEntry[];
  matchedReactions: AiReactionRecord[]; // Ranked by priority (1 -> 5)
  primaryReaction: AiReactionRecord | null;
  queuedReactions: AiReactionRecord[]; // Remaining reactions to run sequentially (3-5s apart)
  excessNote: string | null;
  friendlyNotice: FriendlyNotice | null;
}

export const ACID_IDS = new Set(['HCl', 'H2SO4', 'HNO3', 'CH3COOH']);
export const BASE_IDS = new Set(['NaOH', 'KOH', 'Ba_OH_2', 'NH3']);
export const NEUTRAL_SALT_IDS = new Set(['NaCl', 'Na2SO4', 'BaCl2', 'CaCl2', 'MgCl2', 'KI']);

/**
 * 10-Group Reaction Knowledge Base for AI Auto-Detection
 */
export const AI_REACTIONS_DB: AiReactionRecord[] = [
  // =========================================================================
  // NHÓM 1: KIM LOẠI + AXIT → MUỐI + H₂↑ (SỦI BỌT) — Priority 3
  // =========================================================================
  {
    id: 'g1_zn_hcl',
    group: 1,
    groupLabel: 'Kim loại + Axit',
    reactants: ['Zn', 'HCl'],
    priority: 3,
    reactionTypeLabel: 'Thế (sủi bọt khí H₂)',
    title: 'Kẽm tác dụng Axit HCl',
    equation: 'Zn + 2HCl → ZnCl₂ + H₂↑',
    observations: [
      '80 bọt khí H₂ nổi mạnh từ bề mặt viên kẽm',
      'Viên kẽm nhỏ dần và tan vào dung dịch',
      'Dung dịch hơi đục nhẹ, nhiệt kế tăng 6°C',
    ],
    explanation: 'Kẽm đứng trước Hydro nên đẩy được H⁺ thành khí H₂ thoát ra.',
    effect: {
      kind: 'gas_bubble',
      liquidColorHex: 0xf1f5f9,
      isClearLiquid: true,
      hasBubbles: true,
      gasColorHex: 0xffffff,
      solidDissolve: true,
      tempDeltaC: 6,
    },
  },
  {
    id: 'g1_fe_hcl',
    group: 1,
    groupLabel: 'Kim loại + Axit',
    reactants: ['Fe', 'HCl'],
    priority: 3,
    reactionTypeLabel: 'Thế (sủi bọt khí H₂)',
    title: 'Sắt tác dụng Axit HCl',
    equation: 'Fe + 2HCl → FeCl₂ + H₂↑',
    observations: [
      'Bọt khí H₂ thoát ra đều đặn quanh mảnh sắt',
      'Dung dịch chuyển dần sang màu xanh lục nhạt (FeCl₂)',
      'Mảnh sắt tan dần',
    ],
    explanation: 'Sắt phản ứng với HCl tạo muối sắt(II) clorua màu xanh nhạt và khí H₂.',
    effect: {
      kind: 'gas_bubble',
      liquidColorHex: 0x65a30d,
      colorLerpSec: 3.5,
      hasBubbles: true,
      gasColorHex: 0xffffff,
      solidDissolve: true,
      tempDeltaC: 5,
    },
  },
  {
    id: 'g1_mg_hcl',
    group: 1,
    groupLabel: 'Kim loại + Axit',
    reactants: ['Mg', 'HCl'],
    priority: 3,
    reactionTypeLabel: 'Thế (sủi bọt rất mạnh)',
    title: 'Magie tác dụng Axit HCl',
    equation: 'Mg + 2HCl → MgCl₂ + H₂↑',
    observations: [
      'Bọt khí H₂ sủi lên dữ dội khắp ống nghiệm',
      'Dải Mg tan rất nhanh kèm tỏa nhiệt (+12°C)',
      'Dung dịch trong suốt không màu',
    ],
    explanation: 'Magie có tính khử rất mạnh nên phản ứng mãnh liệt với axit HCl.',
    effect: {
      kind: 'gas_bubble',
      liquidColorHex: 0xe0f2fe,
      isClearLiquid: true,
      hasBubbles: true,
      gasColorHex: 0xffffff,
      solidDissolve: true,
      tempDeltaC: 12,
    },
  },
  {
    id: 'g1_al_hcl',
    group: 1,
    groupLabel: 'Kim loại + Axit',
    reactants: ['Al', 'HCl'],
    priority: 3,
    reactionTypeLabel: 'Thế (sủi bọt mạnh)',
    title: 'Nhôm tác dụng Axit HCl',
    equation: '2Al + 6HCl → 2AlCl₃ + 3H₂↑',
    observations: [
      'Bọt khí H₂ sủi mạnh quanh mảnh nhôm',
      'Mảnh nhôm mòn và tan dần',
      'Ống nghiệm ấm lên (+10°C)',
    ],
    explanation: 'Nhôm khử ion H⁺ tạo muối AlCl₃ không màu và khí H₂.',
    effect: {
      kind: 'gas_bubble',
      liquidColorHex: 0xf0f9ff,
      isClearLiquid: true,
      hasBubbles: true,
      gasColorHex: 0xffffff,
      solidDissolve: true,
      tempDeltaC: 10,
    },
  },
  {
    id: 'g1_zn_h2so4',
    group: 1,
    groupLabel: 'Kim loại + Axit',
    reactants: ['Zn', 'H2SO4'],
    priority: 3,
    reactionTypeLabel: 'Thế (sủi bọt khí H₂)',
    title: 'Kẽm tác dụng Axit H₂SO₄',
    equation: 'Zn + H₂SO₄ → ZnSO₄ + H₂↑',
    observations: [
      'Bọt khí H₂ không màu nổi liên tục từ viên kẽm',
      'Viên kẽm nhỏ dần, tỏa nhiệt nhẹ (+8°C)',
    ],
    explanation: 'Phản ứng điều chế khí H₂ kinh điển trong phòng thí nghiệm.',
    effect: {
      kind: 'gas_bubble',
      liquidColorHex: 0xe0f2fe,
      isClearLiquid: true,
      hasBubbles: true,
      gasColorHex: 0xffffff,
      solidDissolve: true,
      tempDeltaC: 8,
    },
  },
  {
    id: 'g1_fe_h2so4',
    group: 1,
    groupLabel: 'Kim loại + Axit',
    reactants: ['Fe', 'H2SO4'],
    priority: 3,
    reactionTypeLabel: 'Thế (sủi bọt khí H₂)',
    title: 'Sắt tác dụng Axit H₂SO₄',
    equation: 'Fe + H₂SO₄ → FeSO₄ + H₂↑',
    observations: [
      'Khí H₂ sủi bọt đều trên bề mặt sắt',
      'Dung dịch chuyển sang màu xanh lục nhạt (FeSO₄)',
    ],
    explanation: 'Sắt tan trong H₂SO₄ loãng tạo muối sắt(II) sunfat xanh nhạt.',
    effect: {
      kind: 'gas_bubble',
      liquidColorHex: 0x65a30d,
      colorLerpSec: 3.5,
      hasBubbles: true,
      gasColorHex: 0xffffff,
      solidDissolve: true,
      tempDeltaC: 7,
    },
  },

  // =========================================================================
  // NHÓM 2: KIM LOẠI + MUỐI → MUỐI MỚI + KIM LOẠI MỚI (ĐỔI MÀU + PHỦ KL) — Priority 2
  // =========================================================================
  {
    id: 'g2_fe_cuso4',
    group: 2,
    groupLabel: 'Kim loại + Muối',
    reactants: ['Fe', 'CuSO4'],
    priority: 2,
    reactionTypeLabel: 'Oxi hóa khử (phủ đồng + đổi màu)',
    title: 'Sắt đẩy Đồng khỏi CuSO₄',
    equation: 'Fe + CuSO₄ → FeSO₄ + Cu↓',
    observations: [
      'Viên sắt xám phủ lớp đồng đỏ cam bám quanh bề mặt',
      'Dung dịch xanh lam đậm nhạt dần sang xanh lục nhạt (FeSO₄) trong 5 giây',
    ],
    explanation: 'Sắt hoạt động hóa học mạnh hơn đồng nên đẩy Cu²⁺ thành kim loại Cu đỏ bám lên bề mặt Fe.',
    effect: {
      kind: 'color_change',
      liquidColorHex: 0x65a30d,
      colorLerpSec: 5.0,
      solidCoatColorHex: 0xd97706, // Red-orange copper coating
      tempDeltaC: 3,
    },
  },
  {
    id: 'g2_zn_cuso4',
    group: 2,
    groupLabel: 'Kim loại + Muối',
    reactants: ['Zn', 'CuSO4'],
    priority: 2,
    reactionTypeLabel: 'Oxi hóa khử (phủ đồng + đổi màu)',
    title: 'Kẽm đẩy Đồng khỏi CuSO₄',
    equation: 'Zn + CuSO₄ → ZnSO₄ + Cu↓',
    observations: [
      'Lớp đồng đỏ cam bám đầy bề mặt hạt kẽm',
      'Màu xanh lam của CuSO₄ nhạt dần sang trong suốt',
    ],
    explanation: 'Zn khử ion Cu²⁺ tạo kim loại Cu kết tủa đỏ bám vào viên kẽm.',
    effect: {
      kind: 'color_change',
      liquidColorHex: 0xe0f2fe,
      isClearLiquid: true,
      colorLerpSec: 5.0,
      solidCoatColorHex: 0xd97706,
      tempDeltaC: 5,
    },
  },
  {
    id: 'g2_mg_cuso4',
    group: 2,
    groupLabel: 'Kim loại + Muối',
    reactants: ['Mg', 'CuSO4'],
    priority: 2,
    reactionTypeLabel: 'Oxi hóa khử (phủ đồng + đổi màu)',
    title: 'Magie đẩy Đồng khỏi CuSO₄',
    equation: 'Mg + CuSO₄ → MgSO₄ + Cu↓',
    observations: [
      'Magie nhanh chóng phủ lớp đồng đỏ cam',
      'Dung dịch xanh lam nhạt màu nhanh chóng',
    ],
    explanation: 'Magie mạnh hơn đồng rất nhiều nên đẩy Cu ra khỏi muối nhanh.',
    effect: {
      kind: 'color_change',
      liquidColorHex: 0xe0f2fe,
      isClearLiquid: true,
      colorLerpSec: 4.0,
      solidCoatColorHex: 0xd97706,
      tempDeltaC: 8,
    },
  },
  {
    id: 'g2_cu_agno3',
    group: 2,
    groupLabel: 'Kim loại + Muối',
    reactants: ['Cu', 'AgNO3'],
    priority: 2,
    reactionTypeLabel: 'Oxi hóa khử (phủ bạc + đổi màu)',
    title: 'Đồng đẩy Bạc khỏi AgNO₃',
    equation: 'Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag↓',
    observations: [
      'Mảnh đồng đỏ được phủ tinh thể bạc trắng lấp lánh',
      'Dung dịch không màu chuyển dần sang xanh lam đậm Cu(NO₃)₂',
    ],
    explanation: 'Đồng mạnh hơn bạc nên đẩy ion Ag⁺ tạo kim loại Ag trắng và ion Cu²⁺ xanh lam.',
    effect: {
      kind: 'color_change',
      liquidColorHex: 0x0284c7,
      colorLerpSec: 5.0,
      solidCoatColorHex: 0xe2e8f0, // Silver coating
      tempDeltaC: 2,
    },
  },
  {
    id: 'g2_fe_agno3',
    group: 2,
    groupLabel: 'Kim loại + Muối',
    reactants: ['Fe', 'AgNO3'],
    priority: 2,
    reactionTypeLabel: 'Oxi hóa khử (phủ bạc)',
    title: 'Sắt đẩy Bạc khỏi AgNO₃',
    equation: 'Fe + 2AgNO₃ → Fe(NO₃)₂ + 2Ag↓',
    observations: [
      'Bề mặt sắt phủ lớp bạc trắng sáng',
      'Dung dịch ngả màu xanh lục nhạt',
    ],
    explanation: 'Sắt khử Ag⁺ thành Ag kim loại bám quanh viên sắt.',
    effect: {
      kind: 'color_change',
      liquidColorHex: 0x65a30d,
      colorLerpSec: 5.0,
      solidCoatColorHex: 0xe2e8f0,
      tempDeltaC: 3,
    },
  },

  // =========================================================================
  // NHÓM 3: MUỐI + BAZƠ → KẾT TỦA — Priority 1 (RÕ NHẤT)
  // =========================================================================
  {
    id: 'g3_cuso4_naoh',
    group: 3,
    groupLabel: 'Muối + Bazơ',
    reactants: ['CuSO4', 'NaOH'],
    priority: 1,
    reactionTypeLabel: 'Trao đổi (kết tủa xanh lam)',
    title: 'Tạo kết tủa Cu(OH)₂ xanh lam',
    equation: 'CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄',
    observations: [
      '300 hạt kết tủa xanh lam Cu(OH)₂ xuất hiện từ điểm tiếp xúc',
      'Kết tủa lắng xuống đáy ống nghiệm sau 2 giây',
      'Phần dung dịch phía trên trong dần',
    ],
    explanation: 'Ion Cu²⁺ kết hợp với OH⁻ tạo kết tủa xanh lam dạng keo Cu(OH)₂ không tan.',
    effect: {
      kind: 'precipitate',
      liquidColorHex: 0x0284c7,
      precipitateColorHex: 0x38bdf8,
      tempDeltaC: 2,
    },
  },
  {
    id: 'g3_fecl3_naoh',
    group: 3,
    groupLabel: 'Muối + Bazơ',
    reactants: ['FeCl3', 'NaOH'],
    priority: 1,
    reactionTypeLabel: 'Trao đổi (kết tủa nâu đỏ)',
    title: 'Tạo kết tủa Fe(OH)₃ nâu đỏ',
    equation: 'FeCl₃ + 3NaOH → Fe(OH)₃↓ + 3NaCl',
    observations: [
      '300 hạt kết tủa nâu đỏ Fe(OH)₃ xuất hiện dày đặc',
      'Khối kết tủa lắng xuống đáy ống nghiệm',
      'Dung dịch phía trên nhạt màu vàng nâu',
    ],
    explanation: 'Ion Fe³⁺ phản ứng với OH⁻ tạo kết tủa nâu đỏ đặc trưng Fe(OH)₃.',
    effect: {
      kind: 'precipitate',
      liquidColorHex: 0xb45309,
      precipitateColorHex: 0xb45309,
      tempDeltaC: 4,
    },
  },
  {
    id: 'g3_feso4_naoh',
    group: 3,
    groupLabel: 'Muối + Bazơ',
    reactants: ['FeSO4', 'NaOH'],
    priority: 1,
    reactionTypeLabel: 'Trao đổi (kết tủa xanh lục nhạt)',
    title: 'Tạo kết tủa Fe(OH)₂ xanh lục nhạt',
    equation: 'FeSO₄ + 2NaOH → Fe(OH)₂↓ + Na₂SO₄',
    observations: [
      'Xuất hiện kết tủa màu xanh lục nhạt (trắng xanh) Fe(OH)₂',
      'Các hạt kết tủa lơ lửng rồi lắng dần xuống đáy',
    ],
    explanation: 'Ion Fe²⁺ kết hợp với OH⁻ tạo Fe(OH)₂ không tan màu trắng xanh.',
    effect: {
      kind: 'precipitate',
      liquidColorHex: 0x65a30d,
      precipitateColorHex: 0x86efac,
      tempDeltaC: 3,
    },
  },
  {
    id: 'g3_mgcl2_naoh',
    group: 3,
    groupLabel: 'Muối + Bazơ',
    reactants: ['MgCl2', 'NaOH'],
    priority: 1,
    reactionTypeLabel: 'Trao đổi (kết tủa trắng)',
    title: 'Tạo kết tủa Mg(OH)₂ trắng',
    equation: 'MgCl₂ + 2NaOH → Mg(OH)₂↓ + 2NaCl',
    observations: [
      'Kết tủa trắng mịn Mg(OH)₂ lan tỏa khắp ống',
      'Hạt kết tủa lắng thành lớp trắng ở đáy ống',
    ],
    explanation: 'Ion Mg²⁺ kết hợp với OH⁻ tạo bazơ không tan màu trắng Mg(OH)₂.',
    effect: {
      kind: 'precipitate',
      liquidColorHex: 0xe0f2fe,
      isClearLiquid: true,
      precipitateColorHex: 0xffffff,
      tempDeltaC: 2,
    },
  },
  {
    id: 'g3_cucl2_naoh',
    group: 3,
    groupLabel: 'Muối + Bazơ',
    reactants: ['CuCl2', 'NaOH'],
    priority: 1,
    reactionTypeLabel: 'Trao đổi (kết tủa xanh lam)',
    title: 'CuCl₂ tạo kết tủa Cu(OH)₂ xanh lam',
    equation: 'CuCl₂ + 2NaOH → Cu(OH)₂↓ + 2NaCl',
    observations: [
      'Dung dịch xanh lục tạo ngay 300 hạt kết tủa xanh lam Cu(OH)₂',
      'Kết tủa lắng xuống đáy ống nghiệm',
    ],
    explanation: 'Ion Cu²⁺ từ CuCl₂ phản ứng với OH⁻ tạo kết tủa Cu(OH)₂ xanh lam.',
    effect: {
      kind: 'precipitate',
      liquidColorHex: 0x059669,
      precipitateColorHex: 0x38bdf8,
      tempDeltaC: 2,
    },
  },

  // =========================================================================
  // NHÓM 4: MUỐI + MUỐI → KẾT TỦA — Priority 1
  // =========================================================================
  {
    id: 'g4_agno3_nacl',
    group: 4,
    groupLabel: 'Muối + Muối',
    reactants: ['AgNO3', 'NaCl'],
    priority: 1,
    reactionTypeLabel: 'Trao đổi (kết tủa trắng AgCl)',
    title: 'Nhận biết Cl⁻ bằng AgNO₃',
    equation: 'AgNO₃ + NaCl → AgCl↓ + NaNO₃',
    observations: [
      '300 hạt kết tủa trắng vón AgCl xuất hiện tức thì',
      'Hạt trắng lắng thành lớp dày dưới đáy ống',
    ],
    explanation: 'Ion Ag⁺ gặp Cl⁻ tạo kết tủa trắng AgCl không tan trong axit.',
    effect: {
      kind: 'precipitate',
      liquidColorHex: 0xe0f2fe,
      isClearLiquid: true,
      precipitateColorHex: 0xf1f5f9,
      tempDeltaC: 1,
    },
  },
  {
    id: 'g4_agno3_hcl',
    group: 4,
    groupLabel: 'Muối + Axit (Kết tủa)',
    reactants: ['AgNO3', 'HCl'],
    priority: 1,
    reactionTypeLabel: 'Trao đổi (kết tủa trắng AgCl)',
    title: 'AgNO₃ tác dụng HCl tạo AgCl↓',
    equation: 'AgNO₃ + HCl → AgCl↓ + HNO₃',
    observations: [
      'Xuất hiện kết tủa trắng tuyết AgCl ngay lập tức',
      'Kết tủa lắng xuống đáy ống nghiệm',
    ],
    explanation: 'Ion Ag⁺ kết hợp Cl⁻ tạo kết tủa trắng AgCl bền vững.',
    effect: {
      kind: 'precipitate',
      liquidColorHex: 0xe0f2fe,
      isClearLiquid: true,
      precipitateColorHex: 0xf1f5f9,
      tempDeltaC: 1,
    },
  },
  {
    id: 'g4_bacl2_na2so4',
    group: 4,
    groupLabel: 'Muối + Muối',
    reactants: ['BaCl2', 'Na2SO4'],
    priority: 1,
    reactionTypeLabel: 'Trao đổi (kết tủa trắng BaSO₄)',
    title: 'Nhận biết SO₄²⁻ tạo BaSO₄↓',
    equation: 'BaCl₂ + Na₂SO₄ → BaSO₄↓ + 2NaCl',
    observations: [
      'Kết tủa trắng mịn như phấn BaSO₄ hình thành ngay',
      'Lắng dần thành lớp trắng tinh khiết ở đáy',
    ],
    explanation: 'Ion Ba²⁺ phản ứng với SO₄²⁻ tạo BaSO₄ kết tủa trắng rất bền.',
    effect: {
      kind: 'precipitate',
      liquidColorHex: 0xf0f9ff,
      isClearLiquid: true,
      precipitateColorHex: 0xffffff,
      tempDeltaC: 2,
    },
  },
  {
    id: 'g4_bacl2_h2so4',
    group: 4,
    groupLabel: 'Muối + Axit (Kết tủa)',
    reactants: ['BaCl2', 'H2SO4'],
    priority: 1,
    reactionTypeLabel: 'Trao đổi (kết tủa trắng BaSO₄)',
    title: 'BaCl₂ tác dụng H₂SO₄ tạo BaSO₄↓',
    equation: 'BaCl₂ + H₂SO₄ → BaSO₄↓ + 2HCl',
    observations: [
      'Tạo lớp kết tủa trắng mịn BaSO₄ không tan trong axit',
      'Tỏa nhiệt nhẹ (+6°C)',
    ],
    explanation: 'Phản ứng đặc trưng nhận biết ion sunfat SO₄²⁻.',
    effect: {
      kind: 'precipitate',
      liquidColorHex: 0xf0f9ff,
      isClearLiquid: true,
      precipitateColorHex: 0xffffff,
      tempDeltaC: 6,
    },
  },
  {
    id: 'g4_cacl2_na2co3',
    group: 4,
    groupLabel: 'Muối + Muối',
    reactants: ['CaCl2', 'Na2CO3'],
    priority: 1,
    reactionTypeLabel: 'Trao đổi (kết tủa trắng CaCO₃)',
    title: 'Tạo kết tủa đá vôi CaCO₃↓',
    equation: 'CaCl₂ + Na₂CO₃ → CaCO₃↓ + 2NaCl',
    observations: [
      'Kết tủa trắng CaCO₃ xuất hiện đều trong dung dịch',
      'Hạt lắng dần xuống đáy ống',
    ],
    explanation: 'Ion Ca²⁺ kết hợp CO₃²⁻ tạo canxi cacbonat CaCO₃ không tan.',
    effect: {
      kind: 'precipitate',
      liquidColorHex: 0xf0f9ff,
      isClearLiquid: true,
      precipitateColorHex: 0xf8fafc,
      tempDeltaC: 1,
    },
  },
  {
    id: 'g4_bacl2_na2co3',
    group: 4,
    groupLabel: 'Muối + Muối',
    reactants: ['BaCl2', 'Na2CO3'],
    priority: 1,
    reactionTypeLabel: 'Trao đổi (kết tủa trắng BaCO₃)',
    title: 'Tạo kết tủa BaCO₃ trắng',
    equation: 'BaCl₂ + Na₂CO₃ → BaCO₃↓ + 2NaCl',
    observations: [
      'Kết tủa trắng BaCO₃ hình thành tức thì',
      'Lắng xuống đáy tạo lớp trắng mịn',
    ],
    explanation: 'Ion Ba²⁺ gặp CO₃²⁻ tạo bari cacbonat BaCO₃ kết tủa trắng.',
    effect: {
      kind: 'precipitate',
      liquidColorHex: 0xf0f9ff,
      isClearLiquid: true,
      precipitateColorHex: 0xffffff,
      tempDeltaC: 1,
    },
  },

  // =========================================================================
  // NHÓM 5: MUỐI + AXIT → KHÍ — Priority 3
  // =========================================================================
  {
    id: 'g5_caco3_hcl',
    group: 5,
    groupLabel: 'Muối + Axit',
    reactants: ['CaCO3', 'HCl'],
    priority: 3,
    reactionTypeLabel: 'Trao đổi (sủi bọt khí CO₂)',
    title: 'Đá vôi CaCO₃ tan trong HCl',
    equation: 'CaCO₃ + 2HCl → CaCl₂ + CO₂↑ + H₂O',
    observations: [
      '80 bọt khí CO₂ sủi lên mạnh mẽ quanh viên đá vôi',
      'Viên đá vôi CaCO₃ tan nhỏ dần trong axit',
    ],
    explanation: 'Axit mạnh HCl đẩy axit yếu H₂CO₃ phân hủy thành khí CO₂ và nước.',
    effect: {
      kind: 'gas_bubble',
      liquidColorHex: 0xe0f2fe,
      isClearLiquid: true,
      hasBubbles: true,
      gasColorHex: 0xf1f5f9,
      solidDissolve: true,
      tempDeltaC: 3,
    },
  },
  {
    id: 'g5_na2co3_hcl',
    group: 5,
    groupLabel: 'Muối + Axit',
    reactants: ['Na2CO3', 'HCl'],
    priority: 3,
    reactionTypeLabel: 'Trao đổi (sủi bọt khí CO₂)',
    title: 'Na₂CO₃ sủi bọt khí CO₂ với HCl',
    equation: 'Na₂CO₃ + 2HCl → 2NaCl + CO₂↑ + H₂O',
    observations: [
      'Bọt khí CO₂ sủi lên mãnh liệt ngay khi tiếp xúc',
      'Dung dịch trong suốt sau phản ứng',
    ],
    explanation: 'Ion CO₃²⁻ nhận 2H⁺ tạo H₂CO₃ phân hủy thành CO₂↑ + H₂O.',
    effect: {
      kind: 'gas_bubble',
      liquidColorHex: 0xe0f2fe,
      isClearLiquid: true,
      hasBubbles: true,
      gasColorHex: 0xf1f5f9,
      tempDeltaC: 4,
    },
  },
  {
    id: 'g5_na2so3_hcl',
    group: 5,
    groupLabel: 'Muối + Axit',
    reactants: ['Na2SO3', 'HCl'],
    priority: 3,
    reactionTypeLabel: 'Trao đổi (sinh khí SO₂ mùi hắc)',
    title: 'Na₂SO₃ tác dụng HCl sinh SO₂↑',
    equation: 'Na₂SO₃ + 2HCl → 2NaCl + SO₂↑ + H₂O',
    observations: [
      'Sủi bọt khí SO₂ không màu có mùi hắc đặc trưng',
      'Hơi khí nhẹ bay lên từ miệng ống',
    ],
    explanation: 'Ion SO₃²⁻ tác dụng H⁺ tạo H₂SO₃ kém bền phân hủy thành SO₂↑ + H₂O.',
    effect: {
      kind: 'gas_bubble',
      liquidColorHex: 0xf0f9ff,
      isClearLiquid: true,
      hasBubbles: true,
      gasColorHex: 0xf1f5f9,
      hasFumes: true,
      fumeColorHex: 0xe2e8f0,
      fumeDirection: 'up',
      tempDeltaC: 3,
    },
    safetyNote: 'Khí SO₂ có mùi hắc gây kích ứng đường hô hấp.',
  },
  {
    id: 'g5_na2s_hcl',
    group: 5,
    groupLabel: 'Muối + Axit',
    reactants: ['Na2S', 'HCl'],
    priority: 3,
    reactionTypeLabel: 'Trao đổi (sinh khí H₂S)',
    title: 'Na₂S tác dụng HCl sinh H₂S↑',
    equation: 'Na₂S + 2HCl → 2NaCl + H₂S↑',
    observations: [
      'Sủi bọt khí H₂S không màu có mùi trứng thối đặc trưng',
      'Dung dịch trong suốt',
    ],
    explanation: 'Axit HCl đẩy khí sunfuhidric H₂S ra khỏi muối Na₂S.',
    effect: {
      kind: 'gas_bubble',
      liquidColorHex: 0xf0f9ff,
      isClearLiquid: true,
      hasBubbles: true,
      gasColorHex: 0xf1f5f9,
      hasFumes: true,
      fumeColorHex: 0xfef3c7,
      fumeDirection: 'up',
      tempDeltaC: 2,
    },
    safetyNote: 'Khí H₂S rất độc, có mùi trứng thối đặc trưng!',
  },

  // =========================================================================
  // NHÓM 6: AXIT + BAZƠ → MUỐI + H₂O (TRUNG HÒA) — Priority 5 (ÊM DỊU)
  // =========================================================================
  {
    id: 'g6_hcl_naoh',
    group: 6,
    groupLabel: 'Axit + Bazơ (Trung hòa)',
    reactants: ['HCl', 'NaOH'],
    priority: 5,
    reactionTypeLabel: 'Trung hòa (tỏa nhiệt nhẹ)',
    title: 'Trung hòa HCl và NaOH',
    equation: 'HCl + NaOH → NaCl + H₂O',
    observations: [
      'Không có kết tủa hay bọt khí rõ ràng',
      'Nhiệt kế tăng nhẹ +3°C do tỏa nhiệt trung hòa',
      'Nếu có Phenolphtalein, màu hồng sẽ biến mất về trong suốt',
    ],
    explanation: 'Phản ứng trung hòa giữa ion H⁺ và OH⁻ tạo thành nước trung tính.',
    effect: {
      kind: 'neutralization',
      liquidColorHex: 0xe0f2fe,
      isClearLiquid: true,
      tempDeltaC: 3,
    },
    friendlySuggestion: 'Thêm Phenolphtalein vào trước sẽ thấy đổi màu hồng → mất màu thú vị hơn!',
  },
  {
    id: 'g6_h2so4_naoh',
    group: 6,
    groupLabel: 'Axit + Bazơ (Trung hòa)',
    reactants: ['H2SO4', 'NaOH'],
    priority: 5,
    reactionTypeLabel: 'Trung hòa (tỏa nhiệt)',
    title: 'Trung hòa H₂SO₄ và NaOH',
    equation: 'H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O',
    observations: [
      'Dung dịch trong suốt, nhiệt kế tăng rõ (+12°C)',
      'Ống nghiệm ấm lên do nhiệt trung hòa',
    ],
    explanation: 'H₂SO₄ trung hòa hoàn toàn dung dịch kiềm NaOH tạo muối Na₂SO₄ và nước.',
    effect: {
      kind: 'neutralization',
      liquidColorHex: 0xe0f2fe,
      isClearLiquid: true,
      tempDeltaC: 12,
    },
    friendlySuggestion: 'Thử thêm Quỳ tím hoặc Phenolphtalein để nhìn rõ sự chuyển đổi pH nhé!',
  },
  {
    id: 'g6_hcl_koh',
    group: 6,
    groupLabel: 'Axit + Bazơ (Trung hòa)',
    reactants: ['HCl', 'KOH'],
    priority: 5,
    reactionTypeLabel: 'Trung hòa (tỏa nhiệt nhẹ)',
    title: 'Trung hòa HCl và KOH',
    equation: 'HCl + KOH → KCl + H₂O',
    observations: [
      'Dung dịch vẫn trong suốt, không sủi bọt',
      'Nhiệt độ tăng nhẹ +4°C',
    ],
    explanation: 'Axit HCl và bazơ mạnh KOH trung hòa tạo muối KCl tan trong nước.',
    effect: {
      kind: 'neutralization',
      liquidColorHex: 0xf0f9ff,
      isClearLiquid: true,
      tempDeltaC: 4,
    },
    friendlySuggestion: 'Thêm Phenolphtalein vào KOH trước rồi rót HCl sẽ thấy màu hồng biến mất!',
  },

  // =========================================================================
  // NHÓM 7: OXI HÓA MẠNH — ĐỔI MÀU / TỎA KHÓI — Priority 2
  // =========================================================================
  {
    id: 'g7_fe_cl2',
    group: 7,
    groupLabel: 'Oxi hóa mạnh',
    reactants: ['Fe', 'Cl2'],
    priority: 2,
    reactionTypeLabel: 'Oxi hóa khử (đổi màu nâu đỏ)',
    title: 'Sắt cháy trong khí Clo tạo FeCl₃',
    equation: '2Fe + 3Cl₂ → 2FeCl₃',
    observations: [
      'Khói màu nâu đỏ của FeCl₃ hình thành mạnh',
      'Dung dịch/sản phẩm chuyển sang màu nâu đỏ đậm (#B45309)',
      'Khí Clo vàng nặng tràn xuống quanh thành ống',
    ],
    explanation: 'Clo là chất oxi hóa mạnh đưa Sắt lên số oxi hóa cao nhất +3 tạo FeCl₃.',
    effect: {
      kind: 'color_change',
      liquidColorHex: 0xb45309,
      colorLerpSec: 3.0,
      hasFumes: true,
      fumeColorHex: 0xb45309,
      fumeDirection: 'down',
      tempDeltaC: 24,
    },
  },
  {
    id: 'g7_cu_cl2',
    group: 7,
    groupLabel: 'Oxi hóa mạnh',
    reactants: ['Cu', 'Cl2'],
    priority: 2,
    reactionTypeLabel: 'Oxi hóa khử (đổi màu)',
    title: 'Đồng phản ứng khí Clo tạo CuCl₂',
    equation: 'Cu + Cl₂ → CuCl₂',
    observations: [
      'Xuất hiện màu nâu vàng rồi hóa xanh lục đậm CuCl₂',
      'Khí Clo vàng lục nặng chìm xuống quanh ống',
    ],
    explanation: 'Khí Clo oxi hóa Đồng kim loại tạo muối đồng(II) clorua.',
    effect: {
      kind: 'color_change',
      liquidColorHex: 0x059669,
      colorLerpSec: 3.5,
      hasFumes: true,
      fumeColorHex: 0xfde68a,
      fumeDirection: 'down',
      tempDeltaC: 20,
    },
  },
  {
    id: 'g7_feso4_cl2',
    group: 7,
    groupLabel: 'Oxi hóa mạnh',
    reactants: ['FeSO4', 'Cl2'],
    priority: 2,
    reactionTypeLabel: 'Oxi hóa khử (xanh nhạt → vàng nâu)',
    title: 'Clo oxi hóa Fe²⁺ thành Fe³⁺',
    equation: '6FeSO₄ + 3Cl₂ → 2Fe₂(SO₄)₃ + 2FeCl₃',
    observations: [
      'Dung dịch xanh lục nhạt chuyển dần sang vàng nâu đậm (#B45309)',
      'Khí Clo vàng lục bị hấp thụ dần',
    ],
    explanation: 'Cl₂ oxi hóa ion Fe²⁺ (xanh nhạt) lên ion Fe³⁺ (vàng nâu).',
    effect: {
      kind: 'color_change',
      liquidColorHex: 0xb45309,
      colorLerpSec: 4.5,
      hasFumes: true,
      fumeColorHex: 0xfde68a,
      fumeDirection: 'down',
      tempDeltaC: 8,
    },
  },
  {
    id: 'g7_kmno4_hcl',
    group: 7,
    groupLabel: 'Oxi hóa mạnh',
    reactants: ['KMnO4', 'HCl'],
    priority: 2,
    reactionTypeLabel: 'Oxi hóa khử (mất màu + khí Cl₂)',
    title: 'Điều chế khí Clo từ KMnO₄ + HCl',
    equation: '2KMnO₄ + 16HCl → 2KCl + 2MnCl₂ + 5Cl₂↑ + 8H₂O',
    observations: [
      'Màu tím đậm của KMnO₄ nhạt dần sang vàng nhạt',
      'Khí Clo màu vàng lục nặng hơn không khí tràn xuống quanh miệng ống',
    ],
    explanation: 'Mn(+7) trong thuốc tím oxi hóa Cl⁻ tạo khí Cl₂ vàng lục.',
    effect: {
      kind: 'fume',
      liquidColorHex: 0xfef9c3,
      hasFumes: true,
      fumeColorHex: 0xfde68a,
      fumeDirection: 'down',
      hasBubbles: true,
      gasColorHex: 0xfde68a,
      tempDeltaC: 16,
    },
    safetyNote: 'Khí Cl₂ rất độc, chỉ mô phỏng trong tủ hút!',
  },
  {
    id: 'g7_cu_hno3',
    group: 7,
    groupLabel: 'Oxi hóa mạnh',
    reactants: ['Cu', 'HNO3'],
    priority: 2,
    reactionTypeLabel: 'Oxi hóa khử (khí NO₂ nâu đỏ)',
    title: 'Đồng tác dụng HNO₃ đặc sinh NO₂',
    equation: 'Cu + 4HNO₃ → Cu(NO₃)₂ + 2NO₂↑ + 2H₂O',
    observations: [
      'Dung dịch chuyển sang màu xanh lục đậm',
      'Khói khí NO₂ màu nâu đỏ nặng tràn xuống quanh thành ống',
      'Tỏa nhiệt mạnh (+35°C)',
    ],
    explanation: 'HNO₃ đặc oxi hóa Đồng lên Cu²⁺ và giải phóng khí NO₂ nâu đỏ độc.',
    effect: {
      kind: 'fume',
      liquidColorHex: 0x059669,
      hasFumes: true,
      fumeColorHex: 0xb45309,
      fumeDirection: 'down',
      hasBubbles: true,
      gasColorHex: 0xb45309,
      solidDissolve: true,
      tempDeltaC: 35,
    },
    safetyNote: 'Khí NO₂ màu nâu đỏ cực độc cho phổi!',
  },

  // =========================================================================
  // NHÓM 8: ĐẶC BIỆT — PHÁT SÁNG / TỎA NHIỆT MẠNH — Priority 4
  // =========================================================================
  {
    id: 'g8_p_o2',
    group: 8,
    groupLabel: 'Đặc biệt (Phát sáng)',
    reactants: ['P_white', 'O2'],
    priority: 4,
    reactionTypeLabel: 'Phát sáng hóa học (Oxi hóa)',
    title: 'Photpho trắng phát quang trong O₂',
    equation: '4P + 5O₂ → 2P₂O₅',
    observations: [
      'Ống nghiệm phát sáng xanh lục rực rỡ nhấp nhô (2Hz)',
      'Đám khói trắng dày đặc P₂O₅ bay lên từ miệng ống',
      'Tỏa nhiệt mạnh (+38°C)',
    ],
    explanation: 'Photpho trắng dễ tự bốc cháy và phát quang hóa học màu xanh lục trong oxi tạo P₂O₅.',
    effect: {
      kind: 'glow',
      liquidColorHex: 0x22c55e,
      isGlowing: true,
      glowColorHex: 0x22c55e,
      glowPulseHz: 2.0,
      hasFumes: true,
      fumeColorHex: 0xffffff,
      fumeDirection: 'up',
      tempDeltaC: 38,
    },
    safetyNote: 'Photpho trắng rất dễ tự bốc cháy trong không khí, luôn bảo quản dưới nước!',
  },
  {
    id: 'g8_na_h2o',
    group: 8,
    groupLabel: 'Đặc biệt (Tỏa nhiệt / Nổ)',
    reactants: ['Na', 'H2O'],
    priority: 4,
    reactionTypeLabel: 'Kim loại kiềm + Nước (tỏa nhiệt mạnh)',
    title: 'Natri tác dụng mãnh liệt với nước',
    equation: '2Na + 2H₂O → 2NaOH + H₂↑',
    observations: [
      'Mẩu Natri tan nhanh, sủi bọt khí H₂ dữ dội',
      'Phát sáng cam vàng + bốc hơi nước nóng (+45°C)',
      'Dung dịch trở nên có tính kiềm (NaOH)',
    ],
    explanation: 'Natri là kim loại kiềm cực mạnh, phản ứng tỏa nhiệt lớn làm bốc cháy khí H₂.',
    effect: {
      kind: 'heat',
      liquidColorHex: 0xf0f9ff,
      isClearLiquid: true,
      hasBubbles: true,
      gasColorHex: 0xffffff,
      isGlowing: true,
      glowColorHex: 0xf97316,
      glowPulseHz: 3.0,
      solidDissolve: true,
      tempDeltaC: 45,
    },
    safetyNote: 'Phản ứng Na + H₂O tỏa nhiệt cực mạnh, có nguy cơ nổ tung tia kiềm!',
  },
  {
    id: 'g8_k_h2o',
    group: 8,
    groupLabel: 'Đặc biệt (Tỏa nhiệt / Cháy tím)',
    reactants: ['K', 'H2O'],
    priority: 4,
    reactionTypeLabel: 'Kim loại kiềm + Nước (cháy tím)',
    title: 'Kali bốc cháy màu tím trong nước',
    equation: '2K + 2H₂O → 2KOH + H₂↑',
    observations: [
      'Bùng cháy ánh sáng tím đặc trưng của ion K⁺',
      'Sủi bọt khí H₂ dữ dội kèm hơi nước và sóng nhiệt (+55°C)',
    ],
    explanation: 'Kali hoạt động còn mạnh hơn Natri, phản ứng lập tức bùng ngọn lửa tím.',
    effect: {
      kind: 'glow',
      liquidColorHex: 0xa855f7,
      hasBubbles: true,
      gasColorHex: 0xffffff,
      isGlowing: true,
      glowColorHex: 0xa855f7,
      glowPulseHz: 3.5,
      solidDissolve: true,
      tempDeltaC: 55,
    },
    safetyNote: 'Kali phản ứng nổ rất mạnh với nước — chỉ dùng mẫu nhỏ trong thí nghiệm mô phỏng!',
  },
  {
    id: 'g8_cao_h2o',
    group: 8,
    groupLabel: 'Đặc biệt (Tỏa nhiệt mạnh)',
    reactants: ['CaO', 'H2O'],
    priority: 4,
    reactionTypeLabel: 'Hóa hợp (tôi vôi tỏa nhiệt mạnh)',
    title: 'Tôi vôi sống CaO + H₂O',
    equation: 'CaO + H₂O → Ca(OH)₂',
    observations: [
      'Nước sôi bùng lên mạnh mẽ, bốc hơi nước trắng',
      'Nhiệt kế tăng vọt +40°C kèm hiệu ứng sóng nhiệt',
      'Dung dịch hóa trắng đục nước vôi',
    ],
    explanation: 'Phản ứng tôi vôi sống tỏa lượng nhiệt rất lớn làm sôi nước.',
    effect: {
      kind: 'heat',
      liquidColorHex: 0xf1f5f9,
      hasBubbles: true,
      gasColorHex: 0xffffff,
      isGlowing: true,
      glowColorHex: 0xef4444,
      glowPulseHz: 1.5,
      solidDissolve: true,
      tempDeltaC: 40,
    },
  },
  {
    id: 'g8_naoh_h2o',
    group: 8,
    groupLabel: 'Đặc biệt (Hòa tan tỏa nhiệt)',
    reactants: ['NaOH', 'H2O'],
    priority: 4,
    reactionTypeLabel: 'Hòa tan tỏa nhiệt mạnh',
    title: 'Hòa tan NaOH trong nước',
    equation: 'NaOH(r) + H₂O → NaOH(dd) + nhiệt',
    observations: [
      'Ống nghiệm ửng sáng đỏ nhẹ do tỏa nhiệt mạnh',
      'Hơi nước bốc lên từ miệng ống kèm sóng nhiệt (heat wave)',
      'Nhiệt kế tăng vọt +35°C',
    ],
    explanation: 'Quá trình hydrat hóa ion Na⁺ và OH⁻ giải phóng năng lượng nhiệt lớn.',
    effect: {
      kind: 'heat',
      liquidColorHex: 0xf0f9ff,
      isClearLiquid: true,
      isGlowing: true,
      glowColorHex: 0xef4444,
      glowPulseHz: 1.4,
      tempDeltaC: 35,
    },
  },
  {
    id: 'g8_h2so4_h2o',
    group: 8,
    groupLabel: 'Đặc biệt (Tỏa nhiệt cực mạnh)',
    reactants: ['H2SO4', 'H2O'],
    priority: 4,
    reactionTypeLabel: 'Pha loãng tỏa nhiệt cực mạnh',
    title: 'Pha loãng H₂SO₄ đặc vào nước',
    equation: 'H₂SO₄(đặc) + H₂O → H₂SO₄(loãng) + nhiệt',
    observations: [
      'Tỏa nhiệt cực mạnh (+50°C), nước sôi và bốc hơi dày',
      'Xuất hiện sóng nhiệt mạnh phía trên miệng ống',
    ],
    explanation: 'H₂SO₄ đặc háo nước cực mạnh. Luôn rót từ từ axit vào nước, tuyệt đối không làm ngược lại!',
    effect: {
      kind: 'heat',
      liquidColorHex: 0xe0f2fe,
      isClearLiquid: true,
      hasBubbles: true,
      isGlowing: true,
      glowColorHex: 0xef4444,
      glowPulseHz: 2.0,
      tempDeltaC: 50,
    },
    safetyNote: 'NGUY HIỂM: Luôn rót từ từ H₂SO₄ đặc vào nước, không bao giờ rót nước vào axit!',
  },
];

/**
 * Nhóm 9: Explicit non-reaction rules with warm, encouraging hints
 */
export const NON_REACTION_RULES: NonReactionRule[] = [
  {
    pair: ['NaCl', 'HCl'],
    message: 'Hai chất này không phản ứng với nhau đâu. Thử chất khác xem!',
    suggestion: 'Bạn có thể thêm AgNO₃ để thấy kết tủa trắng AgCl đẹp lắm!',
  },
  {
    pair: ['NaCl', 'NaOH'],
    message: 'NaCl và NaOH cùng chứa ion Na⁺ nên không xảy ra phản ứng nhé!',
    suggestion: 'Thử thêm CuSO₄ hoặc FeCl₃ vào NaOH để xem kết tủa màu nổi bật!',
  },
  {
    pair: ['Cu', 'HCl'],
    message: 'Đồng (Cu) đứng sau Hydro nên không phản ứng với HCl loãng đâu!',
    suggestion: 'Bạn thử dùng Zn, Fe hoặc Mg với HCl để xem sủi bọt khí H₂ ngay nhé!',
  },
  {
    pair: ['Ag', 'HCl'],
    message: 'Bạc (Ag) là kim loại quý đứng sau Hydro nên không phản ứng với HCl nhé!',
    suggestion: 'Bạn thử nhỏ AgNO₃ vào NaCl hoặc HCl để tạo kết tủa trắng AgCl xem sao!',
  },
  {
    pair: ['CuSO4', 'HCl'],
    message: 'CuSO₄ và HCl không tạo kết tủa hay khí nên chưa có phản ứng xảy ra!',
    suggestion: 'Thử thêm NaOH (kết tủa xanh lam) hoặc thả mảnh Fe vào CuSO₄ (phủ đồng đỏ) nhé!',
  },
];

/**
 * Nhóm 10: Dynamic Indicator Reaction Builder (Quỳ tím & Phenolphtalein)
 */
function detectIndicatorReaction(idA: string, idB: string): AiReactionRecord | null {
  const pair = [idA, idB];
  const hasLitmus = pair.includes('QuyTim');
  const hasPhenol = pair.includes('Phenol');
  const other = idA === 'QuyTim' || idA === 'Phenol' ? idB : idA;

  if (hasLitmus) {
    if (ACID_IDS.has(other)) {
      return {
        id: `g10_litmus_acid_${other}`,
        group: 10,
        groupLabel: 'Nhận biết chỉ thị',
        reactants: ['QuyTim', other],
        priority: 2,
        reactionTypeLabel: 'Nhận biết chỉ thị (Axit)',
        title: `Quỳ tím hóa ĐỎ trong ${other}`,
        equation: `Quỳ tím + ${other} (axit) → Dung dịch hóa ĐỎ`,
        observations: [
          'Chỉ thị quỳ tím lập tức chuyển sang màu đỏ tươi (#DC2626)',
          'Chứng tỏ môi trường dung dịch có tính axit (pH < 7)',
        ],
        explanation: 'Ion H⁺ trong dung dịch axit làm chất chỉ thị quỳ chuyển sang dạng màu đỏ.',
        effect: {
          kind: 'color_change',
          liquidColorHex: 0xdc2626,
          colorLerpSec: 0.8,
          tempDeltaC: 0,
        },
      };
    }
    if (BASE_IDS.has(other)) {
      return {
        id: `g10_litmus_base_${other}`,
        group: 10,
        groupLabel: 'Nhận biết chỉ thị',
        reactants: ['QuyTim', other],
        priority: 2,
        reactionTypeLabel: 'Nhận biết chỉ thị (Bazơ)',
        title: `Quỳ tím hóa XANH trong ${other}`,
        equation: `Quỳ tím + ${other} (bazơ) → Dung dịch hóa XANH`,
        observations: [
          'Chỉ thị quỳ tím chuyển nhanh sang màu xanh lam (#2563EB)',
          'Chứng tỏ môi trường dung dịch có tính kiềm/bazơ (pH > 7)',
        ],
        explanation: 'Ion OH⁻ trong dung dịch bazơ làm quỳ tím chuyển sang màu xanh đặc trưng.',
        effect: {
          kind: 'color_change',
          liquidColorHex: 0x2563eb,
          colorLerpSec: 0.8,
          tempDeltaC: 0,
        },
      };
    }
    if (NEUTRAL_SALT_IDS.has(other) || other === 'H2O') {
      return {
        id: `g10_litmus_neutral_${other}`,
        group: 10,
        groupLabel: 'Nhận biết chỉ thị',
        reactants: ['QuyTim', other],
        priority: 5,
        reactionTypeLabel: 'Nhận biết chỉ thị (Trung tính)',
        title: `Quỳ tím giữ nguyên màu TÍM trong ${other}`,
        equation: `Quỳ tím + ${other} (trung tính) → Giữ màu TÍM`,
        observations: [
          'Dung dịch giữ nguyên màu tím trung tính (pH ≈ 7)',
          'Không đổi sang đỏ hay xanh',
        ],
        explanation: `${other} tạo môi trường trung tính nên quỳ tím không đổi màu.`,
        effect: {
          kind: 'color_change',
          liquidColorHex: 0x6d28d9,
          colorLerpSec: 0.8,
          tempDeltaC: 0,
        },
        friendlySuggestion: 'Thử thêm HCl (hóa đỏ) hoặc NaOH (hóa xanh) để thấy quỳ tím đổi màu ngay!',
      };
    }
  }

  if (hasPhenol) {
    if (BASE_IDS.has(other)) {
      return {
        id: `g10_phenol_base_${other}`,
        group: 10,
        groupLabel: 'Nhận biết chỉ thị',
        reactants: ['Phenol', other],
        priority: 2,
        reactionTypeLabel: 'Nhận biết chỉ thị (Bazơ)',
        title: `Phenolphtalein hóa HỒNG trong ${other}`,
        equation: `Phenolphtalein + ${other} (bazơ) → Dung dịch hóa HỒNG`,
        observations: [
          'Dung dịch bừng sáng màu hồng cánh sen rực rỡ (#DB2777)',
          'Xác nhận môi trường bazơ (pH > 8.3)',
        ],
        explanation: 'Ion OH⁻ mở vòng lacton của phenolphtalein tạo màu hồng đậm đặc trưng.',
        effect: {
          kind: 'color_change',
          liquidColorHex: 0xdb2777,
          colorLerpSec: 0.7,
          tempDeltaC: 0,
        },
      };
    }
    if (ACID_IDS.has(other)) {
      return {
        id: `g10_phenol_acid_${other}`,
        group: 10,
        groupLabel: 'Nhận biết chỉ thị',
        reactants: ['Phenol', other],
        priority: 5,
        reactionTypeLabel: 'Nhận biết chỉ thị (Axit)',
        title: `Phenolphtalein không màu trong ${other}`,
        equation: `Phenolphtalein + ${other} (axit) → Không màu`,
        observations: [
          'Dung dịch vẫn trong suốt không màu (pH < 7)',
          'Phenolphtalein không đổi màu trong môi trường axit',
        ],
        explanation: 'Trong môi trường axit, phân tử phenolphtalein giữ nguyên dạng không màu.',
        effect: {
          kind: 'color_change',
          liquidColorHex: 0xe0f2fe,
          isClearLiquid: true,
          colorLerpSec: 0.6,
          tempDeltaC: 0,
        },
        friendlySuggestion: 'Thử nhỏ thêm NaOH vào để xem dung dịch bừng sáng màu hồng nhé!',
      };
    }
  }

  return null;
}

function pairMatches(a: string, b: string, target: [string, string]): boolean {
  return (a === target[0] && b === target[1]) || (a === target[1] && b === target[0]);
}

/**
 * Estimates limiting & excess substance from tracked tube volumes
 */
function buildExcessNote(
  reaction: AiReactionRecord,
  entries: TubeSubstanceEntry[]
): string {
  const [r1, r2] = reaction.reactants;
  const e1 = entries.find((e) => e.id === r1);
  const e2 = entries.find((e) => e.id === r2);
  if (!e1 || !e2) return 'Phản ứng xảy ra vừa đủ theo tỉ lệ mol.';
  if (Math.abs(e1.volume - e2.volume) < 0.05) {
    return `${e1.formula} và ${e2.formula} phản ứng tương đương nhau.`;
  }
  const excess = e1.volume > e2.volume ? e1 : e2;
  const limiting = e1.volume > e2.volume ? e2 : e1;
  return `Dự kiến ${limiting.formula} phản ứng hết, còn dư nhẹ ${excess.formula}.`;
}

/**
 * 5-Step AI Decision Engine:
 * 1. Inspects all substances in tube (with volume, state, order)
 * 2. Scans ALL pairs against 10 reaction groups
 * 3. Ranks matches by priority (1: Precipitate > 2: Color > 3: Gas > 4: Glow/Heat > 5: Neutralization)
 * 4. Returns primary reaction + sequential queue (for 3-5s chained execution)
 * 5. Generates friendly, non-judgmental notices when no reaction / weak reaction / too many chemicals
 */
export function scanTubeAndDecideReactions(
  entries: TubeSubstanceEntry[],
  alreadyTriggeredIds: Set<string> = new Set()
): AiScanResult {
  if (entries.length < 2) {
    return {
      substances: entries,
      matchedReactions: [],
      primaryReaction: null,
      queuedReactions: [],
      excessNote: null,
      friendlyNotice: null,
    };
  }

  const foundMap = new Map<string, AiReactionRecord>();

  // Scan every unordered pair in the tube
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const a = entries[i].id;
      const b = entries[j].id;

      // Check Groups 1-8 static table
      const staticMatch = AI_REACTIONS_DB.find((rx) => pairMatches(a, b, rx.reactants));
      if (staticMatch && !alreadyTriggeredIds.has(staticMatch.id)) {
        foundMap.set(staticMatch.id, staticMatch);
      }

      // Check Group 10 dynamic indicators
      const indMatch = detectIndicatorReaction(a, b);
      if (indMatch && !alreadyTriggeredIds.has(indMatch.id)) {
        foundMap.set(indMatch.id, indMatch);
      }
    }
  }

  // Sort by Priority ascending (1 = Precipitate first, 5 = Neutralization last)
  const matchedReactions = Array.from(foundMap.values()).sort((r1, r2) => {
    if (r1.priority !== r2.priority) return r1.priority - r2.priority;
    return r1.group - r2.group;
  });

  // Case 4: Too many substances (>= 5) — still allow reactions if found, plus gentle coaching
  const tooManyNotice: FriendlyNotice | null =
    entries.length >= 5
      ? {
          kind: 'too_many',
          message: 'Ống có nhiều chất quá, phản ứng sẽ phức tạp.',
          suggestion: 'Bạn thử 2–3 chất trước để quan sát hiện tượng rõ nét nhất nhé!',
        }
      : null;

  if (matchedReactions.length > 0) {
    const [primary, ...rest] = matchedReactions;
    const excessNote = buildExcessNote(primary, entries);

    // Case 2: Weak reaction (neutralization or neutral indicator)
    let friendlyNotice: FriendlyNotice | null = tooManyNotice;
    if (!friendlyNotice && primary.priority === 5) {
      friendlyNotice = {
        kind: 'weak_reaction',
        message: 'Có phản ứng trung hòa nhẹ, tỏa chút nhiệt. Không có hiện tượng đặc biệt.',
        suggestion:
          primary.friendlySuggestion ??
          'Thêm Phenolphtalein vào trước sẽ thấy đổi màu thú vị hơn!',
      };
    }

    return {
      substances: entries,
      matchedReactions,
      primaryReaction: primary,
      queuedReactions: rest,
      excessNote,
      friendlyNotice,
    };
  }

  // If no new reaction matched, check if all pairs already ran or if it's a known non-reaction pair
  if (alreadyTriggeredIds.size > 0) {
    return {
      substances: entries,
      matchedReactions: [],
      primaryReaction: null,
      queuedReactions: [],
      excessNote: null,
      friendlyNotice: tooManyNotice,
    };
  }

  if (tooManyNotice) {
    return {
      substances: entries,
      matchedReactions: [],
      primaryReaction: null,
      queuedReactions: [],
      excessNote: null,
      friendlyNotice: tooManyNotice,
    };
  }

  // Check Group 9 explicit non-reaction explanations
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const rule = NON_REACTION_RULES.find((nr) => pairMatches(entries[i].id, entries[j].id, nr.pair));
      if (rule) {
        return {
          substances: entries,
          matchedReactions: [],
          primaryReaction: null,
          queuedReactions: [],
          excessNote: null,
          friendlyNotice: {
            kind: 'no_reaction',
            message: rule.message,
            suggestion: rule.suggestion,
          },
        };
      }
    }
  }

  // Default friendly no-reaction message (Prompt 3 & Prompt 6)
  return {
    substances: entries,
    matchedReactions: [],
    primaryReaction: null,
    queuedReactions: [],
    excessNote: null,
    friendlyNotice: tooManyNotice ?? {
      kind: 'no_reaction',
      message: 'Ống này chưa có phản ứng gì xảy ra. Thử thêm chất khác xem!',
      suggestion: 'Gợi ý: Thử kết hợp CuSO₄ + NaOH, Zn + HCl, hoặc AgNO₃ + NaCl nhé!',
    },
  };
}

/**
 * Case 3 Friendly Check when a student searches for a chemical not on the shelf
 */
export function buildUnknownChemicalNotice(query: string): FriendlyNotice {
  return {
    kind: 'unknown_chemical',
    message: `Chất "${query.trim()}" mình chưa có trong kệ.`,
    suggestion: 'Bạn chọn từ danh sách hóa chất bên trái nhé!',
  };
}
