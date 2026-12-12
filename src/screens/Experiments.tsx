import { useEffect, useState } from 'react';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { update, uid, useStore, setLast, type Experiment } from '../core/store';
import { t, fmtDate } from '../core/i18n';
import { parts, useRoute } from '../core/router';
import { calibrate, MIN_N_FOR_SCORE } from '../engines/calibration';
import { ask, aiReady, AIError } from '../core/ai';
import { Formula } from '../ui/Formula';
import { Btn, Card, Chip, Note, Slider, DraftArea, Tabs, crisisCheck, openCrisis, toast, MD } from '../ui/kit';

const blank = (): Experiment => ({ id: uid(), ts: Date.now(), hypothesis: '', probability: 70, action: '', observable: '', unknown: '' });

export default function Experiments() {
  const s = useStore();
  const { params } = parts(useRoute());
  const [tab, setTab] = useState<'new' | 'open' | 'dash'>(params.get('new') ? 'new' : s.experiments.some((e) => !e.outcome) ? 'open' : 'new');
  return (
    <div className="wrap">
      <h1>{t('Davranışsal deneyler ve tahmin kalibrasyonu', 'Behavioural experiments & prediction calibration')}</h1>
      <p className="muted">{t('Bir trader\'ın tahminlerini sonuçlarla karşılaştırması gibi: korkudan gelen tahminleri gözlemlenebilir gerçeklerle karşılaştır. Amaç sosyal ilişkileri mekanikleştirmek değil; tahmin ile gözlemi ayırabilmek.', 'Like a trader comparing forecasts with outcomes: compare fear-driven predictions with observable facts. The aim isn\'t to mechanise relationships but to tell prediction from observation.')}</p>
      <Tabs tabs={[['new', t('Yeni deney', 'New experiment')], ['open', t('Açık deneyler', 'Open experiments') + ` (${s.experiments.filter((e) => !e.outcome).length})`], ['dash', t('Tahmin paneli', 'Prediction dashboard')]]} value={tab} onChange={setTab} />
      {tab === 'new' && <NewExperiment onSaved={() => setTab('open')} />}
      {tab === 'open' && <OpenList />}
      {tab === 'dash' && <Dashboard />}
    </div>
  );
}

function NewExperiment({ onSaved }: { onSaved: () => void }) {
  const [e, setE] = useState<Experiment>(blank);
  const [aiOk, setAiOk] = useState(false);
  const [ai, setAi] = useState('');
  useEffect(() => { void aiReady().then(setAiOk); }, []);
  const save = () => {
    if (!e.hypothesis.trim() || crisisCheck(e.hypothesis + e.action)) return;
    update((s) => { s.experiments.push({ ...e, ts: Date.now() }); });
    setLast('/experiments', t('Deney: ', 'Experiment: ') + e.hypothesis.slice(0, 40));
    toast(t('Deney kaydedildi. Gerçekleştirdikten sonra sonucunu gir.', 'Experiment saved. Enter the outcome after you run it.'));
    setE(blank()); onSaved();
  };
  const design = async () => {
    try { setAi(''); const r = await ask({ mode: 'experiment', purpose: 'experiment-design', messages: [{ role: 'user', content: `Help me design a behavioural experiment for this fear: "${e.hypothesis || 'talking to a stranger means they will find me weird'}".` }], onDelta: setAi }); setAi(r.text); }
    catch (err: any) { if (err instanceof AIError && err.kind === 'crisis') openCrisis(); else setAi('⚠ ' + err.message); }
  };
  return (
    <div className="grid two" style={{ alignItems: 'start' }}>
      <Card>
        <label className="lbl">{t('Hipotez (korku temelli tahmin)', 'Hypothesis (fear-based prediction)')}</label>
        <DraftArea value={e.hypothesis} onChange={(v) => setE({ ...e, hypothesis: v })} rows={2} placeholder={t('"Bir yabancıyla konuşursam beni garip bulacak."', '"If I talk to a stranger, they\'ll find me weird."')} />
        <Slider label={t('Öznel olasılık (%)', 'Subjective probability (%)')} value={e.probability} onChange={(v) => setE({ ...e, probability: v ?? 50 })} skippable={false} />
        <Slider label={t('Tahmine güvenin (önce)', 'Confidence in the prediction (before)')} value={e.confidenceBefore ?? null} onChange={(v) => setE({ ...e, confidenceBefore: v ?? undefined })} />
        <label className="lbl">{t('Planlanan eylem', 'Planned action')}</label>
        <input type="text" value={e.action} onChange={(x) => setE({ ...e, action: x.target.value })} placeholder={t('Uygun bir ortamda kısa bir sohbet başlatmak', 'Start a short chat in a suitable setting')} />
        <label className="lbl">{t('Gözlemlenebilir sonuç (neyi ölçeceksin?)', 'Observable outcome (what will you measure?)')}</label>
        <input type="text" value={e.observable} onChange={(x) => setE({ ...e, observable: x.target.value })} placeholder={t('Cevap verip vermemesi, sohbetin süresi, açıkça ifade ettiği tepki', 'Whether they reply, how long it lasts, what they explicitly say')} />
        <label className="lbl">{t('Bilinmeyen bilgi', 'Unknown information')}</label>
        <input type="text" value={e.unknown} onChange={(x) => setE({ ...e, unknown: x.target.value })} placeholder={t('Karşıdaki kişinin zihninden geçenler', 'What goes on in their mind')} />
        <div className="row" style={{ marginTop: 10 }}><Btn kind="pri" onClick={save}><Plus />{t('Deneyi kaydet', 'Save experiment')}</Btn>{aiOk && <Btn onClick={design}><Sparkles />{t('AI ile tasarla', 'Design with AI')}</Btn>}</div>
      </Card>
      <div className="col">
        {ai && <Card><MD text={ai} /></Card>}
        <Note kind="warn">{t('Ölçülemeyen sosyal düşünceler gerçekleşmiş olay sayılmaz. Örneğin birinin gülümsememesi, seni sevmediğinin kanıtı değildir. Sonuç belirsizse "belirsiz" olarak işaretle; bu kayıtlar skora katılmaz.', 'Unmeasurable social thoughts don\'t count as occurred events. Someone not smiling is not proof they dislike you. If the outcome is unclear, mark it "unclear"; those don\'t enter the score.')}</Note>
      </div>
    </div>
  );
}

