import { useEffect, useMemo, useRef, useState } from 'react';
import { Send, Play, RotateCcw, Sparkles, Eye, Lightbulb } from 'lucide-react';
import { S, update, uid, useStore, setLast, type ChatTurn, type SimSession } from '../core/store';
import { t, tx } from '../core/i18n';
import { parts, useRoute } from '../core/router';
import { ENVS, PERSONAS, env as getEnv, persona as getPersona, type Env, type Persona } from '../content/social';
import { initNpc, npcRespond, transcriptStats, describeTurn, type NpcState } from '../engines/npc';
import { ask, aiReady, extractJSON, AIError } from '../core/ai';
import { speak } from '../core/platform';
import { hash, rng, pick } from '../engines/rng';
import { Btn, Card, Chip, Note, Slider, DraftArea, useDraft, MicButton, crisisCheck, openCrisis, toast, Timer } from '../ui/kit';

export type SimMode = 'free' | 'guided' | 'mc' | 'slow';

/** Original, abstract fictional avatar. Expression is illustrative only — never evidence of feelings or interest. */
export function Avatar({ seed, tier }: { seed: string; tier: 'high' | 'mid' | 'low' }) {
  const r = rng(hash(seed));
  const hues = [18, 28, 35, 200, 260, 330];
  const skin = `hsl(${pick([22, 26, 30, 34], r)} ${30 + r() * 25}% ${38 + r() * 30}%)`;
  const hair = `hsl(${pick(hues, r)} ${20 + r() * 30}% ${12 + r() * 25}%)`;
  const mouth = tier === 'high' ? 'M44 70 Q60 80 76 70' : tier === 'mid' ? 'M46 72 Q60 74 74 72' : 'M47 74 L73 74';
  const long = r() > 0.5;
  return (
    <svg viewBox="0 0 120 120" width="96" height="96" aria-hidden>
      <circle cx="60" cy="60" r="58" fill="var(--p3)" />
      {long && <rect x="26" y="40" width="68" height="62" rx="26" fill={hair} />}
      <ellipse cx="60" cy="58" rx="28" ry="32" fill={skin} />
      <path d={`M32 52 Q60 ${14 + r() * 10} 88 52 Q84 30 60 26 Q36 30 32 52`} fill={hair} />
      <circle cx="49" cy="58" r="3" fill="#1a1a1a" /><circle cx="71" cy="58" r="3" fill="#1a1a1a" />
      <path d={mouth} stroke="#3a2420" strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="30" y="92" width="60" height="28" rx="14" fill={`hsl(${pick(hues, r)} 25% 35%)`} />
    </svg>
  );
}

export function SceneBg({ e }: { e: Env }) {
  const tint = { cafe: 'var(--warn)', quiet: 'var(--acc)', crowd: 'var(--violet)', outdoor: 'var(--teal)', formal: 'var(--tx3)' }[e.ambient];
  return (
    <svg viewBox="0 0 600 120" preserveAspectRatio="xMidYMid slice" style={{ display: 'block', width: '100%', height: 90 }} aria-hidden>
      <rect width="600" height="120" fill="var(--p2)" />
      {Array.from({ length: 9 }).map((_, i) => <rect key={i} x={i * 70 + 10} y={30 + (i % 3) * 8} width="46" height={70 - (i % 3) * 8} rx="6" fill={tint} opacity={0.08 + (i % 4) * 0.03} />)}
      <rect y="100" width="600" height="20" fill={tint} opacity=".12" />
    </svg>
  );
}

const MC_GENERIC: [string, string][] = [['Burada neyi en çok seviyorsunuz?', 'What do you like most here?'], ['Ben de ilk kez geliyorum aslında.', 'It\'s actually my first time too.'], ['Evet.', 'Yes.'], ['Sizinle tanışmak güzeldi, iyi günler!', 'Nice to meet you, have a good day!']];

