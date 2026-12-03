export interface FormulaVariable {
  symbol: string;
  name: string;
  unit: string;
  color: string;
  description: string;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
}

export interface StepExplanation {
  step: number;
  title: string;
  description: string;
  highlightKey?: string;
  iconName?: string;
}

export interface FormulaItem {
  id: string;
  subject: 'math' | 'physics' | 'chemistry';
  category: string;
  name: string;
  symbolicFormula: string;
  latexLike: string;
  description: string;
  variables: FormulaVariable[];
  steps: StepExplanation[];
  realWorldExample: string;
  practiceTip: string;
}

export const FORMULAS_DATA: FormulaItem[] = [
  // MATH
  {
    id: 'math-rectangle-area',
    subject: 'math',
    category: 'Hình học',
    name: 'Diện tích Hình chữ nhật',
    symbolicFormula: 'S = a × b',
    latexLike: 'S = a \\times b',
    description: 'Diện tích của hình chữ nhật bằng tích của chiều dài nhân với chiều rộng, tương đương số lượng ô vuông đơn vị xếp kín bề mặt.',
    variables: [
      { symbol: 'a', name: 'Chiều dài', unit: 'cm (hoặc đơn vị ô)', color: '#38BDF8', description: 'Độ dài cạnh đáy hoặc số ô vuông theo hàng ngang', defaultValue: 5, min: 1, max: 10, step: 1 },
      { symbol: 'b', name: 'Chiều rộng', unit: 'cm (hoặc đơn vị ô)', color: '#F43F5E', description: 'Độ dài cạnh bên hoặc số ô vuông theo cột dọc', defaultValue: 3, min: 1, max: 8, step: 1 },
      { symbol: 'S', name: 'Diện tích', unit: 'cm² (tổng số ô)', color: '#10B981', description: 'Tổng diện tích không gian phẳng bao bởi hình', defaultValue: 15, min: 1, max: 80, step: 1 }
    ],
    steps: [
      { step: 1, title: 'Bước 1: Hiện công thức chuẩn', description: 'Công thức S = a × b xuất hiện dạng chữ 3D metallic nổi với viền sáng.', iconName: 'Layers' },
      { step: 2, title: 'Bước 2: Dựng lưới 3D', description: 'Hình chữ nhật 3D xuất hiện trên mặt phẳng không gian, tự động chia thành lưới ô vuông kích thước a × b.', iconName: 'Grid' },
      { step: 3, title: 'Bước 3: Chiếu chiều ngang và dọc', description: 'a = 5 ô theo hàng ngang, b = 3 hàng theo chiều dọc.', iconName: 'Maximize2' },
      { step: 4, title: 'Bước 4: Quét đếm ô lần lượt', description: 'Các ô sáng lên tuần tự 1, 2, 3... cho tới ô thứ 15 với âm thanh nhịp nhàng.', iconName: 'Sparkles' },
      { step: 5, title: 'Bước 5: Kết luận diện tích', description: 'Kết quả: S = 15 ô vuông phát sáng đồng loạt rực rỡ.', iconName: 'CheckCircle2' }
    ],
    realWorldExample: 'Tính diện tích sàn phòng học để lát gạch: phòng dài 5m, rộng 3m cần mua gạch phủ kín 15m² sàn.',
    practiceTip: 'Nếu nhân đôi chiều dài a và giữ nguyên b, diện tích S sẽ tăng gấp đôi!'
  },
  {
    id: 'math-cube-volume',
    subject: 'math',
    category: 'Hình học',
    name: 'Thể tích Khối lập phương',
    symbolicFormula: 'V = a³',
    latexLike: 'V = a^3',
    description: 'Khối lập phương có 6 mặt là các hình vuông bằng nhau, thể tích bằng lập phương của độ dài cạnh a.',
    variables: [
      { symbol: 'a', name: 'Độ dài cạnh', unit: 'cm', color: '#60A5FA', description: 'Chiều dài mỗi cạnh của khối lập phương', defaultValue: 3, min: 1, max: 8, step: 1 },
      { symbol: 'V', name: 'Thể tích', unit: 'cm³', color: '#FBBF24', description: 'Lượng không gian 3 chiều bên trong khối', defaultValue: 27, min: 1, max: 512, step: 1 }
    ],
    steps: [
      { step: 1, title: 'Bước 1: Quan sát khối 360°', description: 'Khối lập phương xoay 360° với các mặt phát sáng neon viền cyan.', iconName: 'Box' },
      { step: 2, title: 'Bước 2: Tách thành 3 chiều', description: 'Nhân 3 cạnh theo 3 trục không gian: Dài (x) × Rộng (y) × Cao (z).', iconName: 'Expand' },
      { step: 3, title: 'Bước 3: Chia khối đơn vị', description: 'Khối cạnh a = 3 chứa 3 × 3 × 3 = 27 khối lập phương nhỏ 1cm³.', iconName: 'Grid' },
      { step: 4, title: 'Bước 4: Tính kết quả', description: 'V = a³ = 3³ = 27 cm³.', iconName: 'Check' }
    ],
    realWorldExample: 'Bể cá hình lập phương cạnh 30cm chứa được V = 30³ = 27,000 cm³ = 27 lít nước.',
    practiceTip: 'Nếu cạnh tăng gấp 2 lần, thể tích tăng 2³ = 8 lần!'
  },
  {
    id: 'math-sphere-geometry',
    subject: 'math',
    category: 'Hình học',
    name: 'Hình cầu: Thể tích & Diện tích',
    symbolicFormula: 'V = 4/3 πr³  |  S = 4πr²',
    latexLike: 'V = \\frac{4}{3}\\pi r^3',
    description: 'Mọi điểm trên bề mặt hình cầu đều cách tâm một khoảng bằng bán kính r. Hình khối đối xứng hoàn hảo trong tự nhiên.',
    variables: [
      { symbol: 'r', name: 'Bán kính', unit: 'cm', color: '#F59E0B', description: 'Khoảng cách từ tâm đến bất kỳ điểm nào trên mặt cầu', defaultValue: 4, min: 1, max: 10, step: 0.5 },
      { symbol: 'S', name: 'Diện tích mặt', unit: 'cm²', color: '#10B981', description: 'Diện tích toàn bộ bề mặt cầu: 4πr²', defaultValue: 201.06, min: 12.57, max: 1256, step: 0.1 },
      { symbol: 'V', name: 'Thể tích', unit: 'cm³', color: '#8B5CF6', description: 'Dung tích chứa bên trong hình cầu: (4/3)πr³', defaultValue: 268.08, min: 4.19, max: 4188, step: 0.1 }
    ],
    steps: [
      { step: 1, title: 'Bước 1: Mặt cầu trong suốt', description: 'Hình cầu 3D với vỏ trong suốt kính phát sáng, hiện rõ tâm điểm đỏ.', iconName: 'Circle' },
      { step: 2, title: 'Bước 2: Vẽ bán kính r kẻ vàng', description: 'Tia laser màu vàng nối từ tâm đến vỏ cầu biểu diễn bán kính r.', iconName: 'Compass' },
      { step: 3, title: 'Bước 3: Tính diện tích mặt cầu', description: 'S = 4 × π × r² (bằng đúng 4 lần diện tích hình tròn xẻ đôi).', iconName: 'Layers' },
      { step: 4, title: 'Bước 4: Tính thể tích cầu', description: 'V = (4/3) × π × r³ thể hiện lượng không gian 3 chiều chiếm chỗ.', iconName: 'Activity' }
    ],
    realWorldExample: 'Trái Đất có bán kính xấp xỉ 6,371 km, nhờ công thức này các nhà thiên văn tính được thể tích hành tinh chúng ta.',
    practiceTip: 'Bán kính r luôn là tham số duy nhất quyết định mọi tính chất của hình cầu.'
  },
  {
    id: 'math-parabola-function',
    subject: 'math',
    category: 'Hàm số & Đồ thị',
    name: 'Đồ thị Parabol Bậc Hai',
    symbolicFormula: 'y = a × x²',
    latexLike: 'y = a \\cdot x^2',
    description: 'Hàm số bậc hai có đồ thị là đường cong parabol đối xứng qua trục tung Oy. Hệ số a quyết định độ mở và bề lõm của đồ thị.',
    variables: [
      { symbol: 'a', name: 'Hệ số a', unit: 'hệ số', color: '#EC4899', description: 'Độ cong parabol (a > 0: ngửa lên, a < 0: úp xuống)', defaultValue: 1, min: -3, max: 3, step: 0.25 },
      { symbol: 'x', name: 'Tọa độ x', unit: 'đơn vị', color: '#38BDF8', description: 'Biến số độc lập trên trục hoành Ox', defaultValue: 2, min: -5, max: 5, step: 0.5 },
      { symbol: 'y', name: 'Tọa độ y', unit: 'đơn vị', color: '#10B981', description: 'Giá trị hàm số trên trục tung Oy', defaultValue: 4, min: -75, max: 75, step: 0.5 }
    ],
    steps: [
      { step: 1, title: 'Bước 1: Trục tọa độ Oxy 3D nổi', description: 'Hệ trục tọa độ Oxy nổi trong không gian với các vạch chia đơn vị phát sáng.', iconName: 'Axes' },
      { step: 2, title: 'Bước 2: Nét bút lửa vẽ Parabol', description: 'Đường cong Parabol được vẽ động bằng tia lửa laser uốn lượn mượt mà.', iconName: 'Zap' },
      { step: 3, title: 'Bước 3: Điểm cực trị nhấp nháy', description: 'Đỉnh parabol (0,0) nhấp nháy ánh vàng đánh dấu điểm cực trị.', iconName: 'Target' },
      { step: 4, title: 'Bước 4: Biến thiên hệ số a', description: 'Kéo slider a: khi |a| lớn đường cong hẹp lại, khi a âm parabol lộn ngược xuống.', iconName: 'Sliders' }
    ],
    realWorldExample: 'Đèn pha ô tô, chảo thu sóng vệ tinh và cây cầu vòm dây võng đều ứng dụng hình dáng parabol để hội tụ sóng.',
    practiceTip: 'Đỉnh parabol luôn là điểm cực tiểu khi a > 0 và cực đại khi a < 0.'
  },
  {
    id: 'math-algebra-balance',
    subject: 'math',
    category: 'Đại số & Phương trình',
    name: 'Cân thăng bằng: Giải Phương trình',
    symbolicFormula: '2x + 3 = 7',
    latexLike: '2x + 3 = 7 \\implies x = 2',
    description: 'Nguyên lý cân đòn: Muốn giữ thăng bằng phương trình, mọi phép toán (cộng, trừ, nhân, chia) phải thực hiện đều cho cả hai vế.',
    variables: [
      { symbol: 'x', name: 'Ẩn số x (quả cầu xanh)', unit: 'quả', color: '#3B82F6', description: 'Mỗi quả x chứa giá trị bí mật cần tìm', defaultValue: 2, min: 1, max: 5, step: 1 },
      { symbol: 'c', name: 'Hằng số tự do (+3)', unit: 'quả đỏ', color: '#EF4444', description: 'Khối lượng tự do ban đầu ở vế trái', defaultValue: 3, min: 0, max: 6, step: 1 },
      { symbol: 'R', name: 'Vế phải (= 7)', unit: 'quả vàng', color: '#F59E0B', description: 'Tổng khối lượng ở đĩa cân bên phải', defaultValue: 7, min: 1, max: 15, step: 1 }
    ],
    steps: [
      { step: 1, title: 'Bước 1: Cân bằng ban đầu', description: 'Vế trái (2x + 3) thăng bằng với vế phải (7 quả cầu vàng). Cán cân nằm ngang.', iconName: 'Scale' },
      { step: 2, title: 'Bước 2: Bớt 3 quả cả hai bên', description: 'Lấy đi 3 quả đỏ bên trái và 3 quả vàng bên phải → Cân vẫn thăng bằng: 2x = 4.', iconName: 'MinusCircle' },
      { step: 3, title: 'Bước 3: Chia đôi số quả cầu', description: 'Chia đều cả 2 bên cho 2: 2 quả x tách đôi, vế phải còn 2 quả vàng.', iconName: 'Divide' },
      { step: 4, title: 'Bước 4: Tìm ra ẩn số', description: 'Kết luận x = 2! Quả cầu bí mật phát sáng báo hiệu lời giải chính xác.', iconName: 'CheckCircle' }
    ],
    realWorldExample: 'Cân tiểu ly của người thợ kim hoàn hoặc tính toán ngân sách thu - chi trong đời sống hàng ngày.',
    practiceTip: 'Quy tắc chuyển vế đổi dấu chính là hệ quả của việc thêm hoặc bớt cùng một lượng ở cả 2 đĩa cân.'
  },

  // PHYSICS
  {
    id: 'phys-harmonic-oscillation',
    subject: 'physics',
    category: 'Dao động cơ',
    name: 'Dao động điều hòa',
    symbolicFormula: 'x = Acos(ωt + φ)',
    latexLike: 'x = A \\cos(\\omega t + \\varphi)',
    description: 'Dao động điều hòa là dao động trong đó li độ của vật là một hàm cosin (hoặc sin) của thời gian. Nó chính là hình chiếu của chuyển động tròn đều lên một trục tọa độ nằm trong mặt phẳng quỹ đạo.',
    variables: [
      { symbol: 'x', name: 'Li độ (Vị trí so với VTCB)', unit: 'cm', color: '#FCD34D', description: 'Khoảng cách từ vị trí quả cầu đến vị trí cân bằng tại thời điểm t', defaultValue: 0.8, min: -1.0, max: 1.0, step: 0.05 },
      { symbol: 'A', name: 'Biên độ dao động (Cực đại)', unit: 'cm', color: '#EF4444', description: 'Li độ cực đại của vật, luôn luôn dương (A > 0)', defaultValue: 0.8, min: 0.2, max: 1.0, step: 0.05 },
      { symbol: 'ω', name: 'Tần số góc', unit: 'rad/s', color: '#67E8F9', description: 'Tốc độ quay của điểm chuyển động tròn đều: ω = 2π/T', defaultValue: 3.14, min: 1.0, max: 5.0, step: 0.1 },
      { symbol: 'φ', name: 'Pha ban đầu', unit: 'rad', color: '#A855F7', description: 'Góc pha tại thời điểm xuất phát t = 0', defaultValue: 0, min: -3.14, max: 3.14, step: 0.1 },
      { symbol: 'T', name: 'Chu kỳ dao động', unit: 'giây (s)', color: '#10B981', description: 'Khoảng thời gian vật thực hiện trọn vẹn 1 dao động: T = 2π/ω', defaultValue: 2.0, min: 0.5, max: 6.28, step: 0.1 }
    ],
    steps: [
      { step: 1, title: 'Bước 1: Công thức hiện ra (0-2s)', description: 'Công thức x = Acos(ωt + φ) xuất hiện dạng chữ 3D vàng kim. Ba mô hình tạm dừng để học sinh tập trung.', iconName: 'Layers' },
      { step: 2, title: 'Bước 2: Giải thích "x" (2-4s)', description: 'Chữ x phóng to: x là li độ (khoảng cách từ quả cầu đến VTCB). Mũi tên vàng nhấp nháy chỉ vị trí hiện thời.', iconName: 'Maximize2' },
      { step: 3, title: 'Bước 3: Giải thích "A" (4-6s)', description: 'Chữ A phóng to: A là biên độ dao động (li độ cực đại). Mũi tên đỏ từ VTCB đến biên sáng lên rực rỡ.', iconName: 'Target' },
      { step: 4, title: 'Bước 4: Giải thích "ω" (6-8s)', description: 'Chữ ω phóng to: ω là tần số góc, bằng tốc độ quay của điểm M trên vòng tròn lượng giác.', iconName: 'RotateCw' },
      { step: 5, title: 'Bước 5: Giải thích "φ" (8-10s)', description: 'Chữ φ phóng to: φ là pha ban đầu xác định vị trí của vật tại thời điểm ban đầu t = 0.', iconName: 'Clock' },
      { step: 6, title: 'Bước 6: Tổng kết mối liên hệ (10-12s)', description: 'Cả công thức sáng rực: Dao động điều hòa chính là hình chiếu thẳng đứng của chuyển động tròn đều!', iconName: 'CheckCircle2' }
    ],
    realWorldExample: 'Đồng hồ quả lắc cổ, xích đu trong công viên, pít-tông động cơ ô tô và dao động của dây đàn guitar khi được gảy.',
    practiceTip: 'Tại vị trí cân bằng (x = 0), vận tốc đạt cực đại (v_max = ωA). Tại hai biên (x = ±A), vận tốc bằng 0 và gia tốc cực đại (a_max = ω²A) hướng về VTCB.'
  },
  {
    id: 'phys-ohms-law',
    subject: 'physics',
    category: 'Điện học',
    name: 'Định luật Ôm trong mạch điện',
    symbolicFormula: 'I = U / R  (U = I × R)',
    latexLike: 'I = \\frac{U}{R}',
    description: 'Cường độ dòng điện chạy qua dây dẫn tỉ lệ thuận với hiệu điện thế giữa hai đầu dây và tỉ lệ nghịch với điện trở của dây.',
    variables: [
      { symbol: 'U', name: 'Hiệu điện thế (Đỏ)', unit: 'V (Volt)', color: '#EF4444', description: 'Áp lực đẩy dòng điện trong mạch', defaultValue: 12, min: 1, max: 24, step: 1 },
      { symbol: 'R', name: 'Điện trở (Vàng)', unit: 'Ω (Ohm)', color: '#F59E0B', description: 'Mức độ cản trở dòng điện của vật dẫn', defaultValue: 4, min: 1, max: 20, step: 1 },
      { symbol: 'I', name: 'Cường độ dòng điện (Xanh)', unit: 'A (Ampe)', color: '#10B981', description: 'Lượng điện tích chạy qua tiết diện dây dẫn trong 1 giây', defaultValue: 3, min: 0.1, max: 10, step: 0.1 }
    ],
    steps: [
      { step: 1, title: 'Bước 1: Hiện mạch điện 3D', description: 'Dây dẫn 3D phát sáng kết nối với nguồn điện và bóng đèn Vonfram.', iconName: 'Zap' },
      { step: 2, title: 'Bước 2: Dòng electron chạy', description: 'Các hạt electron màu vàng chuyển động có hướng dọc theo dây dẫn.', iconName: 'FastForward' },
      { step: 3, title: 'Bước 3: Tăng hiệu điện thế U', description: 'Tăng U → các electron tăng tốc, năng lượng tỏa nhiệt tăng làm bóng đèn sáng chói.', iconName: 'Sun' },
      { step: 4, title: 'Bước 4: Điều chỉnh điện trở R', description: 'Tăng R → dây dẫn cản trở các hạt, dòng I giảm, đèn mờ dần tương ứng.', iconName: 'Sliders' }
    ],
    realWorldExample: 'Bộ chiết áp (dimmer) điều chỉnh độ sáng đèn chùm trong nhà bạn hoạt động bằng cách thay đổi điện trở R.',
    practiceTip: 'I = U / R: Muốn tăng dòng điện, bạn có thể tăng nguồn U hoặc giảm bớt điện trở cản R.'
  },
  {
    id: 'phys-newton-second',
    subject: 'physics',
    category: 'Cơ học & Chuyển động',
    name: 'Định luật II Newton',
    symbolicFormula: 'F = m × a',
    latexLike: 'F = m \\cdot a',
    description: 'Gia tốc của một vật tỉ lệ thuận với lực tác dụng lên vật và tỉ lệ nghịch với khối lượng của vật. Hướng của gia tốc cùng hướng với lực tác dụng.',
    variables: [
      { symbol: 'F', name: 'Lực tác dụng (Tên lửa)', unit: 'N (Newton)', color: '#EF4444', description: 'Lực đẩy hoặc kéo tác động lên vật thể', defaultValue: 10, min: 1, max: 100, step: 1 },
      { symbol: 'm', name: 'Khối lượng (Quả tạ)', unit: 'kg', color: '#6366F1', description: 'Mức quán tính của vật', defaultValue: 5, min: 1, max: 20, step: 1 },
      { symbol: 'a', name: 'Gia tốc (Tốc độ tăng)', unit: 'm/s²', color: '#10B981', description: 'Tốc độ biến thiên vận tốc theo thời gian', defaultValue: 2, min: 0.5, max: 15, step: 0.5 }
    ],
    steps: [
      { step: 1, title: 'Bước 1: Hiện công thức neon', description: 'Màn hình tối lại, công thức F = m · a phát sáng neon đỏ rực.', iconName: 'Activity' },
      { step: 2, title: 'Bước 2: Ký hiệu F phóng to', description: 'Chữ F phóng to biến thành icon mũi tên lực đẩy phát sáng.', iconName: 'ArrowRight' },
      { step: 3, title: 'Bước 3: Ký hiệu m phóng to', description: 'Chữ m phóng to hiển thị quả tạ thép biểu diễn quán tính khối lượng.', iconName: 'Anchor' },
      { step: 4, title: 'Bước 4: Ký hiệu a phóng to', description: 'Chữ a phóng to hiện icon phi thuyền tên lửa đang tăng tốc.', iconName: 'Rocket' },
      { step: 5, title: 'Bước 5: Mô phỏng xe chạy', description: 'Xe đang đứng yên chịu lực đẩy F lăn bánh tăng tốc trên đường dốc.', iconName: 'Play' },
      { step: 6, title: 'Bước 6: Tính toán F = m · a', description: 'Real-time: Với m = 5kg, a = 2m/s² → Lực cần tác dụng F = 10 N.', iconName: 'Check' }
    ],
    realWorldExample: 'Đẩy một chiếc xe đẩy hàng ở siêu thị: khi xe trống (m nhỏ) chỉ cần đẩy nhẹ là chạy nhanh; khi chất đầy hàng (m lớn) phải dùng nhiều lực F hơn.',
    practiceTip: 'Cùng một lực F tác dụng, vật càng nặng thì gia tốc a đạt được càng nhỏ.'
  },
  {
    id: 'phys-magnetic-field',
    subject: 'physics',
    category: 'Từ trường',
    name: 'Từ trường & Nam châm chữ U',
    symbolicFormula: 'B ∝ 1 / d²',
    latexLike: '\\vec{B} \\propto \\frac{1}{d^2}',
    description: 'Không gian xung quanh nam châm tồn tại từ trường, tác dụng lực từ lên hạt sắt và dòng điện. Đường sức từ đi ra từ cực Bắc (N) và đi vào cực Nam (S).',
    variables: [
      { symbol: 'B', name: 'Cảm ứng từ', unit: 'Tesla (T)', color: '#10B981', description: 'Độ mạnh yếu của từ trường tại điểm khảo sát', defaultValue: 1.5, min: 0.1, max: 5.0, step: 0.1 },
      { symbol: 'd', name: 'Khoảng cách cực', unit: 'cm', color: '#38BDF8', description: 'Khoảng cách giữa hai nhánh cực nam châm', defaultValue: 3, min: 1, max: 8, step: 0.5 }
    ],
    steps: [
      { step: 1, title: 'Bước 1: Nam châm chữ U 3D', description: 'Nam châm mạ kim loại sáng bóng với cực Bắc (N) đỏ và cực Nam (S) xanh dương.', iconName: 'Compass' },
      { step: 2, title: 'Bước 2: Đường sức từ xanh lá', description: 'Các đường sức từ 3D uốn cong mềm mại tỏa ra từ cực N vòng qua cực S.', iconName: 'Activity' },
      { step: 3, title: 'Bước 3: Mạt sắt tự định hướng', description: 'Hàng trăm hạt mạt sắt 3D tự sắp xếp theo hình vòng cung đều đặn.', iconName: 'Grid' },
      { step: 4, title: 'Bước 4: Tương tác lực từ', description: 'Kéo khoảng cách nam châm: mật độ đường sức biến thiên dày đặc ở vùng gần.', iconName: 'Move' }
    ],
    realWorldExample: 'Động cơ điện, loa nghe nhạc và tàu đệm từ Maglev bay lơ lửng với tốc độ 600km/h đều nhờ lực từ.',
    practiceTip: 'Đường sức từ là các đường cong khép kín trong không gian, không bao giờ cắt nhau.'
  },
  {
    id: 'phys-wave-motion',
    subject: 'physics',
    category: 'Sóng cơ & Sóng điện từ',
    name: 'Phương trình truyền sóng',
    symbolicFormula: 'v = λ × f  (λ = v / f)',
    latexLike: 'v = \\lambda \\cdot f',
    description: 'Sóng là sự lan truyền dao động trong môi trường. Bước sóng λ là quãng đường sóng truyền đi trong một chu kỳ dao động T.',
    variables: [
      { symbol: 'λ', name: 'Bước sóng (Mũi tên đỏ)', unit: 'm', color: '#EF4444', description: 'Khoảng cách giữa hai đỉnh sóng liên tiếp', defaultValue: 2, min: 0.5, max: 5, step: 0.25 },
      { symbol: 'A', name: 'Biên độ sóng (Mũi tên vàng)', unit: 'cm', color: '#F59E0B', description: 'Độ cao cực đại của đỉnh sóng so với vị trí cân bằng', defaultValue: 1.2, min: 0.2, max: 3, step: 0.1 },
      { symbol: 'f', name: 'Tần số sóng', unit: 'Hz', color: '#38BDF8', description: 'Số dao động thực hiện được trong 1 giây', defaultValue: 1.5, min: 0.5, max: 5, step: 0.25 }
    ],
    steps: [
      { step: 1, title: 'Bước 1: Mặt nước 3D gợn sóng', description: 'Mặt phẳng nước dạng lưới 3D chuyển động dập dềnh lan tỏa từ nguồn dao động.', iconName: 'Waves' },
      { step: 2, title: 'Bước 2: Phao nhấp nhô theo chỗ', description: 'Quả bóng phao trên mặt nước dao động lên xuống tại chỗ mà không bị đẩy đi xa.', iconName: 'Disc' },
      { step: 3, title: 'Bước 3: Hiện mũi tên λ và A', description: 'Mũi tên đỏ đo bước sóng λ giữa 2 ngọn sóng, mũi tên vàng đo chiều cao biên độ A.', iconName: 'ArrowUp' },
      { step: 4, title: 'Bước 4: Thay đổi tần số', description: 'Kéo slider tần số f: sóng gối đầu dồn dập hơn, bước sóng co ngắn lại.', iconName: 'Sliders' }
    ],
    realWorldExample: 'Sóng biển vỗ bờ, âm thanh truyền qua không khí, sóng Wifi truyền internet đến điện thoại của bạn.',
    practiceTip: 'Các phần tử vật chất chỉ dao động tại chỗ xung quanh vị trí cân bằng, chỉ có pha dao động và năng lượng là truyền đi.'
  },

  // CHEMISTRY
  {
    id: 'chem-water-synthesis',
    subject: 'chemistry',
    category: 'Phản ứng hóa học',
    name: 'Phản ứng Tổng hợp Nước',
    symbolicFormula: '2H₂ + O₂ → 2H₂O + Q',
    latexLike: '2H_2 + O_2 \\longrightarrow 2H_2O',
    description: 'Phản ứng đốt cháy khí Hydro trong khí Oxy tạo thành nước, giải phóng lượng nhiệt lớn và làm phát sinh ngọn lửa xanh nhạt.',
    variables: [
      { symbol: 'H₂', name: 'Phân tử Hydro', unit: 'phân tử', color: '#93C5FD', description: '2 nguyên tử H liên kết đơn (quả cầu trắng)', defaultValue: 2, min: 1, max: 4, step: 1 },
      { symbol: 'O₂', name: 'Phân tử Oxy', unit: 'phân tử', color: '#F87171', description: '2 nguyên tử O liên kết đôi (quả cầu đỏ)', defaultValue: 1, min: 1, max: 3, step: 1 },
      { symbol: 'H₂O', name: 'Phân tử Nước tạo thành', unit: 'phân tử', color: '#34D399', description: 'Dạng chữ V với góc liên kết 104.5°', defaultValue: 2, min: 1, max: 4, step: 1 }
    ],
    steps: [
      { step: 1, title: 'Bước 1: Phương trình 3D metallic', description: 'Dòng phương trình phản ứng 2H₂ + O₂ → 2H₂O hiện ra với ánh kim loại phát sáng.', iconName: 'Code' },
      { step: 2, title: 'Bước 2: Vế trái phát sáng xanh dương', description: 'Vế chất tham gia sáng lên, tách biệt khỏi các chất sản phẩm.', iconName: 'Layers' },
      { step: 3, title: 'Bước 3: Hiện 2 phân tử H₂', description: 'Hai cặp phân tử Hydro màu trắng bóng kết nối bằng liên kết đơn.', iconName: 'Circle' },
      { step: 4, title: 'Bước 4: Hiện 1 phân tử O₂', description: 'Một phân tử Oxy gồm 2 quả cầu đỏ lớn kết nối bằng liên kết đôi.', iconName: 'CircleDot' },
      { step: 5, title: 'Bước 5: Kích hoạt mồi lửa & bẻ gãy', description: 'Tia lửa 3D lóe sáng: các liên kết cũ bị cắt đứt, nguyên tử tách rời tự do.', iconName: 'Zap' },
      { step: 6, title: 'Bước 6: Tái tổ hợp liên kết mới', description: 'Các nguyên tử H nhảy vào bao quanh nguyên tử O theo tỷ lệ 2 : 1.', iconName: 'RefreshCw' },
      { step: 7, title: 'Bước 7: Xuất hiện 2 phân tử H₂O', description: 'Tạo thành 2 phân tử H₂O hình chữ V với góc 104.5° phát sáng hoàn chỉnh.', iconName: 'Droplet' },
      { step: 8, title: 'Bước 8: Cân bằng số nguyên tử', description: 'Kiểm tra bảo toàn khối lượng: 4 nguyên tử H và 2 nguyên tử O ở cả hai vế.', iconName: 'CheckCheck' }
    ],
    realWorldExample: 'Động cơ tên lửa vũ trụ (như tầng đẩy tên lửa đẩy Falcon 9 hoặc SLS) đốt Hydro lỏng và Oxy lỏng làm nhiên liệu sạch thải ra hơi nước.',
    practiceTip: 'Trong phản ứng hóa học, liên kết giữa các nguyên tử bị thay đổi nhưng số lượng từng loại nguyên tử luôn được bảo toàn.'
  },
  {
    id: 'chem-bohr-atom',
    subject: 'chemistry',
    category: 'Nguyên tử & Phân tử',
    name: 'Mô hình Nguyên tử Bohr & H₂O',
    symbolicFormula: 'H₂O (Góc liên kết 104.5°)',
    latexLike: '\\angle H-O-H = 104.5^\\circ',
    description: 'Mô hình nguyên tử gồm hạt nhân mang điện dương ở tâm và các electron mang điện âm quay xung quanh theo các quỹ đạo tròn lượng tử xác định.',
    variables: [
      { symbol: 'p', name: 'Proton trong hạt nhân', unit: 'hạt', color: '#EF4444', description: 'Mang điện tích dương ở lõi nguyên tử', defaultValue: 8, min: 1, max: 12, step: 1 },
      { symbol: 'e', name: 'Electron trên lớp vỏ', unit: 'hạt', color: '#38BDF8', description: 'Mang điện tích âm chuyển động quanh quỹ đạo', defaultValue: 8, min: 1, max: 12, step: 1 },
      { symbol: 'θ', name: 'Góc liên kết H-O-H', unit: 'độ (°)', color: '#F59E0B', description: 'Góc nghiêng phân tử nước do lực đẩy cặp electron', defaultValue: 104.5, min: 90, max: 120, step: 0.5 }
    ],
    steps: [
      { step: 1, title: 'Bước 1: Hạt nhân trung tâm', description: 'Chùm hạt proton (đỏ) và neutron (xám) liên kết chặt chẽ ở trung tâm nguyên tử.', iconName: 'Sun' },
      { step: 2, title: 'Bước 2: Quỹ đạo electron phát sáng', description: 'Các vòng tròn quỹ đạo electron phát sáng neon cyan đồng tâm bao quanh.', iconName: 'Radio' },
      { step: 3, title: 'Bước 3: Phân tử H₂O liên kết', description: '2 quả cầu trắng (H) liên kết với 1 quả cầu đỏ (O) theo góc chuẩn xác 104.5°.', iconName: 'Share2' },
      { step: 4, title: 'Bước 4: Xoay 360° tương tác', description: 'Người dùng có thể xoay chuột 360° để quan sát liên kết cộng hóa trị phân cực.', iconName: 'RotateCw' }
    ],
    realWorldExample: 'Nhờ cấu trúc góc 104.5° và tính phân cực, nước có nhiệt dung cao và hòa tan được nhiều khoáng chất nuôi sống sự sống trên Trái Đất.',
    practiceTip: 'Electron chỉ tồn tại ở các mức năng lượng xác định (quỹ đạo dừng), khi nhảy mức sẽ phát xạ hoặc hấp thụ photon.'
  },
  {
    id: 'chem-states-matter',
    subject: 'chemistry',
    category: 'Trạng thái & Chuyển hóa',
    name: 'Ba trạng thái của vật chất',
    symbolicFormula: 'Rắn ⇌ Lỏng ⇌ Khí',
    latexLike: '\\text{Rắn} \\rightleftharpoons \\text{Lỏng} \\rightleftharpoons \\text{Khí}',
    description: 'Vật chất tồn tại ở 3 trạng thái cơ bản tuỳ thuộc vào nhiệt độ và áp suất: Rắn (các phân tử gắn chặt), Lỏng (trượt lên nhau) và Khí (bay tự do phân tán).',
    variables: [
      { symbol: 'T', name: 'Nhiệt độ', unit: '°C', color: '#EC4899', description: 'Mức năng lượng nhiệt động của hệ', defaultValue: 25, min: -20, max: 120, step: 5 }
    ],
    steps: [
      { step: 1, title: 'Bước 1: Trạng thái Rắn (< 0°C)', description: 'Nước đá với tinh thể lục giác 3D cố định, các phân tử dao động nhẹ tại chỗ.', iconName: 'Snowflake' },
      { step: 2, title: 'Bước 2: Nóng chảy sang Lỏng (0°C - 100°C)', description: 'Nhiệt độ tăng làm phá vỡ mạng tinh thể, các phân tử linh động trượt lên nhau.', iconName: 'Droplet' },
      { step: 3, title: 'Bước 3: Bay hơi sang Khí (≥ 100°C)', description: 'Các phân tử H₂O bứt phá hoàn toàn, bay lên không trung phân tán hỗn loạn.', iconName: 'CloudRain' },
      { step: 4, title: 'Bước 4: Chu trình tuần hoàn', description: 'Khí ngưng tụ thành lỏng, lỏng đông đặc thành rắn tạo thành vòng tuần hoàn tự nhiên.', iconName: 'RefreshCw' }
    ],
    realWorldExample: 'Vòng tuần hoàn của nước trong tự nhiên: mặt trời làm bay hơi nước biển tạo mây, mây ngưng tụ thành mưa rơi xuống sông suối.',
    practiceTip: 'Trong quá trình chuyển thể (như khi đang nóng chảy ở 0°C hoặc sôi ở 100°C), nhiệt độ của chất nguyên chất không đổi dù vẫn được cấp nhiệt.'
  }
];

