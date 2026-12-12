import { useState } from 'react';
import { CheckCircle2, Circle, GripVertical, EyeOff, Eye, Settings2, Play, ArrowRight, ClipboardCheck, LifeBuoy, Scale, NotebookPen, Target, Bot, Sparkles, ChevronDown, ChevronUp, MoreHorizontal, Dumbbell, RotateCcw, Undo2 } from 'lucide-react';
import { weekSummary } from '../engines/summary';
import { dailySeries, mean } from '../engines/stats';
import { MODULES, GOALS } from '../core/modules';
import { S, update, useStore, type DayMode } from '../core/store';
import { t, tx, fmtDate } from '../core/i18n';
import { go } from '../core/router';
import { buildPlan, missionOfDay, latestCheckin, suggestRecovery, currentPhase, programDay } from '../engines/planner';
import { ACTIVITIES } from '../content/misc';
import { ENVS } from '../content/social';
import { CHECKIN_KEYS } from '../core/store';
import { CHECKIN_Q } from '../content/misc';
import { dayKey, hash, rng, pick } from '../engines/rng';
import { Btn, Card, Chip, Note, Progress, cx } from '../ui/kit';

const MODES: [DayMode, string, string, string, string][] = [
  ['quick', 'Hızlı · 5 dk', 'Quick · 5 min', 'Check-in, kısa egzersiz, küçük görev, değerlendirme.', 'Check-in, short exercise, small mission, review.'],
  ['standard', 'Standart · 20 dk', 'Standard · 20 min', 'Check-in, bilişsel egzersiz, simülasyon, görev, akşam değerlendirmesi.', 'Check-in, cognitive drill, simulation, mission, evening review.'],
  ['deep', 'Derin · 45 dk', 'Deep · 45 min', 'Ders, düşünce analizi, iç eleştirmen, ileri simülasyon, deney tasarımı.', 'Lesson, thought analysis, inner critic, advanced sim, experiment design.'],
  ['recovery', 'Toparlanma', 'Recovery', 'Zor günler için hafif ve nazik bir program.', 'A light, gentle plan for hard days.'],
];
const DEFAULT_CARDS = ['state', 'challenge', 'critic', 'sim', 'relief', 'activity', 'reflection', 'weekly', 'notes', 'continue'];
const CARD_IDS = DEFAULT_CARDS; // 'plan' now lives inside the next-step panel; old saved orders that contain it are simply ignored

