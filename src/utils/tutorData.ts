/**
 * Dedicated Tutor Knowledge Base & Problem Parser for EduVerse AI
 * Supports Grades 9-12 (Math, Physics, Chemistry)
 * Implements the 5-step interactive tutor workflow
 */

export interface TutorProblem {
  id: string;
  subject: 'math' | 'physics' | 'chemistry';
  subjectName: string;
  grade: string;
  topic: string;
  title: string;
  problemType: string;
  givenData: string[];
  findTarget: string;
  tutorIntro: string;
  latexFormula: string;
  steps: {
    stepNum: number;
    title: string;
    explanation: string;
    whyReason: string;
    calculation: string;
  }[];
  conclusion: string;
  memoryTips?: string[];
  simplerExplanation: {
    analogy: string;
    description: string;
  };
  commonMistakes: string[];
  similarProblem: {
    title: string;
    question: string;
    hints: string;
    solution: string;
  };
  followUps: {
    question: string;
    answer: string;
  }[];
  modelType: 'pyramid' | 'tetrahedron' | 'prism' | 'box' | 'harmonic' | 'parabola' | 'circuit' | 'water';
}

export const SAMPLE_TUTOR_PROBLEMS: {
  icon: string;
  label: string;
  gradeBadge: string;
  subject: 'math' | 'physics' | 'chemistry';
  prompt: string;
  problem: TutorProblem;
}[] = [
  {
    icon: '📐',
    label: 'Hình học KG: Chóp S.ABCD',
    gradeBadge: 'Toán 11',
    subject: 'math',
    prompt: 'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Gọi M là trung điểm SC. Tìm giao tuyến của (ABM) và (SBD).',
    problem: {
      id: 'geom_pyramid_s_abcd',
      subject: 'math',
      subjectName: 'Toán Học',
      grade: 'Lớp 11 — Hình Học Không Gian',
      topic: 'Giao tuyến của hai mặt phẳng',
      title: 'Hình Chóp S.ABCD — Giao Tuyến (ABM) và (SBD)',
      problemType: 'Tìm giao tuyến của hai mặt phẳng cắt nhau trong không gian',
      givenData: [
        'Hình chóp S.ABCD có đáy ABCD là hình bình hành tâm O (AC ∩ BD = {O})',
        'Điểm M là trung điểm của cạnh bên SC (SM = MC = SC/2)',
        'Mặt phẳng thứ nhất: (ABM) — chứa cạnh đáy AB và điểm M',
        'Mặt phẳng thứ hai: (SBD) — mặt phẳng đi qua đỉnh S và đường chéo BD',
      ],
      findTarget: 'Xác định đường thẳng giao tuyến d = (ABM) ∩ (SBD)',
      tutorIntro:
        'Bài này giống như bạn lấy một nhát cắt thẳng bằng kính xuyên qua mô hình kim tự tháp vậy! Để tìm vết cắt (giao tuyến) giữa 2 mặt phẳng, mẹo dễ nhất là đi tìm đúng 2 ĐIỂM CHUNG rồi nối chúng lại. Nhìn hình 3D bên cạnh để thấy ngay nhé!',
      latexFormula: '(ABM) \cap (SBD) = BI',
      steps: [
        {
          stepNum: 1,
          title: 'Điểm chung thứ nhất: Điểm B (Nhìn thấy ngay)',
          explanation:
            'Bạn quan sát tên gọi của hai mặt phẳng: (A B M) và (S B D). Cả hai mặt phẳng đều có chung chữ cái B! Điểm B rõ ràng thuộc cả (ABM) và (SBD).',
          whyReason:
            'TẠI SAO: Khi hai mặt phẳng cùng chứa sẵn một điểm của hình, ta lấy ngay điểm đó làm điểm chung đầu tiên mà không cần vẽ thêm bất kỳ đường phụ nào.',
          calculation: 'B ∈ (ABM) và B ∈ (SBD) ⟹ B là điểm chung thứ nhất.',
        },
        {
          stepNum: 2,
          title: 'Dựng điểm phụ O ở đáy để tạo mặt phẳng trung gian',
          explanation:
            'Trong mặt phẳng đáy (ABCD), hai đường chéo AC và BD cắt nhau tại tâm O. Vì O thuộc BD nên đường nối SO hoàn toàn nằm trọn trong mặt phẳng (SBD).',
          whyReason:
            'TẠI SAO: Hai đường thẳng muốn cắt nhau trong không gian thì BẮT BUỘC phải cùng nằm trong một mặt phẳng (đồng phẳng). Việc nối SO giúp ta đưa đường thẳng về cùng mặt phẳng (SAC) với đường AM.',
          calculation: 'Trong mp (ABCD): Gọi O = AC ∩ BD ⟹ SO ⊂ (SBD).',
        },
        {
          stepNum: 3,
          title: 'Điểm chung thứ hai: Giao điểm I của AM và SO',
          explanation:
            'Em nhìn vào tam giác (SAC) sẽ thấy cả hai đường AM và SO đều nằm chung trong mặt phẳng (SAC) và không song song, nghĩa là chúng chắc chắn cắt nhau tại một điểm I.',
          whyReason:
            'TẠI SAO: Điểm I nằm trên AM nên thuộc (ABM), đồng thời I nằm trên SO nên thuộc (SBD). Nghĩa là I chính là điểm chung thứ hai mà mình cần tìm!',
          calculation: 'Trong mp (SAC): Gọi I = AM ∩ SO ⟹ I ∈ (ABM) và I ∈ (SBD).',
        },
        {
          stepNum: 4,
          title: 'Kết luận giao tuyến BI',
          explanation:
            'Mình cần nối 2 điểm chung B và I vừa tìm được. Đoạn BI phát sáng trên hình 3D chính là giao tuyến của hai mặt phẳng!',
          whyReason:
            'TẠI SAO: Qua hai điểm phân biệt chỉ có duy nhất một đường thẳng, nghĩa là đường nối B và I gom hết mọi điểm chung của 2 mặt phẳng.',
          calculation: '(ABM) ∩ (SBD) = BI (với I = AM ∩ SO, O = AC ∩ BD).',
        },
      ],
      conclusion: '🎯 Kết luận: Giao tuyến là đường thẳng BI (với I = AM ∩ SO, O = AC ∩ BD).',
      memoryTips: [
        '1. Muốn tìm giao tuyến của 2 mặt phẳng → chỉ cần tìm đúng 2 điểm chung rồi nối lại.',
        '2. Điểm chung thứ nhất thường lộ sẵn ngay trong tên 2 mặt phẳng (chữ cái giống nhau).',
        '3. Muốn cho 2 đường cắt nhau để tìm điểm chung thứ hai → kiểm tra xem chúng có nằm chung một mặt phẳng không nhé!',
      ],
      simplerExplanation: {
        analogy: 'Lưỡi dao cắt bức tường chéo',
        description:
          'Bạn hãy tưởng tượng mặt phẳng (ABM) giống như một lưỡi dao mỏng cắt xéo từ đỉnh M xiên xuống mép sàn AB. Mặt phẳng (SBD) là một bức tường chéo ngăn đôi khối chóp. Lưỡi dao chạm vào bức tường ở sàn nhà tại góc B, và chém xuyên qua cây cột chống SO ở giữa phòng tại điểm I. Vết cắt nối từ B đến I chính là giao tuyến!',
      },
      commonMistakes: [
        'Lầm tưởng điểm M thuộc (SBD): M nằm trên cạnh SC, không nằm trong mặt phẳng (SBD) vì đỉnh C không thuộc (SBD).',
        'Cắt nhầm 2 đường chéo nhau không đồng phẳng: Ví dụ cho AM cắt BD là SAI HOÀN TOÀN vì AM bay lơ lửng bên trên còn BD nằm sát dưới mặt sàn đáy.',
        'Quên gọi tên mặt phẳng khi cho 2 đường cắt nhau: Đi thi luôn phải ghi rõ "Trong mặt phẳng (SAC), gọi I = AM ∩ SO".',
      ],
      similarProblem: {
        title: 'Bài tập tương tự tự luyện',
        question:
          'Cho hình chóp S.ABCD đáy ABCD là hình bình hành. Gọi N là trung điểm của cạnh SA. Tìm giao tuyến của mặt phẳng (NBC) và mặt phẳng (SAD).',
        hints:
          'Điểm chung thứ nhất là N. Điểm chung thứ hai: hãy quan sát hai đường thẳng BC và AD ở đáy (chúng song song với nhau). Khi hai mặt phẳng chứa 2 đường thẳng song song thì giao tuyến của chúng sẽ thế nào?',
        solution:
          'Giao tuyến là đường thẳng d đi qua điểm chung N và song song với cả AD và BC.',
      },
      followUps: [
        {
          question: 'Tại sao phải kẻ hai đường chéo AC và BD cắt nhau tại O?',
          answer:
            'Vì SO là đường thẳng thần kỳ: nó vừa thuộc mặt phẳng (SBD) lại vừa thuộc mặt phẳng (SAC). Nhờ có SO trong mp (SAC), đường thẳng AM mới có cơ hội cắt SO tại điểm I, tạo ra điểm chung thứ hai!',
        },
        {
          question: 'Điểm I nằm ở vị trí nào chính xác trên đoạn SO?',
          answer:
            'Trong tam giác SAC, SO là đường trung tuyến (vì O là trung điểm AC), AM cũng là đường trung tuyến (vì M là trung điểm SC). Hai đường trung tuyến cắt nhau tại I, nghĩa là điểm I chính là TRỌNG TÂM của tam giác SAC (nên SI = 2/3 SO và AI = 2/3 AM).',
        },
        {
          question: 'Nếu điểm M không phải là trung điểm mà SM/SC = 1/3 thì sao?',
          answer:
            'Cách làm hoàn toàn KHÔNG đổi một chút nào! Ta vẫn tìm 2 điểm chung là B và I (I = AM ∩ SO). Điểm I lúc này không còn là trọng tâm nữa mà ta sẽ tính tỉ số SI/SO bằng định lý Menelaus.',
        },
        {
          question: 'Làm sao để không bị vẽ nhầm 2 đường chéo nhau cắt nhau?',
          answer:
            'Quy tắc vàng: Trước khi viết "Gọi giao điểm của đường X và đường Y", bạn hãy tự hỏi: "Hai đường này cùng nằm trên bức tường (mặt phẳng) nào?". Nếu không chỉ ra được mặt phẳng chứa cả 2 đường, tuyệt đối không được cho chúng cắt nhau!',
        },
      ],
      modelType: 'pyramid',
    },
  },
  {
    icon: '🎯',
    label: 'Dao động điều hòa: Con lắc',
    gradeBadge: 'Vật Lý 12',
    subject: 'physics',
    prompt: 'Một con lắc lò xo dao động với A = 5cm, ω = 2π rad/s, φ = π/3 rad, viết phương trình dao động x(t) và tính vận tốc cực đại.',
    problem: {
      id: 'phys_harmonic_spring',
      subject: 'physics',
      subjectName: 'Vật Lý',
      grade: 'Lớp 12 — Cơ Học & Dao Động',
      topic: 'Dao động điều hòa của con lắc lò xo',
      title: 'Con Lắc Lò Xo — Phương Trình Li Độ x(t) & Vận Tốc Cực Đại',
      problemType: 'Xác định phương trình li độ và các đại lượng đặc trưng của dao động',
      givenData: [
        'Biên độ dao động: A = 5 cm = 0.05 m',
        'Tần số góc: ω = 2π rad/s (≈ 6.28 rad/s)',
        'Pha ban đầu: φ = π/3 rad (60°)',
        'Gốc tọa độ tại vị trí cân bằng, chiều dương hướng xuống',
      ],
      findTarget: 'Viết phương trình dao động x(t), tính chu kỳ T, tần số f và vận tốc cực đại v_max',
      tutorIntro:
        'Em thấy đấy, dao động giống như khi mình đẩy nhẹ chiếc xích đu — mọi thứ lặp đi lặp lại đều đặn qua điểm chính giữa. Cùng xem quả cầu lò xo nhún trên mô hình 3D nhé!',
      latexFormula: 'x(t) = 5\cos(2\pi t + \frac{\pi}{3})\text{ (cm)}',
      steps: [
        {
          stepNum: 1,
          title: 'Tính chu kỳ T và tần số dao động f',
          explanation:
            'Mình cần tìm chu kỳ T (thời gian quả cầu nhún lên xuống hết 1 vòng) và tần số f (số lần nhún trong mỗi 1 giây).',
          whyReason:
            'TẠI SAO: Tần số góc ω = 2π rad/s nghĩa là mỗi giây pha quay được đúng 2π radian (1 vòng tròn), nên chu kỳ T = 2π / ω.',
          calculation: 'T = 2π / ω = 2π / (2π) = 1.0 giây | f = 1 / T = 1.0 Hz.',
        },
        {
          stepNum: 2,
          title: 'Thiết lập phương trình dao động x(t)',
          explanation:
            'Phương trình chuẩn có dạng: x(t) = A · cos(ωt + φ). Mình chỉ cần thay các số liệu đề bài đã cho sẵn vào đúng vị trí.',
          whyReason:
            'TẠI SAO: Hàm cosin giữ cho li độ x luôn dao động êm ái trong khoảng [-A, +A] mà không bao giờ văng ra ngoài.',
          calculation: 'x(t) = 5 · cos(2πt + π/3) (cm) với t tính bằng giây.',
        },
        {
          stepNum: 3,
          title: 'Tính vận tốc cực đại khi qua Vị Trí Cân Bằng',
          explanation:
            'Khi quả cầu đi qua chính giữa (vị trí cân bằng x = 0), lò xo không bị dãn hay nén nữa nên toàn bộ năng lượng chuyển thành tốc độ chạy nhanh nhất.',
          whyReason:
            'TẠI SAO: Đạo hàm vận tốc v(t) = x\'(t) = -ωA·sin(ωt + φ), độ lớn đạt cực đại đúng lúc |sin| = 1.',
          calculation: 'v_max = ω · A = 2π × 5 = 10π ≈ 31.42 cm/s (0.314 m/s).',
        },
      ],
      conclusion: 'KẾT QUẢ: x(t) = 5cos(2πt + π/3) cm; T = 1.0s; v_max = 10π ≈ 31.42 cm/s.',
      simplerExplanation: {
        analogy: 'Đứa trẻ ngồi xích đu',
        description:
          'Giống như một đứa trẻ chơi xích đu: Khi ở điểm cao nhất hoặc thấp nhất (biên A = 5cm), xích đu khựng lại trong tích tắc (vận tốc bằng 0). Khi vút qua điểm chính giữa sát mặt đất (vị trí cân bằng), xích đu bay nhanh nhất với vận tốc cực đại 31.4 cm/s!',
      },
      memoryTips: [
        '• Giữa êm — Biên dừng: qua chính giữa vận tốc lớn nhất (ωA), ra 2 biên vận tốc bằng 0.',
        '• Chu kỳ là 1 nhịp tròn (giây), tần số là số nhịp trong 1 giây: T và f luôn nghịch đảo nhau.',
      ],
      commonMistakes: [
        'Quên đổi đơn vị giữa cm và m khi tính động năng, thế năng hoặc lực kéo về.',
        'Nhầm lẫn giữa chu kỳ T (tính bằng giây) và tần số f (tính bằng Hz).',
        'Xác định sai dấu của pha ban đầu φ: Nếu vật đi theo chiều âm thì vận tốc âm ⟹ pha ban đầu φ > 0.',
      ],
      similarProblem: {
        title: 'Bài tập tương tự tự luyện',
        question:
          'Một vật dao động điều hòa với biên độ A = 8cm, chu kỳ T = 2s. Tại thời điểm ban đầu t = 0 vật qua VTCB theo chiều dương. Viết phương trình dao động.',
        hints: 'Tính ω = 2π/T = π rad/s. Vật qua VTCB x = 0 theo chiều dương (v > 0) nên pha ban đầu φ = -π/2.',
        solution: 'x(t) = 8 cos(πt - π/2) cm.',
      },
      followUps: [
        {
          question: 'Pha ban đầu φ = π/3 nói lên điều gì về lúc t = 0?',
          answer:
            'Tại thời điểm bắt đầu bấm giờ (t = 0), li độ của vật là x(0) = 5·cos(π/3) = 2.5 cm (đang ở nửa biên dương) và đang chuyển động theo chiều âm về phía vị trí cân bằng vì sin(π/3) > 0.',
        },
        {
          question: 'Gia tốc cực đại của vật là bao nhiêu?',
          answer:
            'Gia tốc cực đại đạt được tại hai vị trí biên: a_max = ω² · A = (2π)² × 5 = 20π² ≈ 197.4 cm/s² ≈ 1.97 m/s².',
        },
      ],
      modelType: 'harmonic',
    },
  },
  {
    icon: '📈',
    label: 'Hàm số bậc hai: Parabol',
    gradeBadge: 'Toán 10',
    subject: 'math',
    prompt: 'Khảo sát và vẽ đồ thị hàm số bậc 2 parabol y = 2x², tìm tọa độ đỉnh I và trục đối xứng.',
    problem: {
      id: 'math_parabola_quadratic',
      subject: 'math',
      subjectName: 'Toán Học',
      grade: 'Lớp 10 — Đại Số & Hàm Số',
      topic: 'Khảo sát hàm số bậc hai parabol y = ax²',
      title: 'Đồ Thị Hàm Số Bậc Hai Parabol y = 2x²',
      problemType: 'Khảo sát sự biến thiên và vẽ đồ thị parabol y = ax²',
      givenData: [
        'Hàm số bậc hai dạng chính tắc y = ax² với hệ số a = 2',
        'Tập xác định: D = ℝ',
        'Hệ số b = 0, c = 0',
      ],
      findTarget: 'Tìm tọa độ đỉnh I, phương trình trục đối xứng, lập bảng biến thiên và vẽ đồ thị 3D',
      tutorIntro:
        'Em thấy đấy, đồ thị parabol xuất hiện khắp nơi quanh mình — từ cổng vòm, dây cáp cầu treo đến tia nước phun lên. Cùng mình khám phá mô hình 3D của nó nhé!',
      latexFormula: 'y = 2x^2   (\text{Đỉnh } I(0, 0), \text{ Trục } x = 0)',
      steps: [
        {
          stepNum: 1,
          title: 'Xác định hệ số a và bề lõm của Parabol',
          explanation:
            'Ở đây hệ số a = 2 > 0. Nghĩa là hai cánh parabol sẽ ngửa lên trên (bề lõm hướng lên), còn đáy thấp nhất chính là đỉnh I.',
          whyReason:
            'TẠI SAO: Khi bình phương x², kết quả luôn không âm; nhân thêm số dương 2 làm cho y luôn từ 0 trở lên.',
          calculation: 'a = 2 > 0 ⟹ Bề lõm quay lên trên, y ≥ 0 với mọi x.',
        },
        {
          stepNum: 2,
          title: 'Tọa độ đỉnh I và trục đối xứng',
          explanation:
            'Đỉnh của parabol dạng y = ax² luôn nằm ngay tại gốc tọa độ O(0, 0). Đường thẳng đứng x = 0 (trục Oy) là trục đối xứng.',
          whyReason:
            'TẠI SAO: Với hai giá trị x đối nhau như x = 1 và x = -1, giá trị y đều bằng 2 — nghĩa là trục tung giống như chiếc gương soi đôi.',
          calculation: 'Tọa độ đỉnh: I(0, 0) | Trục đối xứng: x = 0 (trục Oy).',
        },
        {
          stepNum: 3,
          title: 'Lập bảng điểm đặc biệt để vẽ đồ thị chính xác',
          explanation:
            'Mình cần chọn các giá trị x đối xứng qua tâm: x = -2, -1, 0, 1, 2 rồi tính giá trị y tương ứng.',
          whyReason:
            'TẠI SAO: Chọn các điểm đối xứng giúp em uốn nét vẽ hai bên đều đặn, không bị lệch tay.',
          calculation: '(-2; 8), (-1; 2), (0; 0), (1; 2), (2; 8).',
        },
      ],
      conclusion: 'KẾT QUẢ: Parabol có đỉnh I(0, 0), nhận Oy làm trục đối xứng, bề lõm quay lên trên.',
      simplerExplanation: {
        analogy: 'Chiếc bát ăn cơm đặt trên bàn',
        description:
          'Giống như một chiếc bát đặt ngửa trên bàn: Đáy bát chạm bàn tại gốc tọa độ (0, 0) là điểm thấp nhất. Thành bát uốn cong đều đặn vút lên hai bên, càng lên cao càng mở rộng.',
      },
      memoryTips: [
        '• Dương cười — Âm mếu: hệ số a > 0 thì bề lõm hướng lên (miệng cười), a < 0 thì úp xuống.',
        '• Luôn lấy 5 điểm đối xứng qua trục để nét cong parabol hai bên cân đối.',
      ],
      commonMistakes: [
        'Vẽ đỉnh parabol nhọn hoắt như chữ V (đỉnh parabol phải uốn cong tròn mượt tại điểm I).',
        'Nhầm lẫn chiều quay của bề lõm: a > 0 bề lõm quay lên, a < 0 bề lõm úp xuống.',
      ],
      similarProblem: {
        title: 'Bài tập tương tự tự luyện',
        question: 'Khảo sát và tìm giá trị lớn nhất của hàm số y = -3x².',
        hints: 'Hệ số a = -3 < 0 nên bề lõm úp xuống dưới, đỉnh I(0, 0) là điểm cao nhất.',
        solution: 'Đỉnh I(0, 0), trục đối xứng x = 0. Giá trị lớn nhất y_max = 0 tại x = 0.',
      },
      followUps: [
        {
          question: 'Hệ số a = 2 làm cho parabol béo hơn hay gầy hơn so với y = x²?',
          answer:
            'Hệ số a càng lớn (a = 2 > 1) thì giá trị y tăng vọt nhanh hơn, khiến hai nhánh parabol ôm sát vào trục tung hơn, tức là parabol "gầy hơn" và dốc hơn so với y = x²!',
        },
      ],
      modelType: 'parabola',
    },
  },
  {
    icon: '⚡',
    label: 'Mạch điện: Định luật Ôm',
    gradeBadge: 'Vật Lý 9-11',
    subject: 'physics',
    prompt: 'Cho đoạn mạch điện trở R = 6 ohm, hiệu điện thế U = 24V. Tính cường độ dòng điện I và công suất tỏa nhiệt P.',
    problem: {
      id: 'phys_circuit_ohms_law',
      subject: 'physics',
      subjectName: 'Vật Lý',
      grade: 'Lớp 9 & 11 — Điện Học',
      topic: 'Định luật Ôm cho đoạn mạch thuần điện trở',
      title: 'Đoạn Mạch Thuần Điện Trở — Định Luật Ôm & Công Suất Nhiệt',
      problemType: 'Tính cường độ dòng điện I và công suất tiêu thụ P của đoạn mạch',
      givenData: [
        'Điện trở của đoạn mạch: R = 6 Ω',
        'Hiệu điện thế đặt vào hai đầu mạch: U = 24 V',
        'Mạch điện thuần điện trở một chiều (DC)',
      ],
      findTarget: 'Tính cường độ dòng điện I chạy trong mạch và công suất tỏa nhiệt P trên điện trở R',
      tutorIntro:
        'Em thấy mạch điện thật ra rất gần gũi: hiệu điện thế U là lực đẩy, điện trở R là lực cản, còn dòng điện I là dòng hạt electron chạy qua mạch. Cùng mình tính từng bước nhé!',
      latexFormula: 'I = \frac{U}{R} = \frac{24}{6} = 4\text{ A},   P = U \cdot I = 96\text{ W}',
      steps: [
        {
          stepNum: 1,
          title: 'Áp dụng định luật Ôm tính cường độ dòng điện I',
          explanation:
            'Mình cần tính dòng điện I chạy qua vật dẫn bằng cách lấy hiệu điện thế U chia cho điện trở R.',
          whyReason:
            'TẠI SAO: Điện áp đẩy càng mạnh thì dòng chảy càng lớn; ngược lại điện trở cản càng nhiều thì dòng chảy càng nhỏ.',
          calculation: 'I = U / R = 24 / 6 = 4.0 Ampe (A).',
        },
        {
          stepNum: 2,
          title: 'Tính công suất tỏa nhiệt Joule-Lenz',
          explanation:
            'Điện năng đi qua điện trở R bị giữ lại và biến thành hơi nóng; công suất P cho biết mỗi giây mạch tỏa ra bao nhiêu năng lượng.',
          whyReason:
            'TẠI SAO: Công suất là tích của lực đẩy điện áp và lưu lượng dòng điện: P = U · I = I² · R.',
          calculation: 'P = U × I = 24 × 4 = 96 Watt (W).',
        },
      ],
      conclusion: 'KẾT QUẢ: Cường độ dòng điện I = 4.0 A; Công suất tỏa nhiệt P = 96 W.',
      simplerExplanation: {
        analogy: 'Dòng nước chảy qua ống bị bóp hẹp',
        description:
          'Giống như nước chảy trong đường ống: Điện áp U = 24V là máy bơm đẩy nước, còn điện trở R = 6Ω là khúc ống bị bóp hẹp. Máy bơm 24V ép nước chảy qua khúc hẹp với lưu lượng 4 lít/giây (4A) và làm nóng ống với công suất 96W!',
      },
      memoryTips: [
        '• Mẹo tam giác Ôm: che chữ muốn tìm trong U = I · R (muốn tìm I lấy U chia R).',
        '• Nhớ đơn vị chuẩn: U là Vôn (V), R là Ôm (Ω), I là Ampe (A), P là Oát (W).',
      ],
      commonMistakes: [
        'Nhầm lẫn giữa công suất P (Watt) và điện năng tiêu thụ A (Joule, phải nhân thêm thời gian t giây).',
        'Quên đổi đơn vị nếu đề bài cho kΩ hoặc mA (phải quy về Ω và A chuẩn).',
      ],
      similarProblem: {
        title: 'Bài tập tương tự tự luyện',
        question: 'Một ấm đun nước 220V có điện trở 48.4 Ω. Tính dòng điện qua ấm và công suất của ấm.',
        hints: 'I = U / R và P = U · I.',
        solution: 'I = 220 / 48.4 = 4.55 A; P = 220 × 4.55 = 1000 W (1 kW).',
      },
      followUps: [
        {
          question: 'Nếu tăng điện trở R lên gấp đôi (12Ω) thì dòng điện I sẽ ra sao?',
          answer:
            'Vì I = U / R tỉ lệ nghịch với R, nếu giữ nguyên U = 24V mà tăng R lên 12Ω thì dòng điện I sẽ giảm đúng một nửa còn 2A!',
        },
      ],
      modelType: 'circuit',
    },
  },
  {
    icon: '🧪',
    label: 'Hóa học: Phản ứng tổng hợp nước',
    gradeBadge: 'Hóa Học 9-10',
    subject: 'chemistry',
    prompt: 'Phương trình phản ứng tổng hợp nước từ 2 phân tử khí Hydro H2 và 1 phân tử Oxy O2, tính tỉ lệ thể tích phản ứng.',
    problem: {
      id: 'chem_water_synthesis',
      subject: 'chemistry',
      subjectName: 'Hóa Học',
      grade: 'Lớp 9 & 10 — Hóa Học Vô Cơ',
      topic: 'Phản ứng tổng hợp phân tử nước & hình học phân tử',
      title: 'Phản Ứng Tổng Hợp Nước: 2H₂ + O₂ ⟶ 2H₂O',
      problemType: 'Cân bằng phương trình hóa học và khảo sát cấu trúc phân tử 3D',
      givenData: [
        'Chất phản ứng: Khí Hydro (H₂) và Khí Oxy (O₂)',
        'Điều kiện: Nhiệt độ cao (đốt cháy bằng tia lửa điện)',
        'Sản phẩm: Hơi nước / Nước lỏng (H₂O)',
      ],
      findTarget: 'Lập phương trình hóa học cân bằng, tính tỉ lệ thể tích khí và mô hình hóa góc liên kết phân tử H₂O',
      tutorIntro:
        'Em thấy phản ứng cháy giữa Hydro và Oxy sinh ra nước tỏa nhiệt cực mạnh — chính là nhiên liệu đẩy tên lửa bay vào vũ trụ đấy. Cùng mình xem mô hình 3D phân tử nước nhé!',
      latexFormula: '2H_2 + O_2 --> 2H_2O   (goc HOH ~ 104.5^°)',
      steps: [
        {
          stepNum: 1,
          title: 'Cân bằng phương trình phản ứng hóa học',
          explanation:
            'Mình cần đếm số nguyên tử H và O ở hai vế trước và sau phản ứng sao cho bằng khít nhau.',
          whyReason:
            'TẠI SAO: Một phân tử O₂ có sẵn 2 nguyên tử Oxy, nghĩa là mình ghép được 2 phân tử H₂O, kéo theo cần 4 nguyên tử Hydro (tức là 2 phân tử H₂).',
          calculation: '2H₂ (khí) + O₂ (khí) ⟶ 2H₂O (hơi) + Q (tỏa nhiệt).',
        },
        {
          stepNum: 2,
          title: 'Tỉ lệ thể tích các chất khí tham gia',
          explanation:
            'Ở cùng nhiệt độ và áp suất, tỉ lệ thể tích các chất khí chính là tỉ lệ các hệ số đứng trước công thức.',
          whyReason:
            'TẠI SAO: Trong cùng điều kiện, 1 mol khí nào cũng chiếm một khoảng thể tích bằng nhau nên chỉ cần nhìn thẳng vào hệ số cân bằng.',
          calculation: 'V(H₂) : V(O₂) : V(H₂O) = 2 : 1 : 2.',
        },
        {
          stepNum: 3,
          title: 'Cấu trúc hình học 3D gấp khúc của phân tử nước',
          explanation:
            'Nguyên tử Oxy nằm ở giữa nối với 2 nguyên tử Hydro, nhưng hai nhánh không duỗi thẳng hàng mà hơi gập xuống thành chữ V.',
          whyReason:
            'TẠI SAO: Oxy còn dư 2 cặp electron tự do ở phía trên đẩy mạnh xuống, ép góc liên kết H-O-H khép lại còn 104.5°.',
          calculation: 'Góc liên kết H-O-H = 104.5° ⟹ Phân tử nước gấp khúc và phân cực.',
        },
      ],
      conclusion: 'KẾT QUẢ: Tỉ lệ phản ứng 2H₂ : 1O₂ tạo thành 2H₂O; phân tử nước gấp khúc góc 104.5°.',
      simplerExplanation: {
        analogy: 'Lắp ráp mô hình lego xe',
        description:
          'Giống như lắp ráp đồ chơi lego: Cứ 2 cặp bánh xe đôi (2 phân tử H₂) ghép với 1 khung thân xe (1 phân tử O₂) thì mình lắp được đúng 2 chiếc xe hoàn chỉnh (2 phân tử H₂O), không thừa không thiếu mảnh ghép nào!',
      },
      memoryTips: [
        '• Cân bằng phương trình trước — đọc tỉ lệ thể tích khí ngay theo hệ số vừa cân bằng.',
        '• Hình dáng chữ V góc 104.5° giúp phân tử nước phân cực mạnh, hòa tan được nhiều chất.',
      ],
      commonMistakes: [
        'Viết công thức nước thành H2O2 (đó là nước oxy già độc hại, không phải nước uống).',
        'Quên ghi hệ số 2 trước H2O làm phương trình không bảo toàn nguyên tử Oxy.',
      ],
      similarProblem: {
        title: 'Bài tập tương tự tự luyện',
        question: 'Cân bằng phản ứng tổng hợp amoniac: N2 + H2 ⟶ NH3 và cho biết tỉ lệ thể tích.',
        hints: 'Vế trái có 2 N, vế phải có 1 N nên nhân 2 vào NH3. Khi đó có 6 H nên nhân 3 vào H2.',
        solution: 'N₂ + 3H₂ ⟶ 2NH₃ (tỉ lệ thể tích 1 : 3 : 2).',
      },
      followUps: [
        {
          question: 'Vì sao phân tử nước lại gấp khúc mà không thẳng hàng?',
          answer:
            'Vì nguyên tử Oxy có 4 obitan lai hóa sp³: 2 obitan tạo liên kết cộng hóa trị với 2 Hidro, còn lại 2 obitan chứa 2 cặp electron tự do. Hai cặp electron này tạo lực đẩy điện tích âm rất mạnh, bẻ cong liên kết H-O-H thành góc 104.5°!',
        },
      ],
      modelType: 'water',
    },
  },
];

