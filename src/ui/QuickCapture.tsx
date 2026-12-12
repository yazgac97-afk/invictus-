import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { S, update, uid, type CheckinKey } from '../core/store';
import { t, tx } from '../core/i18n';
import { go } from '../core/router';
import { CHECKIN_Q } from '../content/misc';
import { Btn, Slider, Tabs, crisisCheck, toast } from './kit';

type Tab = 'mood' | 'note' | 'thought';
const QUICK: CheckinKey[] = ['anxiety', 'mood', 'energy'];

/** Floating "+" — log a 15-second check-in, a note or a thought from anywhere. */
export function QuickCapture() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('mood');
  const [vals, setVals] = useState<Partial<Record<CheckinKey, number | null>>>({});
  const [text, setText] = useState('');
  const close = () => { setOpen(false); setText(''); };
  // Nothing is pre-accepted: sliders start empty; the last values are shown only as a hint.
  const last = [...S().checkins].reverse().find((c) => !c.sim);
  const openWith = (tb: Tab) => { setVals({}); setTab(tb); setOpen(true); };
  useEffect(() => { if (!open) return; const h = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h); }, [open]);
  const saveMood = () => {
    const values = Object.fromEntries(Object.entries(vals).filter(([, v]) => v != null)) as Partial<Record<CheckinKey, number>>;
    if (!Object.keys(values).length) { toast(t('Kaydetmek için en az bir değeri ayarla.', 'Set at least one value to save.')); return; }
    update((s) => { s.checkins.push({ id: uid(), ts: Date.now(), values }); });
    toast(t('Hızlı check-in kaydedildi', 'Quick check-in saved')); close();
  };
  const saveNote = () => {
    if (!text.trim() || crisisCheck(text)) return;
    update((s) => { s.notes.push({ id: uid(), ts: Date.now(), updated: Date.now(), title: text.trim().split('\n')[0].slice(0, 60), body: text, folder: t('Hızlı notlar', 'Quick notes'), tags: ['quick'] }); });
    toast(t('Günlüğe kaydedildi', 'Saved to journal')); close();
  };
  const toCritic = () => {
    if (!text.trim() || crisisCheck(text)) return;
    update((s) => { s.drafts['critic-text'] = text.trim(); }, { silent: true });
    close(); go('/critic');
  };

  return (
    <>
      <button className="fab noprint" onClick={() => openWith('mood')} aria-label={t('Hızlı kayıt', 'Quick log')} title={t('Hızlı kayıt: check-in, not, düşünce', 'Quick log: check-in, note, thought')}><Plus size={24} /></button>
      {open && (
        <div className="modal-bg sheet-bg" onMouseDown={(e) => e.target === e.currentTarget && close()}>
          <div className="modal sheet" role="dialog" aria-label={t('Hızlı kayıt', 'Quick log')}>
            <div className="row between" style={{ marginBottom: 6 }}><h3 style={{ margin: 0 }}>{t('Hızlı kayıt', 'Quick log')}</h3><button className="iconbtn" onClick={close} aria-label={t('Kapat', 'Close')}><X size={18} /></button></div>
            <Tabs<Tab> tabs={[['mood', t('15 sn check-in', '15-sec check-in')], ['note', t('Not', 'Note')], ['thought', t('Düşünce', 'Thought')]]} value={tab} onChange={setTab} />
            {tab === 'mood' && <div className="col" style={{ gap: 0 }}>
              {QUICK.map((k) => <div key={k}><Slider label={tx(CHECKIN_Q[k])} value={vals[k]} onChange={(v) => setVals({ ...vals, [k]: v })} lowLabel={k === 'anxiety' ? t('hiç', 'none') : t('düşük', 'low')} highLabel={k === 'anxiety' ? t('çok', 'very') : t('yüksek', 'high')} />{last?.values[k] != null && vals[k] == null && <button className="linkbtn small" onClick={() => setVals({ ...vals, [k]: last.values[k]! })}>{t('Son değeri öneri olarak kullan', 'Use last value as a suggestion')}: {last.values[k]}</button>}</div>)}
              <p className="dim small" style={{ margin: '6px 0 0' }}>{t('Sadece ayarladığın değerler kaydedilir; boş bırakılanlar boş kalır.', 'Only the values you set are saved; empty ones stay empty.')}</p>
              <div className="row" style={{ marginTop: 10 }}><Btn kind="pri" onClick={saveMood} disabled={!Object.values(vals).some((v) => v != null)}>{t('Check-in\'i kaydet', 'Save check-in')}</Btn><Btn kind="ghost" size="sm" onClick={() => { close(); go('/checkin'); }}>{t('Tam check-in (7 soru)', 'Full check-in (7 questions)')}</Btn></div>
            </div>}
            {tab !== 'mood' && <div className="col">
              <textarea autoFocus rows={4} value={text} onChange={(e) => setText(e.target.value)}
                placeholder={tab === 'note' ? t('Aklındakini yaz…', 'Write what\'s on your mind…') : t('Örn. "Konuşursam aptal görüneceğim."', 'e.g. "If I speak up I\'ll look stupid."')} />
              {tab === 'note'
                ? <div className="row"><Btn kind="pri" onClick={saveNote}>{t('Günlüğe kaydet', 'Save to journal')}</Btn></div>
                : <div className="row"><Btn kind="pri" onClick={toCritic}>{t('İç eleştirmen laboratuvarında çalış', 'Work on it in the Inner Critic lab')}</Btn></div>}
            </div>}
          </div>
        </div>
      )}
    </>
  );
}
