/**
 * AI provider abstraction (Anthropic, OpenAI, Gemini, OpenAI-compatible, local Ollama).
 * - Keys live in the OS secure store (Electron) or an encrypted local box; requests carry {{SECRET:x}} placeholders.
 * - Nothing personal is sent unless the user allowed that context category (Settings → AI → Context permissions);
 *   every request is logged with exactly which categories and how many characters were sent (Privacy → AI log).
 * - A shared safety system prompt forbids diagnosis, medication advice, cure promises, manipulation and endless reassurance.
 */
import { http, secretPresent } from './platform';
import { S, update, uid, type ChatTurn, type ProviderId } from './store';
import { detectCrisis } from './safety';

export const PROVIDERS: { id: ProviderId; name: string; secret: string; needsEndpoint?: boolean; defaultEndpoint?: string; keyOptional?: boolean }[] = [
  { id: 'anthropic', name: 'Anthropic (Claude)', secret: 'anthropic' },
  { id: 'openai', name: 'OpenAI', secret: 'openai' },
  { id: 'gemini', name: 'Google Gemini', secret: 'gemini' },
  { id: 'compatible', name: 'OpenAI-compatible endpoint', secret: 'compatible', needsEndpoint: true, keyOptional: true },
  { id: 'ollama', name: 'Local Ollama', secret: 'ollama', needsEndpoint: true, defaultEndpoint: 'http://localhost:11434', keyOptional: true },
];
export const providerInfo = (id: ProviderId) => PROVIDERS.find((p) => p.id === id)!;

export const AI_MODES: Record<string, { tr: string; en: string; prompt: string }> = {
  socratic: { tr: 'Sokratik Koç', en: 'Socratic Coach', prompt: 'Act as a Socratic coach: mostly ask one or two precise questions at a time that help the user examine the thought themselves. Do not lecture.' },
  analyst: { tr: 'Rasyonel Analist', en: 'Rational Analyst', prompt: 'Separate the situation into: observable facts, assumptions/interpretations, and unknowns. Use three short labelled lists, then one balanced takeaway.' },
  compassion: { tr: 'Şefkat Koçu', en: 'Compassion Coach', prompt: 'Help the user respond to themselves with balanced, realistic self-compassion (kindness without denial of reality). No empty affirmations.' },
  roleplay: { tr: 'Sosyal Rol Partneri', en: 'Social Roleplay Partner', prompt: 'Play a realistic, fictional person in a social scene the user describes. Stay in character; people can be busy, neutral or uninterested. Keep replies short like real speech.' },
  experiment: { tr: 'Davranışsal Deney Tasarımcısı', en: 'Behavioral Experiment Designer', prompt: 'Design a small, safe, ethical, voluntary behavioral experiment: hypothesis, subjective probability, concrete action, observable outcome, what stays unknown, an easier and harder version. Never suggest anything that pressures, embarrasses or crosses other people\'s boundaries.' },
  professor: { tr: 'Psikoloji Profesörü', en: 'Psychology Professor', prompt: 'Teach psychological concepts clearly and accurately, distinguishing strong clinical evidence from limited evidence and from philosophy. Never invent studies; if unsure, say so.' },
  reflection: { tr: 'Değerlendirme Partneri', en: 'Reflection Partner', prompt: 'Run a brief structured reflection (what happened, what I predicted, what I observed, what I learned, next small step). Keep it time-boxed and avoid re-analysing the same event repeatedly.' },
  planner: { tr: 'Günlük Planlayıcı', en: 'Daily Planner', prompt: 'Propose today\'s short training plan matched to the user\'s stated energy and mood, choosing from: check-in, cognitive exercise, simulation, real-world mission, reflection. Lighter on low-energy days.' },
};

export function systemPrompt(mode: string, lang: 'tr' | 'en', extra = '') {
  const m = AI_MODES[mode]?.prompt || '';
  return [
    'You are the AI coach inside INVICTUS, a personal psychological skills-training app based on CBT, ACT, exposure, self-compassion and behavioral activation.',
    `Reply in ${lang === 'tr' ? 'Turkish' : 'English'} unless asked otherwise. Be warm, direct, concise.`,
    'Hard rules: never diagnose; never recommend starting, changing or stopping medication; never promise cure or improvement; you are not a substitute for professional help.',
    'Do not automatically agree with the user; gently challenge unhelpful assumptions, but never be harsh, insulting or blaming.',
    'Do not build dependence on you. If the user repeatedly seeks reassurance about the same worry, name the pattern kindly and support their own judgement instead of reassuring again.',
    'Never teach manipulation of real people, never encourage persisting after a "no", crossing boundaries, or treating dating as conquest. Success = acting in line with one\'s values, respectfully and courageously, not outcomes.',
    'Never claim to know what another person thinks or feels; never infer emotions or romantic interest with certainty from faces, voices or small cues.',
    'Never fabricate studies, authors, statistics or links. If you cannot access a source, say so.',
    'If the user expresses risk of self-harm, suicide, harming others, or a crisis: stop the exercise, respond with care, encourage contacting a trusted person or a health professional, and in Türkiye the emergency number 112. Say that the app is not an emergency service.',
    m, extra,
  ].filter(Boolean).join('\n');
}

