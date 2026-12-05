import { parseToTutorProblem } from '../utils/tutorData.ts';
import type { TutorProblem } from '../utils/tutorData.ts';
import type { GeometryDoc } from '../utils/geometryDoc.ts';
import { mapClaudeJsonToDocAndTutor } from '../utils/claudeJsonMapper.ts';
import {
  AI_TIMEOUT_MS,
  AI_FALLBACK_FRIENDLY_MESSAGE,
  MAX_CONSECUTIVE_AI_FAILURES,
  isBrowserOffline,
  isQuotaOrAuthStatus,
} from '../utils/fallback.ts';

export const TUTOR_SYSTEM_PROMPT = `Bạn là gia sư Toán/Lý/Hóa thân thiện cho học sinh cấp 3.
Khi nhận đề bài:
1. Tóm tắt 3 dòng: Dạng bài / Đề cho / Cần tìm
2. Vẽ hình 3D (trả JSON tọa độ)
3. Viết lời giải 3-6 bước, mỗi bước:
   - Tiêu đề ngắn
   - Giải thích tại sao
   - Cách làm cụ thể
   - Kết quả
4. Cuối cùng: Kết luận + Mẹo nhớ

Viết như nói chuyện, dùng từ đơn giản, có ví dụ đời thường.
KHÔNG dùng: "Ta có", "Suy ra", "Do đó", "Hiển nhiên".
DÙNG: "Em thấy", "Mình cần", "Giống như", "Nghĩa là".`;

export interface AIAnalyzeResponse {
  problem: TutorProblem;
  geometryDoc?: GeometryDoc;
  source: 'claude' | 'local-cache' | 'fallback';
  fallbackTriggered: boolean;
  notice?: string;
}

const responseCache = new Map<string, { problem: TutorProblem; geometryDoc?: GeometryDoc }>();
let consecutiveFailures = 0;

export function resetAiFailureCount(): void {
  consecutiveFailures = 0;
}

/**
 * Calls /api/claude when online and configured, enforcing a 10s AbortController timeout
 * and 429/401/403 detection, falling back cleanly to the local tutor engine without losing data.
 */
export async function analyzeProblemWithFallback(
  prompt: string,
  options: { useRemoteApi?: boolean; imageBase64?: string; imageMediaType?: string } = {}
): Promise<AIAnalyzeResponse> {
  const key = prompt.trim().toLowerCase();
  const cached = !options.imageBase64 ? responseCache.get(key) : undefined;
  if (cached) {
    return {
      problem: cached.problem,
      geometryDoc: cached.geometryDoc,
      source: 'local-cache',
      fallbackTriggered: false,
    };
  }

  // Fast offline / local fallback when remote endpoint isn't enabled or browser is offline
  if (!options.useRemoteApi || isBrowserOffline()) {
    const localProblem = parseToTutorProblem(prompt);
    responseCache.set(key, { problem: localProblem });
    return {
      problem: localProblem,
      source: 'fallback',
      fallbackTriggered: isBrowserOffline(),
      notice: isBrowserOffline() ? AI_FALLBACK_FRIENDLY_MESSAGE : undefined,
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);

  try {
    const res = await fetch('/api/claude', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        system: TUTOR_SYSTEM_PROMPT,
        imageBase64: options.imageBase64,
        imageMediaType: options.imageMediaType,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (isQuotaOrAuthStatus(res.status) || !res.ok) {
      consecutiveFailures++;
      const fallback = parseToTutorProblem(prompt);
      return {
        problem: fallback,
        source: 'fallback',
        fallbackTriggered: true,
        notice: AI_FALLBACK_FRIENDLY_MESSAGE,
      };
    }

    const data = (await res.json()) as { rawText?: string; problem?: TutorProblem };
    consecutiveFailures = 0;
    if (data.rawText) {
      const mapped = mapClaudeJsonToDocAndTutor(data.rawText, prompt);
      if (key) {
        responseCache.set(key, { problem: mapped.tutorProblem, geometryDoc: mapped.geometryDoc });
      }
      return {
        problem: mapped.tutorProblem,
        geometryDoc: mapped.geometryDoc,
        source: 'claude',
        fallbackTriggered: false,
      };
    }
    const problem = data.problem ?? parseToTutorProblem(prompt);
    if (key) responseCache.set(key, { problem });
    return { problem, source: 'claude', fallbackTriggered: false };
  } catch {
    clearTimeout(timeout);
    consecutiveFailures++;
    const fallback = parseToTutorProblem(prompt);
    return {
      problem: fallback,
      source: 'fallback',
      fallbackTriggered: consecutiveFailures >= 1 || consecutiveFailures >= MAX_CONSECUTIVE_AI_FAILURES,
      notice: AI_FALLBACK_FRIENDLY_MESSAGE,
    };
  }
}
