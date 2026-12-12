import { describe, expect, it } from 'vitest';
import { defaultState, uid, type State } from '../src/core/store';
import { weekSummary, windowDays } from '../src/engines/summary';
import { dayKey } from '../src/engines/rng';

const at = (y: number, m: number, d: number, h: number, min = 0) => new Date(y, m - 1, d, h, min).getTime();
const ci = (ts: number, sim = false) => ({ id: uid(), ts, values: { mood: 50 }, sim });

describe('weekSummary — "days practised" (regression for 8/7 in 0.2)', () => {
  const now = at(2026, 12, 12, 8, 13); // Saturday morning

  it('uses 7 local calendar days, never 8, even when a rolling 168h window would touch 8 dates', () => {
    const s: State = defaultState('tr');
    // one record on each of the last 8 calendar days, 23:30 on the oldest (inside a rolling 7×24h window from 08:13)
    for (let i = 0; i <= 7; i++) s.checkins.push(ci(at(2026, 12, 12 - i, i === 7 ? 23 : i === 0 ? 7 : 9, 30)));
    const w = weekSummary(s, now);
    expect(w.dayKeys).toHaveLength(7);
    expect(w.dayKeys[0]).toBe('2026-12-06');
    expect(w.dayKeys[6]).toBe('2026-12-12');
    expect(w.practiceDays).toBe(7);
    expect(w.practiced.has('2026-12-05')).toBe(false);
  });

  it('counts many records on the same day once, and late-night sessions on their own local date', () => {
    const s: State = defaultState('tr');
    for (let k = 0; k < 6; k++) s.checkins.push(ci(at(2026, 12, 10, 8 + k)));
    s.games.push({ id: uid(), ts: at(2026, 12, 10, 23, 59), game: 'x', level: 1, correct: 1, total: 1, items: [] });
    s.thoughts.push({ id: uid(), ts: at(2026, 12, 11, 0, 1), text: 'a', distortions: [], evidenceFor: [], evidenceAgainst: [], unknown: [] });
    const w = weekSummary(s, now);
    expect(w.practiceDays).toBe(2);
    expect([...w.practiced].sort()).toEqual(['2026-12-10', '2026-12-11']);
  });

  it('ignores simulated check-ins and future timestamps', () => {
    const s: State = defaultState('tr');
    s.checkins.push(ci(at(2026, 12, 11, 9), true), ci(at(2026, 12, 12, 20)));
    expect(weekSummary(s, now).practiceDays).toBe(0);
  });

  it('acted-despite-fear counts real life (done or partial, any anxiety) and keeps simulations separate', () => {
    const s: State = defaultState('tr');
    const base = { taskId: 't', title: 't', expected: 40 };
    s.exposures.push({ id: uid(), ts: at(2026, 12, 9, 17), ...base, status: 'done', actual: 95 }, { id: uid(), ts: at(2026, 12, 9, 18), ...base, status: 'partial', actual: 70 },
      { id: uid(), ts: at(2026, 12, 9, 19), ...base, status: 'skipped' }, { id: uid(), ts: at(2026, 12, 1, 19), ...base, status: 'done' });
    s.missions.push({ id: uid(), ts: at(2026, 12, 8, 12), missionId: 'thank', status: 'partial' }, { id: uid(), ts: at(2026, 12, 8, 13), missionId: 'thank', status: 'skipped' });
    s.experiments.push({ id: uid(), ts: at(2026, 12, 2, 9), hypothesis: 'h', probability: 50, action: 'a', observable: 'o', unknown: 'u', outcome: 'not', actedDespite: true, resolvedAt: at(2026, 12, 7, 9) });
    s.sims.push({ id: uid(), ts: at(2026, 12, 11, 10), env: 'e', persona: 'p', mode: 'm', turns: [], ended: true });
    const w = weekSummary(s, now);
    expect(w.real).toEqual({ exposures: 2, missions: 1, experiments: 1, total: 4 });
    expect(w.sims).toBe(1);
  });

  it('windowDays steps by calendar date', () => {
    expect(windowDays(3, at(2026, 3, 30, 1))).toEqual(['2026-03-28', '2026-03-29', '2026-03-30']);
    expect(dayKey(at(2026, 12, 31, 23, 59))).toBe('2026-12-31');
  });
});
