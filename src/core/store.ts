/**
 * Local-first application state.
 * One versioned document kept in memory, persisted to IndexedDB (debounced). When a PIN is set the
 * document is stored AES-GCM-encrypted (see crypto.ts) and the app starts on the lock screen.
 * Components subscribe to a version counter, read `S()` and change state through `update()`.
 */
import { useSyncExternalStore } from 'react';
import { idbDel, idbGet, idbSet } from './idb';
import { saltOf, seal, sealWithKey, unseal, deriveKey, type Sealed } from './crypto';

export type Lang = 'tr' | 'en';
export type ThemeId = 'midnight' | 'obsidian' | 'graphite' | 'warm' | 'light' | 'contrast';
export type ProviderId = 'anthropic' | 'openai' | 'gemini' | 'compatible' | 'ollama';
export type DayMode = 'quick' | 'standard' | 'deep' | 'recovery';

export const CHECKIN_KEYS = ['anxiety', 'judgment', 'selfCritic', 'lonely', 'energy', 'socialWish', 'mood'] as const;
export type CheckinKey = (typeof CHECKIN_KEYS)[number];

export interface Base { id: string; ts: number; sim?: boolean }
export interface Checkin extends Base { values: Partial<Record<CheckinKey, number>>; intention?: string; context?: string }
export interface ThoughtRecord extends Base {
  text: string; situation?: string; category?: 'thought' | 'feeling' | 'fact' | 'prediction';
  distortions: string[]; evidenceFor: string[]; evidenceAgainst: string[]; unknown: string[];
  defusion?: string; fairVoice?: string; beliefBefore?: number; beliefAfter?: number; context?: string; done?: boolean;
}
export interface ChatTurn { role: 'user' | 'assistant' | 'npc' | 'critic' | 'observer' | 'compassion' | 'system'; text: string; ts: number; meta?: Record<string, unknown> }
export interface DialogueSession extends Base { scenario: string; intensity: number; turns: ChatTurn[]; reflection?: string }
export interface SimSession extends Base {
  env: string; persona: string; mode: string; turns: ChatTurn[]; ended?: boolean; ai?: boolean;
  pre?: { anxiety?: number; prediction?: string }; post?: { anxiety?: number; happened?: string; learned?: string; values?: Record<string, number> };
  lab?: 'approach' | 'rejection' | 'assertive' | 'social';
}
export interface ExposureTask { id: string; title: string; expected: number; order: number; custom?: boolean; archived?: boolean }
export interface ExposureSession extends Base {
  taskId: string; title: string; expected: number; willingness?: number; prediction?: string; probability?: number;
  copeConfidence?: number; status: 'planned' | 'done' | 'skipped' | 'partial'; actual?: number; happened?: string; learned?: string;
  avoided?: boolean; safetyBehaviors?: string; energy?: number; mood?: number; actedDespite?: boolean; next?: string;
}
export interface Experiment extends Base {
  hypothesis: string; probability: number; action: string; observable: string; unknown: string;
  confidenceBefore?: number; outcome?: 'occurred' | 'not' | 'unclear'; observed?: string; confidenceAfter?: number;
  alternatives?: string; lessons?: string; next?: string; valence?: 'negative' | 'positive' | 'neutral' | 'unclear'; resolvedAt?: number; actedDespite?: boolean;
}
export interface MissionLog extends Base { missionId: string; status: 'active' | 'done' | 'partial' | 'skipped' | 'replaced'; expected?: number; actual?: number; predicted?: string; happened?: string; actedDespite?: boolean; learned?: string; nextTime?: string; variant?: 'easy' | 'normal' | 'hard' }
export interface RumLog extends Base { text: string; kind?: string; useful?: number; solvable?: boolean; action?: string; redirect?: string; minutes?: number; topic?: string }
export interface ActivityLog extends Base { activity: string; category: string; expected?: number; enjoyment?: number; mastery?: number; meaning?: number; energyDelta?: number; repeat?: number; planned?: boolean; done?: boolean }
export interface Note extends Base { title: string; body: string; folder: string; tags: string[]; fav?: boolean; updated: number; daily?: string; insight?: boolean }
export interface Highlight extends Base { text: string; source: string; note?: string }
export interface Flashcard extends Base { front: string; back: string; box: number; due: number; source?: string }
export interface GameResult extends Base { game: string; level: number; correct: number; total: number; items: { id: string; ok: boolean }[] }
export interface AIConversation extends Base { mode: string; title: string; turns: ChatTurn[] }
export interface AILog extends Base { provider: string; model: string; purpose: string; contextKeys: string[]; chars: number; inTok?: number; outTok?: number; ok: boolean; preview: string }
export interface WeeklyReport extends Base { weekStart: number; sections: Record<string, string>; sources: string[]; edited?: boolean }
export interface VoiceLog extends Base { seconds: number; speakingSeconds: number; longSilences: number; wpm?: number; repeated?: string[]; transcript?: string; audioKey?: string; context: string }
export interface CalmLog extends Base { situation: string; duration: number; before?: number; after?: number; crisis?: boolean }
export interface AttentionLog extends Base { exercise: string; selfFocusBefore?: number; selfFocusAfter?: number; score?: number }
export interface AssertLog extends Base { situation: string; choice?: string; own?: string; style?: string }
export interface ProfileRating { ts: number; v: number }
export interface ConceptLink { from: string; to: string; status: 'suggested' | 'accepted' | 'rejected'; by: 'system' | 'ai' | 'user'; reason?: string }
export interface ManualProposal { id: string; ts: number; section: string; text: string }
/** Library ('Kitaplar'): per-book reading progress. Quiz answers keyed "<chapter>:<index>". */
export interface BookProgress { read: number[]; quiz: Record<string, boolean>; lastN?: number; ts?: number }

