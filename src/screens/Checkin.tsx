import { useState } from 'react';
import { CHECKIN_KEYS, S, update, uid, type CheckinKey } from '../core/store';
import { t, tx, fmtDate } from '../core/i18n';
import { back, go } from '../core/router';
import { CHECKIN_Q } from '../content/misc';
import { dayKey } from '../engines/rng';
import { Btn, Card, Slider, DraftArea, useDraft, crisisCheck, toast } from '../ui/kit';

const QUICK_KEYS: CheckinKey[] = ['anxiety', 'mood', 'energy'];
const POSITIVE = new Set<CheckinKey>(['energy', 'mood', 'socialWish']);

/**
 * Check-in form. Every field starts EMPTY — a value is saved only if the person set it.
 * Moving one slider never "accepts" the others; "Bu soruyu atla" leaves a field empty.
 * `editId` edits an existing record in place (same id, original timestamp kept).
 */
export function CheckinForm({ onSaved, compact, initialFull }: { onSaved?: (id: string) => void; compact?: boolean; initialFull?: boolean }) {
  const [full, setFull] = useState(initialFull ?? true);
  const [editId, setEditId] = useState<string | null>(null);
  const [vals, setVals] = useState<Partial<Record<CheckinKey, number | null>>>({});
  const [intent, setIntent, clearIntent] = useDraft('checkin-intent');
  const lastToday = [...S().checkins].reverse().find((c) => !c.sim && dayKey(c.ts) === dayKey());
  const keys = full ? [...CHECKIN_KEYS] : QUICK_KEYS;
  const setCount = keys.filter((k) => vals[k] != null).length;
  const startEdit = () => { if (!lastToday) return; setEditId(lastToday.id); setFull(true); setVals({ ...lastToday.values }); setIntent(lastToday.intention || ''); };
  const save = () => {
    if (crisisCheck(intent)) return;
    const values = Object.fromEntries(Object.entries(vals).filter(([k, v]) => v != null && keys.includes(k as CheckinKey))) as Partial<Record<CheckinKey, number>>;
    if (!Object.keys(values).length && !intent.trim()) { toast(t('Kaydetmek için en az bir soruyu yanıtla.', 'Answer at least one question to save.')); return; }
    const id = editId || uid();
    update((s) => {
      if (editId) { const c = s.checkins.find((x) => x.id === editId); if (c) { c.values = values; c.intention = intent.trim() || undefined; } }
      else s.checkins.push({ id, ts: Date.now(), values, intention: intent.trim() || undefined });
    });
    clearIntent();
    toast(editId ? t('Check-in güncellendi', 'Check-in updated') : t('Check-in kaydedildi', 'Check-in saved'));
    onSaved?.(id);
  };
  return (
    <div className="col" style={{ gap: 0 }}>
      <div className="row between" style={{ marginBottom: 8 }}>
        <div className="seg" role="radiogroup" aria-label={t('Check-in türü', 'Check-in type')}>
          <button role="radio" aria-checked={!full} className={!full ? 'on' : ''} onClick={() => setFull(false)}>{t('Hızlı · 3 soru', 'Quick · 3 questions')}</button>
          <button role="radio" aria-checked={full} className={full ? 'on' : ''} onClick={() => setFull(true)}>{t('Tam · 7 soru', 'Full · 7 questions')}</button>
        </div>
        {lastToday && !editId && <button className="linkbtn" onClick={startEdit}>{t('Bugünkü son kaydı düzenle', 'Edit today\'s last record')} ({fmtDate(lastToday.ts, true)})</button>}
        {editId && <span className="tag">{t('Kayıt düzenleniyor', 'Editing a record')}</span>}
      </div>
      {keys.map((k) => (
        <Slider key={k} label={tx(CHECKIN_Q[k])} value={vals[k]} onChange={(v) => setVals({ ...vals, [k]: v })}
          lowLabel={POSITIVE.has(k) ? t('düşük', 'low') : t('hiç', 'none')} highLabel={POSITIVE.has(k) ? t('yüksek', 'high') : t('çok', 'very')} />
      ))}
      {full && <>
        <label className="lbl" htmlFor="ci-intent">{t('Bugün neyi değiştirmek istiyorsun? (isteğe bağlı)', 'What would you like to change today? (optional)')}</label>
        <DraftArea id="ci-intent" value={intent} onChange={setIntent} rows={compact ? 2 : 3} placeholder={t('Örn. Bir kafede birine teşekkür etmek', 'e.g. Thank someone in a café')} />
      </>}
      <div className="row" style={{ marginTop: 12 }}>
        <Btn kind="pri" onClick={save} disabled={!setCount && !intent.trim()}>{editId ? t('Değişiklikleri kaydet', 'Save changes') : t('Check-in\'i kaydet', 'Save check-in')}</Btn>
        <span className="dim small">{setCount}/{keys.length} {t('soru yanıtlandı. Boş bırakılan sorular boş kaydedilir; 0–100 öznel bir derecelendirmedir, teşhis değildir.', 'answered. Unanswered questions stay empty; 0–100 is a subjective rating, not a diagnosis.')}</span>
      </div>
    </div>
  );
}

export default function Checkin() {
  return (
    <div className="wrap" style={{ maxWidth: 720 }}>
      <h1>{t('Check-in', 'Check-in')}</h1>
      <p className="muted">{t('Bir dakika. Doğru ya da yanlış cevap yok; şu anki halini fark et. Kaydırıcıya dokun ya da ok tuşlarıyla ayarla.', 'One minute. No right or wrong — just notice how you are. Touch a slider or use the arrow keys.')}</p>
      <Card><CheckinForm onSaved={() => (history.length > 1 ? back() : go('/'))} /></Card>
    </div>
  );
}
