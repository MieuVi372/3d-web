/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Navbar, ActiveTab } from './components/Navbar';
import { AiProblemSolver } from './components/AiProblemSolver';
import { VirtualChemistryLab } from './components/VirtualChemistryLab';
import { MathIntersection3D } from './components/MathIntersection3D';
import { Curriculum190Explorer } from './components/Curriculum190Explorer';
import { PhysicsZone } from './components/PhysicsZone';
import { FormulaModal } from './components/FormulaModal';
import { MissionsModal } from './components/MissionsModal';
import { QuizModal } from './components/QuizModal';
import { NovaMascot } from './components/NovaMascot';
import { sound } from './utils/soundEffects';
import { onProgress } from './utils/progressEvents';
import { Progress, loadProgress, saveProgress, applyEvent, computeStars, getCompletedMissionIds } from './utils/progress';
import { INITIAL_MISSIONS, calculateProgressToNextRank, Mission } from './utils/gamification';
import { QUIZ_QUESTIONS } from './data/formulasData';
import { Bot, FlaskConical, Box, BookOpen, Atom, ArrowLeft } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

// ---------------------------------------------------------------------------
// Dữ liệu trang chủ
// ---------------------------------------------------------------------------

interface SampleProblem {
  label: string;
  grade: string;
  /** Màu môn học: Toán = geo, Lý = phys, Hóa = chem (khớp Curriculum190Explorer) */
  dotClass: string;
  prompt: string;
}

const SAMPLE_PROBLEMS: SampleProblem[] = [
  {
    label: 'Hình chóp S.ABCD',
    grade: 'Toán 11',
    dotClass: 'bg-geo',
    prompt: 'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Gọi M là trung điểm SC. Tìm giao tuyến của (ABM) và (SBD).',
  },
  {
    label: 'Con lắc lò xo',
    grade: 'Lý 12',
    dotClass: 'bg-phys',
    prompt: 'Một con lắc lò xo dao động với A = 5cm, ω = 2π rad/s, φ = π/3 rad, viết phương trình dao động x(t) và tính vận tốc cực đại.',
  },
  {
    label: 'Parabol y = ax²',
    grade: 'Toán 9–10',
    dotClass: 'bg-geo',
    prompt: 'Cho hàm số bậc hai y = x² - 4x + 3. Xác định tọa độ đỉnh I, trục đối xứng và bảng biến thiên.',
  },
  {
    label: 'Phản ứng H₂O',
    grade: 'Hóa 10',
    dotClass: 'bg-chem',
    prompt: 'Cân bằng phương trình phản ứng đốt cháy khí Hydro trong khí Oxy tạo thành nước: H2 + O2 -> H2O.',
  },
];

interface FeatureLink {
  tab: ActiveTab;
  icon: LucideIcon;
  title: string;
  description: string;
  iconClass: string;
  titleHoverClass: string;
}

const FEATURE_LINKS: FeatureLink[] = [
  {
    tab: 'physics',
    icon: Atom,
    title: 'Vật lý',
    description: 'Dao động, từ trường, định luật Ôm và F = m·a với mô hình 3D tự xoay.',
    iconClass: 'text-phys',
    titleHoverClass: 'group-hover:text-phys',
  },
  {
    tab: 'chem_lab',
    icon: FlaskConical,
    title: 'Thí nghiệm Hóa',
    description: 'Trộn hóa chất trong ống nghiệm 3D và xem phản ứng xảy ra.',
    iconClass: 'text-chem',
    titleHoverClass: 'group-hover:text-chem',
  },
  {
    tab: 'intersection',
    icon: Box,
    title: 'Giao tuyến',
    description: 'Chọn đề hình học không gian và xem giao tuyến của hai mặt phẳng.',
    iconClass: 'text-geo',
    titleHoverClass: 'group-hover:text-geo',
  },
  {
    tab: 'curriculum',
    icon: BookOpen,
    title: 'Thư viện 190 bài',
    description: 'Bài học Toán, Lý, Hóa lớp 9–12 có mô hình 3D, thanh chỉnh thông số và câu hỏi kiểm tra.',
    iconClass: 'text-lib',
    titleHoverClass: 'group-hover:text-lib',
  },
];

