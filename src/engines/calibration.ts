/** Prediction calibration for behavioural experiments: predicted probability of the feared outcome vs. what was observed. */
import type { Experiment } from '../core/store';

export const MIN_N_FOR_SCORE = 5;
export interface Calib { n: number; resolved: number; unclear: number; brier: number | null; meanPredicted: number | null; observedRate: number | null; bins: { lo: number; hi: number; n: number; predicted: number; observed: number }[]; enough: boolean }

export function brier(pairs: { p: number; o: 0 | 1 }[]): number | null {
  if (!pairs.length) return null;
  return pairs.reduce((s, x) => s + (x.p - x.o) ** 2, 0) / pairs.length;
}

export function calibrate(exps: Experiment[]): Calib {
  const resolved = exps.filter((e) => e.outcome === 'occurred' || e.outcome === 'not');
  const pairs = resolved.map((e) => ({ p: Math.min(1, Math.max(0, e.probability / 100)), o: (e.outcome === 'occurred' ? 1 : 0) as 0 | 1 }));
  const bins = [0, 20, 40, 60, 80].map((lo) => {
    const hi = lo + 20;
    const inBin = pairs.filter((x) => x.p * 100 >= lo && (x.p * 100 < hi || (hi === 100 && x.p === 1)));
    return { lo, hi, n: inBin.length, predicted: inBin.length ? inBin.reduce((s, x) => s + x.p, 0) / inBin.length : 0, observed: inBin.length ? inBin.reduce((s, x) => s + x.o, 0) / inBin.length : 0 };
  });
  return {
    n: exps.length, resolved: resolved.length, unclear: exps.filter((e) => e.outcome === 'unclear').length,
    brier: brier(pairs), meanPredicted: pairs.length ? pairs.reduce((s, x) => s + x.p, 0) / pairs.length : null,
    observedRate: pairs.length ? pairs.reduce((s, x) => s + x.o, 0) / pairs.length : null, bins, enough: pairs.length >= MIN_N_FOR_SCORE,
  };
}
