import { useEffect, useState } from 'react';
import { Trash2, Plus, Sparkles, Pencil } from 'lucide-react';
import { S, update, uid, useStore, setLast, type ThoughtRecord } from '../core/store';
import { t, tx, fmtDate } from '../core/i18n';
import { DISTORTIONS, hintDistortions, distortion } from '../content/distortions';
import { SOCRATIC, THOUGHT_EXAMPLES } from '../content/misc';
import { ask, aiReady, AIError } from '../core/ai';
import { freq, mean } from '../engines/stats';
import { Btn, Card, Chip, Note, Slider, Tabs, DraftArea, useDraft, usePersisted, crisisCheck, openCrisis, toast, MD } from '../ui/kit';

const CATS: [ThoughtRecord['category'], string, string, string, string][] = [
  ['thought', 'Düşünce', 'Thought', 'Zihnin ürettiği bir cümle veya yorum.', 'A sentence or interpretation your mind produced.'],
  ['feeling', 'Duygu', 'Feeling', 'Tek kelimeyle adlandırılabilen bir his (kaygı, utanç).', 'A feeling nameable in one word (anxiety, shame).'],
  ['fact', 'Gözlemlenebilir gerçek', 'Observable fact', 'Kameranın kaydedebileceği bir şey.', 'Something a camera could record.'],
  ['prediction', 'Tahmin', 'Prediction', 'Gelecekle ilgili; henüz olmadı.', 'About the future; hasn\'t happened yet.'],
];
const CONTEXTS: [string, string, string][] = [['social', 'Sosyal', 'Social'], ['romantic', 'Romantik', 'Romantic'], ['work', 'İş', 'Work'], ['family', 'Aile', 'Family'], ['online', 'Online', 'Online'], ['alone', 'Yalnızken', 'Alone']];
type Lane = 'pool' | 'for' | 'against' | 'unknown';

export default function Critic() {
  const s = useStore();
  const [tab, setTab] = useState<'lab' | 'history'>('lab');
  return (
    <div className="wrap">
      <h1>{t('İç Eleştirmen Laboratuvarı', 'Inner Critic Lab')}</h1>
      <p className="muted">{t('Düşünceyi tartışmak veya bastırmak yerine onu incelemek, mesafe koymak ve adil bir sesle cevap vermek. Sistem kalıpları kesin tespit olarak değil, olası yorum olarak gösterir.', 'Instead of arguing with or suppressing the thought: examine it, step back and answer with a fair voice. Patterns are shown as possibilities, not verdicts.')}</p>
      <Tabs tabs={[['lab', t('Laboratuvar', 'Lab')], ['history', t('Eleştirmen geçmişi', 'Critic history') + ` (${s.thoughts.length})`]]} value={tab} onChange={setTab} />
      {tab === 'lab' ? <CriticFlow /> : <CriticHistory />}
    </div>
  );
}