export interface Settings {
  lang: Lang; theme: ThemeId; font: 'inter' | 'geist' | 'plex' | 'manrope'; fontSize: number; dayMode: DayMode;
  programStart: number | null; phaseOverride: number | null;
  sidebarCollapsed: boolean; rightOpen: boolean; rightWidth: number; rightTab: string; lastDark: ThemeId; dashOrder: string[]; dashHidden: string[];
  ai: { provider: ProviderId; model: string; endpoint: string; temperature: number | null; maxTokens: number; stream: boolean; webResearch: boolean; priceIn: number; priceOut: number; sttProvider: 'auto' | 'web' | 'openai' | 'gemini' | 'none' };
  context: { checkins: boolean; thoughts: boolean; journal: boolean; experiments: boolean; profile: boolean; values: boolean; exposures: boolean };
  voice: { keepRecordings: boolean; rate: number; analysis: boolean; handsFree: boolean };
  notif: { enabled: boolean; hideContent: boolean; morning: string | null; training: string | null; mission: string | null; evening: string | null; weekly: string | null };
  privacy: { pinEnabled: boolean; retentionDays: number; aiDisclosureAck: boolean };
  timedResponses: boolean; criticIntensity: number;
  /** UX: first-run onboarding done, pinned modules, recently opened routes, chosen focus areas. */
  onboarded: boolean; pinned: string[]; recent: string[]; focus: string[];
}

