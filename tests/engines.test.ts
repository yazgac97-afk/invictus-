import 'fake-indexeddb/auto';
import { suggestExposure, isSuccess } from '../src/engines/adaptive';
import { calibrate, brier } from '../src/engines/calibration';
import { initNpc, npcRespond, classify } from '../src/engines/npc';
import { ENVS, PERSONAS, persona, env } from '../src/content/social';
import { detectCrisis } from '../src/core/safety';
import { hintDistortions } from '../src/content/distortions';
import { dailySeries, rolling, pearson } from '../src/engines/stats';
import { review } from '../src/engines/srs';
import { defaultState, migrate, applyRetention, type ExposureSession, type Experiment } from '../src/core/store';
import { seal, unseal } from '../src/core/crypto';
import { buildPlan } from '../src/engines/planner';
import { GAMES, contentCount } from '../src/content/games';
import { MISSIONS } from '../src/content/missions';
import { LESSONS } from '../src/content/lessons';
import { CONCEPTS } from '../src/content/concepts';
import { REFS } from '../src/content/references';
import { analyseLevels } from '../src/core/platform';

const sess = (taskId: string, status: ExposureSession['status'], actual?: number, expected = 50, ts = Date.now()): ExposureSession => ({ id: Math.random() + '', ts, taskId, title: taskId, expected, status, actual });

describe('adaptive exposure', () => {
  const tasks = defaultState().exposureTasks;
  it('starts at the bottom of the ladder', () => {
    const s = suggestExposure(tasks, [])!;
    expect(s.task.id).toBe(tasks[0].id);
    expect(s.reasons).toContain('start');
  });
  it('counts high anxiety + completion as success', () => {
    expect(isSuccess(sess('ladder-1', 'done', 95))).toBe(true);
    expect(isSuccess(sess('ladder-1', 'skipped'))).toBe(false);
  });
  it('steps down after overload and offers alternatives', () => {
    const s = suggestExposure(tasks, [sess('ladder-1', 'done', 30, 50, 1), sess('ladder-1', 'done', 30, 50, 2), sess('ladder-2', 'done', 90, 50, 3)])!;
    expect(s.reasons).toContain('overloaded');
    expect(s.variant).toBe('smaller');
    expect(s.options).toContain('shrink');
  });
  it('low energy suggests an easier, already-done task', () => {
    const s = suggestExposure(tasks, [sess('ladder-1', 'done', 30, 50, 1), sess('ladder-1', 'done', 30, 50, 2)], { energy: 20 })!;
    expect(s.reasons).toContain('low-energy');
    expect(s.task.id).toBe('ladder-1');
  });
  it('after two avoidances steps back and offers smaller', () => {
    const s = suggestExposure(tasks, [sess('ladder-1', 'done', 30, 50, 1), sess('ladder-1', 'done', 30, 50, 2), sess('ladder-2', 'skipped', undefined, 50, 3), sess('ladder-2', 'skipped', undefined, 50, 4)])!;
    expect(s.reasons).toContain('avoided-twice');
  });
  it('after one success asks to consolidate in a new context', () => {
    const s = suggestExposure(tasks, [sess('ladder-1', 'done', 20, 60)])!;
    expect(s.reasons).toContain('consolidate');
    expect(s.reasons).toContain('expectation-violated');
    expect(s.variant).toBe('new-context');
  });
});

describe('calibration', () => {
  it('brier of perfect forecasts is 0, worst is 1', () => {
    expect(brier([{ p: 1, o: 1 }, { p: 0, o: 0 }])).toBe(0);
    expect(brier([{ p: 1, o: 0 }])).toBe(1);
  });
  it('excludes unclear outcomes and flags small samples', () => {
    const e = (p: number, outcome: Experiment['outcome']): Experiment => ({ id: '' + Math.random(), ts: 0, hypothesis: 'h', probability: p, action: '', observable: '', unknown: '', outcome });
    const c = calibrate([e(80, 'not'), e(80, 'not'), e(70, 'occurred'), e(90, 'unclear')]);
    expect(c.resolved).toBe(3);
    expect(c.unclear).toBe(1);
    expect(c.enough).toBe(false);
    expect(c.brier).toBeCloseTo((0.64 + 0.64 + 0.09) / 3, 5);
  });
});

