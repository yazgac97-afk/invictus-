/** Leitner spaced repetition: box 1..6 → interval days. */
import type { Flashcard } from '../core/store';
export const INTERVALS = [0, 1, 3, 7, 16, 35];
export function review(c: Flashcard, ok: boolean, now = Date.now()): Flashcard {
  const box = ok ? Math.min(INTERVALS.length, c.box + 1) : 1;
  return { ...c, box, due: now + INTERVALS[box - 1] * 86400000 };
}
export const isDue = (c: Flashcard, now = Date.now()) => c.due <= now;