/** Builds the permitted personal context block. Returns text + which categories were included. */
export function buildContext(): { text: string; keys: string[] } {
  const s = S();
  const c = s.settings.context;
  const parts: string[] = [];
  const keys: string[] = [];
  const recent = <T extends { ts: number }>(a: T[], n: number) => a.slice(-n);
  if (c.checkins && s.checkins.length) {
    keys.push('checkins');
    parts.push('Recent check-ins (0-100): ' + recent(s.checkins, 5).map((x) => `${new Date(x.ts).toISOString().slice(0, 10)} ${Object.entries(x.values).map(([k, v]) => `${k}=${v}`).join(',')}`).join(' | '));
  }
  if (c.values && s.values.length) { keys.push('values'); parts.push('Chosen values: ' + [...s.values, ...s.customValues].join(', ')); }
  if (c.profile && Object.keys(s.profile).length) {
    keys.push('profile');
    parts.push('Self-rated focus areas (not diagnoses, 0-100): ' + Object.entries(s.profile).map(([k, v]) => `${k}=${v[v.length - 1]?.v}`).join(', '));
  }
  if (c.exposures && s.exposures.length) {
    keys.push('exposures');
    parts.push('Recent exposure tasks: ' + recent(s.exposures, 5).map((e) => `${e.title} (expected ${e.expected}, actual ${e.actual ?? '?'}, ${e.status})`).join('; '));
  }
  if (c.experiments && s.experiments.length) {
    keys.push('experiments');
    parts.push('Recent behavioral experiments: ' + recent(s.experiments, 4).map((e) => `"${e.hypothesis}" p=${e.probability}% → ${e.outcome ?? 'pending'}`).join('; '));
  }
  if (c.thoughts && s.thoughts.length) { keys.push('thoughts'); parts.push('Recent inner-critic thoughts: ' + recent(s.thoughts, 5).map((x) => `"${x.text}"`).join('; ')); }
  if (c.journal && s.notes.length) { keys.push('journal'); parts.push('Recent journal titles: ' + recent(s.notes, 5).map((n) => n.title).join('; ')); }
  if (s.aiFacts.length) { keys.push('confirmed-notes'); parts.push('User-confirmed notes about themselves: ' + s.aiFacts.map((f) => f.text).join('; ')); }
  return { text: parts.join('\n'), keys };
}

export async function aiReady(): Promise<boolean> {
  const a = S().settings.ai;
  const p = providerInfo(a.provider);
  if (!a.model) return false;
  if (p.needsEndpoint && !a.endpoint && !p.defaultEndpoint) return false;
  return p.keyOptional ? true : secretPresent(p.secret);
}

export interface AskOpts { mode: string; messages: { role: 'user' | 'assistant'; content: string }[]; useContext?: boolean; extraSystem?: string; purpose: string; onDelta?: (full: string) => void; webSearch?: boolean; maxTokens?: number }
export interface AskResult { text: string; inTok?: number; outTok?: number; sources?: { title: string; url: string }[] }

export class AIError extends Error { constructor(msg: string, public kind: 'config' | 'network' | 'auth' | 'quota' | 'server' | 'crisis') { super(msg); } }

function classify(status: number, text: string): AIError {
  if (status === 0) return new AIError('Network unreachable / offline: ' + text.slice(0, 160), 'network');
  if (status === 401 || status === 403) return new AIError('Authentication failed — check the API key. ' + text.slice(0, 160), 'auth');
  if (status === 429) return new AIError('Rate limit or quota reached. ' + text.slice(0, 160), 'quota');
  return new AIError(`Provider error ${status}: ${text.slice(0, 240)}`, 'server');
}

/** Line-buffered SSE reader: chunks may split lines. */
function sse(onEvent: (data: any) => void) {
  let rest = '';
  return (chunk: string) => {
    rest += chunk;
    const i = rest.lastIndexOf('\n');
    if (i < 0) return;
    parseSSE(rest.slice(0, i), onEvent);
    rest = rest.slice(i + 1);
  };
}
function parseSSE(buf: string, onEvent: (data: any) => void) {
  for (const line of buf.split('\n')) {
    const l = line.trim();
    if (!l.startsWith('data:')) continue;
    const d = l.slice(5).trim();
    if (!d || d === '[DONE]') continue;
    try { onEvent(JSON.parse(d)); } catch { /* partial */ }
  }
}

