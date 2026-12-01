import { useState } from 'react';
import { CheckCircle2, Circle, GripVertical, EyeOff, Eye, Settings2, Play, ArrowRight, ClipboardCheck, LifeBuoy, Scale, NotebookPen, Target, Bot, Sparkles } from 'lucide-react';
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
const CARD_IDS = ['plan', 'state', 'challenge', 'critic', 'sim', 'relief', 'activity', 'reflection', 'weekly', 'notes', 'continue'];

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
  const weekAgo = Date.now() - 7 * 86400000;
  const week = {
    acted: s.exposures.filter((e) => e.ts > weekAgo && (e.status === 'done' || e.status === 'partial')).length + s.missions.filter((m) => m.ts > weekAgo && m.status === 'done').length,
    exps: s.experiments.filter((e) => e.ts > weekAgo).length,
    sims: s.sims.filter((x) => x.ts > weekAgo).length,
    days: new Set([...s.checkins, ...s.games, ...s.thoughts].filter((x) => x.ts > weekAgo).map((x) => dayKey(x.ts))).size,
  };
  const now = Date.now();
  const series = (key: 'anxiety' | 'mood', days: number, end = now) => dailySeries(s.checkins, (c) => c.values[key], new Date(end - (days - 1) * 86400000).setHours(0, 0, 0, 0), end).map((p) => p.v);
  const anx14 = series('anxiety', 14), mood14 = series('mood', 14);
  const avg = (a: (number | null)[]) => mean(a.filter((x): x is number => x != null));
  const anxNow = avg(anx14.slice(-7)), anxPrev = avg(anx14.slice(0, -7)), moodNow = avg(mood14.slice(-7));
  const next = plan.find((p) => !p.done);
  const focusMods = MODULES.filter((m) => m.goal && s.settings.focus.includes(m.goal)).slice(0, 6);
  const QUICK: [string, typeof Bot, string, string, string][] = [
    ['/checkin', ClipboardCheck, 'Check-in', 'Check-in', '1 dk'], ['/calm', LifeBuoy, 'Hızlı destek', 'Quick support', '1–5 dk'], ['/critic', Scale, 'Düşünce kaydı', 'Thought record', '5 dk'],
    ['/journal?daily=1', NotebookPen, 'Günün notu', 'Daily note', '2 dk'], ['/missions?id=' + mission.id, Target, 'Günün görevi', 'Mission', `${mission.minutes || 1} dk`], ['/coach', Bot, 'AI koç', 'AI coach', ''],
  ];
  const order = [...s.settings.dashOrder.filter((id) => CARD_IDS.includes(id)), ...CARD_IDS.filter((id) => !s.settings.dashOrder.includes(id))];
  const hidden = new Set(s.settings.dashHidden);
  const move = (from: string, to: string) => update((st) => { const o = [...order]; const i = o.indexOf(from), j = o.indexOf(to); o.splice(i, 1); o.splice(j, 0, from); st.settings.dashOrder = o; });
  const hour = new Date().getHours();
  const greet = hour < 12 ? t('Günaydın', 'Good morning') : hour < 18 ? t('İyi günler', 'Good afternoon') : t('İyi akşamlar', 'Good evening');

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
        <div className="kv"><dt>{t('Korkuya rağmen eylem', 'Acted despite fear')}</dt><dd>{week.acted}</dd><dt>{t('Davranışsal deney', 'Experiments')}</dt><dd>{week.exps}</dd><dt>{t('Simülasyon', 'Simulations')}</dt><dd>{week.sims}</dd><dt>{t('Pratik yapılan gün', 'Days practised')}</dt><dd>{week.days}/7</dd></div>
        <span className="dim small">{t('Seri (streak) tutulmaz; ara vermek ilerlemeyi silmez.', 'No streaks; taking a break doesn\'t erase progress.')}</span>
        <Btn size="sm" onClick={() => go('/weekly')}>{t('Haftalık rapor', 'Weekly report')}</Btn>
      </div>) },
    notes: { title: t('Kişisel notlar', 'Personal notes'), body: s.notes.length ? (
      <div className="col" style={{ gap: 4 }}>{[...s.notes].sort((a, b) => b.updated - a.updated).slice(0, 3).map((n) => <button key={n.id} className="navb" onClick={() => go('/journal?id=' + n.id)}>{n.title || t('(başlıksız)', '(untitled)')}</button>)}</div>) : <span className="muted small">{t('Henüz not yok.', 'No notes yet.')}</span> },
    continue: { title: t('Kaldığın yerden devam et', 'Continue where you left off'), body: s.last ? (
      <div className="col"><span>{s.last.label}</span><span className="dim">{fmtDate(s.last.ts, true)}</span><Btn size="sm" onClick={() => go(s.last!.route)}>{t('Devam et', 'Continue')}</Btn></div>) : <span className="muted small">{t('İlk egzersizinden sonra burada görünecek.', 'Appears after your first exercise.')}</span> },
  };

  return (
    <div className="wrap">
      <div className="row between top">
        <div><h1>{greet}</h1><p className="muted">{fmtDate(Date.now())} · {t('Korkuyu yok etmek değil; onun varlığında özgürce hareket edebilmek.', 'Not eliminating fear — becoming free to act in its presence.')}</p></div>
        <Btn kind="ghost" size="sm" onClick={() => setCustomize(!customize)}><Settings2 />{customize ? t('Bitti', 'Done') : t('Düzenle', 'Customize')}</Btn>
      </div>

      {!s.dayZero.done && (
        <Card className="p2" style={{ marginBottom: 14, borderColor: 'var(--acc)' }}>
          <div className="row between"><div><h3>{t('Gün Sıfır protokolü · 20 dakika', 'Day Zero protocol · 20 minutes')}</h3><span className="muted">{t('Sadece anket değil: kendi korku döngünü gör, bir simülasyon yap ve küçük bir gerçek hayat adımı seç.', 'Not just surveys: see your fear loop, do a simulation and choose one small real-life step.')}</span></div><Btn kind="pri" onClick={() => go('/day-zero')}>{s.dayZero.step ? t('Devam et', 'Continue') : t('Başla', 'Start')}</Btn></div>
        </Card>
      )}

      <div className="hero">
        <div className="hero-main">
          <span className="eyebrow">{next ? t('Sıradaki adım', 'Your next step') : t('Bugünkü plan tamam', 'Today\'s plan is done')}</span>
          {next ? <>
            <h2 style={{ margin: '4px 0 2px' }}>{tx(next.title)}</h2>
            <p className="muted small" style={{ margin: 0 }}>{tx(next.why)}</p>
            <div className="row" style={{ marginTop: 12 }}><Btn kind="pri" onClick={() => go(next.route)}><Play size={16} />{t('Başla', 'Start')} · {next.minutes} {t('dk', 'min')}</Btn><Btn kind="ghost" size="sm" onClick={() => document.getElementById('plan-card')?.scrollIntoView({ behavior: 'smooth' })}>{t('Tüm plan', 'Full plan')}</Btn></div>
          </> : <>
            <p className="muted" style={{ margin: '6px 0 0' }}>{t('İstersen kısa bir değerlendirme yaz ya da serbest antrenman yap. Dinlenmek de geçerli bir seçim.', 'Write a short reflection or do some free training if you like. Resting is a valid choice too.')}</p>
            <div className="row" style={{ marginTop: 12 }}><Btn onClick={() => go('/journal?daily=1')}>{t('Günün notu', 'Daily note')}</Btn><Btn onClick={() => go('/train')}>{t('Antrenman merkezi', 'Training hub')}</Btn></div>
          </>}
        </div>
        <div className="hero-ring"><Ring v={done / Math.max(1, plan.length)} size={86} /><span className="ringlbl"><strong>{done}/{plan.length}</strong><span className="dim">{t('adım', 'steps')}</span></span></div>
      </div>

      <div className="quick">
        {QUICK.map(([to, I, tr, en, d]) => <button key={to} className="qa" onClick={() => go(to)}><I size={20} /><span>{t(tr, en)}</span>{d && <span className="dim">{d}</span>}</button>)}
      </div>

      <div className="kpis">
        <div className="kpi"><span className="dim">{t('Pratik yapılan gün · 7g', 'Days practised · 7d')}</span><strong>{week.days}<small>/7</small></strong><div className="dots7">{Array.from({ length: 7 }, (_, i) => { const dk = dayKey(now - (6 - i) * 86400000); const on = [...s.checkins, ...s.games, ...s.thoughts].some((x) => dayKey(x.ts) === dk); return <span key={i} className={cx(on && 'on')} />; })}</div></div>
        <div className="kpi"><span className="dim">{t('Korkuya rağmen eylem · 7g', 'Acted despite fear · 7d')}</span><strong>{week.acted}</strong><span className="dim small">{week.exps} {t('deney', 'experiments')} · {week.sims} {t('simülasyon', 'sims')}</span></div>
        <div className="kpi"><span className="dim">{t('Ort. kaygı · 7g', 'Avg anxiety · 7d')}</span><strong>{anxNow == null ? '—' : Math.round(anxNow)}</strong>
          <span className="dim small">{anxNow != null && anxPrev != null ? (Math.round(anxNow - anxPrev) === 0 ? t('önceki 7 günle aynı', 'same as previous 7 days') : `${anxNow < anxPrev ? '↓' : '↑'} ${Math.abs(Math.round(anxNow - anxPrev))} ${t('önceki 7 güne göre', 'vs previous 7 days')}`) : t('karşılaştırma için veri az', 'not enough data to compare')}</span>
          <Spark vals={anx14} color="var(--warn)" /></div>
        <div className="kpi"><span className="dim">{t('Ort. ruh hali · 7g', 'Avg mood · 7d')}</span><strong>{moodNow == null ? '—' : Math.round(moodNow)}</strong><span className="dim small">{t('Son 14 gün', 'Last 14 days')}</span><Spark vals={mood14} color="var(--teal)" /></div>
      </div>

      {focusMods.length > 0 && <div className="focusrow">
        <span className="dim small"><Sparkles size={14} style={{ verticalAlign: -2 }} /> {t('Odak alanların için', 'For your focus areas')} ({s.settings.focus.map((g) => { const G = GOALS.find((x) => x[0] === g); return G ? t(G[1], G[2]) : g; }).join(', ')}):</span>
        {focusMods.map((m) => { const I = m.icon; return <button key={m.path} className="chip" onClick={() => go('/' + m.path)}><I size={14} />{t(...m.label)}</button>; })}
      </div>}

      <div className="row" style={{ marginBottom: 12 }}>
        <span className="dim small">{t('Bugünkü mod:', 'Today\'s mode:')}</span>
        {MODES.map(([m, tr, en, dtr, den]) => <Chip key={m} on={mode === m} onClick={() => update((st) => { st.settings.dayMode = m; })} title={t(dtr, den)}>{t(tr, en)}</Chip>)}
      </div>
      {suggestRecovery(s) && mode !== 'recovery' && <div style={{ marginBottom: 12 }}><Note kind="violet">{t('Bugünkü check-in enerjinin veya ruh halinin düşük olduğunu gösteriyor. İstersen Toparlanma moduna geçebilirsin; bu bir geri adım değil.', 'Today\'s check-in shows low energy or mood. You can switch to Recovery mode — that\'s not a step back.')} <Btn size="sm" onClick={() => update((st) => { st.settings.dayMode = 'recovery'; })}>{t('Toparlanma moduna geç', 'Switch to Recovery')}</Btn></Note></div>}
      {phase ? <div className="dim" style={{ marginBottom: 12 }}>{t('90 günlük program', '90-day program')} · {t('Gün', 'Day')} {pday} · {tx(phase.title)} <button className="btn ghost sm" onClick={() => go('/program')}>{t('Programı aç', 'Open program')}</button></div>
        : <div className="dim" style={{ marginBottom: 12 }}>{t('İsteğe bağlı 90 günlük uyarlanabilir program henüz başlatılmadı.', 'The optional 90-day adaptive program hasn\'t been started.')} <button className="btn ghost sm" onClick={() => go('/program')}>{t('İncele', 'Explore')}</button></div>}

      <div className="grid">
        {order.filter((id) => customize || !hidden.has(id)).map((id) => {
          const c = cards[id];
          return (
            <Card key={id} id={id + '-card'} className={hidden.has(id) ? 'flat' : ''} style={{ gridColumn: c.wide ? '1 / -1' : undefined, opacity: hidden.has(id) ? 0.5 : 1 }}
              draggable={customize} onDragStart={() => setDragId(id)} onDragOver={(e) => customize && e.preventDefault()} onDrop={() => { if (dragId && dragId !== id) move(dragId, id); setDragId(null); }}>
              <div className="row between" style={{ marginBottom: 6 }}>
                <h3 style={{ margin: 0 }}>{c.title}</h3>
                {customize && <div className="row" style={{ gap: 2 }}><GripVertical size={16} className="dim" style={{ cursor: 'grab' }} /><button className="iconbtn" onClick={() => update((st) => { st.settings.dashHidden = hidden.has(id) ? st.settings.dashHidden.filter((x) => x !== id) : [...st.settings.dashHidden, id]; })} title={t('Gizle/göster', 'Hide/show')}>{hidden.has(id) ? <Eye size={16} /> : <EyeOff size={16} />}</button></div>}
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

function Ring({ v, size = 64 }: { v: number; size?: number }) {
  const r = size / 2 - 5, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, v));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="ring" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--p3)" strokeWidth="6" fill="none" />
      {p > 0 && <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--teal)" strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
    </svg>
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
