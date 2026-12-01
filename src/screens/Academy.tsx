import { useEffect, useState } from 'react';
import { CheckCircle2, Sparkles, Volume2 } from 'lucide-react';
import { S, update, useStore, setLast } from '../core/store';
import { t, tx } from '../core/i18n';
import { go, parts, useRoute } from '../core/router';
import { LESSONS, LESSON_TARGET, lessonById, type Lesson, type Demo } from '../content/lessons';
import { concept, EVIDENCE_LABEL } from '../content/concepts';
import { ref } from '../content/references';
import { ask, aiReady, AIError } from '../core/ai';
import { speak, stopSpeaking, ttsSupported } from '../core/platform';
import { Btn, Card, Chip, Note, Slider, HL, MD, DraftArea, crisisCheck, openCrisis, toast } from '../ui/kit';

const MODES: [string, string, string][] = [['eli5', 'Beş yaşındaymışım gibi', 'Explain like I\'m five'], ['beginner', 'Başlangıç', 'Beginner'], ['intermediate', 'Orta', 'Intermediate'], ['advanced', 'İleri', 'Advanced'], ['academic', 'Akademik', 'Academic'], ['examples', 'Sadece pratik örnekler', 'Practical examples only']];

export default function Academy() {
  const s = useStore();
  const { seg } = parts(useRoute());
  const l = seg[1] ? lessonById(seg[1]) : null;
  if (l) return <LessonView l={l} />;
  const cats = [...new Set(LESSONS.map((x) => tx(x.cat)))];
  return (
    <div className="wrap">
      <h1>{t('Psikoloji Akademisi', 'Psychology Academy')}</h1>
      <p className="muted">{t('Her ders aynı 14 bölümlü yapıyı izler: kavram, sade anlatım, sezgi, mekanizma, örnekler, etkileşimli gösterim, yaygın yanlış anlama, mini test, pratik, ilgili kavramlar, kaynaklar, kişisel yansıtma ve özet.', 'Every lesson follows the same 14-part structure: concept, plain explanation, intuition, mechanism, examples, interactive demo, common misunderstanding, mini quiz, practice, related concepts, references, reflection and summary.')} <span className="dim">({LESSONS.length}/{LESSON_TARGET} {t('ders bu sürümde', 'lessons in this version')})</span></p>
      {cats.map((c) => (
        <div key={c} style={{ marginBottom: 16 }}>
          <h3>{c}</h3>
          <div className="grid">{LESSONS.filter((x) => tx(x.cat) === c).map((x) => (
            <Card key={x.id} onClick={() => go('/academy/' + x.id)}><div className="row between"><strong>{tx(x.title)}</strong>{s.lessons[x.id]?.done && <CheckCircle2 size={18} color="var(--teal)" />}</div><span className="dim small">{x.minutes} {t('dk', 'min')}</span></Card>
          ))}</div>
        </div>
      ))}
    </div>
  );
}

