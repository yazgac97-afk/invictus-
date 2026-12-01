/** Daily Command Center planner: deterministic per day, adapts to mode, latest check-in and program phase. */
import type { L } from '../core/i18n';
import type { DayMode, State } from '../core/store';
import { MISSIONS, type Mission } from '../content/missions';
import { GAMES } from '../content/games';
import { LESSONS } from '../content/lessons';
import { PHASES } from '../content/misc';
import { dayKey, hash, rng, pick, shuffle } from './rng';
import { suggestExposure } from './adaptive';

export interface PlanItem { id: string; kind: string; title: L; minutes: number; route: string; why: L; done: boolean }
const today = (ts: number) => dayKey(ts) === dayKey();
const L2 = (tr: string, en: string): L => ({ tr, en });

export function latestCheckin(s: State) { return [...s.checkins].reverse().find((c) => !c.sim); }
export function programDay(s: State, now = Date.now()): number | null {
  if (!s.settings.programStart) return null;
  return Math.max(1, Math.floor((new Date(dayKey(now)).getTime() - new Date(dayKey(s.settings.programStart)).getTime()) / 86400000) + 1);
}
export function currentPhase(s: State, now = Date.now()) {
  if (s.settings.phaseOverride) return PHASES.find((p) => p.n === s.settings.phaseOverride) || PHASES[0];
  const d = programDay(s, now);
  if (d == null) return null;
  return PHASES.find((p) => d >= p.from && d <= p.to) || PHASES[PHASES.length - 1];
}
export function suggestRecovery(s: State): boolean {
  const c = latestCheckin(s);
  if (!c || !today(c.ts)) return false;
  return (c.values.energy ?? 100) < 30 || (c.values.mood ?? 100) < 25;
}

export function missionOfDay(s: State, now = Date.now()): Mission {
  const c = latestCheckin(s);
  const energy = c?.values.energy ?? 60;
  const done = s.missions.filter((m) => m.status === 'done');
  const maxDone = done.reduce((m, x) => Math.max(m, MISSIONS.find((y) => y.id === x.missionId)?.difficulty ?? 0), 0);
  const cap = energy < 35 ? 3 : Math.min(10, Math.max(3, maxDone + 2));
  const recent = new Set(s.missions.filter((m) => now - m.ts < 3 * 86400000).map((m) => m.missionId));
  const pool = MISSIONS.filter((m) => m.difficulty <= cap && !recent.has(m.id));
  const active = s.missions.find((m) => m.status === 'active' && today(m.ts));
  if (active) return MISSIONS.find((m) => m.id === active.missionId) || MISSIONS[0];
  return pick(pool.length ? pool : MISSIONS.filter((m) => m.difficulty <= cap), rng(hash(dayKey(now) + 'mission')));
}