export interface QuizQuestion {
  id: string;
  subject: 'math' | 'physics' | 'chemistry';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    subject: 'math',
    question: 'Một hình chữ nhật có chiều dài a = 6 cm và chiều rộng b = 4 cm. Diện tích S của hình chữ nhật bằng bao nhiêu?',
    options: ['10 cm²', '20 cm²', '24 cm²', '48 cm²'],
    correctIndex: 2,
    explanation: 'S = a × b = 6 × 4 = 24 cm².'
  },
  {
    id: 'q2',
    subject: 'math',
    question: 'Với hàm số bậc hai y = ax², đồ thị có bề lõm quay lên trên (hướng lên) khi nào?',
    options: ['Khi a < 0', 'Khi a > 0', 'Khi a = 0', 'Khi x > 0'],
    correctIndex: 1,
    explanation: 'Khi hệ số a > 0, parabol có bề lõm quay lên trên và đỉnh (0,0) là điểm cực tiểu.'
  },
  {
    id: 'q3',
    subject: 'physics',
    question: 'Theo định luật Ôm I = U / R, nếu giữ nguyên hiệu điện thế U và tăng điện trở R lên gấp đôi thì dòng điện I sẽ như thế nào?',
    options: ['Tăng gấp đôi', 'Giảm đi một nửa', 'Không thay đổi', 'Tăng gấp 4 lần'],
    correctIndex: 1,
    explanation: 'Cường độ dòng điện I tỉ lệ nghịch với điện trở R. Khi R tăng gấp đôi thì I giảm đi 2 lần.'
  },
  {
    id: 'q4',
    subject: 'physics',
    question: 'Một xe lăn có khối lượng m = 4 kg đang chịu lực đẩy F = 12 N. Gia tốc a của xe là bao nhiêu?',
    options: ['48 m/s²', '3 m/s²', '8 m/s²', '0.33 m/s²'],
    correctIndex: 1,
    explanation: 'Theo định luật II Newton: a = F / m = 12 / 4 = 3 m/s².'
  },
  {
    id: 'q5',
    subject: 'chemistry',
    question: 'Trong phân tử nước H₂O, góc liên kết giữa hai liên kết H-O xấp xỉ bao nhiêu độ?',
    options: ['90°', '104.5°', '120°', '180°'],
    correctIndex: 1,
    explanation: 'Do ảnh hưởng của 2 cặp electron không liên kết trên nguyên tử Oxy, góc liên kết H-O-H bị uốn cong còn 104.5°.'
  },
  {
    id: 'q6',
    subject: 'chemistry',
    question: 'Để đốt cháy hoàn toàn 4 phân tử khí H₂, cần bao nhiêu phân tử khí O₂ theo phương trình 2H₂ + O₂ → 2H₂O?',
    options: ['1 phân tử O₂', '2 phân tử O₂', '4 phân tử O₂', '8 phân tử O₂'],
    correctIndex: 1,
    explanation: 'Tỉ lệ phản ứng là 2H₂ : 1O₂. Do đó 4H₂ cần 4 / 2 = 2 phân tử O₂.'
  }
];