function LessonView({ l }: { l: Lesson }) {
  const s = useStore();
  const [mode, setMode] = useState('');
  const [modeText, setModeText] = useState('');
  const [aiOk, setAiOk] = useState(false);
  const [quiz, setQuiz] = useState<Record<number, number>>({});
  const [refl, setRefl] = useState(s.lessons[l.id]?.reflection || '');
  const [reading, setReading] = useState(false);
  useEffect(() => { void aiReady().then(setAiOk); setLast('/academy/' + l.id, tx(l.title)); }, [l.id]);
  const src = 'lesson:' + l.id;
  const sec = (n: number, title: string, body: string) => <section style={{ marginBottom: 14 }}><h4>{n}. {title}</h4><p><HL text={body} source={src} /></p></section>;
  const fullText = [tx(l.title), tx(l.plain), tx(l.intuition), tx(l.mechanism), tx(l.everyday), tx(l.social), tx(l.misunderstanding), tx(l.summary)].join('. ');
  const runMode = async (m: string) => {
    setMode(m); setModeText('');
    try { const r = await ask({ mode: 'professor', purpose: 'lesson-mode', useContext: false, messages: [{ role: 'user', content: `Re-explain this lesson in mode "${m}" (eli5 | beginner | intermediate | advanced | academic | examples-only). Stay accurate; mark evidence strength; never invent references.\n\nTitle: ${l.title.en}\nPlain: ${l.plain.en}\nMechanism: ${l.mechanism.en}` }], onDelta: setModeText }); setModeText(r.text); }
    catch (e: any) { if (e instanceof AIError && e.kind === 'crisis') openCrisis(); else setModeText('⚠ ' + e.message); }
  };
  const markDone = () => { if (crisisCheck(refl)) return; update((st) => { st.lessons[l.id] = { done: true, reflection: refl, quiz: Object.entries(quiz).filter(([k, v]) => l.quiz[+k].correct === v).length, ts: Date.now() }; }); toast(t('Ders tamamlandı', 'Lesson complete')); };
  return (
    <div className="wrap" style={{ maxWidth: 860 }}>
      <button className="btn ghost sm" onClick={() => go('/academy')}>← {t('Akademi', 'Academy')}</button>
      <div className="row between top" style={{ marginTop: 6 }}><div><span className="dim small">{tx(l.cat)} · {l.minutes} {t('dk', 'min')}</span><h1>{tx(l.title)}</h1></div>
        {ttsSupported() && <Btn onClick={async () => { if (reading) { await stopSpeaking(); setReading(false); } else { setReading(true); await speak(fullText); setReading(false); } }}><Volume2 />{reading ? t('Durdur', 'Stop') : t('Sesli ders', 'Audio lesson')}</Btn>}</div>
      <div className="row" style={{ marginBottom: 10 }}>{MODES.map(([id, a, b]) => <Chip key={id} on={mode === id} onClick={() => (aiOk ? runMode(id) : toast(t('Öğrenme modları için Ayarlar\'dan bir AI sağlayıcısı yapılandır. Temel ders çevrimdışı çalışır.', 'Configure an AI provider in Settings for learning modes. The core lesson works offline.')))}>{t(a, b)}</Chip>)}</div>
      {modeText && <Card style={{ marginBottom: 14 }}><h4><Sparkles size={14} /> {MODES.find((m) => m[0] === mode)?.[S().settings.lang === 'en' ? 2 : 1]}</h4><MD text={modeText} /></Card>}
      <Card>
        {sec(1, t('Kavram', 'Concept'), l.concepts.map((c) => tx(concept(c)?.name)).join(', '))}
        {sec(2, t('Sade anlatım', 'Plain-language explanation'), tx(l.plain))}
        {sec(3, t('Sezgi', 'Intuition'), tx(l.intuition))}
        {sec(4, t('Psikolojik mekanizma', 'Psychological mechanism'), tx(l.mechanism))}
        {sec(5, t('Gündelik örnek', 'Everyday example'), tx(l.everyday))}
        {sec(6, t('Sosyal örnek', 'Social example'), tx(l.social))}
        <section style={{ marginBottom: 14 }}><h4>7. {t('Etkileşimli gösterim', 'Interactive demonstration')}</h4><DemoWidget d={l.demo} /></section>
        {sec(8, t('Yaygın yanlış anlama', 'Common misunderstanding'), tx(l.misunderstanding))}
        <section style={{ marginBottom: 14 }}><h4>9. {t('Mini test', 'Mini quiz')}</h4>
          {l.quiz.map((q, i) => <div key={i} style={{ marginBottom: 10 }}><strong>{tx(q.q)}</strong><div className="row" style={{ marginTop: 4 }}>{q.options.map((o, j) => <Chip key={j} on={quiz[i] === j} onClick={() => setQuiz({ ...quiz, [i]: j })}>{tx(o)}{quiz[i] != null && j === q.correct ? ' ✓' : ''}</Chip>)}</div>{quiz[i] != null && <p className="small muted" style={{ marginTop: 4 }}>{tx(q.why)}</p>}</div>)}
        </section>
        <section style={{ marginBottom: 14 }}><h4>10. {t('Pratik egzersiz', 'Practical exercise')}</h4><p>{tx(l.practice.text)}</p><Btn size="sm" onClick={() => go(l.practice.route)}>{t('Egzersize git', 'Go to exercise')}</Btn></section>
        <section style={{ marginBottom: 14 }}><h4>11. {t('İlgili kavramlar', 'Related concepts')}</h4><div className="row">{l.concepts.map((c) => <Chip key={c} onClick={() => go('/map?c=' + c)}>{tx(concept(c)?.name)}</Chip>)}</div></section>
        <section style={{ marginBottom: 14 }}><h4>12. {t('Bilimsel kaynaklar', 'Scientific references')}</h4>
          {l.refs.map((r) => { const x = ref(r); return x ? <p key={r} className="small"><a href={x.url} target="_blank" rel="noreferrer">{x.authors} ({x.year}). {x.title}.</a> <span className="dim">{x.venue}</span>{x.note && <><br /><span className="dim">{tx(x.note)}</span></>}</p> : null; })}
          <div className="row">{[...new Set(l.concepts.map((c) => concept(c)?.evidence).filter(Boolean))].map((e) => <Chip key={e} kind={e === 'strong' ? 'teal' : e === 'philosophy' ? 'warn' : 'violet'}>{tx(EVIDENCE_LABEL[e!])}</Chip>)}</div>
          <p className="dim small">{t('Kanıt etiketi, ilgili yöntemin genel destek düzeyini kabaca gösterir; bireysel sonuç garantisi değildir.', 'The evidence label roughly shows the general support for the related method; it\'s no guarantee of individual results.')}</p>
        </section>
        <section style={{ marginBottom: 14 }}><h4>13. {t('Kişisel yansıtma', 'Personal reflection')}</h4><p className="muted">{tx(l.reflection)}</p><DraftArea value={refl} onChange={setRefl} rows={3} /></section>
        {sec(14, t('Özet', 'Summary'), tx(l.summary))}
        <Btn kind="pri" onClick={markDone}><CheckCircle2 />{t('Dersi tamamla', 'Complete lesson')}</Btn>
      </Card>
    </div>
  );
}

