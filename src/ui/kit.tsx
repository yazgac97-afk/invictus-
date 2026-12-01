import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { Mic, Square, Volume2, VolumeX, X } from 'lucide-react';
import { S, update } from '../core/store';
import { t } from '../core/i18n';
import { detectCrisis } from '../core/safety';
import { listenOnce, sttKind, speak, stopSpeaking, startRecording, transcribeBlob, ttsSupported } from '../core/platform';

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

export function Btn({ kind, size, className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'pri' | 'ghost' | 'danger' | 'on'; size?: 'sm' }) {
  return <button {...p} className={cx('btn', kind, size, className)} />;
}
export function Card({ children, className, onClick, title, ...rest }: { children?: ReactNode; className?: string; onClick?: () => void; title?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} title={title} className={cx('card', onClick && 'click', className)} onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined} onKeyDown={onClick ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick()) : undefined}>{children}</div>;
}
export function Chip({ on, kind, onClick, children, title }: { on?: boolean; kind?: 'teal' | 'violet' | 'warn'; onClick?: () => void; children: ReactNode; title?: string }) {
  const c = cx('chip', on && 'on', kind);
  return onClick ? <button className={c} onClick={onClick} title={title} aria-pressed={on}>{children}</button> : <span className={c} title={title}>{children}</span>;
}
export function Empty({ children }: { children: ReactNode }) { return <div className="empty">{children}</div>; }
export function Note({ kind, children }: { kind?: 'teal' | 'violet' | 'warn' | 'bad'; children: ReactNode }) { return <div className={cx('note', kind)}>{children}</div>; }

export function Slider({ label, value, onChange, skippable = true, min = 0, max = 100, step = 1, lowLabel, highLabel }: { label: ReactNode; value: number | null | undefined; onChange: (v: number | null) => void; skippable?: boolean; min?: number; max?: number; step?: number; lowLabel?: string; highLabel?: string }) {
  const skipped = value == null;
  return (
    <div className={cx('slider', skipped && 'skipped')}>
      <div className="q">{label}</div>
      <div className="row nowrap">
        <span className="v">{skipped ? '—' : value}</span>
        {skippable && <button className="btn ghost sm" onClick={() => onChange(skipped ? Math.round((min + max) / 2) : null)}>{skipped ? t('Yanıtla', 'Answer') : t('Atla', 'Skip')}</button>}
      </div>
      <input type="range" min={min} max={max} step={step} value={skipped ? (min + max) / 2 : value!} onChange={(e) => onChange(Number(e.target.value))} aria-label={typeof label === 'string' ? label : undefined} style={{ opacity: skipped ? 0.35 : 1 }} />
      {(lowLabel || highLabel) && <div className="row between dim small" style={{ gridColumn: '1 / -1', marginTop: -4 }}><span>{lowLabel}</span><span>{highLabel}</span></div>}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: [T, string][]; value: T; onChange: (v: T) => void }) {
  return <div className="tabs" role="tablist">{tabs.map(([id, label]) => <button key={id} role="tab" aria-selected={value === id} className={value === id ? 'on' : ''} onClick={() => onChange(id)}>{label}</button>)}</div>;
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={wide ? { width: 'min(900px, 100%)' } : undefined} role="dialog" aria-modal="true">
        <div className="row between" style={{ marginBottom: 8 }}><h2 style={{ margin: 0 }}>{title}</h2><button className="iconbtn" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        {children}
      </div>
    </div>
  );
}

// ---------------- toast
let toastSet: ((s: string | null) => void) | null = null;
export function toast(msg: string) { toastSet?.(msg); setTimeout(() => toastSet?.(null), 2600); }
export function ToastHost() { const [m, set] = useState<string | null>(null); toastSet = set; return m ? <div className="toast" role="status">{m}</div> : null; }

