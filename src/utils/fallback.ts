export const AI_TIMEOUT_MS = 10_000;
export const AI_COOLDOWN_SEC = 60;
export const MAX_CONSECUTIVE_AI_FAILURES = 3;

export const AI_FALLBACK_FRIENDLY_MESSAGE =
  '🤖 AI đang bận một chút, mình chuyển sang vẽ tay nhé! Toàn bộ hình bạn đã vẽ vẫn được giữ nguyên.';

export const AI_READY_MESSAGE = 'AI đã sẵn sàng!';

export const FALLBACK_SUGGESTED_SAMPLES = [
  {
    id: 'sample-tetra',
    label: 'Mẫu 1: Tứ diện ABCD',
    prompt:
      'Cho tứ diện ABCD. Gọi M, N lần lượt là trung điểm AB, CD. P là điểm trên AD sao cho AP = 2PD. Tìm thiết diện cắt bởi mp(MNP).',
  },
  {
    id: 'sample-pyramid',
    label: 'Mẫu 2: Hình chóp S.ABCD',
    prompt:
      'Cho hình chóp S.ABCD có đáy ABCD là hình bình hành tâm O. Gọi M là trung điểm SA, N là trung điểm SB. Tìm giao tuyến của mp(OMN) và mp(SCD).',
  },
  {
    id: 'sample-prism',
    label: 'Mẫu 3: Lăng trụ ABC.A\'B\'C\'',
    prompt:
      "Cho hình lăng trụ ABC.A'B'C'. Gọi M là trung điểm AA', N là trung điểm BB'. Tìm giao tuyến với mặt đáy.",
  },
];

export function isQuotaOrAuthStatus(status: number): boolean {
  return status === 401 || status === 403 || status === 429;
}

export function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}
