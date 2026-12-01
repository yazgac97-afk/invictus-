import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import {
  Sun, LifeBuoy, Bot, Dumbbell, BarChart3, PanelRight, PanelLeft, Command, Lock, Maximize2, Minimize2, Menu, Search, Moon, ChevronDown, Star, X,
} from 'lucide-react';
import { S, update, uid, useStore, bootStatus, unlock, persist, lockNow } from './core/store';
import { t, tx } from './core/i18n';
import { go, back, useRoute } from './core/router';
import { isNative, startDesktopNotifier } from './core/platform';
import { MODULES, SECTIONS, findModule, moduleByPath, type ModuleDef } from './core/modules';
import { CONCEPTS, concept } from './content/concepts';
import { GAMES } from './content/games';
import { LESSONS } from './content/lessons';
import { MISSIONS } from './content/missions';
import { AIChat } from './ui/AIChat';
import { Btn, Card, CrisisHost, ToastHost, Note, toast, crisisCheck, cx } from './ui/kit';
import { LangToggle, PinButton, toggleLang } from './ui/nav';
import { Onboarding } from './ui/Onboarding';
import { QuickCapture } from './ui/QuickCapture';
import { latestCheckin } from './engines/planner';
import Today from './screens/Today';
import Train from './screens/Train';
import Checkin from './screens/Checkin';
import DayZero from './screens/DayZero';
import Calm from './screens/Calm';
import Coach from './screens/Coach';
import Critic from './screens/Critic';
import Dialogue from './screens/Dialogue';
import Sim from './screens/Sim';
import Approach, { RejectionLab } from './screens/Approach';
import Exposure from './screens/Exposure';
import Missions from './screens/Missions';
import Experiments from './screens/Experiments';
import Attention from './screens/Attention';
import Rumination from './screens/Rumination';
import Confidence from './screens/Confidence';
import Happiness from './screens/Happiness';
import Games from './screens/Games';
import Academy from './screens/Academy';
import Journal, { Manual, Weekly } from './screens/Journal';
import KnowledgeMap from './screens/KnowledgeMap';
import Analytics from './screens/Analytics';
import Program from './screens/Program';
import Research from './screens/Research';
import Settings from './screens/Settings';
import Voice from './screens/Voice';

const SCREENS: Record<string, ComponentType> = {
  '': Today, train: Train, checkin: Checkin, 'day-zero': DayZero, calm: Calm, coach: Coach, critic: Critic, dialogue: Dialogue, sim: Sim,
  approach: Approach, 'lab/rejection': RejectionLab, exposure: Exposure, missions: Missions, experiments: Experiments, attention: Attention,
  rumination: Rumination, confidence: Confidence, happiness: Happiness, games: Games, academy: Academy, journal: Journal, manual: Manual,
  weekly: Weekly, map: KnowledgeMap, analytics: Analytics, program: Program, research: Research, settings: Settings, voice: Voice,
};
type RouteDef = ModuleDef;
const FONTS: Record<string, string> = { inter: "'Inter Variable'", geist: "'Geist Variable'", plex: "'IBM Plex Sans'", manrope: "'Manrope Variable'" };
const BOTTOM: [string, ComponentType<any>, string, string][] = [['', Sun, 'Bugün', 'Today'], ['train', Dumbbell, 'Antrenman', 'Train'], ['coach', Bot, 'Koç', 'Coach'], ['analytics', BarChart3, 'İlerleme', 'Progress']];

