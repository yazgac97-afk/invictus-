/**
 * Adaptive exposure suggestion. Goal: widen behavioural freedom, not drive anxiety to zero.
 * Completing a task while anxious counts as success; high anxiety never marks a session as failed.
 * Inputs: ordered fear hierarchy, past sessions, today's energy/mood, willingness.
 * Inhibitory-learning ideas used: expectancy violation (prediction vs outcome) and variability (repeat in new contexts).
 */
import type { ExposureSession, ExposureTask } from '../core/store';

export type Reason = 'start' | 'low-energy' | 'avoided-twice' | 'overloaded' | 'expectation-violated' | 'consolidate' | 'vary-context' | 'next-step' | 'repeat';
export interface Suggestion { task: ExposureTask; reasons: Reason[]; variant: 'smaller' | 'same' | 'new-context'; offerSupport: boolean; options: ('shrink' | 'break' | 'alternative' | 'previous' | 'professional')[] }

export interface TaskStats { done: number; skipped: number; lastActual?: number; meanError?: number; lastStatus?: ExposureSession['status'] }
export function taskStats(taskId: string, sessions: ExposureSession[]): TaskStats {
  const s = sessions.filter((x) => x.taskId === taskId).sort((a, b) => a.ts - b.ts);
  const done = s.filter((x) => x.status === 'done' || x.status === 'partial');
  const errs = done.filter((x) => x.actual != null).map((x) => x.expected - (x.actual as number));
  return {
    done: done.length,
    skipped: s.filter((x) => x.status === 'skipped' || x.avoided).length,
    lastActual: done.length ? done[done.length - 1].actual : undefined,
    meanError: errs.length ? errs.reduce((a, b) => a + b, 0) / errs.length : undefined,
    lastStatus: s.length ? s[s.length - 1].status : undefined,
  };
}

export function suggestExposure(tasks: ExposureTask[], sessions: ExposureSession[], today: { energy?: number; mood?: number; willingness?: number } = {}): Suggestion | null {
  const ladder = tasks.filter((t) => !t.archived).sort((a, b) => a.order - b.order);
  if (!ladder.length) return null;
  const options: Suggestion['options'] = ['shrink', 'break', 'alternative', 'previous'];
  const recent = [...sessions].sort((a, b) => a.ts - b.ts);
  const last = recent[recent.length - 1];
  const overloaded = !!last && last.status !== 'planned' && (last.actual ?? 0) >= 85;
  const consecutiveSkips = (() => { let n = 0; for (let i = recent.length - 1; i >= 0; i--) { if (recent[i].status === 'skipped' || recent[i].avoided) n++; else break; } return n; })();

  // frontier: first task not yet done twice
  let idx = ladder.findIndex((t) => taskStats(t.id, sessions).done < 2);
  if (idx < 0) idx = ladder.length - 1;
  const frontier = ladder[idx];
  const st = taskStats(frontier.id, sessions);
  const reasons: Reason[] = [];
  let task = frontier;
  let variant: Suggestion['variant'] = 'same';

  if (!sessions.length) reasons.push('start');
  const lowEnergy = (today.energy ?? 100) < 35 || (today.mood ?? 100) < 30 || (today.willingness ?? 100) < 25;
  if (lowEnergy) {
    reasons.push('low-energy');
    const prevDone = [...ladder.slice(0, idx)].reverse().find((t) => taskStats(t.id, sessions).done > 0);
    task = prevDone || ladder[0];
    variant = prevDone ? 'same' : 'smaller';
  } else if (overloaded) {
    reasons.push('overloaded');
    task = ladder[Math.max(0, idx - 1)];
    variant = 'smaller';
  } else if (consecutiveSkips >= 2) {
    reasons.push('avoided-twice');
    task = ladder[Math.max(0, idx - 1)];
    variant = 'smaller';
  } else if (st.done === 1) {
    if ((st.meanError ?? 0) >= 20) reasons.push('expectation-violated');
    reasons.push('consolidate');
    variant = 'new-context';
  } else if (idx === ladder.length - 1 && st.done >= 2) {
    reasons.push('vary-context');
    variant = 'new-context';
  } else {
    reasons.push(sessions.length ? 'next-step' : 'repeat');
  }
  const offerSupport = overloaded || consecutiveSkips >= 3;
  if (offerSupport) options.push('professional');
  return { task, reasons, variant, offerSupport, options };
}

/** A session is a success if the person acted (fully or partly) — regardless of the anxiety level reached. */
export const isSuccess = (s: ExposureSession) => s.status === 'done' || s.status === 'partial';