// ---------------- crisis panel (global)
let crisisSet: ((b: boolean) => void) | null = null;
export function openCrisis() { crisisSet?.(true); }
/** Returns true (and opens the support panel) if text contains crisis language. */
export function crisisCheck(text: string): boolean { if (detectCrisis(text)) { openCrisis(); return true; } return false; }
export function CrisisHost() {
  const [open, set] = useState(false);
  crisisSet = set;
  return (
    <Modal open={open} onClose={() => set(false)} title={t('Şu an güvende olman önemli', 'Your safety matters right now')}>
      <p>{t('Yazdıkların, şu an çok zor bir yerde olabileceğini gösteriyor. Egzersizleri burada durduruyorum.', 'What you wrote suggests you may be in a very hard place right now. I\'m pausing the exercises here.')}</p>
      <Note kind="bad">
        <strong>{t('Acil bir tehlike varsa Türkiye\'de 112\'yi ara.', 'If there is immediate danger, call 112 in Türkiye.')}</strong><br />
        {t('Güvendiğin bir kişiye şimdi ulaşmayı veya bir sağlık profesyoneliyle konuşmayı düşün. Yalnız taşıman gerekmiyor.', 'Consider reaching a person you trust now, or speaking with a health professional. You don\'t have to carry this alone.')}
      </Note>
      <p className="dim" style={{ marginTop: 12 }}>{t('INVICTUS bir acil yardım hizmeti değildir ve profesyonel desteğin yerini tutmaz.', 'INVICTUS is not an emergency service and does not replace professional support.')}</p>
      <div className="row"><a className="btn pri" href="tel:112">{t('112\'yi ara', 'Call 112')}</a><Btn onClick={() => set(false)}>{t('Kapat', 'Close')}</Btn></div>
    </Modal>
  );
}

// ---------------- drafts survive fold/unfold, navigation and restarts
export function useDraft(key: string, initial = ''): [string, (v: string) => void, () => void] {
  const [v, setV] = useState<string>(() => S().drafts[key] ?? initial);
  const set = (x: string) => { setV(x); update((s) => { s.drafts[key] = x; }, { silent: true }); };
  const clear = () => { setV(''); update((s) => { delete s.drafts[key]; }, { silent: true }); };
  return [v, set, clear];
}

export function DraftArea({ k, placeholder, rows = 3, value, onChange, onEnter }: { k?: string; placeholder?: string; rows?: number; value?: string; onChange?: (v: string) => void; onEnter?: () => void }) {
  return (
    <div className="row nowrap top" style={{ gap: 6 }}>
      <textarea rows={rows} placeholder={placeholder} value={value} onChange={(e) => onChange?.(e.target.value)} onKeyDown={(e) => { if (onEnter && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onEnter(); } }} data-draft={k} />
      {onChange && <MicButton onText={(tx) => onChange(((value || '') + ' ' + tx).trim())} />}
    </div>
  );
}

