/**
 * Concept explorer: searchable list (default) + graph mode.
 * Fixes the 0.2 "crowded graph" problem at its roots:
 *  - the old force layout clamped nodes to the frame edges and was drawn through a fixed viewBox, so when the
 *    card narrowed (side panel open, Fold) everything shrank and labels collided;
 *  - now the SVG is sized in real pixels (ResizeObserver), labels keep a 12 px minimum, zoom moves positions
 *    instead of scaling text, and labels are placed by priority with collision checks (selected + neighbours
 *    always shown; others appear when there is room or on hover/focus).
 */
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPE } from 'react';
import { Search, ZoomIn, ZoomOut, Maximize, RotateCcw, Crosshair, List, Share2 } from 'lucide-react';
import { S, useStore } from '../core/store';
import { t, tx, fold } from '../core/i18n';
import { CONCEPTS, concept, EVIDENCE_LABEL, type Concept } from '../content/concepts';
import { hash, rng } from '../engines/rng';
import { Btn, Card, Chip, cx } from './kit';
import { ConceptPanel } from '../screens/KnowledgeMap';

export const GROUP_COLOR: Record<Concept['group'], string> = { fear: 'var(--g-fear)', cognition: 'var(--g-cog)', behaviour: 'var(--g-beh)', self: 'var(--g-self)', acceptance: 'var(--g-acc)', connection: 'var(--g-con)', wellbeing: 'var(--g-well)' };
export const GROUP_LABEL: Record<Concept['group'], [string, string]> = { fear: ['Korku', 'Fear'], cognition: ['Düşünce', 'Cognition'], behaviour: ['Davranış', 'Behaviour'], self: ['Benlik', 'Self'], acceptance: ['Kabul', 'Acceptance'], connection: ['Bağlantı', 'Connection'], wellbeing: ['İyi oluş', 'Wellbeing'] };
const GROUPS = Object.keys(GROUP_LABEL) as Concept['group'][];
type EdgeKind = 'system' | 'user' | 'suggested';
type Edge = [string, string, EdgeKind];


export function conceptEdges(): Edge[] {
  const s = S();
  const out: Edge[] = [];
  const seen = new Set<string>();
  const add = (a: string, b: string, k: EdgeKind) => { const key = [a, b].sort().join('|'); if (seen.has(key) || !concept(a) || !concept(b)) return; seen.add(key); out.push([a, b, k]); };
  for (const l of s.conceptLinks) if (l.status === 'accepted') add(l.from, l.to, 'user');
  for (const c of CONCEPTS) for (const r of c.related) add(c.id, r, 'system');
  for (const l of s.conceptLinks) if (l.status === 'suggested') add(l.from, l.to, 'suggested');
  return out;
}

/** Fruchterman–Reingold in unit space, deterministic, no frame clamping (the view fits the bounding box instead). */
export function forceLayout(ids: string[], edges: [string, string][]): Record<string, { x: number; y: number }> {
  const n = ids.length, r = rng(hash(ids.join(',')));
  const pos: Record<string, { x: number; y: number }> = {};
  ids.forEach((id, i) => {
    const g = GROUPS.indexOf(concept(id)?.group ?? 'fear');
    const a = (g / GROUPS.length) * Math.PI * 2 + (r() - 0.5) * 0.8, rad = 0.25 + r() * 0.2;
    pos[id] = { x: Math.cos(a) * rad, y: Math.sin(a) * rad };
  });
  const k = Math.sqrt(1 / n) * 0.9;
  let temp = 0.12;
  for (let it = 0; it < 400; it++) {
    const d: Record<string, { x: number; y: number }> = Object.fromEntries(ids.map((id) => [id, { x: 0, y: 0 }]));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const A = pos[ids[i]], B = pos[ids[j]]; let dx = A.x - B.x, dy = A.y - B.y; const dist = Math.max(1e-3, Math.hypot(dx, dy));
      const f = (k * k) / dist; dx /= dist; dy /= dist;
      d[ids[i]].x += dx * f; d[ids[i]].y += dy * f; d[ids[j]].x -= dx * f; d[ids[j]].y -= dy * f;
    }
    for (const [a, b] of edges) {
      const A = pos[a], B = pos[b]; if (!A || !B) continue; let dx = A.x - B.x, dy = A.y - B.y; const dist = Math.max(1e-3, Math.hypot(dx, dy));
      const f = (dist * dist) / k; dx /= dist; dy /= dist;
      d[a].x -= dx * f; d[a].y -= dy * f; d[b].x += dx * f; d[b].y += dy * f;
    }
    for (const id of ids) { const v = d[id]; const len = Math.max(1e-6, Math.hypot(v.x, v.y)); const step = Math.min(len, temp); pos[id].x += (v.x / len) * step; pos[id].y += (v.y / len) * step; pos[id].x *= 0.995; pos[id].y *= 0.995; }
    temp *= 0.985;
  }
  // normalise to [0,1]
  const xs = ids.map((i) => pos[i].x), ys = ids.map((i) => pos[i].y);
  const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
  const sx = maxx - minx || 1, sy = maxy - miny || 1;
  for (const id of ids) pos[id] = { x: (pos[id].x - minx) / sx, y: (pos[id].y - miny) / sy };
  return pos;
}

