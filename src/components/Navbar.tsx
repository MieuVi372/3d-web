import React from 'react';
import { sound } from '../utils/soundEffects';
import { Volume2, VolumeX, Bot, FlaskConical, Box, BookOpen, Atom, Star, Award } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type ActiveTab = 'home' | 'ai' | 'physics' | 'chem_lab' | 'intersection' | 'curriculum';

interface NavbarProps {
  currentTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  /** Tổng số sao hiện có, hiển thị trên nút Nhiệm vụ */
  starsCount: number;
  onOpenMissions: () => void;
  onOpenQuiz: () => void;
}

interface TabConfig {
  id: Exclude<ActiveTab, 'home'>;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  /** Nền khi đang chọn */
  activeClass: string;
  /** Màu biểu tượng khi chưa chọn */
  iconClass: string;
}

// Mỗi tính năng có một màu riêng, dùng xuyên suốt app (nav, trang chủ, tiêu đề từng trang)
const TABS: TabConfig[] = [
  { id: 'ai', label: 'AI giải 3D', shortLabel: 'AI giải', icon: Bot, activeClass: 'bg-ai', iconClass: 'text-ai' },
  { id: 'physics', label: 'Vật lý', shortLabel: 'Vật lý', icon: Atom, activeClass: 'bg-phys', iconClass: 'text-phys' },
  { id: 'chem_lab', label: 'Thí nghiệm Hóa', shortLabel: 'Hóa lab', icon: FlaskConical, activeClass: 'bg-chem', iconClass: 'text-chem' },
  { id: 'intersection', label: 'Giao tuyến', shortLabel: 'Giao tuyến', icon: Box, activeClass: 'bg-geo', iconClass: 'text-geo' },
  { id: 'curriculum', label: 'Thư viện 190 bài', shortLabel: '190 bài', icon: BookOpen, activeClass: 'bg-lib', iconClass: 'text-lib' },
];

/** Logo: hình chóp vẽ kiểu sách giáo khoa (nét liền thấy, nét đứt bị che) */
const BrandMark: React.FC = () => (
  <svg viewBox="0 0 40 40" className="w-9 h-9 sm:w-10 sm:h-10 shrink-0" aria-hidden="true">
    <rect x="0.5" y="0.5" width="39" height="39" rx="11" fill="#1E293B" stroke="rgb(255 255 255 / 0.14)" />
    <path
      d="M16 20 L20 8 M16 20 L8 28 M16 20 L33 23"
      fill="none"
      stroke="#94A3B8"
      strokeWidth="1.4"
      strokeDasharray="2.5 2.5"
      strokeLinecap="round"
    />
    <path
      d="M20 8 L8 28 L25 31 L33 23 Z M20 8 L25 31"
      fill="none"
      stroke="#F1F5F9"
      strokeWidth="1.6"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <circle cx="20" cy="8" r="2.4" fill="#FB923C" />
  </svg>
);

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  soundEnabled,
  onToggleSound,
  starsCount,
  onOpenMissions,
  onOpenQuiz,
}) => {
  const handleSelect = (tab: ActiveTab) => {
    sound.playClick();
    onSelectTab(tab);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-ink/90 backdrop-blur-md border-b border-white/10 px-4 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Thương hiệu */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex items-center gap-2.5 sm:gap-3 text-left group cursor-pointer rounded-xl min-w-0"
          aria-label="EduVerse 3D, về trang chủ"
        >
          <span className="group-hover:scale-105 transition-transform shrink-0">
            <BrandMark />
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-2 text-base font-extrabold tracking-tight text-[#F1F5F9]">
              <span className="truncate">EduVerse 3D</span>
              <span className="hidden sm:inline text-[11px] px-2 py-0.5 rounded-full bg-phys/15 text-phys border border-phys/30 font-semibold">
                Lớp 9–12
              </span>
            </span>
            <span className="hidden sm:block text-[11px] text-slate-400">Toán, Lý, Hóa 3D trực quan</span>
          </span>
        </button>

        {/* 5 tính năng chính (màn hình rộng) */}
        <nav
          aria-label="Tính năng chính"
          className="hidden xl:flex items-center gap-1.5 bg-panel p-1.5 rounded-2xl border border-white/10"
        >
          {TABS.map(({ id, label, icon: Icon, activeClass, iconClass }) => {
            const active = currentTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                aria-current={active ? 'page' : undefined}
                className={`h-11 px-4 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer ${
                  active
                    ? `${activeClass} text-slate-950 font-bold shadow-md`
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-slate-950' : iconClass}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Nhiệm vụ và sao, thử thách, âm thanh */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenMissions();
            }}
            aria-label={`Nhiệm vụ và cấp bậc, bạn có ${starsCount} sao`}
            title="Nhiệm vụ, cấp bậc và bảng xếp hạng"
            className="h-11 px-2.5 sm:px-3 rounded-xl bg-panel border border-lib/30 text-lib hover:bg-slate-700/60 transition-colors flex items-center gap-1.5 cursor-pointer text-xs font-bold"
          >
            <Star className="w-4 h-4 fill-lib" />
            <span className="tabular-nums">{starsCount}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenQuiz();
            }}
            aria-label="Thử thách khoa học"
            title="Thử thách khoa học"
            className="h-11 w-11 sm:w-auto sm:px-3 rounded-xl bg-panel border border-white/10 text-slate-300 hover:text-white hover:bg-slate-700/60 transition-colors flex items-center justify-center gap-1.5 cursor-pointer text-xs"
          >
            <Award className="w-4 h-4 text-ai" />
            <span className="hidden sm:inline text-[11px]">Thử thách</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label="Âm thanh"
            aria-pressed={soundEnabled}
            title={soundEnabled ? 'Âm thanh: đang bật' : 'Âm thanh: đang tắt'}
            className="h-11 w-11 sm:w-auto sm:px-3 rounded-xl bg-panel border border-white/10 text-slate-300 hover:text-white hover:bg-slate-700/60 transition-colors flex items-center justify-center gap-1.5 cursor-pointer text-xs"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-slate-200" />
                <span className="hidden sm:inline text-[11px]">Bật</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4 text-slate-500" />
                <span className="hidden sm:inline text-[11px] text-slate-500">Tắt</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Điều hướng cho điện thoại và máy tính bảng */}
      <nav
        aria-label="Tính năng chính (thu gọn)"
        className="flex xl:hidden items-center justify-between gap-1 mt-2.5 pt-2 border-t border-white/10"
      >
        {TABS.map(({ id, shortLabel, icon: Icon, activeClass }) => {
          const active = currentTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex-1 min-w-0 h-12 rounded-lg text-[10px] sm:text-[11px] font-semibold transition-colors flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                active ? `${activeClass} text-slate-950 font-bold` : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full px-0.5">{shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
