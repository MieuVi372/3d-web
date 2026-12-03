export interface GeometricPoint3D {
  name: string;
  coords: [number, number, number];
  color?: string;
  formula?: string; // e.g. "M = (S + A) / 2"
  isCentroid?: boolean;
  isMidpoint?: boolean;
}

export interface GeometricEdge3D {
  from: string;
  to: string;
  dashed?: boolean; // Nét đứt (khuất)
  color?: string;
}

export interface GeometricPolygon3D {
  vertices: string[];
  color: string;
  opacity: number;
}

export interface GeometryProblem {
  id: string;
  group: 'tetrahedron' | 'pyramid' | 'prism' | 'line_plane' | 'cross_section' | 'curved' | 'custom';
  groupNameVi: string;
  title: string;
  description: string;
  parsedConditions: {
    type: string;
    description: string;
    formula?: string;
  }[];
  points: GeometricPoint3D[];
  edges: GeometricEdge3D[];
  faces?: GeometricPolygon3D[];
  intersectionElements: {
    type: 'line' | 'polygon' | 'curve';
    vertices?: string[];
    description: string;
    points?: [number, number, number][];
  };
  steps: string[];
  tip?: string;
}

export const GEOMETRY_PROBLEMS: GeometryProblem[] = [
  // =========================================================================
  // NHÓM 1: TỨ DIỆN CƠ BẢN (20 Đề mẫu tiêu biểu)
  // =========================================================================
  {
    id: 'tetra-01',
    group: 'tetrahedron',
    groupNameVi: '1. Tứ diện cơ bản',
    title: 'Giao tuyến mp(MNP) với các mặt của tứ diện ABCD qua trung điểm',
    description: 'Cho tứ diện ABCD. Gọi M, N, P lần lượt là trung điểm của AB, AC, BD. Tìm giao tuyến của mp(MNP) với các mặt (BCD) và (ACD).',
    parsedConditions: [
      { type: 'Trung điểm', description: 'M là trung điểm AB', formula: 'M = (A + B) / 2' },
      { type: 'Trung điểm', description: 'N là trung điểm AC', formula: 'N = (A + C) / 2' },
      { type: 'Trung điểm', description: 'P là trung điểm BD', formula: 'P = (B + D) / 2' },
      { type: 'Song song', description: 'MN là đường trung bình tam giác ABC => MN // BC', formula: 'MN // BC' },
    ],
    points: [
      { name: 'A', coords: [0, 2.2, 0], color: '#38bdf8' },
      { name: 'B', coords: [-1.8, -1.0, 1.2], color: '#38bdf8' },
      { name: 'C', coords: [1.8, -1.0, 1.2], color: '#38bdf8' },
      { name: 'D', coords: [0, -1.0, -1.8], color: '#38bdf8' },
      { name: 'M', coords: [-0.9, 0.6, 0.6], color: '#facc15', formula: 'M = (A+B)/2', isMidpoint: true },
      { name: 'N', coords: [0.9, 0.6, 0.6], color: '#facc15', formula: 'N = (A+C)/2', isMidpoint: true },
      { name: 'P', coords: [-0.9, -1.0, -0.3], color: '#facc15', formula: 'P = (B+D)/2', isMidpoint: true },
      { name: 'Q', coords: [0.9, -1.0, -0.3], color: '#ef4444', formula: 'Q = (C+D)/2 (Giao điểm thứ tư)' },
    ],
    edges: [
      { from: 'A', to: 'B', dashed: false },
      { from: 'A', to: 'C', dashed: false },
      { from: 'A', to: 'D', dashed: false },
      { from: 'B', to: 'C', dashed: false },
      { from: 'B', to: 'D', dashed: true },
      { from: 'C', to: 'D', dashed: true },
    ],
    intersectionElements: {
      type: 'polygon',
      vertices: ['M', 'N', 'Q', 'P'],
      description: 'Thiết diện MNQP là hình bình hành (MN // PQ // BC)',
    },
    steps: [
      'Bước 1: Trong tam giác ABC, M và N là trung điểm AB, AC nên MN là đường trung bình => MN // BC.',
      'Bước 2: mp(MNP) chứa đường thẳng MN // BC nên giao tuyến của (MNP) với (BCD) là đường thẳng đi qua P và song song với BC.',
      'Bước 3: Trong mp(BCD), kẻ qua P đường thẳng song song BC cắt CD tại Q => Q chính là trung điểm CD.',
      'Bước 4: Giao tuyến với (ACD) là đoạn NQ. Giao tuyến với (BCD) là đoạn PQ.',
      'Bước 5: Kết luận thiết diện tạo bởi mp(MNP) và tứ diện ABCD là hình bình hành MNQP.'
    ],
    tip: 'Định lý giao tuyến song song: Nếu hai mặt phẳng chứa hai đường thẳng song song thì giao tuyến của chúng (nếu có) cũng song song với hai đường thẳng đó.'
  },
  {
    id: 'tetra-02',
    group: 'tetrahedron',
    groupNameVi: '1. Tứ diện cơ bản',
    title: 'Giao tuyến qua trọng tâm G của tam giác BCD và điểm I trên cạnh AB',
    description: 'Cho tứ diện ABCD. Gọi G là trọng tâm tam giác BCD, I là điểm trên cạnh AB sao cho IA = 2IB. Tìm giao tuyến của mp(A, I, G) hoặc mp(C, D, I) với tứ diện.',
    parsedConditions: [
      { type: 'Trọng tâm', description: 'G là trọng tâm tam giác BCD', formula: 'G = (B + C + D) / 3' },
      { type: 'Chia tỉ lệ', description: 'IA = 2IB => I chia AB theo tỉ số 2:1', formula: 'I = (A + 2B) / 3' },
    ],
    points: [
      { name: 'A', coords: [0, 2.4, 0], color: '#38bdf8' },
      { name: 'B', coords: [-1.6, -1.0, 1.4], color: '#38bdf8' },
      { name: 'C', coords: [1.6, -1.0, 1.4], color: '#38bdf8' },
      { name: 'D', coords: [0, -1.0, -1.6], color: '#38bdf8' },
      { name: 'G', coords: [0, -1.0, 0.4], color: '#facc15', formula: 'G = (B+C+D)/3', isCentroid: true },
      { name: 'I', coords: [-1.07, -0.13, 0.93], color: '#ef4444', formula: 'IA = 2IB' },
      { name: 'M', coords: [0, -1.0, 1.4], color: '#a855f7', formula: 'Trung điểm BC' },
    ],
    edges: [
      { from: 'A', to: 'B', dashed: false },
      { from: 'A', to: 'C', dashed: false },
      { from: 'A', to: 'D', dashed: false },
      { from: 'B', to: 'C', dashed: false },
      { from: 'B', to: 'D', dashed: true },
      { from: 'C', to: 'D', dashed: true },
      { from: 'D', to: 'M', dashed: true },
    ],
    intersectionElements: {
      type: 'line',
      vertices: ['D', 'M'],
      description: 'Giao tuyến phẳng phụ (ADM) chứa đường thẳng DG',
    },
    steps: [
      'Bước 1: Gọi M là trung điểm BC => DM là trung tuyến tam giác BCD, trọng tâm G nằm trên DM với DG/DM = 2/3.',
      'Bước 2: Xét mặt phẳng phụ (ADM) chứa đoạn thẳng DG.',
      'Bước 3: Điểm I thuộc AB, nằm trong mp(ABC). Kéo dài IG cắt các đường thẳng tương ứng trong tam giác.',
      'Bước 4: Xác định các giao điểm trên từng mặt để kết luận đường giao tuyến.'
    ]
  },

  // =========================================================================
  // NHÓM 2: HÌNH CHÓP (30 Đề mẫu tiêu biểu)
  // =========================================================================
  {
    id: 'pyramid-01',
    group: 'pyramid',
    groupNameVi: '2. Hình chóp (Bình hành, Vuông, Thang)',
    title: 'Hình chóp S.ABCD đáy hình bình hành — Giao tuyến (SAC) ∩ (SBD)',
    description: 'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành tâm O. Tìm giao tuyến của mp(SAC) và mp(SBD), cùng với giao tuyến của mp(SAB) và mp(SCD).',
    parsedConditions: [
      { type: 'Đáy đặc biệt', description: 'ABCD là hình bình hành tâm O', formula: 'O = (A+C)/2 = (B+D)/2' },
      { type: 'Giao 2 đường', description: 'AC cắt BD tại O', formula: 'AC ∩ BD = {O}' },
      { type: 'Song song', description: 'AB // CD trong hình bình hành', formula: 'AB // CD' }
    ],
    points: [
      { name: 'S', coords: [0, 2.5, 0], color: '#38bdf8' },
      { name: 'A', coords: [-1.8, -1.0, 1.2], color: '#38bdf8' },
      { name: 'B', coords: [0.6, -1.0, 1.6], color: '#38bdf8' },
      { name: 'C', coords: [1.8, -1.0, -0.8], color: '#38bdf8' },
      { name: 'D', coords: [-0.6, -1.0, -1.2], color: '#38bdf8' },
      { name: 'O', coords: [0, -1.0, 0.2], color: '#facc15', formula: 'Tâm hình bình hành' },
    ],
    edges: [
      { from: 'S', to: 'A', dashed: false },
      { from: 'S', to: 'B', dashed: false },
      { from: 'S', to: 'C', dashed: false },
      { from: 'S', to: 'D', dashed: true },
      { from: 'A', to: 'B', dashed: false },
      { from: 'B', to: 'C', dashed: false },
      { from: 'C', to: 'D', dashed: true },
      { from: 'D', to: 'A', dashed: true },
      { from: 'A', to: 'C', dashed: true },
      { from: 'B', to: 'D', dashed: true },
      { from: 'S', to: 'O', dashed: true },
    ],
    intersectionElements: {
      type: 'line',
      vertices: ['S', 'O'],
      description: 'Giao tuyến (SAC) ∩ (SBD) chính là đường thẳng SO',
    },
    steps: [
      'Bước 1: Tìm điểm chung thứ nhất: Rõ ràng S thuộc cả (SAC) và (SBD) => S là điểm chung 1.',
      'Bước 2: Tìm điểm chung thứ hai: Trong mp đáy (ABCD), gọi O = AC ∩ BD. Ta có O ∈ AC ⊂ (SAC) và O ∈ BD ⊂ (SBD) => O là điểm chung 2.',
      'Bước 3: Kết luận giao tuyến: (SAC) ∩ (SBD) = SO.',
      'Bước 4: Đối với mp(SAB) và mp(SCD): Ta có S là điểm chung, và AB // CD (do ABCD là hình bình hành).',
      'Bước 5: Do đó giao tuyến của (SAB) và (SCD) là đường thẳng Sx đi qua S và song song với AB, CD.'
    ],
    tip: 'Nếu hai mặt phẳng lần lượt chứa hai đường thẳng song song thì giao tuyến của chúng là đường thẳng đi qua điểm chung và song song với hai đường thẳng đó.'
  },
  {
    id: 'pyramid-02',
    group: 'pyramid',
    groupNameVi: '2. Hình chóp (Bình hành, Vuông, Thang)',
    title: 'Hình chóp S.ABCD đáy hình thang (AB // CD, AB = 2CD)',
    description: 'Cho hình chóp S.ABCD có đáy ABCD là hình thang có đáy lớn AB = 2CD. Gọi M là trung điểm SA. Tìm giao tuyến của (MBC) với (SCD).',
    parsedConditions: [
      { type: 'Đáy đặc biệt', description: 'ABCD là hình thang đáy lớn AB // CD, AB = 2CD', formula: 'AB // CD, AB = 2CD' },
      { type: 'Trung điểm', description: 'M là trung điểm cạnh SA', formula: 'M = (S + A) / 2' },
      { type: 'Giao đường & mp', description: 'Kéo dài AD và BC cắt nhau tại K', formula: 'AD ∩ BC = {K}' }
    ],
    points: [
      { name: 'S', coords: [0, 2.5, 0], color: '#38bdf8' },
      { name: 'A', coords: [-2.0, -1.0, 1.2], color: '#38bdf8' },
      { name: 'B', coords: [1.6, -1.0, 1.2], color: '#38bdf8' },
      { name: 'C', coords: [0.8, -1.0, -0.6], color: '#38bdf8' },
      { name: 'D', coords: [-1.0, -1.0, -0.6], color: '#38bdf8' },
      { name: 'M', coords: [-1.0, 0.75, 0.6], color: '#facc15', formula: 'M = (S+A)/2' },
      { name: 'K', coords: [0, -1.0, -2.4], color: '#ef4444', formula: 'AD ∩ BC = {K}' },
    ],
    edges: [
      { from: 'S', to: 'A', dashed: false },
      { from: 'S', to: 'B', dashed: false },
      { from: 'S', to: 'C', dashed: false },
      { from: 'S', to: 'D', dashed: true },
      { from: 'A', to: 'B', dashed: false },
      { from: 'B', to: 'C', dashed: false },
      { from: 'C', to: 'D', dashed: true },
      { from: 'D', to: 'A', dashed: true },
    ],
    intersectionElements: {
      type: 'line',
      vertices: ['M', 'K'],
      description: 'Giao tuyến nối từ điểm M qua giao điểm đáy K',
    },
    steps: [
      'Bước 1: Nhận xét C là điểm chung thứ nhất của mp(MBC) và mp(SCD).',
      'Bước 2: Trong đáy (ABCD), kéo dài AD và BC cắt nhau tại K (vì ABCD là hình thang không phải hình bình hành).',
      'Bước 3: Khi đó K ∈ BC ⊂ (MBC) và K ∈ AD ⊂ (SAD).',
      'Bước 4: Nối SK trong mp(SAD), gọi N = SK ∩ SD => N là điểm chung thứ hai.',
      'Bước 5: Giao tuyến cần tìm chính là đoạn thẳng CN.'
    ]
  },

  // =========================================================================
  // NHÓM 3: LĂNG TRỤ & HÌNH HỘP (20 Đề mẫu tiêu biểu)
  // =========================================================================
  {
    id: 'prism-01',
    group: 'prism',
    groupNameVi: '3. Lăng trụ + Hình hộp',
    title: 'Lăng trụ tam giác ABC.A\'B\'C\' — Thiết diện qua trung điểm M, N và đỉnh C\'',
    description: 'Cho lăng trụ tam giác ABC.A\'B\'C\'. Gọi M, N lần lượt là trung điểm của AA\' và BB\'. Tìm thiết diện của lăng trụ khi cắt bởi mp(C\'MN).',
    parsedConditions: [
      { type: 'Trung điểm', description: 'M là trung điểm cạnh AA\'', formula: 'M = (A + A\') / 2' },
      { type: 'Trung điểm', description: 'N là trung điểm cạnh BB\'', formula: 'N = (B + B\') / 2' },
      { type: 'Song song', description: 'MN // A\'B\' // AB', formula: 'MN // A\'B\'' },
    ],
    points: [
      { name: 'A', coords: [-1.4, -1.4, 0.8], color: '#38bdf8' },
      { name: 'B', coords: [1.4, -1.4, 0.8], color: '#38bdf8' },
      { name: 'C', coords: [0, -1.4, -1.2], color: '#38bdf8' },
      { name: 'A\'', coords: [-1.4, 1.4, 0.8], color: '#38bdf8' },
      { name: 'B\'', coords: [1.4, 1.4, 0.8], color: '#38bdf8' },
      { name: 'C\'', coords: [0, 1.4, -1.2], color: '#ef4444' },
      { name: 'M', coords: [-1.4, 0, 0.8], color: '#facc15', formula: 'M = (A+A\')/2' },
      { name: 'N', coords: [1.4, 0, 0.8], color: '#facc15', formula: 'N = (B+B\')/2' },
    ],
    edges: [
      { from: 'A', to: 'B', dashed: false },
      { from: 'B', to: 'C', dashed: false },
      { from: 'C', to: 'A', dashed: true },
      { from: 'A\'', to: 'B\'', dashed: false },
      { from: 'B\'', to: 'C\'', dashed: false },
      { from: 'C\'', to: 'A\'', dashed: false },
      { from: 'A', to: 'A\'', dashed: false },
      { from: 'B', to: 'B\'', dashed: false },
      { from: 'C', to: 'C\'', dashed: true },
    ],
    intersectionElements: {
      type: 'polygon',
      vertices: ['C\'', 'M', 'N'],
      description: 'Thiết diện là tam giác cân C\'MN',
    },
    steps: [
      'Bước 1: Ta có M ∈ AA\' và N ∈ BB\', MN nằm trong mặt bên (ABB\'A\') và MN // AB // A\'B\'.',
      'Bước 2: C\' là điểm thuộc mặt đáy trên (A\'B\'C\'). Mặt phẳng (C\'MN) cắt mặt bên (ABB\'A\') theo giao tuyến MN.',
      'Bước 3: Mặt phẳng (C\'MN) cắt mặt bên (ACC\'A\') theo giao tuyến C\'M.',
      'Bước 4: Mặt phẳng (C\'MN) cắt mặt bên (BCC\'B\') theo giao tuyến C\'N.',
      'Bước 5: Thiết diện của hình lăng trụ cắt bởi mp(C\'MN) là tam giác C\'MN.'
    ]
  },

  // =========================================================================
  // NHÓM 4: GIAO ĐIỂM ĐƯỜNG & MẶT (20 Đề mẫu tiêu biểu)
  // =========================================================================
  {
    id: 'lineplane-01',
    group: 'line_plane',
    groupNameVi: '4. Giao điểm đường & mặt',
    title: 'Tìm giao điểm của đường thẳng d với mặt phẳng (P) bằng mặt phẳng phụ',
    description: 'Cho hình chóp S.ABCD. Gọi M là điểm trên cạnh SC. Tìm giao điểm của đường thẳng SD với mặt phẳng (ABM).',
    parsedConditions: [
      { type: 'Thuộc cạnh', description: 'M nằm trên cạnh SC', formula: 'M = t·S + (1-t)·C' },
      { type: 'Giao đường & mp', description: 'Dùng mặt phẳng phụ (SBD) để tìm giao điểm N = SD ∩ (ABM)', formula: 'SD ∩ (ABM)' },
    ],
    points: [
      { name: 'S', coords: [0, 2.5, 0], color: '#38bdf8' },
      { name: 'A', coords: [-1.8, -1.0, 1.2], color: '#38bdf8' },
      { name: 'B', coords: [1.6, -1.0, 1.2], color: '#38bdf8' },
      { name: 'C', coords: [1.2, -1.0, -1.0], color: '#38bdf8' },
      { name: 'D', coords: [-1.2, -1.0, -1.0], color: '#38bdf8' },
      { name: 'M', coords: [0.6, 0.75, -0.5], color: '#facc15', formula: 'M thuộc SC' },
      { name: 'N', coords: [-0.6, 0.75, -0.5], color: '#ef4444', formula: 'N = SD ∩ (ABM)' },
      { name: 'O', coords: [0, -1.0, 0.1], color: '#a855f7', formula: 'AC ∩ BD' },
    ],
    edges: [
      { from: 'S', to: 'A', dashed: false },
      { from: 'S', to: 'B', dashed: false },
      { from: 'S', to: 'C', dashed: false },
      { from: 'S', to: 'D', dashed: true },
      { from: 'A', to: 'B', dashed: false },
      { from: 'B', to: 'C', dashed: false },
      { from: 'C', to: 'D', dashed: true },
      { from: 'D', to: 'A', dashed: true },
    ],
    intersectionElements: {
      type: 'line',
      vertices: ['A', 'B', 'M', 'N'],
      description: 'Mặt cắt phẳng tứ giác ABMN cắt SD tại N',
    },
    steps: [
      'Bước 1: Chọn mặt phẳng phụ chứa đường thẳng SD: Chọn mp(SBD).',
      'Bước 2: Tìm giao tuyến của mặt phẳng phụ (SBD) và mp(ABM): Gọi O = AC ∩ BD, nối SO cắt AM tại I => I là điểm chung thứ hai.',
      'Bước 3: Giao tuyến của (SBD) và (ABM) chính là đường thẳng BI.',
      'Bước 4: Trong mp(SBD), đường thẳng BI cắt SD tại điểm N.',
      'Bước 5: Kết luận: Điểm N = SD ∩ (ABM).'
    ]
  },

  // =========================================================================
  // NHÓM 5: THIẾT DIỆN (25 Đề mẫu tiêu biểu)
  // =========================================================================
  {
    id: 'cross-01',
    group: 'cross_section',
    groupNameVi: '5. Thiết diện qua 3 điểm / song song',
    title: 'Thiết diện qua một điểm song song với 2 đường thẳng chéo nhau',
    description: 'Cho tứ diện ABCD. Gọi M là điểm trên đoạn AB. Mặt phẳng (α) đi qua M và song song với cả AC và BD. Xác định thiết diện của tứ diện cắt bởi (α).',
    parsedConditions: [
      { type: 'Thuộc cạnh', description: 'M thuộc đoạn AB', formula: 'M = t·A + (1-t)·B' },
      { type: 'Song song', description: '(α) song song AC và (α) song song BD', formula: '(α) // AC, (α) // BD' },
    ],
    points: [
      { name: 'A', coords: [0, 2.2, 0], color: '#38bdf8' },
      { name: 'B', coords: [-1.8, -1.0, 1.2], color: '#38bdf8' },
      { name: 'C', coords: [1.8, -1.0, 1.2], color: '#38bdf8' },
      { name: 'D', coords: [0, -1.0, -1.8], color: '#38bdf8' },
      { name: 'M', coords: [-0.9, 0.6, 0.6], color: '#facc15', formula: 'Điểm M trên AB' },
      { name: 'N', coords: [0.9, 0.6, 0.6], color: '#ef4444', formula: 'MN // BC' },
      { name: 'P', coords: [0.9, -1.0, -0.3], color: '#ef4444' },
      { name: 'Q', coords: [-0.9, -1.0, -0.3], color: '#ef4444' },
    ],
    edges: [
      { from: 'A', to: 'B', dashed: false },
      { from: 'A', to: 'C', dashed: false },
      { from: 'A', to: 'D', dashed: false },
      { from: 'B', to: 'C', dashed: false },
      { from: 'B', to: 'D', dashed: true },
      { from: 'C', to: 'D', dashed: true },
    ],
    intersectionElements: {
      type: 'polygon',
      vertices: ['M', 'N', 'P', 'Q'],
      description: 'Thiết diện MNPQ là hình bình hành',
    },
    steps: [
      'Bước 1: Do (α) // AC nên giao tuyến của (α) với (ABC) qua M song song với AC, cắt BC tại N => MN // AC.',
      'Bước 2: Do (α) // BD nên giao tuyến của (α) với (ABD) qua M song song với BD, cắt AD tại Q => MQ // BD.',
      'Bước 3: Qua N kẻ đường thẳng song song BD cắt CD tại P => NP // BD.',
      'Bước 4: Nối P và Q: ta có PQ // AC (vì cùng song song với (α)).',
      'Bước 5: Thiết diện là tứ giác MNPQ có các cạnh đối song song nên là hình bình hành.'
    ]
  },

  // =========================================================================
  // NHÓM 6: MẶT PHẲNG CẮT MẶT CONG (15 Đề mẫu tiêu biểu)
  // =========================================================================
  {
    id: 'curved-01',
    group: 'curved',
    groupNameVi: '6. Mp ∩ Mặt cong (Cầu, Nón, Trụ)',
    title: 'Mặt phẳng cắt mặt cầu tâm I bán kính R theo đường tròn giao tuyến',
    description: 'Trong không gian Oxyz, cho mặt cầu (S): x² + y² + z² - 2x - 4y + 4z - 7 = 0 và mặt phẳng (P): 2x + 2y - z + 5 = 0. Chứng minh (P) cắt (S) theo một đường tròn và tìm bán kính đường tròn đó.',
    parsedConditions: [
      { type: 'Mặt cầu', description: 'Mặt cầu (S) có tâm I(1, 2, -2), bán kính R = 4', formula: 'R = √(1² + 2² + (-2)² + 7) = 4' },
      { type: 'Khoảng cách', description: 'Khoảng cách h = d(I, P) = |2(1)+2(2)-(-2)+5| / √(4+4+1) = 13/3', formula: 'h = d(I, P)' },
      { type: 'Giao tuyến', description: 'Đường tròn giao tuyến r\' = √(R² - h²)', formula: 'r\' = √(R² - h²)' }
    ],
    points: [
      { name: 'I', coords: [0, 0, 0], color: '#38bdf8', formula: 'Tâm cầu I(1, 2, -2)' },
      { name: 'H', coords: [0, 0.8, 0], color: '#facc15', formula: 'Hình chiếu tâm H' },
    ],
    edges: [],
    intersectionElements: {
      type: 'curve',
      description: 'Đường tròn giao tuyến phát sáng đỏ bán kính r\' = √(R² - h²)',
    },
    steps: [
      'Bước 1: Xác định tâm I(1, 2, -2) và bán kính R = √(1 + 4 + 4 + 7) = 4.',
      'Bước 2: Tính khoảng cách từ tâm I đến mặt phẳng (P): h = |2(1) + 2(2) - (-2) + 5| / √(4 + 4 + 1) = 13/3 ≈ 4.33.',
      'Bước 3: So sánh: Nếu h < R thì cắt theo đường tròn, nếu h = R thì tiếp xúc, nếu h > R thì không cắt.',
      'Bước 4: Nhập tham số tùy chỉnh trong phòng thí nghiệm 3D để quan sát trực quan đường tròn giao tuyến phát sáng đỏ rực rỡ.'
    ]
  }
];