export interface LabelBox { id: string; x: number; y: number; w: number; h: number; anchor: 'start' | 'middle' | 'end' }
/** Greedy label placement by priority; returns only labels that don't overlap. `force` ids are always placed. */
export function placeLabels(nodes: { id: string; x: number; y: number; text: string; prio: number; force?: boolean }[], W: number, H: number, font = 12): LabelBox[] {
  const placed: LabelBox[] = [];
  const hit = (b: LabelBox) => placed.some((p) => b.x < p.x + p.w + 2 && b.x + b.w + 2 > p.x && b.y < p.y + p.h + 1 && b.y + b.h + 1 > p.y) || nodes.some((n) => n.x > b.x - 6 && n.x < b.x + b.w + 6 && n.y > b.y - 6 && n.y < b.y + b.h + 6);
  for (const n of [...nodes].sort((a, b) => b.prio - a.prio)) {
    const w = n.text.length * font * 0.56 + 4, h = font + 4;
    const cands = ([
      { id: n.id, x: n.x - w / 2, y: n.y - 12 - h, w, h, anchor: 'middle' }, { id: n.id, x: n.x - w / 2, y: n.y + 12, w, h, anchor: 'middle' },
      { id: n.id, x: n.x + 12, y: n.y - h / 2, w, h, anchor: 'start' }, { id: n.id, x: n.x - 12 - w, y: n.y - h / 2, w, h, anchor: 'end' },
    ] as LabelBox[]).filter((b) => b.x >= 2 && b.x + b.w <= W - 2 && b.y >= 2 && b.y + b.h <= H - 2);
    const ok = cands.find((b) => !hit(b)) || (n.force ? cands[0] || { id: n.id, x: Math.max(2, Math.min(W - w - 2, n.x - w / 2)), y: Math.max(2, n.y - 12 - h), w, h, anchor: 'middle' as const } : undefined);
    if (ok) placed.push(ok);
  }
  return placed;
}

function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ w: 600, h: 480 });
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.max(240, Math.round(e.contentRect.width)), h: Math.max(320, Math.round(e.contentRect.height)) }));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

export function ConceptExplorer({ sel, setSel }: { sel: string | null; setSel: (s: string | null) => void }) {
  useStore();
  const [view, setView] = useState<'list' | 'graph'>('list');
  return (
    <div className="explorer">
      <div className="row" style={{ marginBottom: 10 }} role="group" aria-label={t('Görünüm', 'View')}>
        <div className="seg"><button className={view === 'list' ? 'on' : ''} aria-pressed={view === 'list'} onClick={() => setView('list')}><List size={15} /> {t('Liste', 'List')}</button><button className={view === 'graph' ? 'on' : ''} aria-pressed={view === 'graph'} onClick={() => setView('graph')}><Share2 size={15} /> {t('Grafik', 'Graph')}</button></div>
      </div>
      <div className="explorer-body">
        <div className="explorer-main">{view === 'list' ? <ConceptList sel={sel} setSel={setSel} /> : <ConceptGraph sel={sel} setSel={setSel} />}</div>
        <div className="explorer-side">{sel ? <ConceptPanel id={sel} onNav={setSel} /> : <Card><p className="muted" style={{ margin: 0 }}>{t('Bir kavram seç: tanım, sende nasıl görünebileceği, bağlantılar, egzersizler ve kaynaklar burada açılır.', 'Pick a concept: definition, how it may show up for you, links, exercises and sources open here.')}</p></Card>}</div>
      </div>
    </div>
  );
}