export function SimChat({ envId, personaId, mode, onEnd, lab, intro }: { envId: string; personaId: string; mode: SimMode; onEnd?: (s: SimSession) => void; lab?: SimSession['lab']; intro?: string }) {
  const lang = S().settings.lang;
  const e = getEnv(envId);
  const p = getPersona(personaId);
  const [sid] = useState(uid());
  const [npc, setNpc] = useState<NpcState>(() => initNpc(p, sid));
  const [turns, setTurns] = useState<ChatTurn[]>([{ role: 'system', text: intro || tx(e.scene), ts: Date.now() }]);
  const [text, setText, clearText] = useDraft('sim-' + sid);
  const [useAI, setUseAI] = useState(false);
  const [aiOk, setAiOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [voice, setVoice] = useState(false);
  const [timed, setTimed] = useState(S().settings.timedResponses);
  const [tier, setTier] = useState<'high' | 'mid' | 'low'>('mid');
  const [ended, setEnded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { void aiReady().then(setAiOk); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'nearest' }); }, [turns.length]);

  const finish = (tt: ChatTurn[]) => {
    setEnded(true);
    const sess: SimSession = { id: sid, ts: Date.now(), env: envId, persona: personaId, mode, turns: tt, ended: true, ai: useAI, lab };
    update((s) => { s.sims = [...s.sims.filter((x) => x.id !== sid), sess]; });
    onEnd?.(sess);
  };
  const send = async (msg: string) => {
    const m = msg.trim();
    if (!m || ended || busy) return;
    if (crisisCheck(m)) return;
    const userTurn: ChatTurn = { role: 'user', text: m, ts: Date.now() };
    const local = npcRespond(m, npc, p, e, lang);
    userTurn.meta = { intent: local.reply.intent };
    const tt = [...turns, userTurn];
    setTurns(tt);
    clearText();
    let reply = local.reply.text, end = local.reply.ended, rtier = local.reply.tier, source: 'local' | 'ai' = 'local';
    if (useAI) {
      setBusy(true);
      try {
        const hist = tt.filter((x) => x.role === 'user' || x.role === 'npc').map((x) => ({ role: x.role === 'user' ? 'user' as const : 'assistant' as const, content: x.text }));
        const res = await ask({
          mode: 'roleplay', purpose: 'social-simulation', useContext: false, messages: hist, maxTokens: 300,
          extraSystem: `Setting: ${e.scene.en}. You are a fictional ${p.name.en.toLowerCase()} person: ${p.desc.en}. Today: ${npc.offDay ? 'you are short on time and not up for chatting' : 'an ordinary day'}. ` +
            `Your interest is NOT tied only to the user's performance; you may be busy, neutral or uninterested. If the user persists after you said no, end politely and firmly. Never be cruel. ` +
            `Reply in ${lang === 'tr' ? 'Turkish' : 'English'} ONLY as JSON: {"reply": "<= 35 words, natural speech", "observable": "one short sentence describing ONLY observable behaviour, no feelings", "ended": false, "warmth": "high|mid|low"}`,
        });
        const j = extractJSON<{ reply: string; observable: string; ended: boolean; warmth: string }>(res.text);
        if (j?.reply) { reply = j.reply; source = 'ai'; end = !!j.ended || local.reply.ended; rtier = (['high', 'mid', 'low'].includes(j.warmth) ? j.warmth : 'mid') as any; }
      } catch (err) {
        if (err instanceof AIError && err.kind === 'crisis') { openCrisis(); setBusy(false); return; }
        toast(t('AI yanıt vermedi; yerel karakter motoru devam ediyor.', 'AI didn\'t respond; continuing with the offline character engine.'));
      }
      setBusy(false);
    }
    setNpc(local.state);
    setTier(rtier);
    // One turn object = one id, one text, one source and the observation of THAT text (never carried over from another turn).
    const reason = source === 'local' ? local.reply.reason : end ? (local.reply.reason ?? 'natural') : undefined;
    const npcTurn: ChatTurn = { role: 'npc', text: reply, ts: Date.now(), meta: { turnId: uid(), source, observable: describeTurn(reply, reason, lang), reason } };
    const t2 = [...tt, npcTurn];
    if (end) t2.push({ role: 'system', text: t('Sohbet sona erdi.', 'The conversation ended.') + (local.reply.reason === 'boundary' ? ' ' + t('Karşındaki kişi bir sınır koydu; bunu kabul etmek doğru davranıştı.', 'They set a boundary; accepting it is the right move.') : ''), ts: Date.now() });
    setTurns(t2);
    if (voice && reply) void speak(reply.replace(/\(.*?\)/g, ''));
    if (end) finish(t2);
  };

  const mcOptions = useMemo(() => {
    const r = rng(hash(sid + turns.length));
    const opener = pick(e.openers, r);
    const g = MC_GENERIC.map(([a, b]) => ({ tr: a, en: b }));
    return turns.length <= 1 ? [opener, g[1], g[2]] : [g[0], g[1], pick(e.openers, r), g[3]];
  }, [turns.length]);
  const lastNpc = [...turns].reverse().find((x) => x.role === 'npc');
  const hint = mode === 'guided' || mode === 'slow' ? (
    !lastNpc ? t('İpucu: Ortamla ilgili sade bir gözlem veya açık uçlu bir soruyla başla.', 'Hint: start with a plain observation about the setting or an open question.')
      : tier === 'high' ? t('İpucu: Sorusuna cevap ver ve anlattığı bir ayrıntıyı takip et.', 'Hint: answer their question and follow a detail they mentioned.')
      : tier === 'mid' ? t('İpucu: Kısa cevaplar "şu an değil" anlamına gelebilir; bir açık soru dene ya da nazikçe kapat.', 'Hint: short answers may mean "not now"; try one open question or close kindly.')
      : t('İpucu: Kibarca bitirmek burada iyi bir seçim. Bu senin değerini belirlemez.', 'Hint: closing kindly is a good choice here. It doesn\'t define your worth.')
  ) : null;

  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <SceneBg e={e} />
      <div style={{ padding: 14 }}>
        <div className="row between top">
          <div className="row"><Avatar seed={sid + p.id} tier={tier} /><div><strong>{tx(e.name)}</strong><div className="dim small">{mode === 'free' ? t('Rehbersiz: karakterin kişiliği sonunda açıklanır.', 'Unguided: the character\'s personality is revealed at the end.') : tx(p.name) + ' — ' + tx(p.desc)}</div></div></div>
          <div className="row small" style={{ gap: 6 }}>
            {aiOk && <label className="row"><input type="checkbox" checked={useAI} onChange={(x) => setUseAI(x.target.checked)} disabled={turns.length > 1} /> <Sparkles size={14} /> AI</label>}
            <label className="row"><input type="checkbox" checked={voice} onChange={(x) => setVoice(x.target.checked)} /> {t('Ses', 'Voice')}</label>
            <label className="row"><input type="checkbox" checked={timed} onChange={(x) => setTimed(x.target.checked)} /> {t('Süreli', 'Timed')}</label>
          </div>
        </div>
        <p className="dim small">{t('Yüz ifadesi yalnızca görsel bir temsildir; gerçek hayatta yüz ifadelerinden kesin duygu veya romantik ilgi çıkarılamaz.', 'The facial expression is only illustrative; in real life you can\'t infer feelings or romantic interest with certainty from faces.')}</p>
        <div className="chat" style={{ maxHeight: 420, overflowY: 'auto', padding: '6px 2px' }}>
          {turns.map((x, i) => (
            <div key={i} className={'msg ' + x.role}>
              {x.role === 'npc' && <div className="who">{tx(e.name)}</div>}
              {x.text}
              {x.role === 'npc' && (mode !== 'free' || ended) && x.meta?.observable ? <div className="obs"><Eye size={12} /> {t('Gözlemlenebilir:', 'Observable:')} {String(x.meta.observable)}</div> : null}
            </div>
          ))}
          {busy && <div className="msg system">…</div>}
          <div ref={endRef} />
        </div>
        {hint && !ended && <Note kind="teal"><Lightbulb size={14} /> {hint}</Note>}
        {!ended && (
          <div className="col" style={{ marginTop: 10 }}>
            {mode === 'mc' && <div className="row">{mcOptions.map((o, i) => <Btn key={i} size="sm" onClick={() => send(tx(o))}>{tx(o)}</Btn>)}</div>}
            {mode === 'slow' && <span className="dim small">{t('Yavaş pratik: Cevap vermeden önce bir nefes al ve karşındakinin söylediğini kendi kelimelerinle düşün.', 'Slow practice: take a breath and restate what they said in your mind before replying.')}</span>}
            <div className="row nowrap">
              <input type="text" value={text} onChange={(x) => setText(x.target.value)} onKeyDown={(x) => x.key === 'Enter' && send(text)} placeholder={t('Ne söylerdin?', 'What would you say?')} aria-label={t('Mesaj', 'Message')} />
              <MicButton onText={(v) => { setText(v); if (S().settings.voice.handsFree) void send(v); }} />
              <Btn kind="pri" onClick={() => send(text)} disabled={busy}><Send /></Btn>
            </div>
            {timed && <span className="dim small">{t('İsteğe bağlı süre:', 'Optional timer:')} <Timer key={turns.length} seconds={25} /> — {t('süre dolsa da ceza yok.', 'no penalty when it runs out.')}</span>}
            <div className="row"><Btn size="sm" kind="ghost" onClick={() => { const tt = [...turns, { role: 'system' as const, text: t('Sohbeti sen bitirdin.', 'You ended the conversation.'), ts: Date.now() }]; setTurns(tt); finish(tt); }}>{t('Bitir ve analiz et', 'End and analyse')}</Btn></div>
          </div>
        )}
        {ended && <SimReplay turns={turns} persona={p} />}
      </div>
    </Card>
  );
}