export const HARMONIC_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'hq1',
    subject: 'physics',
    question: 'Chu kỳ T của dao động điều hòa phụ thuộc vào gì?',
    options: ['Biên độ A', 'Tần số góc ω', 'Pha ban đầu φ', 'Cả 3 yếu tố'],
    correctIndex: 1,
    explanation: 'Chu kỳ T = 2π/ω chỉ phụ thuộc vào tần số góc ω của hệ (hoặc cấu tạo hệ như m, k, ℓ, g), hoàn toàn không phụ thuộc biên độ A hay pha ban đầu φ.'
  },
  {
    id: 'hq2',
    subject: 'physics',
    question: 'Trong dao động điều hòa, vận tốc đạt cực đại khi nào?',
    options: ['Khi ly độ x = A', 'Khi ly độ x = 0', 'Khi ly độ x = -A', 'Khi ly độ x = A/2'],
    correctIndex: 1,
    explanation: 'Tại vị trí cân bằng (x = 0), thế năng bằng 0 và động năng cực đại nên vận tốc đạt độ lớn cực đại: v_max = ωA.'
  },
  {
    id: 'hq3',
    subject: 'physics',
    question: 'Công thức liên hệ giữa T và ω là:',
    options: ['T = ω/2π', 'T = 2π/ω', 'T = π/ω', 'T = ωπ'],
    correctIndex: 1,
    explanation: 'Mối liên hệ chuẩn giữa chu kỳ T (thời gian hoàn thành 1 chu trình 2π rad) và tần số góc ω là T = 2π/ω.'
  },
  {
    id: 'hq4',
    subject: 'physics',
    question: 'Một vật dao động với phương trình x = 5cos(2πt) cm. Biên độ là:',
    options: ['2 cm', '5 cm', '10 cm', '2π cm'],
    correctIndex: 1,
    explanation: 'Trong phương trình x = Acos(ωt + φ), hệ số đứng trước hàm cos chính là biên độ A = 5 cm.'
  },
  {
    id: 'hq5',
    subject: 'physics',
    question: 'Đồ thị của dao động điều hòa theo thời gian là:',
    options: ['Đường thẳng', 'Đường parabol', 'Đường sin (cosin)', 'Đường hyperbol'],
    correctIndex: 2,
    explanation: 'Hàm số x = Acos(ωt + φ) có dạng biến thiên hình sin (hình sóng điều hòa) tuần hoàn đều đặn theo thời gian t.'
  }
];
