import { useState } from 'react';
import { RefreshCw, SkipForward, CheckCircle2, MessageSquareText } from 'lucide-react';
import { S, update, uid, useStore, type MissionLog } from '../core/store';
import { t, tx, fmtDate } from '../core/i18n';
import { parts, useRoute, go } from '../core/router';
import { MISSIONS, MISSION_CATS, mission as getMission, type Mission, type MissionCat } from '../content/missions';
import { missionOfDay } from '../engines/planner';
import { Btn, Card, Chip, Note, Slider, DraftArea, useDraft, crisisCheck, toast, SpeakBtn } from '../ui/kit';
import { setLast } from '../core/store';

export function MissionCard({ m, onAction, compact }: { m: Mission; onAction?: (a: 'skip' | 'replace' | 'complete' | 'reflect') => void; compact?: boolean }) {
  const [variant, setVariant] = useState<'easy' | 'normal' | 'hard'>('normal');
  return (
    <Card>
      <div className="row between top"><div><span className="dim small">{tx(MISSION_CATS[m.cat])}</span><h3>{tx(m.title)}</h3></div><SpeakBtn text={`${tx(m.title)}. ${tx(m.goal)}. ${tx(m.why)}`} /></div>
      <div className="row" style={{ marginBottom: 8 }}><Chip>{t('Süre', 'Time')} ≈ {m.minutes || 1} {t('dk', 'min')}</Chip><Chip>{t('Tahmini zorluk', 'Est. difficulty')} {m.difficulty}/10</Chip></div>
      <dl className="kv">
        <dt>{t('Amaç', 'Goal')}</dt><dd>{tx(m.goal)}</dd>
        <dt>{t('Neden', 'Why')}</dt><dd>{tx(m.why)}</dd>
        {!compact && m.openers.length > 0 && <><dt>{t('Örnek cümleler', 'Example lines')}</dt><dd>{m.openers.map((o, i) => <div key={i}>“{tx(o)}”</div>)}</dd></>}
        <dt>{t('Kişisel sınırlar', 'Boundaries')}</dt><dd>{tx(m.boundaries)}</dd>
      </dl>
      <div className="row" style={{ margin: '10px 0' }}>
        <Chip on={variant === 'easy'} onClick={() => setVariant('easy')}>{t('Daha kolay', 'Easier')}</Chip>
        <Chip on={variant === 'normal'} onClick={() => setVariant('normal')}>{t('Normal', 'Normal')}</Chip>
        <Chip on={variant === 'hard'} onClick={() => setVariant('hard')}>{t('Daha zor', 'Harder')}</Chip>
      </div>
      {variant !== 'normal' && <Note kind={variant === 'easy' ? 'teal' : 'violet'}>{tx(variant === 'easy' ? m.easier : m.harder)}</Note>}
      {onAction && <div className="row" style={{ marginTop: 12 }}>
        <Btn kind="pri" onClick={() => onAction('complete')}><CheckCircle2 />{t('Tamamladım', 'Complete')}</Btn>
        <Btn onClick={() => onAction('reflect')}><MessageSquareText />{t('Değerlendir', 'Reflect')}</Btn>
        <Btn onClick={() => onAction('replace')}><RefreshCw />{t('Değiştir', 'Replace')}</Btn>
        <Btn kind="ghost" onClick={() => onAction('skip')}><SkipForward />{t('Atla', 'Skip')}</Btn>
      </div>}
    </Card>
  );
}

