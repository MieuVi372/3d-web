import React, { useState, useEffect } from 'react';
import { sound } from '../utils/soundEffects';
import { ChevronDown, ChevronUp, Eye, Compass, BookOpen, Sparkles, Award } from 'lucide-react';

interface ControlOverlayProps {
  currentRealm: 'hero' | 'math' | 'physics' | 'chemistry' | 'ai' | 'curriculum';
  onSelectRealm: (realm: 'hero' | 'math' | 'physics' | 'chemistry' | 'ai' | 'curriculum') => void;
  onOpenFormula: (formulaId: string) => void;
  onOpenQuiz: () => void;
}

export const ControlOverlay: React.FC<ControlOverlayProps> = ({
  currentRealm,
  onSelectRealm,
  onOpenFormula,
  onOpenQuiz,
}) => {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  // Keyboard shortcut 'H' to toggle dock
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setIsCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-30 transition-all duration-300 max-w-[min(960px,95vw)] w-full flex flex-col items-center ${
        isCollapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
      }`}
    >
      {/* Collapse / Expand Toggle Tab */}
      <button
        onClick={() => {
          sound.playClick();
          setIsCollapsed(!isCollapsed);
        }}
        aria-label={isCollapsed ? 'Mở thanh điều khiển' : 'Thu gọn thanh điều khiển'}
        className="flex items-center gap-1.5 px-3.5 py-1 rounded-t-xl bg-slate-900/90 hover:bg-slate-800 text-[11px] font-semibold text-slate-300 border-t border-x border-white/10 shadow-lg backdrop-blur-md"
      >
        {isCollapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5 text-cyan-400" />
            <span>Hiện Điều Khiển (Phím H)</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            <span>Chế Độ Điện Ảnh (Ẩn - Phím H)</span>
          </>
        )}
      </button>

      {/* Dock Container */}
      <div className="w-full bg-slate-900/90 border border-white/15 rounded-2xl p-2.5 sm:p-3 shadow-2xl backdrop-blur-md flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Left: Quick Realm Switchers */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
          <span className="text-[11px] text-slate-400 uppercase font-semibold mr-1 hidden sm:inline">Khu vực:</span>
          <button
            onClick={() => { sound.playClick(); onSelectRealm('hero'); }}
            className={`px-3 py-1.5 rounded-xl font-medium transition ${
              currentRealm === 'hero' ? 'bg-indigo-600 text-white' : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            🌌 Tổng quan
          </button>
          <button
            onClick={() => { sound.playClick(); onSelectRealm('ai'); }}
            className={`px-3 py-1.5 rounded-xl font-medium transition ${
              currentRealm === 'ai' ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-800/60 text-cyan-300 hover:bg-slate-800'
            }`}
          >
            🤖 EduVerse AI
          </button>
          <button
            onClick={() => { sound.playClick(); onSelectRealm('math'); }}
            className={`px-3 py-1.5 rounded-xl font-medium transition ${
              currentRealm === 'math' ? 'bg-blue-600 text-white' : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            📐 Toán
          </button>
          <button
            onClick={() => { sound.playClick(); onSelectRealm('physics'); }}
            className={`px-3 py-1.5 rounded-xl font-medium transition ${
              currentRealm === 'physics' ? 'bg-rose-600 text-white' : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            ⚡ Lý
          </button>
          <button
            onClick={() => { sound.playClick(); onSelectRealm('chemistry'); }}
            className={`px-3 py-1.5 rounded-xl font-medium transition ${
              currentRealm === 'chemistry' ? 'bg-emerald-600 text-white' : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800'
            }`}
          >
            🧪 Hóa
          </button>
        </div>

        {/* Center: Highlight Formulas Quick Access */}
        <div className="hidden lg:flex items-center gap-1.5">
          <button
            onClick={() => { sound.playClick(); onOpenFormula('math-rectangle-area'); }}
            className="px-2.5 py-1.5 rounded-lg bg-cyan-950/50 hover:bg-cyan-900/60 text-cyan-300 border border-cyan-500/30 text-[11px]"
          >
            S = a × b
          </button>
          <button
            onClick={() => { sound.playClick(); onOpenFormula('phys-newton-second'); }}
            className="px-2.5 py-1.5 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-500/30 text-[11px]"
          >
            F = m · a
          </button>
          <button
            onClick={() => { sound.playClick(); onOpenFormula('chem-water-synthesis'); }}
            className="px-2.5 py-1.5 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/30 text-[11px]"
          >
            2H₂ + O₂ → 2H₂O
          </button>
        </div>

        {/* Right: Quiz Quick Challenge & Info */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => { sound.playSuccess(); onOpenQuiz(); }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs shadow-md"
          >
            <Award className="w-3.5 h-3.5" />
            <span>Quiz 3 Môn</span>
          </button>
        </div>
      </div>
    </div>
  );
};