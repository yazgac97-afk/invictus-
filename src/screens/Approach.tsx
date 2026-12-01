import { useState } from 'react';
import { Shuffle, Wind, Play } from 'lucide-react';
import { S, update, uid, useStore, setLast } from '../core/store';
import { t, tx } from '../core/i18n';
import { go } from '../core/router';
import { APPROACH_MODULES, APPROACH_SCENARIOS, type Branch } from '../content/misc';
import { SimChat } from './Sim';
import { env as getEnv } from '../content/social';
import { Btn, Card, Chip, Note, Slider, DraftArea, useDraft, crisisCheck, toast, Tabs } from '../ui/kit';

const CRITERIA: [string, string, string][] = [['values', 'Kendi değerlerime uygun davrandım', 'I acted in line with my values'], ['respect', 'Saygılıydım ve sınırlara dikkat ettim', 'I was respectful and mindful of boundaries'], ['natural', 'Doğal davrandım', 'I acted naturally'], ['brave', 'Cesurdum', 'I was brave']];

export default function Approach() {
  useStore();
  const [tab, setTab] = useState<'scenarios' | 'modules' | 'live'>('scenarios');
  return (
    <div className="wrap">
      <h1>{t('Yaklaşma Kaygısı Laboratuvarı', 'Approach Anxiety Lab')}</h1>
      <Note kind="violet">{t('Bu modül kimseyi etkilemek veya ikna etmek için manipülasyon öğretmez. Amaç: karşındakini idealize etmeden normal bir insan olarak görmek, ilgini saygıyla ifade etmek, "hayır"ı kabul etmek ve kendi değerini karşındakinin tepkisine bağlamamak. Başarı ölçütü: değerlerine uygun, saygılı, doğal ve cesur davranabildin mi?', 'This module never teaches manipulation to impress or persuade anyone. The aim: see the other person as an ordinary human rather than an ideal, express interest respectfully, accept "no", and not tie your worth to their reaction. Success criterion: did you act respectfully, naturally and bravely, in line with your values?')}</Note>
      <div className="sp" />
      <Tabs tabs={[['scenarios', t('Dallanan senaryolar', 'Branching scenarios')], ['modules', t('16 eğitim modülü', '16 training modules')], ['live', t('Canlı simülasyon', 'Live simulation')]]} value={tab} onChange={setTab} />
      {tab === 'scenarios' && <Scenarios />}
      {tab === 'modules' && (
        <div className="col" style={{ gap: 8 }}>
          {APPROACH_MODULES.map((m, i) => (
            <details key={m.id}><summary>{i + 1}. {tx(m.title)}</summary><p>{tx(m.idea)}</p><p className="muted"><strong>{t('Pratik:', 'Practice:')}</strong> {tx(m.practice)}</p></details>
          ))}
        </div>
      )}
      {tab === 'live' && <LiveApproach />}
    </div>
  );
}