/** Real-world learning loop after a mission: prediction vs what happened. */
export function MissionReflect({ m, onDone, status = 'done' }: { m: Mission; onDone?: (log: MissionLog) => void; status?: MissionLog['status'] }) {
  const [expected, setExpected] = useState<number | null>(50);
  const [actual, setActual] = useState<number | null>(null);
  const [predicted, setPredicted] = useDraft('mr-pred-' + m.id);
  const [happened, setHappened] = useDraft('mr-happ-' + m.id);
  const [learned, setLearned] = useDraft('mr-learn-' + m.id);
  const [nextTime, setNext] = useDraft('mr-next-' + m.id);
  const [acted, setActed] = useState<boolean | null>(null);
  const [result, setResult] = useState<'done' | 'partial' | 'skipped'>('done');
  const save = () => {
    if ([predicted, happened, learned, nextTime].some(crisisCheck)) return;
    const log: MissionLog = { id: uid(), ts: Date.now(), missionId: m.id, status: status === 'done' ? result : status, expected: expected ?? undefined, actual: actual ?? undefined, predicted, happened, learned, nextTime, actedDespite: acted ?? undefined };
    update((s) => {
      s.missions.push(log);
      for (const k of ['mr-pred-', 'mr-happ-', 'mr-learn-', 'mr-next-']) delete s.drafts[k + m.id];
    });
    toast(t('Kaydedildi — gerçek hayattan öğrenme kaydı eklendi.', 'Saved — a real-life learning record was added.'));
    onDone?.(log);
  };
  return (
    <Card>
      <h3>{t('Görev sonrası', 'After the mission')}</h3>
      {status === 'done' && <div className="seg" role="radiogroup" aria-label={t('Sonuç', 'Result')} style={{ marginBottom: 6 }}>{([['done', 'Tamamlandı', 'Done'], ['partial', 'Kısmen yapıldı', 'Partly done'], ['skipped', 'Bugün yapmadım', 'Didn\'t do it today']] as const).map(([k, a, b]) => <button key={k} role="radio" aria-checked={result === k} className={result === k ? 'on' : ''} onClick={() => setResult(k)}>{t(a, b)}</button>)}</div>}
      <label className="lbl">{t('Ne olacağını düşünüyordun?', 'What did you think would happen?')}</label>
      <DraftArea value={predicted} onChange={setPredicted} rows={2} />
      <label className="lbl">{t('Gerçekte ne gözlendi? (gözlemlenebilir olanı yaz)', 'What was actually observed? (write what was observable)')}</label>
      <DraftArea value={happened} onChange={setHappened} rows={2} />
      <Slider label={t('Beklediğin kaygı', 'Anxiety you expected')} value={expected} onChange={setExpected} />
      <Slider label={t('Gerçekte yaşadığın en yüksek kaygı', 'Peak anxiety you actually felt')} value={actual} onChange={setActual} />
      <label className="lbl">{t('Kaygı hissetsen bile hareket edebildin mi?', 'Could you act even though you felt anxious?')}</label>
      <div className="row"><Chip on={acted === true} onClick={() => setActed(true)}>{t('Evet', 'Yes')}</Chip><Chip on={acted === false} onClick={() => setActed(false)}>{t('Bu sefer olmadı', 'Not this time')}</Chip></div>
      <label className="lbl">{t('Bu deneyim sana ne öğretti?', 'What did this teach you?')}</label>
      <DraftArea value={learned} onChange={setLearned} rows={2} />
      <label className="lbl">{t('Bir sonraki sefer neyi farklı yapabilirsin?', 'What could you do differently next time?')}</label>
      <DraftArea value={nextTime} onChange={setNext} rows={2} />
      {acted && <Note kind="teal">{t('Kaygıya rağmen hareket ettin. Kaygının yüksek olması bunu başarısız yapmaz.', 'You acted despite anxiety. High anxiety doesn\'t make it a failure.')}</Note>}
      {acted === false && <Note kind="violet">{t('Sorun değil. İstersen görevi küçült, önceki bir adıma dön ya da bir gün ara ver.', 'That\'s okay. You can shrink the task, go back a step, or take a day off.')}</Note>}
      <div className="row" style={{ marginTop: 10 }}><Btn kind="pri" onClick={save}>{t('Görev kaydını kaydet', 'Save mission log')}</Btn></div>
    </Card>
  );
}

