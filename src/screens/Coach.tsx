import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { update, uid, useStore } from '../core/store';
import { t, fmtDate } from '../core/i18n';
import { AI_MODES } from '../core/ai';
import { AIChat } from '../ui/AIChat';
import { Btn, Card, Chip } from '../ui/kit';

export default function Coach() {
  const s = useStore();
  const [mode, setMode] = useState('socratic');
  const [conv, setConv] = useState<string>(() => uid());
  const past = [...s.aiChats].reverse().slice(0, 20);
  return (
    <div className="wrap">
      <h1>{t('AI Psikolojik Koç', 'AI Psychological Coach')}</h1>
      <p className="muted">{t('Koç, yalnızca izin verdiğin geçmiş kayıtları dikkate alır. Önerileri profesyonel teşhis veya tedavi talimatı değildir. Tekrarlayan güvence arayışında seni kendi kararını vermeye yönlendirir.', 'The coach only considers records you allowed. Its suggestions are not professional diagnosis or treatment. With repeated reassurance-seeking, it encourages your own judgement.')}</p>
      <div className="row" style={{ marginBottom: 12 }}>{Object.entries(AI_MODES).map(([id, m]) => <Chip key={id} on={mode === id} onClick={() => { setMode(id); setConv(uid()); }} title={m.prompt}>{t(m.tr, m.en)}</Chip>)}</div>
      <div className="grid two" style={{ gridTemplateColumns: 'minmax(0, 2fr) minmax(220px, .8fr)', alignItems: 'start' }}>
        <Card><AIChat key={conv} convId={conv} mode={mode} /></Card>
        <Card>
          <div className="row between"><h3 style={{ margin: 0 }}>{t('Konuşmalar', 'Conversations')}</h3><Btn size="sm" onClick={() => setConv(uid())}><Plus /></Btn></div>
          {past.length === 0 ? <p className="muted small">—</p> : past.map((c) => <div key={c.id} className="row between nowrap"><button className={'navb' + (c.id === conv ? ' on' : '')} onClick={() => { setConv(c.id); setMode(c.mode); }}><span className="grow" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.title}<br /><span className="dim small">{fmtDate(c.ts)} · {t(AI_MODES[c.mode]?.tr || c.mode, AI_MODES[c.mode]?.en || c.mode)}</span></span></button><button className="iconbtn" onClick={() => update((st) => { st.aiChats = st.aiChats.filter((x) => x.id !== c.id); })}><Trash2 size={14} /></button></div>)}
          {past.length > 0 && <Btn size="sm" kind="danger" style={{ marginTop: 8 }} onClick={() => window.confirm(t('Tüm AI konuşma geçmişi silinsin mi?', 'Delete all AI conversation history?')) && update((st) => { st.aiChats = []; })}>{t('Tüm geçmişi sil', 'Delete all history')}</Btn>}
        </Card>
      </div>
    </div>
  );
}
