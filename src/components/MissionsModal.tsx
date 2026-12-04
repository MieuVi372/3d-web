import React, { useState } from 'react';
import {
  USER_RANKS,
  INITIAL_MISSIONS,
  MOCK_LEADERBOARD,
  getUserRank,
  calculateProgressToNextRank,
  Mission,
} from '../utils/gamification';
import { sound } from '../utils/soundEffects';
import {
  X,
  Award,
  Star,
  CheckCircle,
  Trophy,
  Flame,
  ArrowRight,
  Sparkles,
  Film,
  Compass,
  FileText,
  Copy,
  Check,
} from 'lucide-react';

interface MissionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  starsCount: number;
  onSelectMission?: (mission: Mission) => void;
  /** Mã các nhiệm vụ đã hoàn thành (tính từ tiến độ thật của người học) */
  completedMissionIds?: string[];
  /** Số ngày học liên tiếp của người học, hiển thị ở dòng "Bạn" trên bảng xếp hạng */
  streakDays?: number;
  /** Tab "Storyboard 60s & Prompts AI" là tài liệu làm video quảng bá, mặc định ẩn với học sinh */
  showStoryboard?: boolean;
}

const SUBJECT_LABEL: Record<Mission['subject'], string> = {
  chemistry: 'Hóa',
  physics: 'Lý',
  math: 'Toán',
};