export interface State {
  v: number; createdAt: number; settings: Settings;
  checkins: Checkin[]; thoughts: ThoughtRecord[]; dialogues: DialogueSession[]; sims: SimSession[];
  exposureTasks: ExposureTask[]; exposures: ExposureSession[]; experiments: Experiment[]; missions: MissionLog[];
  ruminations: RumLog[]; activities: ActivityLog[]; values: string[]; customValues: string[];
  profile: Record<string, ProfileRating[]>; conceptLinks: ConceptLink[]; conceptNotes: Record<string, string>;
  notes: Note[]; highlights: Highlight[]; flashcards: Flashcard[]; games: GameResult[];
  lessons: Record<string, { done?: boolean; reflection?: string; quiz?: number; ts?: number }>;
  aiChats: AIConversation[]; aiLog: AILog[]; aiFacts: { id: string; text: string; ts: number }[];
  weekly: WeeklyReport[]; manual: { sections: Record<string, string>; pending: ManualProposal[] };
  dayZero: { done: boolean; step: number; fear?: string; chain: Record<string, string>; missionId?: string; reportId?: string; checkinId?: string };
  drafts: Record<string, string>; voice: VoiceLog[]; calm: CalmLog[]; attention: AttentionLog[]; assert: AssertLog[];
  last: { route: string; label: string; ts: number } | null; fearMapExtra: string[];
  chartNotes: { chart: string; day: string; text: string }[]; layouts: Record<string, Partial<Settings>>;
  books: Record<string, BookProgress>;
}

export const SCHEMA_VERSION = 1;

export const DEFAULT_LADDER: [string, string, number][] = [
  ['Birine teşekkür etmek', 'Thank someone', 10],
  ['Birine günaydın demek', 'Say good morning to someone', 15],
  ['Bir mağazada soru sormak', 'Ask a question in a shop', 25],
  ['Bir yabancıyla kısa sohbet etmek', 'Have a short chat with a stranger', 40],
  ['Kafede doğal bir yorum yapmak', 'Make a natural comment in a café', 45],
  ['Bir grup sohbetine katılmak', 'Join a group conversation', 55],
  ['Bir sosyal etkinlikte yeni biriyle tanışmak', 'Meet someone new at a social event', 65],
  ['İlgi duyduğum biriyle konuşma başlatmak', 'Start a conversation with someone I am drawn to', 75],
  ['Kendi fikrimi özgürce ifade etmek', 'Express my own opinion freely', 70],
  ['Uygun bir durumda romantik ilgimi ifade etmek', 'Express romantic interest in a suitable situation', 85],
];

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function defaultState(lang: Lang = 'tr'): State {
  return {
    v: SCHEMA_VERSION, createdAt: Date.now(),
    settings: {
      lang, theme: 'midnight', font: 'inter', fontSize: 15, dayMode: 'standard', programStart: null, phaseOverride: null,
      sidebarCollapsed: false, rightOpen: false, rightWidth: 328, rightTab: 'ai', lastDark: 'midnight', dashOrder: [], dashHidden: [],
      ai: { provider: 'anthropic', model: '', endpoint: '', temperature: null, maxTokens: 1200, stream: true, webResearch: false, priceIn: 0, priceOut: 0, sttProvider: 'auto' },
      context: { checkins: true, thoughts: false, journal: false, experiments: true, profile: true, values: true, exposures: true },
      voice: { keepRecordings: false, rate: 1, analysis: false, handsFree: false },
      notif: { enabled: false, hideContent: true, morning: null, training: null, mission: null, evening: null, weekly: null },
      privacy: { pinEnabled: false, retentionDays: 0, aiDisclosureAck: false },
      timedResponses: false, criticIntensity: 30,
      onboarded: false, pinned: [], recent: [], focus: [],
    },
    checkins: [], thoughts: [], dialogues: [], sims: [],
    exposureTasks: DEFAULT_LADDER.map(([tr, en, e], i) => ({ id: 'ladder-' + (i + 1), title: lang === 'tr' ? tr : en, expected: e, order: i })),
    exposures: [], experiments: [], missions: [], ruminations: [], activities: [], values: [], customValues: [],
    profile: {}, conceptLinks: [], conceptNotes: {}, notes: [], highlights: [], flashcards: [], games: [], lessons: {},
    aiChats: [], aiLog: [], aiFacts: [], weekly: [], manual: { sections: {}, pending: [] },
    dayZero: { done: false, step: 0, chain: {} }, drafts: {}, voice: [], calm: [], attention: [], assert: [], last: null, fearMapExtra: [], chartNotes: [], layouts: {}, books: {},
  };
}