function OpenList() {
  const s = useStore();
  const [sel, setSel] = useState<string | null>(null);
  const list = [...s.experiments].reverse();
  if (!list.length) return <p className="muted">{t('Henüz deney yok.', 'No experiments yet.')}</p>;
  return (
    <div className="col">
      {list.map((e) => (
        <Card key={e.id}>
          <div className="row between top"><div><strong>“{e.hypothesis}”</strong><div className="dim small">{fmtDate(e.ts)} · p={e.probability}% · {e.outcome ? (e.outcome === 'occurred' ? t('gerçekleşti', 'occurred') : e.outcome === 'not' ? t('gerçekleşmedi', 'did not occur') : t('belirsiz', 'unclear')) : t('bekliyor', 'pending')}</div></div>
            <div className="row" style={{ gap: 2 }}><Btn size="sm" onClick={() => setSel(sel === e.id ? null : e.id)}>{e.outcome ? t('Düzenle', 'Edit') : t('Sonucu gir', 'Enter outcome')}</Btn><button className="iconbtn" onClick={() => window.confirm(t('Silinsin mi?', 'Delete?')) && update((st) => { st.experiments = st.experiments.filter((x) => x.id !== e.id); })}><Trash2 size={16} /></button></div></div>
          {sel === e.id && <Outcome e={e} onDone={() => setSel(null)} />}
          {e.lessons && sel !== e.id && <p className="small"><span className="dim">{t('Öğrendiğim:', 'Learned:')}</span> {e.lessons}</p>}
        </Card>
      ))}
    </div>
  );
}

