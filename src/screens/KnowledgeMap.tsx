import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, X, Sparkles } from 'lucide-react';
import { S, update, useStore } from '../core/store';
import { t, tx, fmtDate } from '../core/i18n';
import { go, parts, useRoute } from '../core/router';
import { CONCEPTS, concept, EVIDENCE_LABEL, type Concept } from '../content/concepts';
import { PROFILE_AREAS } from '../content/misc';
import { ref } from '../content/references';
import { ask, aiReady, extractJSON, AIError } from '../core/ai';
import { Btn, Card, Chip, Note, Slider, Tabs, crisisCheck, openCrisis, toast } from '../ui/kit';

const GROUP_COLOR: Record<Concept['group'], string> = { fear: 'var(--bad)', cognition: 'var(--acc)', behaviour: 'var(--warn)', self: 'var(--violet)', acceptance: 'var(--teal)', connection: 'var(--tx2)', wellbeing: 'var(--teal)' };

function layout(ids: string[], edges: [string, string][], w: number, h: number) {
  const pos: Record<string, { x: number; y: number }> = {};
  ids.forEach((id, i) => { const a = (i / ids.length) * Math.PI * 2; pos[id] = { x: w / 2 + Math.cos(a) * w * 0.38, y: h / 2 + Math.sin(a) * h * 0.38 }; });
  for (let it = 0; it < 220; it++) {
    const f: Record<string, { x: number; y: number }> = Object.fromEntries(ids.map((id) => [id, { x: 0, y: 0 }]));
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const a = pos[ids[i]], b = pos[ids[j]]; const dx = a.x - b.x, dy = a.y - b.y; const d2 = Math.max(80, dx * dx + dy * dy); const k = 2600 / d2;
      f[ids[i]].x += dx * k / 10; f[ids[i]].y += dy * k / 10; f[ids[j]].x -= dx * k / 10; f[ids[j]].y -= dy * k / 10;
    }
    for (const [a, b] of edges) { if (!pos[a] || !pos[b]) continue; const dx = pos[b].x - pos[a].x, dy = pos[b].y - pos[a].y; f[a].x += dx * 0.012; f[a].y += dy * 0.012; f[b].x -= dx * 0.012; f[b].y -= dy * 0.012; }
    for (const id of ids) { pos[id].x = Math.max(60, Math.min(w - 60, pos[id].x + f[id].x)); pos[id].y = Math.max(30, Math.min(h - 30, pos[id].y + f[id].y)); }
  }
  return pos;
}

export default function KnowledgeMap() {
  const s = useStore();
  const { params } = parts(useRoute());
  const [tab, setTab] = useState<'graph' | 'fear' | 'profile'>(params.get('tab') as any || 'graph');
  const [sel, setSel] = useState<string | null>(params.get('c'));
  return (
    <div className="wrap">
      <h1>{t('Bilgi haritası ve kişisel profil', 'Knowledge map & personal profile')}</h1>
      <p className="muted">{t('Kavramlar arası bağlantılar ve kendi beyanlarından oluşan, değiştirilebilir bir çalışma profili. Bunlar klinik teşhis değil, üzerinde çalışmak istediğin alanlardır.', 'Links between concepts, plus an editable working profile built from your own ratings. These are not clinical diagnoses — they are areas you want to work on.')}</p>
      <Tabs tabs={[['graph', t('Kavram grafiği', 'Concept graph')], ['fear', t('Kişisel korku haritası', 'Personal fear map')], ['profile', t('Çalışma alanları', 'Focus areas')]]} value={tab} onChange={setTab} />
      {tab === 'graph' && <Graph sel={sel} setSel={setSel} />}
      {tab === 'fear' && <FearMap sel={sel} setSel={setSel} />}
      {tab === 'profile' && <Profile />}
    </div>
  );
}

function edgesFor(ids: Set<string>) {
  const s = S();
  const e: [string, string, 'system' | 'user'][] = [];
  for (const c of CONCEPTS) if (ids.has(c.id)) for (const r of c.related) if (ids.has(r) && c.id < r) e.push([c.id, r, 'system']);
  for (const l of s.conceptLinks) if (l.status === 'accepted' && ids.has(l.from) && ids.has(l.to)) e.push([l.from, l.to, 'user']);
  return e;
}

