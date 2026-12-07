import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  REAGENTS_SHELF,
  ChemicalReagent,
} from '../data/virtualLabData';
import {
  AiReactionRecord,
  FriendlyNotice,
  SubstancePhysicalState,
  TubeSubstanceEntry,
  buildUnknownChemicalNotice,
  scanTubeAndDecideReactions,
} from '../utils/aiReactionEngine';
import {
  CHEMICAL_VISUAL_PRESETS,
  ChemicalVisualPreset,
  STOPPER_POP_THRESHOLD_ATM,
  computeStopperPressure,
  computeTitrationColor,
  lerpHexColor,
} from '../utils/testTubePhysics';
import {
  estimatePH,
  fillToMl,
  indicatorColor,
  isBoiling,
  isIndicatorClear,
  mlToFill,
  parseMolarity,
  stepTemperature,
} from '../utils/labPhysics';
import { RealisticTestTubeCanvas } from './RealisticTestTubeCanvas';
import type { HoverPreview, PourCommand } from './lab3d/createBottle';
import { sound } from '../utils/soundEffects';
import confetti from 'canvas-confetti';
import {
  Sparkles,
  RotateCcw,
  BookOpen,
  Thermometer,
  ShieldAlert,
  Trash2,
  Droplets,
  Waves,
  Lock,
  Unlock,
  Sun,
  Pipette,
  Search,
  Copy,
  Check,
  Camera,
  FileDown,
  ArrowUpDown,
  Lightbulb,
  FlaskConical,
  X,
  Flame,
  Wand2,
  SlidersHorizontal,
} from 'lucide-react';

interface NotebookEntry {
  uid: string;
  index: number;
  time: string;
  repeatCount: number;
  reaction: AiReactionRecord;
  excessNote: string;
  studentNote: string;
  snapshotUrl: string | null;
}

type ShelfCategory = 'all' | 'acid' | 'base' | 'salt' | 'metal' | 'special' | 'indicator';

function mapPhysicalState(reagent: ChemicalReagent): SubstancePhysicalState {
  if (reagent.state === 'solid') return 'rắn';
  if (reagent.state === 'gas') return 'khí';
  return 'lỏng';
}