function Scenarios() {
  const [sid, setSid] = useState(APPROACH_SCENARIOS[0].id);
  const sc = APPROACH_SCENARIOS.find((x) => x.id === sid)!;
  const [choice, setChoice] = useState<number | null>(null);
  const [line, setLine, clearLine] = useDraft('approach-line-' + sid);
  const [branch, setBranch] = useState<Branch | null>(null);
  const [response, setResponse] = useState('');
  const [rating, setRating] = useState<Record<string, number | null>>({ values: null, respect: null, natural: null, brave: null });
  const pickBranch = (b?: Branch) => setBranch(b || sc.branches[Math.floor(Math.random() * sc.branches.length)]);
  const save = () => {
    if (crisisCheck(line + ' ' + response)) return;
    update((s) => { s.sims.push({ id: uid(), ts: Date.now(), env: sid, persona: branch?.id || '-', mode: 'scenario', lab: 'approach', ended: true, turns: [{ role: 'user', text: line || tx(sc.choices[choice ?? 0]), ts: Date.now() }, { role: 'npc', text: branch ? tx(branch.reply) : '', ts: Date.now() }, ...(response ? [{ role: 'user' as const, text: response, ts: Date.now() }] : [])], post: { values: Object.fromEntries(Object.entries(rating).filter(([, v]) => v != null)) as Record<string, number> } }); });
    clearLine(); setResponse(''); setBranch(null); setChoice(null);
    setLast('/approach', t('Yaklaşma laboratuvarı', 'Approach lab'));
    toast(t('Kaydedildi. Sonuçtan bağımsız olarak cesaretini çalıştın.', 'Saved. You practised courage regardless of the outcome.'));
  };
  return (
    <div className="grid two" style={{ alignItems: 'start' }}>
      <div className="col">
        <div className="row">{APPROACH_SCENARIOS.map((x) => <Chip key={x.id} on={sid === x.id} onClick={() => { setSid(x.id); setChoice(null); setBranch(null); }}>{tx(x.setting).split('.')[0]}</Chip>)}</div>
        <Card>
          <h3>{t('Ortam', 'Setting')}</h3><p>{tx(sc.setting)}</p>
          <h4>{t('Otomatik düşünce', 'Automatic thought')}</h4><p className="muted">{tx(sc.thought)}</p>
          <h4>{t('Ne yapmak istersin?', 'What would you like to do?')}</h4>
          <div className="col" style={{ gap: 6 }}>{sc.choices.map((c, i) => <Btn key={i} kind={choice === i ? 'on' : undefined} onClick={() => setChoice(i)} style={{ justifyContent: 'flex-start' }}>{tx(c)}</Btn>)}</div>
          {choice != null && /grounding|dikkatini/i.test(sc.choices[choice].tr) && <Note kind="teal"><Wind size={14} /> {t('Kısa grounding: ayaklarını hisset, çevrende üç şeyi say, nefesini zorlamadan izle. Sonra istersen bir cümle dene.', 'Brief grounding: feel your feet, name three things around you, watch your breath without forcing. Then try a line if you like.')} <Btn size="sm" onClick={() => go('/calm?d=30')}>30 {t('sn', 's')}</Btn></Note>}
          {choice != null && /(atla|Skip|devam etmek|Carry on|Sessiz|quiet)/i.test(tx(sc.choices[choice])) && <Note kind="violet">{t('Bu da geçerli bir seçim; her durum bir görev değildir. İstersen kaçınmanın kısa ve uzun vadeli etkisini not edebilirsin.', 'That\'s a valid choice too; not every moment is a task. You might note the short- and long-term effect of avoiding.')}</Note>}
          {choice != null && <>
            <label className="lbl">{t('Ne söylerdin? (kendi cümlen)', 'What would you say? (your own line)')}</label>
            <DraftArea value={line} onChange={setLine} rows={2} />
            <div className="row" style={{ marginTop: 8 }}><Btn kind="pri" onClick={() => pickBranch()}><Shuffle />{t('Gerçekçi bir tepki gör', 'See a realistic reaction')}</Btn></div>
            <div className="row small" style={{ marginTop: 6 }}><span className="dim">{t('veya bir sonucu çalış:', 'or practise an outcome:')}</span>{sc.branches.map((b) => <Chip key={b.id} on={branch?.id === b.id} onClick={() => pickBranch(b)}>{tx(b.label)}</Chip>)}</div>
          </>}
        </Card>
      </div>
      <div className="col">
        {branch ? (
          <Card>
            <span className="badge">{tx(branch.label)}</span>
            <div className="msg npc" style={{ marginTop: 8 }}>{tx(branch.reply)}<div className="obs">{t('Gözlemlenebilir:', 'Observable:')} {tx(branch.observable)}</div></div>
            <h4 style={{ marginTop: 10 }}>{t('Sağlıklı devam seçenekleri', 'Healthy ways to continue')}</h4><ul className="small">{branch.good.map((g, i) => <li key={i}>{tx(g)}</li>)}</ul>
            <h4>{t('Kaçınılacaklar', 'Avoid')}</h4><ul className="small">{branch.avoid.map((g, i) => <li key={i}>{tx(g)}</li>)}</ul>
            <label className="lbl">{t('Senin cevabın', 'Your response')}</label>
            <DraftArea value={response} onChange={setResponse} rows={2} />
            <h4 style={{ marginTop: 10 }}>{t('Başarı ölçütü (sonuçtan bağımsız)', 'Success criterion (independent of outcome)')}</h4>
            {CRITERIA.map(([k, a, b]) => <Slider key={k} label={t(a, b)} value={rating[k]} onChange={(v) => setRating({ ...rating, [k]: v })} />)}
            <Btn kind="pri" onClick={save}>{t('Kaydet', 'Save')}</Btn>
          </Card>
        ) : <Card><h3>{t('Neden farklı sonuçlar?', 'Why different outcomes?')}</h3><p className="muted small">{t('Aynı nazik cümle bir kişide sohbet açar, diğerinde kısa bir cevap alır. İnsanların ruh hali, zamanı, ilişki durumu ve tercihleri farklıdır. Her sonucu ayrı çalışmak, sonucun kontrolünde olmadığını; davranışının ise kontrolünde olduğunu öğretir.', 'The same kind line opens a chat with one person and gets a short reply from another. Mood, time, relationship status and preferences differ. Practising each outcome teaches that the outcome isn\'t yours to control — your behaviour is.')}</p></Card>}
      </div>
    </div>
  );
}

