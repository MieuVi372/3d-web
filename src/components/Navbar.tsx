import React from 'react';
import { sound } from '../utils/soundEffects';
import { Volume2, VolumeX, Bot, FlaskConical, Box, BookOpen } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type ActiveTab = 'home' | 'ai' | 'chem_lab' | 'intersection' | 'curriculum';

interface NavbarProps {
  currentTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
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
  { id: 'ai', label: 'AI giải 3D', shortLabel: 'AI giải', icon: Bot, activeClass: 'bg-phys', iconClass: 'text-phys' },
  { id: 'chem_lab', label: 'Thí nghiệm Hóa', shortLabel: 'Hóa lab', icon: FlaskConical, activeClass: 'bg-chem', iconClass: 'text-chem' },
  { id: 'intersection', label: 'Giao tuyến', shortLabel: 'Giao tuyến', icon: Box, activeClass: 'bg-geo', iconClass: 'text-geo' },
  { id: 'curriculum', label: 'Thư viện 190 bài', shortLabel: '190 bài', icon: BookOpen, activeClass: 'bg-lib', iconClass: 'text-lib' },
];

/** Logo: hình chóp vẽ kiểu sách giáo khoa (nét liền thấy, nét đứt bị che) */
const BrandMark: React.FC = () => (
  <svg viewBox="0 0 40 40" className="w-10 h-10 shrink-0" aria-hidden="true">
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
}) => {
  const handleSelect = (tab: ActiveTab) => {
    sound.playClick();
    onSelectTab(tab);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-ink/90 backdrop-blur-md border-b border-white/10 px-4 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Thương hiệu */}
        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="flex items-center gap-3 text-left group cursor-pointer rounded-xl"
          aria-label="EduVerse 3D, về trang chủ"
        >
          <span className="group-hover:scale-105 transition-transform">
            <BrandMark />
          </span>
          <span>
            <span className="flex items-center gap-2 text-base font-extrabold tracking-tight text-[#F1F5F9]">
              EduVerse 3D
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-phys/15 text-phys border border-phys/30 font-semibold">
                Lớp 9–12
              </span>
            </span>
            <span className="block text-[11px] text-slate-400">Toán, Lý, Hóa 3D trực quan</span>
          </span>
        </button>

        {/* 4 tính năng chính (desktop) */}
        <nav
          aria-label="Tính năng chính"
          className="hidden md:flex items-center gap-1.5 bg-panel p-1.5 rounded-2xl border border-white/10"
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

        {/* Bật/tắt âm thanh */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label="Âm thanh"
            aria-pressed={soundEnabled}
            title={soundEnabled ? 'Âm thanh: đang bật' : 'Âm thanh: đang tắt'}
            className="h-11 px-3 rounded-xl bg-panel border border-white/10 text-slate-300 hover:text-white hover:bg-slate-700/60 transition-colors flex items-center gap-1.5 cursor-pointer text-xs"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-phys" />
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

      {/* Điều hướng mobile */}
      <nav
        aria-label="Tính năng chính (di động)"
        className="flex md:hidden items-center justify-between gap-1 mt-2.5 pt-2 border-t border-white/10"
      >
        {TABS.map(({ id, shortLabel, icon: Icon, activeClass }) => {
          const active = currentTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex-1 h-11 rounded-lg text-[11px] font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer ${
                active ? `${activeClass} text-slate-950 font-bold` : 'text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