export function SimReplay({ turns, persona }: { turns: ChatTurn[]; persona: Persona }) {
  const st = transcriptStats(turns);
  return (
    <div className="col" style={{ marginTop: 12 }}>
      <h3>{t('Tekrar ve analiz', 'Replay & analysis')}</h3>
      <dl className="kv">
        <dt>{t('Karakterin kişiliği', 'Character\'s personality')}</dt><dd>{tx(persona.name)} — {tx(persona.desc)}</dd>
        <dt>{t('Senin cümle sayın', 'Your turns')}</dt><dd>{st.userTurns}</dd>
        <dt>{t('Açık uçlu soru', 'Open questions')}</dt><dd>{st.openQuestions}</dd>
        <dt>{t('Kapalı soru', 'Closed questions')}</dt><dd>{st.closedQuestions}</dd>
        <dt>{t('Kendinden paylaşım', 'Self-disclosures')}</dt><dd>{st.disclosures}</dd>
        <dt>{t('Ortalama kelime', 'Avg words')}</dt><dd>{st.avgWords}</dd>
      </dl>
      {st.pushedAfterNo && <Note kind="bad">{t('Bir "hayır"dan sonra devam ettin. Gerçek hayatta bir "hayır" saygıyla kabul edilir; bu simülasyonda bunu tekrar çalışabilirsin.', 'You continued after a "no". In real life a "no" is accepted respectfully; you can practise this again here.')}</Note>}
      <Note kind="violet">{t('Bilinenler: karakterin söyledikleri ve gözlemlenebilir davranışı. Bilinmeyenler: aklından geçenler. Karakterin tepkisi senin performansının yanı sıra kişiliğine, gününe ve zamanına da bağlıydı.', 'Known: what they said and visible behaviour. Unknown: what was on their mind. Their reaction depended on personality, their day and time — not only on you.')}</Note>
      <span className="dim small">{t('Başarı ölçütü sonuç değil: değerlerine uygun, saygılı ve cesur davrandın mı?', 'The success criterion isn\'t the outcome: did you act respectfully and bravely, in line with your values?')}</span>
    </div>
  );
}

