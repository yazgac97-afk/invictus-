import { useState } from 'react';
import { CHECKIN_KEYS, S, update, uid, type CheckinKey } from '../core/store';
import { t, tx } from '../core/i18n';
import { go } from '../core/router';
import { CHECKIN_Q } from '../content/misc';
import { Btn, Card, Slider, DraftArea, useDraft, crisisCheck, toast } from '../ui/kit';

export function CheckinForm({ onSaved, compact }: { onSaved?: (id: string) => void; compact?: boolean }) {
  const last = [...S().checkins].reverse()[0];
  const [vals, setVals] = useState<Partial<Record<CheckinKey, number | null>>>(() => Object.fromEntries(CHECKIN_KEYS.map((k) => [k, last?.values[k] ?? 50])));
  const [intent, setIntent, clearIntent] = useDraft('checkin-intent');
  const save = () => {
    if (crisisCheck(intent)) return;
    const id = uid();
    const values = Object.fromEntries(Object.entries(vals).filter(([, v]) => v != null)) as Partial<Record<CheckinKey, number>>;
    update((s) => { s.checkins.push({ id, ts: Date.now(), values, intention: intent.trim() || undefined }); });
    clearIntent();
    toast(t('Check-in kaydedildi', 'Check-in saved'));
    onSaved?.(id);
  };
  return (
    <div className="col" style={{ gap: 0 }}>
      {CHECKIN_KEYS.map((k) => (
        <Slider key={k} label={tx(CHECKIN_Q[k])} value={vals[k]} onChange={(v) => setVals({ ...vals, [k]: v })}
          lowLabel={k === 'energy' || k === 'mood' || k === 'socialWish' ? t('düşük', 'low') : t('hiç', 'none')} highLabel={k === 'energy' || k === 'mood' || k === 'socialWish' ? t('yüksek', 'high') : t('çok', 'very')} />
      ))}
      <label className="lbl">{t('Bugün neyi değiştirmek istiyorsun? (isteğe bağlı)', 'What would you like to change today? (optional)')}</label>
      <DraftArea value={intent} onChange={setIntent} rows={compact ? 2 : 3} placeholder={t('Örn. Bir kafede birine teşekkür etmek', 'e.g. Thank someone in a café')} />
      <div className="row" style={{ marginTop: 12 }}><Btn kind="pri" onClick={save}>{t('Kaydet', 'Save')}</Btn><span className="dim small">{t('Her soru atlanabilir. 0–100 ölçeği öznel bir derecelendirmedir; teşhis değildir.', 'Every question can be skipped. The 0–100 scale is a subjective rating, not a diagnosis.')}</span></div>
    </div>
  );
}

export default function Checkin() {
  return (
    <div className="wrap" style={{ maxWidth: 720 }}>
      <h1>{t('Psikolojik check-in', 'Psychological check-in')}</h1>
      <p className="muted">{t('Bir dakika. Doğru ya da yanlış cevap yok; sadece şu anki halini fark et.', 'One minute. No right or wrong — just notice how you are right now.')}</p>
      <Card><CheckinForm onSaved={() => go('/')} /></Card>
    </div>
  );
}
