/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Navbar, ActiveTab } from './components/Navbar';
import { Footer } from './components/layout/Footer';
import { sound } from './utils/soundEffects';
import { Bot, FlaskConical, Box, BookOpen, ArrowRight, Volume2, VolumeX } from 'lucide-react';

// Lazy load heavy 3D modules for < 1.5s Home load and clean code splitting
const loadAiSolver = () => import('./components/AiProblemSolver').then((m) => ({ default: m.AiProblemSolver }));
const loadChemLab = () => import('./components/VirtualChemistryLab').then((m) => ({ default: m.VirtualChemistryLab }));
const loadMathIntersection = () =>
  import('./components/MathIntersection3D').then((m) => ({ default: m.MathIntersection3D }));
const loadCurriculum190 = () =>
  import('./components/Curriculum190Explorer').then((m) => ({ default: m.Curriculum190Explorer }));

const AiProblemSolver = lazy(loadAiSolver);
const VirtualChemistryLab = lazy(loadChemLab);
const MathIntersection3D = lazy(loadMathIntersection);
const Curriculum190Explorer = lazy(loadCurriculum190);

const ModuleSkeleton: React.FC = () => (
  <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
    <div className="lg:col-span-5 h-72 rounded-2xl bg-[#1E293B] border border-white/10" />
    <div className="lg:col-span-7 h-96 rounded-2xl bg-[#1E293B] border border-white/10" />
  </div>
);

