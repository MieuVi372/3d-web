/**
 * Tiến độ học tập của người dùng: sao, nhiệm vụ, chuỗi ngày học.
 *
 * Nguyên tắc: chỉ lưu "sự kiện thô" (đã làm phản ứng nào, đã trả lời đúng bài nào...).
 * Số sao và danh sách nhiệm vụ đã xong luôn được TÍNH LẠI từ đó, nên không bao giờ lệch nhau.
 */

import { INITIAL_MISSIONS } from './gamification';
import { QUIZ_QUESTIONS } from '../data/formulasData';
import type { ProgressEvent } from './progressEvents';

export interface Progress {
  /** Mã các phản ứng hóa học đã thực hiện (không trùng) */
  reactions: string[];
  /** Các hành động đã làm, ví dụ 'harmonic:amplitude' */
  flags: string[];
  /** Mã các bài học đã trả lời đúng trắc nghiệm (mỗi bài +1 sao, một lần) */
  lessonQuizzes: string[];
  /** Số câu đúng cao nhất ở Thử thách khoa học (mỗi câu đúng +1 sao) */
  quizBest: number;
  /** Số ngày học liên tiếp */
  streakDays: number;
  /** Ngày hoạt động gần nhất, dạng YYYY-MM-DD theo giờ máy người dùng */
  lastActiveDate: string;
}

export const EMPTY_PROGRESS: Progress = {
  reactions: [],
  flags: [],
  lessonQuizzes: [],
  quizBest: 0,
  streakDays: 0,
  lastActiveDate: '',
};

const STORAGE_KEY = 'eduverse.progress.v1';

// ---------------------------------------------------------------------------
// Điều kiện hoàn thành từng nhiệm vụ (id lấy từ INITIAL_MISSIONS)
// ---------------------------------------------------------------------------

const didReaction = (id: string) => (p: Progress) => p.reactions.includes(id);

const MISSION_RULES: Record<string, (p: Progress) => boolean> = {
  m_chem_1: didReaction('g3_cuso4_naoh'), // CuSO₄ + NaOH
  m_chem_2: didReaction('g1_zn_hcl'), // Zn + HCl
  m_chem_3: didReaction('g10_phenol_base_NaOH'), // Phenolphtalein + NaOH
  m_chem_4: didReaction('g5_na2co3_hcl'), // Na₂CO₃ + HCl
  m_chem_5: didReaction('g7_kmno4_hcl'), // KMnO₄ + HCl
  m_chem_6: didReaction('g4_bacl2_h2so4'), // BaCl₂ + H₂SO₄
  m_chem_7: didReaction('g2_zn_cuso4'), // Zn + CuSO₄
  m_chem_8: didReaction('g6_hcl_naoh'), // HCl + NaOH
  m_chem_9: didReaction('g4_agno3_hcl'), // AgNO₃ + HCl
  m_chem_10: didReaction('g7_cu_hno3'), // Cu + HNO₃
  m_phys_1: (p) => p.flags.includes('harmonic:amplitude') && p.flags.includes('harmonic:omega'),
  m_math_1: (p) => p.flags.includes('parabola:a'),
};

export function getCompletedMissionIds(p: Progress): string[] {
  return INITIAL_MISSIONS.filter((m) => MISSION_RULES[m.id]?.(p) === true).map((m) => m.id);
}

export function computeStars(p: Progress): number {
  const done = new Set(getCompletedMissionIds(p));
  const missionStars = INITIAL_MISSIONS.filter((m) => done.has(m.id)).reduce(
    (sum, m) => sum + m.starsReward,
    0
  );
  return missionStars + p.lessonQuizzes.length + p.quizBest;
}

// ---------------------------------------------------------------------------
// Cập nhật tiến độ khi có sự kiện (hàm thuần; không có thay đổi thì trả về chính p)
// ---------------------------------------------------------------------------

export function applyEvent(p: Progress, event: ProgressEvent): Progress {
  switch (event.type) {
    case 'reaction':
      return p.reactions.includes(event.reactionId)
        ? p
        : { ...p, reactions: [...p.reactions, event.reactionId] };

    case 'flag':
      return p.flags.includes(event.flag) ? p : { ...p, flags: [...p.flags, event.flag] };

    case 'lesson-quiz-correct':
      return p.lessonQuizzes.includes(event.lessonId)
        ? p
        : { ...p, lessonQuizzes: [...p.lessonQuizzes, event.lessonId] };

    case 'quiz-complete': {
      const score = Math.max(0, Math.min(event.total, Math.floor(event.score)));
      return score > p.quizBest ? { ...p, quizBest: score } : p;
    }

    default:
      return p;
  }
}

// ---------------------------------------------------------------------------
// Chuỗi ngày học
// ---------------------------------------------------------------------------

function todayLocal(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function daysBetween(from: string, to: string): number {
  const toUtc = (s: string) => {
    const [y, m, d] = s.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000);
}

export function touchStreak(p: Progress, today: string = todayLocal()): Progress {
  if (p.lastActiveDate === today) return p;
  const gap = p.lastActiveDate ? daysBetween(p.lastActiveDate, today) : Infinity;
  const streakDays = gap === 1 ? p.streakDays + 1 : 1;
  return { ...p, streakDays, lastActiveDate: today };
}

// ---------------------------------------------------------------------------
// Lưu / đọc localStorage (có thể bị chặn ở chế độ riêng tư, nên luôn bọc try/catch)
// ---------------------------------------------------------------------------

const asStringArray = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

const asCount = (v: unknown): number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;

export function loadProgress(): Progress {
  let loaded: Progress = EMPTY_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw) as Partial<Record<keyof Progress, unknown>>;
      loaded = {
        reactions: asStringArray(data.reactions),
        flags: asStringArray(data.flags),
        lessonQuizzes: asStringArray(data.lessonQuizzes),
        // Không thể đúng nhiều hơn số câu của Thử thách, nên chặn trần để dữ liệu bị sửa tay không ra sao ảo
        quizBest: Math.min(asCount(data.quizBest), QUIZ_QUESTIONS.length),
        streakDays: asCount(data.streakDays),
        lastActiveDate: typeof data.lastActiveDate === 'string' ? data.lastActiveDate : '',
      };
    }
  } catch {
    loaded = EMPTY_PROGRESS;
  }
  return touchStreak(loaded);
}

export function saveProgress(p: Progress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Không lưu được thì thôi: tiến độ vẫn chạy trong phiên hiện tại
  }
}
