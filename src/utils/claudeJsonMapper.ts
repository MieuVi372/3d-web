import type { GeometryDoc, DocPoint, DocEdge, DocPlane } from './geometryDoc.ts';
import { createPresetGeometryDoc } from './geometryDoc.ts';
import { CANONICAL_SHAPES } from '../data/geometryCoords.ts';
import type { V3 } from './geometryOps.ts';
import { parseToTutorProblem, type TutorProblem } from './tutorData.ts';

export interface ClaudeGeometryPointInput {
  id?: string;
  label?: string;
  coords?: number[] | { x?: number; y?: number; z?: number };
  role?: string;
  color?: string;
}

export interface ClaudeGeometryEdgeInput {
  a?: string;
  b?: string;
  role?: 'solid' | 'aux';
  forceDashed?: boolean;
  color?: string;
}

export interface ClaudeGeometryPlaneInput {
  id?: string;
  through?: string[];
  eq?: number[];
  label?: string;
}

export interface ClaudeRawPayload {
  subject?: string;
  subjectName?: string;
  grade?: string;
  topic?: string;
  title?: string;
  problemType?: string;
  givenData?: unknown;
  findTarget?: string;
  shapeType?: string;
  tutorIntro?: string;
  latexFormula?: string;
  steps?: unknown;
  conclusion?: string;
  memoryTips?: unknown;
  simplerExplanation?: {
    analogy?: string;
    description?: string;
  };
  commonMistakes?: unknown;
  geometry?: {
    points?: ClaudeGeometryPointInput[];
    edges?: ClaudeGeometryEdgeInput[];
    planes?: ClaudeGeometryPlaneInput[];
    highlightLines?: unknown;
  };
}

export interface MappedClaudeResult {
  tutorProblem: TutorProblem;
  geometryDoc: GeometryDoc;
}

const VALID_MODELS = new Set<TutorProblem['modelType']>([
  'pyramid',
  'tetrahedron',
  'prism',
  'box',
  'harmonic',
  'parabola',
  'circuit',
  'water',
]);

/** Extracts a JSON object cleanly from plain JSON text or markdown ```json fences. */
export function extractJsonObject(input: unknown): Record<string, unknown> | null {
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    return input as Record<string, unknown>;
  }
  if (typeof input !== 'string') return null;

  const trimmed = input.trim();
  if (!trimmed) return null;

  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  try {
    const parsed = JSON.parse(candidate) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        const sliced = JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as unknown;
        if (sliced && typeof sliced === 'object' && !Array.isArray(sliced)) {
          return sliced as Record<string, unknown>;
        }
      } catch {
        return null;
      }
    }
  }
  return null;
}

function toFiniteV3(raw: ClaudeGeometryPointInput['coords']): V3 | null {
  let x = NaN;
  let y = NaN;
  let z = NaN;
  if (Array.isArray(raw) && raw.length >= 3) {
    x = Number(raw[0]);
    y = Number(raw[1]);
    z = Number(raw[2]);
  } else if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    x = Number(raw.x);
    y = Number(raw.y);
    z = Number(raw.z);
  }
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return null;
  const clamp = (n: number) => Math.max(-8, Math.min(8, Math.round(n * 1000) / 1000));
  return [clamp(x), clamp(y), clamp(z)];
}

/** Ensures textbook-style phrases are rewritten in a friendly tutor tone. */
export function sanitizeTutorTone(text: string): string {
  return text
    .replace(/(^|[\s.,;:!?()[\]])Ta có(?=$|[\s.,;:!?()[\]])/g, '$1Em thấy')
    .replace(/(^|[\s.,;:!?()[\]])ta có(?=$|[\s.,;:!?()[\]])/g, '$1mình thấy')
    .replace(/(^|[\s.,;:!?()[\]])Suy ra(?=$|[\s.,;:!?()[\]])/g, '$1Nghĩa là')
    .replace(/(^|[\s.,;:!?()[\]])suy ra(?=$|[\s.,;:!?()[\]])/g, '$1nghĩa là')
    .replace(/(^|[\s.,;:!?()[\]])Do đó(?=$|[\s.,;:!?()[\]])/g, '$1Nên')
    .replace(/(^|[\s.,;:!?()[\]])do đó(?=$|[\s.,;:!?()[\]])/g, '$1nên')
    .replace(/(^|[\s.,;:!?()[\]])Hiển nhiên(?=$|[\s.,;:!?()[\]])/g, '$1Rõ ràng là')
    .replace(/(^|[\s.,;:!?()[\]])hiển nhiên(?=$|[\s.,;:!?()[\]])/g, '$1rõ ràng là');
}

