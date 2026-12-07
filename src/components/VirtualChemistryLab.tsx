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
  Thermometer,
  Trash2,
  Waves,
  Pipette,
  Search,
  Copy,
  Check,
  Camera,
  X,
  Flame,
  Sun,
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

const CORE_12_REAGENT_IDS = new Set([
  'HCl',
  'NaOH',
  'CuSO4',
  'FeCl3',
  'FeSO4',
  'CuCl2',
  'KMnO4',
  'AgNO3',
  'Phenol',
  'QuyTim',
  'Zn',
  'Fe',
]);

export const VirtualChemistryLab: React.FC = () => {
  // Tracked substances inside test tube
  const [tubeEntries, setTubeEntries] = useState<TubeSubstanceEntry[]>([]);
  const [activeReaction, setActiveReaction] = useState<AiReactionRecord | null>(null);
  const [, setActiveExcessNote] = useState<string | null>(null);
  const [friendlyNotice, setFriendlyNotice] = useState<FriendlyNotice | null>(null);
  const [pendingQueueCount, setPendingQueueCount] = useState<number>(0);

  // Shelf mode (compact 12 core chemicals by default, expandable to 39)
  const [showFullShelf, setShowFullShelf] = useState<boolean>(false);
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

  // Filter shelf cleanly (12 core bottles compactly by default, or all 39 with search)
  const trimmedSearch = searchQuery.trim().toLowerCase();
  const filteredReagents = useMemo(() => {
    const baseList = showFullShelf || trimmedSearch
      ? REAGENTS_SHELF
      : REAGENTS_SHELF.filter((r) => CORE_12_REAGENT_IDS.has(r.id));
    if (!trimmedSearch) return baseList;
    return baseList.filter(
      (r) =>
        r.id.toLowerCase().includes(trimmedSearch) ||
        r.formula.toLowerCase().includes(trimmedSearch) ||
        r.name.toLowerCase().includes(trimmedSearch)
    );
  }, [showFullShelf, trimmedSearch]);

  const unknownChemicalNotice =
    trimmedSearch.length > 0 && filteredReagents.length === 0
      ? buildUnknownChemicalNotice(searchQuery)
      : null;

  const sortedNotebook = notebook;
  const mercuryPct = Math.max(6, Math.min(100, ((tubeTemp + 10) / 210) * 100));

  return (
    <div className="w-full bg-[#0F172A]" data-testid="virtual-lab-root">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(172px,15%)_minmax(0,60%)_minmax(240px,25%)] gap-3 items-stretch">
        {/* =================================================================== */}
        {/* 1. KỆ HÓA CHẤT SIÊU GỌN (15% — 12 LỌ 40x40px, GRID 2 CỘT)           */}
        {/* =================================================================== */}
        <aside className="bg-[#1E293B] p-2.5 rounded-2xl border border-white/10 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-1 pb-1.5 border-b border-white/10">
            <span className="text-[11px] font-bold text-[#86EFAC] uppercase tracking-wide">
              Kệ hóa chất
            </span>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowFullShelf((v) => !v);
              }}
              title="Chuyển 12 chất chuẩn / toàn bộ 39 hóa chất"
              className="px-1.5 py-0.5 rounded-md bg-[#0F172A] border border-white/10 text-[10px] font-mono text-slate-300 hover:text-white cursor-pointer"
            >
              {showFullShelf ? '12 chuẩn' : `+${REAGENTS_SHELF.length - 12}`}
            </button>
          </div>

          {showFullShelf && (
            <div className="relative">
              <Search className="w-3 h-3 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm chất..."
                aria-label="Tìm hóa chất trên kệ"
                className="w-full pl-6 pr-6 py-1 rounded-lg bg-[#0F172A] border border-white/10 focus:border-[#86EFAC] focus:outline-none text-[11px] text-white placeholder:text-slate-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {unknownChemicalNotice ? (
            <div
              data-testid="unknown-chemical-notice"
              className="p-2.5 rounded-xl bg-[#0F172A] border border-sky-400/30 text-center space-y-1.5 my-2"
            >
              <p className="text-[11px] font-semibold text-white">{unknownChemicalNotice.message}</p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-2 py-1 rounded-lg bg-[#1E293B] text-[10px] text-[#7DD3FC] cursor-pointer"
              >
                Hiện lại kệ
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-1.5 overflow-y-auto max-h-[540px] pr-0.5">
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
                    title={`${reagent.formula} — ${reagent.name}`}
                    className={`p-1.5 rounded-xl border transition flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                      tracked
                        ? 'bg-emerald-950/35 border-[#86EFAC]/60'
                        : 'bg-[#0F172A] hover:bg-slate-800 border-white/10 hover:border-[#86EFAC]/50'
                    }`}
                  >
                    {/* Compact 40x40px Reagent Bottle Icon */}
                    <div className="w-10 h-10 rounded-lg relative overflow-hidden border border-white/25 bg-slate-950/80 flex items-center justify-center shrink-0">
                      <div
                        className="absolute bottom-0 inset-x-0 h-[72%] opacity-90"
                        style={{ backgroundColor: reagent.colorCss }}
                      />
                      <span
                        className="relative z-10 font-mono font-bold text-[10px] drop-shadow"
                        style={{ color: reagent.textColorCss }}
                      >
                        {reagent.id}
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-[11px] text-white truncate max-w-full">
                      {reagent.id}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* =================================================================== */}
        {/* 2. ỐNG NGHIỆM CHÍNH (60% — TO, RÕ, CHỈ SLIDER + NÚT XÓA GÓC)        */}
        {/* =================================================================== */}
        <section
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
          className={`relative rounded-2xl overflow-hidden border bg-[#0F172A] flex flex-col ${
            isDragOverTube ? 'border-[#7DD3FC] ring-2 ring-[#7DD3FC]/40' : 'border-white/10'
          }`}
        >
          <div className="relative flex-1 min-h-[540px] lg:h-[calc(100vh-124px)] bg-[#0F172A]">
            {/* Visual Mercury Thermometer Strip (top-left) */}
            <div
              className="absolute top-3 left-3 z-20 flex items-center gap-2 bg-[#1E293B]/90 px-2.5 py-2 rounded-xl border border-white/10 pointer-events-none"
              title="Nhiệt kế thủy ngân (-10°C đến 200°C)"
            >
              <div className="w-2.5 h-16 rounded-full bg-[#0F172A] border border-white/20 p-0.5 flex flex-col justify-end overflow-hidden">
                <div
                  className="w-full rounded-full transition-all duration-300"
                  style={{
                    height: `${mercuryPct}%`,
                    backgroundColor: tubeTemp >= 60 ? '#EF4444' : '#FB923C',
                  }}
                />
              </div>
              <div className="flex flex-col text-[11px] font-mono leading-tight">
                <span className="text-[#FB923C] font-bold flex items-center gap-1">
                  <Thermometer className="w-3 h-3" />
                  {tubeTemp.toFixed(0)}°C
                </span>
                <span className="text-[#7DD3FC]">{fillToMl(computedFillLevel).toFixed(1)} mL</span>
                {tubeEntries.length > 0 && (
                  <span className="text-[#86EFAC] text-[10px]">
                    {tubeEntries.map((e) => e.id).join(' + ')}
                  </span>
                )}
              </div>
            </div>

            {/* Minimal Top-Right Action Strip + Small Corner "Xóa" Button */}
            <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleShakeTube}
                title="Lắc ống nghiệm"
                aria-label="Lắc ống nghiệm"
                className="w-8 h-8 rounded-lg bg-[#1E293B]/90 hover:bg-slate-700 text-cyan-300 border border-white/10 flex items-center justify-center cursor-pointer"
              >
                <Waves className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleLamp}
                title="Đốt đèn cồn đun nóng"
                aria-label="Đốt đèn cồn"
                className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                  lampOn
                    ? 'bg-[#FB923C] text-slate-950 border-orange-400'
                    : 'bg-[#1E293B]/90 hover:bg-slate-700 text-orange-300 border-white/10'
                }`}
              >
                <Flame className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleTitrationDrop}
                title="Nhỏ từng giọt"
                aria-label="Nhỏ giọt"
                className="w-8 h-8 rounded-lg bg-[#1E293B]/90 hover:bg-slate-700 text-pink-300 border border-white/10 flex items-center justify-center cursor-pointer"
              >
                <Pipette className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setManualGlow((g) => !g);
                }}
                title="Tắt/mở hiệu ứng phát sáng"
                aria-label="Phát sáng"
                className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                  isEffectGlowing
                    ? 'bg-[#86EFAC] text-slate-950 border-emerald-400'
                    : 'bg-[#1E293B]/90 hover:bg-slate-700 text-sky-300 border-white/10'
                }`}
              >
                <Sun className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResetTube}
                title="Xóa chất trong ống nghiệm"
                className="px-2.5 h-8 rounded-lg bg-[#1E293B]/90 hover:bg-rose-950/70 text-slate-200 hover:text-rose-200 border border-white/10 text-[11px] font-semibold cursor-pointer"
              >
                Xóa
              </button>
            </div>

            {isDragOverTube && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-[#1E293B]/95 border border-[#7DD3FC] px-3 py-1 rounded-lg text-[11px] font-semibold text-[#7DD3FC] pointer-events-none">
                Thả lọ hóa chất vào đây
              </div>
            )}

            {isPouring && pouringReagent && !isDragOverTube && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-[#1E293B] border border-[#FB923C] px-3 py-1 rounded-lg text-[11px] font-semibold text-white pointer-events-none">
                Đang rót {pouringReagent.id}...
              </div>
            )}

            {popNotice && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-rose-950 border border-rose-500 px-3 py-1 rounded-lg text-[11px] font-semibold text-rose-100 pointer-events-none">
                {popNotice}
              </div>
            )}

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

          {/* ONLY 2 Compact Bottom Sliders directly below test tube */}
          <div className="px-4 py-2.5 bg-[#1E293B] border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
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
        </section>

        {/* =================================================================== */}
        {/* 3. SỔ TAY GỌN (25% — CHỈ 3 DÒNG MỖI PHẢN ỨNG)                       */}
        {/* =================================================================== */}
        <aside
          className="bg-[#1E293B] p-3 rounded-2xl border border-white/10 flex flex-col gap-2.5"
          data-testid="lab-notebook-panel"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <h4 className="font-bold text-white text-xs uppercase tracking-wide">
              Sổ tay ({notebook.length})
            </h4>
            {notebook.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setNotebook([]);
                  reactionCounterRef.current = 0;
                  reactionRepeatMapRef.current.clear();
                }}
                aria-label="Xóa tất cả sổ tay"
                title="Xóa hết sổ tay"
                className="p-1 rounded-md text-slate-400 hover:text-rose-300 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {friendlyNotice && (
            <p
              data-testid="ai-friendly-notice"
              className="text-[11px] text-sky-200 bg-[#0F172A] border border-sky-400/30 rounded-lg px-2.5 py-1.5"
            >
              {friendlyNotice.message}
            </p>
          )}

          {pendingQueueCount > 0 && (
            <p className="text-[10px] font-mono text-amber-200 bg-amber-950/60 border border-amber-500/30 rounded-lg px-2.5 py-1">
              Đang chạy nối tiếp (+{pendingQueueCount} phản ứng)...
            </p>
          )}

          <div className="flex-1 overflow-y-auto space-y-2 max-h-[540px] pr-0.5">
            {sortedNotebook.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-8">
                Kéo hoặc chạm 2 hóa chất để AI tự nhận diện phản ứng.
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
                  className="p-2.5 rounded-xl border border-amber-300 text-[#0F172A] flex items-start justify-between gap-2 text-xs"
                >
                  {/* Strictly 3 lines: Equation, 1-sentence Phenomenon, Timestamp */}
                  <div className="min-w-0 space-y-0.5">
                    <div className="font-mono text-[11px] font-bold text-orange-700 truncate">
                      {entry.reaction.equation}
                    </div>
                    <p className="text-[11px] text-slate-800 line-clamp-1">
                      {entry.reaction.observations[0]}
                    </p>
                    <div className="text-[10px] font-mono text-slate-600">{entry.time}</div>
                  </div>

                  {/* Tiny right-side icon buttons */}
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopyEntry(entry)}
                      aria-label={`Copy phản ứng #${entry.index}`}
                      title="Copy phương trình"
                      className="p-1 rounded bg-white/75 hover:bg-white text-sky-700 cursor-pointer"
                    >
                      {copiedUid === entry.uid ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCaptureEntry(entry.uid)}
                      aria-label={`Chụp ảnh ống nghiệm cho phản ứng #${entry.index}`}
                      title="Chụp ảnh ống nghiệm"
                      className="p-1 rounded bg-white/75 hover:bg-white text-orange-600 cursor-pointer"
                    >
                      <Camera className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteEntry(entry.uid)}
                      aria-label={`Xóa phản ứng #${entry.index}`}
                      title="Xóa"
                      className="p-1 rounded bg-white/75 hover:bg-rose-100 text-slate-600 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};