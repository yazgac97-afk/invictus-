import { update, useStore } from '../core/store';
import { t, tx, fmtDate } from '../core/i18n';
import { go } from '../core/router';
import { PHASES } from '../content/misc';
import { programDay, currentPhase, buildPlan } from '../engines/planner';
import { Btn, Card, Chip, Note, Progress } from '../ui/kit';

export default function Program() {
  const s = useStore();
  const day = programDay(s);
  const phase = currentPhase(s);
  const plan = buildPlan(s, s.settings.dayMode);
  return (
    <div className="wrap">
      <h1>{t('90 günlük uyarlanabilir gelişim programı', '90-day adaptive development program')}</h1>
      <p className="muted">{t('Sabit ve zorunlu değil. Aşamaları değiştirebilir, ara verebilir veya istediğin yerden devam edebilirsin. Programı tamamlamak klinik iyileşme garantisi değildir.', 'Not fixed or mandatory. Change phases, pause, or continue from anywhere. Completing the program is no guarantee of clinical improvement.')}</p>
      {day == null ? <Card><p>{t('Program henüz başlamadı.', 'The program hasn\'t started.')}</p><Btn kind="pri" onClick={() => update((st) => { st.settings.programStart = Date.now(); st.settings.phaseOverride = null; })}>{t('Bugün başlat', 'Start today')}</Btn></Card> : (
        <Card>
          <div className="row between"><div><strong>{t('Gün', 'Day')} {Math.min(day, 90)}/90</strong> · <span className="dim">{t('Başlangıç', 'Started')} {fmtDate(s.settings.programStart!)}</span></div><div className="row"><Btn size="sm" kind="ghost" onClick={() => window.confirm(t('Program sıfırlansın mı? (Kayıtların silinmez.)', 'Reset the program? (Your records are kept.)')) && update((st) => { st.settings.programStart = null; st.settings.phaseOverride = null; })}>{t('Sıfırla', 'Reset')}</Btn></div></div>
          <Progress v={(Math.min(day, 90) / 90) * 100} />
          {day > 90 && <Note kind="teal">{t('90 günü geçtin. Programı serbest pratik olarak sürdürebilir veya yeniden başlatabilirsin.', 'You\'re past day 90. Continue as free practice or restart.')}</Note>}
        </Card>
      )}
      <div className="sp" />
      <div className="grid">{PHASES.map((p) => (
        <Card key={p.n} style={{ borderColor: phase?.n === p.n ? 'var(--acc)' : undefined }}>
          <div className="row between"><span className="badge">{t('Aşama', 'Phase')} {p.n} · {t('Gün', 'Day')} {p.from}–{p.to}</span>{s.settings.phaseOverride === p.n && <span className="badge">{t('elle seçildi', 'manual')}</span>}</div>
          <h3 style={{ marginTop: 6 }}>{tx(p.title)}</h3>
          <ul className="small">{p.topics.map((x, i) => <li key={i}>{tx(x)}</li>)}</ul>
          <div className="row"><Btn size="sm" onClick={() => go(p.route)}>{t('Bu aşamaya git', 'Open this phase')}</Btn><Chip on={s.settings.phaseOverride === p.n} onClick={() => update((st) => { st.settings.phaseOverride = st.settings.phaseOverride === p.n ? null : p.n; if (!st.settings.programStart) st.settings.programStart = Date.now(); })}>{t('Bu aşamada çalış', 'Work in this phase')}</Chip></div>
        </Card>
      ))}</div>
      <div className="sp" />
      <Card><h3>{t('Bugünün içeriği', 'Today\'s content')}</h3>{plan.map((p) => <div key={p.id} className="row between small"><span>{tx(p.title)}</span><Btn size="sm" kind="ghost" onClick={() => go(p.route)}>→</Btn></div>)}<p className="dim small">{t('Her gün planlayıcı güne, moda ve aşamaya göre yeni bir kombinasyon üretir.', 'Each day the planner generates a new combination for the day, mode and phase.')}</p></Card>
    </div>
  );
}