function formatCurrentTime(): string {
  const now = new Date();
  return `${now.getHours().toString().padStart(2, '0')}:${now
    .getMinutes()
    .toString()
    .padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Curated quick-test combos spanning multiple groups (including 3-substance priority demo)
const QUICK_AI_EXPERIMENTS: Array<{
  id: string;
  label: string;
  reagentIds: string[];
}> = [
  { id: 'q_cu_naoh', label: 'CuSO₄ + NaOH (Kết tủa)', reagentIds: ['CuSO4', 'NaOH'] },
  { id: 'q_3mix', label: 'CuSO₄ + NaOH + HCl (Ưu tiên)', reagentIds: ['CuSO4', 'NaOH', 'HCl'] },
  { id: 'q_zn_hcl', label: 'Zn + HCl (Sủi bọt H₂)', reagentIds: ['Zn', 'HCl'] },
  { id: 'q_fe_cuso4', label: 'Fe + CuSO₄ (Phủ đồng)', reagentIds: ['Fe', 'CuSO4'] },
  { id: 'q_p_o2', label: 'P + O₂ (Phát sáng)', reagentIds: ['P_white', 'O2'] },
  { id: 'q_cu_hno3', label: 'Cu + HNO₃ (Khí NO₂)', reagentIds: ['Cu', 'HNO3'] },
  { id: 'q_quytim', label: 'Quỳ tím + HCl (Chỉ thị)', reagentIds: ['QuyTim', 'HCl'] },
  { id: 'q_nacl_hcl', label: 'NaCl + HCl (Không PƯ)', reagentIds: ['NaCl', 'HCl'] },
];

export const VirtualChemistryLab: React.FC = () => {
  // Tracked substances inside test tube (Prompt 1: id, formula, volume, order, state)
  const [tubeEntries, setTubeEntries] = useState<TubeSubstanceEntry[]>([]);
  const [activeReaction, setActiveReaction] = useState<AiReactionRecord | null>(null);
  const [activeExcessNote, setActiveExcessNote] = useState<string | null>(null);
  const [friendlyNotice, setFriendlyNotice] = useState<FriendlyNotice | null>(null);
  const [pendingQueueCount, setPendingQueueCount] = useState<number>(0);

  // Shelf search & category filter
  const [shelfFilter, setShelfFilter] = useState<ShelfCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Auto-logging Lab Notebook (Prompt 5)
  const [notebook, setNotebook] = useState<NotebookEntry[]>([]);
  const [notebookSort, setNotebookSort] = useState<'time' | 'type'>('time');
  const [copiedUid, setCopiedUid] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState<boolean>(false);

  // 3D Canvas interactive states
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [isDragOverTube, setIsDragOverTube] = useState<boolean>(false);
  const [isPouring, setIsPouring] = useState<boolean>(false);
  const [pouringReagent, setPouringReagent] = useState<ChemicalReagent | null>(null);
  const [pourMl, setPourMl] = useState<number>(5);
  const [pourCmd, setPourCmd] = useState<PourCommand | null>(null);
  const [hoveredReagent, setHoveredReagent] = useState<HoverPreview | null>(null);
  const [showAdvancedPanel, setShowAdvancedPanel] = useState<boolean>(false);
  const [lampOn, setLampOn] = useState<boolean>(false);
  const [tubeTemp, setTubeTemp] = useState<number>(25);
  const [customFillLevel, setCustomFillLevel] = useState<number | null>(0.6);
  const [activePreset, setActivePreset] = useState<ChemicalVisualPreset | null>(
    CHEMICAL_VISUAL_PRESETS[2] // CuSO4 #0284C7 showcase on initial load
  );
  const [shakeNonce, setShakeNonce] = useState<number>(0);
  const [stirNonce, setStirNonce] = useState<number>(0);
  const [manualGlow, setManualGlow] = useState<boolean>(false);

  // Titration dropper
  const [titrationDrops, setTitrationDrops] = useState<number>(0);
  const [dropNonce, setDropNonce] = useState<number>(0);
  const [showDropper, setShowDropper] = useState<boolean>(false);

  // Rubber stopper + pressure pop
  const [isStoppered, setIsStoppered] = useState<boolean>(false);
  const [pressureAtm, setPressureAtm] = useState<number>(1.0);
  const [stopperPopNonce, setStopperPopNonce] = useState<number>(0);
  const [popNotice, setPopNotice] = useState<string | null>(null);

  // Refs for sequential queue timers, repeat counters & WebGL PNG capture
  const triggeredIdsRef = useRef<Set<string>>(new Set());
  const reactionRepeatMapRef = useRef<Map<string, number>>(new Map());
  const reactionCounterRef = useRef<number>(0);
  const queueTimersRef = useRef<number[]>([]);
  const pourTimerRef = useRef<number | null>(null);
  const pendingPourQueueRef = useRef<Map<number, { reagent: ChemicalReagent; ml: number }>>(new Map());
  const pourNonceRef = useRef<number>(0);
  const captureCanvasRef = useRef<(() => string | null) | null>(null);

  const clearPendingTimers = () => {
    queueTimersRef.current.forEach((id) => window.clearTimeout(id));
    queueTimersRef.current = [];
    setPendingQueueCount(0);
  };

  useEffect(() => {
    return () => {
      clearPendingTimers();
      if (pourTimerRef.current !== null) {
        window.clearTimeout(pourTimerRef.current);
      }
    };
  }, []);

  const hasGasEvolution = Boolean(
    activeReaction?.effect.hasBubbles ||
      activeReaction?.effect.hasFumes ||
      activeReaction?.effect.kind === 'gas_bubble' ||
      activeReaction?.effect.kind === 'fume'
  );

  // Real-time Thermal Simulation (Alcohol lamp heats 25 -> 100°C; Newton cooling when lamp is off)
  useEffect(() => {
    const interval = window.setInterval(() => {
      setTubeTemp((prev) => {
        if (!lampOn && Math.abs(prev - 25) < 0.25) return 25;
        return Number(stepTemperature(prev, 0.25, { lampOn }).toFixed(1));
      });
    }, 250);
    return () => clearInterval(interval);
  }, [lampOn]);

  // Stopper pressure buildup & pop loop
  useEffect(() => {
    if (!isStoppered) {
      setPressureAtm(1.0);
      return;
    }

    const interval = window.setInterval(() => {
      setPressureAtm((prev) => {
        const res = computeStopperPressure(prev, 0.25, hasGasEvolution, tubeTemp, true);
        if (res.popped) {
          sound.playSpark();
          sound.playBubble();
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate(15);
          }
          setIsStoppered(false);
          setStopperPopNonce((n) => n + 1);
          setPopNotice('💥 Áp suất đạt 2.2 atm — Nút cao su đã bật tung!');
          window.setTimeout(() => setPopNotice(null), 3500);
          return 1.0;
        }
        return res.pressureAtm;
      });
    }, 250);

    return () => clearInterval(interval);
  }, [isStoppered, hasGasEvolution, tubeTemp]);

  // Execute a single AI reaction (3D effects + audio + auto-log to notebook)
  const executeAiReaction = (rx: AiReactionRecord, excessNote: string | null) => {
    triggeredIdsRef.current.add(rx.id);
    setActiveReaction(rx);
    setActiveExcessNote(excessNote);
    setTubeTemp(Math.max(15, Math.min(100, 25 + rx.effect.tempDeltaC)));

    // Stage-synchronized procedural audio choreography (never plays competing main sounds at once)
    const scheduleAudio = (delayMs: number, fn: () => void) => {
      const id = window.setTimeout(fn, delayMs);
      queueTimersRef.current.push(id);
    };

    if (rx.effect.precipitateColorHex !== undefined) {
      sound.playFizzStage(0.3, true); // Stage 1: light fizz
      scheduleAudio(500, () => sound.playFizzStage(1.5, true)); // Stage 2: spread
      scheduleAudio(5000, () => sound.playSettle()); // Stage 4: settle
    } else if (rx.effect.hasBubbles) {
      sound.playTing(); // Stage 1: nucleation ting
      scheduleAudio(3000, () => {
        sound.playFizzStage(5.0, false); // Stage 3: peak fizz + bubble
        sound.playBubble();
      });
    } else if (rx.effect.isGlowing) {
      sound.playWhoosh(); // Stage 1: ignition whoosh
      scheduleAudio(2000, () => sound.playCrackle(false)); // Stage 2: crackle
      scheduleAudio(6000, () => sound.playCrackle(true)); // Stage 3: strong crackle
    } else if (rx.effect.tempDeltaC >= 12) {
      sound.playSizzle(0.5, false); // Stage 1: light sizzle
      scheduleAudio(1000, () => {
        sound.playSizzle(4.0, true); // Stage 2: sizzle + bubble
        sound.playBubble();
      });
      scheduleAudio(5000, () => sound.playBoiling()); // Stage 3: boiling peak
    } else if (rx.effect.colorLerpSec || rx.effect.liquidColorHex !== undefined) {
      sound.playPlop(); // Stage 1: droplet contact
      scheduleAudio(500, () => sound.playSwirl()); // Stage 2: radial swirl
      scheduleAudio(3000, () => sound.playSparkle()); // Stage 3: completion sparkle
    } else {
      sound.playSuccess();
    }

    if (rx.safetyNote) {
      sound.playWarningChime();
    }

    if (rx.priority <= 4) {
      confetti({
        particleCount: 18,
        spread: 50,
        origin: { y: 0.6 },
        colors: ['#0284C7', '#38BDF8', '#22C55E', '#FACC15'],
      });
    }

    const nextRepeat = (reactionRepeatMapRef.current.get(rx.id) ?? 0) + 1;
    reactionRepeatMapRef.current.set(rx.id, nextRepeat);
    reactionCounterRef.current += 1;
    const nextIdx = reactionCounterRef.current;

    const entry: NotebookEntry = {
      uid: `${Date.now()}_${nextIdx}_${rx.id}`,
      index: nextIdx,
      time: formatCurrentTime(),
      repeatCount: nextRepeat,
      reaction: rx,
      excessNote: excessNote ?? 'Phản ứng xảy ra vừa đủ theo tỉ lệ mol.',
      studentNote: '',
      snapshotUrl: null,
    };

    setNotebook((prev) => [entry, ...prev]);
  };

  // ZERO-CLICK AI AUTO-DETECT ENGINE: Runs automatically whenever tubeEntries change
  useEffect(() => {
    clearPendingTimers();

    if (tubeEntries.length < 2) {
      setActiveReaction(null);
      setActiveExcessNote(null);
      setFriendlyNotice(null);
      return;
    }

    const scan = scanTubeAndDecideReactions(tubeEntries, triggeredIdsRef.current);
    setFriendlyNotice(scan.friendlyNotice);

    if (scan.primaryReaction) {
      executeAiReaction(scan.primaryReaction, scan.excessNote);

      // Schedule queued secondary reactions sequentially (3.5s apart)
      if (scan.queuedReactions.length > 0) {
        setPendingQueueCount(scan.queuedReactions.length);
        scan.queuedReactions.forEach((queuedRx, qIdx) => {
          const timerId = window.setTimeout(() => {
            const subScan = scanTubeAndDecideReactions(tubeEntries, triggeredIdsRef.current);
            const stillPending = subScan.matchedReactions.find((m) => m.id === queuedRx.id);
            if (stillPending) {
              executeAiReaction(stillPending, subScan.excessNote);
              if (stillPending.priority === 5) {
                setFriendlyNotice({
                  kind: 'weak_reaction',
                  message:
                    'Phản ứng kế tiếp: trung hòa nhẹ, tỏa chút nhiệt. Không có hiện tượng đặc biệt.',
                  suggestion:
                    stillPending.friendlySuggestion ??
                    'Thêm Phenolphtalein vào trước sẽ thấy đổi màu thú vị hơn!',
                });
              }
            }
            setPendingQueueCount((c) => Math.max(0, c - 1));
          }, (qIdx + 1) * 3500);
          queueTimersRef.current.push(timerId);
        });
      }
    }
  }, [tubeEntries]);

  const commitPour = (nonce: number) => {
    const item = pendingPourQueueRef.current.get(nonce);
    if (!item) return;
    pendingPourQueueRef.current.delete(nonce);
    if (pourTimerRef.current !== null) {
      window.clearTimeout(pourTimerRef.current);
      pourTimerRef.current = null;
    }

    const { reagent, ml } = item;
    const volUnit = Number((ml / 20).toFixed(2));
    setTubeEntries((prev) => {
      const existingIdx = prev.findIndex((e) => e.id === reagent.id);
      if (existingIdx >= 0) {
        return prev.map((e, i) =>
          i === existingIdx ? { ...e, volume: Number(Math.min(1.0, e.volume + volUnit).toFixed(2)) } : e
        );
      }
      return [
        ...prev,
        {
          id: reagent.id,
          formula: reagent.formula,
          name: reagent.name,
          volume: volUnit,
          order: prev.length + 1,
          state: mapPhysicalState(reagent),
        },
      ];
    });
    setIsPouring(false);
    setPouringReagent(null);
  };

  // Add chemical to test tube (click or drag-drop) — animates 3D bottle tilt & pour
  const handleAddReagent = (reagent: ChemicalReagent) => {
    if (isStoppered) setIsStoppered(false);
    sound.playPour();
    setActivePreset(null);
    setCustomFillLevel(null);
    setTitrationDrops(0);
    setShowDropper(false);
    setPouringReagent(reagent);
    setIsPouring(true);

    const nextNonce = ++pourNonceRef.current;
    pendingPourQueueRef.current.set(nextNonce, { reagent, ml: pourMl });
    setPourCmd({
      nonce: nextNonce,
      colorHex: reagent.colorHex,
      formula: reagent.formula,
      state: mapPhysicalState(reagent),
      ml: pourMl,
    });

    if (pourTimerRef.current !== null) {
      window.clearTimeout(pourTimerRef.current);
    }
    // Safety fallback for headless environments where WebGL tick may be throttled
    pourTimerRef.current = window.setTimeout(() => {
      commitPour(nextNonce);
    }, 1100);
  };

  // Load a quick multi-reagent experiment cleanly
  const handleQuickExperiment = (reagentIds: string[]) => {
    clearPendingTimers();
    triggeredIdsRef.current.clear();
    sound.playPour();

    const reagents = reagentIds
      .map((id) => REAGENTS_SHELF.find((r) => r.id === id))
      .filter(Boolean) as ChemicalReagent[];

    setIsStoppered(false);
    setLampOn(false);
    setActivePreset(null);
    setCustomFillLevel(null);
    setTitrationDrops(0);
    setShowDropper(false);
    setManualGlow(false);
    setTubeTemp(25);
    setFriendlyNotice(null);
    setActiveReaction(null);
    setTubeEntries([]);
    setPouringReagent(reagents[0] ?? null);
    setIsPouring(true);

    if (reagents[0]) {
      const nextNonce = ++pourNonceRef.current;
      setPourCmd({
        nonce: nextNonce,
        colorHex: reagents[0].colorHex,
        formula: reagents[0].formula,
        state: mapPhysicalState(reagents[0]),
        ml: pourMl,
      });
    }

    if (pourTimerRef.current !== null) {
      window.clearTimeout(pourTimerRef.current);
    }

    pourTimerRef.current = window.setTimeout(() => {
      const nextEntries: TubeSubstanceEntry[] = reagents.map((r, idx) => ({
        id: r.id,
        formula: r.formula,
        name: r.name,
        volume: 0.25,
        order: idx + 1,
        state: mapPhysicalState(r),
      }));
      setTubeEntries(nextEntries);
      setIsPouring(false);
      setPouringReagent(null);
    }, 450);
  };

  // Reset test tube completely
  const handleResetTube = () => {
    clearPendingTimers();
    triggeredIdsRef.current.clear();
    pendingPourQueueRef.current.clear();
    sound.playReset();
    setTubeEntries([]);
    setActiveReaction(null);
    setActiveExcessNote(null);
    setFriendlyNotice(null);
    setActivePreset(null);
    setCustomFillLevel(null);
    setTitrationDrops(0);
    setShowDropper(false);
    setIsStoppered(false);
    setLampOn(false);
    setPressureAtm(1.0);
    setPopNotice(null);
    setManualGlow(false);
    setTubeTemp(25);
  };

  // Select one of the 12 realistic chemical color swatches
  const handleSelectPreset = (preset: ChemicalVisualPreset) => {
    clearPendingTimers();
    triggeredIdsRef.current.clear();
    sound.playPour();
    setTubeEntries([]);
    setActiveReaction(null);
    setActiveExcessNote(null);
    setFriendlyNotice(null);
    setTitrationDrops(0);
    setShowDropper(false);
    setActivePreset(preset);
    if (customFillLevel === null || customFillLevel < 0.2) {
      setCustomFillLevel(0.6);
    }
  };

  const handleShakeTube = () => {
    sound.playClick();
    setShakeNonce((n) => n + 1);
  };

  const handleStirTube = () => {
    if (isStoppered) setIsStoppered(false);
    sound.playBubble();
    setStirNonce((n) => n + 1);
  };

  const handleToggleLamp = () => {
    sound.playClick();
    setLampOn((prev) => !prev);
  };

  const handleTitrationDrop = () => {
    if (isStoppered) setIsStoppered(false);
    sound.playBubble();
    setShowDropper(true);
    setDropNonce((n) => n + 1);
    setTitrationDrops((d) => d + 1);
    setCustomFillLevel((prev) => {
      const base = prev !== null ? prev : computedFillLevel > 0 ? computedFillLevel : 0.45;
      return Math.min(0.9, Number((base + 0.03).toFixed(2)));
    });
  };

  const handleToggleStopper = () => {
    sound.playClick();
    setShowDropper(false);
    setPopNotice(null);
    setIsStoppered((prev) => !prev);
  };

  // Notebook actions: Copy, Capture PNG, Update Note, Delete One, Export Printable Report
  const handleCopyEntry = async (entry: NotebookEntry) => {
    const text = [
      `Phản ứng #${entry.index} (${entry.time}) — ${entry.reaction.title}`,
      `Phương trình: ${entry.reaction.equation}`,
      `Loại: ${entry.reaction.reactionTypeLabel}`,
      `Hiện tượng:\n${entry.reaction.observations.map((o) => `  • ${o}`).join('\n')}`,
      entry.studentNote ? `Ghi chú: ${entry.studentNote}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // Clipboard may be restricted in sandboxed iframes; still show visual confirmation
    }
    sound.playClick();
    setCopiedUid(entry.uid);
    window.setTimeout(() => {
      setCopiedUid((cur) => (cur === entry.uid ? null : cur));
    }, 1800);
  };

  const handleCaptureEntry = (uid: string) => {
    sound.playClick();
    const dataUrl = captureCanvasRef.current?.() ?? null;
    if (!dataUrl) return;
    setNotebook((prev) =>
      prev.map((item) => (item.uid === uid ? { ...item, snapshotUrl: dataUrl } : item))
    );
  };

  const handleUpdateNote = (uid: string, note: string) => {
    setNotebook((prev) =>
      prev.map((item) => (item.uid === uid ? { ...item, studentNote: note } : item))
    );
  };

  const handleDeleteEntry = (uid: string) => {
    sound.playClick();
    setNotebook((prev) => prev.filter((item) => item.uid !== uid));
  };

  const handleExportReport = () => {
    if (notebook.length === 0) return;
    sound.playSuccess();
    const rowsHtml = notebook
      .map(
        (e) => `
        <div class="card">
          <div class="meta"><strong>Phản ứng #${e.index}</strong> • ${escapeHtml(e.time)} ${
          e.repeatCount > 1 ? `(Lần ${e.repeatCount})` : ''
        } • <span>${escapeHtml(e.reaction.reactionTypeLabel)}</span></div>
          <div class="eq">${escapeHtml(e.reaction.equation)}</div>
          <ul>${e.reaction.observations.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}</ul>
          <p class="note"><em>${escapeHtml(e.excessNote)}</em></p>
          ${e.studentNote ? `<p class="student-note">Ghi chú học sinh: ${escapeHtml(e.studentNote)}</p>` : ''}
          ${e.snapshotUrl ? `<img src="${e.snapshotUrl}" alt="Ảnh ống nghiệm" class="snap" />` : ''}
        </div>`
      )
      .join('');

    const htmlDoc = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Sổ Tay Thí Nghiệm Hóa Học 3D — EduVerse</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; padding: 32px; max-width: 820px; margin: 0 auto; }
    h1 { color: #86efac; margin-bottom: 4px; }
    .sub { color: #94a3b8; margin-bottom: 24px; font-size: 14px; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 14px; padding: 16px 20px; margin-bottom: 16px; }
    .meta { font-size: 13px; color: #7dd3fc; margin-bottom: 8px; }
    .eq { font-family: monospace; font-size: 16px; font-weight: bold; color: #fb923c; margin-bottom: 8px; }
    ul { margin: 6px 0 8px 20px; font-size: 14px; line-height: 1.5; }
    .note { font-size: 12px; color: #cbd5e1; margin: 4px 0; }
    .student-note { font-size: 13px; color: #fde68a; background: #0f172a; padding: 8px 10px; border-radius: 8px; }
    .snap { margin-top: 10px; max-width: 240px; border-radius: 10px; border: 1px solid #475569; }
    @media print { body { background: #fff; color: #0f172a; } .card { background: #f8fafc; border-color: #cbd5e1; } }
  </style>
</head>
<body>
  <h1>Sổ Tay Thí Nghiệm Hóa Học 3D</h1>
  <p class="sub">Tổng số phản ứng ghi nhận: ${notebook.length} • Xuất lúc ${formatCurrentTime()}</p>
  ${rowsHtml}
</body>
</html>`;

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `so-tay-thi-nghiem-hoa-3d-${Date.now()}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Resolve reagent objects currently inside test tube
  const tubeReagents = useMemo(
    () =>
      tubeEntries
        .map((e) => REAGENTS_SHELF.find((r) => r.id === e.id))
        .filter(Boolean) as ChemicalReagent[],
    [tubeEntries]
  );

  const liquidReagents = tubeReagents.filter((r) => r.state === 'solution' || r.state === 'liquid');
  const solidReagent = tubeReagents.find((r) => r.state === 'solid') ?? null;

  // Compute live 3D visual parameters from active AI reaction, mL volume & pH indicators
  const totalTrackedLiquidMl = useMemo(
    () =>
      tubeEntries
        .filter((e) => e.state === 'lỏng')
        .reduce((acc, e) => acc + Math.max(2, Math.round(e.volume * 20)), 0),
    [tubeEntries]
  );

  const computedFillLevel =
    customFillLevel !== null
      ? customFillLevel
      : liquidReagents.length > 0
      ? Math.min(0.92, Math.max(0.25, mlToFill(Math.min(18.5, totalTrackedLiquidMl))))
      : activeReaction?.effect.isGlowing
      ? 0.24
      : tubeEntries.length > 0
      ? 0.16
      : activePreset
      ? 0.6
      : 0;

  // Estimate mixture pH from acid/base equivalents (labPhysics)
  const estimatedPH = useMemo(() => {
    if (tubeEntries.length === 0) {
      if (activePreset?.id === 'HCl' || activePreset?.id === 'LitmusAcid') return 1.2;
      if (activePreset?.id === 'NaOH' || activePreset?.id === 'LitmusBase' || activePreset?.id === 'Phenol') return 12.8;
      return 7.0;
    }
    const items = tubeEntries
      .filter((e) => e.state === 'lỏng')
      .map((e) => {
        const reagent = REAGENTS_SHELF.find((r) => r.id === e.id);
        return {
          id: e.id,
          volumeMl: Math.max(1, e.volume * 20),
          molarity: parseMolarity(reagent?.concentration, 1),
        };
      });
    return Number(estimatePH(items).toFixed(1));
  }, [tubeEntries, activePreset]);

  const indicatorPresent = tubeEntries.some((e) => e.id === 'QuyTim')
    ? ('litmus' as const)
    : tubeEntries.some((e) => e.id === 'Phenol')
    ? ('phenolphthalein' as const)
    : null;

  const baseLiquidColorHex =
    indicatorPresent && activeReaction?.effect.kind !== 'precipitate'
      ? indicatorColor(indicatorPresent, estimatedPH)
      : activeReaction
      ? activeReaction.effect.liquidColorHex
      : liquidReagents.length >= 2
      ? lerpHexColor(
          liquidReagents[liquidReagents.length - 2].colorHex,
          liquidReagents[liquidReagents.length - 1].colorHex,
          0.5
        )
      : liquidReagents.length === 1
      ? liquidReagents[0].colorHex
      : activePreset
      ? activePreset.colorHex
      : 0xe0f2fe;

  const titrationTargetHex = baseLiquidColorHex === 0xdb2777 ? 0xe0f2fe : 0xdb2777;
  const computedColorHex =
    titrationDrops > 0
      ? computeTitrationColor(titrationDrops, baseLiquidColorHex, titrationTargetHex, 5)
      : baseLiquidColorHex;

  const isClearSolution =
    titrationDrops >= 4 && titrationTargetHex === 0xdb2777
      ? false
      : indicatorPresent && activeReaction?.effect.kind !== 'precipitate'
      ? isIndicatorClear(indicatorPresent, estimatedPH)
      : activeReaction?.effect.isClearLiquid !== undefined
      ? activeReaction.effect.isClearLiquid
      : computedColorHex === 0xe0f2fe ||
        computedColorHex === 0xf0f9ff ||
        computedColorHex === 0xf1f5f9 ||
        computedColorHex === 0xf8fafc ||
        (Boolean(activePreset?.isClear) && tubeEntries.length === 0 && titrationDrops === 0);

  const isEffectGlowing = manualGlow || Boolean(activeReaction?.effect.isGlowing);

  // Filter shelf by category & search query
  const trimmedSearch = searchQuery.trim().toLowerCase();
  const filteredReagents = useMemo(() => {
    return REAGENTS_SHELF.filter((r) => {
      const catOk = shelfFilter === 'all' || r.category === shelfFilter;
      if (!catOk) return false;
      if (!trimmedSearch) return true;
      return (
        r.id.toLowerCase().includes(trimmedSearch) ||
        r.formula.toLowerCase().includes(trimmedSearch) ||
        r.name.toLowerCase().includes(trimmedSearch)
      );
    });
  }, [shelfFilter, trimmedSearch]);

  // Case 3 Friendly Notice when searching an unknown chemical
  const unknownChemicalNotice =
    trimmedSearch.length > 0 && filteredReagents.length === 0
      ? buildUnknownChemicalNotice(searchQuery)
      : null;

  // Sorted notebook entries
  const sortedNotebook = useMemo(() => {
    const copy = [...notebook];
    if (notebookSort === 'type') {
      copy.sort((a, b) => a.reaction.group - b.reaction.group || b.index - a.index);
    }
    return copy;
  }, [notebook, notebookSort]);

  return (
    <div className="w-full flex flex-col gap-5" data-testid="virtual-lab-root">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* =================================================================== */}
        {/* 1. KỆ HÓA CHẤT + TÌM KIẾM (LEFT: 4 COLS)                            */}
        {/* =================================================================== */}
        <div className="lg:col-span-4 bg-[#1E293B] p-4 rounded-2xl border border-white/10 flex flex-col gap-3 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5 gap-2">
            <div>
              <h3 className="font-bold text-white text-sm uppercase tracking-wide flex items-center gap-2">
                <FlaskConical className="w-4 h-4 text-[#86EFAC]" />
                <span>Kệ Hóa Chất ({REAGENTS_SHELF.length} Lọ)</span>
              </h3>
              <p className="text-[11px] text-slate-400">
                Rê xem trước • Kéo hoặc click lọ để rót {pourMl} mL
              </p>
            </div>
            <div className="flex items-center gap-1 bg-[#0F172A] p-0.5 rounded-lg border border-white/10 shrink-0">
              {[2, 5, 10].map((mlVal) => (
                <button
                  key={mlVal}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setPourMl(mlVal);
                  }}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition cursor-pointer ${
                    pourMl === mlVal
                      ? 'bg-[#7DD3FC] text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {mlVal}mL
                </button>
              ))}
            </div>
          </div>

          {/* Search box (triggers friendly Case 3 notice if unknown chemical) */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm hóa chất (VD: CuSO4, NaOH, Fe, P...)"
              aria-label="Tìm hóa chất trên kệ"
              className="w-full pl-8 pr-8 py-2 rounded-xl bg-[#0F172A] border border-white/10 focus:border-[#7DD3FC] focus:outline-none text-xs text-white placeholder:text-slate-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category filter bar (clean single-row grid) */}
          <div className="grid grid-cols-7 gap-0.5 bg-[#0F172A] p-1 rounded-xl border border-white/5 text-[10px] font-semibold">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'acid', label: 'Axit' },
                { id: 'base', label: 'Bazơ' },
                { id: 'salt', label: 'Muối' },
                { id: 'metal', label: 'KL' },
                { id: 'special', label: 'Khí/ĐB' },
                { id: 'indicator', label: 'Chỉ thị' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setShelfFilter(tab.id);
                }}
                className={`py-1 px-1 rounded-lg transition text-center whitespace-nowrap cursor-pointer ${
                  shelfFilter === tab.id
                    ? 'bg-[#86EFAC] text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Reagent Grid OR Friendly Unknown-Chemical Notice (Case 3) */}
          {unknownChemicalNotice ? (
            <div
              data-testid="unknown-chemical-notice"
              className="p-4 rounded-xl bg-sky-950/60 border border-sky-400/30 text-center space-y-1.5 my-2"
            >
              <Lightbulb className="w-5 h-5 text-[#7DD3FC] mx-auto" />
              <p className="text-xs font-semibold text-white">{unknownChemicalNotice.message}</p>
              <p className="text-[11px] text-sky-200">{unknownChemicalNotice.suggestion}</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setShelfFilter('all');
                }}
                className="mt-1 px-3 py-1 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-[11px] font-semibold text-[#7DD3FC] border border-white/10 cursor-pointer"
              >
                Xem toàn bộ kệ hóa chất
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 max-h-[360px] overflow-y-auto pr-1">
              {filteredReagents.map((reagent) => {
                const tracked = tubeEntries.find((e) => e.id === reagent.id);
                const hoverData: HoverPreview = {
                  colorHex: reagent.colorHex,
                  formula: reagent.formula,
                  state: mapPhysicalState(reagent),
                };
                return (
                  <button
                    key={reagent.id}
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', reagent.id);
                    }}
                    onMouseEnter={() => setHoveredReagent(hoverData)}
                    onMouseLeave={() => setHoveredReagent(null)}
                    onTouchStart={() => setPouringReagent(reagent)}
                    onClick={() => handleAddReagent(reagent)}
                    className={`group text-left p-2.5 rounded-xl border transition-all flex flex-col justify-between gap-1.5 cursor-pointer active:scale-95 ${
                      tracked
                        ? 'bg-emerald-950/35 border-[#86EFAC]/50'
                        : 'bg-[#0F172A] hover:bg-slate-800 border-white/10 hover:border-[#86EFAC]/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      {/* Mini Reagent Bottle Silhouette */}
                      <div className="flex flex-col items-center shrink-0">
                        <div className="w-2.5 h-1.5 rounded-t-sm bg-slate-500/80 border border-white/20" />
                        <div className="w-6 h-6 rounded-b-md rounded-t-sm relative overflow-hidden border border-white/25 bg-slate-950/70 flex items-center justify-center shadow">
                          <div
                            className="absolute bottom-0 inset-x-0 h-[70%] opacity-90"
                            style={{ backgroundColor: reagent.colorCss }}
                          />
                          <span
                            className="relative z-10 font-black text-[9px] drop-shadow"
                            style={{ color: reagent.textColorCss }}
                          >
                            {reagent.formula.slice(0, 2)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap justify-end gap-0.5">
                        {tracked && (
                          <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-[#86EFAC] border border-emerald-500/40">
                            #{tracked.order}
                          </span>
                        )}
                        {reagent.isStrongAcid && (
                          <span className="text-[8px] font-bold px-1 rounded bg-rose-950 text-rose-300 border border-rose-500/40">
                            Axit mạnh
                          </span>
                        )}
                        {reagent.isToxic && (
                          <span className="text-[8px] font-bold px-1 rounded bg-amber-950 text-amber-300 border border-amber-500/40">
                            Độc
                          </span>
                        )}
                        {reagent.isOxidizer && !reagent.isStrongAcid && (
                          <span className="text-[8px] font-bold px-1 rounded bg-purple-950 text-purple-300 border border-purple-500/40">
                            Oxi hóa
                          </span>
                        )}
                        {reagent.state === 'solid' && (
                          <span className="text-[9px] font-semibold px-1 rounded bg-slate-800 text-slate-300 border border-white/10">
                            Rắn
                          </span>
                        )}
                        {reagent.state === 'gas' && (
                          <span className="text-[9px] font-semibold px-1 rounded bg-amber-950 text-amber-300 border border-amber-500/30">
                            Khí
                          </span>
                        )}
                      </div>
                    </div>

                    <div>
                      <span className="font-mono font-bold text-xs text-white block">
                        {reagent.formula}
                      </span>
                      <span className="text-[10px] text-slate-300 line-clamp-1">{reagent.name}</span>
                    </div>

                    <div className="pt-1 border-t border-white/5 flex items-center justify-between text-[10px] text-[#86EFAC] font-semibold">
                      <span>{tracked ? `+ Thêm (${tracked.volume})` : `+ Rót ${pourMl} mL`}</span>
                      <Droplets className="w-3 h-3 group-hover:translate-y-0.5 transition-transform" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Quick AI Auto-Detect Test Combos */}
          <div className="border-t border-white/10 pt-2.5">
            <span className="text-[11px] font-bold text-slate-300 block mb-1.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FB923C]" />
              Thử nhanh AI tự nhận diện:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_AI_EXPERIMENTS.map((exp) => (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => handleQuickExperiment(exp.reagentIds)}
                  className="px-2 py-1 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-[10px] text-slate-300 hover:text-white border border-white/10 transition cursor-pointer active:scale-95"
                >
                  {exp.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* =================================================================== */}
        {/* 2. ỐNG NGHIỆM THỦY TINH 3D — AI AUTO-DETECT (CENTER: 5 COLS)        */}
        {/* =================================================================== */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOverTube(true);
          }}
          onDragLeave={() => setIsDragOverTube(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOverTube(false);
            const reagentId = e.dataTransfer.getData('text/plain');
            const found = REAGENTS_SHELF.find((r) => r.id === reagentId);
            if (found) handleAddReagent(found);
          }}
          className={`lg:col-span-5 relative rounded-2xl overflow-hidden border transition-all bg-[#0F172A] shadow-2xl flex flex-col justify-between ${
            isDragOverTube ? 'border-[#7DD3FC] ring-2 ring-[#7DD3FC]/40' : 'border-white/10'
          }`}
        >
          {/* Top Status Bar: Temperature, Volume mL, Live pH 0–14 Scale & Tracked Substances */}
          <div className="px-3.5 py-2.5 bg-[#1E293B] border-b border-white/10 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span
                  className={`flex items-center gap-1 ${
                    isBoiling(tubeTemp) ? 'text-orange-300 font-bold animate-pulse' : 'text-cyan-300'
                  }`}
                >
                  <Thermometer className="w-3.5 h-3.5 text-[#FB923C]" />
                  <span>{tubeTemp.toFixed(0)}°C</span>
                  {isBoiling(tubeTemp) && <span className="text-[9px] px-1 rounded bg-orange-500/20">Sôi</span>}
                </span>
                <span className="text-slate-600">|</span>
                <span className="text-[#7DD3FC] font-bold">
                  {fillToMl(computedFillLevel).toFixed(1)} mL
                </span>
                <span className="text-slate-600">|</span>
                <span className="text-[#86EFAC] font-semibold">
                  {tubeEntries.length > 0
                    ? `${tubeEntries.length} chất`
                    : activePreset
                    ? activePreset.formula
                    : 'Ống rỗng'}
                </span>
                {titrationDrops > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-pink-950/70 text-pink-300 border border-pink-500/30 text-[10px]">
                    {titrationDrops} giọt
                  </span>
                )}
                {isStoppered && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-950/70 text-amber-300 border border-amber-500/40 text-[10px]">
                    {pressureAtm.toFixed(1)}/{STOPPER_POP_THRESHOLD_ATM} atm
                  </span>
                )}
              </div>

              {/* Live pH 0–14 Meter Pill */}
              <div
                className="flex items-center gap-2 bg-[#0F172A] px-2.5 py-1 rounded-xl border border-white/10"
                title="Thang đo pH hỗn hợp trong ống nghiệm (0 Axit → 7 Trung tính → 14 Bazơ)"
              >
                <span className="text-[10px] font-mono text-slate-300">
                  pH{' '}
                  <strong
                    className={
                      estimatedPH < 6.2
                        ? 'text-rose-400'
                        : estimatedPH > 7.8
                        ? 'text-sky-400'
                        : 'text-emerald-400'
                    }
                  >
                    {estimatedPH.toFixed(1)}
                  </strong>
                </span>
                <div className="relative w-16 h-1.5 rounded-full bg-gradient-to-r from-red-500 via-emerald-400 to-indigo-500">
                  <div
                    className="absolute -top-0.5 w-2.5 h-2.5 rounded-full bg-white border border-slate-900 shadow transition-all"
                    style={{ left: `calc(${(estimatedPH / 14) * 100}% - 5px)` }}
                  />
                </div>
              </div>
            </div>

            {/* Live AI Substance Tracker (shows order, formula, volume, state) */}
            {tubeEntries.length > 0 && (
              <div
                className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/5"
                data-testid="tube-tracked-substances"
              >
                <span className="text-[10px] text-slate-400 font-semibold">AI đang theo dõi:</span>
                {tubeEntries.map((entry) => (
                  <span
                    key={entry.id}
                    className="px-2 py-0.5 rounded-md bg-[#0F172A] border border-white/10 text-[10px] font-mono text-slate-200"
                  >
                    #{entry.order} <strong className="text-[#86EFAC]">{entry.formula}</strong>{' '}
                    <span className="text-slate-400">
                      ({entry.state} • {Math.round(entry.volume * 20)}mL)
                    </span>
                  </span>
                ))}
                {pendingQueueCount > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-950/70 border border-amber-500/40 text-[10px] font-semibold text-amber-200">
                    ⏳ Đang chạy nối tiếp (+{pendingQueueCount} PƯ)...
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 3D Workbench Stage + Floating Vertical Action Dock */}
          <div className="relative flex-1 min-h-[450px] bg-[#0F172A]">
            {isDragOverTube && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 bg-[#1E293B]/95 border border-[#7DD3FC] px-3.5 py-1.5 rounded-xl shadow-xl text-xs font-bold text-[#7DD3FC] pointer-events-none whitespace-nowrap">
                💧 Thả vào miệng ống — AI sẽ tự nhận diện phản ứng!
              </div>
            )}

            {isPouring && pouringReagent && !isDragOverTube && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 bg-[#1E293B] border border-[#FB923C] px-3 py-1 rounded-xl shadow-xl flex items-center gap-2 text-xs font-bold text-white pointer-events-none whitespace-nowrap">
                <span
                  className="w-3 h-3 rounded-full inline-block"
                  style={{ backgroundColor: pouringReagent.colorCss }}
                />
                <span>Đang rót {pouringReagent.formula} ({pourMl} mL)...</span>
              </div>
            )}

            {popNotice && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 bg-rose-950 border border-rose-500 px-3 py-1.5 rounded-xl shadow-xl text-xs font-bold text-rose-100 pointer-events-none whitespace-nowrap">
                {popNotice}
              </div>
            )}

            {/* Floating Vertical Lab Tool Dock */}
            <div
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1.5 bg-[#1E293B]/90 backdrop-blur-md p-1.5 rounded-2xl border border-white/10 shadow-xl"
              aria-label="Thanh công cụ phòng thí nghiệm"
            >
              <button
                type="button"
                onClick={handleShakeTube}
                className="px-2 py-1.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-cyan-300 border border-white/10 text-[10px] font-semibold transition flex flex-col items-center gap-0.5 cursor-pointer active:scale-95"
                title="Lắc ống nghiệm"
              >
                <Waves className="w-3.5 h-3.5" />
                <span>Lắc</span>
              </button>
              <button
                type="button"
                onClick={handleStirTube}
                className="px-2 py-1.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-sky-300 border border-white/10 text-[10px] font-semibold transition flex flex-col items-center gap-0.5 cursor-pointer active:scale-95"
                title="Khuấy bằng đũa thủy tinh"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Khuấy</span>
              </button>
              <button
                type="button"
                onClick={handleToggleLamp}
                className={`px-2 py-1.5 rounded-xl border text-[10px] font-semibold transition flex flex-col items-center gap-0.5 cursor-pointer active:scale-95 ${
                  lampOn
                    ? 'bg-orange-500 text-slate-950 border-orange-400 font-bold shadow-md shadow-orange-500/30'
                    : 'bg-[#0F172A] hover:bg-slate-800 text-orange-300 border-white/10'
                }`}
                title="Bật/tắt đèn cồn đun nóng"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Đốt đèn</span>
              </button>
              <button
                type="button"
                onClick={handleTitrationDrop}
                className="px-2 py-1.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-pink-300 border border-white/10 text-[10px] font-semibold transition flex flex-col items-center gap-0.5 cursor-pointer active:scale-95"
                title="Rót từng giọt (Chuẩn độ)"
              >
                <Pipette className="w-3.5 h-3.5" />
                <span>Nhỏ giọt</span>
              </button>
              <button
                type="button"
                onClick={handleToggleStopper}
                className={`px-2 py-1.5 rounded-xl border text-[10px] font-semibold transition flex flex-col items-center gap-0.5 cursor-pointer active:scale-95 ${
                  isStoppered
                    ? 'bg-amber-400 text-slate-950 border-amber-400 font-bold'
                    : 'bg-[#0F172A] hover:bg-slate-800 text-amber-300 border-white/10'
                }`}
                title="Đậy/mở nút cao su"
              >
                {isStoppered ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                <span>Đậy nút</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setManualGlow((g) => !g);
                }}
                className={`px-2 py-1.5 rounded-xl border text-[10px] font-semibold transition flex flex-col items-center gap-0.5 cursor-pointer active:scale-95 ${
                  isEffectGlowing
                    ? 'bg-emerald-400 text-slate-950 border-emerald-400 font-bold'
                    : 'bg-[#0F172A] hover:bg-slate-800 text-sky-300 border-white/10'
                }`}
                title="Bật/tắt phát sáng"
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Sáng</span>
              </button>
              <button
                type="button"
                onClick={handleResetTube}
                className="px-2 py-1.5 rounded-xl bg-[#0F172A] hover:bg-slate-800 text-slate-300 border border-white/10 text-[10px] font-semibold transition flex flex-col items-center gap-0.5 cursor-pointer active:scale-95"
                title="Rửa ống nghiệm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Rửa</span>
              </button>
            </div>

            <RealisticTestTubeCanvas
              fillLevel={computedFillLevel}
              liquidColorHex={computedColorHex}
              isClearLiquid={isClearSolution}
              colorLerpSec={activeReaction?.effect.colorLerpSec ?? 0.5}
              pourColorHex={pouringReagent?.colorHex ?? computedColorHex}
              isPouring={isPouring}
              pour={pourCmd}
              hoverReagent={hoveredReagent}
              dragOver={isDragOverTube}
              shakeNonce={shakeNonce}
              stirNonce={stirNonce}
              temperatureC={tubeTemp}
              isHeating={lampOn || (tubeTemp >= 60 && (liquidReagents.length > 0 || tubeEntries.length === 0))}
              lampOn={lampOn}
              isGlowing={isEffectGlowing}
              glowColorHex={activeReaction?.effect.glowColorHex ?? null}
              glowPulseHz={activeReaction?.effect.glowPulseHz ?? 1.0}
              hasBubbles={Boolean(activeReaction?.effect.hasBubbles)}
              bubbleColorHex={activeReaction?.effect.gasColorHex ?? 0xffffff}
              hasPrecipitate={activeReaction?.effect.kind === 'precipitate'}
              precipitateColorHex={activeReaction?.effect.precipitateColorHex ?? 0x38bdf8}
              hasFumes={Boolean(activeReaction?.effect.hasFumes)}
              fumeColorHex={activeReaction?.effect.fumeColorHex ?? 0xb45309}
              fumeDirection={activeReaction?.effect.fumeDirection ?? 'up'}
              solidColorHex={solidReagent?.colorHex ?? null}
              solidDissolve={Boolean(activeReaction?.effect.solidDissolve)}
              solidCoatColorHex={activeReaction?.effect.solidCoatColorHex ?? null}
              dropNonce={dropNonce}
              dropColorHex={titrationTargetHex}
              showDropper={showDropper}
              isStoppered={isStoppered}
              pressureAtm={pressureAtm}
              stopperPopNonce={stopperPopNonce}
              autoRotate={autoRotate}
              onPourImpact={(nonce) => commitPour(nonce)}
              onPick={(part) => {
                if (part === 'lamp') handleToggleLamp();
                else if (part === 'stopper') handleToggleStopper();
                else handleShakeTube();
              }}
              onTubeClick={handleShakeTube}
              onRegisterCapture={(fn) => {
                captureCanvasRef.current = fn;
              }}
            />
          </div>

          {/* Always-Visible Fill Level & Temperature Sliders + Collapsible 12 Color Presets */}
          <div className="bg-[#1E293B] border-t border-white/10">
            <div className="px-3.5 pt-2.5 pb-1.5 grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="lab-fill-slider"
                  className="text-[11px] font-semibold text-slate-200 shrink-0 w-24"
                >
                  Mực nước:{' '}
                  <span className="font-mono text-[#7DD3FC] font-bold">
                    {Math.round(computedFillLevel * 100)}%
                  </span>
                </label>
                <input
                  id="lab-fill-slider"
                  type="range"
                  aria-label="Mực chất lỏng"
                  min={0.1}
                  max={0.9}
                  step={0.05}
                  value={Math.max(0.1, computedFillLevel)}
                  onChange={(e) => setCustomFillLevel(parseFloat(e.target.value))}
                  className="w-full accent-[#0284C7] h-1.5 bg-[#0F172A] rounded-lg cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="lab-temp-slider"
                  className="text-[11px] font-semibold text-slate-200 shrink-0 w-24"
                >
                  Nhiệt độ:{' '}
                  <span className="font-mono text-[#FB923C] font-bold">{tubeTemp.toFixed(0)}°C</span>
                </label>
                <input
                  id="lab-temp-slider"
                  type="range"
                  aria-label="Nhiệt độ ống nghiệm"
                  min={-10}
                  max={200}
                  step={1}
                  value={tubeTemp}
                  onChange={(e) => setTubeTemp(parseInt(e.target.value, 10))}
                  className="w-full accent-[#FB923C] h-1.5 bg-[#0F172A] rounded-lg cursor-pointer"
                />
              </div>
            </div>

            <div className="px-3.5 py-1.5 flex items-center justify-between border-t border-white/5">
              <button
                type="button"
                onClick={() => setShowAdvancedPanel((v) => !v)}
                className="text-[11px] font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#7DD3FC]" />
                <span>{showAdvancedPanel ? 'Thu gọn bảng 12 màu' : 'Bảng 12 màu hóa chất chuẩn'}</span>
              </button>
              <button
                type="button"
                onClick={() => setAutoRotate((a) => !a)}
                aria-label={autoRotate ? 'Tạm dừng tự xoay' : 'Bật tự xoay'}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-mono border transition shrink-0 cursor-pointer ${
                  autoRotate
                    ? 'bg-cyan-500/15 text-[#7DD3FC] border-[#7DD3FC]/30'
                    : 'bg-[#0F172A] text-slate-400 border-white/10'
                }`}
              >
                {autoRotate ? '⟳ Tự xoay' : '⏸ Đứng yên'}
              </button>
            </div>

            {showAdvancedPanel && (
              <div className="px-3.5 pb-3 pt-1 flex flex-col gap-2 border-t border-white/5">

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-slate-400 font-semibold shrink-0 mr-0.5">
                    12 màu:
                  </span>
                  {CHEMICAL_VISUAL_PRESETS.map((preset) => {
                    const isSelected = activePreset?.id === preset.id && tubeEntries.length === 0;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectPreset(preset)}
                        title={`${preset.name} (${preset.colorCss})`}
                        className={`px-2 py-1 rounded-lg text-[10px] font-mono font-semibold border transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                          isSelected
                            ? 'bg-[#0F172A] border-[#FB923C] text-white'
                            : 'bg-[#0F172A]/70 border-white/10 text-slate-300 hover:border-white/30'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/30 inline-block"
                          style={{ backgroundColor: preset.colorCss }}
                        />
                        <span>{preset.formula}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* =================================================================== */}
        {/* 3. AI PHÂN TÍCH & SỔ TAY TỰ ĐỘNG GHI (RIGHT: 3 COLS)                */}
        {/* =================================================================== */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          {/* AI Analysis + Friendly Notice Panel */}
          <div className="bg-[#1E293B] p-4 rounded-2xl border border-white/10 flex flex-col gap-3 shadow-xl">
            <h3 className="font-bold text-white text-xs uppercase tracking-wide flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#86EFAC]" />
              <span>AI Tự Nhận Diện Phản Ứng</span>
            </h3>

            {/* Friendly AI Notice (Cases 1, 2, 4 — NEVER harsh) */}
            {friendlyNotice && (
              <div
                data-testid="ai-friendly-notice"
                className="p-3 rounded-xl bg-sky-950/60 border border-sky-400/35 text-xs space-y-1"
              >
                <div className="flex items-start gap-2">
                  <Lightbulb className="w-4 h-4 text-[#7DD3FC] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-white font-medium leading-snug">{friendlyNotice.message}</p>
                    <p className="text-[11px] text-sky-200 leading-snug">
                      💡 {friendlyNotice.suggestion}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeReaction ? (
              <div className="space-y-2.5" data-testid="ai-active-reaction">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="px-2 py-0.5 rounded bg-emerald-950/70 text-[#86EFAC] border border-emerald-500/30 font-semibold">
                    Nhóm {activeReaction.group}: {activeReaction.groupLabel}
                  </span>
                  <span className="font-mono text-slate-400">Ưu tiên #{activeReaction.priority}</span>
                </div>

                <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-[#86EFAC] text-xs font-bold font-mono">
                  {activeReaction.equation}
                </div>

                <div className="p-2.5 rounded-xl bg-[#0F172A] border border-white/5 space-y-1 text-[11px]">
                  <span className="text-slate-400 font-semibold block">Hiện tượng quan sát:</span>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-100">
                    {activeReaction.observations.map((obs, idx) => (
                      <li key={idx}>{obs}</li>
                    ))}
                  </ul>
                  {activeExcessNote && (
                    <p className="pt-1 text-[10px] text-[#7DD3FC] border-t border-white/5 mt-1.5">
                      ⚖️ {activeExcessNote}
                    </p>
                  )}
                </div>

                {activeReaction.safetyNote && (
                  <div className="p-2.5 rounded-xl bg-amber-950/70 border border-amber-500/40 text-[11px] text-amber-100 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>{activeReaction.safetyNote}</span>
                  </div>
                )}

                <div className="text-[11px] text-slate-300 bg-[#0F172A] p-2.5 rounded-xl border border-white/5">
                  <strong className="text-[#7DD3FC] block mb-0.5">Giải thích nhanh:</strong>
                  {activeReaction.explanation}
                </div>
              </div>
            ) : !friendlyNotice ? (
              <div className="h-36 flex flex-col items-center justify-center text-center p-3 rounded-xl bg-[#0F172A]/60 border border-dashed border-white/10 text-xs text-slate-400">
                <span className="text-2xl mb-1 opacity-70">🧪</span>
                <span className="text-slate-200 font-medium">
                  Kéo hoặc click 2 hóa chất bất kỳ vào ống
                </span>
                <span className="text-[11px] text-slate-500 mt-1">
                  AI tự quét 10 nhóm phản ứng, chạy hiệu ứng 3D và tự ghi vào sổ tay!
                </span>
              </div>
            ) : null}
          </div>

          {/* Upgraded Auto-Logging Lab Notebook (Prompt 5) */}
          <div
            className="bg-[#1E293B] p-4 rounded-2xl border border-white/10 flex flex-col gap-3 shadow-xl flex-1 max-h-[450px]"
            data-testid="lab-notebook-panel"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
              <h4 className="font-bold text-white text-xs uppercase tracking-wide flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#7DD3FC]" />
                <span>Sổ Tay ({notebook.length})</span>
              </h4>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setNotebookSort((s) => (s === 'time' ? 'type' : 'time'))}
                  title="Sắp xếp theo thời gian hoặc loại phản ứng"
                  className="px-1.5 py-1 rounded-lg bg-[#0F172A] hover:bg-slate-800 border border-white/10 text-[10px] text-slate-300 flex items-center gap-1 cursor-pointer"
                >
                  <ArrowUpDown className="w-3 h-3 text-[#7DD3FC]" />
                  <span>{notebookSort === 'time' ? 'Mới nhất' : 'Theo loại'}</span>
                </button>

                {notebook.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleExportReport}
                      title="Xuất báo cáo sổ tay (HTML/In PDF)"
                      className="px-1.5 py-1 rounded-lg bg-[#0F172A] hover:bg-slate-800 border border-white/10 text-[10px] text-[#86EFAC] flex items-center gap-1 cursor-pointer"
                    >
                      <FileDown className="w-3 h-3" />
                      <span>Xuất</span>
                    </button>

                    {!confirmClearAll ? (
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(true)}
                        aria-label="Xóa tất cả sổ tay"
                        title="Xóa tất cả"
                        className="p-1 rounded-lg bg-[#0F172A] hover:bg-rose-950/60 border border-white/10 text-slate-400 hover:text-rose-300 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setNotebook([]);
                            reactionCounterRef.current = 0;
                            reactionRepeatMapRef.current.clear();
                            setConfirmClearAll(false);
                          }}
                          className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                        >
                          Xóa hết
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearAll(false)}
                          className="px-1.5 py-0.5 rounded bg-slate-700 text-slate-200 text-[10px] cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {sortedNotebook.length === 0 ? (
                <p className="text-xs text-slate-500 italic text-center py-8">
                  Phương trình, hiện tượng và ghi chú sẽ tự động lưu tại đây sau mỗi phản ứng.
                </p>
              ) : (
                sortedNotebook.map((entry) => (
                  <div
                    key={entry.uid}
                    data-testid="notebook-entry-card"
                    style={{
                      backgroundColor: '#FEF3C7',
                      backgroundImage:
                        'repeating-linear-gradient(transparent, transparent 23px, rgba(180, 130, 50, 0.16) 24px)',
                    }}
                    className="p-3 rounded-xl border border-amber-300 text-[#0F172A] shadow-sm space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-1 text-[10px] border-b border-amber-300/70 pb-1">
                      <span className="font-mono font-bold text-slate-800">
                        Phản ứng #{entry.index} — {entry.time}
                      </span>
                      {entry.repeatCount > 1 && (
                        <span className="px-1.5 py-0.2 rounded bg-amber-200 text-amber-900 border border-amber-400 font-semibold">
                          Lần {entry.repeatCount}
                        </span>
                      )}
                    </div>

                    <div className="font-mono text-[11px] font-bold text-orange-700 leading-snug">
                      {entry.reaction.equation}
                    </div>

                    <div className="text-[10px] text-emerald-800 font-semibold">
                      Loại: {entry.reaction.reactionTypeLabel}
                    </div>

                    <ul className="list-disc pl-3.5 text-[10px] text-slate-800 space-y-0.5">
                      {entry.reaction.observations.slice(0, 2).map((o, idx) => (
                        <li key={idx}>{o}</li>
                      ))}
                    </ul>

                    {entry.snapshotUrl && (
                      <div className="pt-1">
                        <img
                          src={entry.snapshotUrl}
                          alt={`Ảnh ống nghiệm phản ứng #${entry.index}`}
                          className="w-full h-24 object-cover rounded-lg border border-amber-300"
                        />
                      </div>
                    )}

                    <input
                      type="text"
                      value={entry.studentNote}
                      onChange={(e) => handleUpdateNote(entry.uid, e.target.value)}
                      placeholder="Ghi chú riêng của bạn..."
                      aria-label={`Ghi chú cho phản ứng #${entry.index}`}
                      className="w-full px-2 py-1 rounded-lg bg-white/80 border border-amber-300 text-[10px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
                    />

                    <div className="flex items-center justify-between gap-1 pt-1 border-t border-amber-300/70">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleCopyEntry(entry)}
                          aria-label={`Copy phản ứng #${entry.index}`}
                          className="px-2 py-1 rounded-md bg-white/80 hover:bg-white border border-amber-300 text-[10px] text-slate-800 flex items-center gap-1 cursor-pointer"
                        >
                          {copiedUid === entry.uid ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-700 font-semibold">Đã copy</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3 text-sky-700" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCaptureEntry(entry.uid)}
                          aria-label={`Chụp ảnh ống nghiệm cho phản ứng #${entry.index}`}
                          className="px-2 py-1 rounded-md bg-white/80 hover:bg-white border border-amber-300 text-[10px] text-slate-800 flex items-center gap-1 cursor-pointer"
                        >
                          <Camera className="w-3 h-3 text-orange-600" />
                          <span>Chụp</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(entry.uid)}
                        aria-label={`Xóa phản ứng #${entry.index}`}
                        className="p-1 rounded-md text-slate-600 hover:text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};