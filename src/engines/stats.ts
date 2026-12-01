/** Small, honest statistics helpers. Missing days stay missing (null), never zero. */
import { dayKey } from './rng';
export interface Pt { day: string; t: number; v: number | null; n: number }

export function dailySeries<T extends { ts: number; sim?: boolean }>(rows: T[], val: (r: T) => number | undefined | null, from: number, to: number): Pt[] {
  const map = new Map<string, number[]>();
  for (const r of rows) {
    if (r.sim || r.ts < from || r.ts > to) continue;
    const v = val(r);
    if (v == null || Number.isNaN(v)) continue;
    const k = dayKey(r.ts);
    (map.get(k) ?? map.set(k, []).get(k)!).push(v);
  }
  const out: Pt[] = [];
  const d = new Date(from); d.setHours(12, 0, 0, 0);
  for (; d.getTime() <= to + 86400000 / 2; d.setDate(d.getDate() + 1)) {
    const k = dayKey(d.getTime());
    const vs = map.get(k);
    out.push({ day: k, t: d.getTime(), v: vs ? vs.reduce((a, b) => a + b, 0) / vs.length : null, n: vs?.length ?? 0 });
  }
  return out;
}

export function rolling(series: Pt[], w: number): (number | null)[] {
  return series.map((_, i) => {
    const win = series.slice(Math.max(0, i - w + 1), i + 1).filter((p) => p.v != null);
    return win.length >= Math.ceil(w / 2) ? win.reduce((s, p) => s + (p.v as number), 0) / win.length : null;
  });
}

export function pearson(xs: number[], ys: number[]): { r: number | null; n: number } {
  const n = Math.min(xs.length, ys.length);
  if (n < 3) return { r: null, n };
  const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; syy += (ys[i] - my) ** 2; }
  if (!sxx || !syy) return { r: null, n };
  return { r: sxy / Math.sqrt(sxx * syy), n };
}

export function freq(items: string[]): [string, number][] {
  const m = new Map<string, number>();
  items.forEach((x) => m.set(x, (m.get(x) || 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