export async function ask(o: AskOpts): Promise<AskResult> {
  const s = S();
  const a = s.settings.ai;
  const lang = s.settings.lang;
  const lastUser = o.messages[o.messages.length - 1]?.content || '';
  if (detectCrisis(lastUser)) throw new AIError('crisis', 'crisis');
  if (!(await aiReady())) throw new AIError('AI is not configured (Settings → AI).', 'config');
  const ctx = o.useContext === false ? { text: '', keys: [] as string[] } : buildContext();
  const system = systemPrompt(o.mode, lang, [o.extraSystem, ctx.text ? 'Context the user allowed you to see:\n' + ctx.text : ''].filter(Boolean).join('\n\n'));
  const maxTokens = o.maxTokens || a.maxTokens;
  const p = providerInfo(a.provider);
  const endpoint = (a.endpoint || p.defaultEndpoint || '').replace(/\/$/, '');
  const stream = a.stream && !!o.onDelta && !o.webSearch;
  let res: AskResult = { text: '' };
  let ok = false;
  try {
    if (a.provider === 'anthropic') {
      const body: any = { model: a.model, max_tokens: maxTokens, system, messages: o.messages, stream };
      if (a.temperature != null) body.temperature = a.temperature;
      if (o.webSearch) body.tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: 4 }];
      let acc = '';
      let usage: any = {};
      const r = await http({
        url: 'https://api.anthropic.com/v1/messages', method: 'POST', stream,
        headers: { 'content-type': 'application/json', 'x-api-key': '{{SECRET:anthropic}}', 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
        body: JSON.stringify(body),
        onChunk: stream ? sse((ev) => {
          if (ev.type === 'content_block_delta' && ev.delta?.type === 'text_delta') { acc += ev.delta.text; o.onDelta!(acc); }
          if (ev.type === 'message_start') usage.in = ev.message?.usage?.input_tokens;
          if (ev.type === 'message_delta') usage.out = ev.usage?.output_tokens;
        }) : undefined,
      });
      if (r.status !== 200) throw classify(r.status, r.text);
      if (stream) {
        if (!acc) parseSSE(r.text, (ev) => { if (ev.type === 'content_block_delta' && ev.delta?.text) acc += ev.delta.text; });
        res = { text: acc, inTok: usage.in, outTok: usage.out };
      } else {
        const j = JSON.parse(r.text);
        const sources: { title: string; url: string }[] = [];
        for (const b of j.content || []) {
          if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) for (const x of b.content) if (x.url) sources.push({ title: x.title || x.url, url: x.url });
          if (b.type === 'text' && Array.isArray(b.citations)) for (const ci of b.citations) if (ci.url) sources.push({ title: ci.title || ci.url, url: ci.url });
        }
        res = { text: (j.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join(''), inTok: j.usage?.input_tokens, outTok: j.usage?.output_tokens, sources: dedupe(sources) };
      }
    } else if (a.provider === 'gemini') {
      const body: any = {
        systemInstruction: { parts: [{ text: system }] },
        contents: o.messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        generationConfig: { maxOutputTokens: maxTokens, ...(a.temperature != null ? { temperature: a.temperature } : {}) },
      };
      if (o.webSearch) body.tools = [{ google_search: {} }];
      const r = await http({ url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(a.model)}:generateContent`, method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': '{{SECRET:gemini}}' }, body: JSON.stringify(body) });
      if (r.status !== 200) throw classify(r.status, r.text);
      const j = JSON.parse(r.text);
      const sources = (j.candidates?.[0]?.groundingMetadata?.groundingChunks || []).map((g: any) => ({ title: g.web?.title || g.web?.uri, url: g.web?.uri })).filter((x: any) => x.url);
      res = { text: (j.candidates?.[0]?.content?.parts || []).map((x: any) => x.text || '').join(''), inTok: j.usageMetadata?.promptTokenCount, outTok: j.usageMetadata?.candidatesTokenCount, sources };
      o.onDelta?.(res.text);
    } else if (a.provider === 'ollama') {
      const r = await http({ url: `${endpoint}/api/chat`, method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: a.model, stream: false, messages: [{ role: 'system', content: system }, ...o.messages], options: { num_predict: maxTokens, ...(a.temperature != null ? { temperature: a.temperature } : {}) } }) });
      if (r.status !== 200) throw classify(r.status, r.text);
      const j = JSON.parse(r.text);
      res = { text: j.message?.content || '', inTok: j.prompt_eval_count, outTok: j.eval_count };
      o.onDelta?.(res.text);
    } else {
      const base = a.provider === 'openai' ? 'https://api.openai.com/v1' : endpoint;
      const body: any = { model: a.model, messages: [{ role: 'system', content: system }, ...o.messages], stream };
      if (a.provider === 'openai') body.max_completion_tokens = maxTokens; else body.max_tokens = maxTokens;
      if (a.temperature != null) body.temperature = a.temperature;
      if (stream) body.stream_options = { include_usage: true };
      let acc = '';
      const usage: any = {};
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (a.provider === 'openai' || (await secretPresent('compatible'))) headers.Authorization = `Bearer {{SECRET:${a.provider === 'openai' ? 'openai' : 'compatible'}}}`;
      const r = await http({
        url: `${base}/chat/completions`, method: 'POST', headers, body: JSON.stringify(body), stream,
        onChunk: stream ? sse((ev) => {
          const d = ev.choices?.[0]?.delta?.content;
          if (d) { acc += d; o.onDelta!(acc); }
          if (ev.usage) { usage.in = ev.usage.prompt_tokens; usage.out = ev.usage.completion_tokens; }
        }) : undefined,
      });
      if (r.status !== 200) throw classify(r.status, r.text);
      if (stream) {
        if (!acc) parseSSE(r.text, (ev) => { const d = ev.choices?.[0]?.delta?.content; if (d) acc += d; });
        res = { text: acc, inTok: usage.in, outTok: usage.out };
      } else {
        const j = JSON.parse(r.text);
        res = { text: j.choices?.[0]?.message?.content || '', inTok: j.usage?.prompt_tokens, outTok: j.usage?.completion_tokens };
      }
    }
    ok = true;
    return res;
  } finally {
    const chars = system.length + o.messages.reduce((n, m) => n + m.content.length, 0);
    update((st) => {
      st.aiLog.push({ id: uid(), ts: Date.now(), provider: a.provider, model: a.model, purpose: o.purpose, contextKeys: ctx.keys, chars, inTok: res.inTok, outTok: res.outTok, ok, preview: lastUser.slice(0, 160) });
      if (st.aiLog.length > 500) st.aiLog = st.aiLog.slice(-500);
    }, { silent: true });
  }
}
const dedupe = (a: { title: string; url: string }[]) => a.filter((x, i) => a.findIndex((y) => y.url === x.url) === i);

/** Real model list from the provider (no hard-coded model names). */
export async function listModels(): Promise<string[]> {
  const a = S().settings.ai;
  const p = providerInfo(a.provider);
  const endpoint = (a.endpoint || p.defaultEndpoint || '').replace(/\/$/, '');
  let r;
  if (a.provider === 'anthropic') r = await http({ url: 'https://api.anthropic.com/v1/models?limit=100', headers: { 'x-api-key': '{{SECRET:anthropic}}', 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' } });
  else if (a.provider === 'openai') r = await http({ url: 'https://api.openai.com/v1/models', headers: { Authorization: 'Bearer {{SECRET:openai}}' } });
  else if (a.provider === 'gemini') r = await http({ url: 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', headers: { 'x-goog-api-key': '{{SECRET:gemini}}' } });
  else if (a.provider === 'ollama') r = await http({ url: `${endpoint}/api/tags` });
  else r = await http({ url: `${endpoint}/models`, headers: (await secretPresent('compatible')) ? { Authorization: 'Bearer {{SECRET:compatible}}' } : {} });
  if (r.status !== 200) throw classify(r.status, r.text);
  const j = JSON.parse(r.text);
  if (a.provider === 'gemini') return (j.models || []).filter((m: any) => (m.supportedGenerationMethods || []).includes('generateContent')).map((m: any) => String(m.name).replace(/^models\//, ''));
  if (a.provider === 'ollama') return (j.models || []).map((m: any) => m.name);
  return (j.data || []).map((m: any) => m.id).sort();
}

export async function testConnection(): Promise<string> {
  const r = await ask({ mode: 'professor', messages: [{ role: 'user', content: 'Reply with exactly: OK' }], useContext: false, purpose: 'test-connection', maxTokens: 20 });
  return r.text.trim();
}

export function usageTotals() {
  const log = S().aiLog;
  const inTok = log.reduce((n, l) => n + (l.inTok || 0), 0);
  const outTok = log.reduce((n, l) => n + (l.outTok || 0), 0);
  const { priceIn, priceOut } = S().settings.ai;
  return { calls: log.length, inTok, outTok, cost: (inTok / 1e6) * priceIn + (outTok / 1e6) * priceOut };
}

/** Extract JSON object from a model reply (```json fences tolerated). */
export function extractJSON<T = any>(text: string): T | null {
  const m = text.match(/```(?:json)?\s*([\s\S]*?)```/) || text.match(/(\{[\s\S]*\})/);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}

export type { ChatTurn };
