import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { update, uid, useStore, setLast } from '../core/store';
import { t, tx } from '../core/i18n';
import { go } from '../core/router';
import { LISTENING_STORIES } from '../content/misc';
import { speak, ttsSupported } from '../core/platform';
import { Btn, Card, Chip, Note, Slider, Tabs, toast } from '../ui/kit';

const FOCI: { id: string; ext: boolean; x: number; y: number; tr: string; en: string }[] = [
  { id: 'look', ext: false, x: 18, y: 22, tr: 'Görünüşüm nasıl?', en: 'How do I look?' },
  { id: 'voice', ext: false, x: 78, y: 18, tr: 'Sesim titriyor mu?', en: 'Is my voice shaking?' },
  { id: 'body', ext: false, x: 30, y: 78, tr: 'Kalbim çarpıyor', en: 'My heart is racing' },
  { id: 'judge', ext: false, x: 82, y: 70, tr: 'Beni nasıl değerlendiriyor?', en: 'How is she judging me?' },
  { id: 'words', ext: true, x: 50, y: 38, tr: 'Karşımdakinin söyledikleri', en: 'What she is saying' },
  { id: 'topic', ext: true, x: 50, y: 58, tr: 'Sohbetin konusu', en: 'The topic' },
  { id: 'sounds', ext: true, x: 15, y: 50, tr: 'Çevredeki sesler', en: 'Sounds around' },
  { id: 'objects', ext: true, x: 85, y: 45, tr: 'Ortamdaki nesneler', en: 'Objects in the room' },
];
const ROUNDS: { ext: boolean; tr: string; en: string }[] = [
  { ext: false, tr: 'Önce fark et: dikkatin şu an içeride nereye takılıyor? Bir iç odak seç.', en: 'First notice: where does attention stick inside? Pick an inner focus.' },
  { ext: true, tr: 'Şimdi dikkatini karşındakinin söylediklerine ver.', en: 'Now move attention to what she is saying.' },
  { ext: true, tr: 'Çevredeki seslere geç.', en: 'Shift to the sounds around.' },
  { ext: false, tr: 'Bir an bedensel duyuma dön — savaşmadan.', en: 'Briefly return to a body sensation — without fighting.' },
  { ext: true, tr: 'Ve tekrar sohbetin konusuna.', en: 'And back to the topic of conversation.' },
  { ext: true, tr: 'Ortamdaki bir nesneyi ayrıntılı fark et.', en: 'Notice one object in detail.' },
];

export default function Attention() {
  useStore();
  const [tab, setTab] = useState<'scene' | 'listen'>('scene');
  return (
    <div className="wrap">
      <h1>{t('Dikkat Eğitimi Laboratuvarı', 'Attention Training Lab')}</h1>
      <p className="muted">{t('Sosyal kaygıda dikkat sık sık içe döner: "Sesim titriyor mu? Ne söylemeliyim?" Burada içsel ve dışsal odak arasında bilinçli geçiş yapmayı çalışırsın. Amaç mükemmel odak değil, esneklik.', 'In social anxiety attention often turns inward: "Is my voice shaking? What should I say?" Here you practise deliberate switching between inner and outer focus. The aim is flexibility, not perfect focus.')}</p>
      <Tabs tabs={[['scene', t('Dikkat sahnesi', 'Attention scene')], ['listen', t('Dinleme meydan okuması', 'Listening challenge')]]} value={tab} onChange={setTab} />
      {tab === 'scene' ? <Scene /> : <Listening />}
      <div className="sp" /><Btn onClick={() => go('/games/attention-switch')}>{t('Dikkat Geçişi oyununu oyna', 'Play Attention Switch')}</Btn>
    </div>
  );
}