const tutorCache = new Map<string, TutorProblem>();

export function parseToTutorProblem(inputText: string): TutorProblem {
  const text = inputText.toLowerCase().trim();
  const cached = tutorCache.get(text);
  if (cached) return cached;

  let res: TutorProblem;

  if (text.includes('hình hộp') || text.includes('lập phương') || text.includes('hộp chữ nhật')) {
    const base = SAMPLE_TUTOR_PROBLEMS[0].problem;
    res = {
      ...base,
      id: 'geom_box_3d',
      title: 'Hình Hộp ABCD.A\'B\'C\'D\' — Tìm Giao Tuyến & Thiết Diện',
      problemType: 'Hình hộp (8 đỉnh, 12 cạnh, các mặt đối song song bằng nhau)',
      tutorIntro:
        'Bài này giống như bạn nhìn vào một chiếc hộp quà bằng kính trong suốt! Các cặp mặt đối diện của hình hộp luôn song song với nhau nên vết cắt (giao tuyến) trên 2 mặt đối sẽ song song y hệt nhau.',
      modelType: 'box',
    };
  } else if (text.includes('lăng trụ')) {
    const base = SAMPLE_TUTOR_PROBLEMS[0].problem;
    res = {
      ...base,
      id: 'geom_prism_3d',
      title: 'Hình Lăng Trụ ABC.A\'B\'C\' — Giao Tuyến Song Song Đáy',
      problemType: 'Hình lăng trụ có 2 đáy song song bằng nhau và các cạnh bên song song',
      tutorIntro:
        'Hãy tưởng tượng hình lăng trụ như một thanh kẹo hình tam giác dài thẳng tắp 2 đầu! Khi cắt qua các cạnh bên, ta chỉ cần nhớ các cạnh bên song song để tìm điểm chung rất nhanh.',
      modelType: 'prism',
    };
  } else if (text.includes('tứ diện')) {
    const base = SAMPLE_TUTOR_PROBLEMS[0].problem;
    res = {
      ...base,
      id: 'geom_tetra_3d',
      title: 'Tứ Diện ABCD — Cắt Thiết Diện & Giao Tuyến',
      problemType: 'Tứ diện ABCD (4 đỉnh, 6 cạnh, 4 mặt tam giác)',
      tutorIntro:
        'Bài này giống như bạn cắt một miếng bánh tam giác chóp đều! Với tứ diện chỉ có 4 mặt, bạn chỉ cần nối các điểm chung trên từng cạnh là ra ngay mặt cắt.',
      modelType: 'tetrahedron',
    };
  } else if (
    text.includes('hình chóp') ||
    text.includes('chóp') ||
    text.includes('giao tuyến') ||
    text.includes('s.abcd') ||
    text.includes('sbd') ||
    text.includes('abm') ||
    (text.includes('mặt phẳng') && (text.includes('cắt') || text.includes('giao')))
  ) {
    res = SAMPLE_TUTOR_PROBLEMS[0].problem;
  } else if (
    text.includes('dao động') ||
    text.includes('điều hòa') ||
    text.includes('con lắc') ||
    text.includes('lò xo') ||
    text.includes('biên độ') ||
    text.includes('omega') ||
    text.includes('cos')
  ) {
    res = SAMPLE_TUTOR_PROBLEMS[1].problem;
  } else if (
    text.includes('parabol') ||
    text.includes('bậc 2') ||
    text.includes('bậc hai') ||
    text.includes('x^2') ||
    text.includes('x²') ||
    text.includes('hàm số')
  ) {
    res = SAMPLE_TUTOR_PROBLEMS[2].problem;
  } else if (
    text.includes('ôm') ||
    text.includes('ohm') ||
    text.includes('điện trở') ||
    text.includes('mạch điện') ||
    text.includes('hiệu điện thế') ||
    text.includes('công suất')
  ) {
    res = SAMPLE_TUTOR_PROBLEMS[3].problem;
  } else if (
    text.includes('hóa') ||
    text.includes('phản ứng') ||
    text.includes('nước') ||
    text.includes('h2o') ||
    text.includes('hydro') ||
    text.includes('oxy') ||
    text.includes('nguyên tử') ||
    text.includes('phân tử')
  ) {
    res = SAMPLE_TUTOR_PROBLEMS[4].problem;
  } else {
    res = SAMPLE_TUTOR_PROBLEMS[0].problem;
  }

  tutorCache.set(text, res);
  return res;
}