/** Nova đổi lời thoại theo màn hình đang mở */
const NOVA_REALM: Record<ActiveTab, 'hero' | 'math' | 'physics' | 'chemistry' | 'ai' | 'curriculum'> = {
  home: 'hero',
  ai: 'ai',
  physics: 'physics',
  chem_lab: 'chemistry',
  intersection: 'math',
  curriculum: 'curriculum',
};

const VALID_TABS: ActiveTab[] = ['ai', 'physics', 'chem_lab', 'intersection', 'curriculum'];

// ---------------------------------------------------------------------------
// Hình minh họa: hình chóp S.ABCD của đề mẫu đầu tiên
// Nét liền = cạnh nhìn thấy, nét đứt = cạnh bị che (quy ước sách giáo khoa).
// Đáy ABCD là hình bình hành (A + C = B + D), O là tâm đáy,
// M là trung điểm SC, N = AM ∩ SO nên giao tuyến (ABM) ∩ (SBD) = BN.
// ---------------------------------------------------------------------------

const SOLID_EDGES: { d: string; delay: number }[] = [
  { d: 'M50 212 L220 230', delay: 0.1 }, // AB
  { d: 'M220 230 L300 170', delay: 0.25 }, // BC
  { d: 'M175 30 L50 212', delay: 0.4 }, // SA
  { d: 'M175 30 L220 230', delay: 0.55 }, // SB
  { d: 'M175 30 L300 170', delay: 0.7 }, // SC
];

interface PointMark {
  id: string;
  x: number;
  y: number;
  lx: number;
  ly: number;
  anchor: 'start' | 'middle' | 'end';
  color: string;
  r: number;
  delay: number;
}

const POINTS: PointMark[] = [
  { id: 'S', x: 175, y: 30, lx: 175, ly: 18, anchor: 'middle', color: '#F1F5F9', r: 3.2, delay: 0.9 },
  { id: 'A', x: 50, y: 212, lx: 40, ly: 230, anchor: 'end', color: '#F1F5F9', r: 3.2, delay: 0.9 },
  { id: 'B', x: 220, y: 230, lx: 220, ly: 250, anchor: 'middle', color: '#F1F5F9', r: 3.2, delay: 0.9 },
  { id: 'C', x: 300, y: 170, lx: 312, ly: 175, anchor: 'start', color: '#F1F5F9', r: 3.2, delay: 0.9 },
  { id: 'D', x: 130, y: 152, lx: 119, ly: 150, anchor: 'end', color: '#F1F5F9', r: 3.2, delay: 0.9 },
  { id: 'M', x: 237.5, y: 100, lx: 248, ly: 96, anchor: 'start', color: '#7DD3FC', r: 3.6, delay: 1.4 },
  { id: 'O', x: 175, y: 191, lx: 166, ly: 208, anchor: 'end', color: '#94A3B8', r: 2.4, delay: 1.1 },
  { id: 'N', x: 175, y: 137.3, lx: 165, ly: 131, anchor: 'end', color: '#FB923C', r: 4.2, delay: 2.2 },
];

