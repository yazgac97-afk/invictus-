import { useEffect, useState } from 'react';
import { Sparkles, Plus } from 'lucide-react';
import { S, update, uid, useStore } from '../core/store';
import { t, tx } from '../core/i18n';
import { VALUES, ASSERT_SITUATIONS } from '../content/misc';
import { ask, aiReady, AIError } from '../core/ai';
import { Btn, Card, Chip, Note, Tabs, DraftArea, crisisCheck, openCrisis, toast, MD } from '../ui/kit';

const TOPICS: [string, string, string, string][] = [
  ['Koşullu öz değer', 'Conditional self-worth', 'Değerini başarıya veya beğenilmeye bağlamak, her sosyal anı bir sınava çevirir.', 'Tying worth to success or approval turns every social moment into a test.'],
  ['Dış onay', 'External validation', 'Onay güzeldir; ama yönünü belirleyen tek pusula olursa özgürlük azalır.', 'Approval is nice; as your only compass, it shrinks your freedom.'],
  ['Sosyal karşılaştırma', 'Social comparison', 'Başkalarının vitrinini kendi mutfağınla karşılaştırmak adil bir karşılaştırma değildir.', 'Comparing others\' shop window with your kitchen isn\'t a fair comparison.'],
  ['Otantiklik', 'Authenticity', 'Kendin olmak, herkesin seni sevmesini değil, doğru insanların seni bulmasını sağlar.', 'Being yourself doesn\'t make everyone like you; it lets the right people find you.'],
  ['Kişisel değerler', 'Personal values', 'Değerler, kaygı varken bile yön gösteren bir pusuladır.', 'Values are a compass even when anxiety is present.'],
  ['Öz saygı', 'Self-respect', 'Reddedildiğinde bile kendine nasıl davrandığın senin elindedir.', 'How you treat yourself, even when rejected, is up to you.'],
  ['Sınırlar', 'Boundaries', 'Sınır koymak bencillik değil; ilişkinin sürdürülebilirliği içindir.', 'Boundaries aren\'t selfish; they keep relationships sustainable.'],
  ['Özerklik', 'Autonomy', 'Kararlarını kendi değerlerinle vermek, onay arayışını zayıflatır.', 'Deciding by your own values weakens approval-seeking.'],
  ['Assertiveness', 'Assertiveness', 'Pasif ve agresif arasında üçüncü yol: net, dürüst, saygılı.', 'The third way between passive and aggressive: clear, honest, respectful.'],
];

export default function Confidence() {
  useStore();
  const [tab, setTab] = useState<'values' | 'assert' | 'topics'>('values');
  return (
    <div className="wrap">
      <h1>{t('Onaysız özgüven', 'Confidence without approval')}</h1>
      <p className="muted">{t('Özgüveni başkalarının seni beğenmesiyle eşitlemeyen bir yaklaşım.', 'An approach that doesn\'t equate confidence with being liked.')}</p>
      <Tabs tabs={[['values', t('Değer kaşifi', 'Values explorer')], ['assert', t('Assertiveness simülatörü', 'Assertiveness simulator')], ['topics', t('Konular', 'Topics')]]} value={tab} onChange={setTab} />
      {tab === 'values' && <Values />}
      {tab === 'assert' && <Assert />}
      {tab === 'topics' && <div className="grid">{TOPICS.map(([a, b, c, d]) => <Card key={a}><h3>{t(a, b)}</h3><p className="muted small">{t(c, d)}</p></Card>)}</div>}
    </div>
  );
}

function Values() {
  const s = useStore();
  const [custom, setCustom] = useState('');
  const [plan, setPlan] = useState('');
  const chosen = new Set(s.values);
  const all = [...VALUES.map((v) => ({ id: v.id, label: tx(v.label) })), ...s.customValues.map((c) => ({ id: c, label: c }))];
  const toggle = (id: string) => update((st) => { st.values = chosen.has(id) ? st.values.filter((x) => x !== id) : [...st.values, id]; });
  const valueActions = s.notes.filter((n) => n.tags.includes('value-action'));
  return (
    <div className="grid two" style={{ alignItems: 'start' }}>
      <Card>
        <h3>{t('Senin için önemli olan değerler', 'Values that matter to you')}</h3>
        <div className="row">{all.map((v) => <Chip key={v.id} on={chosen.has(v.id)} onClick={() => toggle(v.id)}>{v.label}</Chip>)}</div>
        <div className="row nowrap" style={{ marginTop: 10 }}><input type="text" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={t('Kendi değerin…', 'Your own value…')} /><Btn onClick={() => { if (custom.trim()) { update((st) => { st.customValues.push(custom.trim()); st.values.push(custom.trim()); }); setCustom(''); } }}><Plus /></Btn></div>
      </Card>
      <Card>
        <h3>{t('Bugünkü davranışı değerine bağla', 'Link today\'s behaviour to a value')}</h3>
        <p className="dim small">{t('Örnek: "Bugün kaygılı olmama rağmen yeni biriyle tanışmak istiyorum çünkü merak ve insani bağlantı benim için önemli."', 'Example: "Today, despite anxiety, I want to meet someone new because curiosity and human connection matter to me."')}</p>
        <DraftArea value={plan} onChange={setPlan} rows={3} placeholder={t('Bugün … istiyorum çünkü … benim için önemli.', 'Today I want to … because … matters to me.')} />
        <Btn kind="pri" style={{ marginTop: 8 }} onClick={() => { if (!plan.trim() || crisisCheck(plan)) return; update((st) => { st.notes.push({ id: uid(), ts: Date.now(), updated: Date.now(), title: t('Değer eylemi', 'Values action'), body: plan, folder: t('Değerler', 'Values'), tags: ['value-action', ...st.values.slice(0, 3)] }); }); setPlan(''); toast(t('Kaydedildi', 'Saved')); }}>{t('Kaydet', 'Save')}</Btn>
        {valueActions.slice(-4).reverse().map((n) => <p key={n.id} className="small" style={{ marginTop: 8 }}>• {n.body}</p>)}
      </Card>
    </div>
  );
}