function Outcome({ e, onDone }: { e: Experiment; onDone: () => void }) {
  const [x, setX] = useState<Experiment>(e);
  return (
    <div className="col" style={{ marginTop: 10 }}>
      <p className="dim small">{t('Planlanan eylem:', 'Planned action:')} {e.action} · {t('Ölçüt:', 'Measure:')} {e.observable}</p>
      <label className="lbl">{t('Gözlemlenen sonuç', 'Observed outcome')}</label>
      <DraftArea value={x.observed || ''} onChange={(v) => setX({ ...x, observed: v })} rows={2} />
      <label className="lbl">{t('Korkulan sonuç gözlemlenebilir biçimde gerçekleşti mi?', 'Did the feared outcome observably occur?')}</label>
      <div className="row"><Chip on={x.outcome === 'occurred'} onClick={() => setX({ ...x, outcome: 'occurred' })}>{t('Evet', 'Yes')}</Chip><Chip on={x.outcome === 'not'} onClick={() => setX({ ...x, outcome: 'not' })}>{t('Hayır', 'No')}</Chip><Chip on={x.outcome === 'unclear'} onClick={() => setX({ ...x, outcome: 'unclear' })}>{t('Belirsiz / ölçülemedi', 'Unclear / not measurable')}</Chip></div>
      <label className="lbl">{t('Sonucun niteliği', 'Nature of the outcome')}</label>
      <div className="row">{(['negative', 'neutral', 'positive', 'unclear'] as const).map((v) => <Chip key={v} on={x.valence === v} onClick={() => setX({ ...x, valence: v })}>{{ negative: t('Olumsuz', 'Negative'), neutral: t('Nötr', 'Neutral'), positive: t('Olumlu', 'Positive'), unclear: t('Belirsiz', 'Unclear') }[v]}</Chip>)}</div>
      <label className="row small" style={{ marginTop: 6 }}><input type="checkbox" checked={!!x.actedDespite} onChange={(c) => setX({ ...x, actedDespite: c.target.checked })} /> {t('Korkuya rağmen eylemi yaptım', 'I acted despite the fear')}</label>
      <label className="lbl">{t('Alternatif açıklamalar', 'Alternative explanations')}</label>
      <input type="text" value={x.alternatives || ''} onChange={(c) => setX({ ...x, alternatives: c.target.value })} />
      <Slider label={t('Tahmine güvenin (sonra)', 'Confidence in the prediction (after)')} value={x.confidenceAfter ?? null} onChange={(v) => setX({ ...x, confidenceAfter: v ?? undefined })} />
      <label className="lbl">{t('Öğrenilenler', 'Lessons learned')}</label>
      <input type="text" value={x.lessons || ''} onChange={(c) => setX({ ...x, lessons: c.target.value })} />
      <label className="lbl">{t('Sonraki deney', 'Next experiment')}</label>
      <input type="text" value={x.next || ''} onChange={(c) => setX({ ...x, next: c.target.value })} />
      <div className="row" style={{ marginTop: 8 }}><Btn kind="pri" onClick={() => { if (crisisCheck((x.observed || '') + (x.lessons || ''))) return; update((s) => { const i = s.experiments.findIndex((y) => y.id === x.id); if (i >= 0) s.experiments[i] = { ...x, resolvedAt: Date.now() }; }); onDone(); }}>{t('Kaydet', 'Save')}</Btn></div>
    </div>
  );
}