function Graph({ sel, setSel }: { sel: string | null; setSel: (s: string | null) => void }) {
  const W = 900, H = 560;
  const ids = CONCEPTS.map((c) => c.id);
  const edges = useMemo(() => edgesFor(new Set(ids)), [S().conceptLinks.length]);
  const pos = useMemo(() => layout(ids, edges.map(([a, b]) => [a, b]), W, H), [edges.length]);
  const near = sel ? new Set([sel, ...edges.filter((e) => e[0] === sel || e[1] === sel).flatMap((e) => [e[0], e[1]])]) : null;
  return (
    <div className="grid two" style={{ gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)', alignItems: 'start' }}>
      <Card className="graph" style={{ padding: 6 }}>
        <svg viewBox={`0 0 ${W} ${H}`}>
          {edges.map(([a, b, kind], i) => <line key={i} x1={pos[a].x} y1={pos[a].y} x2={pos[b].x} y2={pos[b].y} stroke={kind === 'user' ? 'var(--teal)' : 'var(--bd2)'} strokeWidth={near && near.has(a) && near.has(b) ? 2 : 1} opacity={near && !(near.has(a) && near.has(b)) ? 0.25 : 0.9} />)}
          {CONCEPTS.map((c) => <g key={c.id} transform={`translate(${pos[c.id].x},${pos[c.id].y})`} style={{ cursor: 'pointer' }} onClick={() => setSel(c.id)} opacity={near && !near.has(c.id) ? 0.35 : 1}>
            <circle r={sel === c.id ? 11 : 7} fill={GROUP_COLOR[c.group]} stroke="var(--bg)" strokeWidth="2" />
            <text y={-12} textAnchor="middle">{tx(c.name)}</text>
          </g>)}
        </svg>
        <div className="row small" style={{ padding: 6 }}><span className="dim">{t('Gri: sistem bağlantısı · Yeşil: senin onayladığın', 'Grey: system link · Green: approved by you')}</span></div>
      </Card>
      {sel ? <ConceptPanel id={sel} onNav={setSel} /> : <Card><p className="muted">{t('Bir kavrama tıkla.', 'Click a concept.')}</p></Card>}
    </div>
  );
}

export function ConceptPanel({ id, onNav }: { id: string; onNav: (id: string) => void }) {
  const s = useStore();
  const c = concept(id);
  if (!c) return null;
  const words = tx(c.name).toLowerCase().split(/\s+/).filter((w) => w.length > 4);
  const mine = [...s.notes.map((n) => ({ id: n.id, ts: n.ts, text: n.title + ' ' + n.body, kind: 'note' })), ...s.thoughts.map((x) => ({ id: x.id, ts: x.ts, text: x.text + ' ' + (x.situation || ''), kind: 'thought' }))]
    .filter((x) => words.some((w) => x.text.toLowerCase().includes(w.slice(0, 6))) || (x.kind === 'thought' && s.thoughts.find((y) => y.id === x.id)?.distortions.includes(id))).slice(-5);
  return (
    <Card>
      <span className="dim small">{tx(EVIDENCE_LABEL[c.evidence])}</span>
      <h2>{tx(c.name)}</h2>
      <dl className="kv" style={{ gridTemplateColumns: '1fr' }}>
        <dt>{t('Tanım', 'Definition')}</dt><dd className="selectable">{tx(c.def)}</dd>
        <dt>{t('Bende nasıl ortaya çıkabilir', 'How it may show up in me')}</dt><dd>{tx(c.inMe)}<textarea rows={2} style={{ marginTop: 6 }} placeholder={t('Kendi gözlemin (sadece sende saklanır)…', 'Your own observation (stored only on your device)…')} defaultValue={s.conceptNotes[id] || ''} onBlur={(e) => { if (!crisisCheck(e.target.value)) update((st) => { st.conceptNotes[id] = e.target.value; }); }} /></dd>
        <dt>{t('Gerçek hayat örneği', 'Real-life example')}</dt><dd>{tx(c.example)}</dd>
        <dt>{t('Alternatif davranış', 'Alternative behaviour')}</dt><dd>{tx(c.alt)}</dd>
        <dt>{t('Bağlantılı kavramlar', 'Linked concepts')}</dt><dd className="row">{c.related.map((r) => <Chip key={r} onClick={() => onNav(r)}>{tx(concept(r)?.name)}</Chip>)}</dd>
        <dt>{t('İlgili egzersizler', 'Related exercises')}</dt><dd className="row">{c.exercises.map((r) => <Btn key={r} size="sm" onClick={() => go(r)}>{r}</Btn>)}</dd>
        <dt>{t('Geçmiş kayıtlarım', 'My past entries')}</dt><dd>{mine.length ? mine.map((m) => <div key={m.id} className="small">{fmtDate(m.ts)} · {m.text.slice(0, 70)}</div>) : <span className="dim">—</span>}</dd>
        <dt>{t('Bilimsel kaynaklar', 'Scientific references')}</dt><dd>{c.refs.length ? c.refs.map((r) => { const x = ref(r); return x && <div key={r} className="small"><a href={x.url} target="_blank" rel="noreferrer">{x.authors.split(',')[0]} ({x.year})</a> — {x.title}</div>; }) : <span className="dim">{t('Bu kavram için bu sürümde doğrulanmış kaynak eklenmedi.', 'No verified reference added for this concept in this version.')}</span>}</dd>
      </dl>
    </Card>
  );
}

function FearMap({ sel, setSel }: { sel: string | null; setSel: (s: string | null) => void }) {
  const s = useStore();
  const [center, setCenter] = useState('rejection-fear');
  const [aiOk, setAiOk] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void aiReady().then(setAiOk); }, []);
  const c = concept(center)!;
  const ring = [...new Set([...c.related, ...s.conceptLinks.filter((l) => l.status === 'accepted' && (l.from === center || l.to === center)).map((l) => (l.from === center ? l.to : l.from))])].filter((r) => !s.conceptLinks.some((l) => l.status === 'rejected' && ((l.from === center && l.to === r) || (l.to === center && l.from === r))));
  const suggested = s.conceptLinks.filter((l) => l.status === 'suggested');
  const W = 640, H = 420, R = 160;
  const suggest = async () => {
    setBusy(true);
    try {
      const r = await ask({ mode: 'professor', purpose: 'fear-map-links', messages: [{ role: 'user', content: `Concept ids: ${CONCEPTS.map((x) => x.id).join(', ')}. Based ONLY on the context I allowed, suggest up to 4 possible links between "${center}" and other concept ids that may be relevant for me. These are hypotheses for me to accept or reject, not conclusions about me. JSON: {"links":[{"to":"id","reason":"short, tentative"}]}` }] });
      const j = extractJSON<{ links: { to: string; reason: string }[] }>(r.text);
      const valid = (j?.links || []).filter((l) => concept(l.to) && l.to !== center);
      update((st) => { for (const l of valid) if (!st.conceptLinks.some((x) => x.from === center && x.to === l.to)) st.conceptLinks.push({ from: center, to: l.to, status: 'suggested', by: 'ai', reason: l.reason }); });
      if (!valid.length) toast(t('AI geçerli bir öneri döndürmedi.', 'AI returned no valid suggestion.'));
    } catch (e: any) { if (e instanceof AIError && e.kind === 'crisis') openCrisis(); else toast(e.message); }
    setBusy(false);
  };
  return (
    <div className="grid two" style={{ gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', alignItems: 'start' }}>
      <div className="col">
        <div className="row">{['rejection-fear', 'judgment-fear', 'shame', 'perfectionism', 'uncertainty'].map((id) => <Chip key={id} on={center === id} onClick={() => setCenter(id)}>{tx(concept(id)?.name)}</Chip>)}</div>
        <Card className="graph" style={{ padding: 6 }}>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ height: 420 }}>
            {ring.map((r, i) => { const a = (i / ring.length) * Math.PI * 2 - Math.PI / 2; const x = W / 2 + Math.cos(a) * R * 1.45, y = H / 2 + Math.sin(a) * R; return <g key={r}><line x1={W / 2} y1={H / 2} x2={x} y2={y} stroke="var(--bd2)" /><g transform={`translate(${x},${y})`} onClick={() => setSel(r)} style={{ cursor: 'pointer' }}><circle r="9" fill={GROUP_COLOR[concept(r)!.group]} /><text y="-14" textAnchor="middle">{tx(concept(r)?.name)}</text></g></g>; })}
            <g transform={`translate(${W / 2},${H / 2})`} onClick={() => setSel(center)} style={{ cursor: 'pointer' }}><circle r="22" fill="var(--bad)" opacity=".85" /><text y="40" textAnchor="middle" style={{ fontWeight: 600 }}>{tx(c.name)}</text></g>
          </svg>
        </Card>
        <Card>
          <div className="row between"><h3 style={{ margin: 0 }}>{t('Önerilen bağlantılar', 'Suggested links')}</h3>{aiOk && <Btn size="sm" onClick={suggest} disabled={busy}><Sparkles />{t('AI önerisi iste', 'Ask AI to suggest')}</Btn>}</div>
          <p className="dim small">{t('AI senin hakkında kesin çıkarım yapmaz; öneriler sadece senin onayınla haritaya eklenir.', 'The AI makes no firm inferences about you; suggestions join the map only if you approve them.')}</p>
          {suggested.length === 0 ? <p className="muted small">—</p> : suggested.map((l, i) => (
            <div key={i} className="row between small" style={{ marginBottom: 6 }}><span>{tx(concept(l.from)?.name)} ↔ {tx(concept(l.to)?.name)} <span className="dim">{l.reason}</span></span>
              <span className="row" style={{ gap: 2 }}><button className="iconbtn" title={t('Onayla', 'Accept')} onClick={() => update((st) => { const x = st.conceptLinks.find((y) => y === st.conceptLinks.filter((z) => z.status === 'suggested')[i]); if (x) x.status = 'accepted'; })}><Check size={16} /></button><button className="iconbtn" title={t('Reddet', 'Reject')} onClick={() => update((st) => { const x = st.conceptLinks.filter((z) => z.status === 'suggested')[i]; if (x) x.status = 'rejected'; })}><X size={16} /></button></span></div>
          ))}
          <div className="row nowrap" style={{ marginTop: 8 }}>
            <select id="addlink" defaultValue="">{[<option key="" value="">{t('Elle bağlantı ekle…', 'Add a link manually…')}</option>, ...CONCEPTS.filter((x) => x.id !== center && !ring.includes(x.id)).map((x) => <option key={x.id} value={x.id}>{tx(x.name)}</option>)]}</select>
            <Btn size="sm" onClick={() => { const v = (document.getElementById('addlink') as HTMLSelectElement).value; if (v) update((st) => { st.conceptLinks.push({ from: center, to: v, status: 'accepted', by: 'user' }); }); }}>{t('Ekle', 'Add')}</Btn>
          </div>
        </Card>
      </div>
      {sel ? <ConceptPanel id={sel} onNav={setSel} /> : <Card><p className="muted">{t('Bir kavrama tıkla: tanım, sende nasıl görünebileceği, örnek, bağlantılar, egzersizler, geçmiş kayıtların, alternatif davranışlar ve kaynaklar.', 'Click a concept: definition, how it may show in you, example, links, exercises, your past entries, alternative behaviours and references.')}</p></Card>}
    </div>
  );
}

