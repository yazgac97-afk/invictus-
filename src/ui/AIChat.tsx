import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, Eye } from 'lucide-react';
import { S, update, uid, useStore, type ChatTurn } from '../core/store';
import { t } from '../core/i18n';
import { go } from '../core/router';
import { ask, aiReady, buildContext, AIError, AI_MODES, providerInfo } from '../core/ai';
import { Btn, Chip, MD, MicButton, Note, crisisCheck, openCrisis, toast } from './kit';

const ACTIONS: [string, string, string, string][] = [
  ['simpler', 'Daha basit anlat', 'Explain more simply', 'Explain your last answer more simply, in plain words.'],
  ['deeper', 'Derinleş', 'Go deeper', 'Go deeper into your last answer.'],
  ['dissect', 'Parçalarına ayır', 'Dissect', 'Dissect the last point into its components.'],
  ['intuition', 'Sezgisini ver', 'Give me the intuition', 'Give me the intuition behind it with an analogy.'],
  ['mechanism', 'Mekanizmayı açıkla', 'Explain the mechanism', 'Explain the psychological mechanism, marking evidence strength.'],
  ['challenge', 'Varsayımıma itiraz et', 'Challenge my assumption', 'Respectfully challenge an assumption I may be making.'],
  ['example', 'Gerçek hayat örneği', 'Show a real-life example', 'Give a concrete real-life example.'],
  ['exercise', 'Etkileşimli egzersiz oluştur', 'Create an interactive exercise', 'Create a short interactive exercise I can do right here, step by step, waiting for my answers.'],
  ['simulate', 'Bu durumu simüle et', 'Simulate this situation', 'Let us role-play this situation. You play the other person realistically (they may be busy or uninterested). Start with the setting in one line, then their first line.'],
  ['overlook', 'Neyi gözden kaçırıyorum?', 'What am I overlooking?', 'What might I be overlooking here?'],
  ['perspectives', 'Alternatif bakış açıları', 'Show alternative perspectives', 'Show 3 alternative perspectives on this.'],
  ['experiment', 'Davranışsal deney üret', 'Generate a behavioral experiment', 'Generate a small, safe, ethical behavioural experiment for this (hypothesis, probability, action, observable outcome, unknowns, easier/harder).'],
  ['evidence', 'Bilimsel kanıt bul', 'Find scientific evidence', 'What does scientific evidence say about this? Distinguish strong, limited and philosophical support. If you cannot access sources, say so; never invent citations.'],
  ['related', 'İlgili kavramlar', 'Show related concepts', 'List related psychological concepts briefly.'],
  ['card', 'Karta dönüştür', 'Convert into flashcard', ''],
  ['journal', 'Günlüğe ekle', 'Add to journal', ''],
  ['insight', 'Kişisel içgörü olarak kaydet', 'Save as personal insight', ''],
  ['practice', 'Şimdi pratik yap', 'Practice this now', 'Give me one 2-minute practice I can do right now about this.'],
  ['tr', 'Türkçe açıkla', 'Explain in Turkish', 'Explain your last answer in Turkish.'],
  ['en', 'İngilizce açıkla', 'Explain in English', 'Explain your last answer in English.'],
];

const norm = (s: string) => new Set(s.toLowerCase().replace(/[^\p{L}\s]/gu, ' ').split(/\s+/).filter((w) => w.length > 3));
const sim = (a: Set<string>, b: Set<string>) => { if (!a.size || !b.size) return 0; let n = 0; a.forEach((w) => b.has(w) && n++); return n / Math.min(a.size, b.size); };

/** Count recent user messages that look like the same reassurance question. */
export function reassuranceRepeats(turns: ChatTurn[], msg: string) {
  const m = norm(msg);
  return turns.filter((x) => x.role === 'user' && sim(norm(x.text), m) >= 0.6).length;
}