function CriticFlow() {
  const [step, setStep, clrStep] = usePersisted('critic:step', 0);
  const [text, setText, clearText] = useDraft('critic-text');
  const [situation, setSituation, clearSit] = useDraft('critic-sit');
  const [context, setContext, clrCtx] = usePersisted<string>('critic:ctx', '');
  const [cat, setCat, clrCat] = usePersisted<ThoughtRecord['category'] | undefined>('critic:cat', undefined);
  const [dist, setDist, clrDist] = usePersisted<string[]>('critic:dist', []);
  const [items, setItems, clrItems] = usePersisted<{ id: string; text: string; lane: Lane }[]>('critic:items', []);
  const [newEv, setNewEv] = useState('');
  const [over, setOver] = useState<Lane | null>(null);
  const [before, setBefore, clrBefore] = usePersisted<number | null>('critic:before', null);
  const [after, setAfter, clrAfter] = usePersisted<number | null>('critic:after', null);
  const [fair, setFair, clrFair] = usePersisted('critic:fair', '');
  const [defStep, setDefStep, clrDef] = usePersisted('critic:def', 0);
  const [aiOk, setAiOk] = useState(false);
  const [aiText, setAiText] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  useEffect(() => { void aiReady().then(setAiOk); }, []);
  const hints = hintDistortions(text);
  const steps = [t('A · Tanımlama', 'A · Identify'), t('B · Kalıplar', 'B · Patterns'), t('C · Kanıt mahkemesi', 'C · Evidence court'), t('D · Ayrışma', 'D · Defusion'), t('E · Adil iç ses', 'E · Fair voice'), t('F · Kaydet', 'F · Save')];
  const core = text.replace(/^["“]|["”]$/g, '').trim();
  const defusion = [core, t(`"${core}" diye bir düşüncem var.`, `I'm having the thought "${core}".`), t('Zihnim şu anda olumsuz bir sonuç tahmin ediyor.', 'My mind is predicting a negative outcome right now.'), t('Bu düşünceye sahip olmam, ona göre hareket etmek zorunda olduğum anlamına gelmiyor.', 'Having this thought doesn\'t mean I have to act on it.')];
  const fairTemplates = [
    t('Bu mümkün. Ancak gerçekleşse bile bu benim bir insan olarak değerimi belirlemez.', 'That\'s possible. But even if it happened, it wouldn\'t define my worth as a person.'),
    t('Şu an kaygılıyım ve zihnim en kötüsünü tahmin ediyor. Elimdeki kanıt daha karışık bir resim gösteriyor.', 'I\'m anxious and my mind predicts the worst. The evidence I have shows a more mixed picture.'),
    t('Mükemmel olmak zorunda değilim; denemek kendi değerlerime uygun.', 'I don\'t have to be perfect; trying is in line with my values.'),
  ];
  const aiHelp = async (kind: 'socratic' | 'patterns' | 'fair') => {
    setAiBusy(true); setAiText('');
    try {
      const prompt = kind === 'socratic' ? `My thought: "${core}". Situation: ${situation || 'not given'}. Evidence for: ${items.filter((i) => i.lane === 'for').map((i) => i.text).join('; ') || 'none'}. Against: ${items.filter((i) => i.lane === 'against').map((i) => i.text).join('; ') || 'none'}. Ask me 2 Socratic questions to examine it. Do not answer them for me.`
        : kind === 'patterns' ? `Thought: "${core}". Which cognitive distortions MIGHT be present? Present them as possibilities with a one-line reason each, from this list: ${DISTORTIONS.map((d) => d.name.en).join(', ')}.`
        : `Thought: "${core}". Write 2 balanced, realistic alternative statements (no empty affirmations like "I'm perfect"). Acknowledge what is possible, separate it from self-worth.`;
      const r = await ask({ mode: kind === 'fair' ? 'compassion' : 'socratic', purpose: 'inner-critic-' + kind, messages: [{ role: 'user', content: prompt }], onDelta: setAiText });
      setAiText(r.text);
    } catch (e: any) { if (e instanceof AIError && e.kind === 'crisis') openCrisis(); else setAiText('⚠ ' + e.message); }
    setAiBusy(false);
  };
  const move = (id: string, lane: Lane) => setItems(items.map((i) => (i.id === id ? { ...i, lane } : i)));
  const addEv = () => { if (newEv.trim() && !crisisCheck(newEv)) { setItems([...items, { id: uid(), text: newEv.trim(), lane: 'pool' }]); setNewEv(''); } };
  const save = () => {
    const rec: ThoughtRecord = { id: uid(), ts: Date.now(), text: core, situation, context, category: cat, distortions: dist, evidenceFor: items.filter((i) => i.lane === 'for').map((i) => i.text), evidenceAgainst: items.filter((i) => i.lane === 'against').map((i) => i.text), unknown: items.filter((i) => i.lane === 'unknown').map((i) => i.text), defusion: defusion[3], fairVoice: fair, beliefBefore: before ?? undefined, beliefAfter: after ?? undefined, done: true };
    update((st) => { st.thoughts.push(rec); });
    clearText(); clearSit(); clrItems(); clrDist(); clrFair(); clrCat(); clrStep(); clrAfter(); clrBefore(); clrDef(); clrCtx();
    toast(t('Düşünce kaydı eklendi', 'Thought record saved'));
  };
  const lane = (id: Lane, title: string) => (
    <div className={'lane' + (over === id ? ' over' : '')} onDragOver={(e) => { e.preventDefault(); setOver(id); }} onDragLeave={() => setOver(null)} onDrop={(e) => { const iid = e.dataTransfer.getData('text/plain'); move(iid, id); setOver(null); }}>
      <h4>{title}</h4>
      {items.filter((i) => i.lane === id).map((i) => (
        <div key={i.id} className="ev" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', i.id)}>
          <span className="grow">{i.text}</span>
          <span className="row" style={{ gap: 2 }}>{(['for', 'against', 'unknown'] as Lane[]).filter((l) => l !== id).map((l) => <button key={l} className="btn ghost sm" style={{ padding: '0 5px', minHeight: 22 }} onClick={() => move(i.id, l)} title={t('Taşı', 'Move')}>{l === 'for' ? '＋' : l === 'against' ? '－' : '?'}</button>)}<button className="btn ghost sm" style={{ padding: '0 5px', minHeight: 22 }} onClick={() => setItems(items.filter((x) => x.id !== i.id))}>×</button></span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="grid two" style={{ alignItems: 'start' }}>
      <div className="col">
        <div className="row">{steps.map((x, i) => <Chip key={i} on={i === step} onClick={() => core && setStep(i)}>{x}</Chip>)}</div>
        {step === 0 && (
          <Card>
            <h3>{t('İç eleştirmenin ne söylüyor?', 'What is your inner critic saying?')}</h3>
            <DraftArea value={text} onChange={setText} rows={2} placeholder={t('Örn. "Gidip konuşursam aptal gibi görüneceğim."', 'e.g. "If I go and talk, I\'ll look stupid."')} />
            <div className="row" style={{ marginTop: 6 }}>{THOUGHT_EXAMPLES.slice(0, 5).map((e, i) => <Chip key={i} onClick={() => setText(tx(e))}>{tx(e)}</Chip>)}</div>
            <label className="lbl">{t('Durum (isteğe bağlı)', 'Situation (optional)')}</label>
            <DraftArea value={situation} onChange={setSituation} rows={2} />
            <div className="row" style={{ marginTop: 6 }}>{CONTEXTS.map(([id, a, b]) => <Chip key={id} on={context === id} onClick={() => setContext(id)}>{t(a, b)}</Chip>)}</div>
            <Slider label={t('Bu düşünceye şu an ne kadar inanıyorsun?', 'How much do you believe it right now?')} value={before} onChange={setBefore} />
            <h4>{t('Bu bir düşünce mi, duygu mu, gerçek mi, tahmin mi?', 'Is this a thought, feeling, fact or prediction?')}</h4>
            <div className="row">{CATS.map(([id, a, b]) => <Chip key={id} on={cat === id} onClick={() => setCat(id)}>{t(a, b)}</Chip>)}</div>
            {cat && <Note kind={cat === 'fact' ? 'warn' : 'teal'}>{t(...CATS.find((c) => c[0] === cat)!.slice(3) as [string, string])} {cat === 'fact' && t('Bir kamera bunu gerçekten kaydedebilir mi? Kaydedemiyorsa büyük ihtimalle bir yorum veya tahmindir.', 'Could a camera really record this? If not, it\'s likely an interpretation or prediction.')}</Note>}
            <div className="row" style={{ marginTop: 10 }}><Btn kind="pri" disabled={!core} onClick={() => { if (!crisisCheck(text + ' ' + situation)) { setStep(1); setLast('/critic', t('İç eleştirmen: ', 'Inner critic: ') + core.slice(0, 40)); } }}>{t('Devam', 'Continue')}</Btn></div>
          </Card>
        )}
        {step === 1 && (
          <Card>
            <h3>{t('Olası düşünce kalıpları', 'Possible thinking patterns')}</h3>
            <p className="dim small">{t('Bunlar kesin tespit değil; yalnızca incelemeye değer olasılıklar. Sana uyanları seç.', 'These are not verdicts — just possibilities worth exploring. Select those that fit.')}</p>
            {hints.length > 0 && <Note kind="teal">{t('Cümlede şu kalıpların izleri olabilir: ', 'The sentence may show traces of: ')}{hints.map((h) => tx(distortion(h.id)!.name)).join(', ')}</Note>}
            <div className="col" style={{ marginTop: 8, gap: 6 }}>
              {DISTORTIONS.map((d) => (
                <details key={d.id} open={hints.some((h) => h.id === d.id)}>
                  <summary><label onClick={(e) => e.stopPropagation()}><input type="checkbox" checked={dist.includes(d.id)} onChange={(e) => setDist(e.target.checked ? [...dist, d.id] : dist.filter((x) => x !== d.id))} /> {tx(d.name)}</label></summary>
                  <p>{tx(d.def)}</p><p className="dim">{t('Örnek:', 'Example:')} {tx(d.example)}</p><p><em>{tx(d.question)}</em></p>
                </details>
              ))}
            </div>
            <div className="row" style={{ marginTop: 10 }}><Btn kind="pri" onClick={() => setStep(2)}>{t('Devam', 'Continue')}</Btn>{aiOk && <Btn onClick={() => aiHelp('patterns')} disabled={aiBusy}><Sparkles />{t('AI ile olası kalıplar', 'AI: possible patterns')}</Btn>}</div>
          </Card>
        )}
        {step === 2 && (
          <Card>
            <h3>{t('Kanıt mahkemesi', 'Evidence court')}</h3>
            <p className="muted small">{t('İddia:', 'Claim:')} <strong>“{core}”</strong>. {t('Kanıtları ekle, sonra sürükleyip ilgili bölüme bırak (veya ＋ − ? düğmelerini kullan).', 'Add evidence, then drag it to the right panel (or use the ＋ − ? buttons).')}</p>
            <div className="row nowrap"><input type="text" value={newEv} onChange={(e) => setNewEv(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addEv()} placeholder={t('Bir kanıt veya bilgi…', 'A piece of evidence…')} /><Btn onClick={addEv}><Plus /></Btn></div>
            {items.some((i) => i.lane === 'pool') && <div className="lane" style={{ marginTop: 8 }}><h4>{t('Sınıflandırılmamış', 'Unsorted')}</h4>{items.filter((i) => i.lane === 'pool').map((i) => <div key={i.id} className="ev" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', i.id)}><span className="grow">{i.text}</span><button className="btn ghost sm" onClick={() => move(i.id, 'for')}>＋</button><button className="btn ghost sm" onClick={() => move(i.id, 'against')}>－</button><button className="btn ghost sm" onClick={() => move(i.id, 'unknown')}>?</button></div>)}</div>}
            <div className="sp" />
            <div className="court">{lane('for', t('Düşünceyi destekleyen kanıt', 'Evidence supporting the thought'))}{lane('against', t('Düşünceye karşı kanıt', 'Evidence against the thought'))}{lane('unknown', t('Bilinmeyen / belirsiz', 'Unknown or uncertain'))}</div>
            <h4 style={{ marginTop: 12 }}>{t('Sokratik sorular', 'Socratic questions')}</h4>
            <ul className="small">{SOCRATIC.map((q, i) => <li key={i}>{tx(q)}</li>)}</ul>
            <div className="row"><Btn kind="pri" onClick={() => setStep(3)}>{t('Devam', 'Continue')}</Btn>{aiOk && <Btn onClick={() => aiHelp('socratic')} disabled={aiBusy}><Sparkles />{t('AI Sokratik yardım', 'AI Socratic help')}</Btn>}</div>
          </Card>
        )}
        {step === 3 && (
          <Card>
            <h3>{t('Bilişsel ayrışma', 'Cognitive defusion')}</h3>
            <p className="muted small">{t('Düşünceyi değiştirmeye çalışmadan onunla arana mesafe koy.', 'Put distance between you and the thought without trying to change it.')}</p>
            <div className="lbl">{t('Orijinal cümle', 'Original sentence')}</div>
            <div className="morph orig">{defusion[0]}</div>
            {defStep > 0 && <><div className="lbl" style={{ marginTop: 10 }}>{t('Mesafeli hâli', 'With distance')}</div>
            {defusion.slice(1, defStep + 1).map((d, i) => <div key={i} className="morph">{d}</div>)}</>}
            <div className="row" style={{ marginTop: 10 }}>{defStep < 3 ? <Btn kind="pri" onClick={() => setDefStep(defStep + 1)}>{t('Bir adım uzaklaş', 'Step back once more')}</Btn> : <Btn kind="pri" onClick={() => setStep(4)}>{t('Adil iç sese geç', 'Go to the fair voice')}</Btn>}{defStep > 0 && defStep < 3 && <Btn onClick={() => setStep(4)}>{t('Bu kadar yeter, devam et', 'That\'s enough, continue')}</Btn>}<Btn kind="ghost" onClick={() => setDefStep(0)}>{t('Baştan', 'Restart')}</Btn></div>
          </Card>
        )}
        {step === 4 && (
          <Card>
            <h3>{t('Adil iç ses', 'The fair inner voice')}</h3>
            <p className="muted small">{t('Yapay olumlama yok ("Ben mükemmelim" gibi). Gerçekçi, dengeli ve nazik bir cümle.', 'No empty affirmations ("I\'m perfect"). A realistic, balanced, kind sentence.')}</p>
            <div className="col" style={{ gap: 6 }}>{fairTemplates.map((f, i) => <Card key={i} className="tight p2" onClick={() => setFair(f)}>{f}</Card>)}</div>
            <label className="lbl">{t('Kendi cümlen', 'Your own sentence')}</label>
            <DraftArea value={fair} onChange={setFair} rows={3} />
            <div className="row" style={{ marginTop: 10 }}><Btn kind="pri" onClick={() => setStep(5)}>{t('Devam', 'Continue')}</Btn>{aiOk && <Btn onClick={() => aiHelp('fair')} disabled={aiBusy}><Sparkles />{t('AI dengeli alternatif', 'AI balanced alternatives')}</Btn>}</div>
          </Card>
        )}
        {step === 5 && (
          <Card>
            <h3>{t('Son değerlendirme', 'Final check')}</h3>
            <Slider label={t('Şimdi bu düşünceye ne kadar inanıyorsun?', 'How much do you believe it now?')} value={after} onChange={setAfter} />
            {before != null && after != null && <Note kind={after < before ? 'teal' : 'violet'}>{after < before ? t(`İnanç ${before} → ${after}.`, `Belief ${before} → ${after}.`) : t('İnanç değişmedi ya da arttı; bu da değerli bir bilgi. Ayrışma inancı düşürmekten çok düşüncenin davranış üzerindeki gücünü azaltmayı hedefler.', 'Belief didn\'t drop or rose — useful information too. Defusion aims less at lowering belief and more at reducing the thought\'s pull on behaviour.')}</Note>}
            <div className="row" style={{ marginTop: 10 }}><Btn kind="pri" onClick={save}>{t('Kaydet', 'Save')}</Btn></div>
          </Card>
        )}
      </div>
      <div className="col">
        {aiText && <Card><h3><Sparkles size={16} /> AI</h3><MD text={aiText} /><p className="dim small">{t('AI önerileri teşhis değildir; sana uymayanı reddet.', 'AI suggestions are not diagnoses; discard what doesn\'t fit.')}</p></Card>}
        <Card><h3>{t('Bu aşamada ne oluyor?', 'What\'s happening at this stage?')}</h3>
          <p className="small muted">{[
            t('Düşünceyi, duyguyu, gerçeği ve tahmini ayırmak bilişsel yeniden yapılandırmanın temelidir.', 'Separating thought, feeling, fact and prediction is the basis of cognitive restructuring.'),
            t('Bilişsel çarpıtmaları adlandırmak (Beck geleneği) düşünceyle mesafe kurmayı kolaylaştırır.', 'Naming distortions (Beck tradition) helps create distance from the thought.'),
            t('Kanıta bakmak, duygusal kesinlik ile gerçek bilgi arasındaki farkı görünür kılar. "Bilinmeyen" paneli belirsizliği dürüstçe tutar.', 'Weighing evidence reveals the gap between emotional certainty and information. The "unknown" panel keeps uncertainty honest.'),
            t('ACT\'deki ayrışma, düşünceyle ilişkiyi değiştirir; düşünce kalabilir ama direksiyonu ona vermezsin.', 'ACT defusion changes your relationship to the thought; it may stay, but it doesn\'t drive.'),
            t('Öz şefkat (Neff, 2003): nezaket, ortak insanlık, farkındalık. Gerçeği inkâr etmeden nazik olmak.', 'Self-compassion (Neff, 2003): kindness, common humanity, mindfulness. Kind without denying reality.'),
            t('Önce/sonra inanç puanı, ilerlemeyi takip etmene yardımcı olur; tek bir oturum belirleyici değildir.', 'Before/after belief ratings help you track change; no single session is decisive.'),
          ][step]}</p>
        </Card>
      </div>
    </div>
  );
}

function CriticHistory() {
  const s = useStore();
  const [edit, setEdit] = useState<string | null>(null);
  const th = [...s.thoughts].reverse();
  if (!th.length) return <p className="muted">{t('Henüz kayıt yok. Laboratuvarda ilk düşünceni çalış.', 'No records yet. Work your first thought in the lab.')}</p>;
  const topThoughts = freq(s.thoughts.map((x) => x.text.toLowerCase().trim())).slice(0, 6);
  const ctx = freq(s.thoughts.map((x) => x.context || '—'));
  const dist = freq(s.thoughts.flatMap((x) => x.distortions));
  const deltas = s.thoughts.filter((x) => x.beliefBefore != null && x.beliefAfter != null).map((x) => (x.beliefBefore as number) - (x.beliefAfter as number));
  return (
    <div className="col">
      <div className="grid">
        <Card><h3>{t('En sık tekrar eden düşünceler', 'Most repeated thoughts')}</h3>{topThoughts.map(([k, n]) => <div key={k} className="row between small"><span>“{k}”</span><span className="badge">{n}</span></div>)}</Card>
        <Card><h3>{t('Hangi ortamlarda yoğunlaşıyor', 'Where it intensifies')}</h3>{ctx.map(([k, n]) => <div key={k} className="row between small"><span>{CONTEXTS.find((c) => c[0] === k) ? t(CONTEXTS.find((c) => c[0] === k)![1], CONTEXTS.find((c) => c[0] === k)![2]) : k}</span><span className="badge">{n}</span></div>)}</Card>
        <Card><h3>{t('Olası kalıplar (senin seçimlerin)', 'Possible patterns (your picks)')}</h3>{dist.length ? dist.map(([k, n]) => <div key={k} className="row between small"><span>{tx(distortion(k)?.name)}</span><span className="badge">{n}</span></div>) : <span className="dim">—</span>}</Card>
        <Card><h3>{t('İnanma oranındaki değişim', 'Change in belief')}</h3><p>{deltas.length ? t(`Ortalama ${Math.round(mean(deltas)!)} puan düşüş (n=${deltas.length})`, `Average drop ${Math.round(mean(deltas)!)} points (n=${deltas.length})`) : '—'}</p><span className="dim small">{t('Küçük örneklemde kesin sonuç çıkarma.', 'Don\'t draw firm conclusions from small samples.')}</span></Card>
      </div>
      {th.map((x) => (
        <Card key={x.id}>
          <div className="row between top"><div><strong>“{x.text}”</strong><div className="dim small">{fmtDate(x.ts, true)}{x.situation ? ' · ' + x.situation : ''}</div></div>
            <div className="row" style={{ gap: 2 }}><button className="iconbtn" onClick={() => setEdit(edit === x.id ? null : x.id)} title={t('Düzenle', 'Edit')}><Pencil size={16} /></button><button className="iconbtn" onClick={() => window.confirm(t('Bu kayıt silinsin mi?', 'Delete this record?')) && update((st) => { st.thoughts = st.thoughts.filter((y) => y.id !== x.id); })} title={t('Sil', 'Delete')}><Trash2 size={16} /></button></div></div>
          {edit === x.id ? (
            <div className="col"><input type="text" defaultValue={x.text} onBlur={(e) => update((st) => { const r = st.thoughts.find((y) => y.id === x.id); if (r) r.text = e.target.value; })} /><textarea defaultValue={x.fairVoice} onBlur={(e) => update((st) => { const r = st.thoughts.find((y) => y.id === x.id); if (r) r.fairVoice = e.target.value; })} /></div>
          ) : (
            <div className="small">
              {x.distortions.length > 0 && <div className="row" style={{ margin: '4px 0' }}>{x.distortions.map((d) => <Chip key={d}>{tx(distortion(d)?.name)}</Chip>)}</div>}
              {x.fairVoice && <p><span className="dim">{t('Adil ses:', 'Fair voice:')}</span> {x.fairVoice}</p>}
              {x.beliefBefore != null && <span className="dim">{t('İnanç', 'Belief')}: {x.beliefBefore} → {x.beliefAfter ?? '—'}</span>}
            </div>
          )}
        </Card>
      ))}
    </div>
  );
}