export function buildPlan(s: State, mode: DayMode, now = Date.now()): PlanItem[] {
  const r = rng(hash(dayKey(now) + mode));
  const checkDone = s.checkins.some((c) => today(c.ts) && !c.sim);
  const gameDone = s.games.some((g) => today(g.ts));
  const simDone = s.sims.some((x) => today(x.ts) && x.ended);
  const mission = missionOfDay(s, now);
  const missionDone = s.missions.some((m) => today(m.ts) && m.missionId === mission.id && m.status === 'done');
  const reflectDone = s.notes.some((n) => n.daily === dayKey(now));
  const criticDone = s.thoughts.some((x) => today(x.ts) && x.done);
  const lessonDone = Object.values(s.lessons).some((l) => l.ts && today(l.ts));
  const calmDone = s.calm.some((c) => today(c.ts));
  const actDone = s.activities.some((a) => today(a.ts) && a.done);
  const phase = currentPhase(s, now);
  const game = pick(shuffle(GAMES, r), r);
  const nextLesson = LESSONS.find((l) => !s.lessons[l.id]?.done) || pick(LESSONS, r);
  const items: PlanItem[] = [];
  const add = (id: string, kind: string, title: L, minutes: number, route: string, why: L, done: boolean) => items.push({ id, kind, title, minutes, route, why, done });
  const checkin = () => add('checkin', 'checkin', L2('Duygusal check-in', 'Emotional check-in'), 1, '/checkin', L2('Bugünkü planı durumuna göre ayarlamak için.', 'To tune today\'s plan to how you are.'), checkDone);
  const missionItem = (small = false) => add('mission', 'mission', mission.title, small ? Math.min(5, mission.minutes || 5) : mission.minutes || 5, '/missions?id=' + mission.id, mission.why, missionDone);
  const reflection = (deep = false) => add('reflection', 'reflection', deep ? L2('Kişisel değerlendirme', 'Personal review') : L2('Akşam değerlendirmesi', 'Evening reflection'), deep ? 6 : 3, '/journal?daily=1', L2('Kısa ve zaman sınırlı; tekrar tekrar analiz etmeden.', 'Short and time-boxed — no endless re-analysis.'), reflectDone);
  if (mode === 'quick') {
    checkin();
    add('cognitive', 'game', game.title, 2, '/games/' + game.id, game.goal, gameDone);
    missionItem(true);
    reflection();
  } else if (mode === 'standard') {
    checkin();
    add('cognitive', 'critic', L2('Bilişsel egzersiz: İç eleştirmen', 'Cognitive exercise: inner critic'), 5, '/critic', L2('Bir düşünceyi fark et, kanıtla incele, mesafe koy.', 'Notice a thought, test it, step back.'), criticDone || gameDone);
    add('sim', 'sim', L2('Sosyal simülasyon', 'Social simulation'), 5, '/sim', L2('Güvenli bir ortamda gerçekçi tepkilerle pratik.', 'Practice with realistic reactions in a safe space.'), simDone);
    missionItem();
    reflection();
  } else if (mode === 'deep') {
    add('lesson', 'lesson', nextLesson.title, nextLesson.minutes, '/academy/' + nextLesson.id, nextLesson.summary, lessonDone);
    add('analysis', 'critic', L2('İnteraktif düşünce analizi + iç eleştirmen', 'Interactive thought analysis + inner critic'), 10, '/critic', L2('A–F aşamalarının tamamı.', 'All stages A–F.'), criticDone);
    add('dialogue', 'dialogue', L2('İç diyalog simülatörü', 'Inner dialogue simulator'), 6, '/dialogue', L2('Üç perspektif arasında pratik.', 'Practise between three perspectives.'), s.dialogues.some((d) => today(d.ts)));
    add('sim', 'sim', L2('İleri sosyal simülasyon (rehbersiz)', 'Advanced simulation (unguided)'), 8, '/sim?mode=free', L2('Rehbersiz ve gerçekçi.', 'Unguided and realistic.'), simDone);
    add('experiment', 'experiment', L2('Davranışsal deney tasarımı', 'Design a behavioural experiment'), 6, '/experiments?new=1', L2('Bir tahmini gerçek hayatta test etmek için.', 'To test a prediction in real life.'), s.experiments.some((e) => today(e.ts)));
    reflection(true);
  } else {
    checkin();
    add('calm', 'calm', L2('3 dakikalık sakinleşme', '3-minute calming'), 3, '/calm?d=180', L2('Zorlanılan günde sinir sistemine alan açmak.', 'Make room for your nervous system on a hard day.'), calmDone);
    add('compassion', 'game', L2('Şefkatli yanıt (hafif)', 'Compassionate response (light)'), 3, '/games/compassionate', L2('Kendine nazik bir ses pratiği.', 'Practise a kinder inner voice.'), gameDone);
    add('activity', 'activity', L2('Küçük keyifli aktivite', 'Small pleasant activity'), 15, '/happiness', L2('Ruh halini beklemeden küçük bir adım.', 'A small step without waiting to feel like it.'), actDone);
    add('reflection', 'reflection', L2('Nazik kapanış notu (isteğe bağlı)', 'Gentle closing note (optional)'), 2, '/journal?daily=1', L2('Zorlandıysan bunu da yazabilirsin; gizlemek gerekmez.', 'If it was hard, you can write that too.'), reflectDone);
  }
  if (phase && mode !== 'recovery' && mode !== 'quick') items.push({ id: 'phase', kind: 'phase', title: L2(`Program — Aşama ${phase.n}: ${phase.title.tr}`, `Program — Phase ${phase.n}: ${phase.title.en}`), minutes: 5, route: phase.route, why: phase.topics[Math.floor(r() * phase.topics.length)], done: false });
  return items;
}

export { suggestExposure };
