/**
 * Virtual Chemistry Lab Data & Logic
 * Comprehensive reagents, realistic colors, safety warnings & 18 sample reactions
 */

export interface ChemicalReagent {
  id: string;
  formula: string;
  name: string;
  category: 'acid' | 'base' | 'salt' | 'metal' | 'special' | 'indicator';
  colorHex: number;
  colorCss: string;
  textColorCss: string;
  state: 'solution' | 'solid' | 'liquid' | 'gas';
  concentration?: string;
  isStrongAcid?: boolean;
  isStrongBase?: boolean;
  isToxic?: boolean;
  isOxidizer?: boolean;
  hazardNote?: string;
  description: string;
}

export interface LabReaction {
  id: string;
  reactants: string[]; // Reagent IDs needed
  title: string;
  equation: string;
  category: 'precipitation' | 'gas' | 'neutralization' | 'complex' | 'redox';
  phenomenon: {
    type: 'precipitate' | 'gas_bubble' | 'color_change' | 'fume' | 'heat';
    precipitateColorHex?: number;
    precipitateColorName?: string;
    liquidColorHex: number;
    liquidColorName: string;
    gasColorHex?: number;
    gasName?: string;
    fumeDirection?: 'up' | 'down';
    tempChangeCelsius: number; // e.g. +35 for exothermic
    description: string;
  };
  safetyWarning?: {
    level: 'info' | 'warning' | 'danger';
    title: string;
    message: string;
  };
  explanation: string;
}