/** Speech-to-text button: live recognition (web/android) or record → transcribe (OpenAI/Gemini). */
export function MicButton({ onText, title }: { onText: (t: string) => void; title?: string }) {
  const [state, setState] = useState<'idle' | 'live' | 'rec' | 'busy'>('idle');
  const ref = useRef<{ stop: () => void } | null>(null);
  const recRef = useRef<Awaited<ReturnType<typeof startRecording>> | null>(null);
  const start = async () => {
    const kind = await sttKind();
    const lang = S().settings.lang;
    if (kind === 'none') { toast(t('Sesli giriş için Ayarlar → AI → Konuşma tanıma bölümünden bir yöntem seç (Windows\'ta OpenAI veya Gemini anahtarı gerekir).', 'For voice input choose a method in Settings → AI → Speech recognition (on Windows an OpenAI or Gemini key is needed).')); return; }
    try {
      if (kind === 'web' || kind === 'android') {
        const h = listenOnce(lang);
        ref.current = h;
        setState('live');
        const txt = await h.promise;
        if (txt && !crisisCheck(txt)) onText(txt);
      } else {
        recRef.current = await startRecording();
        setState('rec');
      }
    } catch (e: any) { toast(t('Mikrofon kullanılamadı: ', 'Microphone unavailable: ') + (e?.message || e)); }
    finally { if (kind === 'web' || kind === 'android') setState('idle'); }
  };
  const stop = async () => {
    if (state === 'live') { ref.current?.stop(); return; }
    if (state === 'rec' && recRef.current) {
      setState('busy');
      try {
        const r = await recRef.current.stop();
        const kind = await sttKind();
        const txt = await transcribeBlob(r.blob, kind as 'openai' | 'gemini', S().settings.lang);
        if (txt && !crisisCheck(txt)) onText(txt);
      } catch (e: any) { toast(String(e?.message || e)); }
      setState('idle');
    }
  };
  return (
    <button className={cx('iconbtn', state !== 'idle' && 'on')} onClick={state === 'idle' ? start : stop} title={title || t('Sesle yaz', 'Dictate')} aria-label={t('Sesle yaz', 'Dictate')} style={state !== 'idle' ? { color: 'var(--bad)' } : undefined} disabled={state === 'busy'}>
      {state === 'idle' ? <Mic size={18} /> : <Square size={16} />}
    </button>
  );
}

export function SpeakBtn({ text, label }: { text: string; label?: string }) {
  const [on, setOn] = useState(false);
  if (!ttsSupported()) return null;
  return (
    <button className="iconbtn" title={label || t('Sesli oku', 'Read aloud')} aria-label={label || t('Sesli oku', 'Read aloud')} onClick={async () => { if (on) { await stopSpeaking(); setOn(false); return; } setOn(true); await speak(text); setOn(false); }}>
      {on ? <VolumeX size={18} /> : <Volume2 size={18} />}
    </button>
  );
}

export function MD({ text }: { text: string }) {
  const html = DOMPurify.sanitize(marked.parse(text || '', { async: false }) as string);
  return <div className="md selectable" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Text that shows saved highlights inline. */
export function HL({ text, source }: { text: string; source: string }) {
  const hs = S().highlights.filter((h) => h.source === source && h.text.length > 2 && text.includes(h.text));
  if (!hs.length) return <span className="selectable" data-source={source}>{text}</span>;
  const parts: ReactNode[] = [];
  let rest = text;
  let i = 0;
  while (rest) {
    const hit = hs.map((h) => ({ h, at: rest.indexOf(h.text) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at)[0];
    if (!hit) { parts.push(rest); break; }
    parts.push(rest.slice(0, hit.at));
    parts.push(<mark className="hl" key={i++} title={hit.h.note || ''}>{hit.h.text}</mark>);
    rest = rest.slice(hit.at + hit.h.text.length);
  }
  return <span className="selectable" data-source={source}>{parts}</span>;
}

export function Section({ title, right, children, id }: { title: ReactNode; right?: ReactNode; children: ReactNode; id?: string }) {
  return <section id={id} style={{ marginBottom: 22 }}><div className="row between" style={{ marginBottom: 8 }}><h2 style={{ margin: 0 }}>{title}</h2>{right}</div>{children}</section>;
}

export function Timer({ seconds, onDone, running = true }: { seconds: number; onDone?: () => void; running?: boolean }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => { setLeft(seconds); }, [seconds]);
  useEffect(() => {
    if (!running) return;
    if (left <= 0) { onDone?.(); return; }
    const id = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(id);
  }, [left, running]);
  return <span style={{ fontVariantNumeric: 'tabular-nums' }}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>;
}

export function Progress({ v }: { v: number }) { return <div className="progress"><div style={{ width: `${Math.max(0, Math.min(100, v))}%` }} /></div>; }

export function Field({ label, children }: { label: ReactNode; children: ReactNode }) { return <div className="field"><label className="lbl">{label}</label>{children}</div>; }

export function confirmBox(msg: string) { return window.confirm(msg); }
