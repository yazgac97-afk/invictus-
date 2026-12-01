/**
 * SVG time-series chart: wheel/pinch-free zoom via drag-select, pan (drag when zoomed), tooltip, fullscreen,
 * PNG + CSV export, compare-with-previous-period overlay and per-day contextual notes. Gaps (no data) are drawn as gaps.
 */
import { useMemo, useRef, useState } from 'react';
import { Download, Maximize2, Minimize2, StickyNote, ZoomOut } from 'lucide-react';
import type { Pt } from '../engines/stats';
import { S, update } from '../core/store';
import { t } from '../core/i18n';
import { download, downloadBlob } from '../core/platform';

export interface Series { name: string; color: string; points: Pt[]; dashed?: boolean }
const W = 720, H = 240, PL = 36, PR = 12, PT = 12, PB = 26;

export function Chart({ id, series, yMax = 100, yMin = 0, unit = '', compare }: { id: string; series: Series[]; yMax?: number; yMin?: number; unit?: string; compare?: Series[] }) {
  const all = series[0]?.points || [];
  const [win, setWin] = useState<[number, number] | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ x0: number; x1: number; mode: 'select' | 'pan'; win0?: [number, number] } | null>(null);
  const [fs, setFs] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const n = all.length;
  const [a, b] = win || [0, Math.max(0, n - 1)];
  const span = Math.max(1, b - a);
  const x = (i: number) => PL + ((i - a) / span) * (W - PL - PR);
  const y = (v: number) => PT + (1 - (v - yMin) / (yMax - yMin)) * (H - PT - PB);
  const idxAt = (clientX: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    const px = ((clientX - r.left) / r.width) * W;
    return Math.max(0, Math.min(n - 1, Math.round(a + ((px - PL) / (W - PL - PR)) * span)));
  };
  const notes = S().chartNotes.filter((c) => c.chart === id);
  const path = (pts: Pt[]) => {
    let d = '', pen = false;
    pts.forEach((p, i) => {
      if (i < a || i > b || p.v == null) { pen = false; return; }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)} `;
      pen = true;
    });
    return d;
  };
  const ticks = useMemo(() => { const k = Math.max(1, Math.round(span / 6)); const out: number[] = []; for (let i = a; i <= b; i += k) out.push(i); return out; }, [a, b, span]);
  const hasData = series.some((s) => s.points.some((p) => p.v != null));

  const exportPng = () => {
    const svg = svgRef.current!;
    const xml = new XMLSerializer().serializeToString(svg);
    const css = getComputedStyle(document.body);
    const img = new Image();
    const resolved = xml.replace(/var\((--[a-z0-9]+)\)/g, (_m, v) => css.getPropertyValue(v).trim() || '#888');
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
      const g = c.getContext('2d')!; g.fillStyle = css.getPropertyValue('--p1') || '#121C2A'; g.fillRect(0, 0, c.width, c.height); g.scale(2, 2); g.drawImage(img, 0, 0);
      c.toBlob((bl) => bl && downloadBlob(`invictus-${id}.png`, bl));
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(resolved);
  };
  const exportCsv = () => {
    const rows = ['day,' + series.map((s) => s.name).join(',')];
    all.forEach((p, i) => rows.push([p.day, ...series.map((s) => s.points[i]?.v ?? '')].join(',')));
    download(`invictus-${id}.csv`, rows.join('\n'), 'text/csv');
  };
  const addNote = () => {
    if (hover == null) return;
    const day = all[hover].day;
    const text = window.prompt(t(`${day} için not:`, `Note for ${day}:`));
    if (text) update((s) => { s.chartNotes.push({ chart: id, day, text }); });
  };

  return (
    <div className={'chart' + (fs ? ' fs' : '')}>
      <div className="row between noprint" style={{ marginBottom: 4 }}>
        <div className="row small">{series.map((s) => <span key={s.name} className="row" style={{ gap: 5 }}><span style={{ width: 12, height: 3, background: s.color, display: 'inline-block', borderRadius: 2 }} />{s.name}</span>)}{compare?.length ? <span className="dim">— — {t('önceki dönem', 'previous period')}</span> : null}</div>
        <div className="row" style={{ gap: 2 }}>
          {win && <button className="iconbtn" onClick={() => setWin(null)} title={t('Yakınlaştırmayı sıfırla', 'Reset zoom')}><ZoomOut size={16} /></button>}
          <button className="iconbtn" onClick={addNote} disabled={hover == null} title={t('Seçili güne not ekle (önce grafikte bir güne dokun)', 'Add note to selected day (tap a day first)')}><StickyNote size={16} /></button>
          <button className="iconbtn" onClick={exportPng} title="PNG"><Download size={16} /></button>
          <button className="btn ghost sm" onClick={exportCsv}>CSV</button>
          <button className="iconbtn" onClick={() => setFs(!fs)} title={t('Tam ekran', 'Fullscreen')}>{fs ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>
        </div>
      </div>
      {!hasData ? <div className="empty">{t('Bu dönemde veri yok. Eksik günler sıfır olarak gösterilmez.', 'No data in this period. Missing days are never shown as zero.')}</div> : (
        <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg" style={fs ? { height: 'calc(100vh - 120px)' } : undefined} preserveAspectRatio={fs ? 'none' : undefined}
          onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); const i = idxAt(e.clientX); setHover(i); setDrag({ x0: i, x1: i, mode: win && !e.altKey ? 'pan' : 'select', win0: win || undefined }); }}
          onPointerMove={(e) => { const i = idxAt(e.clientX); setHover(i); if (drag) { if (drag.mode === 'pan' && drag.win0) { const d = drag.x0 - i; const w = drag.win0[1] - drag.win0[0]; const na = Math.max(0, Math.min(n - 1 - w, drag.win0[0] + d)); setWin([na, na + w]); } else setDrag({ ...drag, x1: i }); } }}
          onPointerUp={() => { if (drag?.mode === 'select' && Math.abs(drag.x1 - drag.x0) >= 2) setWin([Math.min(drag.x0, drag.x1), Math.max(drag.x0, drag.x1)]); setDrag(null); }}
          onPointerLeave={() => !drag && setHover(null)}>
          {[0, 25, 50, 75, 100].map((p) => { const v = yMin + (p / 100) * (yMax - yMin); return <g key={p}><line x1={PL} x2={W - PR} y1={y(v)} y2={y(v)} stroke="var(--bd)" strokeWidth="1" /><text x={PL - 6} y={y(v) + 4} textAnchor="end" fontSize="10" fill="var(--tx3)">{Math.round(v)}</text></g>; })}
          {ticks.map((i) => <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--tx3)">{all[i]?.day.slice(5)}</text>)}
          {compare?.map((s) => <path key={'c' + s.name} d={path(s.points)} fill="none" stroke={s.color} strokeOpacity=".45" strokeWidth="1.6" strokeDasharray="4 4" />)}
          {series.map((s) => <g key={s.name}><path d={path(s.points)} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray={s.dashed ? '5 4' : undefined} />{s.points.map((p, i) => p.v != null && i >= a && i <= b ? <circle key={i} cx={x(i)} cy={y(p.v)} r={span > 60 ? 1.6 : 3} fill={s.color} /> : null)}</g>)}
          {notes.map((nt, k) => { const i = all.findIndex((p) => p.day === nt.day); return i >= a && i <= b ? <g key={k}><line x1={x(i)} x2={x(i)} y1={PT} y2={H - PB} stroke="var(--warn)" strokeDasharray="2 3" /><circle cx={x(i)} cy={PT + 4} r="4" fill="var(--warn)"><title>{nt.text}</title></circle></g> : null; })}
          {drag?.mode === 'select' && <rect x={Math.min(x(drag.x0), x(drag.x1))} y={PT} width={Math.abs(x(drag.x1) - x(drag.x0))} height={H - PT - PB} fill="var(--acc)" fillOpacity=".12" />}
          {hover != null && <line x1={x(hover)} x2={x(hover)} y1={PT} y2={H - PB} stroke="var(--tx3)" strokeWidth="1" />}
        </svg>
      )}
      {hover != null && hasData && all[hover] && (
        <div className="tip" style={{ left: `calc(${((x(hover) / W) * 100).toFixed(1)}% + 8px)`, top: 30 }}>
          <div><strong>{all[hover].day}</strong></div>
          {series.map((s) => <div key={s.name}>{s.name}: {s.points[hover]?.v == null ? t('veri yok', 'no data') : Math.round(s.points[hover].v as number) + unit}{s.points[hover]?.n > 1 ? ` (n=${s.points[hover].n})` : ''}</div>)}
          {notes.filter((nt) => nt.day === all[hover].day).map((nt, k) => <div key={k} style={{ color: 'var(--warn)' }}>✎ {nt.text}</div>)}
        </div>
      )}
      <div className="dim small noprint">{t('Sürükleyerek bir aralık seç = yakınlaştır; yakınlaştırılmışken sürükle = kaydır.', 'Drag to select a range = zoom; drag while zoomed = pan.')}</div>
    </div>
  );
}