function buildCanonicalBoxDoc(): GeometryDoc {
  const b = CANONICAL_SHAPES.box;
  const scale = (p: readonly [number, number, number]): V3 => [
    (p[0] - 0.5) * 2.2,
    (p[2] - 0.5) * 2.2,
    (p[1] - 0.5) * 2.2,
  ];
  return {
    points: [
      { id: 'A', label: 'A', def: { k: 'free', p: scale(b.A) } },
      { id: 'B', label: 'B', def: { k: 'free', p: scale(b.B) } },
      { id: 'C', label: 'C', def: { k: 'free', p: scale(b.C) } },
      { id: 'D', label: 'D', def: { k: 'free', p: scale(b.D) } },
      { id: "A'", label: "A'", def: { k: 'free', p: scale(b.A1) } },
      { id: "B'", label: "B'", def: { k: 'free', p: scale(b.B1) } },
      { id: "C'", label: "C'", def: { k: 'free', p: scale(b.C1) } },
      { id: "D'", label: "D'", def: { k: 'free', p: scale(b.D1) } },
    ],
    edges: [
      { a: 'A', b: 'B' },
      { a: 'B', b: 'C' },
      { a: 'C', b: 'D' },
      { a: 'D', b: 'A' },
      { a: "A'", b: "B'" },
      { a: "B'", b: "C'" },
      { a: "C'", b: "D'" },
      { a: "D'", b: "A'" },
      { a: 'A', b: "A'" },
      { a: 'B', b: "B'" },
      { a: 'C', b: "C'" },
      { a: 'D', b: "D'" },
    ],
    planes: [],
  };
}

function buildGeometryDocFromPayload(
  payload: ClaudeRawPayload,
  modelType: TutorProblem['modelType']
): GeometryDoc {
  const rawGeo = payload.geometry;
  if (rawGeo && Array.isArray(rawGeo.points) && rawGeo.points.length >= 2) {
    const points: DocPoint[] = [];
    const seenIds = new Set<string>();

    for (const pt of rawGeo.points) {
      const coords = toFiniteV3(pt?.coords);
      const rawId = typeof pt?.id === 'string' && pt.id.trim() ? pt.id.trim().slice(0, 8) : '';
      if (!coords || !rawId || seenIds.has(rawId)) continue;
      seenIds.add(rawId);
      points.push({
        id: rawId,
        label: typeof pt.label === 'string' && pt.label.trim() ? pt.label.trim().slice(0, 8) : rawId,
        def: { k: 'free', p: coords },
        role: typeof pt.role === 'string' ? pt.role : undefined,
        color: typeof pt.color === 'string' ? pt.color : undefined,
      });
    }

    if (points.length >= 2) {
      const edges: DocEdge[] = [];
      for (const e of Array.isArray(rawGeo.edges) ? rawGeo.edges : []) {
        if (typeof e?.a === 'string' && typeof e?.b === 'string' && seenIds.has(e.a) && seenIds.has(e.b) && e.a !== e.b) {
          edges.push({
            a: e.a,
            b: e.b,
            role: e.role === 'aux' ? 'aux' : 'solid',
            forceDashed: Boolean(e.forceDashed),
            color: typeof e.color === 'string' ? e.color : undefined,
          });
        }
      }

      const planes: DocPlane[] = [];
      for (let i = 0; i < (Array.isArray(rawGeo.planes) ? rawGeo.planes.length : 0); i++) {
        const pl = rawGeo.planes![i];
        if (Array.isArray(pl?.through) && pl.through.length === 3 && pl.through.every((v) => seenIds.has(v))) {
          planes.push({
            id: typeof pl.id === 'string' && pl.id.trim() ? pl.id.trim() : `plane_${i + 1}`,
            through: [pl.through[0], pl.through[1], pl.through[2]],
            label: typeof pl.label === 'string' ? pl.label : undefined,
          });
        } else if (Array.isArray(pl?.eq) && pl.eq.length === 4 && pl.eq.every((n) => Number.isFinite(Number(n)))) {
          planes.push({
            id: typeof pl.id === 'string' && pl.id.trim() ? pl.id.trim() : `plane_${i + 1}`,
            eq: [Number(pl.eq[0]), Number(pl.eq[1]), Number(pl.eq[2]), Number(pl.eq[3])],
            label: typeof pl.label === 'string' ? pl.label : undefined,
          });
        }
      }

      const highlightLines: [string, string][] = [];
      if (Array.isArray(rawGeo.highlightLines)) {
        for (const pair of rawGeo.highlightLines) {
          if (
            Array.isArray(pair) &&
            pair.length === 2 &&
            typeof pair[0] === 'string' &&
            typeof pair[1] === 'string' &&
            seenIds.has(pair[0]) &&
            seenIds.has(pair[1])
          ) {
            highlightLines.push([pair[0], pair[1]]);
          }
        }
      }

      return { points, edges, planes, highlightLines };
    }
  }

  if (modelType === 'box') return buildCanonicalBoxDoc();
  if (modelType === 'tetrahedron' || modelType === 'prism' || modelType === 'pyramid') {
    return createPresetGeometryDoc(modelType);
  }
  return createPresetGeometryDoc('pyramid');
}

function asStringArray(val: unknown, fallback: string[]): string[] {
  if (!Array.isArray(val)) return fallback;
  const cleaned = val
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((s) => sanitizeTutorTone(s.trim()));
  return cleaned.length > 0 ? cleaned : fallback;
}