export default function App() {
  const s = useStore();
  const route = useRoute();
  const [palette, setPalette] = useState(false);
  const [fullMain, setFullMain] = useState(false);
  const [rightMax, setRightMax] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const def = findModule(route);
  const Comp = SCREENS[def.path] || Today;
  useEffect(() => {
    const d = document.documentElement;
    d.dataset.theme = s.settings.theme;
    d.lang = s.settings.lang;
    d.style.setProperty('--fs', s.settings.fontSize + 'px');
    d.style.setProperty('--font', FONTS[s.settings.font]);
    d.style.setProperty('--rw', s.settings.rightWidth + 'px');
  }, [s.settings.theme, s.settings.lang, s.settings.fontSize, s.settings.font, s.settings.rightWidth]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'k') { e.preventDefault(); setPalette((p) => !p); }
      else if ((e.ctrlKey || e.metaKey) && e.shiftKey && k === 'l') { e.preventDefault(); toggleLang(); }
      else if (e.altKey && /^[1-5]$/.test(e.key)) { e.preventDefault(); const p = ['', 'train', 'coach', 'analytics', 'journal'][Number(e.key) - 1]; go('/' + p); }
    };
    window.addEventListener('keydown', h);
    const vis = () => document.visibilityState === 'hidden' && void persist();
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('beforeunload', vis);
    startDesktopNotifier();
    let off: (() => void) | undefined;
    if (isNative()) void import('@capacitor/app').then(({ App: CapApp }) => { void CapApp.addListener('backButton', () => { if (location.hash && location.hash !== '#/' && location.hash !== '#') back(); else void CapApp.minimizeApp(); }).then((l) => { off = () => void l.remove(); }); });
    return () => { window.removeEventListener('keydown', h); document.removeEventListener('visibilitychange', vis); off?.(); };
  }, []);
  useEffect(() => {
    document.querySelector('.content')?.scrollTo({ top: 0 }); setMoreOpen(false);
    if (bootStatus() === 'ready' && def.path && def.section !== 'system') update((st) => { st.settings.recent = [def.path, ...st.settings.recent.filter((x) => x !== def.path)].slice(0, 8); }, { silent: true });
  }, [def.path]);

  if (bootStatus() === 'loading') return <div className="lock"><span className="dim">INVICTUS…</span></div>;
  if (bootStatus() === 'locked') return <LockScreen />;

  const sectionLabel = SECTIONS.find(([id]) => id === def.section);
  const darkish = s.settings.theme !== 'light';
  return (
    <div className={cx('app', fullMain && 'fullscreen-main')}>
      <Sidebar def={def} />
      <main className="main">
        <header className="topbar">
          <span className="show-sm"><img src="./icon.svg" alt="" width={24} /></span>
          <span className="title">{sectionLabel && def.path && <span className="crumb hide-sm">{t(sectionLabel[1], sectionLabel[2])} /</span>}{t(...def.label)}</span>
          {def.path && def.section !== 'system' && <span className="hide-sm"><PinButton path={def.path} /></span>}
          <button className="btn sm sos" onClick={() => go('/calm')} title={t('Şu an zorlanıyorum', 'I\'m struggling right now')}><LifeBuoy /><span className="hide-xs hide-md">{t('Şu an zorlanıyorum', 'I\'m struggling right now')}</span></button>
          <LangToggle />
          <button className="iconbtn hide-sm" onClick={() => update((st) => { st.settings.theme = darkish ? 'light' : 'midnight'; })} title={t('Açık/koyu tema', 'Light/dark theme')}>{darkish ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button className="iconbtn hide-sm" onClick={() => setPalette(true)} title={t('Ara ve komutlar (Ctrl+K)', 'Search & commands (Ctrl+K)')}><Command size={18} /></button>
          <button className="iconbtn hide-sm" onClick={() => setFullMain(!fullMain)} title={t('Tam ekran çalışma alanı', 'Fullscreen workspace')}>{fullMain ? <Minimize2 size={18} /> : <Maximize2 size={18} />}</button>
          <button className={cx('iconbtn hide-sm', s.settings.rightOpen && 'on')} onClick={() => update((st) => { st.settings.rightOpen = !st.settings.rightOpen; })} title={t('Yardımcı panel (AI, açıklama, notlar)', 'Side panel (AI, explain, notes)')}><PanelRight size={18} /></button>
          <button className="iconbtn show-sm" onClick={() => setPalette(true)} title={t('Ara', 'Search')}><Search size={18} /></button>
        </header>
        <div className="content"><Comp key={def.path} /></div>
      </main>
      {s.settings.rightOpen && !fullMain && <RightPanel def={def} max={rightMax} setMax={setRightMax} />}
      <nav className="bottomnav">
        {BOTTOM.map(([p, I, a, b]) => <button key={p} className={def.path === p ? 'on' : ''} onClick={() => go('/' + p)}><I size={22} />{t(a, b)}</button>)}
        <button className={moreOpen ? 'on' : ''} onClick={() => setMoreOpen(!moreOpen)}><Menu size={22} />{t('Menü', 'Menu')}</button>
      </nav>
      {moreOpen && <MenuSheet def={def} onClose={() => setMoreOpen(false)} />}
      {palette && <Palette onClose={() => setPalette(false)} />}
      {!s.settings.onboarded && <Onboarding />}
      {s.settings.onboarded && <QuickCapture />}
      <SelectionMenu />
      <CrisisHost />
      <ToastHost />
    </div>
  );
}