function LiveApproach() {
  const [run, setRun] = useState<number | null>(null);
  const [env, setEnv] = useState('bookstore');
  return (
    <div className="col">
      <p className="muted">{t('Gerçekçi tepkilerle serbest pratik. Karakter rastgele seçilir; ilgisiz veya meşgul olabilir.', 'Free practice with realistic reactions. The character is random; they may be uninterested or busy.')}</p>
      <div className="row">{['bookstore', 'gallery', 'coffee', 'karakoy-gallery', 'nisantasi-books', 'language', 'bebek-cafe'].map((e) => <Chip key={e} on={env === e} onClick={() => setEnv(e)}>{tx(getEnv(e).name)}</Chip>)}<Btn kind="pri" onClick={() => setRun(Date.now())}><Play />{t('Başlat', 'Start')}</Btn></div>
      {run && <SimChat key={run} envId={env} personaId={['friendly', 'reserved', 'busy', 'disinterested', 'shy', 'curious', 'neutral'][Math.floor(Math.random() * 7)]} mode="guided" lab="approach" />}
    </div>
  );
}

const REJECTIONS: [string, string, string, string][] = [
  ['invite', 'Bir davetin kabul edilmemesi', 'An invitation declined', '"Teşekkürler ama bu hafta sonu müsait değilim." (alternatif önermedi)'],
  ['short', 'Bir sohbetin kısa sürmesi', 'A conversation that stays short', '"Hı hı, evet." (telefonuna döner)'],
  ['unanswered', 'Bir mesajın cevapsız kalması', 'A message left unanswered', '(Mesaj iletildi. 2 gün geçti, cevap yok.)'],
  ['offer', 'Bir teklifin reddedilmesi', 'A proposal turned down', '"Bu fikri şimdilik uygulamayacağız."'],
  ['idea', 'Bir fikre katılınmaması', 'Someone disagrees with your idea', '"Bence bu pek mantıklı değil."'],
  ['meeting', 'Bir buluşmanın gerçekleşmemesi', 'A meet-up that falls through', '"Kusura bakma, bugün gelemeyeceğim."'],
  ['busy', 'Birinin meşgul olduğunu söylemesi', 'Someone says they\'re busy', '"Şu an biraz meşgulüm."'],
  ['romantic', 'Karşılıklı romantik ilginin olmaması', 'No mutual romantic interest', '"Seninle konuşmak güzel ama seni o şekilde görmüyorum."'],
];
const REJ_EN: Record<string, string> = { invite: '"Thanks, but I\'m not free this weekend." (no alternative offered)', short: '"Mm-hm, yeah." (turns to phone)', unanswered: '(Message delivered. Two days, no reply.)', offer: '"We won\'t go ahead with this idea for now."', idea: '"I don\'t think that makes much sense."', meeting: '"Sorry, I can\'t make it today."', busy: '"I\'m a bit busy right now."', romantic: '"I enjoy talking with you, but I don\'t see you that way."' };
const POST_Q: [string, string][] = [['Gerçekte ne oldu?', 'What actually happened?'], ['İlk düşüncen neydi?', 'What was your first thought?'], ['Hangi kısım seni rahatsız etti?', 'Which part bothered you?'], ['Kendine ne söyledin?', 'What did you tell yourself?'], ['Daha dengeli bir yorum nasıl olabilir?', 'What would a more balanced interpretation be?'], ['Karşı tarafın tepkisi hakkında kesin olarak ne biliyoruz?', 'What do we know for sure about their reaction?'], ['Neyi bilmiyoruz?', 'What don\'t we know?'], ['Bununla başa çıkabildin mi?', 'Were you able to cope with it?']];