export function AIChat({ convId, mode, compact, seed, context }: { convId?: string; mode: string; compact?: boolean; seed?: string; context?: string }) {
  useStore();
  const [id] = useState(convId || uid());
  const conv = S().aiChats.find((c) => c.id === id);
  const turns = conv?.turns || [];
  const [text, setText] = useState(seed || '');
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState('');
  const [ready, setReady] = useState<boolean | null>(null);
  const [showCtx, setShowCtx] = useState(false);
  const [moreActs, setMoreActs] = useState(false);
  const [draft, setDraft] = useState<{ kind: 'card' | 'journal' | 'insight'; title: string; body: string } | null>(null);
  const reqId = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { void aiReady().then(setReady); }, [S().settings.ai.provider, S().settings.ai.model]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [turns.length, live]);
  const push = (turn: ChatTurn) => update((s) => {
    let c = s.aiChats.find((x) => x.id === id);
    if (!c) { c = { id, ts: Date.now(), mode, title: turn.text.slice(0, 60), turns: [] }; s.aiChats.push(c); }
    c.turns.push(turn);
  });
  const send = async (msg: string, visible = true) => {
    const m = msg.trim();
    if (!m || busy) return;
    if (crisisCheck(m)) return;
    const reps = reassuranceRepeats(turns, m);
    if (visible) push({ role: 'user', text: m, ts: Date.now() });
    setText(''); setBusy(true); setLive('');
    const my = ++reqId.current;
    const history = [...turns, { role: 'user' as const, text: m, ts: 0 }].filter((x) => x.role === 'user' || x.role === 'assistant').slice(-16).map((x) => ({ role: x.role as 'user' | 'assistant', content: x.text }));
    try {
      const r = await ask({ mode, purpose: 'coach:' + mode, messages: history, onDelta: (d) => { if (reqId.current === my) setLive(d); }, extraSystem: [context ? 'Current screen context: ' + context : '', reps >= 2 ? 'The user has asked a very similar reassurance-type question several times. Gently name this pattern, do not reassure again, and help them tolerate uncertainty and trust their own judgement.' : ''].filter(Boolean).join('\n'), webSearch: S().settings.ai.webResearch && /evidence|kanıt|araştır|research/i.test(m) });
      if (reqId.current !== my) return; // cancelled: the late answer is discarded
      push({ role: 'assistant', text: r.text + (r.sources?.length ? '\n\n' + t('Kaynaklar:', 'Sources:') + '\n' + r.sources.map((x) => `- [${x.title}](${x.url})`).join('\n') : ''), ts: Date.now() });
    } catch (e: any) {
      if (reqId.current !== my) return;
      if (!(e instanceof AIError && e.kind === 'crisis')) setText(m); // keep what the person wrote so they can retry
      if (e instanceof AIError && e.kind === 'crisis') openCrisis();
      else push({ role: 'system', text: '⚠ ' + (e instanceof AIError && e.kind === 'network' ? t('İnternet bağlantısı yok veya sağlayıcıya ulaşılamıyor. Temel modüller çevrimdışı çalışmaya devam eder.', 'No internet or the provider is unreachable. Core modules keep working offline.') + ' ' : '') + e.message, ts: Date.now() });
    }
    if (reqId.current === my) { setBusy(false); setLive(''); }
  };
  const cancel = () => { reqId.current++; setBusy(false); setLive(''); push({ role: 'system', text: t('İstek iptal edildi.', 'Request cancelled.'), ts: Date.now() }); };
  const action = (a: typeof ACTIONS[number]) => {
    const last = [...turns].reverse().find((x) => x.role === 'assistant');
    const lastUser = [...turns].reverse().find((x) => x.role === 'user');
    if (!last) return;
    // Nothing is saved from AI output without an editable draft and explicit approval.
    if (a[0] === 'card') { setDraft({ kind: 'card', title: lastUser?.text.slice(0, 200) || t('AI notu', 'AI note'), body: last.text.slice(0, 600) }); return; }
    if (a[0] === 'journal' || a[0] === 'insight') { setDraft({ kind: a[0], title: (a[0] === 'insight' ? t('İçgörü: ', 'Insight: ') : t('AI Koç: ', 'AI Coach: ')) + (lastUser?.text.slice(0, 50) || ''), body: last.text }); return; }
    void send(a[3], true);
  };
  const saveDraft = () => {
    if (!draft) return;
    if (draft.kind === 'card') update((s) => { s.flashcards.push({ id: uid(), ts: Date.now(), front: draft.title, back: draft.body, box: 1, due: Date.now(), source: 'ai' }); });
    else update((s) => { s.notes.push({ id: uid(), ts: Date.now(), updated: Date.now(), title: draft.title, body: draft.body, folder: draft.kind === 'insight' ? t('İçgörüler', 'Insights') : t('AI Koç', 'AI Coach'), tags: ['ai'], insight: draft.kind === 'insight' }); });
    toast(draft.kind === 'card' ? t('Kart kaydedildi', 'Card saved') : t('Günlüğe kaydedildi', 'Saved to journal')); setDraft(null);
  };
  const PRIMARY = ['simpler', 'example', 'practice'];
  const ai = S().settings.ai;
  if (ready === false) return (
    <div className="col">
      <Note kind="warn">{t('AI henüz yapılandırılmadı veya model seçilmedi. Ayarlar → AI bölümünden sağlayıcı, anahtar ve modeli gir. AI olmadan tüm temel egzersizler çevrimdışı çalışır.', 'AI isn\'t configured or no model is selected. Add provider, key and model in Settings → AI. Without AI, all core exercises work offline.')}</Note>
      <div className="row"><Btn onClick={() => go('/settings?tab=ai')}>{t('AI ayarları', 'AI settings')}</Btn><Btn onClick={() => go('/critic')}>{t('İç eleştirmen (çevrimdışı)', 'Inner critic (offline)')}</Btn><Btn onClick={() => go('/sim')}>{t('Simülasyon (çevrimdışı)', 'Simulation (offline)')}</Btn></div>
    </div>
  );
  return (
    <div className="col">
      <div className="aihead small dim"><Sparkles size={14} aria-hidden /> {t('Mod', 'Mode')}: <strong>{AI_MODES[mode] ? t(AI_MODES[mode].tr, AI_MODES[mode].en) : mode}</strong> · {t('Sağlayıcı', 'Provider')}: <strong>{providerInfo(ai.provider).name}</strong>{ai.model ? ` (${ai.model})` : ''}</div>
      {draft && <div className="note" role="group" aria-label={t('Taslak', 'Draft')}>
        <strong className="small">{draft.kind === 'card' ? t('Kart taslağı — kaydetmeden önce düzenle', 'Flashcard draft — edit before saving') : t('Not taslağı — kaydetmeden önce düzenle', 'Note draft — edit before saving')}</strong>
        <input type="text" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} aria-label={t('Başlık / ön yüz', 'Title / front')} style={{ marginTop: 6 }} />
        <textarea rows={4} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} aria-label={t('İçerik / arka yüz', 'Body / back')} style={{ marginTop: 6 }} />
        <div className="row" style={{ marginTop: 6 }}><Btn size="sm" kind="pri" onClick={saveDraft}>{draft.kind === 'card' ? t('Kartı kaydet', 'Save card') : t('Notu kaydet', 'Save note')}</Btn><Btn size="sm" kind="ghost" onClick={() => setDraft(null)}>{t('Vazgeç', 'Discard')}</Btn></div>
      </div>}
      <div className="chat" style={{ maxHeight: compact ? 420 : 560, overflowY: 'auto' }}>
        {turns.length === 0 && <div className="msg system">{AI_MODES[mode] ? t(AI_MODES[mode].tr, AI_MODES[mode].en) : ''} — {t('Sana otomatik hak vermem; ama sert veya suçlayıcı da olmam. Teşhis koymam.', 'I won\'t automatically agree with you, nor be harsh. I don\'t diagnose.')}</div>}
        {turns.map((x, i) => (
          <div key={i} className={'msg ' + x.role} style={{ maxWidth: x.role === 'assistant' ? '100%' : undefined }}>
            {x.role === 'assistant' ? <MD text={x.text} /> : x.text}
            {x.role === 'assistant' && i === turns.length - 1 && !busy && (
              <div className="row" style={{ gap: 4, marginTop: 8 }}>{ACTIONS.filter((a) => PRIMARY.includes(a[0])).map((a) => <button key={a[0]} className="chip" onClick={() => action(a)}>{t(a[1], a[2])}</button>)}<button className="chip" aria-expanded={moreActs} onClick={() => setMoreActs(!moreActs)}>{t('Diğer', 'More')} ▾</button>
                {moreActs && ACTIONS.filter((a) => !PRIMARY.includes(a[0])).map((a) => <button key={a[0]} className="chip" onClick={() => { setMoreActs(false); action(a); }}>{t(a[1], a[2])}</button>)}</div>
            )}
          </div>
        ))}
        {busy && <div className="msg assistant"><MD text={live || '…'} /><div className="row" style={{ marginTop: 6 }}><Btn size="sm" kind="ghost" onClick={cancel}>{t('İsteği iptal et', 'Cancel request')}</Btn></div></div>}
        <div ref={endRef} />
      </div>
      <div className="row nowrap"><textarea rows={compact ? 2 : 3} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(text); } }} placeholder={t('Yaz… (Enter gönderir, Shift+Enter yeni satır)', 'Type… (Enter sends, Shift+Enter new line)')} /><div className="col" style={{ gap: 4 }}><MicButton onText={(v) => setText((text + ' ' + v).trim())} /><Btn kind="pri" onClick={() => send(text)} disabled={busy}><Send /></Btn></div></div>
      <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => setShowCtx(!showCtx)}><Eye />{t('AI\'a gönderilecek kişisel bağlamı göster', 'Show personal context sent to AI')}</button>
      {showCtx && <pre className="note small" style={{ whiteSpace: 'pre-wrap' }}>{buildContext().text || t('(Hiçbir kişisel bağlam gönderilmiyor.)', '(No personal context is sent.)')}</pre>}
    </div>
  );
}