function NavBtn({ m, on, onClick }: { m: ModuleDef; on: boolean; onClick?: () => void }) {
  const I = m.icon;
  return <button className={cx('navb', on && 'on')} onClick={() => { go('/' + m.path); onClick?.(); }} title={t(...m.label)} aria-current={on ? 'page' : undefined}><I /><span>{t(...m.label)}</span></button>;
}

function Sidebar({ def }: { def: RouteDef }) {
  const s = useStore();
  const [q, setQ] = useState('');
  const closed = new Set(s.drafts['nav-closed']?.split(',').filter(Boolean) || []);
  const ql = q.trim().toLocaleLowerCase();
  const visible = MODULES.filter((m) => m.section !== 'hidden' && (!ql || t(...m.label).toLocaleLowerCase().includes(ql)));
  const pinned = s.settings.pinned.map(moduleByPath).filter((m): m is ModuleDef => !!m);
  const toggleSec = (id: string) => update((st) => { const c = new Set(closed); c.has(id) ? c.delete(id) : c.add(id); st.drafts['nav-closed'] = [...c].join(','); }, { silent: false });
  return (
    <aside className={cx('side', s.settings.sidebarCollapsed && 'collapsed')}>
      <div className="brand"><img src="./icon.svg" alt="" /><span>INVICTUS</span></div>
      <div className="navsearch"><Search size={15} /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Menüde ara…', 'Filter menu…')} aria-label={t('Menüde ara', 'Filter menu')} /></div>
      <nav>
        {!ql && pinned.length > 0 && <>
          <div className="grp"><Star size={11} /> {t('Sabitlenenler', 'Pinned')}</div>
          {pinned.map((m) => <NavBtn key={'p-' + m.path} m={m} on={def.path === m.path} />)}
        </>}
        {SECTIONS.map(([id, tr, en]) => {
          const items = visible.filter((m) => m.section === id);
          if (!items.length) return null;
          const isClosed = !ql && closed.has(id) && !items.some((m) => m.path === def.path);
          return (
            <div key={id}>
              <button className="grp grpbtn" onClick={() => toggleSec(id)} aria-expanded={!isClosed}>{t(tr, en)}<ChevronDown size={12} className={cx('chev', isClosed && 'closed')} /></button>
              {!isClosed && items.map((m) => <NavBtn key={m.path} m={m} on={def.path === m.path} />)}
            </div>
          );
        })}
      </nav>
      <button className="navb" onClick={() => update((st) => { st.settings.sidebarCollapsed = !st.settings.sidebarCollapsed; })} style={{ margin: 8, width: 'auto' }}><PanelLeft /><span>{t('Daralt', 'Collapse')}</span></button>
    </aside>
  );
}

