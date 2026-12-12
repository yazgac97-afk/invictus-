/** Leitner spaced repetition: box 1..6 → interval days. */
import type { Flashcard } from '../core/store';
export const INTERVALS = [0, 1, 3, 7, 16, 35];
/** Same-day requeue delay for "Tekrar göster": the card returns after other due cards or a short break, never instantly. */
export const AGAIN_DELAY_MS = 60_000;
export function review(c: Flashcard, ok: boolean, now = Date.now()): Flashcard {
  const box = ok ? Math.min(INTERVALS.length, c.box + 1) : 1;
  return { ...c, box, due: ok ? now + INTERVALS[box - 1] * 86400000 : now + AGAIN_DELAY_MS };
}
/** Due cards in study order (earliest due first). */
export const dueQueue = (cards: Flashcard[], now = Date.now()) => cards.filter((c) => c.due <= now).sort((a, b) => a.due - b.due);
export const isDue = (c: Flashcard, now = Date.now()) => c.due <= now;
