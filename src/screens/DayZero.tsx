import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { S, update, uid, useStore, CHECKIN_KEYS } from '../core/store';
import { t, tx, fmtDate } from '../core/i18n';
import { go } from '../core/router';
import { FEAR_CHAIN, CALM_STEPS, CHECKIN_Q } from '../content/misc';
import { MISSIONS, mission as getMission } from '../content/missions';
import { ENVS, PERSONAS } from '../content/social';
import { CheckinForm } from './Checkin';
import { SimChat } from './Sim';
import { MissionCard, MissionReflect } from './Missions';
import { transcriptStats } from '../engines/npc';
import { Btn, Card, Chip, Note, Progress, DraftArea, crisisCheck } from '../ui/kit';

const STEPS = [
  ['Psikolojik check-in', 'Psychological check-in', 3], ['Sinir sistemini düzenleme', 'Nervous system regulation', 3], ['Korkunun anatomisi', 'Fear dissection', 4],
  ['İlk sosyal simülasyon', 'First social simulation', 5], ['İlk gerçek hayat adımı', 'First real-world action', 5], ['Birinci gün raporu', 'Day One Report', 0],
] as const;
const FEARS: [string, string][] = [
  ['Bir kafede hoşlandığım bir kadını görüyorum ancak konuşmaya gidemiyorum.', 'I see a woman I like in a café but can\'t go and talk.'],
  ['Bir toplantıda fikrimi söylemek istiyorum ama susuyorum.', 'I want to speak up in a meeting but stay silent.'],
  ['Tanımadığım insanların olduğu bir partiye girmek.', 'Walking into a party full of strangers.'],
  ['Birini bir etkinliğe davet etmek ve "hayır" duymak.', 'Inviting someone and hearing "no".'],
];