function DemoWidget({ d }: { d: Demo }) {
  const [v, setV] = useState<number | null>(50);
  const [txt, setTxt] = useState('');
  if (d === 'avoidance') {
    const avoid = v ?? 50;
    const pts = Array.from({ length: 12 }, (_, i) => { const short = 70 - (avoid / 100) * 55 * Math.exp(-i / 2); const long = 55 + (avoid / 100) * 30 * (i / 11) - ((100 - avoid) / 100) * 25 * (i / 11); return { short, long: Math.max(5, Math.min(95, long)) }; });
    return <div><Slider label={t('Kaçınma oranı (%)', 'Avoidance rate (%)')} value={v} onChange={setV} skippable={false} /><svg viewBox="0 0 300 120" style={{ width: '100%', maxWidth: 480 }}><polyline fill="none" stroke="var(--acc)" strokeWidth="2" points={pts.map((p, i) => `${i * 26 + 10},${110 - p.long}`).join(' ')} /><text x="12" y="12" fontSize="9" fill="var(--tx3)">{t('uzun vadeli korku (temsilî)', 'long-term fear (illustrative)')}</text></svg><p className="dim small">{t('Temsilî bir model: daha fazla kaçınma, uzun vadede korkunun yüksek kalmasıyla ilişkilidir. Gerçek veri değildir.', 'Illustrative model: more avoidance relates to fear staying high long-term. Not real data.')}</p></div>;
  }
  if (d === 'transparency') return <div><Slider label={t('Gerginliğinin dışarıdan ne kadar fark edildiğini tahmin ediyorsun? (%)', 'How visible do you think your nerves are to others? (%)')} value={v} onChange={setV} skippable={false} /><Note kind="teal">{t('İnsanlar kaygılarının başkalarınca ne kadar fark edildiğini abartma eğiliminde olabilir ("şeffaflık yanılsaması"). Kendi tahminini bir davranışsal deneyle test edebilirsin: güvendiğin birine sor veya kendini videoya al.', 'People may overestimate how visible their anxiety is (the "illusion of transparency"). Test your own estimate with a behavioural experiment: ask someone you trust or record yourself.')}</Note></div>;
  if (d === 'defusion') return <div><input type="text" value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={t('Bir düşünce yaz…', 'Type a thought…')} />{txt && <><div className="morph">{txt}</div><div className="morph">{t(`"${txt}" diye bir düşüncem var.`, `I'm having the thought "${txt}".`)}</div><div className="morph">{t(`Zihnimin bana "${txt}" dediğini fark ediyorum.`, `I notice my mind telling me "${txt}".`)}</div></>}</div>;
  if (d === 'attention') return <div><Slider label={t('Dikkatin ne kadarı kendinde? (%)', 'Share of attention on yourself (%)')} value={v} onChange={setV} skippable={false} /><div className="row nowrap"><div className="progress grow"><div style={{ width: (v ?? 50) + '%', background: 'var(--bad)' }} /></div><div className="progress grow"><div style={{ width: (100 - (v ?? 50)) + '%', background: 'var(--teal)' }} /></div></div><p className="dim small">{t('Sol: kendine odak · Sağ: karşındaki ve ortam. Toplam dikkat sınırlıdır; içe giden pay dışarıdan alınır.', 'Left: self-focus · Right: the other person and room. Attention is limited; what goes inward is taken from outside.')}</p></div>;
  if (d === 'loop') return <div className="chain">{[t('Tetikleyici', 'Trigger'), t('Düşünce', 'Thought'), t('Tekrar düşünme', 'Re-thinking'), t('Geçici rahatlama/yeni endişe', 'Brief relief / new worry'), t('Daha çok düşünme', 'More thinking')].map((x, i) => <div key={i} className="card tight p2">{i + 1}. {x}</div>)}<p className="dim small" style={{ gridColumn: '1 / -1' }}>{t('Döngüyü kırma noktası: "Bu yeni bilgi mi?" sorusu ve küçük bir eylem.', 'Exit point: the question "is this new information?" and one small action.')}</p></div>;
  return <div><Slider label={t('Bu hafta değerlerine uygun kaç küçük adım attın?', 'How many small values-aligned steps this week?')} value={v} onChange={setV} min={0} max={14} skippable={false} /><p className="dim small">{t('Değerler bir varış noktası değil, bir yön. Küçük adımlar da yön değiştirir.', 'Values are a direction, not a destination. Small steps change direction too.')}</p></div>;
}
