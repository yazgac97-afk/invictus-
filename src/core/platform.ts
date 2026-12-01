/** Platform services with graceful degradation: secrets, HTTP, speech (TTS/STT), recording, notifications, files. */
import { Capacitor } from '@capacitor/core';
import { idbGet, idbSet } from './idb';
import { S } from './store';

export const isElectron = () => typeof window !== 'undefined' && !!window.invictus?.isElectron;
export const isNative = () => Capacitor.isNativePlatform();
export const platformName = () => (isElectron() ? 'windows' : isNative() ? 'android' : 'web');

// ------------------------------------------------------------------ secrets
async function localKek(): Promise<CryptoKey> {
  let k = await idbGet<CryptoKey>('apikeys.kek');
  if (!k) {
    k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await idbSet('apikeys.kek', k);
  }
  return k;
}
async function localSecrets(): Promise<Record<string, string>> {
  const box = await idbGet<{ iv: number[]; ct: ArrayBuffer }>('apikeys.local');
  if (!box) return {};
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(box.iv) }, await localKek(), box.ct);
    return JSON.parse(new TextDecoder().decode(pt));
  } catch { return {}; }
}
async function saveLocalSecrets(obj: Record<string, string>) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await localKek(), new TextEncoder().encode(JSON.stringify(obj)));
  await idbSet('apikeys.local', { iv: Array.from(iv), ct });
}
export async function secretSet(name: string, value: string | null): Promise<boolean> {
  if (isElectron()) return window.invictus!.secretSet(name, value);
  const all = await localSecrets();
  if (!value) delete all[name]; else all[name] = value;
  await saveLocalSecrets(all);
  return true;
}
/** Returns whether a secret exists (never the secret itself on Electron). */
export async function secretPresent(name: string): Promise<boolean> {
  if (isElectron()) return !!(await window.invictus!.secretGet(name));
  return !!(await localSecrets())[name];
}
export const secretStorageLabel = () =>
  isElectron() ? 'Windows DPAPI (Electron safeStorage)' : isNative() ? 'Android WebView IndexedDB + AES-GCM (non-extractable key)' : 'Browser IndexedDB + AES-GCM (non-extractable key)';

// ------------------------------------------------------------------ HTTP
export interface HttpReq { url: string; method?: string; headers?: Record<string, string>; body?: string; bodyBytes?: Uint8Array; stream?: boolean; onChunk?: (c: string) => void; signal?: AbortSignal }
const toB64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };

export async function http(req: HttpReq): Promise<{ status: number; text: string }> {
  if (isElectron()) {
    const id = Math.random().toString(36).slice(2);
    const off = req.onChunk ? window.invictus!.onChunk((cid, c) => cid === id && req.onChunk!(c)) : null;
    try {
      return await window.invictus!.request({ id, url: req.url, method: req.method || 'GET', headers: req.headers || {}, body: req.body, bodyB64: req.bodyBytes ? toB64(req.bodyBytes) : undefined, stream: !!req.stream && !!req.onChunk });
    } finally { off?.(); }
  }
  const secrets = await localSecrets();
  const fill = (s: string) => s.replace(/\{\{SECRET:([a-zA-Z0-9_-]+)\}\}/g, (_m, n) => secrets[n] || '');
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(req.headers || {})) headers[k] = fill(v);
  try {
    const res = await fetch(fill(req.url), { method: req.method || 'GET', headers, body: (req.bodyBytes as BodyInit | undefined) ?? req.body, signal: req.signal });
    if (req.stream && req.onChunk && res.body && res.ok) {
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let all = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const c = dec.decode(value, { stream: true });
        all += c;
        req.onChunk(c);
      }
      return { status: res.status, text: all };
    }
    return { status: res.status, text: await res.text() };
  } catch (e: any) {
    return { status: 0, text: String(e?.message || e) };
  }
}