export default function DayZero() {
  const s = useStore();
  const step = s.dayZero.step;
  const setStep = (n: number) => update((st) => { st.dayZero.step = n; });
  const [calmIdx, setCalmIdx] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);
  const [own, setOwn] = useState('');
  const [simKey] = useState(Date.now());
  const [simEnv] = useState(() => ENVS[Math.floor(Math.random() * 3)].id);
  const [simPersona] = useState(() => ['friendly', 'neutral', 'reserved', 'busy'][Math.floor(Math.random() * 4)]);
  const [reflectOpen, setReflectOpen] = useState(false);
  const chain = s.dayZero.chain;
  const mission = getMission(s.dayZero.missionId || '') || null;
  const calm = CALM_STEPS[1].steps;

  return (
    <div className="wrap" style={{ maxWidth: 900 }}>
      <h1>{t('Gün Sıfır protokolü', 'Day Zero protocol')}</h1>
      <p className="muted">{t('İlk 20 dakikada gerçekten bir şey yap, kendi mekanizmanı gör ve küçük bir davranışsal adım at. Her adım atlanabilir.', 'In the first 20 minutes, actually do something, see your own mechanism and take one small behavioural step. Every step can be skipped.')}</p>
      <div className="row" style={{ marginBottom: 8 }}>{STEPS.map(([tr, en], i) => <Chip key={i} on={i === step} onClick={() => setStep(i)}>{i + 1}. {t(tr, en)}</Chip>)}</div>
      <Progress v={(step / (STEPS.length - 1)) * 100} />
      <div className="sp" />

      {step === 0 && <Card><h2>{t('Dakika 0–3: Check-in', 'Minute 0–3: Check-in')}</h2><CheckinForm compact onSaved={(id) => update((st) => { st.dayZero.checkinId = id; st.dayZero.step = 1; })} /><div className="row" style={{ marginTop: 8 }}><Btn kind="ghost" onClick={() => setStep(1)}>{t('Atla', 'Skip')}</Btn></div></Card>}

      {step === 1 && (
        <Card style={{ textAlign: 'center' }}>
          <h2>{t('Dakika 3–6: Sinir sistemini düzenleme', 'Minute 3–6: Nervous system regulation')}</h2>
          <div className="breath">{t('zorlamadan', 'no forcing')}</div>
          <h3>{tx(calm[calmIdx])}</h3>
          <p className="dim small">{t('Nefes tutma zorunluluğu yok. Baş dönmesi veya rahatsızlık olursa hemen dur.', 'No breath-holding. If you feel dizzy or uncomfortable, stop at once.')}</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            {calmIdx < calm.length - 1 ? <Btn kind="pri" onClick={() => setCalmIdx(calmIdx + 1)}>{t('Sonraki', 'Next')} ({calmIdx + 1}/{calm.length})</Btn> : <Btn kind="pri" onClick={() => setStep(2)}>{t('Devam', 'Continue')}<ChevronRight /></Btn>}
            <Btn onClick={() => setStep(2)}>{t('Durdur / atla', 'Stop / skip')}</Btn>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <h2>{t('Dakika 6–10: Korkunun anatomisi', 'Minute 6–10: Fear dissection')}</h2>
          <p className="muted">{t('En çok korktuğun sosyal durumu seç ya da kendin yaz. Sonra döngünün her kutusuna tıkla ve kendi deneyimini ekle.', 'Pick the social situation you fear most, or write your own. Then click each box and add your own experience.')}</p>
          <div className="row" style={{ marginBottom: 10 }}>{FEARS.map((f, i) => <Chip key={i} on={s.dayZero.fear === t(...f)} onClick={() => update((st) => { st.dayZero.fear = t(...f); st.dayZero.chain.situation = t(...f); })}>{t(...f)}</Chip>)}</div>
          <div className="row nowrap"><input type="text" value={own} onChange={(e) => setOwn(e.target.value)} placeholder={t('Kendi durumun…', 'Your own situation…')} /><Btn onClick={() => { if (own.trim() && !crisisCheck(own)) update((st) => { st.dayZero.fear = own.trim(); st.dayZero.chain.situation = own.trim(); }); }}>{t('Kullan', 'Use')}</Btn></div>
          <div className="sp" />
          <div className="chain">
            {FEAR_CHAIN.map((b, i) => (
              <Card key={b.id} className="box tight p2" onClick={() => setEditing(b.id)} style={{ borderColor: chain[b.id] ? 'var(--acc)' : undefined }}>
                <div className="dim small">{i + 1}. {tx(b.label)} {i < FEAR_CHAIN.length - 1 ? '→' : '↺'}</div>
                {editing === b.id ? (
                  <textarea autoFocus rows={3} defaultValue={chain[b.id] || ''} placeholder={tx(b.hint)} onClick={(e) => e.stopPropagation()} onBlur={(e) => { const v = e.target.value; if (!crisisCheck(v)) update((st) => { st.dayZero.chain[b.id] = v; }); setEditing(null); }} />
                ) : <div style={{ minHeight: 44 }}>{chain[b.id] || <span className="dim">{tx(b.hint)}</span>}</div>}
              </Card>
            ))}
          </div>
          <div className="sp" />
          <Note kind="teal">{t('Döngünün kilit halkası kaçınma: kısa süreli rahatlama sağlar ama korkunun devam etmesini öğretir. Bugünkü küçük adımlar bu halkayı test edecek.', 'The key link is avoidance: short-term relief that teaches the fear to continue. Today\'s small steps will test that link.')}</Note>
          <div className="row" style={{ marginTop: 10 }}><Btn kind="pri" onClick={() => setStep(3)}>{t('Devam', 'Continue')}<ChevronRight /></Btn></div>
        </Card>
      )}

      {step === 3 && (
        <div className="col">
          <h2>{t('Dakika 10–15: İlk sosyal simülasyon', 'Minute 10–15: First social simulation')}</h2>
          <p className="muted">{t('Karşına gerçekçi ama kurgusal bir karakter çıkacak. Tepkinin olumlu olması gerekmiyor.', 'You\'ll meet a realistic but fictional character. The reaction doesn\'t have to be positive.')}</p>
          <SimChat key={simKey} envId={simEnv} personaId={simPersona} mode="guided" onEnd={(sess) => update((st) => { (st.dayZero as any).simId = sess.id; })} />
          <div className="row"><Btn kind="pri" onClick={() => setStep(4)}>{t('Devam', 'Continue')}<ChevronRight /></Btn></div>
        </div>
      )}

      {step === 4 && (
        <div className="col">
          <h2>{t('Dakika 15–20: İlk gerçek hayat adımı', 'Minute 15–20: First real-world action')}</h2>
          <p className="muted">{t('Kendi seviyene uygun, düşük zorluklu bir görev seç. Şimdi yapamıyorsan bugün içinde yapıp sonra değerlendirebilirsin.', 'Choose a low-difficulty task that fits you. If you can\'t do it now, do it later today and reflect afterwards.')}</p>
          <div className="row">{MISSIONS.filter((m) => m.difficulty <= 4).slice(0, 8).map((m) => <Chip key={m.id} on={mission?.id === m.id} onClick={() => update((st) => { st.dayZero.missionId = m.id; })}>{tx(m.title)}</Chip>)}</div>
          {mission && <MissionCard m={mission} compact />}
          {mission && !reflectOpen && <div className="row"><Btn kind="pri" onClick={() => setReflectOpen(true)}>{t('Yaptım, değerlendir', 'Done — reflect')}</Btn><Btn onClick={() => { update((st) => { st.missions.push({ id: uid(), ts: Date.now(), missionId: mission.id, status: 'active' }); st.dayZero.step = 5; }); }}>{t('Bugün içinde yapacağım', 'I\'ll do it later today')}</Btn></div>}
          {mission && reflectOpen && <MissionReflect m={mission} onDone={() => setStep(5)} />}
          <div className="row"><Btn kind="ghost" onClick={() => setStep(5)}>{t('Rapora geç', 'Go to report')}</Btn></div>
        </div>
      )}

      {step === 5 && <DayOneReport />}
    </div>
  );
}

