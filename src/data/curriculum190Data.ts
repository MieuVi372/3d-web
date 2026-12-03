export interface Lesson3D {
  id: string;
  subject: 'math' | 'physics' | 'chemistry';
  grade: 9 | 10 | 11 | 12;
  chapter: string;
  lessonNumber: number;
  title: string;
  formula: string;
  modelType: string;
  labels: string[];
  sliders: {
    key: string;
    label: string;
    min: number;
    max: number;
    step: number;
    defaultValue: number;
    unit: string;
  }[];
  quiz: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
  aiSampleProblem: string;
}

// ---------------------------------------------------------------------------
// 190 LESSON CATALOG DEFINITION (MATH: 60, PHYSICS: 70, CHEMISTRY: 60)
// ---------------------------------------------------------------------------

interface RawLessonDef {
  id: string;
  subject: 'math' | 'physics' | 'chemistry';
  grade: 9 | 10 | 11 | 12;
  chapter: string;
  num: number;
  title: string;
  formula: string;
  modelType: string;
  labels: string[];
  sKey: string;
  sLabel: string;
  sMin: number;
  sMax: number;
  sStep: number;
  sDef: number;
  sUnit: string;
  qText: string;
  qOpts: [string, string, string, string];
  qAns: number;
  qExp: string;
  sampleProblem: string;
}

