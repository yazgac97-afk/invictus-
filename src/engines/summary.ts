/**
 * Shared weekly summary — the ONE place that computes "days practised" and "acted despite fear".
 * Today's tiles, Today's weekly card and Analytics all read from here, so a number can never differ between screens.
 *
 * Window = the last `days` LOCAL calendar days including today (not a rolling 7×24h window).
 * A rolling 168-hour window touches 8 calendar days (part of the oldest + 6 full + today), which is
 * what produced the "8/7 days practised" bug in 0.2.
 */
import type { State } from '../core/store';
import { dayKey } from './rng';

export interface WeekSummary {
  from: number; to: number; dayKeys: string[];
  /** day keys (inside the window) on which at least one practice record exists */
  practiced: Set<string>;
  practiceDays: number;
  /** real-life actions taken despite fear — done or partly done; anxiety level is irrelevant */
  real: { exposures: number; missions: number; experiments: number; total: number };
  /** simulations are counted separately and never mixed into the real-life total */
  sims: number;
  experimentsDesigned: number;
}

export function startOfLocalDay(ts: number): number { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }

/** Local calendar day keys for the window, oldest first. Steps by calendar date (DST-safe). */
export function windowDays(days: number, now = Date.now()): string[] {
  const out: string[] = [];
  const base = new Date(now); base.setHours(12, 0, 0, 0);
  for (let i = days - 1; i >= 0; i--) { const d = new Date(base); d.setDate(base.getDate() - i); out.push(dayKey(d.getTime())); }
  return out;
}

/** Every record type that counts as "practice" on a given day. Simulated check-ins (`sim`) don't count. */
export function practiceTimestamps(s: State): number[] {
  return [
    ...s.checkins.filter((c) => !c.sim).map((x) => x.ts),
    ...s.thoughts.map((x) => x.ts), ...s.dialogues.map((x) => x.ts), ...s.sims.map((x) => x.ts),
    ...s.exposures.filter((e) => e.status !== 'planned').map((x) => x.ts),
    ...s.experiments.map((x) => x.ts), ...s.missions.filter((m) => m.status === 'done' || m.status === 'partial').map((x) => x.ts),
    ...s.ruminations.map((x) => x.ts), ...s.activities.filter((a) => a.done).map((x) => x.ts),
    ...s.games.map((x) => x.ts), ...s.calm.map((x) => x.ts), ...s.attention.map((x) => x.ts), ...s.assert.map((x) => x.ts), ...s.voice.map((x) => x.ts),
  ];
}

export function weekSummary(s: State, now = Date.now(), days = 7): WeekSummary {
  const dayKeys = windowDays(days, now);
  const inWin = new Set(dayKeys);
  const from = startOfLocalDay(new Date(dayKeys[0] + 'T12:00:00').getTime());
  const isIn = (ts: number) => ts <= now && inWin.has(dayKey(ts));
  const practiced = new Set(practiceTimestamps(s).filter(isIn).map((ts) => dayKey(ts)));
  const exposures = s.exposures.filter((e) => isIn(e.ts) && (e.status === 'done' || e.status === 'partial')).length;
  const missions = s.missions.filter((m) => isIn(m.ts) && (m.status === 'done' || m.status === 'partial')).length;
  const experiments = s.experiments.filter((e) => isIn(e.resolvedAt ?? e.ts) && e.actedDespite).length;
  return {
    from, to: now, dayKeys, practiced, practiceDays: practiced.size,
    real: { exposures, missions, experiments, total: exposures + missions + experiments },
    sims: s.sims.filter((x) => isIn(x.ts) && x.ended).length,
    experimentsDesigned: s.experiments.filter((e) => isIn(e.ts)).length,
  };
}
