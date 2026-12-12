import { useState } from 'react';
import { useStore, type State } from '../core/store';
import { t } from '../core/i18n';
import { dailySeries, rolling, pearson, type Pt } from '../engines/stats';
import { weekSummary } from '../engines/summary';
import { calibrate } from '../engines/calibration';
import { Chart, type Series } from '../ui/Chart';
import { Card, Chip, Note } from '../ui/kit';

type Metric = { id: string; label: [string, string]; series: (s: State, a: number, b: number) => Series[]; yMax?: number };
const C = { acc: 'var(--acc)', teal: 'var(--teal)', vio: 'var(--violet)', warn: 'var(--warn)', bad: 'var(--bad)' };
const count = (rows: { ts: number; sim?: boolean }[], a: number, b: number): Pt[] => dailySeries(rows, () => 1, a, b).map((p) => ({ ...p, v: p.n ? p.n : null }));

const METRICS: Metric[] = [
  { id: 'anxiety', label: ['Kaygı eğilimi', 'Anxiety trend'], series: (s, a, b) => [{ name: t('Kaygı', 'Anxiety'), color: C.bad, points: dailySeries(s.checkins, (c) => c.values.anxiety, a, b) }, { name: t('Yargılanma korkusu', 'Fear of judgment'), color: C.warn, points: dailySeries(s.checkins, (c) => c.values.judgment, a, b) }] },
  { id: 'critic', label: ['İç eleştirmen yoğunluğu', 'Inner critic intensity'], series: (s, a, b) => [{ name: t('Öz eleştiri (check-in)', 'Self-criticism (check-in)'), color: C.vio, points: dailySeries(s.checkins, (c) => c.values.selfCritic, a, b) }, { name: t('Düşünceye inanç (önce)', 'Belief in thought (before)'), color: C.bad, points: dailySeries(s.thoughts, (x) => x.beliefBefore, a, b), dashed: true }, { name: t('Düşünceye inanç (sonra)', 'Belief (after)'), color: C.teal, points: dailySeries(s.thoughts, (x) => x.beliefAfter, a, b) }] },
  { id: 'avoid', label: ['Kaçınma sıklığı', 'Avoidance frequency'], yMax: 5, series: (s, a, b) => [{ name: t('Atlanan maruz kalma/görev', 'Skipped exposure/missions'), color: C.warn, points: count([...s.exposures.filter((e) => e.status === 'skipped'), ...s.missions.filter((m) => m.status === 'skipped')], a, b) }] },
  { id: 'initiation', label: ['Sosyal başlatma geçmişi', 'Social initiation history'], yMax: 6, series: (s, a, b) => [{ name: t('Gerçek hayat görevleri', 'Real-world missions'), color: C.teal, points: count(s.missions.filter((m) => m.status === 'done'), a, b) }, { name: t('Maruz kalma (yapıldı)', 'Exposure (done)'), color: C.acc, points: count(s.exposures.filter((e) => e.status !== 'skipped'), a, b) }, { name: t('Simülasyonlar (ayrı: sim verisi)', 'Simulations (separate: sim data)'), color: C.vio, points: count(s.sims, a, b), dashed: true }] },
  { id: 'experiments', label: ['Davranışsal deney sonuçları', 'Behavioural experiment outcomes'], series: (s, a, b) => [{ name: t('Tahmin edilen olasılık', 'Predicted probability'), color: C.warn, points: dailySeries(s.experiments.filter((e) => e.outcome === 'occurred' || e.outcome === 'not'), (e) => e.probability, a, b) }, { name: t('Gerçekleşme (0/100)', 'Occurred (0/100)'), color: C.teal, points: dailySeries(s.experiments.filter((e) => e.outcome === 'occurred' || e.outcome === 'not'), (e) => (e.outcome === 'occurred' ? 100 : 0), a, b) }] },
  { id: 'willing', label: ['Harekete geçme istekliliği', 'Willingness to act'], series: (s, a, b) => [{ name: t('İsteklilik', 'Willingness'), color: C.acc, points: dailySeries(s.exposures, (e) => e.willingness, a, b) }, { name: t('Sosyal etkileşim isteği', 'Wish for social contact'), color: C.teal, points: dailySeries(s.checkins, (c) => c.values.socialWish, a, b) }] },
  { id: 'rumination', label: ['Ruminasyon', 'Rumination'], yMax: 5, series: (s, a, b) => [{ name: t('Ruminasyon kaydı', 'Rumination entries'), color: C.vio, points: count(s.ruminations, a, b) }] },
  { id: 'mood', label: ['Ruh hali ve enerji', 'Mood and energy'], series: (s, a, b) => [{ name: t('Ruh hali', 'Mood'), color: C.teal, points: dailySeries(s.checkins, (c) => c.values.mood, a, b) }, { name: t('Enerji', 'Energy'), color: C.acc, points: dailySeries(s.checkins, (c) => c.values.energy, a, b) }] },
  { id: 'enjoy', label: ['Keyif', 'Enjoyment'], series: (s, a, b) => [{ name: t('Keyif', 'Enjoyment'), color: C.teal, points: dailySeries(s.activities.filter((x) => x.done), (x) => x.enjoyment, a, b) }, { name: t('Anlam', 'Meaning'), color: C.vio, points: dailySeries(s.activities.filter((x) => x.done), (x) => x.meaning, a, b) }] },
  { id: 'values', label: ['Değer odaklı eylemler', 'Values-based actions'], yMax: 5, series: (s, a, b) => [{ name: t('Değer eylemi notu', 'Values-action notes'), color: C.teal, points: count(s.notes.filter((n) => n.tags.includes('value-action')), a, b) }] },
  { id: 'selfcomp', label: ['Öz şefkat', 'Self-compassion'], yMax: 5, series: (s, a, b) => [{ name: t('Şefkatli yanıt oyunu', 'Compassion game sessions'), color: C.teal, points: count(s.games.filter((g) => g.game === 'compassionate'), a, b) }, { name: t('Adil ses yazılan kayıt', 'Records with a fair voice'), color: C.vio, points: count(s.thoughts.filter((x) => x.fairVoice), a, b) }] },
  { id: 'uncert', label: ['Belirsizlik toleransı', 'Uncertainty tolerance'], yMax: 5, series: (s, a, b) => [{ name: t('Belirsizlik oyunu', 'Uncertainty game'), color: C.acc, points: count(s.games.filter((g) => g.game === 'uncertainty'), a, b) }, { name: t('Belirsizlik görevi', 'Uncertainty missions'), color: C.teal, points: count(s.missions.filter((m) => m.status === 'done' && ['uncertain-plan', 'imperfect', 'rejection-request', 'silence-3s'].includes(m.missionId)), a, b) }] },
];