function Assert() {
  const [id, setId] = useState(ASSERT_SITUATIONS[0].id);
  const sit = ASSERT_SITUATIONS.find((x) => x.id === id)!;
  const [own, setOwn] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [style, setStyle] = useState('');
  const [aiOk, setAiOk] = useState(false);
  const [ai, setAi] = useState('');
  useEffect(() => { void aiReady().then(setAiOk); }, []);
  const feedback = async () => {
    try { const r = await ask({ mode: 'professor', purpose: 'assertiveness-feedback', useContext: false, messages: [{ role: 'user', content: `Situation: ${sit.scene.en}. My reply: "${own}". Classify it as passive, aggressive or assertive with one reason, and suggest one assertive rewrite. Be brief and kind.` }], onDelta: setAi }); setAi(r.text); }
    catch (e: any) { if (e instanceof AIError && e.kind === 'crisis') openCrisis(); else setAi('⚠ ' + e.message); }
  };
  return (
    <div className="grid two" style={{ alignItems: 'start' }}>
      <div className="col">
        <div className="row">{ASSERT_SITUATIONS.map((x) => <Chip key={x.id} on={x.id === id} onClick={() => { setId(x.id); setRevealed(false); setOwn(''); setStyle(''); setAi(''); }}>{tx(x.title)}</Chip>)}</div>
        <Card>
          <h3>{tx(sit.title)}</h3><p>{tx(sit.scene)}</p>
          <label className="lbl">{t('Sen ne derdin?', 'What would you say?')}</label>
          <DraftArea value={own} onChange={setOwn} rows={2} />
          <div className="row" style={{ marginTop: 8 }}><Btn kind="pri" onClick={() => setRevealed(true)}>{t('Üç tarzı karşılaştır', 'Compare the three styles')}</Btn>{aiOk && own && <Btn onClick={feedback}><Sparkles />{t('AI geri bildirimi', 'AI feedback')}</Btn>}</div>
        </Card>
      </div>
      <div className="col">
        {revealed && <Card>
          <div className="msg" style={{ maxWidth: '100%', background: 'var(--p2)', border: '1px solid var(--bd)' }}><div className="who">{t('Pasif', 'Passive')}</div>{tx(sit.passive)}</div>
          <div className="msg critic" style={{ maxWidth: '100%', marginTop: 8 }}><div className="who">{t('Agresif', 'Aggressive')}</div>{tx(sit.aggressive)}</div>
          <div className="msg compassion" style={{ maxWidth: '100%', marginTop: 8 }}><div className="who">Assertive</div>{tx(sit.assertive)}</div>
          <p className="small muted" style={{ marginTop: 10 }}>{t('Assertive cümle: kendi ihtiyacını net söyler, karşındakini suçlamaz, çoğu zaman bir alternatif veya istek içerir.', 'An assertive line states your need clearly, doesn\'t blame, and often includes an alternative or request.')}</p>
          <label className="lbl">{t('Kendi cevabın hangi tarza daha yakın?', 'Which style is your reply closest to?')}</label>
          <div className="row">{[['passive', 'Pasif', 'Passive'], ['aggressive', 'Agresif', 'Aggressive'], ['assertive', 'Assertive', 'Assertive']].map(([k, a, b]) => <Chip key={k} on={style === k} onClick={() => setStyle(k)}>{t(a, b)}</Chip>)}</div>
          <Btn kind="pri" style={{ marginTop: 8 }} onClick={() => { update((st) => { st.assert.push({ id: uid(), ts: Date.now(), situation: id, own, style }); }); toast(t('Kaydedildi', 'Saved')); }}>{t('Kaydet', 'Save')}</Btn>
        </Card>}
        {ai && <Card><MD text={ai} /></Card>}
      </div>
    </div>
  );
}