// ------------------------------------------------------------------ TTS
let nativeTts: any = null;
async function tts() {
  if (!isNative()) return null;
  if (!nativeTts) nativeTts = (await import('@capacitor-community/text-to-speech')).TextToSpeech;
  return nativeTts;
}
export function ttsSupported() { return isNative() || (typeof window !== 'undefined' && 'speechSynthesis' in window); }
export async function speak(text: string, opts: { rate?: number; lang?: 'tr' | 'en' } = {}): Promise<void> {
  const lang = opts.lang || S().settings.lang;
  const rate = opts.rate ?? S().settings.voice.rate;
  const n = await tts();
  if (n) { try { await n.speak({ text, lang: lang === 'tr' ? 'tr-TR' : 'en-US', rate, pitch: 1, volume: 1 }); } catch { /* ignore */ } return; }
  if (!('speechSynthesis' in window)) return;
  return new Promise((resolve) => {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'tr' ? 'tr-TR' : 'en-US';
    u.rate = rate;
    const v = window.speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(lang));
    if (v) u.voice = v;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}
export async function stopSpeaking() {
  const n = await tts();
  if (n) { try { await n.stop(); } catch { /* */ } }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}
export function ttsVoicesFor(lang: 'tr' | 'en'): string[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(lang)).map((v) => v.name);
}

// ------------------------------------------------------------------ recording
export interface Recording { blob: Blob; seconds: number; speakingSeconds: number; longSilences: number; levels: number[] }
export async function startRecording(): Promise<{ stop: () => Promise<Recording>; level: () => number }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  const rec = new MediaRecorder(stream);
  const chunks: BlobPart[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const ac = new AudioContext();
  const src = ac.createMediaStreamSource(stream);
  const an = ac.createAnalyser();
  an.fftSize = 1024;
  src.connect(an);
  const buf = new Float32Array(an.fftSize);
  const levels: number[] = [];
  let cur = 0;
  const iv = setInterval(() => {
    an.getFloatTimeDomainData(buf);
    let sum = 0;
    for (const x of buf) sum += x * x;
    cur = Math.sqrt(sum / buf.length);
    levels.push(cur);
  }, 100);
  const started = performance.now();
  rec.start(250);
  return {
    level: () => cur,
    stop: () => new Promise<Recording>((resolve) => {
      rec.onstop = () => {
        clearInterval(iv);
        stream.getTracks().forEach((tr) => tr.stop());
        void ac.close();
        const seconds = (performance.now() - started) / 1000;
        const a = analyseLevels(levels);
        resolve({ blob: new Blob(chunks, { type: rec.mimeType || 'audio/webm' }), seconds, ...a, levels });
      };
      rec.stop();
    }),
  };
}
/** Voice activity from RMS levels sampled every 100 ms: adaptive threshold; silences ≥ 2 s counted as long. */
export function analyseLevels(levels: number[]): { speakingSeconds: number; longSilences: number } {
  if (!levels.length) return { speakingSeconds: 0, longSilences: 0 };
  const sorted = [...levels].sort((a, b) => a - b);
  const floor = sorted[Math.floor(sorted.length * 0.2)] || 0;
  const thr = Math.max(0.01, floor * 2.5);
  let speaking = 0, run = 0, longS = 0, seenSpeech = false;
  for (const l of levels) {
    if (l > thr) { speaking++; if (run >= 20 && seenSpeech) longS++; run = 0; seenSpeech = true; }
    else run++;
  }
  return { speakingSeconds: speaking / 10, longSilences: longS };
}