export default function Sim() {
  const s = useStore();
  const { params } = parts(useRoute());
  const [envId, setEnvId] = useState(params.get('env') || '');
  const [personaId, setPersonaId] = useState('random');
  const [mode, setMode] = useState<SimMode>((params.get('mode') as SimMode) || 'guided');
  const [run, setRun] = useState<{ env: string; persona: string; key: number } | null>(null);
  const [pre, setPre] = useState<number | null>(50);
  const [prediction, setPrediction] = useDraft('sim-pre');
  const [post, setPost] = useState<number | null>(null);
  const [learned, setLearned] = useDraft('sim-learned');
  const [doneSess, setDoneSess] = useState<SimSession | null>(null);
  const [filter, setFilter] = useState<'all' | 'ist'>('all');
  const start = () => {
    const e = envId || ENVS[Math.floor(Math.random() * ENVS.length)].id;
    const pid = personaId === 'random' ? PERSONAS[Math.floor(Math.random() * PERSONAS.length)].id : personaId;
    setRun({ env: e, persona: pid, key: Date.now() });
    setDoneSess(null);
    setLast('/sim?env=' + e, t('Sosyal simülasyon', 'Social simulation') + ' · ' + tx(getEnv(e).name));
  };
  const saveReflection = () => {
    if (!doneSess || crisisCheck(learned)) return;
    update((st) => { const x = st.sims.find((y) => y.id === doneSess.id); if (x) { x.pre = { anxiety: pre ?? undefined, prediction }; x.post = { anxiety: post ?? undefined, learned }; } delete st.drafts['sim-pre']; delete st.drafts['sim-learned']; });
    toast(t('Simülasyon değerlendirmesi kaydedildi', 'Simulation reflection saved'));
    setRun(null);
  };
  return (
    <div className="wrap">
      <h1>{t('Sosyal simülasyon motoru', 'Social simulation engine')}</h1>
      <p className="muted">{t('Karakterler verdiğin cevaba göre konuşur, ama herkes ilgilenmek zorunda değil. İyi davransan bile karşındaki konuşmak istemeyebilir — bu, öğrenmenin bir parçası.', 'Characters respond to what you say, but not everyone has to be interested. Even when you do well, they may not want to talk — that\'s part of the learning.')} <span className="dim">({ENVS.length} {t('ortam', 'settings')} × {PERSONAS.length} {t('kişilik; çevrimdışı motor + isteğe bağlı AI', 'personalities; offline engine + optional AI')})</span></p>
      {!run ? (
        <div className="grid two">
          <Card>
            <h3>{t('Ortam', 'Setting')}</h3>
            <div className="row" style={{ marginBottom: 8 }}><Chip on={filter === 'all'} onClick={() => setFilter('all')}>{t('Tümü', 'All')}</Chip><Chip on={filter === 'ist'} onClick={() => setFilter('ist')}>İstanbul</Chip><Chip on={!envId} onClick={() => setEnvId('')}>{t('Rastgele', 'Random')}</Chip></div>
            <div className="row" style={{ maxHeight: 220, overflowY: 'auto' }}>{ENVS.filter((x) => filter === 'all' || x.istanbul).map((x) => <Chip key={x.id} on={envId === x.id} onClick={() => setEnvId(x.id)}>{tx(x.name)}</Chip>)}</div>
            <h3 style={{ marginTop: 14 }}>{t('Karakter', 'Character')}</h3>
            <div className="row"><Chip on={personaId === 'random'} onClick={() => setPersonaId('random')}>{t('Rastgele (gerçekçi)', 'Random (realistic)')}</Chip>{PERSONAS.map((x) => <Chip key={x.id} on={personaId === x.id} onClick={() => setPersonaId(x.id)} title={tx(x.desc)}>{tx(x.name)}</Chip>)}</div>
            <h3 style={{ marginTop: 14 }}>{t('Etkileşim modu', 'Interaction mode')}</h3>
            <div className="row">{([['guided', 'Rehberli', 'Guided'], ['free', 'Rehbersiz', 'Unguided'], ['mc', 'Çoktan seçmeli', 'Multiple choice'], ['slow', 'Yavaş pratik', 'Slow practice']] as [SimMode, string, string][]).map(([m, a, b]) => <Chip key={m} on={mode === m} onClick={() => setMode(m)}>{t(a, b)}</Chip>)}</div>
            <p className="dim small">{t('Serbest yazı her modda açık. Sesli konuşma için mikrofon düğmesini ve "Ses" seçeneğini kullan.', 'Free text is open in every mode. For voice, use the mic button and the "Voice" option.')}</p>
          </Card>
          <Card>
            <h3>{t('Başlamadan önce', 'Before you start')}</h3>
            <Slider label={t('Beklenen kaygı', 'Expected anxiety')} value={pre} onChange={setPre} />
            <label className="lbl">{t('Ne olacağını tahmin ediyorsun?', 'What do you predict will happen?')}</label>
            <DraftArea value={prediction} onChange={setPrediction} rows={2} />
            <div className="row" style={{ marginTop: 10 }}><Btn kind="pri" onClick={start}><Play />{t('Simülasyonu başlat', 'Start simulation')}</Btn></div>
            <hr />
            <h4>{t('Son simülasyonlar', 'Recent simulations')}</h4>
            {s.sims.slice(-5).reverse().map((x) => <div key={x.id} className="dim small">{tx(getEnv(x.env).name)} · {tx(getPersona(x.persona).name)} · {x.turns.filter((y) => y.role === 'user').length} {t('cümle', 'turns')}</div>)}
          </Card>
        </div>
      ) : (
        <div className="grid two">
          <SimChat key={run.key} envId={run.env} personaId={run.persona} mode={mode} onEnd={setDoneSess} />
          <div className="col">
            {doneSess ? (
              <Card>
                <h3>{t('Simülasyon sonrası', 'After the simulation')}</h3>
                <Slider label={t('Şu anki kaygı', 'Anxiety now')} value={post} onChange={setPost} />
                {prediction && <p className="small"><span className="dim">{t('Tahminin:', 'Your prediction:')}</span> {prediction}</p>}
                <label className="lbl">{t('Ne öğrendin? (Karşı tarafın tepkisi hakkında kesin ne biliyoruz, ne bilmiyoruz?)', 'What did you learn? (What do we know for sure about their reaction, and what not?)')}</label>
                <DraftArea value={learned} onChange={setLearned} rows={3} />
                <div className="row" style={{ marginTop: 8 }}><Btn kind="pri" onClick={saveReflection}>{t('Kaydet', 'Save')}</Btn><Btn onClick={start}><RotateCcw />{t('Tekrar dene', 'Practice again')}</Btn></div>
              </Card>
            ) : <Card><h3>{t('Hatırlatma', 'Reminder')}</h3><p className="muted small">{t('Mükemmel cümle aramana gerek yok. Merak, dinlemek ve saygıyla kapanış yeterli. İstediğin an "Bitir" diyebilirsin.', 'No need for the perfect line. Curiosity, listening and a respectful close are enough. You can end anytime.')}</p><Btn kind="ghost" onClick={() => setRun(null)}>{t('Ayarlara dön', 'Back to setup')}</Btn></Card>}
          </div>
        </div>
      )}
    </div>
  );
}
