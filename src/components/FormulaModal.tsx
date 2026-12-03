import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FORMULAS_DATA, FormulaItem } from '../data/formulasData';
import { sound } from '../utils/soundEffects';
import { X, Sparkles, Sliders, CheckCircle2, RotateCcw, Lightbulb, ChevronRight } from 'lucide-react';

interface FormulaModalProps {
  formulaId: string | null;
  onClose: () => void;
}

export const FormulaModal: React.FC<FormulaModalProps> = ({ formulaId, onClose }) => {
  const formula: FormulaItem | undefined = FORMULAS_DATA.find((f) => f.id === formulaId);

  // Dynamic variable states initialized with default values
  const [varValues, setVarValues] = useState<Record<string, number>>(() => {
    if (!formula) return {};
    const init: Record<string, number> = {};
    formula.variables.forEach((v) => {
      init[v.symbol] = v.defaultValue;
    });
    return init;
  });

  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);
  const [isExploded, setIsExploded] = useState<boolean>(false);

  if (!formula) return null;

  const handleSliderChange = (symbol: string, val: number) => {
    sound.playClick();
    setVarValues((prev) => {
      const next = { ...prev, [symbol]: val };
      // Update dependent result if standard formula
      if (formula.id === 'math-rectangle-area' && (symbol === 'a' || symbol === 'b')) {
        next['S'] = (next['a'] ?? 5) * (next['b'] ?? 3);
      } else if (formula.id === 'math-cube-volume' && symbol === 'a') {
        next['V'] = Math.pow(next['a'] ?? 3, 3);
      } else if (formula.id === 'phys-ohms-law' && (symbol === 'U' || symbol === 'R')) {
        const u = next['U'] ?? 12;
        const r = next['R'] ?? 4;
        next['I'] = Number((u / r).toFixed(1));
      } else if (formula.id === 'phys-newton-second' && (symbol === 'm' || symbol === 'a')) {
        next['F'] = Number(((next['m'] ?? 5) * (next['a'] ?? 2)).toFixed(1));
      }
      return next;
    });
  };

  const handleReset = () => {
    sound.playClick();
    const init: Record<string, number> = {};
    formula.variables.forEach((v) => {
      init[v.symbol] = v.defaultValue;
    });
    setVarValues(init);
    setActiveStepIndex(0);
    setIsExploded(false);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
        {/* Backdrop blur glassmorphism */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
        />

        {/* Modal Window Container */}
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 20 }}
          className="relative w-full max-w-4xl bg-slate-900/95 border border-white/20 rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[92vh]"
        >
          {/* Header Bar */}
          <div className="flex items-center justify-between p-5 md:p-6 border-b border-white/10 bg-slate-950/40">
            <div className="flex items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                formula.subject === 'math' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' :
                formula.subject === 'physics' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}>
                {formula.category}
              </span>
              <h3 className="text-xl md:text-2xl font-black text-white">{formula.name}</h3>
            </div>

            <button
              onClick={() => { sound.playClick(); onClose(); }}
              aria-label="Đóng cửa sổ"
              className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Modal Scrollable Content */}
          <div className="p-5 md:p-6 overflow-y-auto space-y-6">
            {/* Metallic 3D Formula Banner with click-to-explode */}
            <div
              onClick={() => {
                sound.playSpark();
                setIsExploded(!isExploded);
              }}
              className="group cursor-pointer relative p-6 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-cyan-500/30 text-center shadow-lg hover:border-cyan-400/60 transition"
            >
              <div className="text-[11px] uppercase tracking-wider text-cyan-400 font-semibold mb-2">
                {isExploded ? '✨ Các biến số đã tách rời thành từng phần tử' : '👆 Click vào công thức để TÁCH RA các mảnh'}
              </div>

              {/* Exploded / Unified 3D Metallic Formula View */}
              <div className="flex flex-wrap items-center justify-center gap-3 text-2xl md:text-4xl font-extrabold tracking-wider font-mono">
                {formula.symbolicFormula.split(' ').map((chunk, idx) => {
                  const matchedVar = formula.variables.find((v) => chunk.includes(v.symbol));
                  return (
                    <motion.span
                      key={idx}
                      animate={isExploded ? { scale: [1, 1.15, 1.05], y: [0, -8, -4], rotate: (idx % 2 === 0 ? 3 : -3) } : { scale: 1, y: 0, rotate: 0 }}
                      transition={{ duration: 0.3 }}
                      className={`px-3 py-1.5 rounded-xl transition border shadow-inner ${
                        matchedVar
                          ? 'bg-slate-800/90 border-white/20 text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-200 to-blue-300'
                          : 'text-amber-400'
                      }`}
                    >
                      {chunk}
                    </motion.span>
                  );
                })}
              </div>

              <p className="text-xs text-slate-400 mt-3 max-w-xl mx-auto">
                {formula.description}
              </p>
            </div>

            {/* Interactive Step-by-Step Flow */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  Quy trình diễn giải từng bước:
                </h4>
                <span className="text-xs text-slate-400">Bước {activeStepIndex + 1} / {formula.steps.length}</span>
              </div>

              {/* Step pills */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                {formula.steps.map((st, sIdx) => (
                  <button
                    key={sIdx}
                    onClick={() => {
                      sound.playClick();
                      setActiveStepIndex(sIdx);
                    }}
                    className={`p-2.5 rounded-xl text-left border text-xs transition ${
                      activeStepIndex === sIdx
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200 font-semibold'
                        : 'bg-slate-800/40 border-white/5 text-slate-400 hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="text-[10px] opacity-75">{st.title.split(':')[0]}</div>
                    <div className="truncate font-medium">{st.title.split(':')[1] || st.title}</div>
                  </button>
                ))}
              </div>

              {/* Current Active Step Box */}
              <div className="p-4 rounded-2xl bg-cyan-950/30 border border-cyan-500/30 flex items-start gap-3">
                <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-300 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-white text-sm">
                    {formula.steps[activeStepIndex]?.title}
                  </div>
                  <div className="text-xs text-slate-300">
                    {formula.steps[activeStepIndex]?.description}
                  </div>
                </div>
              </div>
            </div>

            {/* Live Parameter Sliders */}
            <div className="space-y-3 p-4 rounded-2xl bg-slate-950/50 border border-white/10">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-cyan-400" />
                  Điều chỉnh thông số thời gian thực:
                </h4>
                <button
                  onClick={handleReset}
                  className="flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Thử lại mặc định
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {formula.variables.map((v) => (
                  <div key={v.symbol} className="space-y-1.5 p-3 rounded-xl bg-slate-800/50 border border-white/5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-300">
                        <strong className="text-white">{v.symbol}</strong> ({v.name}):
                      </span>
                      <span className="font-mono font-bold text-cyan-300">
                        {varValues[v.symbol] ?? v.defaultValue} {v.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={v.min}
                      max={v.max}
                      step={v.step}
                      value={varValues[v.symbol] ?? v.defaultValue}
                      onChange={(e) => handleSliderChange(v.symbol, Number(e.target.value))}
                      className="w-full"
                    />
                    <div className="text-[11px] text-slate-400">{v.description}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Real World Application & Practice Tip */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/20 space-y-1">
                <div className="flex items-center gap-2 font-bold text-amber-300 text-xs">
                  <Lightbulb className="w-4 h-4" />
                  Ví dụ thực tế trong đời sống:
                </div>
                <p className="text-xs text-slate-300">{formula.realWorldExample}</p>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/20 space-y-1">
                <div className="flex items-center gap-2 font-bold text-emerald-300 text-xs">
                  <Sparkles className="w-4 h-4" />
                  Mẹo ghi nhớ & thực hành:
                </div>
                <p className="text-xs text-slate-300">{formula.practiceTip}</p>
              </div>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="p-4 md:p-5 border-t border-white/10 bg-slate-950/60 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Công thức 3D chuẩn hóa theo chương trình phổ thông và ứng dụng khoa học.
            </span>
            <button
              onClick={() => { sound.playClick(); onClose(); }}
              className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/20 transition"
            >
              Hoàn Thành
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};