export const MissionsModal: React.FC<MissionsModalProps> = ({
  isOpen,
  onClose,
  starsCount,
  onSelectMission,
  completedMissionIds = [],
  streakDays = 0,
  showStoryboard = false,
}) => {
  const [activeTab, setActiveTab] = useState<'missions' | 'ranks' | 'storyboard'>('missions');
  const [copiedPromptIdx, setCopiedPromptIdx] = useState<number | null>(null);

  if (!isOpen) return null;

  const { currentRank, nextRank, progressPercent } = calculateProgressToNextRank(starsCount);

  // Bảng xếp hạng: dòng "Bạn" dùng số sao thật, rồi xếp lại thứ hạng theo số sao
  const board = MOCK_LEADERBOARD.map((u) =>
    u.name.includes('Bạn') ? { ...u, stars: starsCount, title: currentRank.title, streakDays } : u
  )
    .sort((a, b) => b.stars - a.stars)
    .map((u, i) => ({ ...u, rank: i + 1 }));

  const handleCopyPrompt = (text: string, idx: number) => {
    sound.playClick();
    navigator.clipboard.writeText(text);
    setCopiedPromptIdx(idx);
    setTimeout(() => setCopiedPromptIdx(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-slate-900 border border-white/15 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Modal Header */}
        <div className="p-6 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-2xl shadow-lg">
              ⭐
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-white tracking-tight">
                  Ngôi Sao Tri Thức & Nhiệm Vụ Vũ Trụ
                </h2>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {starsCount} Sao
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Cấp độ hiện tại: <strong className={currentRank.color}>{currentRank.badge} {currentRank.title}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar To Next Rank */}
        <div className="px-6 py-3 bg-slate-950/60 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-300">Tiến trình lên cấp:</span>
            {nextRank ? (
              <span className="text-cyan-400 font-mono">
                {starsCount} / {nextRank.minStars} ⭐ để đạt "{nextRank.title}"
              </span>
            ) : (
              <span className="text-yellow-400 font-bold">Cấp độ tối đa! Huyền thoại EduVerse!</span>
            )}
          </div>
          <div className="w-full sm:w-48 bg-slate-800 rounded-full h-2.5 overflow-hidden border border-white/10">
            <div
              className="bg-gradient-to-r from-amber-400 to-yellow-300 h-full rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-white/10 bg-slate-950/40 text-xs font-bold">
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('missions');
            }}
            className={`flex-1 py-3 px-4 text-center transition flex items-center justify-center gap-2 border-b-2 ${
              activeTab === 'missions'
                ? 'border-amber-400 text-amber-300 bg-white/5'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>{INITIAL_MISSIONS.length} Nhiệm Vụ Khoa Học</span>
          </button>
          <button
            onClick={() => {
              sound.playClick();
              setActiveTab('ranks');
            }}
            className={`flex-1 py-3 px-4 text-center transition flex items-center justify-center gap-2 border-b-2 ${
              activeTab === 'ranks'
                ? 'border-amber-400 text-amber-300 bg-white/5'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Trophy className="w-4 h-4" />
            <span>Bảng Vinh Danh & Cấp Bậc</span>
          </button>
          {showStoryboard && (
            <button
              onClick={() => {
                sound.playClick();
                setActiveTab('storyboard');
              }}
              className={`flex-1 py-3 px-4 text-center transition flex items-center justify-center gap-2 border-b-2 ${
                activeTab === 'storyboard'
                  ? 'border-amber-400 text-amber-300 bg-white/5'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <Film className="w-4 h-4" />
              <span>Storyboard 60s & Prompts AI</span>
            </button>
          )}
        </div>

        {/* Tab Contents */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {/* TAB 1: MISSIONS */}
          {activeTab === 'missions' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between text-xs text-amber-200">
                <span>
                  Hoàn thành mỗi nhiệm vụ để nhận <strong>ngôi sao tri thức ⭐</strong> và lên cấp. Bạn đã xong {completedMissionIds.length}/{INITIAL_MISSIONS.length} nhiệm vụ.
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {INITIAL_MISSIONS.map((m, idx) => (
                  <div
                    key={m.id}
                    className={`p-4 rounded-2xl border transition flex flex-col justify-between gap-3 shadow-md ${
                      completedMissionIds.includes(m.id)
                        ? 'bg-emerald-950/30 border-emerald-500/40'
                        : 'bg-slate-800/70 border-white/10 hover:border-amber-400/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-slate-900 text-slate-400 border border-white/5">
                          Nhiệm vụ {idx + 1} • {SUBJECT_LABEL[m.subject]}
                        </span>
                        {completedMissionIds.includes(m.id) ? (
                          <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>Đã xong +{m.starsReward} ⭐</span>
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-amber-400 flex items-center gap-0.5">
                            <span>+{m.starsReward}</span>
                            <span>⭐</span>
                          </span>
                        )}
                      </div>
                      <h4 className="font-extrabold text-sm text-white mt-1.5">{m.title}</h4>
                      <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{m.requirement}</p>
                    </div>

                    <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs">
                      <span className="text-[11px] text-cyan-400 italic">Gợi ý: {m.hint}</span>
                      {onSelectMission && !completedMissionIds.includes(m.id) && (
                        <button
                          onClick={() => {
                            sound.playClick();
                            onSelectMission(m);
                            onClose();
                          }}
                          className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition active:scale-95 flex items-center gap-1 shadow"
                        >
                          <span>Làm ngay</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: RANKS & LEADERBOARD */}
          {activeTab === 'ranks' && (
            <div className="space-y-6">
              {/* Rank tiers table */}
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-400 mb-3 flex items-center gap-2">
                  <Award className="w-4 h-4 text-cyan-400" />
                  Hệ Thống Cấp Bậc Phi Hành Gia
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {USER_RANKS.map((r) => {
                    const isUnlocked = starsCount >= r.minStars;
                    return (
                      <div
                        key={r.title}
                        className={`p-3 rounded-2xl border transition ${
                          isUnlocked
                            ? 'bg-slate-800/80 border-amber-400/40 shadow-sm'
                            : 'bg-slate-950/40 border-white/5 opacity-50'
                        }`}
                      >
                        <div className="text-2xl mb-1">{r.badge}</div>
                        <span className="font-bold text-xs text-white block">{r.title}</span>
                        <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">
                          Cần: {r.minStars} ⭐
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Leaderboard */}
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-400 mb-3 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  Bảng Xếp Hạng Vũ Trụ (người chơi khác là dữ liệu mẫu)
                </h4>
                <div className="space-y-2">
                  {board.map((user) => (
                    <div
                      key={user.rank}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-3 text-xs ${
                        user.name.includes('Bạn')
                          ? 'bg-amber-950/40 border-amber-500/60 ring-1 ring-amber-500/30'
                          : 'bg-slate-800/60 border-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center font-black text-xs ${
                            user.rank === 1
                              ? 'bg-amber-500 text-black'
                              : user.rank === 2
                              ? 'bg-slate-300 text-black'
                              : user.rank === 3
                              ? 'bg-amber-700 text-white'
                              : 'bg-slate-900 text-slate-400'
                          }`}
                        >
                          {user.rank}
                        </span>
                        <span className="text-xl">{user.avatar}</span>
                        <div>
                          <span className="font-bold text-white block">{user.name}</span>
                          <span className="text-[11px] text-slate-400">{user.title}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-right">
                        <div className="flex items-center gap-1 text-amber-400 font-bold font-mono">
                          <span>{user.stars}</span>
                          <span>⭐</span>
                        </div>
                        <div className="hidden sm:flex items-center gap-1 text-rose-400 font-mono text-[11px]">
                          <Flame className="w-3.5 h-3.5" />
                          <span>{user.streakDays}d</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STORYBOARD 60S & PROMPTS */}
          {showStoryboard && activeTab === 'storyboard' && (
            <div className="space-y-6">
              {/* 60s Storyboard Timeline */}
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-400 mb-3 flex items-center gap-2">
                  <Film className="w-4 h-4 text-cyan-400" />
                  Kịch Bản Video Demo 60 Giây (Storyboard)
                </h4>
                <div className="space-y-2.5">
                  {[
                    {
                      time: '0 - 5s',
                      title: 'Mở đầu vũ trụ',
                      detail: 'Nền vũ trụ tối đen, hàng trăm ngôi sao lấp lánh. Logo "EDUVERSE" phát sáng vàng từ tâm: "Vũ trụ tri thức trong tầm tay bạn".',
                      sfx: 'Cosmic whoosh + chime',
                    },
                    {
                      time: '5 - 12s',
                      title: '3 Hành tinh lơ lửng',
                      detail: '3 hành tinh tự xoay 15°/s: Toán (xanh dương), Lý (cam), Hóa (xanh lục) có vành đai như sao Thổ. Camera bay lượn 360° quanh quỹ đạo.',
                      sfx: 'Ambient space frequency',
                    },
                    {
                      time: '12 - 18s',
                      title: 'Robot Nova xuất hiện',
                      detail: 'Robot nhỏ Nova màu trắng bạc bay vào giữa màn hình, vẫy tay chào với đôi mắt LED xanh nhấp nháy: "Chào bạn! Mình là Nova!"',
                      sfx: 'Robot friendly beep',
                    },
                    {
                      time: '18 - 28s',
                      title: 'Zoom vào Hành tinh Hóa',
                      detail: 'Camera zoom xuyên qua khí quyển xanh vào Phòng thí nghiệm sống. Kệ 18 hóa chất, ống nghiệm thủy tinh trong suốt transmission 0.9, sổ tay bên phải.',
                      sfx: 'Atmospheric zoom whoosh',
                    },
                    {
                      time: '28 - 40s',
                      title: 'Thí nghiệm kết tủa sống động',
                      detail: 'Kéo lọ CuSO₄ rót dung dịch xanh lam, thêm NaOH → kết tủa Cu(OH)₂ xanh lam dạng keo vón lắng xuống. Sổ tay tự động ghi phương trình và nhiệt kế tăng.',
                      sfx: 'Pouring liquid + fizz + success ting',
                    },
                    {
                      time: '40 - 50s',
                      title: 'EduVerse AI vẽ 3D từ đề bài',
                      detail: 'Gõ đề bài "Dao động điều hòa A = 5cm" → AI phân tích 2.5s và dựng con lắc lò xo 3D tự xoay kèm lời giải từng bước.',
                      sfx: 'AI scan whoosh + sparkle',
                    },
                    {
                      time: '50 - 58s',
                      title: 'Nhận sao & Lên cấp',
                      detail: '5 ngôi sao tri thức ⭐ bay vào xoay quanh người học. Huy hiệu "Nhà khoa học nhí" mở khóa, Nova nhảy lên giơ cao 2 tay ăn mừng!',
                      sfx: 'Level-up fanfare + success chime',
                    },
                    {
                      time: '58 - 60s',
                      title: 'Kết màn vũ trụ',
                      detail: 'Camera lùi dần ra không gian tổng quan: "EduVerse 3D — Khám phá • Thí nghiệm • Sáng tạo".',
                      sfx: 'Grand cosmic chord',
                    },
                  ].map((s) => (
                    <div
                      key={s.time}
                      className="p-3 rounded-2xl bg-slate-800/60 border border-white/5 flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-500/20 text-[10px]">
                            ⏱ {s.time}
                          </span>
                          <span className="font-bold text-white">{s.title}</span>
                        </div>
                        <p className="text-slate-300 leading-relaxed text-[11px] pt-1">{s.detail}</p>
                      </div>
                      <span className="text-[10px] text-cyan-400 font-mono flex-shrink-0 sm:text-right">
                        🔊 {s.sfx}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4 Prompts Generation Gallery */}
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-400 mb-3 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-400" />
                  Bộ 4 Prompt Tạo Ảnh Octane Render 8K
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    {
                      name: '8.1. Bản Đồ Vũ Trụ 3 Hành Tinh',
                      prompt:
                        'epic 3D educational universe map, dark cosmic background with hundreds of twinkling stars, three floating planets representing subjects: blue planet "MATH" with geometric shapes and formulas orbiting, orange planet "PHYSICS" with pendulums and magnets, green planet "CHEMISTRY" with molecules and test tubes, each planet slowly rotating with subtle rings, cute small robot mascot "Nova" floating in center with glowing blue LED eyes waving, big golden button "START JOURNEY" at bottom, minimalist UI, soft lighting, Octane render, 8K, trending on Dribbble, educational app, clean, no clutter, matte materials, cinematic --ar 16:9 --style raw --v 6',
                    },
                    {
                      name: '8.2. AI Mascot "Nova"',
                      prompt:
                        'cute 3D robot mascot "Nova" for educational app, small cube-shaped body with rounded corners, silver-white matte material, small sphere head with two glowing blue LED eyes, tiny arms waving, floating above ground, one small antenna on head with pulsing light, friendly expression, dark navy background, soft lighting, isometric view, Octane render, 8K, trending character design, minimalist, no clutter --ar 1:1 --v 6',
                    },
                    {
                      name: '8.3. Hành Tinh Hóa "Xưởng Phép Thuật"',
                      prompt:
                        '3D emerald green planet "CHEMISTRY" floating in space, surface covered with glass test tubes, molecules, atoms, bubbling flasks, city lights glowing, slowly rotating, subtle green rings, dark cosmic background with stars, Nova robot floating nearby pointing at a test tube, soft cinematic lighting, Octane render, 8K, educational 3D, minimalist, no clutter, matte materials --ar 16:9 --v 6',
                    },
                    {
                      name: '8.4. Phòng Thí Nghiệm Sống 3D',
                      prompt:
                        '3D living chemistry laboratory inside a green planet, warm wooden shelf on left with glass reagent bottles (HCl, NaOH, CuSO4, Fe, Zn) each labeled, center glass test tube on metal stand with blue liquid, right notebook panel with handwriting chemical equation, Bunsen burner with blue flame below, small robot "Nova" floating nearby, soft warm lighting, dark emerald background, isometric view, Octane render, 8K, educational 3D, minimalist, matte materials, trending UI design --ar 16:9 --v 6',
                    },
                  ].map((p, idx) => (
                    <div
                      key={p.name}
                      className="p-3.5 rounded-2xl bg-slate-950/80 border border-white/10 flex flex-col justify-between gap-2.5 text-xs shadow-md"
                    >
                      <div>
                        <span className="font-bold text-white block mb-1">{p.name}</span>
                        <p className="font-mono text-[10px] text-slate-400 bg-slate-900 p-2.5 rounded-xl border border-white/5 line-clamp-3 leading-relaxed">
                          {p.prompt}
                        </p>
                      </div>
                      <button
                        onClick={() => handleCopyPrompt(p.prompt, idx)}
                        className="self-end px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-cyan-300 border border-white/10 transition active:scale-95 flex items-center gap-1.5"
                      >
                        {copiedPromptIdx === idx ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Đã sao chép</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Sao chép Prompt</span>
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* 13-point innovation checklist */}
              <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-xs space-y-2">
                <span className="font-bold text-emerald-300 block">
                  ✓ Bảng Kiểm Đột Phá EduVerse (13/13 Tiêu Chí Đạt Chuẩn Xuất Sắc):
                </span>
                <p className="text-slate-300 text-[11px] leading-relaxed">
                  Đã đạt đầy đủ 13/13 tiêu chí: Bản đồ vũ trụ 3D lơ lửng, Robot AI Mascot Nova, Thí nghiệm sống tự tay làm, Vườn hình học Toán, Sân chơi Vật lý, AI nhập đề vẽ 3D, Lab tự do sáng tạo, Hệ thống sao tri thức ⭐, Bảng vinh danh, Giao diện tối giản #0F172A, Mô hình xoay 15°/s, Chất liệu nhám cao cấp và Hỗ trợ di động.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};