function MenuSheet({ def, onClose }: { def: RouteDef; onClose: () => void }) {
  const s = useStore();
  const pinned = s.settings.pinned.map(moduleByPath).filter((m): m is ModuleDef => !!m);
  return (
    <div className="modal-bg sheet-bg" onClick={onClose}>
      <div className="modal sheet" onClick={(e) => e.stopPropagation()}>
        <div className="row between" style={{ marginBottom: 8 }}><LangToggle /><button className="iconbtn" onClick={onClose} aria-label={t('Kapat', 'Close')}><X size={18} /></button></div>
        {pinned.length > 0 && <><div className="grp"><Star size={11} /> {t('Sabitlenenler', 'Pinned')}</div><div className="menugrid">{pinned.map((m) => <NavBtn key={'p' + m.path} m={m} on={def.path === m.path} onClick={onClose} />)}</div></>}
        {SECTIONS.map(([id, tr, en]) => {
          const items = MODULES.filter((m) => m.section === id);
          return <div key={id}><div className="grp">{t(tr, en)}</div><div className="menugrid">{items.map((m) => <NavBtn key={m.path} m={m} on={def.path === m.path} onClick={onClose} />)}</div></div>;
        })}
      </div>
    </div>
  );
}

function RightPanel({ def, max, setMax }: { def: RouteDef; max: boolean; setMax: (b: boolean) => void }) {
  const s = useStore();
  const tab = s.settings.rightTab;
  const drag = useRef<number | null>(null);
  const [note, setNote] = useState(s.drafts['route-note:' + def.path] || '');
  useEffect(() => { setNote(S().drafts['route-note:' + def.path] || ''); }, [def.path]);
  useEffect(() => {
    const mv = (e: PointerEvent) => { if (drag.current == null) return; const w = Math.max(280, Math.min(640, window.innerWidth - e.clientX)); update((st) => { st.settings.rightWidth = w; }, { silent: false }); };
    const up = () => { drag.current = null; };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
  }, []);
  const ci = latestCheckin(s);
  const today = new Date().toDateString();
  const n = (a: { ts: number }[]) => a.filter((x) => new Date(x.ts).toDateString() === today).length;
  const tabs: [string, string][] = [['ai', t('AI yardım', 'AI assist')], ['explain', t('Açıklama', 'Explain')], ['notes', t('Notlar', 'Notes')], ['related', t('Kavramlar', 'Concepts')], ['insights', t('İçgörüler', 'Insights')]];
  return (
    <aside className={cx('right', max && 'max')}>
      <div className="drag" onPointerDown={(e) => { drag.current = e.clientX; }} />
      <div className="rh">{tabs.map(([id, l]) => <button key={id} className={cx('btn ghost sm', tab === id && 'on')} onClick={() => update((st) => { st.settings.rightTab = id; })}>{l}</button>)}<span className="grow" /><button className="iconbtn" onClick={() => setMax(!max)} title={t('Genişlet', 'Expand')}>{max ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button><button className="iconbtn" onClick={() => update((st) => { st.settings.rightOpen = false; })} title={t('Kapat', 'Close')}>×</button></div>
      <div className="rb">
        {tab === 'ai' && <AIChat key={'rp-' + def.path} mode="socratic" compact context={t(...def.label)} />}
        {tab === 'explain' && <div><h3>{t(...def.label)}</h3><p className="selectable">{t(...def.explain)}</p><Note kind="violet">{t('INVICTUS teşhis koymaz ve tedavi yerine geçmez.', 'INVICTUS doesn\'t diagnose and isn\'t a substitute for treatment.')}</Note></div>}
        {tab === 'notes' && <div className="col"><textarea rows={10} value={note} onChange={(e) => { setNote(e.target.value); update((st) => { st.drafts['route-note:' + def.path] = e.target.value; }, { silent: true }); }} placeholder={t('Bu sayfa için hızlı not…', 'Quick note for this page…')} /><Btn size="sm" onClick={() => { if (!note.trim() || crisisCheck(note)) return; update((st) => { st.notes.push({ id: uid(), ts: Date.now(), updated: Date.now(), title: t(...def.label) + ' · ' + new Date().toLocaleDateString(), body: note, folder: t('Hızlı notlar', 'Quick notes'), tags: [def.path || 'today'] }); delete st.drafts['route-note:' + def.path]; }); setNote(''); toast(t('Günlüğe kaydedildi', 'Saved to journal')); }}>{t('Günlüğe kaydet', 'Save to journal')}</Btn></div>}
        {tab === 'related' && <div className="col">{def.related.length ? def.related.map((id) => { const c = concept(id); return c && <Card key={id} className="tight" onClick={() => go('/map?c=' + id)}><strong>{tx(c.name)}</strong><p className="small muted" style={{ margin: 0 }}>{tx(c.def)}</p></Card>; }) : <p className="muted small">{t('Bu sayfa için ilgili kavram yok.', 'No related concepts for this page.')}</p>}</div>}
        {tab === 'insights' && <div className="col small">
          <div className="kv"><dt>{t('Bugünkü check-in', 'Check-in today')}</dt><dd>{n(s.checkins)}</dd><dt>{t('Düşünce kaydı', 'Thought records')}</dt><dd>{n(s.thoughts)}</dd><dt>{t('Simülasyon', 'Simulations')}</dt><dd>{n(s.sims)}</dd><dt>{t('Görev', 'Missions')}</dt><dd>{n(s.missions.filter((m) => m.status === 'done'))}</dd><dt>{t('Oyun oturumu', 'Game sessions')}</dt><dd>{n(s.games)}</dd></div>
          {ci && <p className="muted">{t('Son check-in:', 'Last check-in:')} {Object.entries(ci.values).map(([k, v]) => `${k} ${v}`).join(' · ')}</p>}
          <p className="dim">{t('Bir gün kötü hissetmek, gelişimin geriye gittiği anlamına gelmez.', 'Feeling bad one day doesn\'t mean your progress is going backwards.')}</p>
        </div>}
      </div>
    </aside>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const items = useMemo(() => {
    const cmd = (label: string, run: () => void) => ({ label, sub: t('Komut', 'Command'), to: '', run });
    const recent = S().settings.recent.map(moduleByPath).filter((m): m is ModuleDef => !!m);
    return [
      ...recent.map((r) => ({ label: t(...r.label), sub: t('Son kullanılan', 'Recent'), to: '/' + r.path })),
      cmd(t('Dili değiştir → English', 'Switch language → Türkçe'), toggleLang),
      cmd(t('Açık/koyu tema', 'Toggle light/dark theme'), () => update((st) => { st.settings.theme = st.settings.theme === 'light' ? 'midnight' : 'light'; })),
      cmd(t('Yeni check-in', 'New check-in'), () => go('/checkin')),
      cmd(t('Bugünün notunu aç', "Open today's note"), () => go('/journal?daily=1')),
      cmd(t('Yardımcı paneli aç/kapat', 'Toggle side panel'), () => update((st) => { st.settings.rightOpen = !st.settings.rightOpen; })),
      ...(S().settings.privacy.pinEnabled ? [cmd(t('Şimdi kilitle', 'Lock now'), () => void lockNow())] : []),
      ...MODULES.filter((r) => r.section !== 'hidden' || r.path === 'day-zero').map((r) => ({ label: t(...r.label), sub: t('Menü', 'Menu'), to: '/' + r.path })),
      ...GAMES.map((g) => ({ label: tx(g.title), sub: t('Oyun', 'Game'), to: '/games/' + g.id })),
      ...LESSONS.map((l) => ({ label: tx(l.title), sub: t('Ders', 'Lesson'), to: '/academy/' + l.id })),
      ...MISSIONS.map((m) => ({ label: tx(m.title), sub: t('Görev', 'Mission'), to: '/missions?id=' + m.id })),
      ...CONCEPTS.map((c) => ({ label: tx(c.name), sub: t('Kavram', 'Concept'), to: '/map?c=' + c.id })),
      ...S().notes.map((n) => ({ label: n.title, sub: t('Not', 'Note'), to: '/journal?id=' + n.id })),
    ] as { label: string; sub: string; to: string; run?: () => void }[];
  }, []);
  const res = items.filter((x) => !q || (x.label + ' ' + x.sub).toLocaleLowerCase().includes(q.toLocaleLowerCase())).slice(0, 40);
  const choose = (x: (typeof items)[number]) => { if (x.run) x.run(); else go(x.to); onClose(); };
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()} style={{ alignItems: 'start', paddingTop: '10vh' }}>
      <div className="modal palette">
        <input autoFocus type="text" value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} placeholder={t('Egzersiz, ders, görev, kavram, not veya menü ara…', 'Search exercises, lessons, missions, concepts, notes or menus…')}
          onKeyDown={(e) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(res.length - 1, i + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(0, i - 1)); } if (e.key === 'Enter' && res[i]) choose(res[i]); }} />
        <div className="res">{res.map((x, k) => <button key={k} className={k === i ? 'on' : ''} onMouseEnter={() => setI(k)} onClick={() => choose(x)}><span className="grow">{x.label}</span><span className="badge">{x.sub}</span></button>)}{!res.length && <p className="dim" style={{ padding: 10 }}>—</p>}</div>
        <div className="palfoot dim small"><span><kbd>↑</kbd><kbd>↓</kbd> {t('seç', 'select')}</span><span><kbd>Enter</kbd> {t('aç', 'open')}</span><span><kbd>Alt</kbd>+<kbd>1–5</kbd> {t('hızlı geçiş', 'quick jump')}</span><span><kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>L</kbd> TR/EN</span></div>
      </div>
    </div>
  );
}