function Dashboard() {
  const s = useStore();
  const c = calibrate(s.experiments);
  const resolved = s.experiments.filter((e) => e.outcome);
  const count = (v: Experiment['valence']) => resolved.filter((e) => e.valence === v).length;
  const W = 260, H = 260, P = 30;
  const diff = c.meanPredicted == null || c.observedRate == null ? null : Math.round((c.meanPredicted - c.observedRate) * 100);
  const [flt, setFlt] = useState<'all' | 'occurred' | 'not' | 'unclear'>('all');
  const rows = resolved.filter((e) => flt === 'all' || e.outcome === flt);
  return (
    <div className="col">
      <section className="weekpanel calib" aria-label={t('Kalibrasyon özeti', 'Calibration summary')}>
        <div className="wk"><span className="dim">{t('Ortalama tahmin (olumsuz sonuç)', 'Mean forecast (negative outcome)')}</span><strong>{c.meanPredicted == null ? '—' : Math.round(c.meanPredicted * 100) + '%'}</strong><span className="dim small">n = {c.resolved} {t('evet/hayır deney', 'yes/no experiments')}</span></div>
        <div className="wk"><span className="dim">{t('Gözlenen oran', 'Observed rate')}</span><strong>{c.observedRate == null ? '—' : Math.round(c.observedRate * 100) + '%'}</strong><span className="dim small">n = {c.resolved} · {t('korkulan sonuç gerçekleşti', 'feared outcome occurred')}</span></div>
        <div className="wk"><span className="dim">{t('Fark (tahmin − gözlenen)', 'Difference (forecast − observed)')}</span><strong>{diff == null ? '—' : (diff > 0 ? '+' : '') + diff + ' ' + t('puan', 'pts')}</strong><span className="dim small">n = {c.resolved} · {t('pozitif = korku olasılığı abarttı', 'positive = fear over-estimated')}</span></div>
        <div className="wk"><span className="dim">{t('Durum', 'Status')}</span><strong>{Math.min(c.resolved, MIN_N_FOR_SCORE)} / {MIN_N_FOR_SCORE}</strong><span className="dim small">{c.enough ? t('Grafik ve Brier skoru hazır', 'Chart and Brier score ready') : t('çözümlenmiş deney (grafik için)', 'resolved experiments (for the chart)')}{c.unclear ? ` · ${c.unclear} ${t('belirsiz hesaba katılmaz', 'unclear not counted')}` : ''}</span></div>
      </section>
      <div className="row small dim" style={{ marginTop: -6 }}>{t('Sonuç türleri', 'Outcome types')}: {t('olumsuz', 'negative')} {count('negative')} · {t('nötr', 'neutral')} {count('neutral')} · {t('olumlu', 'positive')} {count('positive')} · {t('belirsiz', 'unclear')} {count('unclear')} · {t('korkuya rağmen eylem', 'acted despite fear')} {resolved.filter((e) => e.actedDespite).length}</div>
      <Card>
        <h3>{t('Olasılık kalibrasyonu', 'Probability calibration')}</h3>
        {!c.enough ? <Note kind="warn">{t(`Kalibrasyon grafiği ve Brier skoru için en az ${MIN_N_FOR_SCORE} çözümlenmiş (evet/hayır) deney gerekir. Şu an: ${c.resolved}. Küçük örneklemden kesin sonuç çıkarma.`, `Calibration chart and Brier score need at least ${MIN_N_FOR_SCORE} resolved (yes/no) experiments. Now: ${c.resolved}. Don't draw firm conclusions from small samples.`)}</Note> : (
          <div className="row top">
            <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ maxWidth: '100%' }}>
              <rect x={P} y={P / 2} width={W - P * 1.5} height={H - P * 1.5} fill="var(--p2)" stroke="var(--bd)" />
              <line x1={P} y1={H - P} x2={W - P / 2} y2={P / 2} stroke="var(--tx3)" strokeDasharray="4 4" />
              {c.bins.filter((b) => b.n).map((b) => { const x = P + b.predicted * (W - P * 1.5), y = H - P - b.observed * (H - P * 1.5); return <g key={b.lo}><circle cx={x} cy={y} r={4 + Math.min(10, b.n * 2)} fill="var(--acc)" fillOpacity=".7" /><text x={x} y={y - 12} fontSize="10" textAnchor="middle" fill="var(--tx2)">n={b.n}</text></g>; })}
              <text x={W / 2} y={H - 6} fontSize="10" textAnchor="middle" fill="var(--tx3)">{t('tahmin edilen', 'predicted')}</text>
              <text x={10} y={H / 2} fontSize="10" fill="var(--tx3)" transform={`rotate(-90 10 ${H / 2})`} textAnchor="middle">{t('gözlenen', 'observed')}</text>
            </svg>
            <div className="grow"><details className="calc"><summary>{t('Hesap ayrıntıları', 'How it is calculated')}</summary><Formula tex={String.raw`\mathrm{BS} = \frac{1}{N}\sum_{i=1}^{N}\left(p_i - o_i\right)^2,\quad p_i\in[0,1],\ o_i\in\{0,1\}`} label="Brier score" /><Formula tex={String.raw`\text{Fark} = \bar p - \bar o`} /><p className="dim small">{t('Yalnızca evet/hayır ile çözülen deneyler kullanılır; 100% tahmini son aralığa (80–100%) dahildir; boş aralıklar için nokta çizilmez.', 'Only yes/no-resolved experiments are used; a 100% forecast falls in the last bin (80–100%); empty bins draw no point.')}</p></details><p><strong>Brier: {c.brier!.toFixed(3)}</strong> <span className="dim">(0 = {t('mükemmel', 'perfect')}, 1 = {t('en kötü', 'worst')}; n={c.resolved})</span></p><p className="small muted">{t('Kesikli çizginin altında kalan noktalar, korkunun olasılığı abarttığını gösterir. Bu keşifsel bir göstergedir; tek tek etkileşimlerin anlamını belirlemez. Brier (1950) skoru, olasılık tahminleri ile 0/1 sonuçlar arasındaki ortalama kare farktır.', 'Points below the dashed line show fear over-estimating probability. This is exploratory and doesn\'t decide the meaning of single interactions. The Brier (1950) score is the mean squared difference between probability forecasts and 0/1 outcomes.')}</p></div>
          </div>
        )}
      </Card>
      <Card>
        <h3>{t('Tahmin ve gözlem', 'Predicted vs observed')}</h3>
        <div className="row" style={{ marginBottom: 8 }}>{([['all', 'Tümü', 'All'], ['occurred', 'Oldu', 'Occurred'], ['not', 'Olmadı', 'Did not occur'], ['unclear', 'Belirsiz', 'Unclear']] as const).map(([k, a, b]) => <Chip key={k} on={flt === k} onClick={() => setFlt(k)}>{t(a, b)}</Chip>)}</div>
        {rows.length === 0 ? <p className="muted">{t('Bu filtrede deney yok.', 'No experiments for this filter.')}</p> : <table className="t"><thead><tr><th>{t('Hipotez', 'Hypothesis')}</th><th>p</th><th>{t('Sonuç', 'Outcome')}</th><th>{t('Güven önce→sonra', 'Confidence before→after')}</th><th>{t('Ders', 'Lesson')}</th></tr></thead><tbody>{rows.map((e) => <tr key={e.id}><td>{e.hypothesis}</td><td>{e.probability}%</td><td>{e.outcome === 'occurred' ? t('oldu', 'yes') : e.outcome === 'not' ? t('olmadı', 'no') : '?'}</td><td>{e.confidenceBefore ?? '—'}→{e.confidenceAfter ?? '—'}</td><td>{e.lessons}</td></tr>)}</tbody></table>}
      </Card>
    </div>
  );
}