// ------------------------------------------------------------------ STT
export type SttKind = 'android' | 'web' | 'openai' | 'gemini' | 'none';
export async function sttKind(): Promise<SttKind> {
  const pref = S().settings.ai.sttProvider;
  if (pref === 'none') return 'none';
  if (isNative() && (pref === 'auto' || pref === 'web')) return 'android';
  const webOk = !isElectron() && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  if (pref === 'web') return webOk ? 'web' : 'none';
  if (pref === 'openai') return (await secretPresent('openai')) ? 'openai' : 'none';
  if (pref === 'gemini') return (await secretPresent('gemini')) ? 'gemini' : 'none';
  if (webOk) return 'web';
  if (await secretPresent('openai')) return 'openai';
  if (await secretPresent('gemini')) return 'gemini';
  return 'none';
}
/** Live recognition for web/android: resolves with the final transcript. */
export function listenOnce(lang: 'tr' | 'en'): { promise: Promise<string>; stop: () => void } {
  const L = lang === 'tr' ? 'tr-TR' : 'en-US';
  if (isNative()) {
    let stopFn = () => {};
    const promise = (async () => {
      const { SpeechRecognition } = await import('@capacitor-community/speech-recognition');
      const perm = await SpeechRecognition.requestPermissions();
      if ((perm as any).speechRecognition !== 'granted') throw new Error('permission');
      stopFn = () => void SpeechRecognition.stop();
      const r = await SpeechRecognition.start({ language: L, maxResults: 1, partialResults: false, popup: false });
      return (r?.matches?.[0] as string) || '';
    })();
    return { promise, stop: () => stopFn() };
  }
  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
  const r = new Ctor();
  r.lang = L; r.interimResults = false; r.continuous = false;
  const promise = new Promise<string>((resolve, reject) => {
    let text = '';
    r.onresult = (e: any) => { for (const res of e.results) text += res[0].transcript + ' '; };
    r.onerror = (e: any) => reject(new Error(e.error || 'stt'));
    r.onend = () => resolve(text.trim());
    r.start();
  });
  return { promise, stop: () => r.stop() };
}
export async function transcribeBlob(blob: Blob, kind: 'openai' | 'gemini', lang: 'tr' | 'en'): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (kind === 'openai') {
    const boundary = '----inv' + Math.random().toString(16).slice(2);
    const enc = new TextEncoder();
    const head = enc.encode(`--${boundary}\r\nContent-Disposition: form-data; name="model"\r\n\r\nwhisper-1\r\n--${boundary}\r\nContent-Disposition: form-data; name="language"\r\n\r\n${lang}\r\n--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="audio.webm"\r\nContent-Type: ${blob.type || 'audio/webm'}\r\n\r\n`);
    const tail = enc.encode(`\r\n--${boundary}--\r\n`);
    const body = new Uint8Array(head.length + bytes.length + tail.length);
    body.set(head); body.set(bytes, head.length); body.set(tail, head.length + bytes.length);
    const r = await http({ url: 'https://api.openai.com/v1/audio/transcriptions', method: 'POST', headers: { Authorization: 'Bearer {{SECRET:openai}}', 'Content-Type': `multipart/form-data; boundary=${boundary}` }, bodyBytes: body });
    if (r.status !== 200) throw new Error(`STT ${r.status}: ${r.text.slice(0, 200)}`);
    return JSON.parse(r.text).text || '';
  }
  const cfg = S().settings.ai;
  const model = cfg.provider === 'gemini' && cfg.model ? cfg.model : 'gemini-2.5-flash';
  const r = await http({
    url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': '{{SECRET:gemini}}' },
    body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: `Transcribe this ${lang === 'tr' ? 'Turkish' : 'English'} speech verbatim. Output only the transcript.` }, { inline_data: { mime_type: (blob.type || 'audio/webm').split(';')[0], data: toB64(bytes) } }] }] }),
  });
  if (r.status !== 200) throw new Error(`STT ${r.status}: ${r.text.slice(0, 200)}`);
  return JSON.parse(r.text)?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('') || '';
}

// ------------------------------------------------------------------ notifications
export async function notifyPermission(): Promise<boolean> {
  if (isNative()) {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const p = await LocalNotifications.requestPermissions();
    return p.display === 'granted';
  }
  if (!('Notification' in window)) return false;
  return (await Notification.requestPermission()) === 'granted';
}
export async function scheduleDaily(items: { id: number; title: string; body: string; time: string }[]) {
  if (isNative()) {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
    await LocalNotifications.schedule({
      notifications: items.map((it) => {
        const [h, m] = it.time.split(':').map(Number);
        return { id: it.id, title: it.title, body: it.body, schedule: { on: { hour: h, minute: m }, allowWhileIdle: true }, extra: { visibility: S().settings.notif.hideContent ? 'private' : 'public' } };
      }),
    });
  }
  desktopSchedule = items;
}
let desktopSchedule: { id: number; title: string; body: string; time: string }[] = [];
const fired = new Set<string>();
/** Desktop/web: checks every 30 s while the app is running. */
export function startDesktopNotifier() {
  if (isNative() || typeof window === 'undefined') return;
  setInterval(() => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const d = new Date();
    const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    for (const it of desktopSchedule) {
      const key = `${it.id}-${d.toDateString()}-${hm}`;
      if (it.time === hm && !fired.has(key)) { fired.add(key); new Notification(it.title, { body: it.body, silent: true }); }
    }
  }, 30000);
}

// ------------------------------------------------------------------ files
export function download(name: string, text: string, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
export function downloadBlob(name: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
export async function printPdf(name: string) {
  if (isElectron()) return window.invictus!.savePdf(name);
  window.print();
  return true;
}
export function pickFile(accept: string): Promise<string | null> {
  return new Promise((resolve) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = accept;
    i.onchange = async () => resolve(i.files?.[0] ? await i.files[0].text() : null);
    i.click();
  });
}