export default function Missions() {
  const s = useStore();
  const { params } = parts(useRoute());
  const [cat, setCat] = useState<MissionCat | 'all'>('all');
  const [reflecting, setReflecting] = useState<string | null>(null);
  const focusId = params.get('id');
  const focus = (focusId && getMission(focusId)) || missionOfDay(s);
  const act = (m: Mission, a: 'skip' | 'replace' | 'complete' | 'reflect') => {
    setLast('/missions?id=' + m.id, tx(m.title));
    if (a === 'complete' || a === 'reflect') { setReflecting(m.id); return; }
    update((st) => { st.missions.push({ id: uid(), ts: Date.now(), missionId: m.id, status: a === 'skip' ? 'skipped' : 'replaced' }); });
    if (a === 'replace') {
      const pool = MISSIONS.filter((x) => x.id !== m.id && Math.abs(x.difficulty - m.difficulty) <= 2);
      go('/missions?id=' + pool[Math.floor(Math.random() * pool.length)].id);
    } else toast(t('Atlandı. Suçluluk yok — istediğinde geri dönebilirsin.', 'Skipped. No guilt — come back anytime.'));
  };
  const history = [...s.missions].reverse().slice(0, 12);
  return (
    <div className="wrap">
      <h1>{t('Gerçek hayat görevleri', 'Real-world missions')}</h1>
      <p className="muted">{t('Uygulama içi ilerleme yeterli değil: asıl öğrenme gerçek hayatta olur. Her görev gönüllüdür.', 'In-app progress isn\'t enough — real learning happens in real life. Every mission is voluntary.')} <span className="dim">({MISSIONS.length} {t('görev; hedef 100+', 'missions; target 100+')})</span></p>
      <div className="grid two">
        <div className="col">
          <MissionCard m={focus} onAction={(a) => act(focus, a)} />
          {reflecting === focus.id && <MissionReflect m={focus} onDone={() => setReflecting(null)} />}
        </div>
        <div className="col">
          <Card>
            <h3>{t('Son kayıtlar', 'Recent records')}</h3>
            {history.length === 0 ? <p className="muted">{t('Henüz kayıt yok.', 'No records yet.')}</p> : (
              <table className="t"><tbody>{history.map((h) => { const m = getMission(h.missionId); return <tr key={h.id}><td>{fmtDate(h.ts)}</td><td>{m ? tx(m.title) : h.missionId}</td><td>{h.status === 'done' ? (h.actedDespite ? t('✓ kaygıya rağmen', '✓ despite anxiety') : '✓') : h.status === 'partial' ? t('kısmen yapıldı', 'partly done') : h.status === 'skipped' ? t('bugün yapılmadı', 'not done today') : t('değiştirildi', 'replaced')}</td><td className="dim">{h.expected != null && h.actual != null ? `${h.expected}→${h.actual}` : ''}</td></tr>; })}</tbody></table>
            )}
          </Card>
          <Card><h3>{t('Etkinlik keşfi (isteğe bağlı)', 'Event discovery (optional)')}</h3><p className="muted small">{t('İstanbul\'daki gerçek etkinlikleri web üzerinden aramak için Araştırma ekranını kullan. Yalnızca tarih ve bağlantısıyla doğrulanabilen sonuçlar gösterilir; rezervasyon yapılmaz.', 'Use the Research screen to search real Istanbul events on the web. Only results with dates and links are shown; nothing is booked.')}</p><Btn size="sm" onClick={() => go('/research?events=1')}>{t('Araştırmaya git', 'Open research')}</Btn></Card>
        </div>
      </div>
      <div className="sp2" />
      <div className="row" style={{ marginBottom: 10 }}><Chip on={cat === 'all'} onClick={() => setCat('all')}>{t('Tümü', 'All')}</Chip>{(Object.keys(MISSION_CATS) as MissionCat[]).map((c) => <Chip key={c} on={cat === c} onClick={() => setCat(c)}>{tx(MISSION_CATS[c])}</Chip>)}</div>
      <div className="grid">
        {MISSIONS.filter((m) => cat === 'all' || m.cat === cat).sort((a, b) => a.difficulty - b.difficulty).map((m) => (
          <Card key={m.id} onClick={() => { go('/missions?id=' + m.id); document.querySelector('.content')?.scrollTo({ top: 0 }); }}>
            <div className="row between"><strong>{tx(m.title)}</strong><span className="badge">{m.difficulty}/10</span></div>
            <span className="dim small">{tx(MISSION_CATS[m.cat])} · {m.minutes || 1} {t('dk', 'min')}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
