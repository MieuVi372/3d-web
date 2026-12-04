import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { QUIZ_QUESTIONS, QuizQuestion } from '../data/formulasData';
import { sound } from '../utils/soundEffects';
import { emitProgress } from '../utils/progressEvents';
import confetti from 'canvas-confetti';
import { X, Award, CheckCircle2, XCircle, RotateCcw, HelpCircle } from 'lucide-react';

interface QuizModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({ isOpen, onClose }) => {
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [showSummary, setShowSummary] = useState<boolean>(false);

  if (!isOpen) return null;

  const currentQ: QuizQuestion = QUIZ_QUESTIONS[currentIdx];

  const handleSelect = (idx: number) => {
    if (isAnswered) return;
    setSelectedOption(idx);
    setIsAnswered(true);

    if (idx === currentQ.correctIndex) {
      sound.playSuccess();
      setScore((s) => s + 1);
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.6 } });
    } else {
      sound.playSpark();
    }
  };

  const handleNext = () => {
    sound.playClick();
    if (currentIdx + 1 < QUIZ_QUESTIONS.length) {
      setCurrentIdx((prev) => prev + 1);
      setSelectedOption(null);
      setIsAnswered(false);
    } else {
      setShowSummary(true);
      emitProgress({ type: 'quiz-complete', score, total: QUIZ_QUESTIONS.length });
      sound.playSuccess();
    }
  };

  const handleRestart = () => {
    sound.playClick();
    setCurrentIdx(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setScore(0);
    setShowSummary(false);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
        />

        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 20 }}
          className="relative w-full max-w-2xl bg-slate-900 border border-white/20 rounded-3xl shadow-2xl overflow-hidden z-10 flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-white/10 bg-slate-950/60">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-purple-500/20 text-purple-300">
                <Award className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-white">Thử Thách Khoa Học 3D</h3>
                <span className="text-xs text-slate-400">Kiểm tra kiến thức Toán - Lý - Hóa</span>
              </div>
            </div>

            <button
              onClick={() => { sound.playClick(); onClose(); }}
              className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quiz Body */}
          <div className="p-6 space-y-6">
            {!showSummary ? (
              <>
                {/* Progress bar */}
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Câu hỏi {currentIdx + 1} / {QUIZ_QUESTIONS.length}</span>
                  <span className="font-semibold text-purple-400">Điểm số: {score}</span>
                </div>
                <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-cyan-500 to-purple-500 h-full transition-all duration-300"
                    style={{ width: `${((currentIdx + 1) / QUIZ_QUESTIONS.length) * 100}%` }}
                  />
                </div>

                {/* Subject badge & Question */}
                <div className="space-y-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                    currentQ.subject === 'math' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' :
                    currentQ.subject === 'physics' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                    'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}>
                    {currentQ.subject === 'math' ? 'Toán Học' : currentQ.subject === 'physics' ? 'Vật Lý' : 'Hóa Học'}
                  </span>
                  <p className="text-base md:text-lg font-semibold text-white leading-relaxed">
                    {currentQ.question}
                  </p>
                </div>

                {/* Options */}
                <div className="space-y-2.5">
                  {currentQ.options.map((opt, oIdx) => {
                    let optStyle = 'bg-slate-800/60 border-white/10 hover:bg-slate-800 text-slate-200';
                    if (isAnswered) {
                      if (oIdx === currentQ.correctIndex) {
                        optStyle = 'bg-emerald-500/20 border-emerald-500 text-emerald-200 font-semibold';
                      } else if (oIdx === selectedOption) {
                        optStyle = 'bg-rose-500/20 border-rose-500 text-rose-200';
                      } else {
                        optStyle = 'bg-slate-900/40 border-white/5 opacity-50 text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={oIdx}
                        onClick={() => handleSelect(oIdx)}
                        disabled={isAnswered}
                        className={`w-full p-4 rounded-2xl border text-left text-sm transition flex items-center justify-between ${optStyle}`}
                      >
                        <span>{opt}</span>
                        {isAnswered && oIdx === currentQ.correctIndex && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                        )}
                        {isAnswered && oIdx === selectedOption && oIdx !== currentQ.correctIndex && (
                          <XCircle className="w-5 h-5 text-rose-400" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Explanation feedback */}
                {isAnswered && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 rounded-2xl bg-slate-800/90 border border-white/10 space-y-1 text-xs"
                  >
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <HelpCircle className="w-4 h-4 text-purple-400" />
                      Giải thích đáp án:
                    </div>
                    <p className="text-slate-300">{currentQ.explanation}</p>
                  </motion.div>
                )}

                {/* Next Button */}
                {isAnswered && (
                  <button
                    onClick={handleNext}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-400 hover:to-cyan-400 text-slate-950 font-bold text-sm shadow-lg shadow-purple-500/20 transition"
                  >
                    {currentIdx + 1 < QUIZ_QUESTIONS.length ? 'Câu Tiếp Theo →' : 'Xem Kết Quả Tổng Kết'}
                  </button>
                )}
              </>
            ) : (
              /* Summary view */
              <div className="text-center py-6 space-y-4">
                <div className="w-20 h-20 rounded-full bg-purple-500/20 border-2 border-purple-400/40 flex items-center justify-center mx-auto text-3xl">
                  🏆
                </div>
                <h4 className="text-2xl font-black text-white">Hoàn Thành Thử Thách!</h4>
                <p className="text-sm text-slate-300">
                  Bạn đã trả lời đúng <strong className="text-purple-400 font-mono text-lg">{score}</strong> / {QUIZ_QUESTIONS.length} câu hỏi.
                </p>

                <div className="p-4 rounded-2xl bg-slate-800/50 border border-white/10 text-xs text-slate-300 max-w-sm mx-auto">
                  {score === QUIZ_QUESTIONS.length
                    ? 'Xuất sắc tuyệt đối! Bạn nắm vững toàn bộ kiến thức không gian vũ trụ EduVerse 3D.'
                    : score >= 4
                    ? 'Làm rất tốt! Bạn có sự hiểu biết vững chắc về bản chất các công thức khoa học.'
                    : 'Hãy tiếp tục khám phá các phòng thí nghiệm 3D để ghi nhớ bản chất sâu hơn nhé!'}
                </div>

                <div className="flex gap-3 justify-center pt-2">
                  <button
                    onClick={handleRestart}
                    className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Làm lại bài thi
                  </button>
                  <button
                    onClick={() => { sound.playClick(); onClose(); }}
                    className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
                  >
                    Đóng cửa sổ
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};