function Profile() {
  const s = useStore();
  const [vals, setVals] = useState<Record<string, number | null>>(() => Object.fromEntries(PROFILE_AREAS.map((a) => [a.id, s.profile[a.id]?.slice(-1)[0]?.v ?? null])));
  const save = () => { update((st) => { for (const [k, v] of Object.entries(vals)) if (v != null) (st.profile[k] = st.profile[k] || []).push({ ts: Date.now(), v }); }); toast(t('Profil güncellendi', 'Profile updated')); };
  return (
    <div className="grid two" style={{ alignItems: 'start' }}>
      <Card>
        <Note kind="violet">{t('Bu bir test veya teşhis değildir. Her alanı "şu an bunun üzerinde ne kadar çalışmak istiyorum?" sorusuyla, kendi beyanına göre puanla. Dilediğin zaman değiştir.', 'This is not a test or diagnosis. Rate each area by your own judgement: "how much do I want to work on this right now?". Change it anytime.')}</Note>
        {PROFILE_AREAS.map((a) => <Slider key={a.id} label={tx(a.label)} value={vals[a.id]} onChange={(v) => setVals({ ...vals, [a.id]: v })} />)}
        <Btn kind="pri" onClick={save}>{t('Kaydet', 'Save')}</Btn>
      </Card>
      <Card>
        <h3>{t('Zaman içindeki değişim', 'Change over time')}</h3>
        {PROFILE_AREAS.filter((a) => (s.profile[a.id]?.length ?? 0) > 0).map((a) => { const h = s.profile[a.id]; return <div key={a.id} className="row between small"><span>{tx(a.label)}</span><span>{h.map((x) => x.v).join(' → ')}</span></div>; })}
        {Object.keys(s.profile).length === 0 && <p className="muted">—</p>}
        <hr />
        <p className="dim small">{t('Profil verisi sadece AI bağlam izni açıksa ve sen izin verdiysen AI\'a gönderilir (Ayarlar → AI → Bağlam izinleri).', 'Profile data is only sent to AI if you enabled that context permission (Settings → AI → Context permissions).')}</p>
      </Card>
    </div>
  );
}
