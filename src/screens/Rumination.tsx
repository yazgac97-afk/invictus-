import { useState } from 'react';
import { update, uid, useStore, setLast } from '../core/store';
import { t, tx, fmtDate } from '../core/i18n';
import { go } from '../core/router';
import { RUM_KINDS, ACTIVITIES } from '../content/misc';
import { Btn, Card, Chip, Note, Slider, Tabs, DraftArea, Timer, crisisCheck, toast } from '../ui/kit';

const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\s]/gu, '').split(/\s+/).filter((w) => w.length > 3).slice(0, 6).join(' ');

export default function Rumination() {
  const s = useStore();
  const [tab, setTab] = useState<'breaker' | 'review' | 'learn'>('breaker');
  return (
    <div className="wrap">
      <h1>{t('Aşırı düşünme ve ruminasyon', 'Overthinking & rumination')}</h1>
      <p className="muted">{t('Her tekrar eden düşünme kötü değildir. Burada problem çözme, yansıtma, ruminasyon, verimsiz endişe, eyleme dönük kaygı ve kontrol dışı belirsizlik arasındaki farkı görür, döngüden çıkmayı çalışırsın.', 'Not all repetitive thinking is bad. Here you learn the difference between problem-solving, reflection, rumination, unproductive worry, actionable concern and uncontrollable uncertainty — and practise stepping out of the loop.')}</p>
      <Tabs tabs={[['breaker', t('Ruminasyon kırıcı', 'Rumination Breaker')], ['review', t('Olay sonrası değerlendirme', 'Post-event review')], ['learn', t('Ayrımları öğren', 'Learn the distinctions')]]} value={tab} onChange={setTab} />
      {tab === 'breaker' && <Breaker />}
      {tab === 'review' && <PostEvent />}
      {tab === 'learn' && <div className="grid">{RUM_KINDS.map((k) => <Card key={k.id}><h3>{tx(k.label)}</h3><p className="muted small">{tx(k.desc)}</p></Card>)}</div>}
      <div className="sp2" />
      <h3>{t('Son kayıtlar', 'Recent entries')}</h3>
      {s.ruminations.length === 0 ? <p className="muted">—</p> : [...s.ruminations].reverse().slice(0, 8).map((r) => <div key={r.id} className="small" style={{ marginBottom: 4 }}><span className="dim">{fmtDate(r.ts)}</span> · {r.text.slice(0, 80)} · <span className="badge">{tx(RUM_KINDS.find((k) => k.id === r.kind)?.label)}</span></div>)}
    </div>
  );
}

function Breaker() {
  const s = useStore();
  const [step, setStep] = useState(0);
  const [text, setText] = useState('');
  const [kind, setKind] = useState<string>('');
  const [useful, setUseful] = useState<number | null>(30);
  const [solvable, setSolvable] = useState<boolean | null>(null);
  const [action, setAction] = useState('');
  const [redirect, setRedirect] = useState('');
  const topic = norm(text);
  const repeats = topic ? s.ruminations.filter((r) => r.topic === topic && Date.now() - r.ts < 7 * 86400000).length : 0;
  const save = () => {
    update((st) => { st.ruminations.push({ id: uid(), ts: Date.now(), text, kind, useful: useful ?? undefined, solvable: solvable ?? undefined, action, redirect, topic }); });
    toast(t('Kaydedildi. Şimdi dikkatini seçtiğin eyleme ver.', 'Saved. Now give your attention to the action you chose.'));
    setStep(0); setText(''); setAction(''); setRedirect(''); setSolvable(null); setKind('');
  };
  return (
    <Card>
      {step === 0 && <>
        <h3>1. {t('Düşünceyi tanımla', 'Name the thought')}</h3>
        <DraftArea value={text} onChange={setText} rows={2} placeholder={t('"Dün biriyle konuşurken söylediğim bir cümleyi sürekli düşünüyorum."', '"I keep thinking about something I said to someone yesterday."')} />
        {repeats >= 2 && <Note kind="violet">{t(`Bu konuyu son 7 günde ${repeats} kez kaydettin. Bu konuyu yeniden analiz etmek yeni bir bilgi sağlayacak mı, yoksa aynı endişeyi tekrar mı ediyoruz?`, `You've logged this topic ${repeats} times in the last 7 days. Will analysing it again bring new information, or are we repeating the same worry?`)}</Note>}
        <div className="row" style={{ marginTop: 8 }}><Btn kind="pri" disabled={!text.trim()} onClick={() => { if (!crisisCheck(text)) { setStep(1); setLast('/rumination', t('Ruminasyon kırıcı', 'Rumination breaker')); } }}>{t('Devam', 'Continue')}</Btn></div>
      </>}
      {step === 1 && <>
        <h3>2. {t('Bu düşünme şu an ne işe yarıyor?', 'What is this thinking doing for you right now?')}</h3>
        <div className="row">{RUM_KINDS.map((k) => <Chip key={k.id} on={kind === k.id} onClick={() => setKind(k.id)} title={tx(k.desc)}>{tx(k.label)}</Chip>)}</div>
        <Slider label={t('Son 10 dakikadaki düşünme sana ne kadar yeni bilgi verdi?', 'How much new information did the last 10 minutes of thinking give you?')} value={useful} onChange={setUseful} />
        <Btn kind="pri" onClick={() => setStep(2)}>{t('Devam', 'Continue')}</Btn>
      </>}
      {step === 2 && <>
        <h3>3. {t('Çözülebilir bir problem mi?', 'Is it a solvable problem?')}</h3>
        <div className="row"><Chip on={solvable === true} onClick={() => setSolvable(true)}>{t('Evet, şu an yapılabilecek bir şey var', 'Yes, there\'s something I can do')}</Chip><Chip on={solvable === false} onClick={() => setSolvable(false)}>{t('Hayır, sonuç benim elimde değil', 'No, the outcome isn\'t in my hands')}</Chip></div>
        {solvable === true && <><h3 style={{ marginTop: 12 }}>4. {t('Küçük bir aksiyon oluştur', 'Create one small action')}</h3><input type="text" value={action} onChange={(e) => setAction(e.target.value)} placeholder={t('Örn. Yarın ona kısa bir mesajla açıklama yapmak', 'e.g. Send a short clarifying message tomorrow')} /></>}
        {solvable === false && <><h3 style={{ marginTop: 12 }}>5. {t('Belirsizliğe alan tanı', 'Make room for uncertainty')}</h3><Note kind="teal">{t('"Bunu bilmiyorum ve şu an bilemem. Rahatsız edici, ama tehlikeli değil." Bu cümleyi bir kez söyle ve bedenindeki gerginliğe alan aç.', '"I don\'t know this and can\'t right now. Uncomfortable, not dangerous." Say it once and make room for the tension in your body.')}</Note></>}
        {solvable != null && <div className="row" style={{ marginTop: 10 }}><Btn kind="pri" onClick={() => setStep(3)}>{t('Devam', 'Continue')}</Btn></div>}
      </>}
      {step === 3 && <>
        <h3>6. {t('Dikkatini anlamlı bir aktiviteye yönlendir', 'Redirect attention to something meaningful')}</h3>
        <div className="row">{ACTIVITIES.slice(0, 8).map((a) => <Chip key={a.id} on={redirect === tx(a.label)} onClick={() => setRedirect(tx(a.label))}>{tx(a.label)}</Chip>)}</div>
        <input type="text" value={redirect} onChange={(e) => setRedirect(e.target.value)} style={{ marginTop: 8 }} placeholder={t('Veya kendi aktiviten', 'Or your own activity')} />
        <div className="row" style={{ marginTop: 10 }}><Btn kind="pri" onClick={save}>{t('Kaydet ve kapat', 'Save and close')}</Btn></div>
      </>}
    </Card>
  );
}