function ConceptList({ sel, setSel }: { sel: string | null; setSel: (s: string | null) => void }) {
  const [q, setQ] = useState('');
  const [g, setG] = useState<Concept['group'] | 'all'>('all');
  const edges = useMemo(conceptEdges, [S().conceptLinks.length]);
  const deg = (id: string) => edges.filter((e) => e[2] !== 'suggested' && (e[0] === id || e[1] === id)).length;
  const fq = fold(q.trim());
  const list = CONCEPTS.filter((c) => (g === 'all' || c.group === g) && (!fq || fold(tx(c.name) + ' ' + c.name.tr + ' ' + c.name.en).includes(fq))).sort((a, b) => tx(a.name).localeCompare(tx(b.name), 'tr'));
  return (
    <Card className="flush">
      <div className="pad">
        <div className="searchbox"><Search size={16} aria-hidden /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Kavram ara… (ör. zihin okuma)', 'Search concepts… (e.g. mind reading)')} aria-label={t('Kavram ara', 'Search concepts')} /></div>
        <div className="row" style={{ marginTop: 8, gap: 6 }}><Chip on={g === 'all'} onClick={() => setG('all')}>{t('Tümü', 'All')} · {CONCEPTS.length}</Chip>{GROUPS.map((x) => <Chip key={x} on={g === x} onClick={() => setG(x)}><span className="gdot" style={{ background: GROUP_COLOR[x] }} aria-hidden />{t(...GROUP_LABEL[x])}</Chip>)}</div>
      </div>
      <ul className="rows" aria-label={t('Kavramlar', 'Concepts')}>
        {list.map((c) => (
          <li key={c.id}><button className={cx('rowbtn', sel === c.id && 'on')} aria-current={sel === c.id ? 'true' : undefined} onClick={() => setSel(c.id)}>
            <span className="gdot" style={{ background: GROUP_COLOR[c.group] }} aria-hidden />
            <span className="grow"><strong>{tx(c.name)}</strong><span className="dim small"> · {t(...GROUP_LABEL[c.group])}</span></span>
            <span className="tag">{tx(EVIDENCE_LABEL[c.evidence])}</span><span className="dim small tnum">{deg(c.id)} {t('bağ', 'links')}</span>
          </button></li>
        ))}
        {!list.length && <li className="pad muted">{t('Eşleşen kavram yok.', 'No matching concepts.')}</li>}
      </ul>
    </Card>
  );
}