/** Global text-selection menu: works on any `.selectable` text, lesson, AI answer or exercise. */
function SelectionMenu() {
  const [st, setSt] = useState<{ x: number; y: number; text: string; source: string } | null>(null);
  useEffect(() => {
    const h = () => setTimeout(() => {
      const sel = window.getSelection();
      const text = sel?.toString().trim() || '';
      if (!sel || text.length < 3 || sel.rangeCount === 0) { setSt(null); return; }
      const node = sel.anchorNode?.parentElement;
      if (!node?.closest('.selectable, .md, .msg, .note, .card h3')) { setSt(null); return; }
      if (node.closest('textarea, input')) return;
      const r = sel.getRangeAt(0).getBoundingClientRect();
      const source = node.closest('[data-source]')?.getAttribute('data-source') || location.hash.replace('#', '') || '/';
      setSt({ x: Math.min(window.innerWidth - 390, Math.max(8, r.left)), y: Math.max(8, r.top - 50), text: text.slice(0, 600), source });
    }, 10);
    document.addEventListener('mouseup', h); document.addEventListener('touchend', h);
    return () => { document.removeEventListener('mouseup', h); document.removeEventListener('touchend', h); };
  }, []);
  if (!st) return null;
  const close = () => { setSt(null); window.getSelection()?.removeAllRanges(); };
  const toAI = (prompt: string) => { update((s) => { s.settings.rightOpen = true; s.settings.rightTab = 'ai'; }); go('/coach'); setTimeout(() => { const ta = document.querySelector('.content textarea') as HTMLTextAreaElement | null; if (ta) { const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!; setter.call(ta, prompt); ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); } }, 250); close(); };
  const acts: [string, () => void][] = [
    [t('Vurgula', 'Highlight'), () => { update((s) => { s.highlights.push({ id: uid(), ts: Date.now(), text: st.text, source: st.source }); }); toast(t('Vurgulandı', 'Highlighted')); close(); }],
    [t('Not ekle', 'Add note'), () => { const n = window.prompt(t('Not:', 'Note:')); if (n != null) update((s) => { s.highlights.push({ id: uid(), ts: Date.now(), text: st.text, source: st.source, note: n }); }); close(); }],
    [t('Açıkla', 'Explain'), () => toAI(t('Bunu açıkla: ', 'Explain this: ') + `"${st.text}"`)],
    [t('Parçala', 'Dissect'), () => toAI(t('Bunu parçalarına ayır: ', 'Dissect this: ') + `"${st.text}"`)],
    [t('AI\'a sor', 'Ask AI'), () => toAI(`"${st.text}" — `)],
    [t('Sezgi ver', 'Give intuition'), () => toAI(t('Bunun sezgisini ver: ', 'Give me the intuition for: ') + `"${st.text}"`)],
    [t('Örnek göster', 'Show example'), () => toAI(t('Gerçek hayattan örnek ver: ', 'Give a real-life example of: ') + `"${st.text}"`)],
    [t('Kart oluştur', 'Create flashcard'), () => { update((s) => { s.flashcards.push({ id: uid(), ts: Date.now(), front: st.text, back: t('Kendi kelimelerinle açıkla.', 'Explain in your own words.'), box: 1, due: Date.now(), source: st.source }); }); toast(t('Kart oluşturuldu', 'Card created')); close(); }],
    [t('Kavrama bağla', 'Link to concept'), () => { const name = window.prompt(t('Kavram adı (ör. Zihin okuma):', 'Concept name (e.g. Mind reading):')); const c = name && CONCEPTS.find((x) => tx(x.name).toLowerCase().includes(name.toLowerCase())); if (c) update((s) => { s.highlights.push({ id: uid(), ts: Date.now(), text: st.text, source: st.source, note: '→ ' + tx(c.name) }); s.conceptNotes[c.id] = ((s.conceptNotes[c.id] || '') + '\n• ' + st.text).trim(); }); toast(c ? t('Kavrama bağlandı', 'Linked to concept') : t('Kavram bulunamadı', 'Concept not found')); close(); }],
    [t('İçgörü olarak kaydet', 'Save to insights'), () => { update((s) => { s.notes.push({ id: uid(), ts: Date.now(), updated: Date.now(), title: t('İçgörü', 'Insight') + ': ' + st.text.slice(0, 40), body: `> ${st.text}\n\n_${st.source}_`, folder: t('İçgörüler', 'Insights'), tags: ['insight'], insight: true }); }); toast(t('Kaydedildi', 'Saved')); close(); }],
    [t('Egzersiz oluştur', 'Create an exercise'), () => toAI(t('Bundan 2 dakikalık etkileşimli bir egzersiz oluştur: ', 'Create a 2-minute interactive exercise from: ') + `"${st.text}"`)],
  ];
  return <div className="selmenu noprint" style={{ left: st.x, top: st.y }} onMouseDown={(e) => e.preventDefault()}>{acts.map(([l, f]) => <button key={l} onClick={f}>{l}</button>)}</div>;
}

