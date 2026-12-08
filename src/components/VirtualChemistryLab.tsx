import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  REAGENTS_SHELF,
  ChemicalReagent,
} from '../data/virtualLabData';
import {
  AI_REACTIONS_DB,
  AiReactionRecord,
  FriendlyNotice,
  SubstancePhysicalState,
  TubeSubstanceEntry,
  buildUnknownChemicalNotice,
  scanTubeAndDecideReactions,
} from '../utils/aiReactionEngine';
import {
  ChemicalVisualPreset,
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
  Trash2,
  Waves,
  Pipette,
  Search,
  Copy,
  Check,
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

const LAB_REACT_PRESETS = [
  { id: 'precipitate', label: 'Tạo kết tủa', subtitle: 'CuSO₄ + NaOH', reagents: ['CuSO4', 'NaOH'] },
  { id: 'bubbles', label: 'Sủi bọt', subtitle: 'Zn + HCl', reagents: ['Zn', 'HCl'] },
  { id: 'color_change', label: 'Đổi màu', subtitle: 'Fe + CuSO₄', reagents: ['Fe', 'CuSO4'] },
  { id: 'heat', label: 'Tỏa nhiệt', subtitle: 'CaO + H₂O', reagents: ['CaO', 'H2O'] },
] as const;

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

  // 3D Canvas interactive states (tube starts empty & crystal-clear until user clicks a reagent)
  const [autoRotate] = useState<boolean>(false);
  const [isPouring, setIsPouring] = useState<boolean>(false);
  const [pouringReagent, setPouringReagent] = useState<ChemicalReagent | null>(null);
  const [pourMl] = useState<number>(5);
  const [pourCmd, setPourCmd] = useState<PourCommand | null>(null);
  const [hoveredReagent, setHoveredReagent] = useState<HoverPreview | null>(null);
  const [lampOn, setLampOn] = useState<boolean>(false);
  const [tubeTemp, setTubeTemp] = useState<number>(25);
  const [customFillLevel, setCustomFillLevel] = useState<number | null>(null);
  const [activePreset, setActivePreset] = useState<ChemicalVisualPreset | null>(null);
  const [shakeNonce, setShakeNonce] = useState<number>(0);
  const [stirNonce, setStirNonce] = useState<number>(0);
  const [manualGlow, setManualGlow] = useState<boolean>(false);
  const [showFirstTimeTooltip, setShowFirstTimeTooltip] = useState<boolean>(true);
  const [isDraining, setIsDraining] = useState<boolean>(false);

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
  const drainTimerRef = useRef<number | null>(null);
  const pendingPourQueueRef = useRef<Map<number, { reagent: ChemicalReagent; ml: number }>>(new Map());
  const pourNonceRef = useRef<number>(0);
  const captureCanvasRef = useRef<(() => string | null) | null>(null);

  const clearPendingTimers = () => {
    queueTimersRef.current.forEach((id) => window.clearTimeout(id));
    queueTimersRef.current = [];
    setPendingQueueCount(0);
  };

  useEffect(() => {
    const tooltipTimer = window.setTimeout(() => {
      setShowFirstTimeTooltip(false);
    }, 3000);
    return () => {
      window.clearTimeout(tooltipTimer);
      clearPendingTimers();
      if (pourTimerRef.current !== null) {
        window.clearTimeout(pourTimerRef.current);
      }
      if (drainTimerRef.current !== null) {
        window.clearTimeout(drainTimerRef.current);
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
    setShowFirstTimeTooltip(false);
    if (drainTimerRef.current !== null) {
      window.clearTimeout(drainTimerRef.current);
      drainTimerRef.current = null;
    }
    setIsDraining(false);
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
    // Safety fallback for headless environments + crisp 0.5s pour UX
    pourTimerRef.current = window.setTimeout(() => {
      commitPour(nextNonce);
    }, 500);
  };

  // Remove a single chemical from test tube (by chip or clicking an active bottle again)
  const handleRemoveReagent = (reagentId: string) => {
    setShowFirstTimeTooltip(false);
    if (drainTimerRef.current !== null) {
      window.clearTimeout(drainTimerRef.current);
      drainTimerRef.current = null;
    }
    setIsDraining(false);
    clearPendingTimers();
    triggeredIdsRef.current.clear();
    sound.playClick();
    setActiveReaction(null);
    setActiveExcessNote(null);
    setFriendlyNotice(null);
    setCustomFillLevel(null);
    setTubeEntries((prev) => {
      const next = prev.filter((e) => e.id !== reagentId);
      if (next.length === 0) {
        setTubeTemp(25);
        setManualGlow(false);
      }
      return next;
    });
  };

  // Click bottle to add (if absent) or remove (if already inside tube)
  const handleToggleReagent = (reagent: ChemicalReagent) => {
    const alreadyInTube = tubeEntries.some((e) => e.id === reagent.id);
    if (alreadyInTube) {
      handleRemoveReagent(reagent.id);
      return;
    }
    handleAddReagent(reagent);
  };

  // Load a quick multi-reagent experiment cleanly
  const handleQuickExperiment = (reagentIds: readonly string[]) => {
    setShowFirstTimeTooltip(false);
    if (drainTimerRef.current !== null) {
      window.clearTimeout(drainTimerRef.current);
      drainTimerRef.current = null;
    }
    setIsDraining(false);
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

  // Clear all with smooth 0.5s liquid drain animation
  const handleClearAllWithDrain = () => {
    setShowFirstTimeTooltip(false);
    if (drainTimerRef.current !== null) {
      window.clearTimeout(drainTimerRef.current);
      drainTimerRef.current = null;
    }
    if (pourTimerRef.current !== null) {
      window.clearTimeout(pourTimerRef.current);
      pourTimerRef.current = null;
    }
    clearPendingTimers();
    pendingPourQueueRef.current.clear();
    setIsPouring(false);
    setPouringReagent(null);

    if (computedFillLevel <= 0.02 && tubeEntries.length === 0 && !activePreset) {
      handleResetTube();
      return;
    }

    sound.playReset();
    setIsDraining(true);
    setCustomFillLevel(0);
    drainTimerRef.current = window.setTimeout(() => {
      drainTimerRef.current = null;
      setIsDraining(false);
      handleResetTube();
    }, 500);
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
      ? Math.min(0.92, Math.max(0.45, mlToFill(Math.min(18.5, totalTrackedLiquidMl))))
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

  // AI-suggested partner chemicals that react with substances currently in the tube
  const suggestedPartners = useMemo(() => {
    if (tubeEntries.length === 0) return [] as ChemicalReagent[];
    const presentIds = new Set(tubeEntries.map((e) => e.id));
    const partnerScores = new Map<string, number>();

    for (const rx of AI_REACTIONS_DB) {
      const [a, b] = rx.reactants;
      const aIn = presentIds.has(a);
      const bIn = presentIds.has(b);
      if (aIn && !bIn) {
        const score = 10 - rx.priority;
        if ((partnerScores.get(b) ?? -1) < score) partnerScores.set(b, score);
      } else if (bIn && !aIn) {
        const score = 10 - rx.priority;
        if ((partnerScores.get(a) ?? -1) < score) partnerScores.set(a, score);
      }
    }

    return Array.from(partnerScores.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => REAGENTS_SHELF.find((r) => r.id === id))
      .filter((r): r is ChemicalReagent => Boolean(r))
      .slice(0, 4);
  }, [tubeEntries]);

  const sortedNotebook = notebook;
  const mercuryPct = Math.max(6, Math.min(100, ((tubeTemp + 10) / 210) * 100));

  return (
    <div className="w-full flex flex-col gap-2.5 bg-[#F8FAFC] text-slate-900" data-testid="virtual-lab-root">
      {/* =================================================================== */}
      {/* 0. THANH HIỂN THỊ CHẤT ĐANG CÓ TRÊN ỐNG NGHIỆM + XÓA HẾT           */}
      {/* =================================================================== */}
      <div
        data-testid="active-contents-bar"
        className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-between gap-2 min-h-[42px]"
      >
        <div className="flex items-center gap-2 overflow-x-auto flex-1">
          <span className="text-[13px] font-bold text-slate-700 shrink-0">Đang có:</span>
          {tubeEntries.length > 0 ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              {tubeEntries.map((entry, idx) => {
                const reagentMeta = REAGENTS_SHELF.find((r) => r.id === entry.id);
                return (
                  <React.Fragment key={entry.id}>
                    {idx > 0 && <span className="text-slate-400 text-xs select-none">•</span>}
                    <button
                      type="button"
                      onClick={() => handleRemoveReagent(entry.id)}
                      title={`Click để bỏ ${entry.formula} ra khỏi ống`}
                      data-testid={`active-chip-${entry.id}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 hover:bg-rose-50 border border-slate-300 hover:border-rose-300 text-xs font-mono font-bold text-slate-800 transition cursor-pointer"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-slate-400/50 shrink-0"
                        style={{ backgroundColor: reagentMeta?.colorCss ?? '#0284C7' }}
                      />
                      <span>{entry.formula}</span>
                      <X className="w-3 h-3 text-slate-500" />
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
          ) : (
            <span className="text-xs text-slate-500 truncate">
              Chưa có chất — click nút hóa chất bên dưới để rót vào ống
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleClearAllWithDrain}
          disabled={isDraining}
          data-testid="clear-all-btn"
          title="Rút hết chất lỏng và reset ống nghiệm về trạng thái trống"
          className="px-3.5 py-1 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition cursor-pointer active:scale-95 disabled:opacity-50 shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{isDraining ? 'Đang rút...' : 'Xóa hết'}</span>
        </button>
      </div>

      {/* =================================================================== */}
      {/* 1. ỐNG NGHIỆM 3D TRONG SUỐT (NỀN #F8FAFC, CHỈ 1 ỐNG Ở GIỮA)         */}
      {/* =================================================================== */}
      <section className="relative w-full h-[56vh] min-h-[400px] rounded-2xl overflow-hidden border border-slate-200 bg-[#F8FAFC] shadow-sm">
        {/* Pure Visual Mercury Thermometer */}
        <div
          className="absolute top-3 left-3 z-20 flex flex-col items-center pointer-events-none"
          title={`Nhiệt kế thủy ngân: ${Math.round(tubeTemp)}°C`}
          aria-label="Nhiệt kế thủy ngân"
        >
          <div className="w-3.5 h-24 rounded-t-full bg-white/90 border border-slate-300 p-0.5 flex flex-col justify-end relative overflow-hidden shadow-xs">
            <div className="absolute inset-x-0 top-2.5 bottom-2.5 flex flex-col justify-between px-0.5 opacity-55">
              <span className="w-1.5 h-px bg-slate-500" />
              <span className="w-2 h-px bg-slate-500" />
              <span className="w-1.5 h-px bg-slate-500" />
              <span className="w-2 h-px bg-slate-500" />
              <span className="w-1.5 h-px bg-slate-500" />
            </div>
            <div
              className="w-full rounded-t-full transition-all duration-300"
              style={{
                height: `${mercuryPct}%`,
                backgroundColor: tubeTemp >= 60 ? '#EF4444' : '#FB923C',
              }}
            />
          </div>
          <div
            className="w-5 h-5 -mt-1 rounded-full border border-slate-300 shadow-xs"
            style={{ backgroundColor: tubeTemp >= 60 ? '#EF4444' : '#FB923C' }}
          />
        </div>

        {/* Minimal Top-Right Action Strip */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleShakeTube}
            title="Lắc ống nghiệm"
            aria-label="Lắc ống nghiệm"
            className="w-8 h-8 rounded-lg bg-white/90 hover:bg-slate-100 text-sky-600 border border-slate-200 shadow-xs flex items-center justify-center cursor-pointer"
          >
            <Waves className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleToggleLamp}
            title="Đun nóng bằng đèn cồn"
            aria-label="Đốt đèn cồn"
            className={`w-8 h-8 rounded-lg border shadow-xs flex items-center justify-center cursor-pointer ${
              lampOn
                ? 'bg-[#FB923C] text-white border-orange-500'
                : 'bg-white/90 hover:bg-slate-100 text-orange-500 border-slate-200'
            }`}
          >
            <Flame className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleTitrationDrop}
            title="Nhỏ từng giọt"
            aria-label="Nhỏ giọt"
            className="w-8 h-8 rounded-lg bg-white/90 hover:bg-slate-100 text-pink-600 border border-slate-200 shadow-xs flex items-center justify-center cursor-pointer"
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
            className={`w-8 h-8 rounded-lg border shadow-xs flex items-center justify-center cursor-pointer ${
              isEffectGlowing
                ? 'bg-emerald-500 text-white border-emerald-600'
                : 'bg-white/90 hover:bg-slate-100 text-amber-500 border-slate-200'
            }`}
          >
            <Sun className="w-4 h-4" />
          </button>
        </div>

        {showFirstTimeTooltip && !isPouring && !popNotice && (
          <div
            data-testid="first-time-tooltip"
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 bg-white/95 backdrop-blur-sm border border-sky-200 px-4 py-1.5 rounded-full text-xs font-medium text-slate-700 shadow-md pointer-events-none whitespace-nowrap"
          >
            👆 Click vào nút hóa chất bên dưới để rót vào ống
          </div>
        )}

        {isPouring && pouringReagent && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-white/95 border border-orange-300 px-3 py-1 rounded-full text-[11px] font-semibold text-slate-800 shadow-sm pointer-events-none">
            Đang rót {pouringReagent.id}...
          </div>
        )}

        {popNotice && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-rose-600 px-3 py-1 rounded-full text-[11px] font-semibold text-white shadow-sm pointer-events-none">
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
          dragOver={false}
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
          precipitateColorHex={activeReaction?.effect.precipitateColorHex ?? 0x0284c7}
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
      </section>

      {/* =================================================================== */}
      {/* 1b. AI GỢI Ý CHẤT CỘNG TÁC ("Thử thêm: [NaOH] [Fe] [CuCl2]")       */}
      {/* =================================================================== */}
      {suggestedPartners.length > 0 && (
        <div
          data-testid="ai-suggestions-bar"
          className="px-3.5 py-1.5 rounded-xl bg-white border border-sky-200 shadow-xs flex items-center gap-2 overflow-x-auto"
        >
          <span className="text-[12px] font-bold text-sky-700 shrink-0">Thử thêm:</span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {suggestedPartners.map((partner) => (
              <button
                key={partner.id}
                type="button"
                onClick={() => handleAddReagent(partner)}
                data-testid={`suggest-chip-${partner.id}`}
                title={`Thêm ${partner.formula} (${partner.name}) để tạo phản ứng`}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 hover:bg-sky-100 border border-sky-200 hover:border-sky-400 text-xs font-mono font-bold text-sky-900 transition cursor-pointer active:scale-95"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-slate-400/40 shrink-0"
                  style={{ backgroundColor: partner.colorCss }}
                />
                <span>+ {partner.id}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* 2. SLIDER MỰC NƯỚC + NHIỆT ĐỘ                                       */}
      {/* =================================================================== */}
      <div className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
        <div className="flex items-center gap-2">
          <label
            htmlFor="lab-fill-slider"
            className="text-[11px] font-semibold text-slate-700 shrink-0 w-24"
          >
            Mực nước:{' '}
            <span className="font-mono text-sky-600 font-bold">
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
            className="w-full accent-sky-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="lab-temp-slider"
            className="text-[11px] font-semibold text-slate-700 shrink-0 w-24"
          >
            Nhiệt độ:{' '}
            <span className="font-mono text-orange-600 font-bold">{tubeTemp.toFixed(0)}°C</span>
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
            className="w-full accent-orange-500 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
          />
        </div>
      </div>

      {/* =================================================================== */}
      {/* 2b. 4 PRESET PHẢN ỨNG PHỔ BIẾN                                      */}
      {/* =================================================================== */}
      <div
        data-testid="preset-reactions-bar"
        className="grid grid-cols-2 sm:grid-cols-4 gap-2"
      >
        {LAB_REACT_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => handleQuickExperiment(preset.reagents)}
            data-testid={`preset-btn-${preset.id}`}
            className="px-3 py-2 rounded-xl bg-white hover:bg-sky-50 border border-slate-200 hover:border-sky-300 shadow-xs text-left transition cursor-pointer active:scale-[0.98] flex items-center justify-between gap-2"
          >
            <span className="text-xs font-bold text-slate-800 truncate">{preset.label}</span>
            <span className="text-[11px] font-mono font-semibold text-sky-600 shrink-0">{preset.subtitle}</span>
          </button>
        ))}
      </div>

      {/* =================================================================== */}
      {/* 3. KỆ HÓA CHẤT HTML DƯỚI CÙNG (NÚT TRÒN CLICK ĐỂ RÓT, BỎ KÉO THẢ) */}
      {/* =================================================================== */}
      <div className="px-3 py-2.5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col gap-2">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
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
                onMouseEnter={() => setHoveredReagent(hoverData)}
                onMouseLeave={() => setHoveredReagent(null)}
                onClick={() => handleToggleReagent(reagent)}
                data-testid={`shelf-bottle-${reagent.id}`}
                title={
                  tracked
                    ? `${reagent.formula} đang trong ống — click để bỏ ra`
                    : `Click để rót ${reagent.formula} (${reagent.name})`
                }
                className={`relative shrink-0 w-14 h-14 rounded-full border-2 transition flex flex-col items-center justify-center cursor-pointer active:scale-95 shadow-xs ${
                  tracked
                    ? 'border-emerald-500 ring-2 ring-emerald-200'
                    : 'border-slate-200 hover:border-sky-400'
                }`}
                style={{
                  backgroundColor: reagent.colorCss,
                  color: reagent.textColorCss,
                }}
              >
                {tracked && (
                  <span
                    data-testid={`bottle-check-${reagent.id}`}
                    aria-label="Đã thêm vào ống"
                    className="absolute -top-1 -right-1 z-20 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow"
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                )}
                <span className="font-mono font-extrabold text-[11px] leading-none drop-shadow-xs">
                  {reagent.id}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowFullShelf((v) => !v);
            }}
            title={showFullShelf ? 'Thu gọn về 12 chất chuẩn' : 'Mở rộng thêm 27 hóa chất'}
            className="shrink-0 w-14 h-14 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-mono font-bold text-slate-700 flex items-center justify-center cursor-pointer"
          >
            {showFullShelf ? '12' : `+${REAGENTS_SHELF.length - 12}`}
          </button>
        </div>

        {showFullShelf && (
          <div className="flex items-center gap-2 pt-1">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3 h-3 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm hóa chất..."
                aria-label="Tìm hóa chất trên kệ"
                className="w-full pl-7 pr-6 py-1 rounded-lg bg-slate-50 border border-slate-300 focus:border-sky-500 focus:outline-none text-xs text-slate-800 placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            {unknownChemicalNotice && (
              <span data-testid="unknown-chemical-notice" className="text-[11px] text-sky-700">
                {unknownChemicalNotice.message}
              </span>
            )}
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* 4. SỔ TAY 1 DÒNG MỖI PHẢN ỨNG                                      */}
      {/* =================================================================== */}
      {(sortedNotebook.length > 0 || friendlyNotice || pendingQueueCount > 0) && (
        <div
          className="px-3 py-2 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col gap-1.5"
          data-testid="lab-notebook-panel"
        >
          {friendlyNotice && (
            <div
              data-testid="ai-friendly-notice"
              className="font-mono text-[13px] text-sky-700 whitespace-nowrap overflow-x-auto"
            >
              {friendlyNotice.message}
            </div>
          )}

          {pendingQueueCount > 0 && (
            <div className="font-mono text-[12px] text-amber-700">
              Đang chạy nối tiếp (+{pendingQueueCount})...
            </div>
          )}

          {sortedNotebook.map((entry) => (
            <div
              key={entry.uid}
              data-testid="notebook-entry-card"
              className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
            >
              <div className="font-mono text-[13px] text-slate-800 whitespace-nowrap overflow-x-auto flex-1 min-w-0">
                {entry.reaction.equation} • {entry.reaction.observations[0]}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyEntry(entry)}
                  aria-label={`Copy phản ứng #${entry.index}`}
                  title="Copy"
                  className="p-1 rounded hover:bg-slate-200 text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  {copiedUid === entry.uid ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteEntry(entry.uid)}
                  aria-label={`Xóa phản ứng #${entry.index}`}
                  title="Xóa"
                  className="p-1 rounded hover:bg-rose-100 text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};