describe('npc engine', () => {
  it('never continues after the user pushes past a no', () => {
    const p = persona('friendly');
    let st = initNpc(p, 'seed-a');
    st = { ...st, offDay: false, openness: 0.3, turns: 1 };
    const r1 = npcRespond('Kahve içelim mi bir ara?', st, p, env('coffee'), 'tr');
    expect(r1.reply.intent).toBe('invite');
    if (!r1.reply.ended) {
      const r2 = npcRespond('Hadi ama, bir şans ver', r1.state, p, env('coffee'), 'tr');
      expect(r2.reply.intent).toBe('pushy');
      expect(r2.reply.ended).toBe(true);
      expect(r2.reply.reason).toBe('boundary');
    }
  });
  it('classifies open questions and goodbyes (TR/EN)', () => {
    const st = initNpc(persona('neutral'), 'x');
    expect(classify('Bu kitabı nasıl buldun?', { ...st, turns: 1 })).toBe('open-q');
    expect(classify('What did you think of the talk?', { ...st, turns: 1 })).toBe('open-q');
    expect(classify('İyi günler, görüşürüz!', st)).toBe('goodbye');
  });
  it('responds in every environment × persona without throwing, observable text present', () => {
    for (const e of ENVS) for (const p of PERSONAS) {
      const st = initNpc(p, e.id + p.id);
      const r = npcRespond('Merhaba, burada ilk kez mi geliyorsunuz?', st, p, e, 'tr');
      expect(typeof r.reply.text).toBe('string');
      if (r.reply.text) expect(r.reply.observable.length).toBeGreaterThan(0);
    }
  });
  it('some characters are unavailable regardless of user behaviour', () => {
    const p = persona('busy');
    let unavailable = 0;
    for (let i = 0; i < 200; i++) if (npcRespond('Merhaba, nasılsınız?', initNpc(p, 's' + i), p, env('coffee'), 'tr').reply.reason === 'not-interested') unavailable++;
    expect(unavailable).toBeGreaterThan(0);
  });
});

describe('safety + hints', () => {
  it('detects crisis language TR/EN', () => {
    expect(detectCrisis('artık yaşamak istemiyorum')).toBe(true);
    expect(detectCrisis('I want to kill myself')).toBe(true);
    expect(detectCrisis('Bugün kafede biriyle konuştum')).toBe(false);
  });
  it('distortion hints are possibilities', () => {
    const h = hintDistortions('Beni kesin reddedecek ve herkes güler, rezil olurum');
    expect(h.map((x) => x.id)).toEqual(expect.arrayContaining(['catastrophizing']));
  });
});

describe('stats', () => {
  it('missing days are null, never zero', () => {
    const day = 86400000;
    const t0 = new Date('2026-11-01T12:00:00').getTime();
    const rows = [{ ts: t0, v: 40 }, { ts: t0 + 2 * day, v: 60 }];
    const s = dailySeries(rows, (r) => r.v, t0, t0 + 2 * day);
    expect(s.map((p) => p.v)).toEqual([40, null, 60]);
    expect(rolling(s, 3)[2]).toBe(50);
  });
  it('pearson needs n>=3', () => {
    expect(pearson([1, 2], [1, 2]).r).toBeNull();
    expect(pearson([1, 2, 3], [2, 4, 6]).r).toBeCloseTo(1);
  });
  it('voice activity analysis counts long silences', () => {
    const lv = [...Array(10).fill(0.2), ...Array(25).fill(0.001), ...Array(10).fill(0.2)];
    const a = analyseLevels(lv);
    expect(a.longSilences).toBe(1);
    expect(a.speakingSeconds).toBeCloseTo(2);
  });
});

