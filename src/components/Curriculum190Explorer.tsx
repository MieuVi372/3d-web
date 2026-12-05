import React, { useState, useMemo } from 'react';
import { CURRICULUM_190_LESSONS, Lesson3D, CURRICULUM_STATS } from '../data/curriculum190Data';
import { Lesson3DViewer } from './Lesson3DViewer';
import { sound } from '../utils/soundEffects';
import { Sparkles, Layers, ChevronRight, X } from 'lucide-react';

export const Curriculum190Explorer: React.FC = () => {
  // Grades + Chapters selected for each subject column
  const [mathGrade, setMathGrade] = useState<9 | 10 | 11 | 12>(10);
  const [physicsGrade, setPhysicsGrade] = useState<9 | 10 | 11 | 12>(12);
  const [chemistryGrade, setChemistryGrade] = useState<9 | 10 | 11 | 12>(11);
  const [mathChapter, setMathChapter] = useState<string>('all');
  const [physicsChapter, setPhysicsChapter] = useState<string>('all');
  const [chemistryChapter, setChemistryChapter] = useState<string>('all');

  // Active lesson to view in 3D
  const [activeLesson, setActiveLesson] = useState<Lesson3D | null>(() => CURRICULUM_190_LESSONS[0]);

  // Math lessons by grade + chapter
  const mathGradeLessons = useMemo(
    () => CURRICULUM_190_LESSONS.filter((l) => l.subject === 'math' && l.grade === mathGrade),
    [mathGrade]
  );
  const mathChapters = useMemo(
    () => Array.from(new Set(mathGradeLessons.map((l) => l.chapter))),
    [mathGradeLessons]
  );
  const mathLessons = useMemo(
    () => (mathChapter === 'all' ? mathGradeLessons : mathGradeLessons.filter((l) => l.chapter === mathChapter)),
    [mathGradeLessons, mathChapter]
  );

  // Physics lessons by grade + chapter
  const physicsGradeLessons = useMemo(
    () => CURRICULUM_190_LESSONS.filter((l) => l.subject === 'physics' && l.grade === physicsGrade),
    [physicsGrade]
  );
  const physicsChapters = useMemo(
    () => Array.from(new Set(physicsGradeLessons.map((l) => l.chapter))),
    [physicsGradeLessons]
  );
  const physicsLessons = useMemo(
    () =>
      physicsChapter === 'all' ? physicsGradeLessons : physicsGradeLessons.filter((l) => l.chapter === physicsChapter),
    [physicsGradeLessons, physicsChapter]
  );

  // Chemistry lessons by grade + chapter
  const chemistryGradeLessons = useMemo(
    () => CURRICULUM_190_LESSONS.filter((l) => l.subject === 'chemistry' && l.grade === chemistryGrade),
    [chemistryGrade]
  );
  const chemistryChapters = useMemo(
    () => Array.from(new Set(chemistryGradeLessons.map((l) => l.chapter))),
    [chemistryGradeLessons]
  );
  const chemistryLessons = useMemo(
    () =>
      chemistryChapter === 'all'
        ? chemistryGradeLessons
        : chemistryGradeLessons.filter((l) => l.chapter === chemistryChapter),
    [chemistryGradeLessons, chemistryChapter]
  );

  const handleSelectLesson = (lesson: Lesson3D) => {
    sound.playClick();
    setActiveLesson(lesson);
    // Scroll smoothly to viewer
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in">
      {/* Active 3D Model Viewer Stage */}
      {activeLesson && (
        <div className="relative">
          <Lesson3DViewer key={activeLesson.id} lesson={activeLesson} />
        </div>
      )}

      {/* Grid 3 Cột: Toán (#7DD3FC) | Lý (#FB923C) | Hóa (#86EFAC) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ========================================================================= */}
        {/* CỘT 1: TOÁN HỌC (60 BÀI) - Màu xanh #7DD3FC */}
        {/* ========================================================================= */}
        <div className="p-5 rounded-2xl bg-[#1E293B] border border-white/10 flex flex-col gap-4 shadow-xl">
          {/* Header Môn */}
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="text-xl">📐</span>
              <div>
                <h3 className="text-base font-extrabold text-[#7DD3FC]">Toán Học</h3>
                <p className="text-[11px] text-slate-400">60 bài mô hình 3D</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-[#7DD3FC]/15 text-[#7DD3FC] border border-[#7DD3FC]/30 text-xs font-mono font-bold">
              {CURRICULUM_STATS.mathCount} bài
            </span>
          </div>

          {/* 4 Tab Lớp 9 - 10 - 11 - 12 */}
          <div className="grid grid-cols-4 gap-1.5 p-1 bg-[#0F172A] rounded-xl border border-white/5">
            {([9, 10, 11, 12] as const).map((gr) => (
              <button
                key={gr}
                onClick={() => {
                  sound.playClick();
                  setMathGrade(gr);
                  setMathChapter('all');
                }}
                className={`h-9 rounded-lg text-xs font-bold transition cursor-pointer ${
                  mathGrade === gr
                    ? 'bg-[#7DD3FC] text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Lớp {gr}
              </button>
            ))}
          </div>

          <select
            value={mathChapter}
            onChange={(e) => setMathChapter(e.target.value)}
            className="w-full bg-[#0F172A] border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#7DD3FC]"
          >
            <option value="all">Tất cả chương ({mathGradeLessons.length} bài)</option>
            {mathChapters.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>

          {/* Danh sách bài học của lớp */}
          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {mathLessons.map((lesson) => {
              const isSelected = activeLesson?.id === lesson.id;
              return (
                <div
                  key={lesson.id}
                  onClick={() => handleSelectLesson(lesson)}
                  className={`p-3 rounded-xl border transition cursor-pointer flex flex-col gap-1.5 ${
                    isSelected
                      ? 'bg-blue-950/70 border-[#7DD3FC] ring-1 ring-[#7DD3FC]/50'
                      : 'bg-[#0F172A]/70 border-white/5 hover:border-[#7DD3FC]/40 hover:bg-[#0F172A]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#7DD3FC]/20 text-[#7DD3FC] border border-[#7DD3FC]/30">
                      Bài {lesson.lessonNumber}
                    </span>
                    <span className="text-[11px] font-mono text-amber-300 font-semibold truncate max-w-[130px]">
                      {lesson.formula}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white line-clamp-1">{lesson.title}</h4>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{lesson.chapter}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* CỘT 2: VẬT LÝ (70 BÀI) - Màu cam #FB923C */}
        {/* ========================================================================= */}
        <div className="p-5 rounded-2xl bg-[#1E293B] border border-white/10 flex flex-col gap-4 shadow-xl">
          {/* Header Môn */}
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="text-xl">⚡</span>
              <div>
                <h3 className="text-base font-extrabold text-[#FB923C]">Vật Lý</h3>
                <p className="text-[11px] text-slate-400">70 bài mô hình 3D</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-[#FB923C]/15 text-[#FB923C] border border-[#FB923C]/30 text-xs font-mono font-bold">
              {CURRICULUM_STATS.physicsCount} bài
            </span>
          </div>

          {/* 4 Tab Lớp 9 - 10 - 11 - 12 */}
          <div className="grid grid-cols-4 gap-1.5 p-1 bg-[#0F172A] rounded-xl border border-white/5">
            {([9, 10, 11, 12] as const).map((gr) => (
              <button
                key={gr}
                onClick={() => {
                  sound.playClick();
                  setPhysicsGrade(gr);
                  setPhysicsChapter('all');
                }}
                className={`h-9 rounded-lg text-xs font-bold transition cursor-pointer ${
                  physicsGrade === gr
                    ? 'bg-[#FB923C] text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Lớp {gr}
              </button>
            ))}
          </div>

          <select
            value={physicsChapter}
            onChange={(e) => setPhysicsChapter(e.target.value)}
            className="w-full bg-[#0F172A] border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#FB923C]"
          >
            <option value="all">Tất cả chương ({physicsGradeLessons.length} bài)</option>
            {physicsChapters.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>

          {/* Danh sách bài học của lớp */}
          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {physicsLessons.map((lesson) => {
              const isSelected = activeLesson?.id === lesson.id;
              return (
                <div
                  key={lesson.id}
                  onClick={() => handleSelectLesson(lesson)}
                  className={`p-3 rounded-xl border transition cursor-pointer flex flex-col gap-1.5 ${
                    isSelected
                      ? 'bg-orange-950/70 border-[#FB923C] ring-1 ring-[#FB923C]/50'
                      : 'bg-[#0F172A]/70 border-white/5 hover:border-[#FB923C]/40 hover:bg-[#0F172A]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FB923C]/20 text-[#FB923C] border border-[#FB923C]/30">
                      Bài {lesson.lessonNumber}
                    </span>
                    <span className="text-[11px] font-mono text-amber-300 font-semibold truncate max-w-[130px]">
                      {lesson.formula}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white line-clamp-1">{lesson.title}</h4>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{lesson.chapter}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* ========================================================================= */}
        {/* CỘT 3: HÓA HỌC (60 BÀI) - Màu lá #86EFAC */}
        {/* ========================================================================= */}
        <div className="p-5 rounded-2xl bg-[#1E293B] border border-white/10 flex flex-col gap-4 shadow-xl">
          {/* Header Môn */}
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="text-xl">🧪</span>
              <div>
                <h3 className="text-base font-extrabold text-[#86EFAC]">Hóa Học</h3>
                <p className="text-[11px] text-slate-400">60 bài mô hình 3D</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-[#86EFAC]/15 text-[#86EFAC] border border-[#86EFAC]/30 text-xs font-mono font-bold">
              {CURRICULUM_STATS.chemistryCount} bài
            </span>
          </div>

          {/* 4 Tab Lớp 9 - 10 - 11 - 12 */}
          <div className="grid grid-cols-4 gap-1.5 p-1 bg-[#0F172A] rounded-xl border border-white/5">
            {([9, 10, 11, 12] as const).map((gr) => (
              <button
                key={gr}
                onClick={() => {
                  sound.playClick();
                  setChemistryGrade(gr);
                  setChemistryChapter('all');
                }}
                className={`h-9 rounded-lg text-xs font-bold transition cursor-pointer ${
                  chemistryGrade === gr
                    ? 'bg-[#86EFAC] text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                Lớp {gr}
              </button>
            ))}
          </div>

          <select
            value={chemistryChapter}
            onChange={(e) => setChemistryChapter(e.target.value)}
            className="w-full bg-[#0F172A] border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-[#86EFAC]"
          >
            <option value="all">Tất cả chương ({chemistryGradeLessons.length} bài)</option>
            {chemistryChapters.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>

          {/* Danh sách bài học của lớp */}
          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {chemistryLessons.map((lesson) => {
              const isSelected = activeLesson?.id === lesson.id;
              return (
                <div
                  key={lesson.id}
                  onClick={() => handleSelectLesson(lesson)}
                  className={`p-3 rounded-xl border transition cursor-pointer flex flex-col gap-1.5 ${
                    isSelected
                      ? 'bg-emerald-950/70 border-[#86EFAC] ring-1 ring-[#86EFAC]/50'
                      : 'bg-[#0F172A]/70 border-white/5 hover:border-[#86EFAC]/40 hover:bg-[#0F172A]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#86EFAC]/20 text-[#86EFAC] border border-[#86EFAC]/30">
                      Bài {lesson.lessonNumber}
                    </span>
                    <span className="text-[11px] font-mono text-amber-300 font-semibold truncate max-w-[130px]">
                      {lesson.formula}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white line-clamp-1">{lesson.title}</h4>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{lesson.chapter}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
