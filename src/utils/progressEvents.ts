/**
 * Kênh sự kiện nhẹ để các màn hình báo "người học vừa làm xong gì" cho App.
 * Màn hình chỉ cần gọi emitProgress(...), App lắng nghe bằng onProgress(...) và tự cộng sao.
 * Nhờ vậy các component lớn (phòng Hóa, bài Dao động...) chỉ sửa đúng 1 dòng, không phải nhận thêm props.
 */

export type ProgressEvent =
  /** Một phản ứng hóa học vừa xảy ra trong phòng thí nghiệm (mã phản ứng của aiReactionEngine) */
  | { type: 'reaction'; reactionId: string }
  /** Một hành động cần nhớ, ví dụ 'harmonic:amplitude', 'parabola:a' */
  | { type: 'flag'; flag: string }
  /** Trả lời đúng trắc nghiệm cuối bài trong Thư viện 190 bài */
  | { type: 'lesson-quiz-correct'; lessonId: string }
  /** Hoàn thành Thử thách khoa học */
  | { type: 'quiz-complete'; score: number; total: number };

const EVENT_NAME = 'eduverse:progress';

export function emitProgress(detail: ProgressEvent): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<ProgressEvent>(EVENT_NAME, { detail }));
}

/** Trả về hàm hủy đăng ký, dùng làm cleanup của useEffect */
export function onProgress(handler: (event: ProgressEvent) => void): () => void {
  const listener = (ev: Event) => handler((ev as CustomEvent<ProgressEvent>).detail);
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}
