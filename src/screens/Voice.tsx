import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Trash2, Play } from 'lucide-react';
import { S, update, uid, useStore, type VoiceLog } from '../core/store';
import { t, fmtDate } from '../core/i18n';
import { go } from '../core/router';
import { idbDel, idbGet, idbSet } from '../core/idb';
import { startRecording, sttKind, transcribeBlob, type Recording } from '../core/platform';
import { freq } from '../engines/stats';
import { Btn, Card, Note, Progress, toast, crisisCheck } from '../ui/kit';

const STOP = new Set(['ve', 'bir', 'bu', 'da', 'de', 'ki', 'mi', 'ben', 'sen', 'çok', 'ama', 'the', 'and', 'a', 'to', 'i', 'it', 'is', 'of', 'you', 'that']);
export function voiceMetrics(rec: Pick<Recording, 'seconds' | 'speakingSeconds' | 'longSilences'>, transcript?: string) {
  const words = (transcript || '').toLowerCase().replace(/[^\p{L}\s']/gu, ' ').split(/\s+/).filter(Boolean);
  const wpm = transcript && rec.speakingSeconds > 2 ? Math.round(words.length / (rec.speakingSeconds / 60)) : undefined;
  const repeated = freq(words.filter((w) => !STOP.has(w) && w.length > 2)).filter(([, n]) => n >= 3).slice(0, 6).map(([w, n]) => `${w}×${n}`);
  return { wpm, repeated };
}

export default function Voice() {
  const s = useStore();
  const [rec, setRec] = useState<Awaited<ReturnType<typeof startRecording>> | null>(null);
  const [level, setLevel] = useState(0);
  const [busy, setBusy] = useState(false);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const consent = s.settings.voice.analysis;
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);
  const start = async () => {
    try { const r = await startRecording(); setRec(r); timer.current = setInterval(() => setLevel(r.level()), 120); }
    catch (e: any) { toast(t('Mikrofon açılamadı: ', 'Could not open microphone: ') + (e?.message || e)); }
  };
  const stop = async () => {
    if (!rec) return;
    if (timer.current) clearInterval(timer.current);
    setBusy(true);
    const r = await rec.stop(); setRec(null);
    let transcript: string | undefined;
    const kind = await sttKind();
    if (kind === 'openai' || kind === 'gemini') { try { transcript = await transcribeBlob(r.blob, kind, S().settings.lang); } catch (e: any) { toast(e.message); } }
    if (transcript && crisisCheck(transcript)) { setBusy(false); return; }
    const m = voiceMetrics(r, transcript);
    const id = uid();
    let audioKey: string | undefined;
    if (S().settings.voice.keepRecordings) { audioKey = 'voice:' + id; await idbSet(audioKey, r.blob); }
    const log: VoiceLog = { id, ts: Date.now(), seconds: Math.round(r.seconds), speakingSeconds: Math.round(r.speakingSeconds), longSilences: r.longSilences, wpm: m.wpm, repeated: m.repeated, transcript, audioKey, context: 'practice' };
    update((st) => { st.voice.push(log); });
    if (!audioKey) setUrls((u) => ({ ...u, [id]: URL.createObjectURL(r.blob) }));
    setBusy(false);
  };
  const play = async (v: VoiceLog) => { if (urls[v.id]) { void new Audio(urls[v.id]).play(); return; } if (v.audioKey) { const b = await idbGet<Blob>(v.audioKey); if (b) { const u = URL.createObjectURL(b); setUrls((x) => ({ ...x, [v.id]: u })); void new Audio(u).play(); } } };
  return (
    <div className="wrap" style={{ maxWidth: 860 }}>
      <h1>{t('Sesli prova ve ses pratiği analizi', 'Voice rehearsal & practice analysis')}</h1>
      <p className="muted">{t('Bir açılış cümlesini, bir sunumu ya da "hayır" demeyi sesli prova et. Yalnızca nesnel ölçümler gösterilir: süre, konuşma süresi, uzun sessizlikler, konuşma hızı ve tekrarlanan kelimeler. Sesinden kişiliğin, çekiciliğin veya psikolojik durumun hakkında hiçbir çıkarım yapılmaz.', 'Rehearse an opener, a talk or saying "no" out loud. Only objective measures are shown: duration, speaking time, long pauses, speaking rate and repeated words. Nothing is inferred about your personality, attractiveness or psychological state from your voice.')}</p>
      {!consent ? <Note kind="warn">{t('Ses analizi için açık iznin gerekiyor.', 'Voice analysis needs your explicit consent.')} <Btn size="sm" onClick={() => update((st) => { st.settings.voice.analysis = true; })}>{t('İzin veriyorum', 'I consent')}</Btn></Note> : (
        <Card style={{ textAlign: 'center' }}>
          {!rec ? <Btn kind="pri" onClick={start} disabled={busy}><Mic />{busy ? t('İşleniyor…', 'Processing…') : t('Kaydı başlat', 'Start recording')}</Btn> : <>
            <div style={{ maxWidth: 300, margin: '0 auto 12px' }}><Progress v={Math.min(100, level * 600)} /></div>
            <Btn kind="danger" onClick={stop}><Square />{t('Durdur ve analiz et', 'Stop and analyse')}</Btn>
          </>}
          <p className="dim small" style={{ marginTop: 10 }}>{s.settings.voice.keepRecordings ? t('Kayıtlar bu cihazda saklanır (Ayarlar → Gizlilik).', 'Recordings are stored on this device (Settings → Privacy).') : t('Ses kaydı kalıcı olarak saklanmaz; sadece bu oturumda tekrar dinlenebilir.', 'Audio isn\'t stored permanently; you can replay it only in this session.')} {t('Konuşma hızı ve tekrarlanan kelimeler için transkript gerekir (OpenAI/Gemini konuşma tanıma).', 'Speaking rate and repeated words need a transcript (OpenAI/Gemini speech recognition).')}</p>
        </Card>
      )}
      <div className="sp" />
      {[...s.voice].reverse().map((v) => (
        <Card key={v.id} className="tight" style={{ marginBottom: 8 }}>
          <div className="row between"><span className="dim small">{fmtDate(v.ts, true)}</span><span className="row" style={{ gap: 2 }}>{(urls[v.id] || v.audioKey) && <button className="iconbtn" onClick={() => play(v)}><Play size={16} /></button>}<button className="iconbtn" onClick={async () => { if (v.audioKey) await idbDel(v.audioKey); update((st) => { st.voice = st.voice.filter((x) => x.id !== v.id); }); }}><Trash2 size={16} /></button></span></div>
          <div className="kv"><dt>{t('Süre', 'Duration')}</dt><dd>{v.seconds} {t('sn', 's')}</dd><dt>{t('Konuşma süresi', 'Speaking time')}</dt><dd>{v.speakingSeconds} {t('sn', 's')}</dd><dt>{t('Uzun sessizlik (≥2 sn)', 'Long pauses (≥2 s)')}</dt><dd>{v.longSilences}</dd><dt>{t('Konuşma hızı', 'Speaking rate')}</dt><dd>{v.wpm ? `${v.wpm} ${t('kelime/dk', 'wpm')}` : '—'}</dd><dt>{t('Tekrarlanan kelimeler', 'Repeated words')}</dt><dd>{v.repeated?.join(', ') || '—'}</dd></div>
          {v.transcript && <details><summary>{t('Transkript', 'Transcript')}</summary><p className="small">{v.transcript}</p></details>}
        </Card>
      ))}
      <Btn kind="ghost" onClick={() => go('/sim')}>{t('Sesli simülasyona geç', 'Go to a voice simulation')}</Btn>
    </div>
  );
}