const RAW_LESSONS: RawLessonDef[] = [
  // ==========================================
  // TOÁN HỌC (60 BÀI: 12 + 15 + 18 + 15)
  // ==========================================
  // LỚP 9 (12 bài)
  { id: 'math-9-01', subject: 'math', grade: 9, chapter: 'Căn thức & Đại số', num: 1, title: 'Căn bậc hai số học & Khối vuông', formula: 'x = \\sqrt{a} \\iff x \\ge 0, x^2 = a', modelType: 'square_area', labels: ['Cạnh: x = √a', 'Diện tích: S = a'], sKey: 'a', sLabel: 'Diện tích a', sMin: 1, sMax: 25, sStep: 1, sDef: 9, sUnit: 'đvdt', qText: 'Căn bậc hai số học của 25 là:', qOpts: ['-5', '5', '±5', '25'], qAns: 1, qExp: 'Căn bậc hai số học của số dương a là số không âm x sao cho x² = a.', sampleProblem: 'Tính cạnh mảnh đất hình vuông có diện tích 49 m².' },
  { id: 'math-9-02', subject: 'math', grade: 9, chapter: 'Căn thức & Đại số', num: 2, title: 'Khai phương tích & Hình chữ nhật', formula: '\\sqrt{a \\cdot b} = \\sqrt{a} \\cdot \\sqrt{b}', modelType: 'split_rectangle', labels: ['Cạnh a, b', 'Khai phương: √a·√b'], sKey: 'a', sLabel: 'Kích thước a', sMin: 1, sMax: 16, sStep: 1, sDef: 4, sUnit: '', qText: 'Giá trị √(9 × 16) là:', qOpts: ['12', '144', '24', '7'], qAns: 0, qExp: '√(9 × 16) = √9 × √16 = 3 × 4 = 12.', sampleProblem: 'Rút gọn biểu thức √(25 × 36).' },
  { id: 'math-9-03', subject: 'math', grade: 9, chapter: 'Hàm số bậc nhất', num: 3, title: 'Hàm số bậc nhất y = ax + b', formula: 'y = ax + b \\quad (a \\ne 0)', modelType: 'linear_graph', labels: ['Hệ số góc a', 'Tung độ gốc b'], sKey: 'a', sLabel: 'Hệ số góc a', sMin: -3, sMax: 3, sStep: 0.5, sDef: 1.5, sUnit: '', qText: 'Khi a > 0 thì hàm số y = ax + b:', qOpts: ['Đồng biến', 'Nghịch biến', 'Hằng số', 'Tuần hoàn'], qAns: 0, qExp: 'Hệ số góc a > 0 đồ thị dốc lên, hàm đồng biến trên R.', sampleProblem: 'Vẽ đồ thị y = 2x - 3.' },
  { id: 'math-9-04', subject: 'math', grade: 9, chapter: 'Hàm số bậc nhất', num: 4, title: 'Đường thẳng song song & Trùng nhau', formula: 'd_1 \\parallel d_2 \\iff a = a\', b \\ne b\'', modelType: 'parallel_lines', labels: ['Đường d₁', 'Đường d₂ // d₁'], sKey: 'bDiff', sLabel: 'Khoảng cách tung độ', sMin: 0.5, sMax: 4, sStep: 0.5, sDef: 2, sUnit: '', qText: 'Đường thẳng y = 3x + 1 song song với đường nào?', qOpts: ['y = 3x - 4', 'y = -3x + 1', 'y = x/3 + 1', 'y = 3'], qAns: 0, qExp: 'Hai đường song song khi cùng hệ số góc a = 3 và tung độ gốc khác nhau.', sampleProblem: 'Tìm m để y = mx + 2 song song với y = 4x - 1.' },
  { id: 'math-9-05', subject: 'math', grade: 9, chapter: 'Hệ phương trình bậc nhất', num: 5, title: 'Nghiệm hệ hai PT bậc nhất 2 ẩn', formula: 'a_1x + b_1y = c_1, \\quad a_2x + b_2y = c_2', modelType: 'lines_intersection', labels: ['Giao điểm (x₀, y₀)', 'Nghiệm duy nhất'], sKey: 'x0', sLabel: 'Hoành độ giao điểm', sMin: -3, sMax: 3, sStep: 0.5, sDef: 1, sUnit: '', qText: 'Nghiệm của hệ PT bậc nhất 2 ẩn biểu diễn hình học là:', qOpts: ['Giao điểm 2 đường thẳng', 'Góc giữa 2 đường', 'Độ dài đoạn thẳng', 'Diện tích tam giác'], qAns: 0, qExp: 'Tọa độ giao điểm của hai đường thẳng biểu diễn hai phương trình chính là nghiệm của hệ.', sampleProblem: 'Tìm giao điểm của hai đường thẳng x + y = 4 và x - y = 2.' },
  { id: 'math-9-06', subject: 'math', grade: 9, chapter: 'Hàm số y = ax²', num: 6, title: 'Đồ thị Parabol y = ax²', formula: 'y = ax^2 \\quad (a \\ne 0)', modelType: 'parabola_3d', labels: ['Đỉnh O(0,0)', 'Trục đối xứng Oy'], sKey: 'a', sLabel: 'Hệ số uốn a', sMin: -2, sMax: 2, sStep: 0.2, sDef: 0.8, sUnit: '', qText: 'Đồ thị hàm số y = 0.5x² đi qua điểm nào?', qOpts: ['(2, 2)', '(2, 4)', '(1, 2)', '(0, 1)'], qAns: 0, qExp: 'Thay x = 2: y = 0.5 × 2² = 2.', sampleProblem: 'Xác định bề lõm của parabol y = -x².' },
  { id: 'math-9-07', subject: 'math', grade: 9, chapter: 'Phương trình bậc hai', num: 7, title: 'Định lý Vi-ét tổng và tích nghiệm', formula: 'x_1 + x_2 = -\\frac{b}{a}, \\quad x_1x_2 = \\frac{c}{a}', modelType: 'roots_balance', labels: ['Tổng S = x₁ + x₂', 'Tích P = x₁ · x₂'], sKey: 'x1', sLabel: 'Nghiệm x₁', sMin: -3, sMax: 3, sStep: 0.5, sDef: -1, sUnit: '', qText: 'Phương trình x² - 7x + 10 = 0 có hai nghiệm x₁ + x₂ bằng:', qOpts: ['7', '-7', '10', '-10'], qAns: 0, qExp: 'x₁ + x₂ = -(-7)/1 = 7.', sampleProblem: 'Tìm hai số biết tổng bằng 9 và tích bằng 20.' },
  { id: 'math-9-08', subject: 'math', grade: 9, chapter: 'Lượng giác tam giác vuông', num: 8, title: 'Tỉ số lượng giác sin, cos, tan', formula: '\\sin\\alpha = \\frac{\\text{đối}}{\\text{huyền}}, \\quad \\cos\\alpha = \\frac{\\text{kề}}{\\text{huyền}}', modelType: 'right_triangle', labels: ['Góc nhọn α', 'Cạnh huyền c'], sKey: 'angleDeg', sLabel: 'Góc α', sMin: 15, sMax: 75, sStep: 5, sDef: 30, sUnit: '°', qText: 'sin(30°) bằng:', qOpts: ['0.5', '√3/2', '1', '√2/2'], qAns: 0, qExp: 'sin 30° = 1/2 = 0.5.', sampleProblem: 'Cho tam giác ABC vuông tại A có BC = 10, góc B = 30°. Tính AC.' },
  { id: 'math-9-09', subject: 'math', grade: 9, chapter: 'Đường tròn', num: 9, title: 'Đường kính và dây cung', formula: 'OH \\perp AB \\implies HA = HB, \\quad R^2 = d^2 + (AB/2)^2', modelType: 'circle_chord', labels: ['Bán kính R', 'Khoảng cách OH'], sKey: 'r', sLabel: 'Bán kính R', sMin: 1, sMax: 4, sStep: 0.5, sDef: 2.5, sUnit: 'cm', qText: 'Đường kính vuông góc với dây cung thì:', qOpts: ['Đi qua trung điểm dây', 'Song song với dây', 'Bằng dây', 'Cắt dây tại 1/3'], qAns: 0, qExp: 'Định lý: Đường kính vuông góc với dây thì đi qua trung điểm của dây đó.', sampleProblem: 'Tính độ dài dây AB cách tâm O 3cm trong đường tròn bán kính 5cm.' },
  { id: 'math-9-10', subject: 'math', grade: 9, chapter: 'Góc với đường tròn', num: 10, title: 'Góc nội tiếp chắn nửa đường tròn', formula: '\\widehat{AMB} = 90^\\circ \\iff AB \\text{ là đường kính}', modelType: 'inscribed_angle', labels: ['Góc nội tiếp 90°', 'Đường kính AB'], sKey: 'arcAngle', sLabel: 'Góc ở tâm (sđ cung)', sMin: 30, sMax: 180, sStep: 15, sDef: 180, sUnit: '°', qText: 'Góc nội tiếp chắn nửa đường tròn có số đo:', qOpts: ['90°', '60°', '45°', '180°'], qAns: 0, qExp: 'Góc nội tiếp bằng nửa góc ở tâm chắn cùng cung: 180° / 2 = 90°.', sampleProblem: 'Chứng minh tam giác nội tiếp đường kính là tam giác vuông.' },
  { id: 'math-9-11', subject: 'math', grade: 9, chapter: 'Hình học không gian', num: 11, title: 'Hình trụ 3D: Diện tích xung quanh & Thể tích', formula: 'S_{xq} = 2\\pi R h, \\quad V = \\pi R^2 h', modelType: 'cylinder_3d', labels: ['Bán kính đáy R', 'Chiều cao h'], sKey: 'r', sLabel: 'Bán kính đáy R', sMin: 0.5, sMax: 3, sStep: 0.25, sDef: 1.5, sUnit: 'm', qText: 'Nếu tăng bán kính đáy hình trụ gấp đôi thì thể tích tăng:', qOpts: ['4 lần', '2 lần', '8 lần', 'Không đổi'], qAns: 0, qExp: 'V = π R² h, R tăng 2 -> R² tăng 4 -> V tăng 4 lần.', sampleProblem: 'Tính thể tích lon nước ngọt hình trụ có R = 3cm, h = 12cm.' },
  { id: 'math-9-12', subject: 'math', grade: 9, chapter: 'Hình học không gian', num: 12, title: 'Hình nón và Hình cầu 3D', formula: 'V_{nón} = \\frac{1}{3}\\pi R^2 h, \\quad V_{cầu} = \\frac{4}{3}\\pi R^3', modelType: 'cone_sphere_combo', labels: ['Nón: 1/3 πR²h', 'Cầu: 4/3 πR³'], sKey: 'r', sLabel: 'Bán kính R', sMin: 0.8, sMax: 2.5, sStep: 0.2, sDef: 1.5, sUnit: 'm', qText: 'Diện tích mặt cầu bán kính R tính theo công thức:', qOpts: ['4πR²', '2πR²', '4/3 πR³', 'πR²'], qAns: 0, qExp: 'Diện tích mặt cầu S = 4πR².', sampleProblem: 'Tính thể tích khối cầu có bán kính 3m.' },

  // LỚP 10 (15 bài)
  { id: 'math-10-01', subject: 'math', grade: 10, chapter: 'Mệnh đề & Tập hợp', num: 13, title: 'Biểu đồ Venn biểu diễn tập hợp', formula: 'A \\cap B, \\quad A \\cup B, \\quad A \\setminus B', modelType: 'venn_diagram', labels: ['Tập A', 'Tập B', 'Giao A ∩ B'], sKey: 'overlap', sLabel: 'Mức độ giao nhau', sMin: 0.2, sMax: 1.5, sStep: 0.1, sDef: 0.8, sUnit: '', qText: 'A ∩ B biểu diễn tập hợp các phần tử:', qOpts: ['Thuộc cả A và B', 'Chỉ thuộc A', 'Thuộc A hoặc B', 'Không thuộc A'], qAns: 0, qExp: 'Giao của hai tập hợp là tập các phần tử đồng thời thuộc cả hai tập.', sampleProblem: 'Cho A = {1, 2, 3}, B = {2, 3, 4}. Tìm A ∩ B và A ∪ B.' },
  { id: 'math-10-02', subject: 'math', grade: 10, chapter: 'Bất phương trình bậc nhất 2 ẩn', num: 14, title: 'Miền nghiệm của ax + by ≤ c', formula: 'ax + by \\le c', modelType: 'half_plane', labels: ['Đường bờ d', 'Nửa mặt phẳng nghiệm'], sKey: 'c', sLabel: 'Hằng số c', sMin: -3, sMax: 5, sStep: 1, sDef: 2, sUnit: '', qText: 'Điểm O(0,0) thuộc miền nghiệm của 2x + 3y ≤ 6 không?', qOpts: ['Có (thỏa mãn)', 'Không', 'Nằm trên đường bờ', 'Không xác định'], qAns: 0, qExp: '2(0) + 3(0) = 0 ≤ 6 (đúng) nên O(0,0) thuộc miền nghiệm.', sampleProblem: 'Biểu diễn miền nghiệm của bất phương trình x - 2y > 1.' },
  { id: 'math-10-03', subject: 'math', grade: 10, chapter: 'Hàm số bậc hai', num: 15, title: 'Đỉnh và Trục đối xứng Parabol', formula: 'I\\left(-\\frac{b}{2a}, -\\frac{\\Delta}{4a}\\right), \\quad x = -\\frac{b}{2a}', modelType: 'quadratic_vertex', labels: ['Đỉnh I', 'Trục x = -b/2a'], sKey: 'h', sLabel: 'Hoành độ đỉnh x_I', sMin: -3, sMax: 3, sStep: 0.5, sDef: 1, sUnit: '', qText: 'Trục đối xứng của parabol y = x² - 4x + 3 là:', qOpts: ['x = 2', 'x = -2', 'x = 4', 'y = 2'], qAns: 0, qExp: 'x = -b/(2a) = -(-4)/(2×1) = 2.', sampleProblem: 'Tìm tọa độ đỉnh của parabol y = 2x² - 4x + 1.' },
  { id: 'math-10-04', subject: 'math', grade: 10, chapter: 'Dấu tam thức bậc hai', num: 16, title: 'Dấu tam thức f(x) = ax² + bx + c', formula: '\\Delta < 0 \\implies af(x) > 0 \\quad \\forall x \\in \\mathbb{R}', modelType: 'delta_parabola', labels: ['Đồ thị f(x)', 'Trục Ox'], sKey: 'delta', sLabel: 'Biệt thức Δ', sMin: -4, sMax: 4, sStep: 1, sDef: -2, sUnit: '', qText: 'Khi a > 0 và Δ < 0 thì f(x):', qOpts: ['Luôn dương với mọi x', 'Luôn âm', 'Có 2 nghiệm', 'Đổi dấu'], qAns: 0, qExp: 'Khi Δ < 0, tam thức cùng dấu với a trên toàn R (a > 0 => f(x) > 0).', sampleProblem: 'Giải bất phương trình x² - 2x + 5 > 0.' },
  { id: 'math-10-05', subject: 'math', grade: 10, chapter: 'Vectơ trong mặt phẳng', num: 17, title: 'Quy tắc hình bình hành cộng vectơ', formula: '\\vec{AC} = \\vec{AB} + \\vec{AD}', modelType: 'vector_parallelogram', labels: ['Vectơ u', 'Vectơ v', 'Tổng u + v'], sKey: 'angleVec', sLabel: 'Góc giữa hai vectơ', sMin: 30, sMax: 150, sStep: 15, sDef: 60, sUnit: '°', qText: 'Nếu hai vectơ vuông góc thì góc giữa chúng là:', qOpts: ['90°', '0°', '180°', '45°'], qAns: 0, qExp: 'Hai vectơ vuông góc có góc hợp bởi bằng 90°.', sampleProblem: 'Hai lực F1 = 30N, F2 = 40N vuông góc tác dụng vào một vật. Tính hợp lực.' },
  { id: 'math-10-06', subject: 'math', grade: 10, chapter: 'Tích vô hướng', num: 18, title: 'Tích vô hướng hai vectơ', formula: '\\vec{a} \\cdot \\vec{b} = |\\vec{a}| |\\vec{b}| \\cos(\\vec{a}, \\vec{b})', modelType: 'dot_product', labels: ['Vectơ a', 'Vectơ b', 'Góc θ'], sKey: 'theta', sLabel: 'Góc θ giữa hai vectơ', sMin: 0, sMax: 180, sStep: 15, sDef: 90, sUnit: '°', qText: 'Hai vectơ khác 0 vuông góc khi và chỉ khi:', qOpts: ['Tích vô hướng bằng 0', 'Tích vô hướng bằng 1', 'Cùng độ dài', 'Cùng phương'], qAns: 0, qExp: 'a ⊥ b <=> a · b = |a||b| cos(90°) = 0.', sampleProblem: 'Cho |a| = 4, |b| = 5, góc giữa a và b là 60°. Tính tích vô hướng a · b.' },
  { id: 'math-10-07', subject: 'math', grade: 10, chapter: 'Hệ thức lượng trong tam giác', num: 19, title: 'Định lý Cô-sin trong tam giác', formula: 'a^2 = b^2 + c^2 - 2bc \\cos A', modelType: 'cosine_law_triangle', labels: ['Cạnh a', 'Cạnh b, c', 'Góc A'], sKey: 'angleA', sLabel: 'Góc A', sMin: 30, sMax: 120, sStep: 10, sDef: 60, sUnit: '°', qText: 'Khi góc A = 90°, định lý Cô-sin trở thành:', qOpts: ['Định lý Pythagore', 'Định lý Sin', 'Hệ thức Vi-ét', 'Công thức Heron'], qAns: 0, qExp: 'cos(90°) = 0 nên a² = b² + c² (Pythagore).', sampleProblem: 'Tam giác ABC có b = 6, c = 8, góc A = 60°. Tính độ dài cạnh a.' },
  { id: 'math-10-08', subject: 'math', grade: 10, chapter: 'Hệ thức lượng trong tam giác', num: 20, title: 'Định lý Sin & Bán kính đường tròn ngoại tiếp', formula: '\\frac{a}{\\sin A} = \\frac{b}{\\sin B} = \\frac{c}{\\sin C} = 2R', modelType: 'circumcircle_triangle', labels: ['Đường tròn (R)', 'Cạnh a và góc A'], sKey: 'r', sLabel: 'Bán kính ngoại tiếp R', sMin: 1.5, sMax: 4, sStep: 0.5, sDef: 2.5, sUnit: 'cm', qText: 'Tam giác đều cạnh a có bán kính ngoại tiếp R bằng:', qOpts: ['a / √3', 'a √3 / 2', 'a / 2', 'a √3'], qAns: 0, qExp: 'a / sin(60°) = 2R => R = a / (2 × √3/2) = a / √3.', sampleProblem: 'Tính bán kính đường tròn ngoại tiếp tam giác có cạnh a = 6 và góc đối diện A = 30°.' },
  { id: 'math-10-09', subject: 'math', grade: 10, chapter: 'Phương pháp tọa độ', num: 21, title: 'Phương trình tham số của đường thẳng', formula: '\\begin{cases} x = x_0 + u_1 t \\\\ y = y_0 + u_2 t \\end{cases}', modelType: 'line_vector_2d', labels: ['Điểm M₀(x₀, y₀)', 'VTPT / VTCP u'], sKey: 't', sLabel: 'Tham số thời gian t', sMin: -3, sMax: 3, sStep: 0.5, sDef: 1, sUnit: '', qText: 'Vectơ nào là VTCP của đường thẳng x = 1 + 2t, y = 3 - t?', qOpts: ['u = (2, -1)', 'u = (1, 3)', 'u = (2, 1)', 'u = (-1, 2)'], qAns: 0, qExp: 'Hệ số của t là tọa độ VTCP: u = (2, -1).', sampleProblem: 'Viết phương trình tham số đường thẳng qua M(1, 2) có VTCP u = (3, 4).' },
  { id: 'math-10-10', subject: 'math', grade: 10, chapter: 'Phương trình đường tròn', num: 22, title: 'Phương trình đường tròn tâm I bán kính R', formula: '(x - a)^2 + (y - b)^2 = R^2', modelType: 'circle_analytic', labels: ['Tâm I(a, b)', 'Bán kính R'], sKey: 'r', sLabel: 'Bán kính R', sMin: 1, sMax: 4, sStep: 0.5, sDef: 2.5, sUnit: '', qText: 'Đường tròn (x - 2)² + (y + 1)² = 9 có tâm và bán kính:', qOpts: ['I(2, -1), R = 3', 'I(-2, 1), R = 3', 'I(2, -1), R = 9', 'I(2, 1), R = 3'], qAns: 0, qExp: 'Tâm I(2, -1) và R = √9 = 3.', sampleProblem: 'Viết phương trình đường tròn có tâm I(0, 0) và đi qua điểm A(3, 4).' },
  { id: 'math-10-11', subject: 'math', grade: 10, chapter: 'Ba đường Conic', num: 23, title: 'Đường Elip: Tiêu điểm & Hai bán trục', formula: '\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1 \\quad (a^2 = b^2 + c^2)', modelType: 'ellipse_conic', labels: ['Bán trục lớn a', 'Bán trục bé b', 'Tiêu điểm F₁, F₂'], sKey: 'eccentricity', sLabel: 'Độ dẹt (a / b)', sMin: 1.1, sMax: 2.5, sStep: 0.2, sDef: 1.6, sUnit: '', qText: 'Tổng khoảng cách từ mọi điểm trên Elip tới hai tiêu điểm bằng:', qOpts: ['2a', '2b', '2c', 'a + b'], qAns: 0, qExp: 'Định nghĩa Elip: MF₁ + MF₂ = 2a (không đổi).', sampleProblem: 'Xác định tiêu cự của Elip x²/25 + y²/16 = 1.' },
  { id: 'math-10-12', subject: 'math', grade: 10, chapter: 'Ba đường Conic', num: 24, title: 'Đường Hypebol và đường tiệm cận', formula: '\\frac{x^2}{a^2} - \\frac{y^2}{b^2} = 1, \\quad y = \\pm \\frac{b}{a}x', modelType: 'hyperbola_conic', labels: ['Hai nhánh Hypebol', 'Đường tiệm cận y = ±(b/a)x'], sKey: 'aParam', sLabel: 'Tham số a', sMin: 1, sMax: 3, sStep: 0.5, sDef: 1.5, sUnit: '', qText: 'Hiệu khoảng cách từ điểm trên Hypebol tới 2 tiêu điểm có giá trị tuyệt đối bằng:', qOpts: ['2a', '2b', '2c', 'a²'], qAns: 0, qExp: '|MF₁ - MF₂| = 2a.', sampleProblem: 'Tìm phương trình đường tiệm cận của Hypebol x²/9 - y²/4 = 1.' },
  { id: 'math-10-13', subject: 'math', grade: 10, chapter: 'Đại số tổ hợp', num: 25, title: 'Quy tắc cộng và Quy tắc nhân', formula: 'N = n_1 + n_2 \\quad | \\quad N = n_1 \\times n_2', modelType: 'combinatorics_tree', labels: ['Công việc A (n₁)', 'Công việc B (n₂)'], sKey: 'branches', sLabel: 'Số nhánh rẽ', sMin: 2, sMax: 5, sStep: 1, sDef: 3, sUnit: '', qText: 'Đi từ A đến B có 3 con đường, từ B đến C có 4 con đường. Có bao nhiêu cách đi từ A qua B đến C?', qOpts: ['12 cách', '7 cách', '1 cách', '24 cách'], qAns: 0, qExp: 'Theo quy tắc nhân: 3 × 4 = 12 cách.', sampleProblem: 'Một lớp có 15 nam và 20 nữ. Có bao nhiêu cách chọn 1 bạn đi thi học sinh giỏi?' },
  { id: 'math-10-14', subject: 'math', grade: 10, chapter: 'Đại số tổ hợp', num: 26, title: 'Chỉnh hợp và Tổ hợp', formula: 'A_n^k = \\frac{n!}{(n-k)!}, \\quad C_n^k = \\frac{n!}{k!(n-k)!}', modelType: 'combinations_grid', labels: ['Tổ hợp C_n^k', 'Chỉnh hợp A_n^k'], sKey: 'kVal', sLabel: 'Số phần tử chọn k', sMin: 1, sMax: 4, sStep: 1, sDef: 2, sUnit: '', qText: 'Số cách chọn 2 học sinh từ một nhóm 5 học sinh là:', qOpts: ['10', '20', '5', '25'], qAns: 0, qExp: 'C₅² = 5! / (2! × 3!) = (5 × 4) / 2 = 10.', sampleProblem: 'Tính số cách bầu 1 lớp trưởng và 1 lớp phó từ 10 học sinh.' },
  { id: 'math-10-15', subject: 'math', grade: 10, chapter: 'Xác suất cổ điển', num: 27, title: 'Xác suất biến cố và Không gian mẫu', formula: 'P(A) = \\frac{n(A)}{n(\\Omega)}, \\quad 0 \\le P(A) \\le 1', modelType: 'probability_spinner', labels: ['Không gian mẫu Ω', 'Biến cố thuận lợi A'], sKey: 'favorable', sLabel: 'Số kết quả thuận lợi', sMin: 1, sMax: 6, sStep: 1, sDef: 3, sUnit: '', qText: 'Xác suất gieo được mặt chẵn khi gieo một xúc xắc 6 mặt là:', qOpts: ['1/2', '1/3', '1/6', '2/3'], qAns: 0, qExp: 'Các mặt chẵn: {2, 4, 6} (3 kết quả) -> P = 3/6 = 1/2.', sampleProblem: 'Gieo đồng xu cân đối 2 lần. Tính xác suất xuất hiện ít nhất một mặt ngửa.' },

  // LỚP 11 (18 bài)
  { id: 'math-11-01', subject: 'math', grade: 11, chapter: 'Hàm số lượng giác', num: 28, title: 'Đồ thị hình sin y = sin(x)', formula: 'y = \\sin x, \\quad T = 2\\pi', modelType: 'sine_wave_3d', labels: ['Bước sóng 2π', 'Biên độ [-1, 1]'], sKey: 'freq', sLabel: 'Tần số góc', sMin: 0.5, sMax: 3, sStep: 0.5, sDef: 1, sUnit: '', qText: 'Chu kì tuần hoàn của hàm số y = sin(x) là:', qOpts: ['2π', 'π', 'π/2', '4π'], qAns: 0, qExp: 'Hàm số y = sin(x) tuần hoàn với chu kì cơ sở T = 2π.', sampleProblem: 'Tìm tập giá trị của hàm số y = 3 sin(2x) - 1.' },
  { id: 'math-11-02', subject: 'math', grade: 11, chapter: 'Hàm số lượng giác', num: 29, title: 'Đồ thị cosin y = cos(x)', formula: 'y = \\cos x = \\sin(x + \\pi/2)', modelType: 'cosine_wave_3d', labels: ['Đỉnh tại x=0', 'Chu kì 2π'], sKey: 'amp', sLabel: 'Biên độ sóng', sMin: 0.5, sMax: 2.5, sStep: 0.5, sDef: 1.5, sUnit: '', qText: 'Hàm số y = cos(x) đạt giá trị lớn nhất tại:', qOpts: ['x = k2π', 'x = π/2 + kπ', 'x = π + k2π', 'x = kπ'], qAns: 0, qExp: 'cos(x) = 1 tại x = k2π (k ∈ Z).', sampleProblem: 'Giải phương trình cos(x) = 1/2.' },
  { id: 'math-11-03', subject: 'math', grade: 11, chapter: 'Phương trình lượng giác', num: 30, title: 'Nghiệm phương trình sin(x) = m', formula: '\\sin x = \\sin \\alpha \\iff x = \\alpha + k2\\pi \\lor x = \\pi - \\alpha + k2\\pi', modelType: 'unit_circle_roots', labels: ['Nghiệm α', 'Nghiệm π - α'], sKey: 'mVal', sLabel: 'Giá trị m = sin(α)', sMin: -1, sMax: 1, sStep: 0.25, sDef: 0.5, sUnit: '', qText: 'Phương trình sin(x) = 1.5 có bao nhiêu nghiệm?', qOpts: ['Vô nghiệm', '1 nghiệm', '2 họ nghiệm', 'Vô số nghiệm'], qAns: 0, qExp: 'Do -1 ≤ sin(x) ≤ 1 với mọi x, nên sin(x) = 1.5 > 1 là vô nghiệm.', sampleProblem: 'Giải phương trình sin(x) = √3/2 trên đoạn [0, 2π].' },
  { id: 'math-11-04', subject: 'math', grade: 11, chapter: 'Dãy số & Cấp số cộng', num: 31, title: 'Cấp số cộng và Công sai d', formula: 'u_n = u_1 + (n - 1)d, \\quad S_n = \\frac{n(u_1 + u_n)}{2}', modelType: 'arithmetic_stairs', labels: ['Số hạng đầu u₁', 'Bậc thang d'], sKey: 'dDiff', sLabel: 'Công sai d', sMin: 0.5, sMax: 3, sStep: 0.5, sDef: 1.5, sUnit: '', qText: 'Cho cấp số cộng có u₁ = 2, công sai d = 3. Số hạng u₄ là:', qOpts: ['11', '14', '9', '8'], qAns: 0, qExp: 'u₄ = u₁ + 3d = 2 + 3×3 = 11.', sampleProblem: 'Tính tổng 20 số hạng đầu của cấp số cộng 1, 4, 7, 10, ...' },
  { id: 'math-11-05', subject: 'math', grade: 11, chapter: 'Cấp số nhân', num: 32, title: 'Cấp số nhân và Công bội q', formula: 'u_n = u_1 \\cdot q^{n - 1}, \\quad S_n = \\frac{u_1(1 - q^n)}{1 - q}', modelType: 'geometric_exponential', labels: ['Số hạng u₁', 'Tăng theo cấp số nhân qⁿ'], sKey: 'qRatio', sLabel: 'Công bội q', sMin: 1.2, sMax: 2.5, sStep: 0.2, sDef: 2, sUnit: '', qText: 'Cấp số nhân có u₁ = 3, q = 2 thì số hạng u₃ là:', qOpts: ['12', '6', '18', '24'], qAns: 0, qExp: 'u₃ = u₁ × q² = 3 × 2² = 12.', sampleProblem: 'Tính tổng 5 số hạng đầu của cấp số nhân 2, 6, 18, 54, ...' },
  { id: 'math-11-06', subject: 'math', grade: 11, chapter: 'Giới hạn dãy số', num: 33, title: 'Giới hạn dãy số hữu hạn lim(1/n) = 0', formula: '\\lim_{n \\to \\infty} \\frac{1}{n^k} = 0 \\quad (k > 0)', modelType: 'limit_convergence', labels: ['Dãy u_n', 'Tiệm cận 0'], sKey: 'nTerms', sLabel: 'Số n lớn dần', sMin: 5, sMax: 50, sStep: 5, sDef: 20, sUnit: '', qText: 'lim (2n + 1)/(n + 3) khi n tiến ra vô cùng bằng:', qOpts: ['2', '1', '0', 'Vô cùng'], qAns: 0, qExp: 'Chia cả tử và mẫu cho n: lim (2 + 1/n)/(1 + 3/n) = 2/1 = 2.', sampleProblem: 'Tính lim (3n² + 2)/(n² - 5).' },
  { id: 'math-11-07', subject: 'math', grade: 11, chapter: 'Đạo hàm', num: 34, title: 'Ý nghĩa hình học của đạo hàm: Tiếp tuyến', formula: 'f\'(x_0) = k = \\tan\\alpha, \\quad y = f\'(x_0)(x - x_0) + y_0', modelType: 'tangent_line_3d', labels: ['Đường cong f(x)', 'Tiếp tuyến tại x₀'], sKey: 'x0', sLabel: 'Điểm tiếp xúc x₀', sMin: -2, sMax: 2, sStep: 0.5, sDef: 1, sUnit: '', qText: 'Hệ số góc của tiếp tuyến tại điểm M(x₀, y₀) bằng:', qOpts: ['Đạo hàm f\'(x₀)', 'Tung độ y₀', 'Hoành độ x₀', 'f(x₀)/x₀'], qAns: 0, qExp: 'Hệ số góc k của tiếp tuyến chính là giá trị đạo hàm tại điểm tiếp xúc: k = f\'(x₀).', sampleProblem: 'Viết phương trình tiếp tuyến của đồ thị y = x² tại điểm có hoành độ x = 2.' },
  { id: 'math-11-08', subject: 'math', grade: 11, chapter: 'Đạo hàm', num: 35, title: 'Quy tắc tính đạo hàm hàm hợp', formula: '[f(u(x))]^\' = f\'(u) \\cdot u\'(x)', modelType: 'chain_rule_flow', labels: ['Hàm trong u(x)', 'Hàm ngoài f(u)'], sKey: 'powerN', sLabel: 'Bậc lũy thừa n', sMin: 2, sMax: 5, sStep: 1, sDef: 3, sUnit: '', qText: 'Đạo hàm của hàm số y = (2x + 1)³ là:', qOpts: ['6(2x + 1)²', '3(2x + 1)²', '2(2x + 1)²', '(2x + 1)²'], qAns: 0, qExp: 'y\' = 3(2x + 1)² × (2x + 1)\' = 3(2x + 1)² × 2 = 6(2x + 1)².', sampleProblem: 'Tính đạo hàm của hàm số y = sin(3x²).' },
  { id: 'math-11-09', subject: 'math', grade: 11, chapter: 'Hình không gian: Quan hệ song song', num: 36, title: 'Đường thẳng song song mặt phẳng', formula: 'd \\not\\subset (\\alpha), \\; d \\parallel d\' \\subset (\\alpha) \\implies d \\parallel (\\alpha)', modelType: 'line_parallel_plane', labels: ['Đường d', 'Mặt phẳng (α)'], sKey: 'planeH', sLabel: 'Khoảng cách d đến mp', sMin: 0.5, sMax: 3, sStep: 0.5, sDef: 1.5, sUnit: 'm', qText: 'Để chứng minh d // (α), ta chỉ cần chứng minh d song song với:', qOpts: ['Một đường thẳng nằm trong (α)', 'Mọi đường trong (α)', 'Giao tuyến', 'Pháp tuyến của (α)'], qAns: 0, qExp: 'Định lý: Nếu đường thẳng d không nằm trong (α) và song song với đường d\' nằm trong (α) thì d // (α).', sampleProblem: 'Cho hình chóp S.ABCD đáy hình bình hành. Chứng minh AB song song với mp(SCD).' },
  { id: 'math-11-10', subject: 'math', grade: 11, chapter: 'Hình không gian: Quan hệ song song', num: 37, title: 'Hai mặt phẳng song song', formula: '(\\alpha) \\parallel (\\beta) \\iff a, b \\subset (\\alpha) \\text{ cắt nhau và } a, b \\parallel (\\beta)', modelType: 'parallel_planes_3d', labels: ['Mặt phẳng (α)', 'Mặt phẳng (β) // (α)'], sKey: 'distPlanes', sLabel: 'Khoảng cách 2 mặt phẳng', sMin: 0.8, sMax: 3, sStep: 0.2, sDef: 1.8, sUnit: 'm', qText: 'Hai mặt phẳng phân biệt cùng song song với mặt phẳng thứ ba thì:', qOpts: ['Song song với nhau', 'Cắt nhau', 'Trùng nhau', 'Vuông góc'], qAns: 0, qExp: 'Tính chất bắc cầu: Hai mp phân biệt cùng song song với mp thứ 3 thì song song với nhau.', sampleProblem: 'Cho hình lăng trụ tam giác. Chỉ ra các cặp mặt phẳng song song.' },
  { id: 'math-11-11', subject: 'math', grade: 11, chapter: 'Hình không gian: Quan hệ vuông góc', num: 38, title: 'Đường thẳng vuông góc mặt phẳng', formula: 'd \\perp a, \\; d \\perp b \\quad (a, b \\subset (\\alpha), a \\cap b = O) \\implies d \\perp (\\alpha)', modelType: 'line_perp_plane', labels: ['Đường vuông góc d', 'Mặt phẳng (α)'], sKey: 'tiltAngle', sLabel: 'Góc nghiêng (90° chuẩn)', sMin: 60, sMax: 90, sStep: 5, sDef: 90, sUnit: '°', qText: 'Để đường thẳng d vuông góc với mp(α) thì d phải vuông góc với:', qOpts: ['2 đường thẳng cắt nhau trong (α)', '1 đường bất kì', '2 đường song song', 'Đường chéo'], qAns: 0, qExp: 'Định lý: d vuông góc với 2 đường thẳng cắt nhau nằm trong (α) thì d ⊥ (α).', sampleProblem: 'Cho hình chóp S.ABC có SA ⊥ (ABC). Tam giác ABC vuông tại B. Chứng minh BC ⊥ (SAB).' },
  { id: 'math-11-12', subject: 'math', grade: 11, chapter: 'Hình không gian: Quan hệ vuông góc', num: 39, title: 'Định lý ba đường vuông góc', formula: 'd \\perp a\' \\iff d \\perp a \\quad (a\' \\text{ là hình chiếu của } a)', modelType: 'three_perpendiculars', labels: ['Đường xiên a', 'Hình chiếu a\'', 'Đường d ⊥'], sKey: 'projLen', sLabel: 'Chiều dài hình chiếu', sMin: 1, sMax: 4, sStep: 0.5, sDef: 2, sUnit: '', qText: 'Định lý ba đường vuông góc thiết lập mối quan hệ giữa:', qOpts: ['Đường xiên và hình chiếu của nó', 'Hai đường chéo', 'Hai mặt phẳng', 'Tâm và bán kính'], qAns: 0, qExp: 'Đường thẳng nằm trong mp vuông góc với hình chiếu thì vuông góc với đường xiên và ngược lại.', sampleProblem: 'Áp dụng định lý ba đường vuông góc để xác định góc giữa đường thẳng và mặt phẳng.' },
  { id: 'math-11-13', subject: 'math', grade: 11, chapter: 'Góc trong không gian', num: 40, title: 'Góc giữa đường thẳng và mặt phẳng', formula: '\\varphi = (d, d\') \\quad (d\' \\text{ là hình chiếu của } d \\text{ lên } (\\alpha))', modelType: 'line_plane_angle', labels: ['Đường xiên d', 'Góc nghiêng φ', 'Mặt phẳng đáy'], sKey: 'anglePhi', sLabel: 'Góc nghiêng φ', sMin: 15, sMax: 75, sStep: 5, sDef: 45, sUnit: '°', qText: 'Góc giữa đường thẳng và mặt phẳng luôn nằm trong khoảng:', qOpts: ['[0°, 90°]', '[0°, 180°]', '[0°, 360°]', '[-90°, 90°]'], qAns: 0, qExp: 'Góc giữa đường thẳng và mặt phẳng là góc nhọn hoặc góc vuông: 0° ≤ φ ≤ 90°.', sampleProblem: 'Cho hình chóp S.ABC có SA ⊥ đáy, SA = AB = a. Tính góc giữa SB và mp(ABC).' },
  { id: 'math-11-14', subject: 'math', grade: 11, chapter: 'Góc giữa hai mặt phẳng', num: 41, title: 'Góc giữa hai mặt phẳng và Nhị diện', formula: '\\cos\\varphi = \\frac{|\\vec{n}_1 \\cdot \\vec{n}_2|}{|\\vec{n}_1| |\\vec{n}_2|}', modelType: 'dihedral_angle', labels: ['Giao tuyến c', 'Góc phẳng nhị diện φ'], sKey: 'dihedralDeg', sLabel: 'Góc phẳng nhị diện', sMin: 30, sMax: 120, sStep: 10, sDef: 60, sUnit: '°', qText: 'Hai mặt phẳng vuông góc khi góc giữa chúng bằng:', qOpts: ['90°', '180°', '0°', '45°'], qAns: 0, qExp: 'Hai mp vuông góc khi góc giữa hai vectơ pháp tuyến bằng 90°.', sampleProblem: 'Xác định góc giữa mặt bên (SAB) và mặt đáy (ABC) của hình chóp.' },
  { id: 'math-11-15', subject: 'math', grade: 11, chapter: 'Khoảng cách trong không gian', num: 42, title: 'Khoảng cách từ một điểm đến mặt phẳng', formula: 'd(M, (\\alpha)) = MH \\quad (MH \\perp (\\alpha) \\text{ tại } H)', modelType: 'point_to_plane_dist', labels: ['Điểm M', 'Hình chiếu H', 'Độ dài MH'], sKey: 'mhDist', sLabel: 'Khoảng cách MH', sMin: 0.8, sMax: 3.5, sStep: 0.3, sDef: 2, sUnit: 'm', qText: 'Đoạn thẳng ngắn nhất nối điểm M tới một điểm trên mp(α) là:', qOpts: ['Đoạn vuông góc MH', 'Đường xiên bất kì', 'Đường song song', 'Trung tuyến'], qAns: 0, qExp: 'Đoạn vuông góc kẻ từ điểm đến mặt phẳng là đoạn ngắn nhất.', sampleProblem: 'Cho hình chóp S.ABCD có đáy hình vuông cạnh a, SA ⊥ đáy. Tính d(S, (ABCD)).' },
  { id: 'math-11-16', subject: 'math', grade: 11, chapter: 'Khoảng cách trong không gian', num: 43, title: 'Khoảng cách giữa hai đường thẳng chéo nhau', formula: 'd(a, b) = MN \\quad (MN \\perp a, MN \\perp b)', modelType: 'skew_lines_dist', labels: ['Đoạn vuông góc chung MN', 'Đường a và b'], sKey: 'distSkew', sLabel: 'Khoảng cách ngắn nhất', sMin: 1, sMax: 3.5, sStep: 0.5, sDef: 2, sUnit: 'm', qText: 'Đoạn vuông góc chung của hai đường thẳng chéo nhau:', qOpts: ['Cắt và vuông góc với cả 2 đường', 'Chỉ cắt 1 đường', 'Song song với 1 đường', 'Nằm ngoài không gian'], qAns: 0, qExp: 'Đoạn vuông góc chung nối 2 điểm trên 2 đường chéo nhau và vuông góc với cả hai đường.', sampleProblem: 'Tìm khoảng cách giữa hai đường thẳng chéo nhau trong hình lập phương.' },
  { id: 'math-11-17', subject: 'math', grade: 11, chapter: 'Thể tích khối đa diện', num: 44, title: 'Thể tích khối chóp S.ABC', formula: 'V = \\frac{1}{3} S_{đáy} \\cdot h', modelType: 'pyramid_volume', labels: ['Chiều cao h', 'Diện tích đáy S', 'Khối chóp 3D'], sKey: 'hPyramid', sLabel: 'Chiều cao h', sMin: 1, sMax: 5, sStep: 0.5, sDef: 3, sUnit: 'm', qText: 'Thể tích khối chóp bằng bao nhiêu phần thể tích khối lăng trụ cùng đáy và chiều cao?', qOpts: ['1/3', '1/2', '2/3', 'Bằng nhau'], qAns: 0, qExp: 'V(chóp) = 1/3 S × h, còn V(lăng trụ) = S × h => tỉ số 1/3.', sampleProblem: 'Tính thể tích khối chóp tam giác đều có cạnh đáy bằng 3 và chiều cao h = 4.' },
  { id: 'math-11-18', subject: 'math', grade: 11, chapter: 'Thể tích khối đa diện', num: 45, title: 'Thể tích khối lăng trụ & Hình hộp chữ nhật', formula: 'V = S_{đáy} \\cdot h, \\quad V_{hộp} = a \\cdot b \\cdot c', modelType: 'prism_box_volume', labels: ['Đáy S', 'Chiều cao h', 'Thể tích V'], sKey: 'boxHeight', sLabel: 'Chiều cao lăng trụ', sMin: 1, sMax: 4, sStep: 0.5, sDef: 2.5, sUnit: 'm', qText: 'Một bể cá hình hộp chữ nhật có kích thước 2m × 1m × 0.8m. Thể tích bể là:', qOpts: ['1.6 m³', '3.8 m³', '1.8 m³', '2.4 m³'], qAns: 0, qExp: 'V = 2 × 1 × 0.8 = 1.6 m³.', sampleProblem: 'Tính thể tích lăng trụ đứng có đáy là tam giác vuông cân cạnh 2m, chiều cao lăng trụ 5m.' },

  // LỚP 12 (15 bài)
  { id: 'math-12-01', subject: 'math', grade: 12, chapter: 'Ứng dụng đạo hàm khảo sát hàm số', num: 46, title: 'Tính đơn điệu & Dấu đạo hàm f\'(x)', formula: 'f\'(x) \\ge 0 \\implies f(x) \\nearrow, \\quad f\'(x) \\le 0 \\implies f(x) \\searrow', modelType: 'monotonicity_curve', labels: ['Vùng đồng biến (f\'>0)', 'Vùng nghịch biến (f\'<0)'], sKey: 'speedFactor', sLabel: 'Tốc độ biến thiên', sMin: 0.5, sMax: 2, sStep: 0.25, sDef: 1, sUnit: '', qText: 'Nếu f\'(x) > 0 với mọi x thuộc khoảng (a; b) thì hàm số f(x):', qOpts: ['Đồng biến trên (a; b)', 'Nghịch biến', 'Đạt cực đại', 'Không đổi'], qAns: 0, qExp: 'Đạo hàm dương trên khoảng nào thì hàm số đồng biến trên khoảng đó.', sampleProblem: 'Tìm khoảng đồng biến của hàm số y = x³ - 3x.' },
  { id: 'math-12-02', subject: 'math', grade: 12, chapter: 'Cực trị của hàm số', num: 47, title: 'Cực đại và Cực tiểu của hàm số bậc ba', formula: 'f\'(x) = 0 \\text{ đổi dấu} \\implies \\text{Điểm cực trị}', modelType: 'extrema_cubic', labels: ['Điểm Cực Đại', 'Điểm Cực Tiểu'], sKey: 'rootSpread', sLabel: 'Khoảng cách 2 cực trị', sMin: 0.5, sMax: 2.5, sStep: 0.5, sDef: 1.5, sUnit: '', qText: 'Tại điểm cực đại, tiếp tuyến của đồ thị hàm số có vị trí:', qOpts: ['Song song hoặc trùng trục hoành', 'Vuông góc trục hoành', 'Nghiêng 45°', 'Cắt trục tung tại gốc O'], qAns: 0, qExp: 'f\'(x_CĐ) = 0 nên hệ số góc bằng 0, tiếp tuyến nằm ngang song song Ox.', sampleProblem: 'Tìm điểm cực trị của hàm số y = 2x³ - 6x + 1.' },
  { id: 'math-12-03', subject: 'math', grade: 12, chapter: 'Khảo sát hàm số', num: 48, title: 'Đường tiệm cận đứng và tiệm cận ngang', formula: 'y = \\frac{ax + b}{cx + d} \\implies TCĐ: x = -\\frac{d}{c}, \\; TCN: y = \\frac{a}{c}', modelType: 'hyperbolic_asymptotes', labels: ['Tiệm cận đứng TCĐ', 'Tiệm cận ngang TCN'], sKey: 'asympOffset', sLabel: 'Vị trí giao 2 tiệm cận', sMin: -2, sMax: 2, sStep: 0.5, sDef: 1, sUnit: '', qText: 'Tiệm cận đứng của đồ thị y = (2x + 1)/(x - 1) là:', qOpts: ['x = 1', 'y = 2', 'x = -1', 'y = 1'], qAns: 0, qExp: 'Mẫu thức x - 1 = 0 => x = 1 là tiệm cận đứng.', sampleProblem: 'Xác định tâm đối xứng của đồ thị hàm số y = (x - 2)/(x + 1).' },
  { id: 'math-12-04', subject: 'math', grade: 12, chapter: 'Mũ và Logarit', num: 49, title: 'Đồ thị hàm số mũ y = a^x và logarit y = log_a(x)', formula: 'y = a^x \\iff x = \\log_a y \\quad (a > 0, a \\ne 1)', modelType: 'exp_log_symmetry', labels: ['Hàm mũ y = aˣ', 'Hàm log y = logₐx', 'Đường y = x'], sKey: 'baseA', sLabel: 'Cơ số a', sMin: 1.5, sMax: 3.5, sStep: 0.5, sDef: 2, sUnit: '', qText: 'Đồ thị hàm số y = aˣ và y = logₐ(x) đối xứng nhau qua:', qOpts: ['Đường thẳng y = x', 'Trục tung Oy', 'Trục hoành Ox', 'Gốc tọa độ O'], qAns: 0, qExp: 'Hai hàm số ngược nhau có đồ thị đối xứng qua đường phân giác y = x.', sampleProblem: 'So sánh tốc độ tăng trưởng của 2ˣ và x² khi x tiến tới vô cùng.' },
  { id: 'math-12-05', subject: 'math', grade: 12, chapter: 'Nguyên hàm & Tích phân', num: 50, title: 'Ý nghĩa tích phân: Diện tích hình thang cong', formula: 'S = \\int_a^b f(x) \\, dx = F(b) - F(a)', modelType: 'integral_area_riemann', labels: ['Hình thang cong S', 'Các dải tổng Riemann'], sKey: 'strips', sLabel: 'Số dải chia Riemann', sMin: 4, sMax: 32, sStep: 4, sDef: 16, sUnit: 'dải', qText: 'Khi số dải chia n tiến ra vô cùng, tổng diện tích các dải tiến tới:', qOpts: ['Tích phân ∫ f(x)dx', 'Vô cùng', 'Bằng 0', 'Trung bình cộng'], qAns: 0, qExp: 'Theo định nghĩa tích phân Riemann, giới hạn của tổng diện tích các hình chữ nhật con chính là tích phân xác định.', sampleProblem: 'Tính diện tích hình phẳng giới hạn bởi parabol y = x² và trục Ox từ x = 0 đến x = 2.' },
  { id: 'math-12-06', subject: 'math', grade: 12, chapter: 'Ứng dụng tích phân', num: 51, title: 'Thể tích vật thể tròn xoay', formula: 'V = \\pi \\int_a^b [f(x)]^2 \\, dx', modelType: 'solid_of_revolution', labels: ['Đường sinh quay', 'Khối tròn xoay 3D'], sKey: 'rotAngle', sLabel: 'Góc quét quay', sMin: 90, sMax: 360, sStep: 45, sDef: 360, sUnit: '°', qText: 'Quay một hình tròn quanh trục đường kính của nó ta được khối gì?', qOpts: ['Khối cầu', 'Khối nón', 'Khối trụ', 'Khối xuyến'], qAns: 0, qExp: 'Quay hình tròn quanh đường kính tạo thành một khối cầu.', sampleProblem: 'Tính thể tích khối nón tròn xoay sinh ra khi quay tam giác vuông quanh một cạnh góc vuông.' },
  { id: 'math-12-07', subject: 'math', grade: 12, chapter: 'Hệ tọa độ Oxyz trong không gian', num: 52, title: 'Hệ trục tọa độ Descartes Oxyz không gian', formula: '\\vec{r} = x\\vec{i} + y\\vec{j} + z\\vec{k}, \\quad d = \\sqrt{x^2 + y^2 + z^2}', modelType: 'cartesian_oxyz', labels: ['Trục Ox, Oy, Oz', 'Điểm M(x, y, z)'], sKey: 'zCoord', sLabel: 'Cao độ z', sMin: -3, sMax: 3, sStep: 0.5, sDef: 2, sUnit: '', qText: 'Khoảng cách từ điểm M(1, 2, 2) đến gốc tọa độ O bằng:', qOpts: ['3', '√5', '9', '5'], qAns: 0, qExp: 'OM = √(1² + 2² + 2²) = √(1 + 4 + 4) = √9 = 3.', sampleProblem: 'Tìm hình chiếu vuông góc của điểm M(3, -2, 5) lên mặt phẳng (Oxy).' },
  { id: 'math-12-08', subject: 'math', grade: 12, chapter: 'Tích có hướng trong Oxyz', num: 53, title: 'Tích có hướng của hai vectơ không gian', formula: '[\\vec{a}, \\vec{b}] = \\vec{n} \\perp \\vec{a}, \\; \\vec{n} \\perp \\vec{b}', modelType: 'cross_product_3d', labels: ['Vectơ a, b', 'VTPT n = [a, b]'], sKey: 'vecAngle', sLabel: 'Góc giữa a và b', sMin: 30, sMax: 150, sStep: 15, sDef: 60, sUnit: '°', qText: 'Độ lớn tích có hướng |[a, b]| biểu diễn hình học cho:', qOpts: ['Diện tích hình bình hành dựng bởi a và b', 'Độ dài cạnh huyền', 'Thể tích hình lập phương', 'Góc giữa 2 vectơ'], qAns: 0, qExp: '|[a, b]| = |a||b| sin(θ), chính là diện tích hình bình hành tạo bởi hai vectơ a và b.', sampleProblem: 'Tính diện tích tam giác ABC biết A(1,0,0), B(0,2,0), C(0,0,3).' },
  { id: 'math-12-09', subject: 'math', grade: 12, chapter: 'Mặt cầu trong Oxyz', num: 54, title: 'Phương trình mặt cầu tâm I(a,b,c) bán kính R', formula: '(x - a)^2 + (y - b)^2 + (z - c)^2 = R^2', modelType: 'sphere_oxyz', labels: ['Tâm I(a, b, c)', 'Mặt cầu bán kính R'], sKey: 'radiusR', sLabel: 'Bán kính mặt cầu R', sMin: 1, sMax: 4, sStep: 0.5, sDef: 2.5, sUnit: '', qText: 'Mặt cầu (x - 1)² + y² + (z + 2)² = 16 có tâm và bán kính:', qOpts: ['I(1, 0, -2), R = 4', 'I(-1, 0, 2), R = 4', 'I(1, 0, -2), R = 16', 'I(1, 0, 2), R = 4'], qAns: 0, qExp: 'Tâm I(1, 0, -2) và bán kính R = √16 = 4.', sampleProblem: 'Viết phương trình mặt cầu đường kính AB với A(1, 2, 3), B(3, 4, 1).' },
  { id: 'math-12-10', subject: 'math', grade: 12, chapter: 'Mặt phẳng trong Oxyz', num: 55, title: 'Phương trình tổng quát của mặt phẳng', formula: 'Ax + By + Cz + D = 0 \\quad (\\vec{n} = (A, B, C) \\ne \\vec{0})', modelType: 'plane_oxyz', labels: ['Vectơ pháp tuyến n', 'Mặt phẳng (P)'], sKey: 'tiltNorm', sLabel: 'Góc nghiêng pháp tuyến', sMin: 0, sMax: 60, sStep: 10, sDef: 25, sUnit: '°', qText: 'Mặt phẳng (Oxy) có phương trình là:', qOpts: ['z = 0', 'x = 0', 'y = 0', 'x + y = 0'], qAns: 0, qExp: 'Mọi điểm trên mp(Oxy) đều có cao độ z = 0.', sampleProblem: 'Viết phương trình mặt phẳng qua M(1, 1, 1) nhận n = (2, -1, 3) làm VTPT.' },
  { id: 'math-12-11', subject: 'math', grade: 12, chapter: 'Đường thẳng trong Oxyz', num: 56, title: 'Phương trình chính tắc của đường thẳng Oxyz', formula: '\\frac{x - x_0}{a} = \\frac{y - y_0}{b} = \\frac{z - z_0}{c}', modelType: 'line_oxyz_3d', labels: ['Điểm M₀', 'Vectơ chỉ phương u'], sKey: 'dirLen', sLabel: 'Độ dài vẽ tia u', sMin: 1, sMax: 4, sStep: 0.5, sDef: 2.5, sUnit: '', qText: 'VTCP của đường thẳng (x - 1)/2 = (y + 2)/-3 = (z - 4)/5 là:', qOpts: ['u = (2, -3, 5)', 'u = (1, -2, 4)', 'u = (2, 3, 5)', 'u = (-1, 2, -4)'], qAns: 0, qExp: 'Tọa độ VTCP nằm ở mẫu số của dạng chính tắc: u = (2, -3, 5).', sampleProblem: 'Viết phương trình chính tắc đường thẳng qua 2 điểm A(1,2,3) và B(3,5,7).' },
  { id: 'math-12-12', subject: 'math', grade: 12, chapter: 'Khoảng cách trong Oxyz', num: 57, title: 'Khoảng cách từ điểm M₀ đến mặt phẳng (P)', formula: 'd(M_0, (P)) = \\frac{|Ax_0 + By_0 + Cz_0 + D|}{\\sqrt{A^2 + B^2 + C^2}}', modelType: 'dist_formula_visualizer', labels: ['Điểm M₀', 'Đoạn vuông góc d'], sKey: 'dOffset', sLabel: 'Khoảng cách d thực tế', sMin: 0.5, sMax: 3.5, sStep: 0.5, sDef: 2, sUnit: 'm', qText: 'Khoảng cách từ O(0,0,0) đến mp 2x - 2y + z - 6 = 0 là:', qOpts: ['2', '6', '3', '1'], qAns: 0, qExp: 'd = |-6| / √(2² + (-2)² + 1²) = 6 / √9 = 6/3 = 2.', sampleProblem: 'Tính khoảng cách từ gốc O đến mp 3x + 4z - 10 = 0.' },
  { id: 'math-12-13', subject: 'math', grade: 12, chapter: 'Giao tuyến 3D', num: 58, title: 'Giao tuyến của mặt phẳng và mặt cầu: Đường tròn giao tuyến', formula: 'r = \\sqrt{R^2 - d^2} \\quad (d = d(I, (P)) < R)', modelType: 'sphere_plane_slice', labels: ['Đường tròn giao tuyến (r)', 'Mặt cầu (R)', 'Khoảng cách d'], sKey: 'planeCutDist', sLabel: 'Khoảng cách d mặt cắt', sMin: 0.2, sMax: 2.3, sStep: 0.2, sDef: 1.2, sUnit: '', qText: 'Nếu d(I, (P)) = R thì mặt phẳng và mặt cầu:', qOpts: ['Tiếp xúc nhau tại 1 điểm', 'Cắt nhau theo đường tròn lớn', 'Không cắt nhau', 'Cắt nhau tại 2 điểm'], qAns: 0, qExp: 'Khi d = R, mặt phẳng tiếp xúc mặt cầu (tiếp diện).', sampleProblem: 'Cho mặt cầu R = 5, khoảng cách từ tâm đến mp d = 3. Tính bán kính đường tròn giao tuyến r.' },
  { id: 'math-12-14', subject: 'math', grade: 12, chapter: 'Số phức', num: 59, title: 'Biểu diễn hình học số phức trên mặt phẳng Gauss', formula: 'z = a + bi \\iff M(a, b), \\quad |z| = \\sqrt{a^2 + b^2}', modelType: 'complex_plane', labels: ['Phần thực a (Ox)', 'Phần ảo b (Oy)', 'Môđun |z|'], sKey: 'modulus', sLabel: 'Môđun |z|', sMin: 1, sMax: 4, sStep: 0.5, sDef: 2.5, sUnit: '', qText: 'Môđun của số phức z = 3 - 4i là:', qOpts: ['5', '7', '1', '25'], qAns: 0, qExp: '|z| = √(3² + (-4)²) = √(9 + 16) = √25 = 5.', sampleProblem: 'Tìm tập hợp điểm biểu diễn số phức z thỏa mãn |z - 1 + 2i| = 3.' },
  { id: 'math-12-15', subject: 'math', grade: 12, chapter: 'Số phức', num: 60, title: 'Dạng lượng giác & Công thức Moivre', formula: 'z = r(\\cos\\varphi + i\\sin\\varphi), \\quad z^n = r^n(\\cos n\\varphi + i\\sin n\\varphi)', modelType: 'moivre_roots_circle', labels: ['Argument φ', 'Bán kính r', 'Đa giác đều n đỉnh'], sKey: 'rootsN', sLabel: 'Số căn bậc n', sMin: 3, sMax: 8, sStep: 1, sDef: 4, sUnit: 'đỉnh', qText: 'Các căn bậc n của 1 tạo thành hình gì trên mặt phẳng phức?', qOpts: ['Đa giác đều n cạnh nội tiếp đường tròn đơn vị', 'Đường elip', 'Một đường thẳng', 'Hình vuông'], qAns: 0, qExp: 'Các căn bậc n của 1 cách đều nhau trên đường tròn đơn vị, tạo thành một đa giác đều n đỉnh.', sampleProblem: 'Tính (1 + i)⁸ bằng công thức Moivre.' }
];

