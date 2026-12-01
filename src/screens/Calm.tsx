import { useEffect, useState } from 'react';
import { Pause, Play, Square } from 'lucide-react';
import { useStore, update, uid } from '../core/store';
import { t, tx } from '../core/i18n';
import { parts, useRoute, go } from '../core/router';
import { CALM_SITUATIONS, CALM_STEPS } from '../content/misc';
import { speak, stopSpeaking } from '../core/platform';
import { Btn, Card, Chip, Note, Slider, Progress, openCrisis } from '../ui/kit';

/** Emergency Calm Mode: one tap from everywhere. Never a required ritual before exposure. */
export default function Calm() {
  useStore();
  const { params } = parts(useRoute());
  const [sit, setSit] = useState<string | null>(params.get('s'));
  const [dur, setDur] = useState<number>(Number(params.get('d')) || 90);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [before, setBefore] = useState<number | null>(null);
  const [after, setAfter] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [voice, setVoice] = useState(false);
  const script = CALM_STEPS.find((c) => c.dur === dur) || CALM_STEPS[1];
  const per = dur / script.steps.length;
  const stepIdx = Math.min(script.steps.length - 1, Math.floor(elapsed / per));
  useEffect(() => {
    if (!running || paused) return;
    if (elapsed >= dur) { setRunning(false); setFinished(true); void stopSpeaking(); return; }
    const id = setTimeout(() => setElapsed((e) => e + 1), 1000);
    return () => clearTimeout(id);
  }, [running, paused, elapsed, dur]);
  useEffect(() => { if (running && !paused && voice) void speak(tx(script.steps[stepIdx])); }, [stepIdx, running, voice]);
  const situation = CALM_SITUATIONS.find((c) => c.id === sit);
  const save = () => {
    update((s) => { s.calm.push({ id: uid(), ts: Date.now(), situation: sit || 'general', duration: elapsed, before: before ?? undefined, after: after ?? undefined }); });
    go('/');
  };
  return (
    <div className="wrap" style={{ maxWidth: 760 }}>
      <h1>{t('Şu an zorlanıyorum', 'I\'m struggling right now')}</h1>
      <p className="muted">{t('Burada istediğin kadar kal. Nefes tutma yok; baş dönmesi veya rahatsızlıkta hemen durdurabilirsin.', 'Stay as long as you like. No breath-holding; stop at once if you feel dizzy or uncomfortable.')}</p>
      {!running && !finished && (
        <>
          <h3>{t('Şu anki durumun', 'Your situation')}</h3>
          <div className="row" style={{ marginBottom: 12 }}>{CALM_SITUATIONS.map((c) => <Chip key={c.id} on={sit === c.id} onClick={() => setSit(c.id)}>{tx(c.label)}</Chip>)}</div>
          {situation && <Note kind="teal">{tx(situation.line)}</Note>}
          <div className="sp" />
          <Card>
            <Slider label={t('Şu an sıkıntı düzeyin (isteğe bağlı)', 'Distress right now (optional)')} value={before} onChange={setBefore} />
            <div className="row" style={{ marginTop: 8 }}>
              {CALM_STEPS.map((c) => <Chip key={c.dur} on={dur === c.dur} onClick={() => setDur(c.dur)}>{c.dur < 60 ? `${c.dur} ${t('sn', 's')}` : `${c.dur / 60} ${t('dk', 'min')}`}</Chip>)}
              <label className="row small"><input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} /> {t('Sesli yönlendirme', 'Voice guidance')}</label>
            </div>
            <div className="row" style={{ marginTop: 12 }}><Btn kind="pri" onClick={() => { setElapsed(0); setRunning(true); setPaused(false); }}><Play />{t('Başla', 'Start')}</Btn></div>
          </Card>
          <div className="sp" />
          <Note kind="bad">{t('Kendine zarar verme düşüncen varsa veya acil bir tehlike varsa bu egzersiz yeterli değildir. ', 'If you are thinking of harming yourself or there is immediate danger, this exercise is not enough. ')}<button className="btn sm" onClick={openCrisis}>{t('Destek seçenekleri', 'Support options')}</button></Note>
          <p className="dim small" style={{ marginTop: 10 }}>{t('Not: Bu modül korkuyla yüzleşmeden önce mutlaka yapılması gereken bir güvenlik ritüeli değildir.', 'Note: this module is not a ritual you must do before facing fears.')}</p>
        </>
      )}
      {running && (
        <Card style={{ textAlign: 'center' }}>
          <div className="breath" style={{ animationPlayState: paused ? 'paused' : 'running' }}>{t('rahatça', 'easy')}</div>
          <div className="dim">{stepIdx + 1}/{script.steps.length}</div>
          <h2 style={{ margin: '8px 0 14px' }}>{tx(script.steps[stepIdx])}</h2>
          <Progress v={(elapsed / dur) * 100} />
          <div className="row" style={{ justifyContent: 'center', marginTop: 14 }}>
            <Btn onClick={() => setPaused(!paused)}>{paused ? <Play /> : <Pause />}{paused ? t('Devam', 'Resume') : t('Duraklat', 'Pause')}</Btn>
            <Btn onClick={() => { setRunning(false); setFinished(true); void stopSpeaking(); }}><Square />{t('Durdur', 'Stop')}</Btn>
          </div>
        </Card>
      )}
      {finished && (
        <Card>
          <h3>{t('Nasılsın?', 'How are you?')}</h3>
          <Slider label={t('Şu an sıkıntı düzeyin (isteğe bağlı)', 'Distress now (optional)')} value={after} onChange={setAfter} />
          <p className="muted small">{t('Rahatlamış olman gerekmiyor. Sadece bu dakikaları kendine ayırdın.', 'You don\'t need to feel relieved. You gave yourself these minutes.')}</p>
          <div className="row"><Btn kind="pri" onClick={save}>{t('Kaydet ve bitir', 'Save and finish')}</Btn><Btn onClick={() => { setFinished(false); setElapsed(0); }}>{t('Tekrar', 'Again')}</Btn><Btn onClick={() => go('/rumination')}>{t('Düşünce döngüsüyle çalış', 'Work with a thought loop')}</Btn></div>
        </Card>
      )}
    </div>
  );
}