export default function Analytics() {
  const s = useStore();
  const [range, setRange] = useState<number | 'custom'>(30);
  const [from, setFrom] = useState(''), [to, setTo] = useState('');
  const [metric, setMetric] = useState('anxiety');
  const [compare, setCompare] = useState(false);
  const [roll, setRoll] = useState(false);
  const now = Date.now();
  const b = range === 'custom' && to ? new Date(to + 'T23:59').getTime() : now;
  const a = range === 'custom' && from ? new Date(from + 'T00:00').getTime() : b - (typeof range === 'number' ? range : 30) * 86400000 + 86400000;
  const m = METRICS.find((x) => x.id === metric)!;
  let series = m.series(s, a, b);
  if (roll) series = [...series, ...series.slice(0, 1).map((x) => ({ name: x.name + ' · 7' + t('g ort.', 'd avg'), color: 'var(--tx2)', points: x.points.map((p, i) => ({ ...p, v: rolling(x.points, 7)[i] })), dashed: true }))];
  const span = b - a;
  const prev = compare ? m.series(s, a - span, a).map((x) => ({ ...x, points: x.points.slice(0, series[0].points.length) })) : undefined;
  const moodPts = dailySeries(s.checkins, (c) => c.values.mood, a, b), enjoyPts = dailySeries(s.activities.filter((x) => x.done), (x) => x.enjoyment, a, b);
  const paired = moodPts.map((p, i) => [p.v, enjoyPts[i]?.v]).filter(([x, y]) => x != null && y != null) as [number, number][];
  const corr = pearson(paired.map((p) => p[0]), paired.map((p) => p[1]));
  const cal = calibrate(s.experiments);
  return (
    <div className="wrap">
      <h1>{t('Kişisel analiz terminali', 'Personal analytics terminal')}</h1>
      <p className="muted">{t('Fonksiyonel ama baskısız. Tek bir yapay "ruh sağlığı skoru" yok. Eksik günler sıfır gösterilmez; simülasyon verisi gerçek hayat verisinden ayrı tutulur. Kötü bir gün, geriye gittiğin anlamına gelmez.', 'Functional but pressure-free. No single artificial "mental health score". Missing days are never shown as zero; simulation data is kept separate from real-life data. A bad day doesn\'t mean you\'re going backwards.')}</p>
      <div className="row" style={{ marginBottom: 8 }}>{[7, 14, 30, 90].map((d) => <Chip key={d} on={range === d} onClick={() => setRange(d)}>{d} {t('gün', 'days')}</Chip>)}<Chip on={range === 'custom'} onClick={() => setRange('custom')}>{t('Özel aralık', 'Custom range')}</Chip>
        {range === 'custom' && <><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={{ width: 160 }} /><input type="date" value={to} onChange={(e) => setTo(e.target.value)} style={{ width: 160 }} /></>}
        <Chip on={compare} onClick={() => setCompare(!compare)}>{t('Önceki dönemle karşılaştır', 'Compare periods')}</Chip><Chip on={roll} onClick={() => setRoll(!roll)}>{t('7 günlük hareketli ortalama', '7-day rolling average')}</Chip></div>
      <div className="row" style={{ marginBottom: 12 }}>{METRICS.map((x) => <Chip key={x.id} on={metric === x.id} onClick={() => setMetric(x.id)}>{t(...x.label)}</Chip>)}</div>
      <Card><h3>{t(...m.label)}</h3><Chart id={metric} series={series} compare={prev} yMax={m.yMax ?? 100} /></Card>
      <div className="grid" style={{ marginTop: 12 }}>
        <Card><h3>{t('Keşifsel: ruh hali ↔ keyif', 'Exploratory: mood ↔ enjoyment')}</h3><p>{corr.r == null ? t(`Yeterli eşleşmiş gün yok (n=${corr.n}, en az 3).`, `Not enough paired days (n=${corr.n}, need 3+).`) : `r = ${corr.r.toFixed(2)} (n=${corr.n})`}</p><Note kind="warn">{t('Korelasyon nedensellik değildir. Küçük örneklemlerde bu değer çok oynaktır.', 'Correlation is not causation. With small samples this value is very unstable.')}</Note></Card>
        <Card><h3>{t('Öznel tahmin kalibrasyonu', 'Subjective prediction calibration')}</h3><p>{cal.enough ? `Brier ${cal.brier!.toFixed(3)} (n=${cal.resolved})` : t(`Yeterli veri yok (${cal.resolved}/5).`, `Not enough data (${cal.resolved}/5).`)}</p></Card>
        <Card><h3>{t('Haftalık davranışsal tutarlılık', 'Weekly behavioural consistency')}</h3><p>{(() => { const w = weekSummary(s); return t(`Son 7 takvim gününün ${w.practiceDays} gününde pratik yaptın. Gerçek hayatta korkuya rağmen eylem: ${w.real.total}; simülasyon (ayrı): ${w.sims}.`, `You practised on ${w.practiceDays} of the last 7 calendar days. Real-life actions despite fear: ${w.real.total}; simulations (separate): ${w.sims}.`); })()}</p><p className="dim small">{t('Bu bir seri değil; boş günler başarısızlık sayılmaz.', 'This isn\'t a streak; empty days aren\'t failures.')}</p></Card>
        <Card><h3>{t('Bağlama göre kaygı', 'Context-specific anxiety')}</h3>{(() => { const by: Record<string, number[]> = {}; s.thoughts.forEach((x) => { if (x.context && x.beliefBefore != null) (by[x.context] = by[x.context] || []).push(x.beliefBefore); }); const e = Object.entries(by); return e.length ? e.map(([k, v]) => <div key={k} className="row between small"><span>{k}</span><span>{Math.round(v.reduce((x, y) => x + y, 0) / v.length)} (n={v.length})</span></div>) : <p className="muted small">—</p>; })()}</Card>
      </div>
    </div>
  );
}
