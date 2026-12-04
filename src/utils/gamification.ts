/**
 * EduVerse Gamification: Stars, Levels, Missions & Leaderboard
 */

export interface Mission {
  id: string;
  subject: 'chemistry' | 'physics' | 'math';
  title: string;
  requirement: string;
  starsReward: number;
  completed: boolean;
  hint: string;
}

export interface UserRank {
  minStars: number;
  title: string;
  badge: string;
  color: string;
}

export const USER_RANKS: UserRank[] = [
  { minStars: 0, title: 'Tân binh Vũ trụ', badge: '🌱', color: 'text-slate-400' },
  { minStars: 10, title: 'Nhà thám hiểm tập sự', badge: '🧭', color: 'text-blue-400' },
  { minStars: 50, title: 'Nhà khoa học nhí', badge: '🔬', color: 'text-emerald-400' },
  { minStars: 100, title: 'Chuyên gia Hóa - Lý - Toán', badge: '⚡', color: 'text-amber-400' },
  { minStars: 500, title: 'Bậc thầy tri thức', badge: '🌟', color: 'text-purple-400' },
  { minStars: 1000, title: 'Huyền thoại EduVerse', badge: '👑', color: 'text-yellow-300' },
];

export const INITIAL_MISSIONS: Mission[] = [
  // 10 Chemical Missions
  {
    id: 'm_chem_1',
    subject: 'chemistry',
    title: 'Tạo kết tủa xanh lam',
    requirement: 'Trộn CuSO₄ với dung dịch NaOH',
    starsReward: 2,
    completed: false,
    hint: 'Kéo lọ CuSO₄ và NaOH vào ống nghiệm.',
  },
  {
    id: 'm_chem_2',
    subject: 'chemistry',
    title: 'Giải phóng khí Hydro H₂',
    requirement: 'Cho kẽm Zn tác dụng với axit HCl',
    starsReward: 2,
    completed: false,
    hint: 'Cho viên kẽm Zn vào ống chứa HCl.',
  },
  {
    id: 'm_chem_3',
    subject: 'chemistry',
    title: 'Chỉ thị Phenolphtalein hóa hồng',
    requirement: 'Nhỏ phenolphtalein vào dung dịch kiềm NaOH',
    starsReward: 2,
    completed: false,
    hint: 'Nhỏ phenolphtalein rồi thêm NaOH.',
  },
  {
    id: 'm_chem_4',
    subject: 'chemistry',
    title: 'Sủi bọt khí CO₂ mãnh liệt',
    requirement: 'Cho muối Na₂CO₃ tác dụng với axit HCl',
    starsReward: 2,
    completed: false,
    hint: 'Na₂CO₃ + HCl giải phóng bọt khí CO₂.',
  },
  {
    id: 'm_chem_5',
    subject: 'chemistry',
    title: 'Điều chế khí Clo Cl₂ vàng lục',
    requirement: 'KMnO₄ tác dụng HCl đặc',
    starsReward: 3,
    completed: false,
    hint: 'KMnO₄ gặp HCl sinh khí vàng lục (lưu ý độc hại).',
  },
  {
    id: 'm_chem_6',
    subject: 'chemistry',
    title: 'Tạo kết tủa BaSO₄ trắng mịn',
    requirement: 'Bari clorua BaCl₂ gặp H₂SO₄',
    starsReward: 2,
    completed: false,
    hint: 'Thử ion sunfat bằng muối BaCl₂.',
  },
  {
    id: 'm_chem_7',
    subject: 'chemistry',
    title: 'Mạ đồng trên hạt kẽm',
    requirement: 'Cho kim loại Zn vào dung dịch CuSO₄',
    starsReward: 2,
    completed: false,
    hint: 'Zn đẩy Cu ra khỏi dung dịch bám đỏ.',
  },
  {
    id: 'm_chem_8',
    subject: 'chemistry',
    title: 'Trung hòa axit - bazơ tỏa nhiệt',
    requirement: 'Trung hòa NaOH với HCl',
    starsReward: 2,
    completed: false,
    hint: 'Phản ứng tỏa nhiệt tăng lên ~49°C.',
  },
  {
    id: 'm_chem_9',
    subject: 'chemistry',
    title: 'Nhận biết gốc Clorua',
    requirement: 'Bạc nitrat AgNO₃ tác dụng HCl',
    starsReward: 2,
    completed: false,
    hint: 'Sinh kết tủa AgCl trắng vón không tan trong axit.',
  },
  {
    id: 'm_chem_10',
    subject: 'chemistry',
    title: 'Khí NO₂ nâu đỏ độc hại',
    requirement: 'Đồng Cu tác dụng axit HNO₃ đặc',
    starsReward: 3,
    completed: false,
    hint: 'Phản ứng sinh khói nâu đỏ cuồn cuộn.',
  },

  // Physics & Math Missions
  {
    id: 'm_phys_1',
    subject: 'physics',
    title: 'Thử thách Dao động điều hòa',
    requirement: 'Tùy chỉnh biên độ A và tần số góc omega',
    starsReward: 2,
    completed: false,
    hint: 'Vào tab Vật lý, kéo thanh trượt biên độ A và tần số góc ω.',
  },
  {
    id: 'm_math_1',
    subject: 'math',
    title: 'Uốn cong đồ thị Parabol',
    requirement: 'Thay đổi hệ số a của đồ thị bậc hai y = ax²',
    starsReward: 2,
    completed: false,
    hint: 'Vào Thư viện 190 bài, mở bài "Đồ thị Parabol y = ax²" (Toán 9) và kéo thanh trượt a.',
  },
];