function PostEvent() {
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [f, setF] = useState({ what: '', went: '', learn: '', kind: '' });
  return (
    <Card>
      <p className="muted">{t('Sosyal bir etkileşimden sonra en fazla 3 dakikalık yapılandırılmış bir değerlendirme. Süre dolunca kapatıyoruz; aynı konuşmayı defalarca analiz etmek genelde yeni bilgi vermez.', 'A structured review of at most 3 minutes after a social interaction. When time is up we close it; analysing the same conversation repeatedly rarely adds information.')}</p>
      {!running && !done && <Btn kind="pri" onClick={() => setRunning(true)}>{t('3 dakikayı başlat', 'Start 3 minutes')}</Btn>}
      {running && <>
        <div className="row between"><strong>{t('Kalan süre', 'Time left')}</strong><Timer seconds={180} onDone={() => { setRunning(false); setDone(true); }} /></div>
        <label className="lbl">{t('Ne oldu? (gözlemlenebilir olanlar)', 'What happened? (observable facts)')}</label><textarea rows={2} value={f.what} onChange={(e) => setF({ ...f, what: e.target.value })} />
        <label className="lbl">{t('İyi giden veya nötr olan bir şey', 'One thing that went well or was neutral')}</label><textarea rows={2} value={f.went} onChange={(e) => setF({ ...f, went: e.target.value })} />
        <label className="lbl">{t('Bir dahaki sefere denemek istediğim tek şey', 'One thing I\'d like to try next time')}</label><textarea rows={2} value={f.learn} onChange={(e) => setF({ ...f, learn: e.target.value })} />
        <Btn onClick={() => { setRunning(false); setDone(true); }}>{t('Bitir', 'Finish')}</Btn>
      </>}
      {done && <>
        <Note kind="teal">{t('Değerlendirme kapandı. Bu konuya tekrar dönmek istersen kendine sor: yeni bir bilgi mi var, yoksa aynı endişe mi?', 'Review closed. If you want to return to it, ask: is there new information, or the same worry?')}</Note>
        <div className="row" style={{ marginTop: 8 }}><Btn kind="pri" onClick={() => { if (crisisCheck(f.what + f.went + f.learn)) return; update((s) => { s.ruminations.push({ id: uid(), ts: Date.now(), text: f.what, kind: 'reflection', action: f.learn, minutes: 3, topic: norm(f.what) }); }); toast(t('Kaydedildi', 'Saved')); setDone(false); setF({ what: '', went: '', learn: '', kind: '' }); }}>{t('Kaydet', 'Save')}</Btn><Btn onClick={() => go('/happiness')}>{t('Keyifli bir şeye geç', 'Move to something pleasant')}</Btn></div>
      </>}
    </Card>
  );
}
