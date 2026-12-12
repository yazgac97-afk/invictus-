import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { webcrypto } from 'node:crypto';
import { defaultState, migrate, uid, S, __setState, exportJSON, encryptedBackup, restoreEncrypted, importJSON } from '../src/core/store';
import { placeLabels, forceLayout, conceptEdges } from '../src/ui/ConceptGraph';
import { CONCEPTS } from '../src/content/concepts';
import { review, dueQueue, AGAIN_DELAY_MS } from '../src/engines/srs';
import { calibrate } from '../src/engines/calibration';
import { fold } from '../src/core/i18n';
if (!globalThis.crypto) (globalThis as any).crypto = webcrypto;

/** A state as 0.2 wrote it (wide side panel, no lastDark), with user data that must survive. */
function v02State() {
  const s: any = defaultState('tr');
  delete s.settings.lastDark;
  s.settings.rightWidth = 600; s.settings.rightOpen = true; s.settings.theme = 'graphite'; s.settings.pinned = ['exposure']; s.settings.onboarded = true;
  s.notes.push({ id: 'n1', ts: 1, updated: 1, title: 'Notum', body: 'metin', folder: 'Genel', tags: [] });
  s.checkins.push({ id: 'c1', ts: 2, values: { mood: 40 } });
  s.drafts['critic-text'] = 'yarım kalmış düşünce';
  s.missions.push({ id: 'm1', ts: 3, missionId: 'thank', status: 'done' });
  return s;
}

describe('0.2 → 0.3 data migration', () => {
  it('keeps ids, notes, drafts, pins and preferences; clamps panel width; remembers last dark theme', () => {
    const m = migrate(JSON.parse(JSON.stringify(v02State())));
    expect(m.notes[0].id).toBe('n1'); expect(m.checkins[0].id).toBe('c1'); expect(m.missions[0].id).toBe('m1');
    expect(m.drafts['critic-text']).toBe('yarım kalmış düşünce');
    expect(m.settings.pinned).toEqual(['exposure']); expect(m.settings.theme).toBe('graphite');
    expect(m.settings.rightWidth).toBe(420); expect(m.settings.rightOpen).toBe(true);
    expect(m.settings.lastDark).toBe('graphite');
    expect(m.settings.onboarded).toBe(true);
  });
  it('restores a 0.2 encrypted backup into 0.3 and rejects a wrong PIN / broken file without touching current data', async () => {
    __setState(migrate(v02State()));
    const backup = await encryptedBackup('2468');
    __setState(defaultState('en'));
    expect(await restoreEncrypted(backup, '0000')).toBe(false);
    expect(S().notes).toHaveLength(0);
    expect(importJSON('{not json')).toBe(false);
    expect(await restoreEncrypted(backup, '2468')).toBe(true);
    expect(S().notes[0].title).toBe('Notum');
    expect(JSON.parse(exportJSON()).state.settings.ai.apiKey).toBeUndefined();
  });
});

describe('concept graph layout (regression: crowded labels in 0.2)', () => {
  const ids = CONCEPTS.map((c) => c.id);
  const pos = forceLayout(ids, conceptEdges().filter((e) => e[2] !== 'suggested').map(([a, b]) => [a, b]));
  it('normalises every node into [0,1] and keeps nodes apart', () => {
    let minD = 1;
    for (const a of ids) { expect(pos[a].x).toBeGreaterThanOrEqual(0); expect(pos[a].x).toBeLessThanOrEqual(1); for (const b of ids) if (a < b) minD = Math.min(minD, Math.hypot(pos[a].x - pos[b].x, pos[a].y - pos[b].y)); }
    expect(minD).toBeGreaterThan(0.02);
  });
  it('places labels without overlap and always keeps forced (selected/neighbour) labels', () => {
    for (const [W, H] of [[560, 520], [800, 600], [360, 420]]) {
      const nodes = ids.map((id, i) => ({ id, x: 40 + pos[id].x * (W - 80), y: 40 + pos[id].y * (H - 80), text: 'Kavram adı ' + i, prio: i, force: i < 3 }));
      const L = placeLabels(nodes, W, H);
      for (const id of ids.slice(0, 3)) expect(L.some((l) => l.id === id)).toBe(true);
      const free = L.filter((l) => !ids.slice(0, 3).includes(l.id));
      for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
        const a = free[i], b = free[j];
        expect(a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y).toBe(false);
      }
    }
  });
});

describe('Leitner and calibration details', () => {
  it('"Tekrar göster" requeues after a delay instead of instantly; "Hatırladım" uses 0,1,3,7,16,35', () => {
    const now = 1_000_000_000_000;
    const c = { id: uid(), ts: 0, front: 'a', back: 'b', box: 1, due: now };
    const again = review(c, false, now);
    expect(again.due).toBe(now + AGAIN_DELAY_MS);
    expect(dueQueue([again], now)).toHaveLength(0);
    expect(review(c, true, now).due).toBe(now + 1 * 86400000);
    expect(review({ ...c, box: 5 }, true, now).due).toBe(now + 35 * 86400000);
  });
  it('100% forecasts fall into the last bin; empty bins produce no points; unclear is excluded', () => {
    const e = (p: number, o: 'occurred' | 'not' | 'unclear') => ({ id: uid(), ts: 0, hypothesis: '', probability: p, action: '', observable: '', unknown: '', outcome: o });
    const c = calibrate([e(100, 'occurred'), e(0, 'not'), e(90, 'not'), e(85, 'occurred'), e(10, 'not'), e(50, 'unclear')]);
    expect(c.resolved).toBe(5); expect(c.unclear).toBe(1); expect(c.enough).toBe(true);
    expect(c.bins[4].n).toBe(3); expect(c.bins.filter((b) => b.n === 0).length).toBe(3);
  });
});

describe('Turkish search folding', () => {
  it('matches İ/ı/I/i and diacritics both ways', () => {
    expect(fold('İÇ ELEŞTİRMEN')).toBe(fold('iç eleştirmen'));
    expect(fold('ic elestirmen')).toBe(fold('İç Eleştirmen'));
    expect(fold('KAYGI')).toBe('kaygi');
  });
});