export default function App() {
  const [currentTab, setCurrentTab] = useState<ActiveTab>('home');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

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

  const HOME_FEATURES = [
    {
      tab: 'ai' as const,
      prefetch: loadAiSolver,
      badge: 'Bước 1 → 5 Gia Sư 3D',
      title: '🤖 AI GIẢI BÀI TẬP',
      subtitle: 'Nhập đề hoặc tải ảnh → AI tóm tắt 3 dòng → dựng 3D → giải từng bước dễ hiểu.',
      borderClass: 'border-[#FB923C]/40 hover:border-[#FB923C]',
      accentText: 'text-[#FB923C]',
      btnBg: 'bg-[#FB923C] text-slate-950',
      icon: <Bot className="w-6 h-6 text-[#FB923C]" />,
    },
    {
      tab: 'chem_lab' as const,
      prefetch: loadChemLab,
      badge: '12 Hóa Chất • 5 Hiệu Ứng',
      title: '🧪 THÍ NGHIỆM HÓA',
      subtitle: 'Kéo chất vào ống nghiệm 4 lớp → AI tự nhận phản ứng, sủi bọt, kết tủa & ghi sổ tay.',
      borderClass: 'border-[#86EFAC]/40 hover:border-[#86EFAC]',
      accentText: 'text-[#86EFAC]',
      btnBg: 'bg-[#86EFAC] text-slate-950',
      icon: <FlaskConical className="w-6 h-6 text-[#86EFAC]" />,
    },
    {
      tab: 'intersection' as const,
      prefetch: loadMathIntersection,
      badge: 'Nền Trắng • Vẽ Tay • Menelaus',
      title: '📐 TOÁN HÌNH 3D',
      subtitle: 'Vẽ tay, AI dựng 4 khối, tự đánh dấu vuông góc & trung trực, chiếu phẳng Menelaus 2D.',
      borderClass: 'border-[#7DD3FC]/40 hover:border-[#7DD3FC]',
      accentText: 'text-[#7DD3FC]',
      btnBg: 'bg-[#7DD3FC] text-slate-950',
      icon: <Box className="w-6 h-6 text-[#7DD3FC]" />,
    },
    {
      tab: 'curriculum' as const,
      prefetch: loadCurriculum190,
      badge: 'Toán 60 • Lý 70 • Hóa 60',
      title: '📚 THƯ VIỆN 190 BÀI',
      subtitle: '190 mô hình 3D tự xoay 15°/giây phân theo Lớp 9-12 kèm thanh trượt tham số thực.',
      borderClass: 'border-amber-400/40 hover:border-amber-400',
      accentText: 'text-amber-300',
      btnBg: 'bg-amber-300 text-slate-950',
      icon: <BookOpen className="w-6 h-6 text-amber-300" />,
    },
  ];

  return (
    <div
      className={`min-h-screen flex flex-col selection:bg-[#FB923C] selection:text-slate-950 font-sans ${
        currentTab === 'chem_lab' ? 'bg-[#F8FAFC] text-slate-900' : 'bg-[#0F172A] text-[#F1F5F9]'
      }`}
    >
      {currentTab !== 'chem_lab' && (
        <Navbar
          currentTab={currentTab}
          onSelectTab={handleSelectTab}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
        />
      )}

      <main
        className={
          currentTab === 'chem_lab'
            ? 'flex-1 w-full max-w-6xl mx-auto px-3 py-2 flex flex-col gap-2'
            : 'flex-1 max-w-7xl w-full mx-auto px-4 lg:px-8 py-6 pb-16 flex flex-col'
        }
      >
        {/* TRANG CHỦ TỐI GIẢN — 4 NÚT LỚN DẪN VÀO 4 TÍNH NĂNG */}
        {currentTab === 'home' && (
          <section className="flex-1 flex flex-col items-center justify-center my-auto py-8 sm:py-12 max-w-4xl mx-auto w-full gap-8">
            <div className="flex flex-col items-center text-center gap-2.5">
              <div className="w-14 h-14 rounded-2xl bg-[#1E293B] border border-white/10 shadow-md flex items-center justify-center text-2xl font-black text-white">
                3D
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white">
                EDUVERSE 3D
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm max-w-xl leading-relaxed">
                "Không dạy bằng công thức khô khan — dạy bằng trải nghiệm trực quan." • Dành cho học sinh Lớp 9–12
              </p>
            </div>

            {/* 4 Big Primary Feature Cards (2x2 Grid) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
              {HOME_FEATURES.map((feat) => (
                <button
                  key={feat.tab}
                  onMouseEnter={() => {
                    void feat.prefetch();
                  }}
                  onClick={() => {
                    sound.playClick();
                    handleSelectTab(feat.tab);
                  }}
                  className={`text-left p-6 rounded-2xl bg-[#1E293B] hover:bg-slate-800/90 border ${feat.borderClass} transition flex flex-col justify-between gap-4 min-h-[168px] shadow-[0_2px_8px_rgba(0,0,0,0.06)] active:scale-[0.99] cursor-pointer group`}
                >
                  <div className="flex items-start justify-between gap-3 w-full">
                    <div className="w-12 h-12 rounded-xl bg-[#0F172A] border border-white/10 flex items-center justify-center shrink-0">
                      {feat.icon}
                    </div>
                    <span className={`text-[11px] font-mono font-semibold px-2.5 py-1 rounded-full bg-[#0F172A] border border-white/10 ${feat.accentText}`}>
                      {feat.badge}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h2 className={`text-lg font-extrabold tracking-tight ${feat.accentText} flex items-center justify-between`}>
                      <span>{feat.title}</span>
                      <ArrowRight className="w-4 h-4 opacity-70 group-hover:translate-x-1 transition-transform" />
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {feat.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* TÍNH NĂNG 1: AI GIẢI BÀI TẬP */}
        {currentTab === 'ai' && (
          <section className="flex flex-col gap-4 w-full">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <button
                onClick={() => handleSelectTab('home')}
                className="hover:text-white transition flex items-center gap-1.5 cursor-pointer"
              >
                <span>← Về trang chủ</span>
              </button>
              <span className="text-[#FB923C] font-semibold">Tính năng 1: AI Giải Bài Tập 3D</span>
            </div>
            <Suspense fallback={<ModuleSkeleton />}>
              <AiProblemSolver />
            </Suspense>
          </section>
        )}

        {/* HÓA HỌC 3D — PHÒNG THÍ NGHIỆM NỀN SÁNG #F8FAFC */}
        {currentTab === 'chem_lab' && (
          <section className="flex flex-col gap-2 w-full">
            <div className="h-9 flex items-center justify-between text-xs text-slate-600">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => handleSelectTab('home')}
                  className="hover:text-slate-950 font-medium transition flex items-center gap-1 cursor-pointer"
                >
                  <span>← Trang chủ</span>
                </button>
                <span className="text-slate-300">|</span>
                <h1 className="text-[16px] font-bold text-slate-900 tracking-tight">Hóa học</h1>
              </div>
              <button
                onClick={handleToggleSound}
                title={soundEnabled ? 'Tắt âm thanh phản ứng' : 'Bật âm thanh phản ứng'}
                aria-label={soundEnabled ? 'Tắt âm thanh phản ứng' : 'Bật âm thanh phản ứng'}
                className="w-8 h-8 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 shadow-xs flex items-center justify-center text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>
            <Suspense fallback={<ModuleSkeleton />}>
              <VirtualChemistryLab />
            </Suspense>
          </section>
        )}

        {/* TÍNH NĂNG 3: TOÁN HÌNH 3D */}
        {currentTab === 'intersection' && (
          <section className="flex flex-col gap-4 w-full">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <button
                onClick={() => handleSelectTab('home')}
                className="hover:text-white transition flex items-center gap-1.5 cursor-pointer"
              >
                <span>← Về trang chủ</span>
              </button>
              <span className="text-[#7DD3FC] font-semibold">Tính năng 3: Toán Hình 3D (Nền Trắng)</span>
            </div>
            <Suspense fallback={<ModuleSkeleton />}>
              <MathIntersection3D />
            </Suspense>
          </section>
        )}

        {/* TÍNH NĂNG 4: THƯ VIỆN BÀI HỌC */}
        {currentTab === 'curriculum' && (
          <section className="flex flex-col gap-4 w-full">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <button
                onClick={() => handleSelectTab('home')}
                className="hover:text-white transition flex items-center gap-1.5 cursor-pointer"
              >
                <span>← Về trang chủ</span>
              </button>
              <span className="text-amber-300 font-semibold">Tính năng 4: Thư Viện 190 Bài Học 3D</span>
            </div>
            <Suspense fallback={<ModuleSkeleton />}>
              <Curriculum190Explorer />
            </Suspense>
          </section>
        )}
      </main>

      {currentTab !== 'chem_lab' && <Footer />}
    </div>
  );
}
