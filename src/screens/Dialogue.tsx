import { useEffect, useState } from 'react';
import { Pause, Scissors, Shuffle, BookOpen, Undo2, Save, RotateCcw, Square, Sparkles } from 'lucide-react';
import { S, update, uid, useStore, setLast, type ChatTurn } from '../core/store';
import { t, tx } from '../core/i18n';
import { go } from '../core/router';
import { DIALOGUE_SCENARIOS } from '../content/misc';
import { ask, aiReady, extractJSON, AIError } from '../core/ai';
import { Btn, Card, Chip, Note, Slider, Modal, MicButton, crisisCheck, openCrisis, toast } from '../ui/kit';

type Voice = 'critic' | 'observer' | 'compassion';
const VOICE_NAME: Record<Voice, [string, string]> = { critic: ['İç Eleştirmen', 'The Inner Critic'], observer: ['Rasyonel Gözlemci', 'The Rational Observer'], compassion: ['Şefkatli Ben', 'The Compassionate Self'] };
const soften = (s: string, intensity: number) => (intensity < 35 ? t('Belki de… ', 'Maybe… ') + s.charAt(0).toLowerCase() + s.slice(1) : s);

export default function Dialogue() {
  useStore();
  const [scen, setScen] = useState(DIALOGUE_SCENARIOS[0].id);
  const [intensity, setIntensity] = useState<number | null>(S().settings.criticIntensity);
  const sc = DIALOGUE_SCENARIOS.find((d) => d.id === scen)!;
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [idx, setIdx] = useState(0);
  const [target, setTarget] = useState<Voice>('critic');
  const [text, setText] = useState('');
  const [aiOk, setAiOk] = useState(false);
  const [useAI, setUseAI] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reflect, setReflect] = useState(false);
  const [explain, setExplain] = useState(false);
  const [stopped, setStopped] = useState(false);
  useEffect(() => { void aiReady().then(setAiOk); }, []);
  const start = () => {
    const i = intensity ?? 30;
    setTurns([
      { role: 'critic', text: soften(tx(sc.critic[0]), i), ts: Date.now() },
      { role: 'observer', text: tx(sc.observer[0]), ts: Date.now() },
      { role: 'compassion', text: tx(sc.compassion[0]), ts: Date.now() },
    ]);
    setIdx(1); setStopped(false);
    setLast('/dialogue', t('İç diyalog: ', 'Inner dialogue: ') + tx(sc.title));
    update((s) => { s.settings.criticIntensity = i; });
  };
  const send = async () => {
    const m = text.trim();
    if (!m || stopped) return;
    if (crisisCheck(m)) return;
    const tt: ChatTurn[] = [...turns, { role: 'user', text: m, ts: Date.now(), meta: { to: target } }];
    setTurns(tt); setText('');
    const i = intensity ?? 30;
    let next: ChatTurn[] = [];
    if (useAI) {
      setBusy(true);
      try {
        const r = await ask({ mode: 'compassion', purpose: 'inner-dialogue', useContext: false, maxTokens: 400, messages: [{ role: 'user', content: `Scenario: ${sc.title.en}. Transcript:\n${tt.map((x) => `${x.role}: ${x.text}`).join('\n')}\n\nContinue the training dialogue. The user just replied to the ${target}. Respond with JSON {"critic": "...", "observer": "...", "compassion": "..."} (each ≤ 30 words). The critic is a training metaphor at intensity ${i}/100: never insulting, humiliating, slurs or self-harm content; at low intensity it is mild. The observer separates facts/assumptions/unknowns. The compassionate self is kind and realistic, not falsely positive. Language: ${S().settings.lang === 'tr' ? 'Turkish' : 'English'}.` }] });
        const j = extractJSON<Record<Voice, string>>(r.text);
        if (j) next = (['critic', 'observer', 'compassion'] as Voice[]).filter((v) => j[v]).map((v) => ({ role: v, text: j[v], ts: Date.now() }));
      } catch (e) { if (e instanceof AIError && e.kind === 'crisis') { openCrisis(); setBusy(false); return; } toast(t('AI yanıt vermedi; hazır diyalogla devam ediliyor.', 'AI didn\'t respond; continuing with scripted dialogue.')); }
      setBusy(false);
    }
    if (!next.length) {
      const c = sc.critic[idx % sc.critic.length], o = sc.observer[idx % sc.observer.length], p = sc.compassion[idx % sc.compassion.length];
      next = target === 'critic' ? [{ role: 'observer', text: tx(o), ts: Date.now() }, { role: 'compassion', text: tx(p), ts: Date.now() }]
        : [{ role: 'critic', text: soften(tx(c), i), ts: Date.now() }, { role: 'observer', text: tx(o), ts: Date.now() }, { role: 'compassion', text: tx(p), ts: Date.now() }];
      setIdx(idx + 1);
    }
    setTurns([...tt, ...next]);
  };
  const save = () => {
    update((s) => {
      s.dialogues.push({ id: uid(), ts: Date.now(), scenario: scen, intensity: intensity ?? 30, turns });
      s.notes.push({ id: uid(), ts: Date.now(), updated: Date.now(), title: t('İç diyalog: ', 'Inner dialogue: ') + tx(sc.title), body: turns.map((x) => `**${x.role === 'user' ? t('Ben', 'Me') : t(...VOICE_NAME[x.role as Voice])}:** ${x.text}`).join('\n\n'), folder: t('Diyaloglar', 'Dialogues'), tags: ['dialogue'] });
    });
    toast(t('Notlara kaydedildi', 'Saved to notes'));
  };
  const lastCritic = [...turns].reverse().find((x) => x.role === 'critic');
  return (
    <div className="wrap">
      <h1>{t('İç Diyalog Simülatörü', 'Inner Dialogue Simulator')}</h1>
      <p className="muted">{t('Üç perspektif, psikolojik parçaları temsil eden bir eğitim metaforudur — ayrı kişilikler değil. Yoğunluğu sen belirlersin ve istediğin an durdurabilirsin.', 'The three perspectives are a training metaphor for parts of the mind — not separate personalities. You set the intensity and can stop anytime.')}</p>
      <Card>
        <div className="row">{DIALOGUE_SCENARIOS.map((d) => <Chip key={d.id} on={scen === d.id} onClick={() => { setScen(d.id); setTurns([]); }}>{tx(d.title)}</Chip>)}</div>
        <Slider label={t('İç eleştirmen yoğunluğu', 'Inner critic intensity')} value={intensity} onChange={setIntensity} skippable={false} lowLabel={t('yumuşak', 'mild')} highLabel={t('daha doğrudan (asla aşağılayıcı değil)', 'more direct (never insulting)')} />
        <div className="row">{!turns.length && <Btn kind="pri" onClick={start}>{t('Başlat', 'Start')}</Btn>}{aiOk && <label className="row small"><input type="checkbox" checked={useAI} onChange={(e) => setUseAI(e.target.checked)} /> <Sparkles size={14} /> {t('AI devam ettirsin', 'Let AI continue')}</label>}</div>
      </Card>
      {turns.length > 0 && (
        <div className="grid two" style={{ marginTop: 12, alignItems: 'start' }}>
          <Card>
            <div className="chat">
              {turns.map((x, i) => <div key={i} className={'msg ' + x.role}><div className="who">{x.role === 'user' ? t('Sen', 'You') + (x.meta?.to ? ' → ' + t(...VOICE_NAME[x.meta.to as Voice]) : '') : t(...VOICE_NAME[x.role as Voice])}</div>{x.text}</div>)}
              {busy && <div className="msg system">…</div>}
              {stopped && <div className="msg system">{t('Durduruldu. Bu iyi bir seçimdi; istediğinde devam edebilirsin.', 'Stopped. That was a fine choice; continue whenever you like.')}</div>}
            </div>
            {!stopped && <>
              <div className="row" style={{ marginTop: 10 }}>{(Object.keys(VOICE_NAME) as Voice[]).map((v) => <Chip key={v} on={target === v} onClick={() => setTarget(v)}>{t('Cevap ver: ', 'Reply to: ') + t(...VOICE_NAME[v])}</Chip>)}</div>
              <div className="row nowrap" style={{ marginTop: 6 }}><input type="text" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder={t('Cevabın…', 'Your reply…')} /><MicButton onText={(v) => setText(v)} /><Btn kind="pri" onClick={send} disabled={busy}>{t('Gönder', 'Send')}</Btn></div>
            </>}
          </Card>
          <Card>
            <h3>{t('Araçlar', 'Tools')}</h3>
            <div className="col" style={{ gap: 6 }}>
              <Btn onClick={() => setReflect(true)}><Pause />{t('Dur ve düşün', 'Pause and reflect')}</Btn>
              <Btn onClick={() => { if (lastCritic) update((s) => { s.drafts['critic-text'] = lastCritic.text; }); go('/critic'); }}><Scissors />{t('Bu düşünceyi incele', 'Dissect this thought')}</Btn>
              <Btn onClick={() => setTurns([...turns, { role: 'observer', text: tx(sc.observer[(idx + 1) % sc.observer.length]), ts: Date.now() }])}><Shuffle />{t('Alternatif yorumu göster', 'Show alternative interpretation')}</Btn>
              <Btn onClick={() => setExplain(true)}><BookOpen />{t('Psikolojiyi açıkla', 'Explain the psychology')}</Btn>
              <Btn onClick={() => { const i = turns.map((x) => x.role).lastIndexOf('user'); if (i >= 0) { setText(turns[i].text); setTurns(turns.slice(0, i)); } }}><Undo2 />{t('Farklı bir cevap dene', 'Try a different response')}</Btn>
              <Btn onClick={save}><Save />{t('Notlara kaydet', 'Save to personal notes')}</Btn>
              <Btn onClick={start}><RotateCcw />{t('Tekrar pratik yap', 'Practice again')}</Btn>
              <Btn kind="danger" onClick={() => setStopped(true)}><Square />{t('Şimdi durdur', 'Stop now')}</Btn>
            </div>
          </Card>
        </div>
      )}
      <Modal open={reflect} onClose={() => setReflect(false)} title={t('Dur ve düşün', 'Pause and reflect')}>
        <p>{t('Şu an bedeninde ne fark ediyorsun? Hangi ses en yüksek? Hangi sese daha çok inanmak isterdin, ve neden?', 'What do you notice in your body now? Which voice is loudest? Which would you like to believe more — and why?')}</p>
        <p className="dim">{t('Cevap yazmak zorunda değilsin; sadece birkaç nefes boyunca fark et.', 'No need to write — just notice for a few breaths.')}</p>
      </Modal>
      <Modal open={explain} onClose={() => setExplain(false)} title={t('Bu egzersizin psikolojisi', 'The psychology of this exercise')}>
        <p>{t('İç eleştirmen sert öz konuşmayı, Rasyonel Gözlemci bilişsel yeniden yapılandırmayı (gerçek, varsayım, bilinmeyen ayrımı) ve Şefkatli Ben öz şefkati (Neff, 2003) temsil eder. Bu sesler arasında bilinçli olarak geçiş yapmak, düşüncelerle aranda mesafe kurmayı (ACT\'de ayrışma) çalıştırır.', 'The Inner Critic represents harsh self-talk, the Rational Observer cognitive restructuring (facts vs assumptions vs unknowns), and the Compassionate Self self-compassion (Neff, 2003). Deliberately moving between them practises distance from thoughts (defusion in ACT).')}</p>
        <Note kind="violet">{t('Kanıt notu: Bu üç-ses formatı bir eğitim metaforudur; doğrudan klinik deneylerle test edilmiş bir protokol değildir. Dayandığı teknikler (bilişsel yeniden yapılandırma, öz şefkat, ayrışma) ayrı ayrı araştırılmıştır.', 'Evidence note: this three-voice format is a training metaphor, not a protocol tested directly in clinical trials. The techniques it draws on (cognitive restructuring, self-compassion, defusion) have been studied separately.')}</Note>
      </Modal>
    </div>
  );
}
