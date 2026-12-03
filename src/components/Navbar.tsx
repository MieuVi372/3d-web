import React from 'react';
import { sound } from '../utils/soundEffects';
import { Volume2, VolumeX, Bot, FlaskConical, Box, BookOpen } from 'lucide-react';

export type ActiveTab = 'home' | 'ai' | 'chem_lab' | 'intersection' | 'curriculum';

interface NavbarProps {
  currentTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onSelectTab,
  soundEnabled,
  onToggleSound,
}) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-[#0F172A]/90 backdrop-blur-md border-b border-white/10 px-4 lg:px-8 py-3 transition-all">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand / Logo */}
        <button
          onClick={() => {
            sound.playClick();
            onSelectTab('home');
          }}
          className="flex items-center gap-3 text-left group focus:outline-none cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-[#FB923C] p-0.5 shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition">
            <div className="w-full h-full bg-[#0F172A] rounded-[10px] flex items-center justify-center text-lg font-black text-white">
              E3D
            </div>
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-[#F1F5F9] flex items-center gap-2">
              <span>EDUVERSE 3D</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FB923C]/20 text-[#FB923C] font-mono border border-[#FB923C]/30 font-semibold">
                Lớp 9-12
              </span>
            </h1>
            <p className="text-[11px] text-slate-400">Toán • Lý • Hóa 3D Trực Quan</p>
          </div>
        </button>

        {/* 4 Core Tabs Navigation */}
        <nav aria-label="4 Tính năng chính" className="hidden md:flex items-center gap-1.5 bg-[#1E293B] p-1.5 rounded-xl border border-white/10">
          {/* Tab 1: AI Giải */}
          <button
            onClick={() => {
              sound.playClick();
              onSelectTab('ai');
            }}
            className={`h-11 px-4 rounded-xl text-xs font-semibold transition flex items-center gap-2 cursor-pointer ${
              currentTab === 'ai'
                ? 'bg-[#FB923C] text-slate-950 font-bold shadow-md'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>AI Giải 3D</span>
          </button>

          {/* Tab 2: Thí nghiệm Hóa */}
          <button
            onClick={() => {
              sound.playClick();
              onSelectTab('chem_lab');
            }}
            className={`h-11 px-4 rounded-xl text-xs font-semibold transition flex items-center gap-2 cursor-pointer ${
              currentTab === 'chem_lab'
                ? 'bg-[#86EFAC] text-slate-950 font-bold shadow-md'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <FlaskConical className="w-4 h-4 text-emerald-400" />
            <span>Thí Nghiệm Hóa</span>
          </button>

          {/* Tab 3: Giao Tuyến */}
          <button
            onClick={() => {
              sound.playClick();
              onSelectTab('intersection');
            }}
            className={`h-11 px-4 rounded-xl text-xs font-semibold transition flex items-center gap-2 cursor-pointer ${
              currentTab === 'intersection'
                ? 'bg-[#7DD3FC] text-slate-950 font-bold shadow-md'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Box className="w-4 h-4 text-cyan-400" />
            <span>Giao Tuyến</span>
          </button>

          {/* Tab 4: Thư viện 190 Bài */}
          <button
            onClick={() => {
              sound.playClick();
              onSelectTab('curriculum');
            }}
            className={`h-11 px-4 rounded-xl text-xs font-semibold transition flex items-center gap-2 cursor-pointer ${
              currentTab === 'curriculum'
                ? 'bg-amber-400 text-slate-950 font-bold shadow-md'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <BookOpen className="w-4 h-4 text-amber-300" />
            <span>Thư Viện 190 Bài</span>
          </button>
        </nav>

        {/* Action Controls Right: Sound Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
            className="h-11 px-3 rounded-xl bg-[#1E293B] border border-white/10 text-slate-300 hover:text-white hover:bg-slate-700/60 transition flex items-center gap-1.5 cursor-pointer text-xs"
            title={soundEnabled ? 'Âm thanh: Đang bật' : 'Âm thanh: Đang tắt'}
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-4 h-4 text-[#FB923C]" />
                <span className="hidden sm:inline font-mono text-[11px]">Bật</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4 text-slate-500" />
                <span className="hidden sm:inline font-mono text-[11px] text-slate-500">Tắt</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Nav Bar */}
      <nav aria-label="Mobile Navigation" className="flex md:hidden items-center justify-between gap-1 mt-2.5 pt-2 border-t border-white/10">
        <button
          onClick={() => { sound.playClick(); onSelectTab('ai'); }}
          className={`flex-1 h-9 rounded-lg text-[11px] font-semibold transition flex items-center justify-center gap-1 ${
            currentTab === 'ai' ? 'bg-[#FB923C] text-slate-950 font-bold' : 'text-slate-400'
          }`}
        >
          <Bot className="w-3.5 h-3.5" />
          <span>AI Giải</span>
        </button>
        <button
          onClick={() => { sound.playClick(); onSelectTab('chem_lab'); }}
          className={`flex-1 h-9 rounded-lg text-[11px] font-semibold transition flex items-center justify-center gap-1 ${
            currentTab === 'chem_lab' ? 'bg-[#86EFAC] text-slate-950 font-bold' : 'text-slate-400'
          }`}
        >
          <FlaskConical className="w-3.5 h-3.5" />
          <span>Hóa Lab</span>
        </button>
        <button
          onClick={() => { sound.playClick(); onSelectTab('intersection'); }}
          className={`flex-1 h-9 rounded-lg text-[11px] font-semibold transition flex items-center justify-center gap-1 ${
            currentTab === 'intersection' ? 'bg-[#7DD3FC] text-slate-950 font-bold' : 'text-slate-400'
          }`}
        >
          <Box className="w-3.5 h-3.5" />
          <span>Giao Tuyến</span>
        </button>
        <button
          onClick={() => { sound.playClick(); onSelectTab('curriculum'); }}
          className={`flex-1 h-9 rounded-lg text-[11px] font-semibold transition flex items-center justify-center gap-1 ${
            currentTab === 'curriculum' ? 'bg-amber-400 text-slate-950 font-bold' : 'text-slate-400'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>190 Bài</span>
        </button>
      </nav>
    </header>
  );
};
