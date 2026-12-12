import { useEffect, useMemo, useState } from 'react';
import { Star, Plus, Download, Upload, FileText, Trash2, Search, Sparkles, Check, X } from 'lucide-react';
import { S, update, uid, useStore, type Note as NoteT } from '../core/store';
import { t, tx, fmtDate } from '../core/i18n';
import { go, parts, useRoute } from '../core/router';
import { dayKey } from '../engines/rng';
import { review, isDue, dueQueue, INTERVALS, AGAIN_DELAY_MS } from '../engines/srs';
import { freq } from '../engines/stats';
import { download, pickFile, printPdf } from '../core/platform';
import { ask, aiReady, extractJSON, AIError } from '../core/ai';
import { MISSIONS } from '../content/missions';
import { VALUES } from '../content/misc';
import { Btn, Card, Chip, Note, Tabs, MD, crisisCheck, openCrisis, toast } from '../ui/kit';

export default function Journal() {
  const s = useStore();
  const { params } = parts(useRoute());
  const [tab, setTab] = useState<'notes' | 'highlights' | 'cards'>('notes');
  return (
    <div className="wrap">
      <h1>{t('Günlük, notlar ve kişisel bilgi sistemi', 'Journal, notes & personal knowledge')}</h1>
      <Tabs tabs={[['notes', t('Defter', 'Notebook') + ` (${s.notes.length})`], ['highlights', t('Vurgular', 'Highlights') + ` (${s.highlights.length})`], ['cards', t('Kartlar', 'Flashcards') + ` (${s.flashcards.filter((c) => isDue(c)).length} ${t('vadesi gelen', 'due')})`]]} value={tab} onChange={setTab} />
      {tab === 'notes' && <Notebook openId={params.get('id')} daily={params.get('daily') === '1'} />}
      {tab === 'highlights' && <Highlights />}
      {tab === 'cards' && <Cards />}
    </div>
  );
}