/** Fill missing keys after upgrades; run version migrations. Pure — unit-tested. */
export function migrate(raw: any): State {
  const d = defaultState(raw?.settings?.lang === 'en' ? 'en' : 'tr');
  if (!raw || typeof raw !== 'object') return d;
  const out: any = { ...d, ...raw };
  out.settings = { ...d.settings, ...(raw.settings || {}) };
  // Users upgrading from 0.1 already chose their setup — don't show first-run onboarding again.
  if (raw.settings && raw.settings.onboarded === undefined) out.settings.onboarded = true;
  for (const k of ['pinned', 'recent', 'focus'] as const) if (!Array.isArray(out.settings[k])) out.settings[k] = [];
  // 0.3: helper panel width is now 280–420 px (was up to 640)
  out.settings.rightWidth = Math.max(280, Math.min(420, Number(out.settings.rightWidth) || 328));
  if (out.settings.theme !== 'light' && out.settings.theme !== 'contrast') out.settings.lastDark = out.settings.theme;
  for (const k of ['ai', 'context', 'voice', 'notif', 'privacy'] as const) out.settings[k] = { ...(d.settings as any)[k], ...((raw.settings || {})[k] || {}) };
  out.manual = { ...d.manual, ...(raw.manual || {}) };
  out.dayZero = { ...d.dayZero, ...(raw.dayZero || {}) };
  if (!out.layouts || typeof out.layouts !== 'object') out.layouts = {};
  // Library progress (added with the book module); keep whatever exists, repair bad shapes.
  if (!out.books || typeof out.books !== 'object' || Array.isArray(out.books)) out.books = {};
  for (const [k, v] of Object.entries(out.books)) { const b: any = v; if (!b || typeof b !== 'object') { delete out.books[k]; continue; } if (!Array.isArray(b.read)) b.read = []; if (!b.quiz || typeof b.quiz !== 'object') b.quiz = {}; }
  for (const [k, v] of Object.entries(d)) if (Array.isArray(v) && !Array.isArray(out[k])) out[k] = [];
  out.v = SCHEMA_VERSION;
  return out as State;
}

/** Retention: drop dated records older than N days (0 = keep forever). Notes, values, ladder and settings are kept. */
export function applyRetention(s: State, days: number, now = Date.now()): number {
  if (!days) return 0;
  const cut = now - days * 86400000;
  let n = 0;
  for (const k of ['checkins', 'thoughts', 'dialogues', 'sims', 'exposures', 'experiments', 'missions', 'ruminations', 'activities', 'aiChats', 'aiLog', 'voice', 'calm', 'attention', 'assert', 'games'] as const) {
    const arr = (s as any)[k] as Base[];
    const kept = arr.filter((r) => r.ts >= cut);
    n += arr.length - kept.length;
    (s as any)[k] = kept;
  }
  return n;
}

// ---------------------------------------------------------------- runtime store
let state: State = defaultState();
let version = 0;
let sessionKey: { key: CryptoKey; salt: string; iter: number } | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();
export type BootStatus = 'loading' | 'locked' | 'ready';
let boot: BootStatus = 'loading';

export const S = () => state;
export const bootStatus = () => boot;
function emit() { version++; listeners.forEach((l) => l()); }
export function subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); }
export function useStore(): State { useSyncExternalStore(subscribe, () => version); return state; }

export function update(fn: (s: State) => void, opts: { silent?: boolean } = {}) {
  fn(state);
  if (!opts.silent) emit();
  scheduleSave();
}

function scheduleSave() {
  if (boot !== 'ready') return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void persist(), 350);
}