/**
 * Safely maps raw Claude JSON (or fenced JSON string) into both a sanitized
 * TutorProblem (5-step conversational tutor structure) and a valid GeometryDoc.
 */
export function mapClaudeJsonToDocAndTutor(
  rawInput: unknown,
  originalPrompt: string
): MappedClaudeResult {
  const baseTutor = parseToTutorProblem(originalPrompt);
  const obj = extractJsonObject(rawInput) as ClaudeRawPayload | null;

  if (!obj) {
    return {
      tutorProblem: baseTutor,
      geometryDoc: buildGeometryDocFromPayload({}, baseTutor.modelType),
    };
  }

  const rawShape = typeof obj.shapeType === 'string' ? obj.shapeType.trim().toLowerCase() : '';
  const modelType: TutorProblem['modelType'] = VALID_MODELS.has(rawShape as TutorProblem['modelType'])
    ? (rawShape as TutorProblem['modelType'])
    : baseTutor.modelType;

  const subject: TutorProblem['subject'] =
    obj.subject === 'physics' || obj.subject === 'chemistry' || obj.subject === 'math'
      ? obj.subject
      : baseTutor.subject;

  const subjectName =
    typeof obj.subjectName === 'string' && obj.subjectName.trim()
      ? obj.subjectName.trim()
      : subject === 'physics'
        ? 'Vật Lý'
        : subject === 'chemistry'
          ? 'Hóa Học'
          : 'Toán Học';

  const rawSteps = Array.isArray(obj.steps) ? obj.steps : [];
  const mappedSteps = rawSteps
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const s = item as Record<string, unknown>;
      const title = typeof s.title === 'string' && s.title.trim() ? s.title.trim() : `Bước ${idx + 1}`;
      const explanation =
        typeof s.explanation === 'string' && s.explanation.trim() ? s.explanation.trim() : '';
      if (!explanation) return null;
      return {
        stepNum: typeof s.stepNum === 'number' && Number.isFinite(s.stepNum) ? s.stepNum : idx + 1,
        title: sanitizeTutorTone(title),
        explanation: sanitizeTutorTone(explanation),
        whyReason: sanitizeTutorTone(
          typeof s.whyReason === 'string' && s.whyReason.trim()
            ? s.whyReason.trim()
            : 'TẠI SAO: Bước này giúp mình nối các dữ kiện lại với nhau.'
        ),
        calculation: sanitizeTutorTone(
          typeof s.calculation === 'string' && s.calculation.trim() ? s.calculation.trim() : title
        ),
      };
    })
    .filter((s): s is TutorProblem['steps'][number] => s !== null);

  const steps = mappedSteps.length >= 2 ? mappedSteps.slice(0, 6) : baseTutor.steps;
  const geometryDoc = buildGeometryDocFromPayload(obj, modelType);

  const tutorProblem: TutorProblem = {
    ...baseTutor,
    id: `claude_${Date.now()}`,
    subject,
    subjectName,
    grade: typeof obj.grade === 'string' && obj.grade.trim() ? obj.grade.trim() : baseTutor.grade,
    topic: typeof obj.topic === 'string' && obj.topic.trim() ? obj.topic.trim() : baseTutor.topic,
    title: typeof obj.title === 'string' && obj.title.trim() ? sanitizeTutorTone(obj.title.trim()) : baseTutor.title,
    problemType:
      typeof obj.problemType === 'string' && obj.problemType.trim()
        ? sanitizeTutorTone(obj.problemType.trim())
        : baseTutor.problemType,
    givenData: asStringArray(obj.givenData, baseTutor.givenData),
    findTarget:
      typeof obj.findTarget === 'string' && obj.findTarget.trim()
        ? sanitizeTutorTone(obj.findTarget.trim())
        : baseTutor.findTarget,
    tutorIntro:
      typeof obj.tutorIntro === 'string' && obj.tutorIntro.trim()
        ? sanitizeTutorTone(obj.tutorIntro.trim())
        : baseTutor.tutorIntro,
    latexFormula:
      typeof obj.latexFormula === 'string' && obj.latexFormula.trim()
        ? obj.latexFormula.trim()
        : baseTutor.latexFormula,
    steps,
    conclusion:
      typeof obj.conclusion === 'string' && obj.conclusion.trim()
        ? sanitizeTutorTone(obj.conclusion.trim())
        : baseTutor.conclusion,
    memoryTips: asStringArray(obj.memoryTips, baseTutor.memoryTips ?? []),
    simplerExplanation: {
      analogy:
        obj.simplerExplanation?.analogy?.trim() || baseTutor.simplerExplanation.analogy,
      description: obj.simplerExplanation?.description?.trim()
        ? sanitizeTutorTone(obj.simplerExplanation.description.trim())
        : baseTutor.simplerExplanation.description,
    },
    commonMistakes: asStringArray(obj.commonMistakes, baseTutor.commonMistakes),
    modelType,
  };

  return { tutorProblem, geometryDoc };
}