function Scene() {
  const [round, setRound] = useState(-1);
  const [sel, setSel] = useState<string[]>([]);
  const [before, setBefore] = useState<number | null>(60);
  const [after, setAfter] = useState<number | null>(null);
  const r = ROUNDS[round];
  const pickF = (id: string, ext: boolean) => {
    if (round < 0 || round >= ROUNDS.length) return;
    if (ext !== r.ext) { toast(r.ext ? t('Bu içsel bir odak; dışarıya ait olanı seç.', 'That\'s an inner focus; pick an outer one.') : t('Bu dışsal; şimdi içe dönük olanı fark et.', 'That\'s outer; now notice an inner one.')); return; }
    setSel([...sel, id]);
    setRound(round + 1);
  };
  return (
    <div className="grid two" style={{ alignItems: 'start' }}>
      <div className="scene" style={{ aspectRatio: '4 / 3' }}>
        <svg viewBox="0 0 400 300" aria-hidden><rect width="400" height="300" fill="var(--p2)" /><rect x="0" y="210" width="400" height="90" fill="var(--p3)" /><rect x="140" y="150" width="120" height="60" rx="8" fill="var(--bd2)" /><circle cx="170" cy="120" r="26" fill="var(--tx3)" opacity=".5" /><circle cx="235" cy="118" r="24" fill="var(--acc)" opacity=".45" /><rect x="40" y="40" width="70" height="90" rx="6" fill="var(--teal)" opacity=".15" /><rect x="300" y="60" width="60" height="70" rx="6" fill="var(--violet)" opacity=".15" /></svg>
        {FOCI.map((f) => <button key={f.id} className={'focus-dot ' + (f.ext ? 'ext' : 'int') + (sel[sel.length - 1] === f.id ? ' sel' : '')} style={{ left: f.x + '%', top: f.y + '%' }} onClick={() => pickF(f.id, f.ext)}>{t(f.tr, f.en)}</button>)}
      </div>
      <Card>
        {round < 0 ? <>
          <Slider label={t('Şu an dikkatinin ne kadarı kendi üzerinde?', 'How much of your attention is on yourself right now?')} value={before} onChange={setBefore} />
          <Btn kind="pri" onClick={() => { setRound(0); setSel([]); setLast('/attention', t('Dikkat sahnesi', 'Attention scene')); }}>{t('Başla', 'Start')}</Btn>
        </> : round < ROUNDS.length ? <>
          <span className="dim small">{round + 1}/{ROUNDS.length}</span>
          <h3>{t(r.tr, r.en)}</h3>
          <p className="muted small">{t('Seçtikten sonra o odakta 5–10 saniye kal, sonra bir sonrakine geç.', 'After choosing, stay with that focus for 5–10 seconds, then move on.')}</p>
        </> : <>
          <h3>{t('Tamamlandı', 'Done')}</h3>
          <Slider label={t('Şimdi dikkatinin ne kadarı kendi üzerinde?', 'How much of your attention is on yourself now?')} value={after} onChange={setAfter} />
          <Note kind="teal">{t('Dış odak, olumsuz tahminleri test etmeye yarayan bilgiyi (karşındakinin gerçekte ne yaptığı) fark etmeni kolaylaştırır.', 'Outer focus helps you notice information (what the other person actually does) that tests negative predictions.')}</Note>
          <Btn kind="pri" onClick={() => { update((s) => { s.attention.push({ id: uid(), ts: Date.now(), exercise: 'scene', selfFocusBefore: before ?? undefined, selfFocusAfter: after ?? undefined }); }); setRound(-1); toast(t('Kaydedildi', 'Saved')); }}>{t('Kaydet', 'Save')}</Btn>
        </>}
      </Card>
    </div>
  );
}

function Listening() {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [ans, setAns] = useState<Record<number, number>>({});
  const [q, setQ] = useState('');
  const st = LISTENING_STORIES[i];
  const score = st.qs.filter((x, k) => ans[k] === x.correct).length;
  const finished = Object.keys(ans).length === st.qs.length;
  return (
    <Card>
      <div className="row">{LISTENING_STORIES.map((x, k) => <Chip key={x.id} on={k === i} onClick={() => { setI(k); setShown(false); setAns({}); setQ(''); }}>{t('Hikâye', 'Story')} {k + 1}</Chip>)}</div>
      <p className="muted small">{t('Karakter kısa bir hikâye anlatacak. Kendini değerlendirmek yerine onu dinle.', 'The character will tell a short story. Listen to them instead of evaluating yourself.')}</p>
      <div className="row">{ttsSupported() && <Btn onClick={() => speak(tx(st.story))}><Volume2 />{t('Dinle', 'Listen')}</Btn>}<Btn kind="ghost" onClick={() => setShown(!shown)}>{shown ? t('Metni gizle', 'Hide text') : t('Metni göster', 'Show text')}</Btn></div>
      {shown && <p className="note" style={{ marginTop: 8 }}>{tx(st.story)}</p>}
      {st.qs.map((x, k) => (
        <div key={k} style={{ marginTop: 10 }}><strong>{tx(x.q)}</strong><div className="row" style={{ marginTop: 4 }}>{x.options.map((o, j) => <Chip key={j} on={ans[k] === j} onClick={() => setAns({ ...ans, [k]: j })}>{tx(o)}{ans[k] != null && j === x.correct ? ' ✓' : ''}</Chip>)}</div></div>
      ))}
      <label className="lbl">{t('Sohbeti sürdürmek için ne sorardın?', 'What would you ask to keep the conversation going?')}</label>
      <input type="text" value={q} onChange={(e) => setQ(e.target.value)} />
      {finished && <Note kind="teal">{t(`${score}/${st.qs.length} ayrıntıyı yakaladın.`, `You caught ${score}/${st.qs.length} details.`)} {tx(st.followUp)}</Note>}
      {finished && <Btn kind="pri" style={{ marginTop: 8 }} onClick={() => { update((s) => { s.attention.push({ id: uid(), ts: Date.now(), exercise: 'listening:' + st.id, score: score / st.qs.length }); }); toast(t('Kaydedildi', 'Saved')); }}>{t('Kaydet', 'Save')}</Btn>}
    </Card>
  );
}