export default function Today() {
  const s = useStore();
  const [customize, setCustomize] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const mode = s.settings.dayMode;
  const plan = buildPlan(s, mode);
  const done = plan.filter((p) => p.done).length;
  const ci = latestCheckin(s);
  const mission = missionOfDay(s);
  const r = rng(hash(dayKey() + 'today'));
  const env = pick(ENVS, r);
  const act = pick(ACTIVITIES, r);
  const phase = currentPhase(s);
  const pday = programDay(s);
  const wk = weekSummary(s);
  const now = Date.now();
  const series = (key: 'anxiety' | 'mood', days: number, end = now) => dailySeries(s.checkins, (c) => c.values[key], new Date(end - (days - 1) * 86400000).setHours(0, 0, 0, 0), end).map((p) => p.v);
  const anx14 = series('anxiety', 14), mood14 = series('mood', 14);
  const avg = (a: (number | null)[]) => mean(a.filter((x): x is number => x != null));
  const anxNow = avg(anx14.slice(-7)), anxPrev = avg(anx14.slice(0, -7)), moodNow = avg(mood14.slice(-7));
  const skipKey = 'plan-skip-' + dayKey();
  const skipped = new Set((s.drafts[skipKey] || '').split(',').filter(Boolean));
  const next = plan.find((p) => !p.done && !skipped.has(p.id)) || null;
  const [showPlan, setShowPlan] = useState(false);
  const [notNow, setNotNow] = useState(false);
  const [more, setMore] = useState(false);
  const [pendingMode, setPendingMode] = useState<DayMode | null>(null);
  const recoveryDeclined = s.drafts['recovery-declined'] === dayKey();
  const criticDraft = (s.drafts['critic-text'] || '').trim();
  const skip = (id: string) => update((st) => { st.drafts[skipKey] = [...skipped, id].join(','); });
  const unskip = () => update((st) => { delete st.drafts[skipKey]; });
  const focusMods = MODULES.filter((m) => m.goal && s.settings.focus.includes(m.goal)).slice(0, 6);
  const QUICK: [string, typeof Bot, string, string, string][] = [
    ['/checkin', ClipboardCheck, 'Check-in', 'Check-in', '1 dk'], ['/calm', LifeBuoy, 'Hızlı destek', 'Quick support', '1–5 dk'], ['/critic', Scale, 'Düşünce kaydı', 'Thought record', '5 dk'],
    ['/journal?daily=1', NotebookPen, 'Günün notu', 'Daily note', '2 dk'],
  ];
  const MORE: [string, typeof Bot, string, string][] = [['/missions?id=' + mission.id, Target, 'Günün görevi', 'Today\'s mission'], ['/coach', Bot, 'AI Koç', 'AI Coach'], ['/train', Dumbbell, 'Antrenman merkezi', 'Training hub']];
  const order = [...s.settings.dashOrder.filter((id) => CARD_IDS.includes(id)), ...CARD_IDS.filter((id) => !s.settings.dashOrder.includes(id))];
  const hidden = new Set(s.settings.dashHidden);
  const move = (from: string, to: string) => update((st) => { const o = [...order]; const i = o.indexOf(from), j = o.indexOf(to); o.splice(i, 1); o.splice(j, 0, from); st.settings.dashOrder = o; });
  const shift = (id: string, d: -1 | 1) => { const i = order.indexOf(id), j = i + d; if (j >= 0 && j < order.length) move(id, order[j]); };

  const cards: Record<string, { title: string; body: JSX.Element; wide?: boolean }> = {
    plan: { title: t('Bugünkü psikolojik antrenman', 'Today\'s psychological training'), wide: true, body: (
      <div className="col" style={{ gap: 6 }}>
        <div className="row between"><span className="dim">{done}/{plan.length} {t('tamamlandı', 'done')}</span><span className="dim">≈ {plan.reduce((n, p) => n + p.minutes, 0)} {t('dk', 'min')}</span></div>
        <Progress v={(done / Math.max(1, plan.length)) * 100} />
        {plan.map((p) => (
          <button key={p.id} className="navb" style={{ whiteSpace: 'normal', alignItems: 'flex-start', padding: '9px 8px' }} onClick={() => go(p.route)}>
            {p.done ? <CheckCircle2 color="var(--teal)" /> : <Circle />}
            <span className="grow"><strong style={{ color: 'var(--tx)', fontWeight: 500 }}>{tx(p.title)}</strong> <span className="dim">· {p.minutes} {t('dk', 'min')}</span><br /><span className="dim">{tx(p.why)}</span></span>
            <ArrowRight size={16} />
          </button>
        ))}
      </div>) },
    state: { title: t('Mevcut duygusal durum', 'Current emotional state'), body: ci ? (
      <div className="col" style={{ gap: 6 }}>
        <span className="dim">{fmtDate(ci.ts, true)}</span>
        {CHECKIN_KEYS.filter((k) => ci.values[k] != null).map((k) => <div key={k}><div className="row between small"><span>{tx(CHECKIN_Q[k]).replace(/\?$/, '')}</span><span>{ci.values[k]}</span></div><Progress v={ci.values[k]!} /></div>)}
        <Btn size="sm" onClick={() => go('/checkin')}>{t('Yeni check-in', 'New check-in')}</Btn>
      </div>) : <div className="col"><p className="muted">{t('Bugün henüz check-in yok.', 'No check-in yet today.')}</p><Btn kind="pri" onClick={() => go('/checkin')}>{t('1 dakikalık check-in', '1-minute check-in')}</Btn></div> },
    challenge: { title: t('Bugünün sosyal görevi', 'Today\'s social challenge'), body: (
      <div className="col"><strong>{tx(mission.title)}</strong><span className="muted small">{tx(mission.goal)}</span><div className="row"><Chip>{t('Zorluk', 'Difficulty')} {mission.difficulty}/10</Chip><Chip>{mission.minutes || 1} {t('dk', 'min')}</Chip></div><Btn onClick={() => go('/missions?id=' + mission.id)}>{t('Görev kartını aç', 'Open mission card')}</Btn></div>) },
    critic: { title: t('İç eleştirmen egzersizi', 'Inner critic exercise'), body: (
      <div className="col"><span className="muted small">{t('Bir cümleyi yaz veya söyle; kanıt mahkemesinden geçir, mesafe koy, adil bir ses kur.', 'Type or say a sentence; run it through the evidence court, step back, build a fair voice.')}</span><Btn onClick={() => go('/critic')}>{t('Laboratuvara git', 'Open the lab')}</Btn></div>) },
    sim: { title: t('Günün simülasyonu', 'Daily simulation'), body: (
      <div className="col"><strong>{tx(env.name)}</strong><span className="muted small">{tx(env.scene)}</span><Btn onClick={() => go('/sim?env=' + env.id)}><Play size={16} />{t('Başlat', 'Start')}</Btn></div>) },
    relief: { title: t('Hızlı rahatlama', 'Quick relief'), body: (
      <div className="row">{[30, 90, 180, 300].map((d) => <Btn key={d} size="sm" onClick={() => go('/calm?d=' + d)}>{d < 60 ? d + ' sn' : d / 60 + ' ' + t('dk', 'min')}</Btn>)}</div>) },
    activity: { title: t('Keyifli aktivite önerisi', 'Positive activity'), body: (
      <div className="col"><strong>{tx(act.label)}</strong><span className="muted small">{t('İstersen planla; sonrasında keyif ve anlam puanını kaydet.', 'Plan it if you like; afterwards log enjoyment and meaning.')}</span><Btn size="sm" onClick={() => go('/happiness?plan=' + act.id)}>{t('Planla', 'Plan it')}</Btn></div>) },
    reflection: { title: t('Değerlendirme', 'Reflection'), body: (
      <div className="col"><span className="muted small">{t('Günün kısa notu: ne yaptım, ne öğrendim? Birkaç dakika yeter.', 'A short daily note: what did I do, what did I learn? A few minutes is enough.')}</span><Btn size="sm" onClick={() => go('/journal?daily=1')}>{t('Günlük notu aç', 'Open daily note')}</Btn></div>) },
    weekly: { title: t('Haftalık ilerleme', 'Weekly progress'), body: (
      <div className="col" style={{ gap: 4 }}>
        <div className="kv"><dt>{t('Korkuya rağmen eylem (gerçek hayat)', 'Acted despite fear (real life)')}</dt><dd>{wk.real.total}</dd><dt>{t('Tasarlanan deney', 'Experiments designed')}</dt><dd>{wk.experimentsDesigned}</dd><dt>{t('Simülasyon (ayrı sayılır)', 'Simulations (counted separately)')}</dt><dd>{wk.sims}</dd><dt>{t('Pratik yapılan gün', 'Days practised')}</dt><dd>{wk.practiceDays}/7</dd></div>
        <span className="dim small">{t('Seri (streak) tutulmaz; ara vermek ilerlemeyi silmez.', 'No streaks; taking a break doesn\'t erase progress.')}</span>
        <Btn size="sm" onClick={() => go('/weekly')}>{t('Haftalık rapor', 'Weekly report')}</Btn>
      </div>) },
    notes: { title: t('Kişisel notlar', 'Personal notes'), body: s.notes.length ? (
      <div className="col" style={{ gap: 4 }}>{[...s.notes].sort((a, b) => b.updated - a.updated).slice(0, 3).map((n) => <button key={n.id} className="navb" onClick={() => go('/journal?id=' + n.id)}>{n.title || t('(başlıksız)', '(untitled)')}</button>)}</div>) : <span className="muted small">{t('Henüz not yok.', 'No notes yet.')}</span> },
    continue: { title: t('Kaldığın yerden devam et', 'Continue where you left off'), body: s.last ? (
      <div className="col"><span>{s.last.label}</span><span className="dim">{fmtDate(s.last.ts, true)}</span><Btn size="sm" onClick={() => go(s.last!.route)}>{t('Devam et', 'Continue')}</Btn></div>) : <span className="muted small">{t('İlk egzersizinden sonra burada görünecek.', 'Appears after your first exercise.')}</span> },
  };

  const modeInfo = MODES.find((m) => m[0] === mode)!;
  const realBreakdown = [
    wk.real.exposures && `${wk.real.exposures} ${t('maruz kalma', 'exposure')}`,
    wk.real.missions && `${wk.real.missions} ${t('görev', 'mission')}`,
    wk.real.experiments && `${wk.real.experiments} ${t('deney', 'experiment')}`,
  ].filter(Boolean).join(' · ');

  return (
    <div className="wrap">
      <div className="row between top pagehead">
        <div><h1>{t('Bugün', 'Today')}</h1><p className="muted" style={{ margin: 0 }}>{fmtDate(Date.now())}</p></div>
        <Btn kind="ghost" size="sm" onClick={() => setCustomize(!customize)} aria-pressed={customize}><Settings2 />{customize ? t('Düzenlemeyi bitir', 'Finish editing') : t('Düzenle', 'Customize')}</Btn>
      </div>

      <section className="hero" aria-labelledby="next-step-title">
        <div className="hero-top">
          <span className="eyebrow">{next ? t('Sıradaki adım', 'Your next step') : t('Bugünkü plan tamam', 'Today\'s plan is done')}</span>
          <span className="tag" aria-label={t(`${done} / ${plan.length} adım tamamlandı`, `${done} of ${plan.length} steps done`)}>{done} / {plan.length} {t('adım', 'steps')}</span>
        </div>
        {next ? <>
          <h2 id="next-step-title" className="hero-title">{tx(next.title)}</h2>
          <p className="hero-why"><span className="dim">≈ {next.minutes} {t('dk', 'min')} ·</span> {tx(next.why)}</p>
          <div className="row hero-actions">
            <Btn kind="pri" size="lg" onClick={() => go(next.route)}><Play size={16} />{t('Başla', 'Start')} · {next.minutes} {t('dk', 'min')}</Btn>
            {criticDraft && next.route !== '/critic' && <Btn onClick={() => go('/critic')}><Undo2 size={16} />{t('Düşünce taslağına dön', 'Back to your thought draft')}</Btn>}
            <Btn kind="ghost" onClick={() => setNotNow(!notNow)} aria-expanded={notNow}>{t('Şu an uygun değilim', 'Not right now')}</Btn>
          </div>
          {notNow && <div className="notnow" role="group" aria-label={t('Diğer seçenekler', 'Other options')}>
            <Btn size="sm" onClick={() => go('/calm?d=90')}><LifeBuoy size={15} />{t('90 sn hızlı destek', '90-sec quick support')}</Btn>
            {mode !== 'recovery' && <Btn size="sm" onClick={() => { setPendingMode('recovery'); setNotNow(false); }}>{t('Daha hafif bir plan (Toparlanma)', 'A lighter plan (Recovery)')}</Btn>}
            <Btn size="sm" kind="ghost" onClick={() => { skip(next.id); setNotNow(false); }}>{t('Bu adımı bugün atla', 'Skip this step today')}</Btn>
            <span className="dim small">{t('Atlanan adım yapılmış sayılmaz; istediğinde geri alabilirsin.', 'A skipped step isn\'t counted as done; you can undo it any time.')}</span>
          </div>}
        </> : <>
          <p className="hero-why">{t('İstersen günün notunu yaz. Dinlenmek de geçerli bir seçim.', 'Write today\'s note if you like. Resting is a valid choice too.')}</p>
          <div className="row hero-actions"><Btn kind="pri" onClick={() => go('/journal?daily=1')}><NotebookPen size={16} />{t('Günün notunu yaz', 'Write today\'s note')}</Btn><Btn onClick={() => go('/train')}>{t('Serbest antrenman', 'Free practice')}</Btn></div>
        </>}
        <button className="linkbtn" onClick={() => setShowPlan(!showPlan)} aria-expanded={showPlan}>{showPlan ? <ChevronUp size={15} /> : <ChevronDown size={15} />}{showPlan ? t('Planı gizle', 'Hide plan') : t('Tüm planı göster', 'Show full plan')} · ≈ {plan.reduce((n, p) => n + p.minutes, 0)} {t('dk', 'min')}</button>
        {showPlan && <ol className="planlist">
          {plan.map((p) => (
            <li key={p.id}>
              <button className="navb" onClick={() => go(p.route)}>
                {p.done ? <CheckCircle2 color="var(--ok)" aria-label={t('Tamamlandı', 'Done')} /> : <Circle aria-hidden />}
                <span className="grow"><strong>{tx(p.title)}</strong> <span className="dim">· {p.minutes} {t('dk', 'min')}</span>{skipped.has(p.id) && !p.done && <span className="tag" style={{ marginLeft: 6 }}>{t('Bugün atlandı', 'Skipped today')}</span>}<br /><span className="dim">{tx(p.why)}</span></span>
                <ArrowRight size={16} aria-hidden />
              </button>
            </li>
          ))}
          {skipped.size > 0 && <li><button className="linkbtn" onClick={unskip}><RotateCcw size={14} />{t('Atlananları geri al', 'Undo skips')}</button></li>}
        </ol>}
      </section>

      <div className="quickrow" role="group" aria-label={t('Hızlı eylemler', 'Quick actions')}>
        {QUICK.map(([to, I, tr, en, d]) => <button key={to} className="qa" onClick={() => go(to)}><I size={18} aria-hidden /><span>{t(tr, en)}</span>{d && <span className="dim">{d}</span>}</button>)}
        <div className="qa-more">
          <button className="qa" onClick={() => setMore(!more)} aria-expanded={more} aria-haspopup="menu"><MoreHorizontal size={18} aria-hidden /><span>{t('Diğer eylemler', 'More actions')}</span></button>
          {more && <div className="menu" role="menu">{MORE.map(([to, I, tr, en]) => <button key={to} role="menuitem" onClick={() => { setMore(false); go(to); }}><I size={16} aria-hidden />{t(tr, en)}</button>)}</div>}
        </div>
      </div>

      <section className="modepick" aria-labelledby="mode-h">
        <h3 id="mode-h" className="sr-only">{t('Günlük mod', 'Daily mode')}</h3>
        <div className="seg modes" role="radiogroup" aria-label={t('Günlük mod', 'Daily mode')}>
          {MODES.map(([m, tr, en, dtr, den]) => <button key={m} role="radio" aria-checked={mode === m} className={mode === m ? 'on' : ''} onClick={() => m !== mode && setPendingMode(m)}><strong>{t(tr, en)}</strong><span>{t(dtr, den)}</span></button>)}
        </div>
        {pendingMode && <Note>
          {t(`Planı "${MODES.find((x) => x[0] === pendingMode)![1]}" moduna geçirelim mi? Bugün yaptıkların korunur; atlanan adımlar yapılmış sayılmaz.`, `Switch the plan to "${MODES.find((x) => x[0] === pendingMode)![2]}"? What you did today is kept; skipped steps don't count as done.`)}
          <div className="row" style={{ marginTop: 8 }}><Btn size="sm" kind="pri" onClick={() => { update((st) => { st.settings.dayMode = pendingMode; }); setPendingMode(null); }}>{t('Modu değiştir', 'Change mode')}</Btn><Btn size="sm" kind="ghost" onClick={() => setPendingMode(null)}>{t('Vazgeç', 'Cancel')}</Btn></div>
        </Note>}
        {!pendingMode && suggestRecovery(s) && mode !== 'recovery' && !recoveryDeclined && <Note kind="violet">{t('Bugünkü check-in enerjinin veya ruh halinin düşük olduğunu gösteriyor. İstersen Toparlanma moduna geçebilirsin; bu bir geri adım değil.', 'Today\'s check-in shows low energy or mood. You can switch to Recovery mode — that\'s not a step back.')}
          <div className="row" style={{ marginTop: 8 }}><Btn size="sm" onClick={() => setPendingMode('recovery')}>{t('Toparlanma moduna geç', 'Switch to Recovery')}</Btn><Btn size="sm" kind="ghost" onClick={() => update((st) => { st.drafts['recovery-declined'] = dayKey(); })}>{t('Bugün böyle kalsın', 'Keep today as is')}</Btn></div></Note>}
        <p className="dim small" style={{ margin: '6px 0 0' }}>{t('Seçili mod', 'Selected mode')}: {t(modeInfo[1], modeInfo[2])}</p>
      </section>

      <section className="weekpanel" aria-label={t('Son 7 gün', 'Last 7 days')}>
        <div className="wk">
          <span className="dim">{t('Pratik yapılan gün · son 7 gün', 'Days practised · last 7 days')}</span>
          <strong>{wk.practiceDays}<small> / 7</small></strong>
          <div className="dots7" aria-hidden>{wk.dayKeys.map((k) => <span key={k} className={cx(wk.practiced.has(k) && 'on')} title={k} />)}</div>
        </div>
        <div className="wk">
          <span className="dim">{t('Korkuya rağmen eylem · gerçek hayat', 'Acted despite fear · real life')}</span>
          <strong>{wk.real.total}</strong>
          <span className="dim small">{realBreakdown || t('Bu hafta henüz yok', 'None yet this week')}</span>
        </div>
        <div className="wk">
          <span className="dim">{t('Simülasyon (ayrı sayılır)', 'Simulations (counted separately)')}</span>
          <strong>{wk.sims}</strong>
          <span className="dim small">{t('Uygulama içi prova', 'In-app rehearsal')}</span>
        </div>
        <div className="wk">
          <span className="dim">{t('Ort. kaygı / ruh hali · 7g', 'Avg anxiety / mood · 7d')}</span>
          <strong>{anxNow == null ? '—' : Math.round(anxNow)}<small> / {moodNow == null ? '—' : Math.round(moodNow)}</small></strong>
          <span className="dim small">{anxNow != null && anxPrev != null ? `${t('Kaygı, önceki 7 gün', 'Anxiety, previous 7 days')}: ${Math.round(anxPrev)}` : t('Karşılaştırma için veri az', 'Not enough data to compare')}</span>
          <Spark vals={anx14} color="var(--tx2)" /><span className="sr-only">{t('Öznel değerler; olduğu gibi gösterilir.', 'Subjective values, shown as recorded.')}</span>
        </div>
      </section>

      {!s.dayZero.done && <p className="dim small" style={{ margin: '0 0 12px' }}>{t('İlk günlerin mi?', 'Just getting started?')} <button className="linkbtn" onClick={() => go('/day-zero')}>{s.dayZero.step ? t('Gün Sıfır protokolüne devam et', 'Continue the Day Zero protocol') : t('Gün Sıfır protokolü · 20 dk', 'Day Zero protocol · 20 min')}</button></p>}

      {focusMods.length > 0 && <div className="focusrow">
        <span className="dim small"><Sparkles size={14} style={{ verticalAlign: -2 }} aria-hidden /> {t('Odak alanların için', 'For your focus areas')}:</span>
        {focusMods.map((m) => { const I = m.icon; return <button key={m.path} className="chip" onClick={() => go('/' + m.path)}><I size={14} aria-hidden />{t(...m.label)}</button>; })}
      </div>}

      {phase ? <div className="dim small" style={{ marginBottom: 12 }}>{t('90 günlük program', '90-day program')} · {t('Gün', 'Day')} {pday} · {tx(phase.title)} <button className="linkbtn" onClick={() => go('/program')}>{t('Programı aç', 'Open program')}</button></div>
        : null}

      {customize && <div className="row" style={{ marginBottom: 10 }}><span className="dim small">{t('Kartları sürükleyerek veya oklarla sırala, gözle gizle.', 'Reorder by dragging or with the arrows; hide with the eye.')}</span><Btn size="sm" kind="ghost" onClick={() => update((st) => { st.settings.dashOrder = [...DEFAULT_CARDS]; st.settings.dashHidden = []; })}><RotateCcw size={14} />{t('Varsayılana dön', 'Reset to default')}</Btn></div>}
      <div className="grid">
        {order.filter((id) => customize || !hidden.has(id)).map((id) => {
          const c = cards[id];
          return (
            <Card key={id} id={id + '-card'} className={hidden.has(id) ? 'flat' : ''} style={{ opacity: hidden.has(id) ? 0.5 : 1 }}
              draggable={customize} onDragStart={() => setDragId(id)} onDragOver={(e) => customize && e.preventDefault()} onDrop={() => { if (dragId && dragId !== id) move(dragId, id); setDragId(null); }}>
              <div className="row between" style={{ marginBottom: 6 }}>
                <h3 style={{ margin: 0 }}>{c.title}</h3>
                {customize && <div className="row" style={{ gap: 2 }}><GripVertical size={16} className="dim" style={{ cursor: 'grab' }} aria-hidden /><button className="iconbtn" onClick={() => shift(id, -1)} disabled={order.indexOf(id) === 0} aria-label={t('Yukarı taşı', 'Move up') + ': ' + c.title}><ChevronUp size={16} /></button><button className="iconbtn" onClick={() => shift(id, 1)} disabled={order.indexOf(id) === order.length - 1} aria-label={t('Aşağı taşı', 'Move down') + ': ' + c.title}><ChevronDown size={16} /></button><button className="iconbtn" onClick={() => update((st) => { st.settings.dashHidden = hidden.has(id) ? st.settings.dashHidden.filter((x) => x !== id) : [...st.settings.dashHidden, id]; })} title={t('Gizle/göster', 'Hide/show')} aria-label={(hidden.has(id) ? t('Göster', 'Show') : t('Gizle', 'Hide')) + ': ' + c.title}>{hidden.has(id) ? <Eye size={16} /> : <EyeOff size={16} />}</button></div>}
              </div>
              {c.body}
            </Card>
          );
        })}
      </div>
      <p className="dim small" style={{ marginTop: 18 }}>{t('INVICTUS bir beceri geliştirme aracıdır; teşhis koymaz, tedavi vaat etmez ve profesyonel psikolojik desteğin yerini tutmaz.', 'INVICTUS is a skills-practice tool; it doesn\'t diagnose, promise treatment or replace professional psychological support.')}</p>
    </div>
  );
}

/** Tiny line of daily averages; gaps (no data) stay gaps — nothing is interpolated. */
export function Spark({ vals, color = 'var(--acc)' }: { vals: (number | null)[]; color?: string }) {
  const w = 120, h = 32, n = vals.length;
  const pts = vals.map((v, i) => (v == null ? null : [(i / Math.max(1, n - 1)) * w, h - 3 - (v / 100) * (h - 6)] as [number, number]));
  const segs: string[] = []; let cur = '';
  pts.forEach((p) => { if (!p) { if (cur) segs.push(cur); cur = ''; return; } cur += (cur ? ' L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); });
  if (cur) segs.push(cur);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="spark" aria-hidden>
      {segs.map((d, i) => <path key={i} d={d} stroke={color} strokeWidth="2" fill="none" strokeLinejoin="round" />)}
      {pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r={segs.some((d) => d.includes('L')) ? 1.6 : 2.5} fill={color} />)}
    </svg>
  );
}