const PyramidBlueprint: React.FC = () => (
  <svg
    viewBox="0 0 340 262"
    className="w-full h-auto"
    role="img"
    aria-label="Hình chóp S.ABCD có M là trung điểm SC. Giao tuyến của hai mặt phẳng (ABM) và (SBD) là đoạn BN, với N là giao điểm của AM và SO."
  >
    {/* Mặt phẳng (ABM) */}
    <polygon
      points="50,212 220,230 237.5,100"
      fill="#7DD3FC"
      fillOpacity="0.09"
      className="appear"
      style={{ animationDelay: '1.3s' }}
    />

    {/* Đường phụ: AC, BD, SO (chấm mờ) */}
    <g
      fill="none"
      stroke="#64748B"
      strokeWidth="1"
      strokeDasharray="1.5 4"
      strokeLinecap="round"
      className="appear"
      style={{ animationDelay: '1.1s' }}
    >
      <path d="M50 212 L300 170" />
      <path d="M220 230 L130 152" />
      <path d="M175 30 L175 191" />
    </g>

    {/* Cạnh bị che: SD, DA, DC (nét đứt) */}
    <g
      fill="none"
      stroke="#94A3B8"
      strokeWidth="1.6"
      strokeDasharray="6 5"
      className="appear"
      style={{ animationDelay: '1.1s' }}
    >
      <path d="M175 30 L130 152" />
      <path d="M130 152 L50 212" />
      <path d="M130 152 L300 170" />
    </g>

    {/* Cạnh nhìn thấy (nét liền, vẽ lần lượt) */}
    <g fill="none" stroke="#F1F5F9" strokeWidth="2" strokeLinejoin="round">
      {SOLID_EDGES.map((edge) => (
        <path
          key={edge.d}
          d={edge.d}
          pathLength={1}
          className="draw-line"
          style={{ animationDelay: `${edge.delay}s` }}
        />
      ))}
    </g>

    {/* AM: đường nằm trong (ABM) */}
    <path
      d="M50 212 L237.5 100"
      fill="none"
      stroke="#7DD3FC"
      strokeWidth="1.6"
      pathLength={1}
      className="draw-line"
      style={{ animationDelay: '1.4s' }}
    />

    {/* BN: giao tuyến cần tìm */}
    <path
      d="M220 230 L175 137.3"
      fill="none"
      stroke="#FB923C"
      strokeWidth="3.4"
      pathLength={1}
      className="draw-line"
      style={{ animationDelay: '1.9s', animationDuration: '0.5s' }}
    />

    {/* Điểm và tên điểm */}
    {POINTS.map((p) => (
      <g key={p.id} className="appear" style={{ animationDelay: `${p.delay}s` }}>
        <circle cx={p.x} cy={p.y} r={p.r} fill={p.color} />
        <text
          x={p.lx}
          y={p.ly}
          textAnchor={p.anchor}
          fill={p.color === '#F1F5F9' ? '#CBD5E1' : p.color}
          fontSize="14"
          fontWeight="600"
          fontFamily="'JetBrains Mono', ui-monospace, monospace"
          stroke="#0F172A"
          strokeWidth="4"
          paintOrder="stroke"
        >
          {p.id}
        </text>
      </g>
    ))}
  </svg>
);

// ---------------------------------------------------------------------------
// Tiêu đề chung cho các trang tính năng
// ---------------------------------------------------------------------------

const SubPageHeader: React.FC<{ title: string; accentClass: string; onBack: () => void }> = ({
  title,
  accentClass,
  onBack,
}) => (
  <div className="flex items-center justify-between text-xs text-slate-400">
    <button
      type="button"
      onClick={onBack}
      className="hover:text-white transition-colors flex items-center gap-1.5 cursor-pointer min-h-11 pr-3"
    >
      <ArrowLeft className="w-3.5 h-3.5" />
      <span>Về trang chủ</span>
    </button>
    <span className={`${accentClass} font-semibold`}>{title}</span>
  </div>
);