function ConceptGraph({ sel, setSel }: { sel: string | null; setSel: (s: string | null) => void }) {
  const [boxRef, { w: W, h: H }] = useSize<HTMLDivElement>();
  const [scope, setScope] = useState<'focus' | 'all'>(sel ? 'focus' : 'all');
  const [view, setView] = useState({ z: 1, cx: 0.5, cy: 0.5 });
  const [hover, setHover] = useState<string | null>(null);
  const edges = useMemo(conceptEdges, [S().conceptLinks.length, S().conceptLinks.filter((l) => l.status === 'accepted').length]);
  const allIds = CONCEPTS.map((c) => c.id);
  const fullPos = useMemo(() => forceLayout(allIds, edges.filter((e) => e[2] !== 'suggested').map(([a, b]) => [a, b])), [edges.length]);
  const focusId = scope === 'focus' ? sel : null;
  const neigh = useMemo(() => sel ? edges.filter((e) => e[0] === sel || e[1] === sel).map((e) => (e[0] === sel ? e[1] : e[0])) : [], [sel, edges]);
  // focus scope: selected concept in the centre, its neighbours on a ring (never more than ~12 labels)
  const pos = useMemo(() => {
    if (!focusId) return fullPos;
    const p: Record<string, { x: number; y: number }> = { [focusId]: { x: 0.5, y: 0.5 } };
    neigh.forEach((id, i) => { const a = (i / Math.max(1, neigh.length)) * Math.PI * 2 - Math.PI / 2; p[id] = { x: 0.5 + Math.cos(a) * 0.36, y: 0.5 + Math.sin(a) * 0.36 }; });
    return p;
  }, [focusId, neigh, fullPos]);
  const visible = Object.keys(pos);
  const pad = 40, base = Math.min(W - pad * 2, H - pad * 2);
  const toScreen = (id: string) => ({ x: W / 2 + (pos[id].x - view.cx) * base * view.z * (W > H ? Math.min(1.5, W / H) : 1), y: H / 2 + (pos[id].y - view.cy) * base * view.z });
  const sp = Object.fromEntries(visible.map((id) => [id, toScreen(id)]));
  const nearSet = new Set(sel ? [sel, ...neigh] : []);
  const labels = placeLabels(visible.filter((id) => sp[id].x > -20 && sp[id].x < W + 20 && sp[id].y > -20 && sp[id].y < H + 20).map((id) => ({
    id, x: sp[id].x, y: sp[id].y, text: tx(concept(id)!.name), force: id === sel || id === hover || (!!focusId && nearSet.has(id)),
    prio: (id === sel ? 1000 : 0) + (id === hover ? 900 : 0) + (nearSet.has(id) ? 500 : 0) + edges.filter((e) => e[0] === id || e[1] === id).length,
  })), W, H);
  const visEdges = edges.filter((e) => pos[e[0]] && pos[e[1]] && (!focusId || e[0] === focusId || e[1] === focusId));
  const drag = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);
  const scale = base * view.z;
  const onDown = (e: RPE<SVGSVGElement>) => { if ((e.target as Element).closest('[data-node]')) return; (e.target as Element).setPointerCapture?.(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy }; };
  const onMove = (e: RPE<SVGSVGElement>) => { const d = drag.current; if (!d) return; setView((v) => ({ ...v, cx: d.cx - (e.clientX - d.x) / scale, cy: d.cy - (e.clientY - d.y) / scale })); };
  const zoom = (f: number) => setView((v) => ({ ...v, z: Math.max(0.6, Math.min(4, v.z * f)) }));
  const fit = () => setView({ z: 1, cx: 0.5, cy: 0.5 });
  const center = () => sel && pos[sel] && setView((v) => ({ ...v, cx: pos[sel].x, cy: pos[sel].y }));
  useEffect(() => { if (scope === 'focus') fit(); }, [scope, sel]);
  const stroke = (k: EdgeKind) => (k === 'user' ? { stroke: 'var(--ok)', dash: undefined, w: 2 } : k === 'suggested' ? { stroke: 'var(--ai)', dash: '3 4', w: 1.5 } : { stroke: 'var(--bd2)', dash: undefined, w: 1.2 });

  return (
    <Card className="flush graphcard">
      <div className="pad row between" style={{ gap: 8 }}>
        <div className="seg" role="group" aria-label={t('Kapsam', 'Scope')}>
          <button className={scope === 'focus' ? 'on' : ''} aria-pressed={scope === 'focus'} disabled={!sel} onClick={() => setScope('focus')}>{t('Seçili ve yakın bağlantılar', 'Selected + nearby')}</button>
          <button className={scope === 'all' ? 'on' : ''} aria-pressed={scope === 'all'} onClick={() => setScope('all')}>{t('Tam ağ', 'Full network')}</button>
        </div>
        <div className="row" style={{ gap: 2 }} role="toolbar" aria-label={t('Grafik kontrolleri', 'Graph controls')}>
          <button className="iconbtn" onClick={() => zoom(1.25)} aria-label={t('Yakınlaştır', 'Zoom in')} title={t('Yakınlaştır', 'Zoom in')}><ZoomIn size={18} /></button>
          <button className="iconbtn" onClick={() => zoom(0.8)} aria-label={t('Uzaklaştır', 'Zoom out')} title={t('Uzaklaştır', 'Zoom out')}><ZoomOut size={18} /></button>
          <button className="iconbtn" onClick={fit} aria-label={t('Sığdır', 'Fit')} title={t('Sığdır', 'Fit')}><Maximize size={18} /></button>
          <button className="iconbtn" onClick={() => { fit(); setScope(sel ? 'focus' : 'all'); }} aria-label={t('Sıfırla', 'Reset')} title={t('Sıfırla', 'Reset')}><RotateCcw size={18} /></button>
          <button className="iconbtn" onClick={center} disabled={!sel} aria-label={t('Seçimi ortala', 'Centre selection')} title={t('Seçimi ortala', 'Centre selection')}><Crosshair size={18} /></button>
        </div>
      </div>
      <div ref={boxRef} className="graphbox">
        <svg width={W} height={H} role="group" aria-label={t('Kavram grafiği', 'Concept graph')} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}
          onWheel={(e) => zoom(e.deltaY < 0 ? 1.1 : 0.9)}>
          {visEdges.map(([a, b, k], i) => { const st = stroke(k); const hl = sel && (a === sel || b === sel); return <line key={i} x1={sp[a].x} y1={sp[a].y} x2={sp[b].x} y2={sp[b].y} stroke={st.stroke} strokeDasharray={st.dash} strokeWidth={hl ? st.w + 0.8 : st.w} opacity={sel && !hl && scope === 'all' ? 0.35 : 0.95} />; })}
          {visible.map((id) => { const c = concept(id)!; const on = id === sel; return (
            <g key={id} data-node transform={`translate(${sp[id].x},${sp[id].y})`} tabIndex={0} role="button" aria-pressed={on} aria-label={tx(c.name)}
              onClick={() => setSel(id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(id); } }}
              onMouseEnter={() => setHover(id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(id)} onBlur={() => setHover(null)} className="gnode" opacity={sel && scope === 'all' && !nearSet.has(id) ? 0.5 : 1}>
              <circle r={on ? 11 : 7} fill={GROUP_COLOR[c.group]} stroke={on ? 'var(--focus)' : 'var(--bg)'} strokeWidth={on ? 3 : 2} />
              <title>{tx(c.name)}</title>
            </g>); })}
          {labels.map((l) => <text key={'l' + l.id} className={cx('glabel', l.id === sel && 'on')} x={l.anchor === 'middle' ? l.x + l.w / 2 : l.anchor === 'start' ? l.x : l.x + l.w} y={l.y + l.h - 4} textAnchor={l.anchor}>{tx(concept(l.id)!.name)}</text>)}
        </svg>
      </div>
      <div className="pad legend small">
        <span><svg width="26" height="6" aria-hidden><line x1="0" y1="3" x2="26" y2="3" stroke="var(--bd2)" strokeWidth="1.5" /></svg> {t('Sistem bağlantısı', 'System link')}</span>
        <span><svg width="26" height="6" aria-hidden><line x1="0" y1="3" x2="26" y2="3" stroke="var(--ok)" strokeWidth="2" /></svg> {t('Senin onayladığın', 'Approved by you')}</span>
        <span><svg width="26" height="6" aria-hidden><line x1="0" y1="3" x2="26" y2="3" stroke="var(--ai)" strokeWidth="1.5" strokeDasharray="3 4" /></svg> {t('Onay bekleyen AI önerisi', 'AI suggestion awaiting approval')}</span>
        <span className="dim">{labels.length}/{visible.length} {t('etiket gösteriliyor; diğerleri için üzerine gel, odaklan veya yakınlaştır', 'labels shown; hover, focus or zoom for the rest')}</span>
      </div>
      {scope === 'all' && <div className="sr-only"><Btn onClick={() => setScope('focus')}>{t('Seçili kavrama odaklan', 'Focus selected concept')}</Btn></div>}
    </Card>
  );
}