// 18 Standard Reagents on the Shelf
export const REAGENTS_SHELF: ChemicalReagent[] = [
  // 1. ACIDS
  {
    id: 'HCl',
    formula: 'HCl',
    name: 'Axit clohidric',
    category: 'acid',
    colorHex: 0xe0f2fe,
    colorCss: '#E0F2FE',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 2M',
    isStrongAcid: true,
    hazardNote: 'Axit mạnh, gây bỏng da, tránh hít phải hơi axit bay lên!',
    description: 'Dung dịch axit vô cơ mạnh, không màu, phản ứng mãnh liệt với bazơ và kim loại hoạt động.',
  },
  {
    id: 'H2SO4',
    formula: 'H₂SO₄',
    name: 'Axit sunfuric',
    category: 'acid',
    colorHex: 0xcfd8dc,
    colorCss: '#CFD8DC',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch đặc 98%',
    isStrongAcid: true,
    hazardNote: 'CỰC KỲ NGUY HIỂM: Háo nước mạnh, tỏa nhiệt dữ dội! Tuyệt đối không rót nước vào axit!',
    description: 'Axit hàng đầu của công nghiệp hóa chất, tính axit cực mạnh và tính oxi hóa cao khi đặc.',
  },
  {
    id: 'HNO3',
    formula: 'HNO₃',
    name: 'Axit nitric',
    category: 'acid',
    colorHex: 0xfef08a,
    colorCss: '#FEF08A',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 68%',
    isStrongAcid: true,
    isOxidizer: true,
    hazardNote: 'Oxi hóa cực mạnh! Khi phản ứng sinh khí NO₂ màu nâu đỏ rất độc hại cho phổi!',
    description: 'Axit có tính oxi hóa rất mạnh, hòa tan được hầu hết kim loại trừ Au và Pt.',
  },
  {
    id: 'CH3COOH',
    formula: 'CH₃COOH',
    name: 'Axit axetic (Giấm)',
    category: 'acid',
    colorHex: 0xf8fafc,
    colorCss: '#F8FAFC',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 1M',
    hazardNote: 'Mùi giấm chua nồng, kích ứng mắt nếu tiếp xúc gần.',
    description: 'Axit hữu cơ quen thuộc trong đời sống, có tính axit yếu điện ly thuận nghịch.',
  },

  // 2. BASES & ALKALIS
  {
    id: 'NaOH',
    formula: 'NaOH',
    name: 'Natri hidroxit (Xút)',
    category: 'base',
    colorHex: 0xf0f9ff,
    colorCss: '#F0F9FF',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 2M',
    isStrongBase: true,
    hazardNote: 'Kiềm ăn da mạnh! Phá hủy da và giác mạc mắt nếu văng trúng.',
    description: 'Bazơ kiềm tan mạnh trong nước, làm xanh quỳ tím và hóa hồng phenolphtalein.',
  },
  {
    id: 'Ba_OH_2',
    formula: 'Ba(OH)₂',
    name: 'Bari hidroxit',
    category: 'base',
    colorHex: 0xf8fafc,
    colorCss: '#F8FAFC',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 0.5M',
    isStrongBase: true,
    hazardNote: 'Dung dịch kiềm có độc tính của bari nếu nuốt phải.',
    description: 'Thuốc thử đặc trưng tạo kết tủa trắng không tan BaSO₄ trong nhận biết gốc sunfat.',
  },
  {
    id: 'NH3',
    formula: 'NH₃ (aq)',
    name: 'Amoniac dung dịch',
    category: 'base',
    colorHex: 0xf1f5f9,
    colorCss: '#F1F5F9',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 25%',
    hazardNote: 'Mùi khai nồng gắt! Bắt buộc dùng trong tủ hút hoặc phòng thoáng khí.',
    description: 'Bazơ yếu, có khả năng tạo phức chất tan màu xanh lam thẫm với ion Cu²⁺.',
  },

  // 3. SALTS
  {
    id: 'CuSO4',
    formula: 'CuSO₄',
    name: 'Đồng(II) sunfat',
    category: 'salt',
    colorHex: 0x0284c7,
    colorCss: '#0284C7',
    textColorCss: '#ffffff',
    state: 'solution',
    concentration: 'Dung dịch 1M',
    hazardNote: 'Độc với sinh vật thủy sinh, tránh nuốt phải.',
    description: 'Dung dịch muối màu xanh lam đại dương tuyệt đẹp do ion phức [Cu(H₂O)₆]²⁺.',
  },
  {
    id: 'FeCl3',
    formula: 'FeCl₃',
    name: 'Sắt(III) clorua',
    category: 'salt',
    colorHex: 0xb45309,
    colorCss: '#B45309',
    textColorCss: '#ffffff',
    state: 'solution',
    concentration: 'Dung dịch 1M',
    hazardNote: 'Có tính axit nhẹ, làm ố vàng dụng cụ và quần áo.',
    description: 'Dung dịch màu vàng nâu hổ phách đặc trưng của muối sắt(III).',
  },
  {
    id: 'FeSO4',
    formula: 'FeSO₄',
    name: 'Sắt(II) sunfat',
    category: 'salt',
    colorHex: 0x65a30d,
    colorCss: '#65A30D',
    textColorCss: '#ffffff',
    state: 'solution',
    concentration: 'Dung dịch 1M',
    description: 'Dung dịch màu xanh rêu lục nhạt của muối sắt(II), dễ bị oxi hóa trong không khí.',
  },
  {
    id: 'AgNO3',
    formula: 'AgNO₃',
    name: 'Bạc nitrat',
    category: 'salt',
    colorHex: 0xf8fafc,
    colorCss: '#F8FAFC',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 0.2M',
    hazardNote: 'Làm đen da khi tiếp xúc do ion Ag⁺ bị ánh sáng khử thành kim loại bạc mịn.',
    description: 'Thuốc thử kinh điển trong nhận biết ion halogenua (Cl⁻ trắng, Br⁻ vàng nhạt, I⁻ vàng đậm).',
  },
  {
    id: 'BaCl2',
    formula: 'BaCl₂',
    name: 'Bari clorua',
    category: 'salt',
    colorHex: 0xf8fafc,
    colorCss: '#F8FAFC',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 0.5M',
    hazardNote: 'Muối bari tan có độc, không được uống.',
    description: 'Dung dịch muối trong suốt, tạo kết tủa trắng bền vững BaSO₄ không tan trong axit.',
  },
  {
    id: 'KMnO4',
    formula: 'KMnO₄',
    name: 'Thuốc tím',
    category: 'salt',
    colorHex: 0x6d28d9,
    colorCss: '#6D28D9',
    textColorCss: '#ffffff',
    state: 'solution',
    concentration: 'Dung dịch 0.1M',
    isOxidizer: true,
    hazardNote: 'Chất oxi hóa mạnh, làm ố màu tay và vải.',
    description: 'Dung dịch màu tím hoa cà sẫm, mất màu đặc trưng trong các phản ứng oxi hóa khử.',
  },
  {
    id: 'Na2CO3',
    formula: 'Na₂CO₃',
    name: 'Natri cacbonat (Soda)',
    category: 'salt',
    colorHex: 0xf1f5f9,
    colorCss: '#F1F5F9',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 1M',
    description: 'Muối có môi trường kiềm nhẹ, phản ứng sủi bọt khí CO₂ mãnh liệt khi gặp axit.',
  },
  {
    id: 'KI',
    formula: 'KI',
    name: 'Kali iotua',
    category: 'salt',
    colorHex: 0xf8fafc,
    colorCss: '#F8FAFC',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 0.5M',
    description: 'Dung dịch muối không màu, tạo kết tủa vàng tươi hoặc phản ứng chỉ thị với hồ tinh bột.',
  },

  // 4. METALS & INDICATORS
  {
    id: 'Zn',
    formula: 'Zn',
    name: 'Kẽm hạt',
    category: 'metal',
    colorHex: 0x94a3b8,
    colorCss: '#94A3B8',
    textColorCss: '#0f172a',
    state: 'solid',
    description: 'Kim loại màu xám bạc, thế điện cực âm (-0.76V), giải phóng bọt khí hydro trong axit.',
  },
  {
    id: 'Cu',
    formula: 'Cu',
    name: 'Mảnh đồng đỏ',
    category: 'metal',
    colorHex: 0xf97316,
    colorCss: '#EA580C',
    textColorCss: '#ffffff',
    state: 'solid',
    description: 'Kim loại màu đỏ cam, dẻo và dẫn điện tốt, tan trong axit có tính oxi hóa như HNO₃.',
  },
  {
    id: 'Phenol',
    formula: 'Phenolphtalein',
    name: 'Chỉ thị pH Phenolphtalein',
    category: 'indicator',
    colorHex: 0xf8fafc,
    colorCss: '#F8FAFC',
    textColorCss: '#0f172a',
    state: 'solution',
    description: 'Chỉ thị axit - bazơ: không màu trong môi trường axit/trung tính, đổi màu hồng tím rực rỡ khi pH > 8.3.',
  },
  {
    id: 'QuyTim',
    formula: 'Quỳ tím',
    name: 'Dung dịch Quỳ tím',
    category: 'indicator',
    colorHex: 0x6d28d9,
    colorCss: '#6D28D9',
    textColorCss: '#ffffff',
    state: 'solution',
    description: 'Chỉ thị vạn năng: hóa đỏ trong axit, hóa xanh trong bazơ, giữ nguyên màu tím ở môi trường trung tính.',
  },

  // 5. ADDITIONAL BASES, SALTS, METALS & SPECIALS FOR 10 AI REACTION GROUPS
  {
    id: 'KOH',
    formula: 'KOH',
    name: 'Kali hidroxit',
    category: 'base',
    colorHex: 0xf0f9ff,
    colorCss: '#F0F9FF',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 2M',
    isStrongBase: true,
    description: 'Dung dịch kiềm mạnh tương tự NaOH, trung hòa axit và làm xanh quỳ tím.',
  },
  {
    id: 'CuCl2',
    formula: 'CuCl₂',
    name: 'Đồng(II) clorua',
    category: 'salt',
    colorHex: 0x059669,
    colorCss: '#059669',
    textColorCss: '#ffffff',
    state: 'solution',
    concentration: 'Dung dịch 1M',
    description: 'Dung dịch muối màu xanh lục đậm đặc trưng, tạo kết tủa xanh lam Cu(OH)₂ với NaOH.',
  },
  {
    id: 'MgCl2',
    formula: 'MgCl₂',
    name: 'Magie clorua',
    category: 'salt',
    colorHex: 0xf1f5f9,
    colorCss: '#F1F5F9',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 1M',
    description: 'Dung dịch muối không màu, tạo kết tủa trắng mịn Mg(OH)₂ khi gặp kiềm.',
  },
  {
    id: 'NaCl',
    formula: 'NaCl',
    name: 'Natri clorua (Muối ăn)',
    category: 'salt',
    colorHex: 0xf0f9ff,
    colorCss: '#F0F9FF',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 1M',
    description: 'Dung dịch muối trung tính không màu, tạo kết tủa trắng AgCl với AgNO₃.',
  },
  {
    id: 'Na2SO4',
    formula: 'Na₂SO₄',
    name: 'Natri sunfat',
    category: 'salt',
    colorHex: 0xf8fafc,
    colorCss: '#F8FAFC',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 1M',
    description: 'Dung dịch muối trung tính chứa gốc SO₄²⁻, tạo kết tủa trắng BaSO₄ với BaCl₂.',
  },
  {
    id: 'CaCl2',
    formula: 'CaCl₂',
    name: 'Canxi clorua',
    category: 'salt',
    colorHex: 0xf1f5f9,
    colorCss: '#F1F5F9',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 1M',
    description: 'Dung dịch muối không màu, tạo kết tủa trắng CaCO₃ với Na₂CO₃.',
  },
  {
    id: 'CaCO3',
    formula: 'CaCO₃',
    name: 'Đá vôi (Canxi cacbonat)',
    category: 'salt',
    colorHex: 0xe2e8f0,
    colorCss: '#E2E8F0',
    textColorCss: '#0f172a',
    state: 'solid',
    description: 'Mẩu đá vôi rắn màu trắng, sủi bọt khí CO₂ mãnh liệt khi thả vào dung dịch HCl.',
  },
  {
    id: 'Na2SO3',
    formula: 'Na₂SO₃',
    name: 'Natri sunfit',
    category: 'salt',
    colorHex: 0xf1f5f9,
    colorCss: '#F1F5F9',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 1M',
    description: 'Dung dịch muối tạo khí SO₂ mùi hắc khi tác dụng với axit HCl.',
  },
  {
    id: 'Na2S',
    formula: 'Na₂S',
    name: 'Natri sunfua',
    category: 'salt',
    colorHex: 0xfef9c3,
    colorCss: '#FEF9C3',
    textColorCss: '#0f172a',
    state: 'solution',
    concentration: 'Dung dịch 0.5M',
    description: 'Dung dịch muối tạo khí H₂S mùi trứng thối khi gặp axit mạnh.',
  },
  {
    id: 'Fe',
    formula: 'Fe',
    name: 'Đinh sắt / Mảnh sắt',
    category: 'metal',
    colorHex: 0x64748b,
    colorCss: '#64748B',
    textColorCss: '#ffffff',
    state: 'solid',
    description: 'Kim loại màu xám thép, đẩy H₂ trong axit và đẩy Đồng đỏ ra khỏi CuSO₄.',
  },
  {
    id: 'Mg',
    formula: 'Mg',
    name: 'Dải Magie',
    category: 'metal',
    colorHex: 0xcbd5e1,
    colorCss: '#CBD5E1',
    textColorCss: '#0f172a',
    state: 'solid',
    description: 'Kim loại nhẹ màu trắng bạc, phản ứng sủi bọt rất mãnh liệt với axit.',
  },
  {
    id: 'Al',
    formula: 'Al',
    name: 'Mảnh Nhôm',
    category: 'metal',
    colorHex: 0xd1d5db,
    colorCss: '#D1D5DB',
    textColorCss: '#0f172a',
    state: 'solid',
    description: 'Kim loại trắng bạc, phản ứng mạnh giải phóng H₂ trong dung dịch HCl.',
  },
  {
    id: 'Ag',
    formula: 'Ag',
    name: 'Mảnh Bạc',
    category: 'metal',
    colorHex: 0xf1f5f9,
    colorCss: '#F1F5F9',
    textColorCss: '#0f172a',
    state: 'solid',
    description: 'Kim loại quý đứng sau Hydro, không phản ứng với axit HCl loãng.',
  },
  {
    id: 'Na',
    formula: 'Na',
    name: 'Mẩu Natri kim loại',
    category: 'metal',
    colorHex: 0xe2e8f0,
    colorCss: '#E2E8F0',
    textColorCss: '#0f172a',
    state: 'solid',
    hazardNote: 'Kim loại kiềm cực mạnh! Phản ứng dữ dội với nước!',
    description: 'Kim loại kiềm mềm, phản ứng mãnh liệt với H₂O giải phóng H₂ và tỏa nhiệt lớn.',
  },
  {
    id: 'K',
    formula: 'K',
    name: 'Mẩu Kali kim loại',
    category: 'metal',
    colorHex: 0xdbeafe,
    colorCss: '#DBEAFE',
    textColorCss: '#0f172a',
    state: 'solid',
    hazardNote: 'Kim loại kiềm cực mạnh! Bốc cháy ngọn lửa tím khi gặp nước!',
    description: 'Kim loại kiềm mạnh hơn Natri, bùng lửa tím đặc trưng khi tiếp xúc nước.',
  },
  {
    id: 'H2O',
    formula: 'H₂O',
    name: 'Nước cất tinh khiết',
    category: 'special',
    colorHex: 0xe0f2fe,
    colorCss: '#E0F2FE',
    textColorCss: '#0f172a',
    state: 'liquid',
    description: 'Dung môi vạn năng trung tính (pH = 7), phản ứng mạnh với Na, K, CaO và tỏa nhiệt với NaOH/H₂SO₄.',
  },
  {
    id: 'Cl2',
    formula: 'Cl₂ (khí)',
    name: 'Khí Clo vàng lục',
    category: 'special',
    colorHex: 0xfde68a,
    colorCss: '#FDE68A',
    textColorCss: '#0f172a',
    state: 'gas',
    isOxidizer: true,
    isToxic: true,
    hazardNote: 'Khí Clo độc và nặng hơn không khí!',
    description: 'Chất khí màu vàng lục có tính oxi hóa mạnh, oxi hóa Fe, Cu và FeSO₄.',
  },
  {
    id: 'P_white',
    formula: 'P (trắng)',
    name: 'Photpho trắng',
    category: 'special',
    colorHex: 0xfef3c7,
    colorCss: '#FEF3C7',
    textColorCss: '#0f172a',
    state: 'solid',
    hazardNote: 'Photpho trắng dễ tự bốc cháy phát sáng xanh lục trong O₂!',
    description: 'Dạng thù hình hoạt động của Photpho, phát quang hóa học xanh lục khi gặp O₂.',
  },
  {
    id: 'O2',
    formula: 'O₂ (khí)',
    name: 'Khí Oxi nguyên chất',
    category: 'special',
    colorHex: 0xbae6fd,
    colorCss: '#BAE6FD',
    textColorCss: '#0f172a',
    state: 'gas',
    isOxidizer: true,
    description: 'Khí duy trì sự cháy, làm Photpho trắng phát sáng xanh lục và tạo khói trắng P₂O₅.',
  },
  {
    id: 'CaO',
    formula: 'CaO',
    name: 'Vôi sống (Canxi oxit)',
    category: 'special',
    colorHex: 0xf8fafc,
    colorCss: '#F8FAFC',
    textColorCss: '#0f172a',
    state: 'solid',
    description: 'Oxit bazơ dạng cục trắng, tỏa nhiệt rất mạnh làm sôi nước khi tôi vôi.',
  },
];