export interface LeaderboardUser {
  rank: number;
  name: string;
  avatar: string;
  stars: number;
  title: string;
  streakDays: number;
}

export const MOCK_LEADERBOARD: LeaderboardUser[] = [
  { rank: 1, name: 'PhiHanhGia_Nguyen', avatar: '🚀', stars: 240, title: 'Chuyên gia Hóa - Lý - Toán', streakDays: 14 },
  { rank: 2, name: 'MarieCurie_VN', avatar: '👩🔬', stars: 195, title: 'Chuyên gia Hóa - Lý - Toán', streakDays: 9 },
  { rank: 3, name: 'Albert_Tu', avatar: '🪐', stars: 160, title: 'Chuyên gia Hóa - Lý - Toán', streakDays: 8 },
  { rank: 4, name: 'Bạn (Người khám phá)', avatar: '🤖', stars: 18, title: 'Nhà thám hiểm tập sự', streakDays: 3 },
  { rank: 5, name: 'Galileo_99', avatar: '🔭', stars: 85, title: 'Nhà khoa học nhí', streakDays: 5 },
  { rank: 6, name: 'Kepler_Star', avatar: '✨', stars: 72, title: 'Nhà khoa học nhí', streakDays: 4 },
];

export function getUserRank(stars: number): UserRank {
  let highest = USER_RANKS[0];
  for (const r of USER_RANKS) {
    if (stars >= r.minStars) {
      highest = r;
    }
  }
  return highest;
}

export function calculateProgressToNextRank(stars: number): { currentRank: UserRank; nextRank: UserRank | null; progressPercent: number } {
  const currentRank = getUserRank(stars);
  const nextRankIdx = USER_RANKS.findIndex((r) => r.minStars === currentRank.minStars) + 1;
  const nextRank = nextRankIdx < USER_RANKS.length ? USER_RANKS[nextRankIdx] : null;

  if (!nextRank) {
    return { currentRank, nextRank: null, progressPercent: 100 };
  }

  const range = nextRank.minStars - currentRank.minStars;
  const earned = stars - currentRank.minStars;
  const progressPercent = Math.min(100, Math.max(0, Math.round((earned / range) * 100)));

  return { currentRank, nextRank, progressPercent };
}