describe('store', () => {
  it('migrates partial documents and keeps unknown-safe defaults', () => {
    const m = migrate({ settings: { lang: 'en', ai: { provider: 'openai' } }, checkins: [{ id: 'a', ts: 1, values: { mood: 50 } }] });
    expect(m.settings.ai.provider).toBe('openai');
    expect(m.settings.ai.maxTokens).toBeGreaterThan(0);
    expect(m.checkins.length).toBe(1);
    expect(Array.isArray(m.notes)).toBe(true);
  });
  it('retention deletes old dated records only', () => {
    const s = defaultState();
    s.checkins.push({ id: 'old', ts: Date.now() - 40 * 86400000, values: {} }, { id: 'new', ts: Date.now(), values: {} });
    s.notes.push({ id: 'n', ts: 0, title: 't', body: '', folder: '', tags: [], updated: 0 });
    expect(applyRetention(s, 30)).toBe(1);
    expect(s.checkins.map((c) => c.id)).toEqual(['new']);
    expect(s.notes.length).toBe(1);
  });
  it('PIN encryption round-trips and rejects a wrong PIN', async () => {
    const sealed = await seal('{"x":1}', '4321', 1000);
    expect(await unseal(sealed, '4321')).toBe('{"x":1}');
    await expect(unseal(sealed, '0000')).rejects.toBeTruthy();
  });
});

describe('planner + content', () => {
  it('builds plans for all modes', () => {
    const s = defaultState();
    for (const m of ['quick', 'standard', 'deep', 'recovery'] as const) expect(buildPlan(s, m).length).toBeGreaterThanOrEqual(4);
  });
  it('srs promotes and resets', () => {
    const c = { id: 'c', ts: 0, front: 'f', back: 'b', box: 1, due: 0 };
    expect(review(c, true, 0).box).toBe(2);
    expect(review({ ...c, box: 4 }, false, 0).box).toBe(1);
  });
  it('content library is consistent', () => {
    expect(GAMES.length).toBe(15);
    for (const g of GAMES) for (const it of g.items as any[]) if ('options' in it) expect(it.correct).toBeLessThan(it.options.length);
    const ids = new Set(REFS.map((r) => r.id));
    for (const l of LESSONS) for (const r of l.refs) expect(ids.has(r)).toBe(true);
    for (const c of CONCEPTS) for (const r of c.refs) expect(ids.has(r)).toBe(true);
    const cids = new Set(CONCEPTS.map((c) => c.id));
    for (const c of CONCEPTS) for (const rel of c.related) expect(cids.has(rel) || rel === 'experiments' || rel === 'exposure').toBe(true);
    expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(MISSIONS.length);
    expect(contentCount()).toBeGreaterThan(100);
  });
});

import { describeTurn } from '../src/engines/npc';
import { ENVS as ENVS2, PERSONAS as PERSONAS2 } from '../src/content/social';
describe('simulator observation belongs to its own turn (regression: guide § 17)', () => {
  it('a short goodbye never inherits a "long answer + question" observation', () => {
    const o = describeTurn('İyi günler.', 'goodbye', 'tr');
    expect(o).toMatch(/Vedalaş/);
    expect(o).not.toMatch(/uzun|soru sordu/i);
  });
  it('question / no question and stage directions come from the text itself', () => {
    expect(describeTurn('Hmm, sonraki konserler mi? Siz ne düşünüyorsunuz?', undefined, 'tr')).toMatch(/soru sordu/);
    expect(describeTurn('Evet.', undefined, 'tr')).toMatch(/Çok kısa.*soru sormadı/);
    expect(describeTurn('Teşekkürler… (konuyu değiştirir)', undefined, 'en')).toMatch(/Action in the text: konuyu değiştirir/);
  });
  it('every engine turn in many random conversations is self-consistent', () => {
    const lines = ['Merhaba, bu kahveyi daha önce denediniz mi?', 'Ben ilk kez geldim, ne önerirsiniz?', 'Güzel seçim, teşekkürler! Keyifli günler.', 'Bir ara kahve içelim mi?', 'Hadi ama, bir şans ver', 'Evet', 'Ben de buraya sık gelirim, en çok sessizliğini seviyorum.'];
    let n = 0;
    for (const e of ENVS2) for (const p of PERSONAS2) {
      let st = initNpc(p, e.id + p.id);
      for (const l of lines) {
        const { reply, state } = npcRespond(l, st, p, e, 'tr'); st = state;
        if (!reply.text) break;
        n++;
        const spoken = reply.text.replace(/\([^)]*\)/g, '');
        if (/soru sordu/.test(reply.observable)) expect(spoken).toContain('?');
        if (/soru sormadı/.test(reply.observable)) expect(spoken).not.toContain('?');
        if (reply.reason === 'goodbye') expect(reply.observable).not.toMatch(/uzun/);
        if (reply.ended) break;
      }
    }
    expect(n).toBeGreaterThan(300);
  });
});