// 18 Sample Realistic Chemical Reactions
export const LAB_REACTIONS_DB: LabReaction[] = [
  // 1. CuSO4 + NaOH -> Cu(OH)2 + Na2SO4
  {
    id: 'rx_cu_oh',
    reactants: ['CuSO4', 'NaOH'],
    title: 'Tạo kết tủa Đồng(II) hidroxit xanh lam',
    equation: 'CuSO₄(dd) + 2NaOH(dd) → Cu(OH)₂↓ (xanh lam) + Na₂SO₄(dd)',
    category: 'precipitation',
    phenomenon: {
      type: 'precipitate',
      precipitateColorHex: 0x38bdf8, // Light sky blue Cu(OH)2
      precipitateColorName: 'Xanh lam dạng keo lơ lửng',
      liquidColorHex: 0x7dd3fc,
      liquidColorName: 'Dung dịch nhạt màu dần',
      tempChangeCelsius: 2,
      description: 'Xuất hiện mảng kết tủa dạng keo màu xanh lam lắng dần xuống đáy ống nghiệm.',
    },
    explanation: 'Ion Cu²⁺ kết hợp với ion OH⁻ tạo thành Cu(OH)₂ không tan trong nước.',
  },

  // 2. FeCl3 + NaOH -> Fe(OH)3 + NaCl
  {
    id: 'rx_fe_oh',
    reactants: ['FeCl3', 'NaOH'],
    title: 'Tạo kết tủa Sắt(III) hidroxit nâu đỏ',
    equation: 'FeCl₃(dd) + 3NaOH(dd) → Fe(OH)₃↓ (nâu đỏ) + 3NaCl(dd)',
    category: 'precipitation',
    phenomenon: {
      type: 'precipitate',
      precipitateColorHex: 0xb45309, // Rich reddish brown Fe(OH)3
      precipitateColorName: 'Nâu đỏ vón cục',
      liquidColorHex: 0xfde68a,
      liquidColorName: 'Vàng rơm trong suốt',
      tempChangeCelsius: 4,
      description: 'Ngay lập tức xuất hiện khối kết tủa màu nâu đỏ đậm chìm xuống đáy ống nghiệm.',
    },
    explanation: 'Ion Fe³⁺ phản ứng với OH⁻ sinh ra Fe(OH)₃ kết tủa nâu đỏ rất đặc trưng.',
  },

  // 3. AgNO3 + HCl -> AgCl + HNO3
  {
    id: 'rx_ag_cl',
    reactants: ['AgNO3', 'HCl'],
    title: 'Nhận biết gốc Clorua với Bạc nitrat',
    equation: 'AgNO₃(dd) + HCl(dd) → AgCl↓ (trắng đục) + HNO₃(dd)',
    category: 'precipitation',
    phenomenon: {
      type: 'precipitate',
      precipitateColorHex: 0xf1f5f9,
      precipitateColorName: 'Trắng đục dạng vón',
      liquidColorHex: 0xe0f2fe,
      liquidColorName: 'Trong suốt',
      tempChangeCelsius: 1,
      description: 'Dung dịch lập tức hóa đục như sữa, các hạt kết tủa trắng tuyết AgCl lắng dần.',
    },
    safetyWarning: {
      level: 'info',
      title: 'Lưu ý ánh sáng',
      message: 'Kết tủa AgCl để lâu ngoài ánh sáng sẽ bị phân hủy hóa xám đen do giải phóng bạc kim loại.',
    },
    explanation: 'Phản ứng ion thu gọn: Ag⁺ + Cl⁻ → AgCl↓. Kết tủa này không tan trong các axit mạnh.',
  },

  // 4. BaCl2 + H2SO4 -> BaSO4 + HCl
  {
    id: 'rx_ba_so4',
    reactants: ['BaCl2', 'H2SO4'],
    title: 'Nhận biết ion Sunfat tạo BaSO4 trắng',
    equation: 'BaCl₂(dd) + H₂SO₄(dd) → BaSO₄↓ (trắng mịn) + 2HCl(dd)',
    category: 'precipitation',
    phenomenon: {
      type: 'precipitate',
      precipitateColorHex: 0xffffff,
      precipitateColorName: 'Trắng mịn như phấn',
      liquidColorHex: 0xf8fafc,
      liquidColorName: 'Trong suốt',
      tempChangeCelsius: 8,
      description: 'Tạo lớp kết tủa trắng mịn như sương mù, không tan trong axit dư, tỏa nhiệt nhẹ.',
    },
    safetyWarning: {
      level: 'warning',
      title: 'Axit H₂SO₄ đặc',
      message: 'Cẩn thận khi thao tác với H₂SO₄! Luôn mang kính bảo hộ phòng thí nghiệm.',
    },
    explanation: 'Ion Ba²⁺ liên kết với SO₄²⁻ tạo ra hợp chất cực kỳ bền BaSO₄ (tích số tan 1.1 × 10⁻¹⁰).',
  },

  // 5. Zn + HCl -> ZnCl2 + H2
  {
    id: 'rx_zn_hcl',
    reactants: ['Zn', 'HCl'],
    title: 'Kim loại Kẽm đẩy Hydro trong Axit',
    equation: 'Zn(r) + 2HCl(dd) → ZnCl₂(dd) + H₂↑ (khí không màu)',
    category: 'gas',
    phenomenon: {
      type: 'gas_bubble',
      liquidColorHex: 0xf1f5f9,
      liquidColorName: 'Trong suốt sủi bọt',
      gasColorHex: 0xffffff,
      gasName: 'Bọt khí H₂ không màu',
      tempChangeCelsius: 18,
      description: 'Bọt khí H₂ nổi lên mãnh liệt từ bề mặt mảnh kẽm, đáy ống nghiệm ấm dần lên.',
    },
    safetyWarning: {
      level: 'warning',
      title: 'Khí Hydro dễ nổ',
      message: 'Khí H₂ nhẹ hơn không khí và hỗn hợp với O₂ dễ nổ nếu tiếp xúc tia lửa điện!',
    },
    explanation: 'Kẽm có tính khử mạnh hơn hydro (E° = -0.76V) nên khử ion H⁺ thành khí H₂ tự do.',
  },

  // 6. Na2CO3 + HCl -> NaCl + CO2 + H2O
  {
    id: 'rx_na2co3_hcl',
    reactants: ['Na2CO3', 'HCl'],
    title: 'Axit mạnh đẩy Axit yếu giải phóng CO2',
    equation: 'Na₂CO₃(dd) + 2HCl(dd) → 2NaCl(dd) + CO₂↑ + H₂O(l)',
    category: 'gas',
    phenomenon: {
      type: 'gas_bubble',
      liquidColorHex: 0xf8fafc,
      liquidColorName: 'Trong suốt sủi bọt mạnh',
      gasColorHex: 0xffffff,
      gasName: 'Khí CO₂ sủi bọt ào ạt',
      tempChangeCelsius: 5,
      description: 'Sủi bọt khí CO₂ ào ạt như nước ngọt có ga, bọt dâng cao trong ống nghiệm.',
    },
    explanation: 'Ion CO₃²⁻ nhận proton H⁺ tạo axit cacbonic H₂CO₃ kém bền, lập tức phân rã thành CO₂ và H₂O.',
  },

  // 7. NaOH + HCl -> NaCl + H2O
  {
    id: 'rx_naoh_hcl',
    reactants: ['NaOH', 'HCl'],
    title: 'Phản ứng trung hòa Axit - Bazơ',
    equation: 'NaOH(dd) + HCl(dd) → NaCl(dd) + H₂O(l) (ΔH = -57.3 kJ/mol)',
    category: 'neutralization',
    phenomenon: {
      type: 'heat',
      liquidColorHex: 0xe0f2fe,
      liquidColorName: 'Trong suốt không màu',
      tempChangeCelsius: 24,
      description: 'Dung dịch hoàn toàn trong suốt nhưng tỏa nhiệt mạnh, nhiệt kế tăng vọt từ 25°C lên 49°C.',
    },
    safetyWarning: {
      level: 'info',
      title: 'Tỏa nhiệt phản ứng',
      message: 'Nhiệt trung hòa tỏa ra có thể làm nóng thành thủy tinh, cẩn thận khi cầm nắm.',
    },
    explanation: 'Bản chất phản ứng là ion H⁺ kết hợp với OH⁻ tạo thành phân tử nước, giải phóng năng lượng liên kết.',
  },

  // 8. NaOH + Phenol -> Hồng tím
  {
    id: 'rx_naoh_phenol',
    reactants: ['NaOH', 'Phenol'],
    title: 'Chỉ thị pH: Phenolphtalein hóa hồng rực rỡ',
    equation: 'Phenolphtalein(không màu) + OH⁻ → Dianion Phenolphtalein(đỏ hồng)',
    category: 'complex',
    phenomenon: {
      type: 'color_change',
      liquidColorHex: 0xdb2777, // Vivid Phenolphthalein magenta pink
      liquidColorName: 'Hồng tím cánh sen rực rỡ',
      tempChangeCelsius: 0,
      description: 'Ngay khi giọt kiềm tiếp xúc, toàn bộ dung dịch bừng sáng màu hồng tím cánh sen rực rỡ!',
    },
    explanation: 'Trong môi trường kiềm (pH > 8.3), cấu trúc vòng lacton của phân tử mở ra tạo hệ liên hợp quinoid màu hồng.',
  },

  // 9. CuSO4 + NH3 -> Phức chất màu xanh thẫm
  {
    id: 'rx_cu_nh3',
    reactants: ['CuSO4', 'NH3'],
    title: 'Tạo phức chất Đồng tetramin xanh thẫm',
    equation: 'CuSO₄ + 4NH₃ + 2H₂O → [Cu(NH₃)₄(H₂O)₂]SO₄ (xanh thẫm hòa tan)',
    category: 'complex',
    phenomenon: {
      type: 'color_change',
      liquidColorHex: 0x1e3a8a, // Deep royal indigo
      liquidColorName: 'Xanh thẫm hoàng gia (Deep Blue)',
      tempChangeCelsius: 6,
      description: 'Ban đầu xuất hiện kết tủa nhạt, sau đó tan hoàn toàn thành dung dịch xanh thẫm óng ánh.',
    },
    safetyWarning: {
      level: 'warning',
      title: 'Khí Amoniac',
      message: 'NH₃ bốc hơi có mùi khai nồng, cần đậy nắp lọ sau khi sử dụng.',
    },
    explanation: 'Phân tử NH₃ có cặp electron tự do trên nguyên tử N, tạo 4 liên kết phối trí với ion Cu²⁺ tạo ion phức bền vững.',
  },

  // 10. FeSO4 + NaOH -> Fe(OH)2 -> Fe(OH)3
  {
    id: 'rx_feso4_naoh',
    reactants: ['FeSO4', 'NaOH'],
    title: 'Kết tủa Sắt(II) hidroxit hóa nâu ngoài không khí',
    equation: 'FeSO₄(dd) + 2NaOH(dd) → Fe(OH)₂↓ (trắng xanh) ──(O₂+H₂O)──> Fe(OH)₃↓ (nâu đỏ)',
    category: 'precipitation',
    phenomenon: {
      type: 'precipitate',
      precipitateColorHex: 0x6ee7b7, // White green
      precipitateColorName: 'Trắng xanh ngọc chuyển dần nâu',
      liquidColorHex: 0xa7f3d0,
      liquidColorName: 'Xanh lục mờ',
      tempChangeCelsius: 3,
      description: 'Kết tủa màu trắng xanh xuất hiện, lớp bề mặt tiếp xúc oxy không khí chuyển dần sang màu nâu đỏ.',
    },
    explanation: 'Fe(OH)₂ có tính khử mạnh, dễ bị oxy hòa tan trong nước oxi hóa thành Fe(OH)₃.',
  },

  // 11. Cu + HNO3 -> Cu(NO3)2 + NO2 + H2O
  {
    id: 'rx_cu_hno3',
    reactants: ['Cu', 'HNO3'],
    title: 'Đồng tác dụng Axit nitric sinh khí NO2 nâu đỏ',
    equation: 'Cu(r) + 4HNO₃(đặc) → Cu(NO₃)₂(dd) + 2NO₂↑ (nâu đỏ độc) + 2H₂O(l)',
    category: 'redox',
    phenomenon: {
      type: 'fume',
      liquidColorHex: 0x059669, // Emerald green to blue
      liquidColorName: 'Xanh lục chuyển xanh lam',
      gasColorHex: 0xb45309, // Brown red heavy NO2 gas
      gasName: 'Khí NO₂ màu nâu đỏ đậm',
      fumeDirection: 'down',
      tempChangeCelsius: 35,
      description: 'Dung dịch sôi bùng lên chuyển màu xanh, cuộn khói khí NO₂ màu nâu đỏ nặng hơn không khí tràn xuống quanh miệng ống!',
    },
    safetyWarning: {
      level: 'danger',
      title: '⚠️ NGUY HIỂM: Khí NO₂ cực độc!',
      message: 'Khí NO₂ gây bỏng phổi, phù phổi cấp! BẮT BUỘC chỉ được mô phỏng trong tủ hút khí độc.',
    },
    explanation: 'Đồng bị HNO₃ đặc oxi hóa lên Cu²⁺, còn N(+5) bị khử về N(+4) tạo khí NO₂ màu nâu đỏ.',
  },

  // 12. Ba(OH)2 + H2SO4 -> BaSO4 + H2O
  {
    id: 'rx_baoh2_h2so4',
    reactants: ['Ba_OH_2', 'H2SO4'],
    title: 'Vừa trung hòa vừa tạo kết tủa BaSO4',
    equation: 'Ba(OH)₂(dd) + H₂SO₄(dd) → BaSO₄↓ (trắng tuyết) + 2H₂O(l)',
    category: 'precipitation',
    phenomenon: {
      type: 'precipitate',
      precipitateColorHex: 0xffffff,
      precipitateColorName: 'Trắng tinh khiết',
      liquidColorHex: 0xf1f5f9,
      liquidColorName: 'Nước cất trung tính',
      tempChangeCelsius: 22,
      description: 'Độ dẫn điện của dung dịch giảm về 0, kết tủa trắng tinh khiết lắng xuống kèm tỏa nhiệt.',
    },
    explanation: 'Cả 2 ion dương và âm đều bị triệt tiêu khỏi dung dịch: Ba²⁺ + SO₄²⁻ → BaSO₄↓ và H⁺ + OH⁻ → H₂O.',
  },

  // 13. KMnO4 + HCl -> Cl2 + MnCl2
  {
    id: 'rx_kmno4_hcl',
    reactants: ['KMnO4', 'HCl'],
    title: 'Điều chế khí Clo trong phòng thí nghiệm',
    equation: '2KMnO₄ + 16HCl(đặc) → 2KCl + 2MnCl₂ + 5Cl₂↑ (vàng lục) + 8H₂O',
    category: 'redox',
    phenomenon: {
      type: 'fume',
      liquidColorHex: 0xfef9c3, // Pale yellow/colorless
      liquidColorName: 'Mất màu tím sẫm thành trong suốt',
      gasColorHex: 0xfde68a, // Heavy yellow Cl2 gas
      gasName: 'Khí Clo Cl₂ vàng lục (nặng hơn không khí)',
      fumeDirection: 'down',
      tempChangeCelsius: 16,
      description: 'Màu tím đen của KMnO₄ bị tẩy màu biến mất, khí Clo vàng lục nặng tràn xuống quanh thành ống nghiệm.',
    },
    safetyWarning: {
      level: 'danger',
      title: '⚠️ KHÍ CLO ĐỘC HẠI',
      message: 'Khí Clo Cl₂ phá hủy niêm mạc đường hô hấp! Trong thực tế phải dẫn khí qua bình chứa kiềm để hấp thụ.',
    },
    explanation: 'Mn(+7) bị khử xuống Mn(+2) không màu, Cl(-1) bị oxi hóa thành khí tự do Cl₂.',
  },

  // 14. AgNO3 + KI -> AgI + KNO3
  {
    id: 'rx_ag_ki',
    reactants: ['AgNO3', 'KI'],
    title: 'Nhận biết gốc Iotua tạo kết tủa AgI vàng đậm',
    equation: 'AgNO₃(dd) + KI(dd) → AgI↓ (vàng tươi đậm) + KNO₃(dd)',
    category: 'precipitation',
    phenomenon: {
      type: 'precipitate',
      precipitateColorHex: 0xfacc15, // Bright canary yellow
      precipitateColorName: 'Vàng tươi đậm',
      liquidColorHex: 0xf8fafc,
      liquidColorName: 'Trong suốt',
      tempChangeCelsius: 1,
      description: 'Kết tủa màu vàng tươi rực rỡ xuất hiện ngay tại điểm tiếp xúc hai giọt chất lỏng.',
    },
    explanation: 'AgI có tích số tan cực nhỏ (8.5 × 10⁻¹⁷), không tan cả trong dung dịch amoniac đậm đặc.',
  },

  // 15. CH3COOH + Na2CO3 -> CH3COONa + CO2 + H2O
  {
    id: 'rx_ch3cooh_na2co3',
    reactants: ['CH3COOH', 'Na2CO3'],
    title: 'Giấm ăn sủi bọt khí CO2 với Baking Soda',
    equation: '2CH₃COOH + Na₂CO₃ → 2CH₃COONa + CO₂↑ + H₂O',
    category: 'gas',
    phenomenon: {
      type: 'gas_bubble',
      liquidColorHex: 0xf8fafc,
      liquidColorName: 'Trong suốt',
      gasColorHex: 0xffffff,
      gasName: 'Khí CO₂ sủi bọt',
      tempChangeCelsius: -2, // Endothermic slightly
      description: 'Sủi bọt khí CO₂ rào rạt, dung dịch hơi lạnh đi nhẹ do phản ứng thu nhiệt nhẹ.',
    },
    explanation: 'Thí nghiệm kinh điển tạo mô hình núi lửa phun trào bằng nguyên liệu gia đình an toàn.',
  },

  // 16. Cu + H2SO4 -> CuSO4 + SO2 + H2O
  {
    id: 'rx_cu_h2so4',
    reactants: ['Cu', 'H2SO4'],
    title: 'Đồng tác dụng Axit Sunfuric đặc nóng sinh SO2',
    equation: 'Cu(r) + 2H₂SO₄(đặc, nóng) → CuSO₄(dd) + SO₂↑ (mùi hắc) + 2H₂O',
    category: 'redox',
    phenomenon: {
      type: 'fume',
      liquidColorHex: 0x3b82f6,
      liquidColorName: 'Xanh lam ngọc',
      gasColorHex: 0xe2e8f0,
      gasName: 'Khí SO₂ không màu mùi hắc',
      tempChangeCelsius: 28,
      description: 'Mảnh đồng tan dần, dung dịch hóa xanh lam ngọc, sinh bọt khí SO₂ mùi hắc cay mũi.',
    },
    safetyWarning: {
      level: 'danger',
      title: 'Khí SO₂ độc gây co thắt phế quản',
      message: 'Khí SO₂ là nguyên nhân chính gây mưa axit, phải hấp thụ bằng dung dịch xút dư.',
    },
    explanation: 'S(+6) trong H₂SO₄ đặc nóng oxi hóa kim loại đồng thành Cu²⁺ và giải phóng khí SO₂.',
  },

  // 17. Zn + CuSO4 -> ZnSO4 + Cu
  {
    id: 'rx_zn_cuso4',
    reactants: ['Zn', 'CuSO4'],
    title: 'Kẽm đẩy Đồng ra khỏi dung dịch muối (Pin điện hóa)',
    equation: 'Zn(r) + CuSO₄(dd) → ZnSO₄(dd) + Cu↓ (bám đỏ trên kẽm)',
    category: 'redox',
    phenomenon: {
      type: 'precipitate',
      precipitateColorHex: 0xb45309,
      precipitateColorName: 'Kim loại đồng màu đỏ gạch',
      liquidColorHex: 0x94a3b8,
      liquidColorName: 'Màu xanh lam nhạt dần thành không màu',
      tempChangeCelsius: 14,
      description: 'Dung dịch màu xanh lam nhạt dần, trên bề mặt hạt kẽm bám một lớp kim loại màu đỏ gạch.',
    },
    explanation: 'Cơ sở của pin Volta và pin Galvani: kẽm nhường 2e cho ion Cu²⁺ để giải phóng đồng tự do.',
  },

  // 18. FeCl3 + NH3 -> Fe(OH)3 + NH4Cl
  {
    id: 'rx_fecl3_nh3',
    reactants: ['FeCl3', 'NH3'],
    title: 'Amoniac tạo kết tủa Sắt(III) hidroxit',
    equation: 'FeCl₃(dd) + 3NH₃ + 3H₂O → Fe(OH)₃↓ (nâu đỏ) + 3NH₄Cl(dd)',
    category: 'precipitation',
    phenomenon: {
      type: 'precipitate',
      precipitateColorHex: 0x7f1d1d,
      precipitateColorName: 'Nâu đỏ dạng gel',
      liquidColorHex: 0xfef08a,
      liquidColorName: 'Vàng rơm',
      tempChangeCelsius: 4,
      description: 'Xuất hiện mảng kết tủa nâu đỏ dạng keo lắng xuống, không tan ngay cả khi dư amoniac.',
    },
    explanation: 'NH₃ tan trong nước tạo OH⁻ nồng độ vừa đủ để kết tủa Fe³⁺ nhưng không tạo phức hòa tan như với Cu²⁺.',
  },
];

/**
 * Detect matching reaction from the reagents currently in the test tube
 */
export function detectLabReaction(tubeReagentIds: string[]): LabReaction | null {
  if (tubeReagentIds.length < 2) return null;
  const set = new Set(tubeReagentIds);

  for (const rx of LAB_REACTIONS_DB) {
    const allPresent = rx.reactants.every((req) => set.has(req));
    if (allPresent) {
      return rx;
    }
  }
  return null;
}