export function RejectionLab() {
  useStore();
  const [type, setType] = useState<string | null>(null);
  const [stage, setStage] = useState<'pre' | 'event' | 'post'>('pre');
  const [pre, setPre] = useState<Record<string, number | null>>({ anxiety: 50, prob: 70, cope: 50 });
  const [feared, setFeared] = useState('');
  const [answers, setAnswers] = useState<string[]>(POST_Q.map(() => ''));
  const r = REJECTIONS.find((x) => x[0] === type);
  const save = () => {
    if (crisisCheck(feared + answers.join(' '))) return;
    update((s) => { s.sims.push({ id: uid(), ts: Date.now(), env: 'rejection:' + type, persona: '-', mode: 'rejection', lab: 'rejection', ended: true, turns: answers.map((a, i) => ({ role: 'user', text: `${tx({ tr: POST_Q[i][0], en: POST_Q[i][1] })} ${a}`, ts: Date.now() })), pre: { anxiety: pre.anxiety ?? undefined, prediction: `${feared} (p=${pre.prob}%, cope=${pre.cope})` } }); });
    toast(t('Reddedilme deneyi kaydedildi', 'Rejection practice saved'));
    setType(null); setStage('pre'); setAnswers(POST_Q.map(() => '')); setFeared('');
  };
  return (
    <div className="wrap">
      <h1>{t('Reddedilme Dayanıklılığı Laboratuvarı', 'Rejection Resilience Lab')}</h1>
      <p className="muted">{t('Reddedilme türlerini güvenli bir ortamda, kademeli olarak çalış. Gerçek hayat deneyleri her zaman doğal ve etik olmalı: kimseyi bilerek rahatsız etmek, utandırmak veya sınırlarını zorlamak yok.', 'Practise types of rejection gradually in a safe space. Real-life experiments must always be natural and ethical: never deliberately bothering, embarrassing or pushing anyone\'s boundaries.')}</p>
      {!type ? <div className="grid">{REJECTIONS.map(([id, a, b]) => <Card key={id} onClick={() => setType(id)}><strong>{t(a, b)}</strong></Card>)}</div> : (
        <Card>
          <h3>{t(r![1], r![2])}</h3>
          {stage === 'pre' && <>
            <Slider label={t('Beklenen kaygı', 'Expected anxiety')} value={pre.anxiety} onChange={(v) => setPre({ ...pre, anxiety: v })} />
            <label className="lbl">{t('Beklenen olumsuz sonuç', 'Expected negative outcome')}</label>
            <DraftArea value={feared} onChange={setFeared} rows={2} placeholder={t('Örn. "Kendimi değersiz hissedeceğim ve günlerce düşüneceğim."', 'e.g. "I\'ll feel worthless and think about it for days."')} />
            <Slider label={t('Bu sonucun gerçekleşme olasılığı (öznel %)', 'Subjective probability of that outcome (%)')} value={pre.prob} onChange={(v) => setPre({ ...pre, prob: v })} />
            <Slider label={t('Gerçekleşirse başa çıkabilme güvenin', 'Confidence you could cope if it happened')} value={pre.cope} onChange={(v) => setPre({ ...pre, cope: v })} />
            <Btn kind="pri" onClick={() => setStage('event')}>{t('Simülasyonu başlat', 'Start the simulation')}</Btn>
          </>}
          {stage === 'event' && <>
            <div className="msg npc" style={{ maxWidth: '100%' }}>{S().settings.lang === 'en' ? REJ_EN[type] : r![3]}</div>
            <p className="muted small" style={{ marginTop: 8 }}>{t('Bir an dur. Bedeninde ne oluyor? Zihnin ne söylüyor? Hemen bir şey yapmak zorunda değilsin.', 'Pause. What happens in your body? What does your mind say? You don\'t have to do anything right away.')}</p>
            <Btn kind="pri" onClick={() => setStage('post')}>{t('Değerlendirmeye geç', 'Go to reflection')}</Btn>
          </>}
          {stage === 'post' && <>
            {POST_Q.map((q, i) => <div key={i}><label className="lbl">{t(...q)}</label><textarea rows={2} value={answers[i]} onChange={(e) => setAnswers(answers.map((a, j) => (j === i ? e.target.value : a)))} /></div>)}
            <Note kind="teal">{t('Reddedilmek acıtabilir; ama bir kişinin tercihi senin değerini belirlemez. Başa çıkabildiğini görmek, bir sonraki denemeyi kolaylaştırır.', 'Rejection can sting, but one person\'s choice doesn\'t define your worth. Seeing that you can cope makes the next try easier.')}</Note>
            <div className="row" style={{ marginTop: 8 }}><Btn kind="pri" onClick={save}>{t('Kaydet', 'Save')}</Btn><Btn onClick={() => go('/games/rejection-recovery')}>{t('Toparlanma oyununu oyna', 'Play Rejection Recovery')}</Btn></div>
          </>}
          <div className="row" style={{ marginTop: 8 }}><Btn kind="ghost" onClick={() => { setType(null); setStage('pre'); }}>{t('Geri', 'Back')}</Btn></div>
        </Card>
      )}
    </div>
  );
}