export async function persist() {
  const json = JSON.stringify(state);
  if (sessionKey) {
    await idbSet('state.enc', await sealWithKey(json, sessionKey.key, sessionKey.salt, sessionKey.iter));
    await idbDel('state');
  } else {
    await idbSet('state', json);
    await idbDel('state.enc');
  }
}

export async function loadState(): Promise<BootStatus> {
  try {
    const sealed = await idbGet<Sealed>('state.enc');
    if (sealed) { boot = 'locked'; emit(); return boot; }
    const raw = await idbGet<string>('state');
    state = migrate(raw ? JSON.parse(raw) : null);
    if (!raw) {
      const nav = typeof navigator !== 'undefined' ? navigator.language || '' : '';
      state.settings.lang = nav.toLowerCase().startsWith('tr') || !nav ? 'tr' : 'en';
      state.exposureTasks = defaultState(state.settings.lang).exposureTasks;
      // 0.3: the helper panel starts closed for new users; a layout the user saved/opened is kept.
    }
    if (state.settings.privacy.retentionDays) applyRetention(state, state.settings.privacy.retentionDays);
  } catch (e) {
    console.error('load failed', e);
    state = defaultState();
  }
  boot = 'ready';
  emit();
  return boot;
}

export async function unlock(pin: string): Promise<boolean> {
  const sealed = await idbGet<Sealed>('state.enc');
  if (!sealed) return true;
  try {
    const json = await unseal(sealed, pin);
    state = migrate(JSON.parse(json));
    sessionKey = { key: await deriveKey(pin, saltOf(sealed), sealed.iter), salt: sealed.salt, iter: sealed.iter };
    boot = 'ready';
    emit();
    return true;
  } catch {
    return false;
  }
}

export async function setPin(pin: string | null) {
  if (pin) {
    const sealed = await seal(JSON.stringify(state), pin);
    sessionKey = { key: await deriveKey(pin, saltOf(sealed), sealed.iter), salt: sealed.salt, iter: sealed.iter };
    state.settings.privacy.pinEnabled = true;
  } else {
    sessionKey = null;
    state.settings.privacy.pinEnabled = false;
  }
  await persist();
  emit();
}

export function lockNow() {
  if (!sessionKey) return;
  void persist().then(() => { sessionKey = null; state = defaultState(); boot = 'locked'; emit(); });
}

export async function wipeAll() {
  await idbDel('state'); await idbDel('state.enc'); await idbDel('apikeys.local');
  const keys = state.voice.map((v) => v.audioKey).filter(Boolean) as string[];
  for (const k of keys) await idbDel(k);
  sessionKey = null;
  state = defaultState(state.settings.lang);
  emit();
  await persist();
}

export function exportJSON(): string {
  return JSON.stringify({ app: 'INVICTUS', exportedAt: new Date().toISOString(), schema: SCHEMA_VERSION, state }, null, 2);
}

/** Merge-free import: replaces state after validation. Returns false on invalid input. */
export function importJSON(text: string): boolean {
  try {
    const obj = JSON.parse(text);
    const raw = obj?.app === 'INVICTUS' ? obj.state : obj;
    if (!raw || typeof raw !== 'object' || !raw.settings) return false;
    state = migrate(raw);
    emit();
    scheduleSave();
    return true;
  } catch {
    return false;
  }
}

export async function encryptedBackup(pin: string): Promise<string> {
  return JSON.stringify({ app: 'INVICTUS-ENC', ...(await seal(exportJSON(), pin)) });
}
export async function restoreEncrypted(text: string, pin: string): Promise<boolean> {
  try {
    const o = JSON.parse(text);
    if (o.app !== 'INVICTUS-ENC') return false;
    return importJSON(await unseal(o, pin));
  } catch {
    return false;
  }
}

export function setLast(route: string, label: string) {
  update((s) => { s.last = { route, label, ts: Date.now() }; }, { silent: true });
}

/** For tests only. */
export function __setState(s: State) { state = s; boot = 'ready'; }