/** Nova là hình 3D chạy liên tục, chỉ bật trên màn hình đủ rộng để không che nội dung điện thoại */
function useIsWide(): boolean {
  const query = '(min-width: 768px)';
  const [wide, setWide] = useState<boolean>(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setWide(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return wide;
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------

export default function App() {
  const [currentTab, setCurrentTab] = useState<ActiveTab>('home');
  const [homeInputText, setHomeInputText] = useState<string>(SAMPLE_PROBLEMS[0].prompt);
  const [activeAiPrompt, setActiveAiPrompt] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Cửa sổ nổi
  const [missionsOpen, setMissionsOpen] = useState<boolean>(false);
  const [quizOpen, setQuizOpen] = useState<boolean>(false);
  const [formulaId, setFormulaId] = useState<string | null>(null);

  // Tiến độ học tập: chỉ lưu sự kiện thô, sao và nhiệm vụ luôn tính lại từ đó (xem utils/progress.ts)
  const [progress, setProgress] = useState<Progress>(loadProgress);
  const stars = useMemo(() => computeStars(progress), [progress]);
  const completedMissionIds = useMemo(() => getCompletedMissionIds(progress), [progress]);
  const { currentRank } = calculateProgressToNextRank(stars);

  const [toast, setToast] = useState<{ text: string } | null>(null);
  const [novaAction, setNovaAction] = useState<
    { type: 'success' | 'mistake' | 'idle' | 'explore'; message?: string } | undefined
  >(undefined);
  const prevRef = useRef({ stars, done: completedMissionIds });
  const isWide = useIsWide();

  // Các màn hình phát sự kiện (xong phản ứng, kéo thanh trượt, trả lời đúng...) qua utils/progressEvents.ts
  useEffect(() => onProgress((ev) => setProgress((p) => applyEvent(p, ev))), []);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Có thêm sao thì báo cho người học: thông báo nhỏ (mọi màn hình) và Nova (màn hình rộng)
  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = { stars, done: completedMissionIds };
    if (stars <= prev.stars) return;
    const gained = stars - prev.stars;
    const newly = INITIAL_MISSIONS.filter((m) => completedMissionIds.includes(m.id) && !prev.done.includes(m.id));
    const what = newly.length > 0 ? `Hoàn thành nhiệm vụ "${newly[0].title}"` : 'Trả lời đúng';
    setToast({ text: `${what}: +${gained} ⭐` });
    setNovaAction({ type: 'success', message: `${what}! Bạn nhận thêm ${gained} ⭐ rồi đó.` });
  }, [stars, completedMissionIds]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Auto-route check via URL params (?tab=ai or ?tab=chem_lab, etc.)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab') as ActiveTab | null;
    if (tabParam && VALID_TABS.includes(tabParam)) {
      setCurrentTab(tabParam);
    }
  }, []);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sound.enabled = next;
    if (next) sound.playClick();
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setCurrentTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSolveFromHome = () => {
    if (!homeInputText.trim()) return;
    sound.playSpark();
    setActiveAiPrompt(homeInputText.trim());
    setCurrentTab('ai');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSample = (prompt: string) => {
    sound.playClick();
    setHomeInputText(prompt);
    setActiveAiPrompt(prompt);
    setCurrentTab('ai');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // "Làm ngay" ở một nhiệm vụ: đưa người học tới đúng màn hình để làm
  const handleSelectMission = (m: Mission) => {
    handleSelectTab(m.subject === 'chemistry' ? 'chem_lab' : m.subject === 'physics' ? 'physics' : 'curriculum');
  };

  const openMissions = () => setMissionsOpen(true);
  const openQuiz = () => setQuizOpen(true);
  const goHome = () => handleSelectTab('home');

  return (
    <div className="min-h-screen bg-ink text-[#F1F5F9] flex flex-col selection:bg-phys selection:text-slate-950 font-sans">
      {/* Top Navbar */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        starsCount={stars}
        onOpenMissions={openMissions}
        onOpenQuiz={openQuiz}
      />

      {/* Main Content Area */}
      <main className="relative isolate flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6 pb-16 flex flex-col">
        {/* ===================================================================== */}
        {/* TRANG CHỦ: nhập đề ở bên trái, hình minh họa ở bên phải, lối tắt bên dưới */}
        {/* ===================================================================== */}
        {currentTab === 'home' && (
          <section className="flex-1 flex flex-col justify-center py-4 sm:py-8 animate-fade-in">
            {/* Nền giấy kẻ ô */}
            <div aria-hidden="true" className="paper-grid pointer-events-none absolute inset-0 -z-10" />

            <div className="grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-x-14 gap-y-10 items-center">
              {/* Cột trái: tiêu đề + ô nhập đề */}
              <div className="flex flex-col gap-7">
                <div className="flex flex-col gap-3">
                  <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold tracking-tight leading-[1.15] text-white max-w-xl">
                    Dán đề bài, nhận hình 3D và lời giải từng bước
                  </h1>
                  <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-lg">
                    Toán, Lý, Hóa lớp 9–12: AI vẽ hình cho bạn xoay xem, rồi giải thích từng bước bằng chính hình đó.
                  </p>

                  {/* Tiến độ của bạn: bấm để xem nhiệm vụ và bảng xếp hạng */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        openMissions();
                      }}
                      className="min-h-10 px-3.5 rounded-full bg-panel border border-lib/30 hover:border-lib/60 text-slate-200 transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <span aria-hidden="true">{currentRank.badge}</span>
                      <span className="font-semibold">{currentRank.title}</span>
                      <span className="text-lib font-bold tabular-nums">{stars} ⭐</span>
                    </button>
                    <span className="text-slate-400">
                      {progress.streakDays >= 2
                        ? `Bạn đã học liên tiếp ${progress.streakDays} ngày`
                        : 'Học thêm mỗi ngày để tạo chuỗi'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        openQuiz();
                      }}
                      className="min-h-10 px-1 text-ai hover:text-white font-semibold underline-offset-4 hover:underline cursor-pointer"
                    >
                      Làm thử thách {QUIZ_QUESTIONS.length} câu
                    </button>
                  </div>
                </div>

                <div className="w-full p-5 sm:p-6 rounded-3xl bg-panel border border-white/10 shadow-2xl shadow-black/30 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor="home-problem" className="text-sm font-bold text-slate-100 flex items-center gap-2">
                      <Bot className="w-4 h-4 text-ai" />
                      <span>Đề bài</span>
                    </label>
                    <span className="hidden sm:inline text-[11px] text-slate-400">Ctrl hoặc ⌘ + Enter để gửi</span>
                  </div>

                  <textarea
                    id="home-problem"
                    value={homeInputText}
                    onChange={(e) => setHomeInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                        handleSolveFromHome();
                      }
                    }}
                    rows={4}
                    placeholder="Dán đề bài vào đây... (Ví dụ: Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Gọi M là trung điểm SC. Tìm giao tuyến của (ABM) và (SBD)...)"
                    className="w-full bg-ink text-white placeholder-slate-500 rounded-2xl p-4 text-sm border border-white/10 focus:outline-none focus:border-ai focus:ring-1 focus:ring-ai transition resize-none leading-relaxed"
                  />

                  <button
                    type="button"
                    onClick={handleSolveFromHome}
                    disabled={!homeInputText.trim()}
                    className="h-12 w-full rounded-2xl bg-ai hover:bg-violet-300 text-slate-950 font-extrabold text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-ai/25 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Bot className="w-5 h-5" />
                    <span>Vẽ 3D và giải</span>
                  </button>

                  {/* Đề mẫu: chấm màu cho biết môn học */}
                  <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-white/10">
                    <span className="text-xs text-slate-400 mr-1">Thử một đề mẫu</span>
                    {SAMPLE_PROBLEMS.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => handleSelectSample(item.prompt)}
                        className="min-h-10 px-3.5 rounded-full bg-ink hover:bg-white/10 border border-white/10 hover:border-white/30 text-xs text-slate-200 hover:text-white transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <span className={`w-2 h-2 rounded-full ${item.dotClass}`} aria-hidden="true" />
                        <span>{item.label}</span>
                        <span className="text-slate-400">{item.grade}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Cột phải: hình chóp vẽ trên giấy kẻ ô */}
              <figure className="flex flex-col items-center gap-4 w-full max-w-md lg:max-w-none mx-auto">
                <div className="w-full max-w-[28rem]">
                  <PyramidBlueprint />
                </div>
                <figcaption className="flex flex-col items-center gap-3 text-center max-w-sm">
                  <span className="text-sm text-slate-300 leading-relaxed">
                    Giao tuyến của (ABM) và (SBD) là{' '}
                    <span className="font-mono font-semibold text-phys">BN</span>, với N là giao điểm của AM và SO.
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectSample(SAMPLE_PROBLEMS[0].prompt)}
                    className="min-h-10 px-4 rounded-full border border-ai/40 text-ai hover:bg-ai/10 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Xem lời giải đề này
                  </button>
                </figcaption>
              </figure>

              {/* Lối tắt tới các tính năng còn lại */}
              <nav
                aria-label="Lối tắt tính năng"
                className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-white/10 divide-y divide-white/10 sm:divide-y-0 lg:divide-x"
              >
                {FEATURE_LINKS.map(({ tab, icon: Icon, title, description, iconClass, titleHoverClass }) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      handleSelectTab(tab);
                    }}
                    className="group text-left p-5 flex items-start gap-4 cursor-pointer hover:bg-white/[0.03] transition-colors"
                  >
                    <Icon className={`w-6 h-6 shrink-0 mt-0.5 ${iconClass}`} />
                    <span className="flex flex-col gap-1">
                      <span className={`text-sm font-bold text-white transition-colors ${titleHoverClass}`}>{title}</span>
                      <span className="text-xs text-slate-400 leading-relaxed">{description}</span>
                    </span>
                  </button>
                ))}
              </nav>
            </div>
          </section>
        )}

        {/* ===================================================================== */}
        {/* TÍNH NĂNG: NHẬP ĐỀ → AI VẼ 3D + GIẢI */}
        {/* ===================================================================== */}
        {currentTab === 'ai' && (
          <section className="flex flex-col gap-4 animate-fade-in w-full">
            <SubPageHeader title="AI vẽ 3D và viết lời giải" accentClass="text-ai" onBack={goHome} />
            <AiProblemSolver initialPrompt={activeAiPrompt} />
          </section>
        )}

        {/* ===================================================================== */}
        {/* TÍNH NĂNG: VẬT LÝ (dao động, từ trường, điện, cơ học) */}
        {/* ===================================================================== */}
        {currentTab === 'physics' && (
          <section className="flex flex-col gap-4 animate-fade-in w-full">
            <SubPageHeader title="Vật lý 3D" accentClass="text-phys" onBack={goHome} />
            <PhysicsZone onOpenFormula={setFormulaId} />
          </section>
        )}

        {/* ===================================================================== */}
        {/* TÍNH NĂNG: PHÒNG THÍ NGHIỆM HÓA */}
        {/* ===================================================================== */}
        {currentTab === 'chem_lab' && (
          <section className="flex flex-col gap-4 animate-fade-in w-full">
            <SubPageHeader title="Phòng thí nghiệm Hóa học 3D" accentClass="text-chem" onBack={goHome} />
            <VirtualChemistryLab />
          </section>
        )}

        {/* ===================================================================== */}
        {/* TÍNH NĂNG: GIAO TUYẾN */}
        {/* ===================================================================== */}
        {currentTab === 'intersection' && (
          <section className="flex flex-col gap-4 animate-fade-in w-full">
            <SubPageHeader title="Giao tuyến và hình học không gian" accentClass="text-geo" onBack={goHome} />
            <MathIntersection3D />
          </section>
        )}

        {/* ===================================================================== */}
        {/* TÍNH NĂNG: THƯ VIỆN BÀI 3D (190 BÀI) */}
        {/* ===================================================================== */}
        {currentTab === 'curriculum' && (
          <section className="flex flex-col gap-4 animate-fade-in w-full">
            <SubPageHeader title="Thư viện 190 bài học 3D" accentClass="text-lib" onBack={goHome} />
            <Curriculum190Explorer />
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-ink py-5 px-4 text-center text-xs text-slate-500">
        <p>EduVerse 3D. Nền tảng học Toán, Lý, Hóa 3D lớp 9–12, chuẩn 8 Quy tắc vàng 3D.</p>
      </footer>

      {/* Cửa sổ nổi: chỉ mount khi mở để mỗi lần mở đều bắt đầu từ trạng thái mới */}
      {formulaId && <FormulaModal key={formulaId} formulaId={formulaId} onClose={() => setFormulaId(null)} />}
      {missionsOpen && (
        <MissionsModal
          isOpen
          onClose={() => setMissionsOpen(false)}
          starsCount={stars}
          onSelectMission={handleSelectMission}
          completedMissionIds={completedMissionIds}
          streakDays={progress.streakDays}
        />
      )}
      {quizOpen && <QuizModal isOpen onClose={() => setQuizOpen(false)} />}

      {/* Linh vật Nova (màn hình rộng) */}
      {isWide && (
        <NovaMascot
          currentRealm={NOVA_REALM[currentTab]}
          starsCount={stars}
          lastAction={novaAction}
          onOpenMissions={openMissions}
        />
      )}

      {/* Thông báo nhận sao (mọi kích thước màn hình) */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] max-w-[90vw]"
      >
        {toast && (
          <div className="animate-fade-in px-4 py-2.5 rounded-2xl bg-panel border border-lib/40 text-sm text-white shadow-2xl text-center">
            {toast.text}
          </div>
        )}
      </div>
    </div>
  );
}