function LockScreen() {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="lock">
      <Card style={{ width: 'min(360px, 100%)', textAlign: 'center' }}>
        <div className="row" style={{ justifyContent: 'flex-end' }}><LangToggle /></div>
        <img src="./icon.svg" alt="" width={56} />
        <h2 style={{ marginTop: 10 }}>INVICTUS</h2>
        <p className="muted small">{t('Verilerin şifreli. Devam etmek için PIN\'ini gir.', 'Your data is encrypted. Enter your PIN to continue.')}</p>
        <input type="password" inputMode="numeric" autoFocus value={pin} onChange={(e) => { setPin(e.target.value); setErr(false); }} onKeyDown={async (e) => { if (e.key === 'Enter') { setBusy(true); setErr(!(await unlock(pin))); setBusy(false); } }} style={{ textAlign: 'center', fontSize: '1.3em', letterSpacing: '.3em' }} />
        {err && <p style={{ color: 'var(--bad)' }} className="small">{t('PIN yanlış.', 'Wrong PIN.')}</p>}
        <Btn kind="pri" style={{ marginTop: 10, width: '100%' }} disabled={busy} onClick={async () => { setBusy(true); setErr(!(await unlock(pin))); setBusy(false); }}><Lock />{busy ? '…' : t('Kilidi aç', 'Unlock')}</Btn>
      </Card>
    </div>
  );
}