function DayOneReport() {
  const s = useStore();
  const ci = s.checkins.find((c) => c.id === s.dayZero.checkinId) || [...s.checkins].reverse()[0];
  const sim = s.sims.find((x) => x.id === (s.dayZero as any).simId);
  const mlog = [...s.missions].reverse().find((m) => m.missionId === s.dayZero.missionId);
  const m = getMission(s.dayZero.missionId || '');
  const chainFilled = FEAR_CHAIN.filter((b) => s.dayZero.chain[b.id]).length;
  const st = sim ? transcriptStats(sim.turns) : null;
  const notBetter = mlog?.actual != null && mlog.expected != null && mlog.actual >= mlog.expected;
  const md = [
    `# ${t('Birinci gün raporu', 'Day One Report')} — ${fmtDate(Date.now())}`,
    `## ${t('Check-in', 'Check-in')}`,
    ci ? CHECKIN_KEYS.filter((k) => ci.values[k] != null).map((k) => `- ${tx(CHECKIN_Q[k])} **${ci.values[k]}**`).join('\n') : t('- Atlandı', '- Skipped'),
    `## ${t('Korku döngüsü', 'Fear loop')}`,
    FEAR_CHAIN.map((b) => `- **${tx(b.label)}:** ${s.dayZero.chain[b.id] || '—'}`).join('\n'),
    `## ${t('Simülasyon', 'Simulation')}`,
    st ? `- ${t('Cümle', 'Turns')}: ${st.userTurns}, ${t('açık soru', 'open questions')}: ${st.openQuestions}` : t('- Yapılmadı', '- Not done'),
    `## ${t('Gerçek hayat adımı', 'Real-world step')}`,
    m ? `- ${tx(m.title)} — ${mlog?.status === 'done' ? (mlog.actedDespite ? t('kaygıya rağmen yapıldı', 'done despite anxiety') : t('yapıldı', 'done')) : t('planlandı', 'planned')}` : t('- Seçilmedi', '- Not chosen'),
    mlog?.predicted ? `- ${t('Tahmin', 'Prediction')}: ${mlog.predicted}` : '', mlog?.happened ? `- ${t('Gerçekte', 'Actually')}: ${mlog.happened}` : '', mlog?.learned ? `- ${t('Öğrendiğim', 'Learned')}: ${mlog.learned}` : '',
    `## ${t('Dürüst not', 'Honest note')}`,
    notBetter ? t('Kaygı beklediğin kadar ya da daha yüksek oldu. Bu da gerçek bir veri; bunu gizlemiyoruz. Önemli olan, hareket edip etmediğin.', 'Anxiety was as high as or higher than expected. That\'s real data, and we don\'t hide it. What matters is whether you acted.') : t('Bugün kendini daha iyi hissetmediysen bu normal; tek bir gün gelişimin ölçüsü değildir.', 'If you didn\'t feel better today, that\'s normal; one day is not a measure of progress.'),
  ].filter(Boolean).join('\n\n');
  const save = () => {
    update((st) => {
      const id = uid();
      st.notes.push({ id, ts: Date.now(), updated: Date.now(), title: t('Birinci gün raporu', 'Day One Report'), body: md, folder: t('Raporlar', 'Reports'), tags: ['day-one'] });
      st.dayZero.done = true; st.dayZero.reportId = id;
    });
    go('/');
  };
  return (
    <Card>
      <h2>{t('Birinci gün raporu', 'Day One Report')}</h2>
      <dl className="kv">
        <dt>{t('Check-in', 'Check-in')}</dt><dd>{ci ? t('yapıldı', 'done') : t('atlandı', 'skipped')}</dd>
        <dt>{t('Korku döngüsü', 'Fear loop')}</dt><dd>{chainFilled}/{FEAR_CHAIN.length} {t('kutu', 'boxes')}</dd>
        <dt>{t('Simülasyon', 'Simulation')}</dt><dd>{st ? `${st.userTurns} ${t('cümle', 'turns')}` : t('yapılmadı', 'not done')}</dd>
        <dt>{t('Gerçek hayat adımı', 'Real-world step')}</dt><dd>{m ? tx(m.title) + ' — ' + (mlog?.status === 'done' ? '✓' : t('bekliyor', 'pending')) : '—'}</dd>
      </dl>
      <div className="sp" />
      <Note kind={notBetter ? 'violet' : 'teal'}>{notBetter ? t('Kaygın beklediğin kadar yüksekti ya da daha yüksekti. Bunu yapay bir başarı gibi göstermiyoruz: gerçek veri bu. Yine de denedin.', 'Your anxiety was as high or higher than expected. We won\'t dress this up as success — that\'s the real data. You still tried.') : t('İlk günün sonunda kendini daha iyi hissetmek zorunda değilsin. Bugün kendi döngünü gördün ve küçük bir adım seçtin.', 'You don\'t have to feel better at the end of day one. Today you saw your own loop and chose a small step.')}</Note>
      <div className="row" style={{ marginTop: 12 }}><Btn kind="pri" onClick={save}>{t('Raporu günlüğe kaydet ve bitir', 'Save report to journal and finish')}</Btn></div>
    </Card>
  );
}
