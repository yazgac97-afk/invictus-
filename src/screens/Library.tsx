import { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, Layers, ListChecks, NotebookPen, ArrowRight, RotateCcw } from 'lucide-react';
import { S, update, uid, useStore, setLast, type BookProgress } from '../core/store';
import { t, lang } from '../core/i18n';
import { go, parts, useRoute } from '../core/router';
import { BOOKS, bookById, chaptersOf, chapterKey, loadChapter, type BookChapter, type BookExercise, type BookMeta, type Pair } from '../content/books';
import { Btn, Card, Chip, Note, Progress, HL, SpeakBtn, crisisCheck, toast, cx } from '../ui/kit';
import { MODULES } from '../core/modules';

/** Pick the current-language side of a [tr, en] pair. */
const L = (p: Pair | undefined) => (p ? (lang() === 'en' ? p[1] : p[0]) : '');
const prog = (id: string): BookProgress => S().books[id] || { read: [], quiz: {} };
/** Chapter routes in the content use '/today' for the home screen. */
const toRoute = (r: string) => (r === '/today' ? '/' : r);
const routeLabel = (r: string) => { const p = toRoute(r).replace(/^\//, ''); const m = MODULES.find((x) => x.path === p); return m ? t(...m.label) : r; };

export default function Library() {
  const { seg } = parts(useRoute());
  const book = seg[1] ? bookById(seg[1]) : null;
  const n = seg[2] != null ? Number(seg[2]) : null;
  if (book && n != null && !Number.isNaN(n)) return <ChapterView book={book} n={n} />;
  if (book) return <BookView book={book} />;
  return <Shelf />;
}

function Shelf() {
  const s = useStore();
  const last = Object.entries(s.books).filter(([, p]) => p.lastN != null && p.ts).sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0))[0];
  const lastBook = last ? bookById(last[0]) : null;
  const lastCh = lastBook ? chaptersOf(lastBook.id).find((c) => c.n === last![1].lastN) : null;
  return (
    <div className="wrap">
      <h1>{t('Kitaplar', 'Books')}</h1>
      <p className="muted">{t('Korkunu yenmek için yüklediğin kitaplar, bölüm bölüm. Her bölümde özet, ana fikirler, doldurulabilir alıştırmalar, kartlar ve kısa bir test var. Alıştırmalar günlüğüne kaydedilir; kartlar tekrar sistemine eklenebilir.', 'The books you uploaded for overcoming fear, chapter by chapter. Each chapter has a summary, key ideas, fillable exercises, flashcards and a short quiz. Exercises save to your journal; cards can be added to spaced repetition.')}</p>
      <Note kind="violet">{t('İçerik kitapların kendi sözcüklerimizle uyarlanmış özetidir; kitabın yerini tutmaz ve teşhis ya da tedavi değildir. Kriz anında 112.', 'Content is a summary adapted in our own words; it does not replace the book and is not diagnosis or treatment. In a crisis, call 112.')}</Note>
      {lastBook && lastCh && <Card className="row between" onClick={() => go(`/library/${lastBook.id}/${lastCh.n}`)} style={{ margin: '12px 0' }}><span><span className="dim small">{t('Kaldığın yer', 'Continue')}</span><br /><strong>{lastBook.title}</strong> — {L(lastCh.t)}</span><ArrowRight size={18} /></Card>}
      <div className="grid wide" style={{ marginTop: 12 }}>
        {BOOKS.map((b) => {
          const chs = chaptersOf(b.id); const p = prog(b.id); const done = chs.filter((c) => p.read.includes(c.n)).length;
          return (
            <Card key={b.id} onClick={() => go('/library/' + b.id)} style={{ borderLeft: `4px solid ${b.color}` }}>
              <div className="row between top"><strong>{b.title}</strong>{done === chs.length && chs.length > 0 && <CheckCircle2 size={18} color="var(--teal)" />}</div>
              <div className="dim small">{b.authors} · {b.edition}</div>
              <p className="small" style={{ margin: '8px 0' }}>{L(b.approach)}</p>
              <Progress v={chs.length ? (done / chs.length) * 100 : 0} />
              <div className="dim small" style={{ marginTop: 4 }}>{done}/{chs.length} {t('bölüm okundu', 'chapters read')}</div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function BookView({ book }: { book: BookMeta }) {
  const s = useStore();
  const chs = chaptersOf(book.id);
  const p = s.books[book.id] || { read: [], quiz: {} };
  useEffect(() => { setLast('/library/' + book.id, book.title); }, [book.id]);
  const next = chs.find((c) => !p.read.includes(c.n));
  return (
    <div className="wrap" style={{ maxWidth: 900 }}>
      <button className="btn ghost sm" onClick={() => go('/library')}>← {t('Kitaplar', 'Books')}</button>
      <h1 style={{ marginTop: 6 }}>{book.title}</h1>
      <div className="dim">{book.authors} · {book.edition}</div>
      <p>{L(book.approach)}</p>
      {book.scope && <Note kind="warn">{L(book.scope)}</Note>}
      <div className="row" style={{ margin: '10px 0' }}>
        {next && <Btn kind="pri" onClick={() => go(`/library/${book.id}/${next.n}`)}><BookOpen size={16} />{p.read.length ? t('Devam et', 'Continue') : t('Başla', 'Start')}: {L(next.t)}</Btn>}
        <span className="dim small">{p.read.length}/{chs.length} {t('bölüm okundu', 'chapters read')}</span>
      </div>
      <div className="col" style={{ gap: 8 }}>
        {chs.map((c) => (
          <Card key={c.n} onClick={() => go(`/library/${book.id}/${c.n}`)} className="row between">
            <span><strong>{L(c.t)}</strong><br /><span className="dim small">{c.x ? `${c.x} ${t('alıştırma', 'exercises')} · ` : ''}{c.c} {t('kart', 'cards')}{c.q ? ` · ${c.q} ${t('soru', 'questions')}` : ''}</span></span>
            {p.read.includes(c.n) ? <CheckCircle2 size={18} color="var(--teal)" aria-label={t('okundu', 'read')} /> : <ChevronRight size={18} />}
          </Card>
        ))}
      </div>
    </div>
  );
}

function ChapterView({ book, n }: { book: BookMeta; n: number }) {
  const s = useStore();
  const [ch, setCh] = useState<BookChapter | null | undefined>(undefined);
  const chs = chaptersOf(book.id);
  const idx = chs.findIndex((c) => c.n === n);
  const key = chapterKey(book.id, n);
  useEffect(() => {
    let live = true; setCh(undefined);
    void loadChapter(book.id, n).then((c) => { if (live) setCh(c); });
    return () => { live = false; };
  }, [book.id, n]);
  useEffect(() => {
    if (!ch) return;
    setLast(`/library/${book.id}/${n}`, `${book.title} — ${L(ch.t)}`);
    update((st) => { const b = st.books[book.id] || (st.books[book.id] = { read: [], quiz: {} }); b.lastN = n; b.ts = Date.now(); }, { silent: true });
    document.querySelector('.content')?.scrollTo?.({ top: 0 });
  }, [ch]);
  if (ch === undefined) return <div className="wrap"><p className="dim">{t('Yükleniyor…', 'Loading…')}</p></div>;
  if (ch === null) return <div className="wrap"><Note kind="warn">{t('Bölüm bulunamadı.', 'Chapter not found.')}</Note><Btn onClick={() => go('/library/' + book.id)}>{t('Kitaba dön', 'Back to book')}</Btn></div>;
  const p = s.books[book.id] || { read: [], quiz: {} };
  const isRead = p.read.includes(n);
  const src = 'book:' + key;
  const prev = idx > 0 ? chs[idx - 1] : null;
  const nxt = idx >= 0 && idx < chs.length - 1 ? chs[idx + 1] : null;
  const readAll = [L(ch.t), L(ch.s), ...ch.p.map(L)].join('. ');
  const toggleRead = () => update((st) => { const b = st.books[book.id] || (st.books[book.id] = { read: [], quiz: {} }); b.read = isRead ? b.read.filter((x) => x !== n) : [...b.read, n]; b.ts = Date.now(); });
  return (
    <div className="wrap" style={{ maxWidth: 860 }}>
      <button className="btn ghost sm" onClick={() => go('/library/' + book.id)}>← {book.title}</button>
      <div className="row between top" style={{ marginTop: 6 }}>
        <div><span className="dim small">{book.authors}</span><h1 style={{ margin: '2px 0' }}>{L(ch.t)}</h1></div>
        <SpeakBtn text={readAll} label={t('Bölümü sesli oku', 'Read chapter aloud')} />
      </div>
      <Card style={{ borderLeft: `4px solid ${book.color}` }}><strong>{t('Özet', 'Summary')}</strong><p style={{ marginBottom: 0 }}><HL text={L(ch.s)} source={src} /></p></Card>

      {ch.p.length > 0 && <section style={{ marginTop: 16 }}>
        <h3>{t('Bölümün içeriği', 'What the chapter covers')}</h3>
        {ch.p.map((x, i) => <p key={i} className="bookp"><HL text={L(x)} source={src} /></p>)}
        <p className="dim small">{t('Bir cümleyi seçerek vurgulayabilir, nota ya da karta dönüştürebilirsin.', 'Select any sentence to highlight it or turn it into a note or card.')}</p>
      </section>}

      {ch.x.length > 0 && <section style={{ marginTop: 16 }}>
        <h3><NotebookPen size={18} /> {t('Alıştırmalar', 'Exercises')}</h3>
        <div className="col" style={{ gap: 12 }}>{ch.x.map((x, i) => <Exercise key={key + ':' + i} ex={x} dk={`book:${key}:${i}`} book={book} chTitle={L(ch.t)} />)}</div>
      </section>}

      {ch.c.length > 0 && <Cards ch={ch} src={src} book={book} />}
      {ch.qz.length > 0 && <Quiz ch={ch} book={book} n={n} />}

      <div className="row between" style={{ marginTop: 22, gap: 8 }}>
        <Btn disabled={!prev} onClick={() => prev && go(`/library/${book.id}/${prev.n}`)}><ChevronLeft size={16} />{t('Önceki', 'Previous')}</Btn>
        <Btn kind={isRead ? 'on' : 'pri'} onClick={toggleRead}><CheckCircle2 size={16} />{isRead ? t('Okundu', 'Read') : t('Okudum olarak işaretle', 'Mark as read')}</Btn>
        <Btn disabled={!nxt} onClick={() => nxt && go(`/library/${book.id}/${nxt.n}`)}>{t('Sonraki', 'Next')}<ChevronRight size={16} /></Btn>
      </div>
    </div>
  );
}

/** One exercise: ordered steps, or a fillable form whose answers live in drafts until saved to the journal. */
function Exercise({ ex, dk, book, chTitle }: { ex: BookExercise; dk: string; book: BookMeta; chTitle: string }) {
  const fields = ex.f || [];
  // Local copy for smooth typing; every change is also persisted (silently) to drafts so nothing is lost.
  const [vals, setVals] = useState<Record<number, string>>(() => Object.fromEntries(fields.map((_, fi) => [fi, S().drafts[`${dk}:${fi}`] || ''])));
  const val = (fi: number) => vals[fi] || '';
  const checks = (fi: number): number[] => { try { const v = JSON.parse(val(fi) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const setVal = (fi: number, v: string) => { setVals((o) => ({ ...o, [fi]: v })); update((st) => { if (v) st.drafts[`${dk}:${fi}`] = v; else delete st.drafts[`${dk}:${fi}`]; }, { silent: true }); };
  const toggle = (fi: number, oi: number) => { const c = checks(fi); setVal(fi, JSON.stringify(c.includes(oi) ? c.filter((x) => x !== oi) : [...c, oi].sort((a, b) => a - b))); };
  const filled = fields.some((f, fi) => (f.k === 'checks' ? checks(fi).length > 0 : val(fi).trim()));
  const save = () => {
    const lines: string[] = [];
    fields.forEach((f, fi) => {
      if (f.k === 'checks') { const c = checks(fi); if (c.length) lines.push(`**${L(f.l)}**\n` + c.map((oi) => `- ${L(f.o?.[oi])}`).join('\n')); }
      else if (val(fi).trim()) lines.push(`**${L(f.l)}**\n` + (f.k === 'list' ? val(fi).split('\n').filter((x) => x.trim()).map((x) => `- ${x.trim()}`).join('\n') : val(fi).trim()));
    });
    const body = lines.join('\n\n');
    if (!body || crisisCheck(body)) return;
    update((st) => {
      st.notes.push({ id: uid(), ts: Date.now(), updated: Date.now(), title: `${L(ex.t)} · ${chTitle}`, body: `${body}\n\n_${book.title}_`, folder: t('Kitaplar', 'Books'), tags: ['book', 'book:' + book.id] });
      fields.forEach((_, fi) => { delete st.drafts[`${dk}:${fi}`]; });
    });
    setVals({});
    toast(t('Günlüğe kaydedildi', 'Saved to journal'));
  };
  return (
    <Card>
      <strong>{L(ex.t)}</strong>
      {ex.steps && <ol style={{ margin: '8px 0 4px', paddingLeft: 20 }}>{ex.steps.map((st, i) => <li key={i} style={{ marginBottom: 4 }}><span className="selectable">{L(st)}</span></li>)}</ol>}
      {fields.map((f, fi) => (
        <div key={fi} className="field" style={{ marginTop: 10 }}>
          <label className="lbl" htmlFor={`${dk}:${fi}`}>{L(f.l)}</label>
          {f.k === 'checks'
            ? <div className="row" style={{ gap: 6 }}>{(f.o || []).map((o, oi) => <Chip key={oi} on={checks(fi).includes(oi)} onClick={() => toggle(fi, oi)}>{L(o)}</Chip>)}</div>
            : <textarea id={`${dk}:${fi}`} rows={f.k === 'list' ? 4 : 3} value={val(fi)} placeholder={f.k === 'list' ? t('Her satıra bir madde', 'One item per line') : ''} onChange={(e) => setVal(fi, e.target.value)} />}
        </div>
      ))}
      <div className="row" style={{ marginTop: 10, gap: 8 }}>
        {fields.length > 0 && <Btn kind="pri" size="sm" disabled={!filled} onClick={save}><NotebookPen size={14} />{t('Günlüğe kaydet', 'Save to journal')}</Btn>}
        {ex.route && <Btn size="sm" onClick={() => go(toRoute(ex.route!))}>{t('İlgili araç', 'Related tool')}: {routeLabel(ex.route)}<ArrowRight size={14} /></Btn>}
      </div>
    </Card>
  );
}

function Cards({ ch, src, book }: { ch: BookChapter; src: string; book: BookMeta }) {
  const s = useStore();
  const [open, setOpen] = useState<Record<number, boolean>>({});
  // Not memoised: flashcards are mutated in place, so the array reference doesn't change on push.
  const added = ch.c.filter(([q]) => s.flashcards.some((f) => f.source === src && f.front === L(q))).length;
  const addAll = () => {
    let k = 0;
    update((st) => { for (const [q, a] of ch.c) { if (st.flashcards.some((f) => f.source === src && f.front === L(q))) continue; st.flashcards.push({ id: uid(), ts: Date.now(), front: L(q), back: L(a) + `\n(${book.title})`, box: 1, due: Date.now(), source: src }); k++; } });
    toast(k ? t(`${k} kart eklendi`, `${k} cards added`) : t('Kartlar zaten ekli', 'Cards already added'));
  };
  return (
    <section style={{ marginTop: 18 }}>
      <div className="row between"><h3 style={{ margin: 0 }}><Layers size={18} /> {t('Kartlar', 'Flashcards')}</h3>
        <Btn size="sm" disabled={added === ch.c.length} onClick={addAll}>{added === ch.c.length ? t('Hepsi kartlarımda', 'All in my cards') : t('Kartlarıma ekle', 'Add to my cards')} ({ch.c.length - added})</Btn></div>
      <div className="grid" style={{ marginTop: 8 }}>
        {ch.c.map(([q, a], i) => (
          <Card key={i} onClick={() => setOpen({ ...open, [i]: !open[i] })} className={cx('bookcard', open[i] && 'on')}>
            <strong>{L(q)}</strong>
            {open[i] ? <p className="small" style={{ marginBottom: 0 }}>{L(a)}</p> : <p className="dim small" style={{ marginBottom: 0 }}>{t('Cevabı görmek için dokun', 'Tap to reveal')}</p>}
          </Card>
        ))}
      </div>
    </section>
  );
}

function Quiz({ ch, book, n }: { ch: BookChapter; book: BookMeta; n: number }) {
  const s = useStore();
  const q = (s.books[book.id] || { read: [], quiz: {} }).quiz;
  const answer = (i: number, v: boolean) => update((st) => { const b = st.books[book.id] || (st.books[book.id] = { read: [], quiz: {} }); b.quiz[`${n}:${i}`] = v; b.ts = Date.now(); });
  const reset = () => update((st) => { const b = st.books[book.id]; if (b) for (let i = 0; i < ch.qz.length; i++) delete b.quiz[`${n}:${i}`]; });
  const answered = ch.qz.filter((_, i) => q[`${n}:${i}`] != null);
  const right = ch.qz.filter(([, truth], i) => q[`${n}:${i}`] === truth).length;
  return (
    <section style={{ marginTop: 18 }}>
      <div className="row between"><h3 style={{ margin: 0 }}><ListChecks size={18} /> {t('Doğru mu, yanlış mı?', 'True or false?')}</h3>
        {answered.length > 0 && <span className="row" style={{ gap: 8 }}><span className="dim small">{right}/{ch.qz.length}</span><button className="iconbtn" onClick={reset} title={t('Sıfırla', 'Reset')} aria-label={t('Sıfırla', 'Reset')}><RotateCcw size={16} /></button></span>}</div>
      {ch.qz.map(([st, truth, why], i) => {
        const a = q[`${n}:${i}`];
        return (
          <Card key={i} style={{ marginTop: 8 }}>
            <p style={{ marginTop: 0 }}>{L(st)}</p>
            <div className="row" style={{ gap: 6 }}>
              <Chip on={a === true} onClick={() => answer(i, true)}>{t('Doğru', 'True')}{a != null && truth ? ' ✓' : ''}</Chip>
              <Chip on={a === false} onClick={() => answer(i, false)}>{t('Yanlış', 'False')}{a != null && !truth ? ' ✓' : ''}</Chip>
            </div>
            {a != null && <p className="small" style={{ marginBottom: 0, marginTop: 6 }}><strong style={{ color: a === truth ? 'var(--teal)' : 'var(--warn)' }}>{a === truth ? t('Doğru cevap.', 'Correct.') : t('Tam değil.', 'Not quite.')}</strong> {L(why)}</p>}
          </Card>
        );
      })}
    </section>
  );
}
