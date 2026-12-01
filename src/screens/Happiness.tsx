import { useState } from 'react';
import { update, uid, useStore, type ActivityLog } from '../core/store';
import { t, tx, fmtDate } from '../core/i18n';
import { parts, useRoute } from '../core/router';
import { ACTIVITIES, JOY_CATS } from '../content/misc';
import { mean } from '../engines/stats';
import { Btn, Card, Chip, Note, Slider, Tabs, toast } from '../ui/kit';

export default function Happiness() {
  const s = useStore();
  const { params } = parts(useRoute());
  const [tab, setTab] = useState<'plan' | 'tracker' | 'atlas'>('plan');
  const [cat, setCat] = useState('all');
  const [planning, setPlanning] = useState<string | null>(params.get('plan'));
  const [expected, setExpected] = useState<number | null>(50);
  const [logging, setLogging] = useState<ActivityLog | null>(null);
  const planned = s.activities.filter((a) => a.planned && !a.done);
  const startPlan = (id: string) => setPlanning(id);
  const savePlan = () => {
    const a = ACTIVITIES.find((x) => x.id === planning);
    if (!a) return;
    update((st) => { st.activities.push({ id: uid(), ts: Date.now(), activity: tx(a.label), category: a.cat, expected: expected ?? undefined, planned: true }); });
    setPlanning(null); toast(t('Planlandı. Sonrasında puanlamayı unutma (isteğe bağlı).', 'Planned. Rate it afterwards if you like.'));
  };
  return (
    <div className="wrap">
      <h1>{t('Mutluluk ve Hayata Katılım Laboratuvarı', 'Happiness & Life Engagement Lab')}</h1>
      <p className="muted">{t('Uygulama sadece korkuyla ilgili değil. Burada keyif, anlam ve merak için yaşarsın. Mutluluk tek bir sayıya indirgenmez; her gün mutlu olmak da bir zorunluluk değildir.', 'This app isn\'t only about fear. Here you live for pleasure, meaning and curiosity. Happiness isn\'t reduced to one number, and being happy every day isn\'t an obligation.')}</p>
      <Tabs tabs={[['plan', t('Davranışsal aktivasyon', 'Behavioural activation')], ['tracker', t('Keyif ve başarı takibi', 'Pleasure & mastery tracker')], ['atlas', t('Kişisel Keyif Atlası', 'Personal Joy Atlas')]]} value={tab} onChange={setTab} />
      {tab === 'plan' && <>
        {planning && <Card style={{ borderColor: 'var(--teal)', marginBottom: 12 }}><h3>{tx(ACTIVITIES.find((a) => a.id === planning)?.label)}</h3><Slider label={t('Ne kadar keyif almayı bekliyorsun?', 'How much enjoyment do you expect?')} value={expected} onChange={setExpected} /><div className="row"><Btn kind="pri" onClick={savePlan}>{t('Planla', 'Plan')}</Btn><Btn kind="ghost" onClick={() => setPlanning(null)}>{t('Vazgeç', 'Cancel')}</Btn></div></Card>}
        {planned.length > 0 && <Card style={{ marginBottom: 12 }}><h3>{t('Planlanan aktiviteler', 'Planned activities')}</h3>{planned.map((a) => <div key={a.id} className="row between"><span>{a.activity} <span className="dim small">{fmtDate(a.ts)}</span></span><Btn size="sm" onClick={() => setLogging(a)}>{t('Yaptım, puanla', 'Done — rate it')}</Btn></div>)}</Card>}
        {logging && <LogForm a={logging} onDone={() => setLogging(null)} />}
        <div className="row" style={{ marginBottom: 10 }}><Chip on={cat === 'all'} onClick={() => setCat('all')}>{t('Tümü', 'All')}</Chip>{JOY_CATS.map((c) => <Chip key={c.id} on={cat === c.id} onClick={() => setCat(c.id)}>{tx(c.label)}</Chip>)}</div>
        <div className="grid">{ACTIVITIES.filter((a) => cat === 'all' || a.cat === cat).map((a) => <Card key={a.id} onClick={() => startPlan(a.id)}><strong>{tx(a.label)}</strong><div className="dim small">{tx(JOY_CATS.find((c) => c.id === a.cat)?.label)}</div></Card>)}</div>
        <p className="dim small" style={{ marginTop: 10 }}>{t('Aktivitelerin hepsi sosyal değil; dinlenmek de bir aktivitedir.', 'Not all activities are social; rest counts too.')}</p>
      </>}
      {tab === 'tracker' && <Card>{s.activities.filter((a) => a.done).length === 0 ? <p className="muted">{t('Henüz puanlanmış aktivite yok.', 'No rated activities yet.')}</p> : <table className="t"><thead><tr><th>{t('Tarih', 'Date')}</th><th>{t('Aktivite', 'Activity')}</th><th>{t('Beklenti', 'Expected')}</th><th>{t('Keyif', 'Enjoyment')}</th><th>{t('Başarı', 'Mastery')}</th><th>{t('Anlam', 'Meaning')}</th><th>{t('Enerji Δ', 'Energy Δ')}</th><th>{t('Tekrar', 'Repeat')}</th></tr></thead><tbody>{[...s.activities].filter((a) => a.done).reverse().map((a) => <tr key={a.id}><td>{fmtDate(a.ts)}</td><td>{a.activity}</td><td>{a.expected ?? '—'}</td><td>{a.enjoyment ?? '—'}</td><td>{a.mastery ?? '—'}</td><td>{a.meaning ?? '—'}</td><td>{a.energyDelta ?? '—'}</td><td>{a.repeat ?? '—'}</td></tr>)}</tbody></table>}</Card>}
      {tab === 'atlas' && <Atlas />}
    </div>
  );
}

