/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Navbar, ActiveTab } from './components/Navbar';
import { AiProblemSolver } from './components/AiProblemSolver';
import { VirtualChemistryLab } from './components/VirtualChemistryLab';
import { MathIntersection3D } from './components/MathIntersection3D';
import { Curriculum190Explorer } from './components/Curriculum190Explorer';
import { sound } from './utils/soundEffects';
import { Bot, FlaskConical, Box, BookOpen, Sparkles, ArrowRight, CornerDownLeft } from 'lucide-react';

export default function App() {
  const [currentTab, setCurrentTab] = useState<ActiveTab>('home');
  const [homeInputText, setHomeInputText] = useState<string>(
    'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Gọi M là trung điểm SC. Tìm giao tuyến của (ABM) và (SBD).'
  );
  const [activeAiPrompt, setActiveAiPrompt] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Auto-route check via URL params (?tab=ai or ?tab=chem_lab, etc.)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam && ['ai', 'chem_lab', 'intersection', 'curriculum'].includes(tabParam)) {
      setCurrentTab(tabParam as ActiveTab);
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

  return (
    <div className="min-h-screen bg-[#0F172A] text-[#F1F5F9] flex flex-col selection:bg-[#FB923C] selection:text-slate-950 font-sans">
      {/* Top Navbar */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={handleSelectTab}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6 pb-16 flex flex-col">
        {/* ========================================================================= */}
        {/* 1. TRANG CHỦ BỐ CỤC (1 MÀN HÌNH GỌN GÀNG) */}
        {/* ========================================================================= */}
        {currentTab === 'home' && (
          <section className="flex-1 flex flex-col items-center justify-center my-auto py-6 sm:py-10 max-w-4xl mx-auto w-full animate-fade-in gap-8">
            {/* Header Brand */}
            <div className="flex flex-col items-center text-center gap-2">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-[#FB923C] p-0.5 shadow-xl shadow-[#FB923C]/20 flex items-center justify-center mb-1">
                <div className="w-full h-full bg-[#0F172A] rounded-[14px] flex items-center justify-center text-2xl font-black text-white">
                  3D
                </div>
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white">
                EDUVERSE 3D
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm max-w-xl leading-relaxed">
                Nền tảng học Toán • Lý • Hóa bằng hình học & mô phỏng 3D trực quan dành cho học sinh Lớp 9 - 12
              </p>
            </div>

            {/* Ô Nhập Đề Lớn Ở Giữa */}
            <div className="w-full p-6 sm:p-8 rounded-3xl bg-[#1E293B] border border-white/10 shadow-2xl flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <label className="text-xs sm:text-sm font-bold text-slate-200 flex items-center gap-2">
                  <Bot className="w-4 h-4 text-[#FB923C]" />
                  <span>Dán hoặc gõ đề bài cần giải:</span>
                </label>
                <span className="text-[11px] text-slate-400">Toán • Lý • Hóa (Lớp 9-12)</span>
              </div>

              <div className="relative">
                <textarea
                  value={homeInputText}
                  onChange={(e) => setHomeInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                      handleSolveFromHome();
                    }
                  }}
                  rows={4}
                  placeholder="Dán đề bài vào đây... (Ví dụ: Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Gọi M là trung điểm SC. Tìm giao tuyến của (ABM) và (SBD)...)"
                  className="w-full bg-[#0F172A] text-white placeholder-slate-400 rounded-xl p-4 text-xs sm:text-sm border border-white/10 focus:outline-none focus:border-[#FB923C] focus:ring-1 focus:ring-[#FB923C] transition resize-none leading-relaxed"
                />
              </div>

              {/* Nút [🤖 AI GIẢI] */}
              <button
                onClick={handleSolveFromHome}
                disabled={!homeInputText.trim()}
                className="h-11 w-full rounded-xl bg-[#FB923C] hover:bg-orange-400 text-slate-950 font-extrabold text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-[#FB923C]/25 active:scale-95 disabled:opacity-50"
              >
                <Bot className="w-5 h-5" />
                <span>🤖 AI GIẢI 3D NGAY</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Chip Đề Bài Mẫu Chuẩn */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/5">
                <span className="text-xs text-slate-400 font-medium">Gợi ý đề nhanh:</span>
                {[
                  {
                    label: '📐 Hình chóp S.ABCD',
                    grade: 'Toán 11',
                    prompt: 'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành. Gọi M là trung điểm SC. Tìm giao tuyến của (ABM) và (SBD).',
                  },
                  {
                    label: '⚡ Con lắc lò xo',
                    grade: 'Lý 12',
                    prompt: 'Một con lắc lò xo dao động với A = 5cm, ω = 2π rad/s, φ = π/3 rad, viết phương trình dao động x(t) và tính vận tốc cực đại.',
                  },
                  {
                    label: '📊 Parabol y = ax²',
                    grade: 'Toán 9-10',
                    prompt: 'Cho hàm số bậc hai y = x² - 4x + 3. Xác định tọa độ đỉnh I, trục đối xứng và bảng biến thiên.',
                  },
                  {
                    label: '🧪 Phản ứng H₂O',
                    grade: 'Hóa 10',
                    prompt: 'Cân bằng phương trình phản ứng đốt cháy khí Hydro trong khí Oxy tạo thành nước: H2 + O2 -> H2O.',
                  },
                ].map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelectSample(item.prompt)}
                    className="px-3 py-1.5 rounded-xl bg-[#0F172A] hover:bg-white/10 border border-white/5 hover:border-[#FB923C]/40 text-xs text-slate-300 hover:text-white transition active:scale-95 flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{item.label}</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-950/90 text-cyan-300 font-mono">
                      {item.grade}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Dòng "Hoặc chọn:" với 3 nút chức năng trực tiếp */}
            <div className="w-full flex flex-col items-center gap-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Hoặc chọn tính năng trực tiếp:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full">
                {/* 1. Thí nghiệm Hóa */}
                <button
                  onClick={() => {
                    sound.playClick();
                    handleSelectTab('chem_lab');
                  }}
                  className="h-11 px-4 rounded-xl bg-[#1E293B] hover:bg-slate-800 border border-[#86EFAC]/30 text-[#86EFAC] font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-md active:scale-95"
                >
                  <FlaskConical className="w-4 h-4 text-[#86EFAC]" />
                  <span>🧪 Thí Nghiệm Hóa</span>
                </button>

                {/* 2. Giao Tuyến */}
                <button
                  onClick={() => {
                    sound.playClick();
                    handleSelectTab('intersection');
                  }}
                  className="h-11 px-4 rounded-xl bg-[#1E293B] hover:bg-slate-800 border border-[#7DD3FC]/30 text-[#7DD3FC] font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-md active:scale-95"
                >
                  <Box className="w-4 h-4 text-[#7DD3FC]" />
                  <span>📐 Giao Tuyến</span>
                </button>

                {/* 3. Thư viện bài học */}
                <button
                  onClick={() => {
                    sound.playClick();
                    handleSelectTab('curriculum');
                  }}
                  className="h-11 px-4 rounded-xl bg-[#1E293B] hover:bg-slate-800 border border-amber-400/30 text-amber-300 font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer shadow-md active:scale-95"
                >
                  <BookOpen className="w-4 h-4 text-amber-300" />
                  <span>📚 Thư Viện Bài Học</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ========================================================================= */}
        {/* TÍNH NĂNG 1: NHẬP ĐỀ → AI VẼ 3D + GIẢI */}
        {/* ========================================================================= */}
        {currentTab === 'ai' && (
          <section className="flex flex-col gap-4 animate-fade-in w-full">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <button
                onClick={() => handleSelectTab('home')}
                className="hover:text-white transition flex items-center gap-1.5 cursor-pointer"
              >
                <span>← Về trang chủ</span>
              </button>
              <span className="text-[#FB923C] font-semibold">Tính năng 1: AI Vẽ 3D & Viết Giải</span>
            </div>
            <AiProblemSolver initialPrompt={activeAiPrompt} />
          </section>
        )}

        {/* ========================================================================= */}
        {/* TÍNH NĂNG 2: PHÒNG THÍ NGHIỆM HÓA */}
        {/* ========================================================================= */}
        {currentTab === 'chem_lab' && (
          <section className="flex flex-col gap-4 animate-fade-in w-full">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <button
                onClick={() => handleSelectTab('home')}
                className="hover:text-white transition flex items-center gap-1.5 cursor-pointer"
              >
                <span>← Về trang chủ</span>
              </button>
              <span className="text-[#86EFAC] font-semibold">Tính năng 2: Phòng Thí Nghiệm Hóa Học 3D</span>
            </div>
            <VirtualChemistryLab />
          </section>
        )}

        {/* ========================================================================= */}
        {/* TÍNH NĂNG 3: GIAO TUYẾN */}
        {/* ========================================================================= */}
        {currentTab === 'intersection' && (
          <section className="flex flex-col gap-4 animate-fade-in w-full">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <button
                onClick={() => handleSelectTab('home')}
                className="hover:text-white transition flex items-center gap-1.5 cursor-pointer"
              >
                <span>← Về trang chủ</span>
              </button>
              <span className="text-[#7DD3FC] font-semibold">Tính năng 3: Giao Tuyến & Hình Học Không Gian</span>
            </div>
            <MathIntersection3D />
          </section>
        )}

        {/* ========================================================================= */}
        {/* TÍNH NĂNG 4: THƯ VIỆN BÀI 3D (190 BÀI) */}
        {/* ========================================================================= */}
        {currentTab === 'curriculum' && (
          <section className="flex flex-col gap-4 animate-fade-in w-full">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <button
                onClick={() => handleSelectTab('home')}
                className="hover:text-white transition flex items-center gap-1.5 cursor-pointer"
              >
                <span>← Về trang chủ</span>
              </button>
              <span className="text-amber-300 font-semibold">Tính năng 4: Thư Viện 190 Bài Học 3D</span>
            </div>
            <Curriculum190Explorer />
          </section>
        )}
      </main>

      {/* Clean Minimalist Footer */}
      <footer className="border-t border-white/10 bg-[#0F172A] py-5 px-4 text-center text-xs text-slate-500">
        <p>
          EDUVERSE 3D • Nền tảng học Toán Lý Hóa 3D Lớp 9 - 12 • Chuẩn 8 Quy Tắc Vàng 3D
        </p>
      </footer>
    </div>
  );
}