function Notebook({ openId, daily }: { openId: string | null; daily: boolean }) {
  const s = useStore();
  const [q, setQ] = useState('');
  const [folder, setFolder] = useState('');
  const [tag, setTag] = useState('');
  const [fav, setFav] = useState(false);
  const [cur, setCur] = useState<string | null>(openId);
  const [preview, setPreview] = useState(false);
  useEffect(() => {
    if (!daily) return;
    const dk = dayKey();
    let n = S().notes.find((x) => x.daily === dk);
    if (!n) { n = { id: uid(), ts: Date.now(), updated: Date.now(), title: t('Günlük not · ', 'Daily note · ') + dk, body: t('## Bugün ne yaptım?\n\n## Neyi fark ettim?\n\n## Yarın denemek istediğim küçük adım\n', '## What did I do today?\n\n## What did I notice?\n\n## A small step I\'d like to try tomorrow\n'), folder: t('Günlük', 'Daily'), tags: ['daily'], daily: dk }; const nn = n; update((st) => { st.notes.push(nn); }); }
    setCur(n.id);
  }, [daily]);
  useEffect(() => { if (openId) setCur(openId); }, [openId]);
  const folders = [...new Set(s.notes.map((n) => n.folder).filter(Boolean))];
  const tags = freq(s.notes.flatMap((n) => n.tags)).map(([k]) => k);
  const list = s.notes.filter((n) => (!folder || n.folder === folder) && (!tag || n.tags.includes(tag)) && (!fav || n.fav) && (!q || (n.title + ' ' + n.body).toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.updated - a.updated);
  const note = s.notes.find((n) => n.id === cur);
  const patch = (p: Partial<NoteT>) => update((st) => { const n = st.notes.find((x) => x.id === cur); if (n) Object.assign(n, p, { updated: Date.now() }); }, { silent: false });
  const backlinks = note ? s.notes.filter((n) => n.id !== note.id && n.body.includes(`[[${note.title}]]`)) : [];
  const related = note ? s.notes.filter((n) => n.id !== note.id && n.tags.some((x) => note.tags.includes(x))).slice(0, 5) : [];
  const create = () => { const id = uid(); update((st) => { st.notes.push({ id, ts: Date.now(), updated: Date.now(), title: t('Yeni not', 'New note'), body: '', folder: folder || t('Genel', 'General'), tags: [] }); }); setCur(id); setPreview(false); };
  const renderBody = (b: string) => b.replace(/\[\[([^\]]+)\]\]/g, (_m, x) => `**↗ ${x}**`);
  return (
    <div className="grid two" style={{ gridTemplateColumns: 'minmax(220px, .8fr) minmax(0, 2fr)', alignItems: 'start' }}>
      <div className="col">
        <div className="row nowrap"><Search size={16} className="dim" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Tam metin arama…', 'Full-text search…')} /></div>
        <div className="row"><Btn size="sm" kind="pri" onClick={create}><Plus />{t('Not', 'Note')}</Btn><Btn size="sm" onClick={() => go('/journal?daily=1')}>{t('Bugün', 'Today')}</Btn><Chip on={fav} onClick={() => setFav(!fav)}><Star size={12} /></Chip></div>
        <div className="row">{folders.map((f) => <Chip key={f} on={folder === f} onClick={() => setFolder(folder === f ? '' : f)}>📁 {f}</Chip>)}</div>
        <div className="row">{tags.slice(0, 14).map((x) => <Chip key={x} on={tag === x} onClick={() => setTag(tag === x ? '' : x)}>#{x}</Chip>)}</div>
        <Card className="tight" style={{ maxHeight: 480, overflowY: 'auto' }}>
          {list.length === 0 ? <p className="muted small">{t('Not yok.', 'No notes.')}</p> : list.map((n) => <button key={n.id} className={'navb' + (n.id === cur ? ' on' : '')} onClick={() => { setCur(n.id); setPreview(false); }} style={{ whiteSpace: 'normal' }}><span className="grow">{n.fav && '★ '}{n.title || t('(başlıksız)', '(untitled)')}<br /><span className="dim small">{fmtDate(n.updated)} · {n.folder}</span></span></button>)}
        </Card>
        <div className="row"><Btn size="sm" onClick={() => download('invictus-notes.md', s.notes.map((n) => `# ${n.title}\n\n_${n.folder} · ${n.tags.map((x) => '#' + x).join(' ')}_\n\n${n.body}`).join('\n\n---\n\n'), 'text/markdown')}><Download />{t('Tümünü MD', 'All as MD')}</Btn>
          <Btn size="sm" onClick={async () => { const txt = await pickFile('.md,.txt'); if (txt) { const id = uid(); update((st) => { st.notes.push({ id, ts: Date.now(), updated: Date.now(), title: (txt.match(/^#\s+(.+)$/m)?.[1] || t('İçe aktarılan not', 'Imported note')).slice(0, 80), body: txt, folder: t('İçe aktarılan', 'Imported'), tags: [] }); }); setCur(id); } }}><Upload />{t('İçe aktar', 'Import')}</Btn></div>
      </div>
      {note ? (
        <Card>
          <div className="row nowrap"><input type="text" value={note.title} onChange={(e) => patch({ title: e.target.value })} style={{ fontSize: '1.15em', fontWeight: 600 }} /><button className="iconbtn" onClick={() => patch({ fav: !note.fav })} title={t('Favori', 'Favourite')}><Star size={18} fill={note.fav ? 'var(--warn)' : 'none'} /></button></div>
          <div className="row" style={{ margin: '8px 0' }}>
            <input type="text" value={note.folder} onChange={(e) => patch({ folder: e.target.value })} style={{ width: 160 }} placeholder={t('Klasör', 'Folder')} />
            <input type="text" value={note.tags.join(', ')} onChange={(e) => patch({ tags: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) })} style={{ width: 220 }} placeholder={t('etiket1, etiket2', 'tag1, tag2')} />
            <Chip on={preview} onClick={() => setPreview(!preview)}>{preview ? t('Düzenle', 'Edit') : t('Önizleme', 'Preview')}</Chip>
            <Chip on={!!note.insight} onClick={() => patch({ insight: !note.insight })}>{t('Kişisel içgörü', 'Personal insight')}</Chip>
          </div>
          {preview ? <div style={{ minHeight: 260 }}><MD text={renderBody(note.body)} /></div> : <textarea rows={16} value={note.body} onChange={(e) => patch({ body: e.target.value })} onBlur={(e) => crisisCheck(e.target.value)} placeholder={t('Markdown destekli. Başka bir nota bağlantı için [[Not başlığı]] yaz.', 'Markdown supported. Link another note with [[Note title]].')} />}
          <div className="dim small">{t('Otomatik kaydedilir.', 'Saved automatically.')}</div>
          <div className="row" style={{ marginTop: 8 }}>
            <Btn size="sm" onClick={() => download((note.title || 'note') + '.md', `# ${note.title}\n\n${note.body}`, 'text/markdown')}><Download />MD</Btn>
            <Btn size="sm" onClick={() => { setPreview(true); setTimeout(() => void printPdf((note.title || 'note') + '.pdf'), 200); }}><FileText />PDF</Btn>
            <Btn size="sm" kind="danger" onClick={() => { if (window.confirm(t('Not silinsin mi?', 'Delete this note?'))) { update((st) => { st.notes = st.notes.filter((x) => x.id !== note.id); }); setCur(null); } }}><Trash2 /></Btn>
          </div>
          {(backlinks.length > 0 || related.length > 0) && <><hr />{backlinks.length > 0 && <div className="small"><strong>{t('Geri bağlantılar:', 'Backlinks:')}</strong> {backlinks.map((b) => <button key={b.id} className="btn ghost sm" onClick={() => setCur(b.id)}>{b.title}</button>)}</div>}{related.length > 0 && <div className="small"><strong>{t('İlgili notlar:', 'Related notes:')}</strong> {related.map((b) => <button key={b.id} className="btn ghost sm" onClick={() => setCur(b.id)}>{b.title}</button>)}</div>}</>}
        </Card>
      ) : <Card><p className="muted">{t('Bir not seç veya yeni not oluştur.', 'Select a note or create one.')}</p></Card>}
    </div>
  );
}

function Highlights() {
  const s = useStore();
  if (!s.highlights.length) return <p className="muted">{t('Herhangi bir ders, AI cevabı veya egzersiz metnini seçip açılan menüden "Vurgula"ya bas.', 'Select any lesson, AI answer or exercise text and choose "Highlight" from the menu.')}</p>;
  return <div className="col">{[...s.highlights].reverse().map((h) => (
    <Card key={h.id} className="tight"><mark className="hl">{h.text}</mark>{h.note && <p className="small">{h.note}</p>}<div className="row small" style={{ marginTop: 6 }}><span className="dim">{fmtDate(h.ts)} · {h.source}</span>
      <Btn size="sm" onClick={() => { update((st) => { st.flashcards.push({ id: uid(), ts: Date.now(), front: h.text, back: h.note || t('Bu ne anlama geliyor? Kendi kelimelerinle açıkla.', 'What does this mean? Explain in your own words.'), box: 1, due: Date.now(), source: h.source }); }); toast(t('Karta dönüştürüldü', 'Converted to card')); }}>{t('Karta dönüştür', 'To flashcard')}</Btn>
      <Btn size="sm" kind="ghost" onClick={() => update((st) => { st.highlights = st.highlights.filter((x) => x.id !== h.id); })}><Trash2 /></Btn></div></Card>
  ))}</div>;
}

function Cards() {
  const s = useStore();
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((x) => x + 1), 15000); return () => clearInterval(i); }, []);
  const due = dueQueue(s.flashcards);
  const waiting = s.flashcards.filter((x) => !isDue(x) && x.due - Date.now() < AGAIN_DELAY_MS + 1000).length;
  const c = due[0];
  // the revealed state survives closing the app (study position is kept)
  const flip = !!c && s.drafts['card-flip'] === c.id;
  const setFlip = (v: boolean) => update((st) => { if (v && c) st.drafts['card-flip'] = c.id; else delete st.drafts['card-flip']; }, { silent: false });
  const rate = (ok: boolean) => { if (!c) return; const r = review(c, ok); update((st) => { const i = st.flashcards.findIndex((x) => x.id === c.id); st.flashcards[i] = r; delete st.drafts['card-flip']; });
    toast(ok ? t(`Sonraki tekrar: ${INTERVALS[r.box - 1]} gün sonra (${fmtDate(r.due)})`, `Next review: in ${INTERVALS[r.box - 1]} days (${fmtDate(r.due)})`) : t('Bu kart kısa bir aradan sonra yeniden gelecek.', 'This card will come back after a short break.')); };
  const [f, setF] = useState(''), [b, setB] = useState('');
  return (
    <div className="grid two" style={{ alignItems: 'start' }}>
      <Card style={{ minHeight: 220 }}>
        {c ? <>
          <span className="dim small">{due.length} {t('kart vadesi geldi', 'cards due')} · {t('kutu', 'box')} {c.box}</span>
          <h3 style={{ marginTop: 10 }} className="selectable">{c.front}</h3>
          {flip ? <><p className="selectable">{c.back}</p><div className="row"><Btn kind="pri" onClick={() => rate(true)}>{t('Hatırladım', 'Got it')}</Btn><Btn onClick={() => rate(false)}>{t('Tekrar göster', 'Show again')}</Btn></div></> : <Btn kind="pri" onClick={() => setFlip(true)}>{t('Cevabı göster', 'Show answer')}</Btn>}
        </> : <p className="muted">{t('Şu an vadesi gelen kart yok.', 'No cards due right now.')} ({s.flashcards.length} {t('kart toplam', 'cards total')}){waiting ? ' · ' + t(`${waiting} kart kısa aradan sonra dönecek`, `${waiting} card(s) back after a short break`) : ''}</p>}
      </Card>
      <Card>
        <h3>{t('Yeni kart', 'New card')}</h3>
        <input type="text" value={f} onChange={(e) => setF(e.target.value)} placeholder={t('Ön yüz', 'Front')} />
        <textarea rows={3} value={b} onChange={(e) => setB(e.target.value)} placeholder={t('Arka yüz', 'Back')} style={{ marginTop: 8 }} />
        <Btn kind="pri" style={{ marginTop: 8 }} onClick={() => { if (f.trim()) { update((st) => { st.flashcards.push({ id: uid(), ts: Date.now(), front: f, back: b, box: 1, due: Date.now() }); }); setF(''); setB(''); } }}>{t('Ekle', 'Add')}</Btn>
        <p className="dim small">{t('Leitner aralıkları: 0, 1, 3, 7, 16, 35 gün.', 'Leitner intervals: 0, 1, 3, 7, 16, 35 days.')}</p>
      </Card>
    </div>
  );
}

// ------------------------------------------------------------------ My Psychological Operating Manual
const MANUAL_Q: [string, string, string][] = [
  ['triggers', 'Hangi durumlarda kaygım artıyor?', 'When does my anxiety rise?'], ['thoughts', 'En sık karşılaştığım düşünceler neler?', 'What thoughts do I meet most often?'],
  ['selftreat', 'Kendime nasıl davranıyorum?', 'How do I treat myself?'], ['helpful', 'Hangi egzersizleri faydalı buluyorum?', 'Which exercises do I find helpful?'],
  ['values', 'Hangi değerlerim önemli?', 'Which values matter to me?'], ['hard-days', 'Zor günlerde ne yapmak bana iyi geliyor?', 'What helps on hard days?'],
  ['more', 'Hangi davranışları daha sık gerçekleştirmek istiyorum?', 'Which behaviours do I want to do more often?'], ['progress', 'Sosyal ilişkilerde hangi alanlarda ilerledim?', 'Where have I progressed socially?'],
];
function offlineProposals(): { section: string; text: string }[] {
  const s = S();
  const out: { section: string; text: string }[] = [];
  const ctx = freq(s.thoughts.map((x) => x.context).filter(Boolean) as string[]).slice(0, 3);
  if (ctx.length) out.push({ section: 'triggers', text: t('Kayıtlarına göre iç eleştirmen en çok şu bağlamlarda ortaya çıkıyor: ', 'Your records show the critic most in: ') + ctx.map(([k, n]) => `${k} (${n})`).join(', ') });
  const top = freq(s.thoughts.map((x) => x.text)).slice(0, 3);
  if (top.length) out.push({ section: 'thoughts', text: top.map(([k]) => `“${k}”`).join('; ') });
  const calmOk = s.calm.filter((c) => c.before != null && c.after != null && (c.after as number) < (c.before as number)).length;
  const helpful: string[] = [];
  if (calmOk) helpful.push(t(`Sakinleşme egzersizleri (${calmOk} kez sıkıntı azaldı)`, `Calming exercises (distress dropped ${calmOk} times)`));
  const g = freq(s.games.map((x) => x.game)).slice(0, 2); if (g.length) helpful.push(t('En çok oynanan oyunlar: ', 'Most played games: ') + g.map(([k]) => k).join(', '));
  if (helpful.length) out.push({ section: 'helpful', text: helpful.join('; ') });
  if (s.values.length) out.push({ section: 'values', text: s.values.map((v) => tx(VALUES.find((x) => x.id === v)?.label) || v).join(', ') });
  const acts = s.activities.filter((a) => a.done && (a.enjoyment ?? 0) >= 60).map((a) => a.activity);
  if (acts.length) out.push({ section: 'hard-days', text: t('Keyif verdiği kayıtlı aktiviteler: ', 'Activities you rated as enjoyable: ') + [...new Set(acts)].slice(0, 5).join(', ') });
  const done = s.missions.filter((m) => m.status === 'done' && m.actedDespite).map((m) => tx(MISSIONS.find((x) => x.id === m.missionId)?.title));
  if (done.length) out.push({ section: 'progress', text: t('Kaygıya rağmen yaptıkların: ', 'Things you did despite anxiety: ') + [...new Set(done)].slice(0, 6).join(', ') });
  return out;
}

export function Manual() {
  const s = useStore();
  const [aiOk, setAiOk] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { void aiReady().then(setAiOk); }, []);
  const propose = (items: { section: string; text: string }[]) => update((st) => { for (const p of items) st.manual.pending.push({ id: uid(), ts: Date.now(), ...p }); });
  const aiPropose = async () => {
    setBusy(true);
    try {
      const r = await ask({ mode: 'reflection', purpose: 'operating-manual', messages: [{ role: 'user', content: `Using only the context I allowed, propose short additions to my "Psychological Operating Manual". Sections: ${MANUAL_Q.map((q) => q[0]).join(', ')}. Tentative language, no diagnoses. JSON {"items":[{"section":"...","text":"..."}]}` }] });
      const j = extractJSON<{ items: { section: string; text: string }[] }>(r.text);
      propose((j?.items || []).filter((x) => MANUAL_Q.some((q) => q[0] === x.section)));
    } catch (e: any) { if (e instanceof AIError && e.kind === 'crisis') openCrisis(); else toast(e.message); }
    setBusy(false);
  };
  return (
    <div className="wrap">
      <h1>{t('Psikolojik Kullanım Kılavuzum', 'My Psychological Operating Manual')}</h1>
      <p className="muted">{t('Zaman içinde kendi kayıtlarından oluşan kişisel kılavuz. Sistem veya AI yalnızca öneri yapar; her değişikliği sen onaylarsın.', 'A personal manual built over time from your own records. The system or AI only proposes; you approve every change.')}</p>
      <div className="row" style={{ marginBottom: 12 }}><Btn onClick={() => { const p = offlineProposals(); if (!p.length) toast(t('Öneri üretmek için henüz yeterli kayıt yok.', 'Not enough records yet to propose anything.')); propose(p); }}>{t('Kayıtlarımdan öneri oluştur', 'Propose from my records')}</Btn>{aiOk && <Btn onClick={aiPropose} disabled={busy}><Sparkles />{t('AI önerisi', 'AI proposal')}</Btn>}</div>
      {s.manual.pending.length > 0 && <Card style={{ marginBottom: 12, borderColor: 'var(--warn)' }}><h3>{t('Onay bekleyen değişiklikler', 'Changes awaiting approval')}</h3>{s.manual.pending.map((p) => <div key={p.id} className="row between top small" style={{ marginBottom: 6 }}><span><strong>{t(...(MANUAL_Q.find((q) => q[0] === p.section)!.slice(1) as [string, string]))}</strong><br />{p.text}</span><span className="row" style={{ gap: 2 }}><button className="iconbtn" onClick={() => update((st) => { st.manual.sections[p.section] = ((st.manual.sections[p.section] || '') + '\n' + p.text).trim(); st.manual.pending = st.manual.pending.filter((x) => x.id !== p.id); })}><Check size={16} /></button><button className="iconbtn" onClick={() => update((st) => { st.manual.pending = st.manual.pending.filter((x) => x.id !== p.id); })}><X size={16} /></button></span></div>)}</Card>}
      <div className="grid two">{MANUAL_Q.map(([id, a, b]) => <Card key={id}><h3>{t(a, b)}</h3><textarea rows={4} value={s.manual.sections[id] || ''} onChange={(e) => update((st) => { st.manual.sections[id] = e.target.value; })} /></Card>)}</div>
      <div className="row" style={{ marginTop: 12 }}><Btn onClick={() => download('invictus-manual.md', MANUAL_Q.map(([id, a, b]) => `## ${t(a, b)}\n\n${s.manual.sections[id] || ''}`).join('\n\n'), 'text/markdown')}><Download />{t('Markdown olarak dışa aktar', 'Export as Markdown')}</Btn></div>
    </div>
  );
}

// ------------------------------------------------------------------ Weekly review
export function Weekly() {
  const s = useStore();
  const [offset, setOffset] = useState(0);
  const end = Date.now() - offset * 7 * 86400000, start = end - 7 * 86400000;
  const inW = <T extends { ts: number }>(a: T[]) => a.filter((x) => x.ts >= start && x.ts < end);
  const existing = s.weekly.find((w) => Math.abs(w.weekStart - start) < 86400000);
  const auto = useMemo(() => {
    const exps = inW(s.experiments), mis = inW(s.missions).filter((m) => m.status === 'done'), ex = inW(s.exposures), th = inW(s.thoughts), act = inW(s.activities).filter((a) => a.done), sims = inW(s.sims), ci = inW(s.checkins);
    const src: string[] = [...exps.map((x) => 'experiment:' + x.id), ...mis.map((x) => 'mission:' + x.id), ...ex.map((x) => 'exposure:' + x.id), ...th.map((x) => 'thought:' + x.id), ...act.map((x) => 'activity:' + x.id), ...sims.map((x) => 'sim:' + x.id), ...ci.map((x) => 'checkin:' + x.id)];
    const resolved = exps.filter((e) => e.outcome === 'occurred' || e.outcome === 'not');
    const sec: Record<string, string> = {
      situations: [...sims.map((x) => x.env), ...ex.map((x) => x.title)].slice(0, 8).join(', ') || '—',
      despite: [...mis.filter((m) => m.actedDespite).map((m) => tx(MISSIONS.find((x) => x.id === m.missionId)?.title)), ...ex.filter((e) => e.status !== 'skipped' && (e.actual ?? 0) >= 30).map((e) => e.title)].join(', ') || '—',
      predictions: resolved.length ? t(`${resolved.length} deney çözümlendi; korkulan sonuç ${resolved.filter((e) => e.outcome === 'occurred').length} kez gerçekleşti. Ortalama tahmin %${Math.round(resolved.reduce((n, e) => n + e.probability, 0) / resolved.length)}. (Küçük örneklem.)`, `${resolved.length} experiments resolved; the feared outcome occurred ${resolved.filter((e) => e.outcome === 'occurred').length} times. Mean forecast ${Math.round(resolved.reduce((n, e) => n + e.probability, 0) / resolved.length)}%. (Small sample.)`) : '—',
      critic: freq(th.map((x) => x.context || '—')).map(([k, n]) => `${k} (${n})`).join(', ') || '—',
      repeated: freq(th.map((x) => x.text)).filter(([, n]) => n > 1).map(([k, n]) => `“${k}” ×${n}`).join('; ') || '—',
      enjoyed: act.filter((a) => (a.enjoyment ?? 0) >= 60).map((a) => a.activity).join(', ') || '—',
      helpful: '', goals: '', next: '',
      struggles: [ci.some((c) => (c.values.mood ?? 100) < 30) ? t('Bu hafta ruh halinin düşük olduğu günler oldu.', 'There were low-mood days this week.') : '', ex.filter((e) => e.status === 'skipped').length ? t(`${ex.filter((e) => e.status === 'skipped').length} planlanan maruz kalma görevi yapılamadı.`, `${ex.filter((e) => e.status === 'skipped').length} planned exposure tasks weren\'t done.`) : ''].filter(Boolean).join(' ') || '—',
    };
    return { sec, src };
  }, [offset, s.experiments.length, s.missions.length, s.thoughts.length]);
  const [sections, setSections] = useState<Record<string, string>>(existing?.sections || auto.sec);
  useEffect(() => { setSections(existing?.sections || auto.sec); }, [offset]);
  const LABELS: [string, string, string][] = [['situations', 'Bu hafta hangi durumlarla karşılaştım?', 'Which situations did I face?'], ['despite', 'Hangi korkulara rağmen hareket ettim?', 'Where did I act despite fear?'], ['predictions', 'Beklenen ve gerçek sonuçlar arasındaki fark', 'Expected vs actual outcomes'], ['critic', 'İç eleştirmenim hangi konularda ortaya çıktı?', 'Where did my critic show up?'], ['repeated', 'Hangi düşünceler tekrar etti?', 'Which thoughts repeated?'], ['enjoyed', 'Hangi aktivitelerden keyif aldım?', 'What did I enjoy?'], ['helpful', 'Hangi egzersizleri faydalı buldum?', 'Which exercises helped?'], ['goals', 'Hangi hedefleri değiştirmek istiyorum?', 'Which goals do I want to change?'], ['next', 'Gelecek hafta hangi küçük adımları deneyebilirim?', 'Which small steps could I try next week?'], ['struggles', 'Zorlanmalar ve belirsizlikler', 'Struggles and uncertainties']];
  return (
    <div className="wrap">
      <h1>{t('Haftalık değerlendirme', 'Weekly review')}</h1>
      <div className="row" style={{ marginBottom: 10 }}><Btn size="sm" onClick={() => setOffset(offset + 1)}>← {t('Önceki hafta', 'Previous week')}</Btn><span className="dim">{fmtDate(start)} – {fmtDate(end)}</span>{offset > 0 && <Btn size="sm" onClick={() => setOffset(offset - 1)}>{t('Sonraki', 'Next')} →</Btn>}</div>
      <Note kind="violet">{t('Rapor yalnızca ilerlemeyi değil, zorlanmaları ve belirsizlikleri de gösterir. Otomatik doldurulan alanları düzeltebilirsin. Dayandığı kayıtlar aşağıda listelenir.', 'The report shows struggles and uncertainty, not just progress. You can correct auto-filled fields. The records it used are listed below.')}</Note>
      <div className="grid two" style={{ marginTop: 12 }}>{LABELS.map(([k, a, b]) => <Card key={k}><h4>{t(a, b)}</h4><textarea rows={3} value={sections[k] || ''} onChange={(e) => setSections({ ...sections, [k]: e.target.value })} /></Card>)}</div>
      <div className="row" style={{ marginTop: 12 }}><Btn kind="pri" onClick={() => { update((st) => { st.weekly = st.weekly.filter((w) => Math.abs(w.weekStart - start) >= 86400000); st.weekly.push({ id: uid(), ts: Date.now(), weekStart: start, sections, sources: auto.src, edited: true }); }); toast(t('Haftalık rapor kaydedildi', 'Weekly report saved')); }}>{t('Kaydet', 'Save')}</Btn>
        <Btn onClick={() => download(`invictus-week-${dayKey(start)}.md`, LABELS.map(([k, a, b]) => `## ${t(a, b)}\n\n${sections[k] || ''}`).join('\n\n'), 'text/markdown')}><Download />MD</Btn></div>
      <details style={{ marginTop: 12 }}><summary>{t('Raporun dayandığı kayıtlar', 'Records this report is based on')} ({auto.src.length})</summary><p className="small dim">{auto.src.join(', ') || '—'}</p></details>
    </div>
  );
}