function LogForm({ a, onDone }: { a: ActivityLog; onDone: () => void }) {
  const [v, setV] = useState<Record<string, number | null>>({ enjoyment: null, mastery: null, meaning: null, energy: null, repeat: null });
  const S2 = (k: string, label: string) => <Slider label={label} value={v[k]} onChange={(x) => setV({ ...v, [k]: x })} min={k === 'energy' ? -50 : 0} max={k === 'energy' ? 50 : 100} />;
  return (
    <Card style={{ marginBottom: 12, borderColor: 'var(--acc)' }}>
      <h3>{a.activity}</h3>
      {S2('enjoyment', t('Gerçekleşen keyif', 'Enjoyment'))}{S2('mastery', t('Başarı hissi', 'Sense of mastery'))}{S2('meaning', t('Anlamlılık', 'Meaningfulness'))}{S2('energy', t('Enerji değişimi (−50…+50)', 'Energy change (−50…+50)'))}{S2('repeat', t('Tekrar yapma isteği', 'Wish to repeat'))}
      {a.expected != null && v.enjoyment != null && <Note kind={v.enjoyment >= a.expected ? 'teal' : 'violet'}>{t(`Beklenti ${a.expected}, gerçekleşen ${v.enjoyment}.`, `Expected ${a.expected}, actual ${v.enjoyment}.`)} {v.enjoyment >= a.expected ? t('Ruh hali çoğu zaman eylemden sonra gelir.', 'Mood often follows action.') : t('Bu da bilgi; bir sonraki seçimde kullanılabilir.', 'That\'s information for your next pick.')}</Note>}
      <Btn kind="pri" onClick={() => { update((st) => { const x = st.activities.find((y) => y.id === a.id); if (x) Object.assign(x, { done: true, enjoyment: v.enjoyment ?? undefined, mastery: v.mastery ?? undefined, meaning: v.meaning ?? undefined, energyDelta: v.energy ?? undefined, repeat: v.repeat ?? undefined, ts: Date.now() }); }); onDone(); }}>{t('Kaydet', 'Save')}</Btn>
    </Card>
  );
}

function Atlas() {
  const s = useStore();
  const done = s.activities.filter((a) => a.done);
  if (!done.length) return <p className="muted">{t('Atlas, puanladığın aktivitelerden oluşur. Birkaç aktiviteden sonra burada kendi keyif ve anlam kaynaklarını göreceksin.', 'The atlas is built from activities you rate. After a few, you\'ll see your own sources of enjoyment and meaning here.')}</p>;
  const rows = JOY_CATS.map((c) => { const xs = done.filter((a) => a.category === c.id); return { c, n: xs.length, joy: mean(xs.map((a) => a.enjoyment).filter((x): x is number => x != null)), meaning: mean(xs.map((a) => a.meaning).filter((x): x is number => x != null)) }; });
  return (
    <Card>
      <p className="dim small">{t('Her kategori için ortalama keyif ve anlam ayrı gösterilir; tek bir "mutluluk puanı" yok. n = kayıt sayısı.', 'Average enjoyment and meaning are shown separately per category; there is no single "happiness score". n = number of records.')}</p>
      {rows.map(({ c, n, joy, meaning }) => (
        <div key={c.id} style={{ margin: '8px 0', opacity: n ? 1 : 0.45 }}>
          <div className="row between small"><strong>{tx(c.label)}</strong><span className="dim">n={n}</span></div>
          <div className="row nowrap small"><span style={{ width: 70 }}>{t('Keyif', 'Joy')}</span><div className="progress grow"><div style={{ width: (joy ?? 0) + '%', background: 'var(--teal)' }} /></div><span style={{ width: 30 }}>{joy == null ? '—' : Math.round(joy)}</span></div>
          <div className="row nowrap small"><span style={{ width: 70 }}>{t('Anlam', 'Meaning')}</span><div className="progress grow"><div style={{ width: (meaning ?? 0) + '%', background: 'var(--violet)' }} /></div><span style={{ width: 30 }}>{meaning == null ? '—' : Math.round(meaning)}</span></div>
        </div>
      ))}
    </Card>
  );
}