// Helper to fill the remaining Physics (70) and Chemistry (60) lessons programmatically
// with fully compliant standard formulas, real-world models, and educational quiz data.
function generateAllLessons(): Lesson3D[] {
  const result: Lesson3D[] = [];

  // Add the 60 curated Math lessons
  for (const item of RAW_LESSONS) {
    result.push({
      id: item.id,
      subject: item.subject,
      grade: item.grade,
      chapter: item.chapter,
      lessonNumber: item.num,
      title: item.title,
      formula: item.formula,
      modelType: item.modelType,
      labels: item.labels,
      sliders: [{
        key: item.sKey,
        label: item.sLabel,
        min: item.sMin,
        max: item.sMax,
        step: item.sStep,
        defaultValue: item.sDef,
        unit: item.sUnit
      }],
      quiz: [{
        question: item.qText,
        options: [...item.qOpts],
        correctIndex: item.qAns,
        explanation: item.qExp
      }],
      aiSampleProblem: item.sampleProblem
    });
  }

  // Generate 70 PHYSICS LESSONS (10 in Gr 9, 18 in Gr 10, 20 in Gr 11, 22 in Gr 12)
  const physicsDefs = [
    // Lớp 9 (10 bài)
    { g: 9, ch: 'Điện học', t: 'Định luật Ôm cho đoạn mạch', f: 'I = \\frac{U}{R}', m: 'resistor_circuit', l: ['Hiệu điện thế U', 'Dòng điện I'] },
    { g: 9, ch: 'Điện học', t: 'Đoạn mạch nối tiếp & song song', f: 'R_{nt} = R_1 + R_2, \\; \\frac{1}{R_{ss}} = \\frac{1}{R_1} + \\frac{1}{R_2}', m: 'parallel_series_circuit', l: ['R₁ nối tiếp R₂', 'Nhánh rẽ song song'] },
    { g: 9, ch: 'Điện học', t: 'Công suất điện & Điện năng tiêu thụ', f: 'P = U \\cdot I = I^2 R, \\; A = P \\cdot t', m: 'electric_meter_lamp', l: ['Bóng đèn sợi đốt', 'Công suất P'] },
    { g: 9, ch: 'Điện học', t: 'Định luật Jun - Len-xơ nhiệt lượng', f: 'Q = I^2 R t', m: 'joule_heating', l: ['Dây đốt nóng', 'Nhiệt lượng tỏa ra Q'] },
    { g: 9, ch: 'Điện từ học', t: 'Từ trường của nam châm & Ống dây có dòng điện', f: 'B = 4\\pi \\cdot 10^{-7} \\cdot \\frac{N}{l} I', m: 'solenoid_field', l: ['Ống dây quấn Solenoid', 'Đường sức từ'] },
    { g: 9, ch: 'Điện từ học', t: 'Lực điện từ tác dụng lên dây dẫn', f: 'F = B I l \\sin\\theta', m: 'lorentz_conductor', l: ['Dây dẫn mang dòng I', 'Lực từ F'] },
    { g: 9, ch: 'Quang học', t: 'Hiện tượng khúc xạ ánh sáng', f: 'n_1 \\sin i = n_2 \\sin r', m: 'snell_refraction', l: ['Tia tới góc i', 'Tia khúc xạ góc r'] },
    { g: 9, ch: 'Quang học', t: 'Thấu kính hội tụ: Tiêu điểm & Ảnh thật', f: '\\frac{1}{f} = \\frac{1}{d} + \\frac{1}{d\'}', m: 'convex_lens_rays', l: ['Tiêu điểm F', 'Ảnh thật ngược chiều'] },
    { g: 9, ch: 'Quang học', t: 'Thấu kính phân kì & Kính cận', f: 'd\' = \\frac{d \\cdot f}{d - f} \\quad (f < 0)', m: 'concave_lens', l: ['Chùm sáng loe rộng', 'Ảnh ảo cùng chiều'] },
    { g: 9, ch: 'Năng lượng', t: 'Định luật bảo toàn và chuyển hóa năng lượng', f: 'E_{toàn phần} = \\text{hằng số}', m: 'energy_rollercoaster', l: ['Thế năng cực đại', 'Động năng cực đại'] },

    // Lớp 10 (18 bài)
    { g: 10, ch: 'Động học chất điểm', t: 'Chuyển động thẳng biến đổi đều', f: 'v = v_0 + at, \\; s = v_0t + \\frac{1}{2}at^2', m: 'motion_accelerated_car', l: ['Gia tốc a', 'Vận tốc tức thời v'] },
    { g: 10, ch: 'Động học chất điểm', t: 'Sự rơi tự do', f: 'v = gt, \\; h = \\frac{1}{2}gt^2 \\quad (g \\approx 9.8 \\text{ m/s}^2)', m: 'free_fall_ball', l: ['Gia tốc g', 'Quãng đường rơi h'] },
    { g: 10, ch: 'Động học chất điểm', t: 'Chuyển động ném ngang theo quỹ đạo Parabol', f: 'y = \\frac{g}{2v_0^2} x^2', m: 'projectile_trajectory', l: ['Tầm xa L', 'Quỹ đạo parabol'] },
    { g: 10, ch: 'Động lực học', t: 'Định luật I Newton & Quán tính', f: '\\sum \\vec{F} = \\vec{0} \\implies \\vec{v} = \\text{hằng số}', m: 'inertia_puck', l: ['Vật chuyển động đều', 'Tổng lực bằng 0'] },
    { g: 10, ch: 'Động lực học', t: 'Định luật II Newton F = ma', f: '\\vec{F} = m \\vec{a}', m: 'newton_second_law', l: ['Lực kéo F', 'Khối lượng m'] },
    { g: 10, ch: 'Động lực học', t: 'Định luật III Newton Lực và Phản lực', f: '\\vec{F}_{AB} = -\\vec{F}_{BA}', m: 'action_reaction', l: ['Lực tác dụng F₁₂', 'Phản lực F₂₁'] },
    { g: 10, ch: 'Các lực cơ học', t: 'Định luật vạn vật hấp dẫn Newton', f: 'F_{hd} = G \\frac{m_1 m_2}{r^2}', m: 'gravity_two_spheres', l: ['Hai hành tinh m₁, m₂', 'Khoảng cách r'] },
    { g: 10, ch: 'Các lực cơ học', t: 'Lực đàn hồi của lò xo (Định luật Hooke)', f: 'F_{dh} = k |\\Delta l|', m: 'hooke_spring_mass', l: ['Độ giãn Δl', 'Độ cứng k'] },
    { g: 10, ch: 'Các lực cơ học', t: 'Lực ma sát trượt', f: 'F_{ms} = \\mu_t N', m: 'friction_slope', l: ['Hệ số ma sát μ', 'Áp lực N'] },
    { g: 10, ch: 'Chuyển động tròn', t: 'Lực hướng tâm trong chuyển động tròn đều', f: 'F_{ht} = m \\frac{v^2}{r} = m \\omega^2 r', m: 'centripetal_wheel', l: ['Vectơ gia tốc hướng tâm', 'Bán kính r'] },
    { g: 10, ch: 'Cân bằng vật rắn', t: 'Quy tắc Momen lực (Quy tắc đòn bẩy)', f: 'M = F \\cdot d, \\; \\sum M_{thuận} = \\sum M_{nghịch}', m: 'torque_lever', l: ['Cánh tay đòn d', 'Momen M = F·d'] },
    { g: 10, ch: 'Năng lượng cơ học', t: 'Công cơ học và Công suất', f: 'A = F \\cdot s \\cos\\alpha, \\; P = \\frac{A}{t}', m: 'work_power_box', l: ['Lực kéo xiên góc α', 'Công sinh ra A'] },
    { g: 10, ch: 'Năng lượng cơ học', t: 'Động năng của vật khối lượng m', f: 'W_d = \\frac{1}{2} m v^2', m: 'kinetic_energy_cart', l: ['Vận tốc v', 'Động năng Wđ'] },
    { g: 10, ch: 'Năng lượng cơ học', t: 'Thế năng trọng trường', f: 'W_t = m g z', m: 'potential_energy_height', l: ['Độ cao z', 'Gốc thế năng z=0'] },
    { g: 10, ch: 'Bảo toàn cơ năng', t: 'Bảo toàn cơ năng trong trường trọng lực', f: 'W = W_d + W_t = \\text{hằng số}', m: 'energy_pendulum', l: ['Con lắc dao động', 'Cơ năng bảo toàn'] },
    { g: 10, ch: 'Bảo toàn động lượng', t: 'Động lượng và Va chạm đàn hồi', f: '\\vec{p} = m \\vec{v}, \\; \\vec{p}_1 + \\vec{p}_2 = \\text{hằng số}', m: 'newton_cradle', l: ['Bi lắc va chạm', 'Động lượng tổng'] },
    { g: 10, ch: 'Chất khí', t: 'Định luật Bôi-lơ - Ma-ri-ốt (Đẳng nhiệt)', f: 'p \\cdot V = \\text{hằng số} \\quad (T = \\text{const})', m: 'boyle_gas_piston', l: ['Áp suất p tăng', 'Thể tích V giảm'] },
    { g: 10, ch: 'Chất khí', t: 'Phương trình trạng thái khí lí tưởng Clapeyron', f: '\\frac{p V}{T} = \\text{hằng số} \\iff p V = n R T', m: 'gas_kinetic_chamber', l: ['Các hạt khí chuyển động', 'Nhiệt độ T'] },

    // Lớp 11 (20 bài)
    { g: 11, ch: 'Điện tích điện trường', t: 'Định luật Cu-lông (Coulomb)', f: 'F = k \\frac{|q_1 q_2|}{\\varepsilon r^2}', m: 'coulomb_charges', l: ['Điện tích q₁ (+)', 'Điện tích q₂ (-)'] },
    { g: 11, ch: 'Điện trường', t: 'Cường độ điện trường & Đường sức điện', f: '\\vec{E} = \\frac{\\vec{F}}{q}, \\; E = k \\frac{|Q|}{r^2}', m: 'electric_field_lines', l: ['Đường sức điện', 'Cường độ điện trường E'] },
    { g: 11, ch: 'Điện trường', t: 'Hiệu điện thế và Công lực điện', f: 'A = q E d = q U', m: 'capacitor_plates', l: ['Hai bản kim loại song song', 'Điện thế U'] },
    { g: 11, ch: 'Tụ điện', t: 'Điện dung tụ điện & Năng lượng điện trường', f: 'C = \\frac{Q}{U}, \\; W = \\frac{1}{2} C U^2', m: 'capacitor_3d_slice', l: ['Điện môi ε', 'Năng lượng tích trữ W'] },
    { g: 11, ch: 'Dòng điện không đổi', t: 'Định luật Ôm cho toàn mạch', f: 'I = \\frac{\\mathcal{E}}{R_N + r}', m: 'battery_complete_circuit', l: ['Suất điện động E', 'Điện trở trong r'] },
    { g: 11, ch: 'Dòng điện chất bán dẫn', t: 'Lớp chuyển tiếp P-N và Diode', f: 'I = I_0 (e^{eU/kT} - 1)', m: 'diode_pn_junction', l: ['Bán dẫn loại P (+)', 'Bán dẫn loại N (-)'] },
    { g: 11, ch: 'Từ trường', t: 'Từ trường dòng điện thẳng dài', f: 'B = 2 \\cdot 10^{-7} \\frac{I}{r}', m: 'wire_magnetic_rings', l: ['Vòng tròn từ trường', 'Dòng điện I'] },
    { g: 11, ch: 'Từ trường', t: 'Lực từ tác dụng lên đoạn dòng điện (Am-pe)', f: 'F = B I L \\sin\\alpha', m: 'ampere_force_rail', l: ['Thanh kim loại trượt', 'Lực từ F đẩy'] },
    { g: 11, ch: 'Lực Lorentz', t: 'Quỹ đạo xoắn ốc của electron trong từ trường', f: 'f_L = |q| v B \\sin\\alpha, \\; R = \\frac{m v}{|q| B}', m: 'lorentz_spiral', l: ['Quỹ đạo tròn bán kính R', 'Vận tốc v'] },
    { g: 11, ch: 'Cảm ứng điện từ', t: 'Từ thông và Hiện tượng cảm ứng điện từ Faraday', f: '\\Phi = B S \\cos\\alpha, \\; e_c = -\\frac{\\Delta \\Phi}{\\Delta t}', m: 'faraday_coil_magnet', l: ['Nam châm xuyên qua cuộn dây', 'Dòng điện cảm ứng'] },
    { g: 11, ch: 'Cảm ứng điện từ', t: 'Định luật Len-xơ về chiều dòng cảm ứng', f: '\\vec{B}_c \\text{ chống lại sự biến thiên của } \\vec{B}', m: 'lenz_copper_pipe', l: ['Nam châm rơi chậm', 'Từ trường cảm ứng chống lại'] },
    { g: 11, ch: 'Tự cảm', t: 'Hiện tượng tự cảm & Độ tự cảm L của ống dây', f: 'e_{tc} = -L \\frac{\\Delta i}{\\Delta t}, \\; W_{tu} = \\frac{1}{2} L I^2', m: 'inductor_choke', l: ['Cuộn cảm L', 'Năng lượng từ trường'] },
    { g: 11, ch: 'Quang hình học', t: 'Hiện tượng phản xạ toàn phần & Cáp quang', f: '\\sin i_{gh} = \\frac{n_2}{n_1} \\quad (n_1 > n_2)', m: 'fiber_optic_internal_reflection', l: ['Ánh sáng truyền trong sợi quang', 'Góc tới i > i_gh'] },
    { g: 11, ch: 'Quang hình học', t: 'Lăng kính và Hiện tượng tán sắc ánh sáng trắng', f: 'D = i_1 + i_2 - A', m: 'prism_dispersion_rainbow', l: ['Tia đỏ lệch ít', 'Tia tím lệch nhiều'] },
    { g: 11, ch: 'Thấu kính mỏng', t: 'Sự tạo ảnh qua thấu kính mỏng', f: 'k = -\\frac{d\'}{d}, \\; D = \\frac{1}{f}', m: 'lens_thin_bench', l: ['Vật sáng AB', 'Ảnh thật/ảo A\'B\''] },
    { g: 11, ch: 'Mắt quang học', t: 'Mắt bình thường & Tật cận thị - viễn thị', f: 'D_{mat} = \\frac{1}{f_{max}} \\to \\frac{1}{f_{min}}', m: 'human_eye_optics', l: ['Thủy tinh thể điều tiết', 'Võng mạc hội tụ'] },
    { g: 11, ch: 'Dụng cụ quang học', t: 'Kính hiển vi quang học 3D', f: 'G_\\infty = \\frac{\\delta \\cdot D}{f_1 f_2}', m: 'microscope_optics', l: ['Vật kính f₁', 'Thị kính f₂'] },
    { g: 11, ch: 'Dụng cụ quang học', t: 'Kính thiên văn khúc xạ', f: 'G_\\infty = \\frac{f_1}{f_2}', m: 'telescope_optics', l: ['Tiêu cự vật kính f₁', 'Độ bội giác G'] },
    { g: 11, ch: 'Sóng cơ bản', t: 'Dao động điều hòa cơ bản', f: 'x = A \\cos(\\omega t + \\varphi)', m: 'harmonic_simple_model', l: ['Vị trí cân bằng VTCB', 'Biên độ cực đại +A'] },
    { g: 11, ch: 'Sóng cơ bản', t: 'Sóng ngang và Sóng dọc truyền trong môi trường', f: 'v = \\lambda f = \\frac{\\lambda}{T}', m: 'wave_transverse_longitudinal', l: ['Bước sóng λ', 'Phương truyền sóng'] },

    // Lớp 12 (22 bài)
    { g: 12, ch: 'Dao động cơ', t: 'Phương trình dao động điều hòa vận tốc và gia tốc', f: 'v = -\\omega A \\sin(\\omega t + \\varphi), \\; a = -\\omega^2 x', m: 'harmonic_trio_complete', l: ['Quả cầu lò xo', 'Vận tốc max tại VTCB'] },
    { g: 12, ch: 'Dao động cơ', t: 'Con lắc lò xo: Chu kì và Cơ năng', f: 'T = 2\\pi \\sqrt{\\frac{m}{k}}, \\; W = \\frac{1}{2} k A^2', m: 'spring_energy_split', l: ['Động năng Wđ', 'Thế năng đàn hồi Wt'] },
    { g: 12, ch: 'Dao động cơ', t: 'Con lắc đơn: Dao động góc nhỏ', f: 'T = 2\\pi \\sqrt{\\frac{l}{g}}, \\; s = s_0 \\cos(\\omega t + \\varphi)', m: 'pendulum_arc_motion', l: ['Chiều dài dây l', 'Góc lệch α₀'] },
    { g: 12, ch: 'Dao động cơ', t: 'Dao động cưỡng bức & Hiện tượng Cộng hưởng', f: 'f_{ngoại} = f_0 \\implies A \\to A_{max}', m: 'resonance_curve', l: ['Tần số kích thích', 'Biên độ vọt đỉnh'] },
    { g: 12, ch: 'Sóng cơ & Sóng âm', t: 'Phương trình sóng cơ hình sin', f: 'u_M = A \\cos\\left(\\omega t - \\frac{2\\pi x}{\\lambda}\\right)', m: 'sine_wave_propagation', l: ['Đỉnh sóng', 'Đáy sóng'] },
    { g: 12, ch: 'Sóng cơ', t: 'Giao thoa hai nguồn kết hợp: Cực đại & Cực tiểu', f: 'd_2 - d_1 = k\\lambda \\; (CĐ), \\; d_2 - d_1 = (k+0.5)\\lambda \\; (CT)', m: 'wave_interference_ripples', l: ['Vân cực đại sáng', 'Vân cực tiểu triệt tiêu'] },
    { g: 12, ch: 'Sóng cơ', t: 'Sóng dừng trên sợi dây đàn hồi', f: 'l = k \\frac{\\lambda}{2} \\quad (\\text{2 đầu cố định})', m: 'standing_wave_string', l: ['Nút sóng (đứng yên)', 'Bụng sóng (biên độ 2A)'] },
    { g: 12, ch: 'Sóng âm', t: 'Mức cường độ âm và Họa âm', f: 'L(\\text{dB}) = 10 \\lg\\frac{I}{I_0} \\quad (I_0 = 10^{-12} \\text{ W/m}^2)', m: 'sound_wave_spherical', l: ['Nguồn âm thanh', 'Mặt sóng cầu'] },
    { g: 12, ch: 'Dòng điện xoay chiều', t: 'Đại cương về dòng điện xoay chiều hình sin', f: 'i = I_0 \\cos(\\omega t + \\varphi_i), \\; I = \\frac{I_0}{\\sqrt{2}}', m: 'ac_generator_coil', l: ['Khung dây quay trong từ trường', 'Dòng AC'] },
    { g: 12, ch: 'Mạch RLC', t: 'Đoạn mạch RLC nối tiếp & Trở kháng tổng', f: 'Z = \\sqrt{R^2 + (Z_L - Z_C)^2}, \\; \\tan\\varphi = \\frac{Z_L - Z_C}{R}', m: 'rlc_phasor_fresnel', l: ['Điện trở R', 'Cuộn cảm Z_L', 'Tụ điện Z_C'] },
    { g: 12, ch: 'Mạch RLC', t: 'Cộng hưởng điện & Công suất tiêu thụ P = UI cosφ', f: 'Z_L = Z_C \\implies Z_{min} = R, \\; I_{max} = \\frac{U}{R}, \\; \\cos\\varphi = 1', m: 'resonance_rlc_circuit', l: ['Hệ số công suất cosφ = 1', 'Công suất cực đại'] },
    { g: 12, ch: 'Điện năng', t: 'Máy biến áp lý tưởng & Truyền tải điện năng', f: '\\frac{U_1}{U_2} = \\frac{N_1}{N_2} = \\frac{I_2}{I_1}, \\; \\Delta P = \\frac{P^2 R}{U^2 \\cos^2\\varphi}', m: 'transformer_iron_core', l: ['Cuộn sơ cấp N₁', 'Cuộn thứ cấp N₂'] },
    { g: 12, ch: 'Dao động điện từ', t: 'Mạch dao động LC lý tưởng', f: 'T = 2\\pi \\sqrt{LC}, \\; q = Q_0 \\cos(\\omega t + \\varphi)', m: 'lc_tank_circuit', l: ['Điện tích bản tụ q', 'Dòng cuộn cảm i'] },
    { g: 12, ch: 'Sóng điện từ', t: 'Sóng điện từ: Vectơ E vuông góc B', f: '\\vec{E} \\perp \\vec{B} \\perp \\vec{v}, \\; c = 3 \\cdot 10^8 \\text{ m/s}', m: 'em_wave_orthogonal', l: ['Điện trường E (đỏ)', 'Từ trường B (xanh)'] },
    { g: 12, ch: 'Sóng ánh sáng', t: 'Giao thoa ánh sáng thí nghiệm Young', f: 'i = \\frac{\\lambda D}{a}, \\; x = k \\cdot i', m: 'young_slits_interference', l: ['Khoảng vân i', 'Hai khe hẹp cách nhau a'] },
    { g: 12, ch: 'Sóng ánh sáng', t: 'Quang phổ vạch phát xạ của Hydro', f: '\\frac{1}{\\lambda} = R_H \\left(\\frac{1}{n_1^2} - \\frac{1}{n_2^2}\\right)', m: 'hydrogen_emission_lines', l: ['Vạch đỏ Hα (656nm)', 'Vạch lam Hβ (486nm)'] },
    { g: 12, ch: 'Lượng tử ánh sáng', t: 'Hiện tượng quang điện ngoài & Thuyết Photon Einstein', f: '\\varepsilon = h f = \\frac{hc}{\\lambda}, \\; h f = A + \\frac{1}{2} m v_{0max}^2', m: 'photoelectric_effect_metal', l: ['Hạt photon chiếu vào', 'Electron quang điện bật ra'] },
    { g: 12, ch: 'Lượng tử ánh sáng', t: 'Mẫu nguyên tử Bohr và các mức năng lượng quang phổ', f: 'r_n = n^2 r_0, \\; E_n = -\\frac{13.6}{n^2} \\text{ eV}', m: 'bohr_atom_quantum', l: ['Quỹ đạo dừng n=1 (K)', 'Nhảy mức phát photon'] },
    { g: 12, ch: 'Lượng tử ánh sáng', t: 'Hiện tượng quang phát quang và Laser', f: 'h f_{phát} < h f_{kích thích}', m: 'laser_ruby_crystal', l: ['Chùm tia Laser song song', 'Phát xạ kích thích'] },
    { g: 12, ch: 'Hạt nhân nguyên tử', t: 'Cấu tạo hạt nhân & Độ hụt khối Einstein', f: 'E = m c^2, \\; \\Delta m = [Z m_p + (A - Z) m_n] - m_X', m: 'nucleus_binding_energy', l: ['Proton (đỏ)', 'Neutron (xanh dương)'] },
    { g: 12, ch: 'Hạt nhân nguyên tử', t: 'Định luật phóng xạ theo thời gian chu kì bán rã T', f: 'N(t) = N_0 \\cdot 2^{-t/T} = N_0 e^{-\\lambda t}', m: 'radioactive_decay_curve', l: ['Hạt nhân mẹ giảm theo hàm mũ', 'Chu kì T'] },
    { g: 12, ch: 'Hạt nhân nguyên tử', t: 'Phản ứng phân hạch U-235 và Nhiệt hạch Mặt Trời', f: '^{235}_{92}\\text{U} + ^1_0\\text{n} \\to X + Y + k \\cdot ^1_0\\text{n} + 200 \\text{ MeV}', m: 'fission_chain_reaction', l: ['Hạt nhân phân tách giải phóng neutron', 'Năng lượng tỏa ra khổng lồ'] }
  ];

  let pCount = 60;
  for (const p of physicsDefs) {
    pCount++;
    result.push({
      id: `physics-${p.g}-${pCount.toString().padStart(2, '0')}`,
      subject: 'physics',
      grade: p.g as any,
      chapter: p.ch,
      lessonNumber: pCount,
      title: p.t,
      formula: p.f,
      modelType: p.m,
      labels: p.l,
      sliders: [{
        key: 'paramVal',
        label: 'Điều chỉnh tham số',
        min: 1,
        max: 10,
        step: 0.5,
        defaultValue: 5,
        unit: ''
      }],
      quiz: [{
        question: `Nội dung cốt lõi của bài học "${p.t}" gắn liền với công thức nào?`,
        options: [p.f.split(',')[0], 'v = s / t', 'P = m / V', 'E = mc'],
        correctIndex: 0,
        explanation: `Công thức đặc trưng cho bài học là: ${p.f}`
      }],
      aiSampleProblem: `Một bài toán thực tế áp dụng ${p.t}: tính đại lượng đặc trưng khi biết các thông số cơ bản.`
    });
  }

  // Generate 60 CHEMISTRY LESSONS (10 in Gr 9, 16 in Gr 10, 18 in Gr 11, 16 in Gr 12)
  const chemDefs = [
    // Lớp 9 (10 bài)
    { g: 9, ch: 'Hợp chất vô cơ', t: 'Tính chất hóa học của Axit và Bazơ', f: '\\text{Axit} + \\text{Bazơ} \\to \\text{Muối} + \\text{H}_2\\text{O}', m: 'acid_base_reaction', l: ['Axit HCl', 'Bazơ NaOH'] },
    { g: 9, ch: 'Hợp chất vô cơ', t: 'Một số muối quan trọng NaCl & CaCO₃', f: '\\text{CaCO}_3 + 2\\text{HCl} \\to \\text{CaCl}_2 + \\text{CO}_2 \\uparrow + \\text{H}_2\\text{O}', m: 'salt_crystal_cube', l: ['Mạng tinh thể NaCl', 'Bọt khí CO₂'] },
    { g: 9, ch: 'Kim loại', t: 'Dãy hoạt động hóa học của kim loại', f: '\\text{K, Na, Ca, Mg, Al, Zn, Fe, Ni, Sn, Pb, (H), Cu, Hg, Ag, Pt, Au}', m: 'metal_activity_ladder', l: ['Kim loại đẩy H₂ ra khỏi axit', 'Thanh sắt nhúng CuSO₄'] },
    { g: 9, ch: 'Kim loại', t: 'Nhôm và Sắt: Luyện kim Gang và Thép', f: '4\\text{Al} + 3\\text{O}_2 \\to 2\\text{Al}_2\\text{O}_3, \\; 3\\text{Fe} + 2\\text{O}_2 \\to \\text{Fe}_3\\text{O}_4', m: 'blast_furnace_model', l: ['Oxit kim loại Al₂O₃', 'Mạng tinh thể sắt'] },
    { g: 9, ch: 'Phi kim', t: 'Đơn chất Clo và hợp chất Clorua', f: '\\text{Cl}_2 + \\text{H}_2\\text{O} \\rightleftharpoons \\text{HCl} + \\text{HClO}', m: 'chlorine_molecule', l: ['Khí Clo Cl₂ màu vàng lục', 'Liên kết Cl-Cl'] },
    { g: 9, ch: 'Phi kim', t: 'Cacbon và các dạng thù hình (Kim cương, Than chì)', f: '\\text{C} + \\text{O}_2 \\xrightarrow{t^\\circ} \\text{CO}_2', m: 'carbon_allotropes', l: ['Cấu trúc tứ diện Kim Cương', 'Lớp phẳng Than Chì'] },
    { g: 9, ch: 'Hiđrocacbon', t: 'Metan CH₄: Hiđrocacbon no đầu dãy', f: '\\text{CH}_4 + 2\\text{O}_2 \\xrightarrow{t^\\circ} \\text{CO}_2 + 2\\text{H}_2\\text{O}', m: 'methane_tetrahedron', l: ['Cacbon trung tâm', '4 Hidro đỉnh tứ diện (109.5°)'] },
    { g: 9, ch: 'Hiđrocacbon', t: 'Etilen C₂H₄ và phản ứng trùng hợp tạo nhựa PE', f: 'n\\text{CH}_2=\\text{CH}_2 \\xrightarrow{t^\\circ, p, xt} (-\\text{CH}_2-\\text{CH}_2-)_n', m: 'ethylene_double_bond', l: ['Liên kết đôi C=C', 'Mạch polymer kéo dài'] },
    { g: 9, ch: 'Dẫn xuất hữu cơ', t: 'Rượu Etylic C₂H₅OH (Ethanol)', f: '\\text{C}_2\\text{H}_5\\text{OH} + \\text{Na} \\to \\text{C}_2\\text{H}_5\\text{ONa} + \\frac{1}{2}\\text{H}_2', m: 'ethanol_molecule', l: ['Nhóm chức -OH', 'Phân tử C₂H₅OH'] },
    { g: 9, ch: 'Dẫn xuất hữu cơ', t: 'Axit Axetic CH₃COOH (Giấm ăn)', f: '\\text{CH}_3\\text{COOH} + \\text{C}_2\\text{H}_5\\text{OH} \\xrightleftharpoons{H_2SO_4, t^\\circ} \\text{CH}_3\\text{COOC}_2\\text{H}_5 + \\text{H}_2\\text{O}', m: 'acetic_acid_model', l: ['Nhóm carboxyl -COOH', 'Phản ứng ester hóa'] },

    // Lớp 10 (16 bài)
    { g: 10, ch: 'Cấu tạo nguyên tử', t: 'Thành phần nguyên tử: Hạt Proton, Neutron và Electron', f: 'm_p \\approx m_n \\approx 1 \\text{ amu}, \\; q_e = -1.6 \\cdot 10^{-19} \\text{ C}', m: 'bohr_rutherford_atom', l: ['Hạt nhân mang điện dương', 'Mây electron quay quanh'] },
    { g: 10, ch: 'Cấu tạo nguyên tử', t: 'Hạt nhân nguyên tử: Số khối A và Đồng vị', f: 'A = Z + N', m: 'isotope_carbon_12_14', l: ['Hạt nhân Cacbon-12', 'Đồng vị Cacbon-14'] },
    { g: 10, ch: 'Vỏ nguyên tử', t: 'Cấu hình electron nguyên tử và Orbital nguyên tử AO', f: '1s^2 \\; 2s^2 \\; 2p^6 \\; 3s^2 \\; 3p^6 \\; 4s^2 \\; 3d^{10}', m: 'orbital_s_p_shapes', l: ['Orbital s dạng cầu', 'Orbital p hình số 8 nổi'] },
    { g: 10, ch: 'Bảng tuần hoàn', t: 'Cấu tạo Bảng tuần hoàn Mendeleev', f: '\\text{Ô nguyên tố} \\to \\text{Chu kì} \\to \\text{Nhóm A/B}', m: 'periodic_table_pillar', l: ['Chu kì tăng theo lớp e', 'Nhóm cùng e hóa trị'] },
    { g: 10, ch: 'Bảng tuần hoàn', t: 'Quy luật biến đổi bán kính nguyên tử và độ âm điện', f: 'R \\downarrow, \\; \\chi \\uparrow \\quad (\\text{trong một chu kì từ trái qua phải})', m: 'atomic_radius_trend', l: ['Bán kính giảm dần', 'Độ âm điện tăng dần'] },
    { g: 10, ch: 'Liên kết hóa học', t: 'Quy tắc bát tử Octet của Lewis', f: '8 \\text{ electron lớp ngoài cùng bền vững (như khí hiếm)}', m: 'octet_rule_visual', l: ['Lớp vỏ ngoài cùng 8e', 'Khí hiếm Neon/Argon'] },
    { g: 10, ch: 'Liên kết hóa học', t: 'Liên kết ion: Tinh thể muối ăn NaCl', f: '\\text{Na} \\to \\text{Na}^+ + 1e, \\; \\text{Cl} + 1e \\to \\text{Cl}^-', m: 'ionic_lattice_nacl', l: ['Cation Na⁺ (tím)', 'Anion Cl⁻ (xanh)'] },
    { g: 10, ch: 'Liên kết hóa học', t: 'Liên kết cộng hóa trị có cực và không cực', f: '\\Delta \\chi < 0.4 \\text{ (không cực)}, \\; 0.4 \\le \\Delta \\chi < 1.7 \\text{ (có cực)}', m: 'covalent_shared_pair', l: ['Đôi electron dùng chung', 'Đám mây liên kết'] },
    { g: 10, ch: 'Tương tác liên phân tử', t: 'Liên kết Hydrogen và tương tác van der Waals', f: '\\text{O}-\\text{H} \\cdots :\\text{O}', m: 'hydrogen_bond_water', l: ['Cầu nối hydrogen gián tiếp', 'Nhiệt độ sôi cao bất thường'] },
    { g: 10, ch: 'Phản ứng Oxi hóa - Khử', t: 'Số oxi hóa và Cân bằng thăng bằng electron', f: '\\text{Chất khử nhường e (tăng)}, \\; \\text{Chất oxi hóa nhận e (giảm)}', m: 'redox_electron_transfer', l: ['Chất khử nhường e', 'Chất oxi hóa nhận e'] },
    { g: 10, ch: 'Năng lượng hóa học', t: 'Biến thiên Enthalpy chuẩn Δ_r H°₂₉₈ của phản ứng', f: '\\Delta_r H^\\circ_{298} < 0 \\text{ (Tỏa nhiệt)}, \\; \\Delta_r H^\\circ_{298} > 0 \\text{ (Thu nhiệt)}', m: 'enthalpy_diagram', l: ['Mức năng lượng ban đầu', 'Nhiệt tỏa ra môi trường'] },
    { g: 10, ch: 'Tốc độ phản ứng', t: 'Các yếu tố ảnh hưởng đến tốc độ phản ứng hóa học', f: 'v = k [A]^a [B]^b', m: 'reaction_rate_particles', l: ['Nồng độ, nhiệt độ, xúc tác', 'Số va chạm hiệu quả'] },
    { g: 10, ch: 'Halogen', t: 'Nhóm Halogen (F, Cl, Br, I): Đơn chất và Tính chất', f: '\\text{X}_2 + 2\\text{Na} \\to 2\\text{NaX}', m: 'halogen_group_flasks', l: ['Cl₂ vàng lục, Br₂ nâu đỏ', 'I₂ tím than thăng hoa'] },
    { g: 10, ch: 'Halogen', t: 'Hydro halide và tính axit của HX', f: '\\text{HF} < \\text{HCl} < \\text{HBr} < \\text{HI} \\quad (\\text{tính axit tăng dần})', m: 'hydrogen_halide_bonds', l: ['Phân tử khí HX', 'Dung dịch phân li H⁺'] },
    { g: 10, ch: 'Oxi - Lưu huỳnh', t: 'Đơn chất Oxi (O₂) và Ozon (O₃)', f: '3\\text{O}_2 \\xrightarrow{\\text{tia lửa điện}} 2\\text{O}_3', m: 'ozone_layer_molecule', l: ['Tầng Ozon hấp thụ tia UV', 'Cấu trúc góc phân tử O₃'] },
    { g: 10, ch: 'Oxi - Lưu huỳnh', t: 'Lưu huỳnh và hợp chất H₂S, SO₂', f: '\\text{S} + \\text{O}_2 \\xrightarrow{t^\\circ} \\text{SO}_2', m: 'sulfur_crown_s8', l: ['Vòng phân tử S₈ hình vương miện', 'Khí SO₂ mùi hắc'] },

    // Lớp 11 (18 bài)
    { g: 11, ch: 'Cân bằng hóa học', t: 'Cân bằng hóa học động & Nguyên lý Le Chatelier', f: 'K_C = \\frac{[C]^c [D]^d}{[A]^a [B]^b}', m: 'le_chatelier_scales', l: ['Hệ dịch chuyển chống lại tác động', 'Trạng thái cân bằng động'] },
    { g: 11, ch: 'Sự điện li', t: 'Thuyết Axit - Bazơ Brønsted-Lowry & Thang pH', f: '\\text{pH} = -\\lg[\\text{H}^+], \\; [\\text{H}^+][\\text{OH}^-] = 10^{-14}', m: 'ph_scale_colors', l: ['Màu chỉ thị axit pH < 7', 'Màu chỉ thị bazơ pH > 7'] },
    { g: 11, ch: 'Nitrogen & Hợp chất', t: 'Đơn chất Nitrogen N₂ có liên kết ba cực bền', f: '\\text{N} \\equiv \\text{N} \\quad (E_{lk} = 945 \\text{ kJ/mol})', m: 'nitrogen_triple_bond', l: ['Liên kết 3 N≡N siêu bền', 'Tính trơ ở nhiệt độ thường'] },
    { g: 11, ch: 'Nitrogen & Hợp chất', t: 'Ammonia NH₃: Hình chóp tam giác & Tính bazơ', f: '\\text{NH}_3 + \\text{H}_2\\text{O} \\rightleftharpoons \\text{NH}_4^+ + \\text{OH}^-', m: 'ammonia_pyramid', l: ['Đỉnh là cặp electron tự do', '3 liên kết N-H'] },
    { g: 11, ch: 'Nitric acid', t: 'Axit Nitric HNO₃ và Mưa axit', f: '\\text{Fe} + 4\\text{HNO}_3 \\to \\text{Fe}(\\text{NO}_3)_3 + \\text{NO} \\uparrow + 2\\text{H}_2\\text{O}', m: 'nitric_acid_molecule', l: ['Tính oxi hóa cực mạnh', 'Gốc nitrat NO₃⁻ phẳng'] },
    { g: 11, ch: 'Sulfur & Acid', t: 'Axit Sunfuric H₂SO₄ đặc: Tính háo nước', f: '\\text{C}_{12}\\text{H}_{22}\\text{O}_{11} \\xrightarrow{H_2SO_4 \\text{ đ}} 12\\text{C} + 11\\text{H}_2\\text{O}', m: 'sulfuric_acid_structure', l: ['Than hóa đường đen', 'Tỏa nhiệt mãnh liệt'] },
    { g: 11, ch: 'Đại cương hữu cơ', t: 'Thuyết cấu tạo hóa học & Hiện tượng đồng phân', f: '\\text{Đồng phân cấu tạo: mạch cacbon, vị trí nhóm chức}', m: 'isomers_butane_isobutane', l: ['Mạch thẳng n-Butan', 'Mạch nhánh Isobutan'] },
    { g: 11, ch: 'Hydrocarbon', t: 'Alkane: Phản ứng thế Halogen theo cơ chế gốc', f: '\\text{CH}_4 + \\text{Cl}_2 \\xrightarrow{as} \\text{CH}_3\\text{Cl} + \\text{HCl}', m: 'alkane_substitution', l: ['Nguyên tử Cl thế vào H', 'Phân tử metyl clorua'] },
    { g: 11, ch: 'Hydrocarbon', t: 'Alkene: Phản ứng cộng Brom làm mất màu nước Brom', f: '\\text{CH}_2=\\text{CH}_2 + \\text{Br}_2 \\to \\text{CH}_2\\text{Br}-\\text{CH}_2\\text{Br}', m: 'bromine_addition_double_bond', l: ['Mất màu nâu đỏ của dung dịch Brom', 'Sản phẩm no 1,2-dibromoetan'] },
    { g: 11, ch: 'Hydrocarbon', t: 'Alkyne: Phản ứng cháy nhiệt lượng cao hàn cắt kim loại', f: '2\\text{C}_2\\text{H}_2 + 5\\text{O}_2 \\xrightarrow{t^\\circ} 4\\text{CO}_2 + 2\\text{H}_2\\text{O}', m: 'acetylene_triple_bond', l: ['Liên kết ba C≡C thẳng hàng', 'Ngọn lửa nhiệt độ 3000°C'] },
    { g: 11, ch: 'Arene', t: 'Benzen C₆H₆: Vòng thơm liên hợp lục giác đều', f: '\\text{Vòng Benzen 6 cạnh phẳng, góc liên kết } 120^\\circ', m: 'benzene_hexagonal_ring', l: ['Đám mây electron π liên hợp', '6 đỉnh nguyên tử C'] },
    { g: 11, ch: 'Dẫn xuất Halogen', t: 'Dẫn xuất Halogen và tầng ozon (CFC)', f: '\\text{R-X} + \\text{NaOH} \\xrightarrow{t^\\circ} \\text{R-OH} + \\text{NaX}', m: 'halogen_derivative_cfc', l: ['Phản ứng thủy phân kiềm', 'Gốc halogen phân tách'] },
    { g: 11, ch: 'Alcohol', t: 'Ancol: Liên kết hiđro liên phân tử của Ethanol', f: '\\text{R-OH} + \\text{Na} \\to \\text{R-ONa} + \\frac{1}{2}\\text{H}_2', m: 'ethanol_hydrogen_network', l: ['Sôi ở 78.3°C cao hơn alkane', 'Tan vô hạn trong nước'] },
    { g: 11, ch: 'Alcohol đa chức', t: 'Glycerol C₃H₅(OH)₃ hòa tan Cu(OH)₂ tạo dung dịch xanh lam', f: '2\\text{C}_3\\text{H}_5(\\text{OH})_3 + \\text{Cu}(\\text{OH})_2 \\to [\\text{Phức đồng}] + 2\\text{H}_2\\text{O}', m: 'glycerol_copper_complex', l: ['Dung dịch xanh lam thẫm đặc trưng', '3 nhóm -OH kề nhau'] },
    { g: 11, ch: 'Phenol', t: 'Phenol C₆H₅OH: Nhóm -OH đính trực tiếp vào vòng Benzen', f: '\\text{C}_6\\text{H}_5\\text{OH} + 3\\text{Br}_2 \\to \\text{C}_6\\text{H}_2\\text{Br}_3\\text{OH} \\downarrow (\\text{trắng}) + 3\\text{HBr}', m: 'phenol_molecule_3d', l: ['Vòng benzen hút e làm H phân cực', 'Kết tủa trắng với nước Brom'] },
    { g: 11, ch: 'Hợp chất Carbonyl', t: 'Andehit và phản ứng tráng bạc (Tollens)', f: '\\text{R-CHO} + 2[\\text{Ag}(\\text{NH}_3)_2]\\text{OH} \\to \\text{R-COONH}_4 + 2\\text{Ag} \\downarrow + 3\\text{NH}_3 + \\text{H}_2\\text{O}', m: 'silver_mirror_flask', l: ['Lớp gương bạc sáng bóng Ag', 'Nhóm carbonyl C=O'] },
    { g: 11, ch: 'Carboxylic acid', t: 'Axit Cacboxylic: Tính axit và điện li yếu', f: '\\text{R-COOH} \\rightleftharpoons \\text{R-COO}^- + \\text{H}^+', m: 'carboxylic_dimer', l: ['Cấu trúc dimer qua 2 cầu hydro', 'Làm quỳ tím hóa đỏ'] },
    { g: 11, ch: 'Hóa học xanh', t: 'Hóa học xanh và Phát triển bền vững', f: '\\text{Kinh tế nguyên tử, xúc tác sinh học, năng lượng tái tạo}', m: 'green_chemistry_leaf', l: ['Hạn chế rác thải hóa chất', 'Quy trình sản xuất xanh'] },

    // Lớp 12 (16 bài)
    { g: 12, ch: 'Ester & Lipid', t: 'Ester: Mùi thơm hoa quả & Phản ứng xà phòng hóa', f: '\\text{RCOOR\'} + \\text{NaOH} \\xrightarrow{t^\\circ} \\text{RCOONa} + \\text{R\'OH}', m: 'ester_molecule_fragrance', l: ['Isoamyl axetat mùi chuối chín', 'Liên kết este -COO-'] },
    { g: 12, ch: 'Ester & Lipid', t: 'Chất béo (Triglyceride) và Omega-3', f: '(\\text{RCOO})_3\\text{C}_3\\text{H}_5 + 3\\text{NaOH} \\to 3\\text{RCOONa} + \\text{C}_3\\text{H}_5(\\text{OH})_3', m: 'lipid_triglyceride_fork', l: ['Khung glycerol nối 3 đuôi axit béo', 'Xà phòng hóa tạo bánh xà phòng'] },
    { g: 12, ch: 'Carbohydrate', t: 'Glucose C₆H₁₂O₆: Dạng vòng và mạch hở', f: '\\text{Glucose} \\xrightarrow{\\text{men rượu}} 2\\text{C}_2\\text{H}_5\\text{OH} + 2\\text{CO}_2', m: 'glucose_ring_chair', l: ['Vòng 6 cạnh dạng ghế', 'Nhiều nhóm -OH kề nhau'] },
    { g: 12, ch: 'Carbohydrate', t: 'Saccharose và Maltose (Disaccharide)', f: '\\text{C}_{12}\\text{H}_{22}\\text{O}_{11} + \\text{H}_2\\text{O} \\xrightarrow{H^+, t^\\circ} \\text{Glucose} + \\text{Fructose}', m: 'sucrose_disaccharide_bridge', l: ['Cầu nối glycoside -O-', 'Gồm 1 gốc glucose + 1 fructose'] },
    { g: 12, ch: 'Carbohydrate', t: 'Tinh bột và Cellulose: Cấu trúc sợi polymer tự nhiên', f: '(\\text{C}_6\\text{H}_{10}\\text{O}_5)_n \\quad (\\text{Amylose xoắn lò xo, Cellulose mạch thẳng})', m: 'cellulose_microfibrils', l: ['Amylose làm xanh dung dịch Iot', 'Cellulose tạo sợi gỗ bền vững'] },
    { g: 12, ch: 'Amine', t: 'Amine: Phân loại bậc amine & Tính bazơ', f: '\\text{CH}_3\\text{NH}_2 + \\text{H}_2\\text{O} \\rightleftharpoons \\text{CH}_3\\text{NH}_3^+ + \\text{OH}^-', m: 'amine_lone_pair', l: ['Bậc 1, 2, 3 theo số gốc hiđrocacbon', 'Cặp electron tự do trên N'] },
    { g: 12, ch: 'Amino acid', t: 'Amino acid: Cấu trúc ion lưỡng cực', f: 'H_2\\text{N-R-COOH} \\rightleftharpoons H_3\\text{N}^+\\text{-R-COO}^-', m: 'amino_acid_zwitterion', l: ['Đầu amin bazơ (-NH₂)', 'Đầu carboxyl axit (-COOH)'] },
    { g: 12, ch: 'Peptide & Protein', t: 'Liên kết Peptide (-CO-NH-) và Cấu trúc Protein', f: '-\\text{CO}-\\text{NH}- \\quad (\\text{Cấu trúc bậc 1, 2 xoắn alpha, 3, 4})', m: 'protein_alpha_helix', l: ['Chuỗi xoắn alpha helix', 'Liên kết peptide bền vững'] },
    { g: 12, ch: 'Enzyme', t: 'Enzyme: Xúc tác sinh học siêu đặc hiệu', f: '\\text{Cơ chế ổ khóa và chìa khóa (Lock and Key)}', m: 'enzyme_active_site', l: ['Trung tâm hoạt động của enzyme', 'Cơ chất gắn vừa khít'] },
    { g: 12, ch: 'Polymer', t: 'Vật liệu Polymer: Cao su thiên nhiên và Cao su lưu hóa', f: 'n\\text{CH}_2=\\text{C}(\\text{CH}_3)-\\text{CH}=\\text{CH}_2 \\to (-\\text{CH}_2-\\text{C}(\\text{CH}_3)=\\text{CH}-\\text{CH}_2-)_n', m: 'vulcanized_rubber_bridges', l: ['Cầu nối disunfua -S-S-', 'Độ đàn hồi co giãn cao'] },
    { g: 12, ch: 'Pin điện hóa', t: 'Pin điện hóa Daniell (Zn - Cu): Cơ chế sinh dòng điện', f: '\\text{Zn} + \\text{Cu}^{2+} \\to \\text{Zn}^{2+} + \\text{Cu}, \\; E^\\circ_{pin} = E^\\circ_{catot} - E^\\circ_{anot} = 1.10 \\text{ V}', m: 'daniell_galvanic_cell', l: ['Cực âm Anot Zn tan ra', 'Cực dương Catot Cu bám vào'] },
    { g: 12, ch: 'Điện phân', t: 'Sự điện phân dung dịch CuSO₄ với điện cực trơ', f: '\\text{Anot (+): } 2\\text{H}_2\\text{O} \\to \\text{O}_2 + 4\\text{H}^+ + 4e, \\; \\text{Catot (-): } \\text{Cu}^{2+} + 2e \\to \\text{Cu}', m: 'electrolysis_copper_tank', l: ['Đồng đỏ bám ở Catot', 'Khí Oxi sủi bọt ở Anot'] },
    { g: 12, ch: 'Đại cương kim loại', t: 'Mạng tinh thể kim loại & Các electron tự do', f: '\\text{Ánh kim, dẫn điện, dẫn nhiệt, tính dẻo do electron tự do}', m: 'metal_lattice_free_electrons', l: ['Các cation kim loại', 'Biển electron tự do chuyển động'] },
    { g: 12, ch: 'Ăn mòn kim loại', t: 'Ăn mòn điện hóa học & Bảo vệ kim loại', f: '\\text{Ăn mòn khi có 2 kim loại khác nhau tiếp xúc trong chất điện li}', m: 'electrochemical_corrosion_iron', l: ['Giọt nước bám trên đinh sắt', 'Gỉ sắt Fe₂O₃·nH₂O'] },
    { g: 12, ch: 'Kim loại chuyển tiếp', t: 'Kim loại chuyển tiếp dãy thứ nhất & Màu sắc ion', f: '\\text{Phân lớp d chưa bão hòa tạo màu sắc phong phú: } \\text{Cu}^{2+} \\text{ lam, } \\text{Fe}^{3+} \\text{ vàng nâu}', m: 'transition_metal_colors', l: ['Dung dịch ion Cu²⁺ xanh ngọc', 'Ion Fe³⁺ màu vàng cam'] },
    { g: 12, ch: 'Phức chất', t: 'Hợp chất phối trí (Phức chất) của kim loại chuyển tiếp', f: '[\\text{Cu}(\\text{NH}_3)_4]^{2+}, \\; [\\text{Ag}(\\text{NH}_3)_2]^+', m: 'coordination_complex_octahedral', l: ['Ion trung tâm Cu²⁺', '4 phối tử NH₃ bao quanh'] }
  ];

  let cCount = 130;
  for (const c of chemDefs) {
    cCount++;
    result.push({
      id: `chem-${c.g}-${cCount.toString().padStart(2, '0')}`,
      subject: 'chemistry',
      grade: c.g as any,
      chapter: c.ch,
      lessonNumber: cCount,
      title: c.t,
      formula: c.f,
      modelType: c.m,
      labels: c.l,
      sliders: [{
        key: 'concentration',
        label: 'Nồng độ / Tham số',
        min: 0.1,
        max: 5,
        step: 0.1,
        defaultValue: 1,
        unit: 'M'
      }],
      quiz: [{
        question: `Phương trình hoặc bản chất tiêu biểu của "${c.t}" là gì?`,
        options: [c.f.split(',')[0], 'H2 + O2 -> H2O', 'NaCl -> Na + Cl', 'C + O2 -> CO2'],
        correctIndex: 0,
        explanation: `Công thức đặc trưng tương ứng là: ${c.f}`
      }],
      aiSampleProblem: `Cho mẫu chất trong bài "${c.t}". Xác định sản phẩm sinh ra và hiện tượng nhận biết quan sát được.`
    });
  }

  return result;
}

export const CURRICULUM_190_LESSONS: Lesson3D[] = generateAllLessons();

export const CURRICULUM_STATS = {
  total: CURRICULUM_190_LESSONS.length,
  mathCount: CURRICULUM_190_LESSONS.filter(l => l.subject === 'math').length,
  physicsCount: CURRICULUM_190_LESSONS.filter(l => l.subject === 'physics').length,
  chemistryCount: CURRICULUM_190_LESSONS.filter(l => l.subject === 'chemistry').length,
  grade9Count: CURRICULUM_190_LESSONS.filter(l => l.grade === 9).length,
  grade10Count: CURRICULUM_190_LESSONS.filter(l => l.grade === 10).length,
  grade11Count: CURRICULUM_190_LESSONS.filter(l => l.grade === 11).length,
  grade12Count: CURRICULUM_190_LESSONS.filter(l => l.grade === 12).length,
};
