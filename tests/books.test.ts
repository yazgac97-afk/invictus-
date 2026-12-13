import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { defaultState, migrate } from '../src/core/store';
import { MODULES, findModule } from '../src/core/modules';
import { BOOKS, CHAPTERS, chaptersOf, chapterKey, loadChapter, allChapterKeys, type BookChapter, type Pair } from '../src/content/books';

const DIR = new URL('../src/content/books/data/', import.meta.url);
const files = readdirSync(DIR).filter((f) => f.endsWith('.json'));
const read = (f: string) => JSON.parse(readFileSync(new URL(f, DIR), 'utf8')) as BookChapter;
const ok = (p: Pair) => Array.isArray(p) && p.length === 2 && typeof p[0] === 'string' && typeof p[1] === 'string' && p[0].trim().length > 0 && p[1].trim().length > 0;
const ROUTES = new Set(['/today', ...MODULES.map((m) => '/' + m.path)]);

describe('Library content integrity', () => {
  it('has a data file for every indexed chapter and vice versa', () => {
    const keys = new Set(files.map((f) => f.replace('.json', '')));
    let indexed = 0;
    for (const b of BOOKS) for (const c of chaptersOf(b.id)) { expect(keys.has(chapterKey(b.id, c.n))).toBe(true); indexed++; }
    expect(indexed).toBe(files.length);
    expect(Object.keys(CHAPTERS).sort()).toEqual(BOOKS.map((b) => b.id).sort());
    expect(allChapterKeys().length).toBe(files.length);
  });

  it('every chapter is fully bilingual with valid exercises, cards, quizzes and routes', () => {
    for (const f of files) {
      const d = read(f);
      const where = f;
      expect(ok(d.t), where + ' title').toBe(true);
      expect(ok(d.s), where + ' summary').toBe(true);
      d.p.forEach((x, i) => expect(ok(x), `${where} p${i}`).toBe(true));
      for (const x of d.x) {
        expect(ok(x.t), where + ' exercise title').toBe(true);
        expect(!!x.steps || !!x.f, where + ' exercise has steps or fields').toBe(true);
        x.steps?.forEach((s) => expect(ok(s), where + ' step').toBe(true));
        x.f?.forEach((fl) => {
          expect(['text', 'list', 'checks']).toContain(fl.k);
          expect(ok(fl.l), where + ' field label').toBe(true);
          if (fl.k === 'checks') { expect((fl.o || []).length).toBeGreaterThan(0); fl.o!.forEach((o) => expect(ok(o), where + ' option').toBe(true)); }
        });
        if (x.route) expect(ROUTES.has(x.route), `${where} route ${x.route}`).toBe(true);
      }
      for (const [q, a] of d.c) { expect(ok(q), where + ' card q').toBe(true); expect(ok(a), where + ' card a').toBe(true); }
      for (const [st, truth, why] of d.qz) { expect(ok(st)).toBe(true); expect(typeof truth).toBe('boolean'); expect(ok(why)).toBe(true); }
      // The index carries the same title and counts as the file.
      const [book, nn] = f.replace('.json', '').split('-');
      const info = chaptersOf(book).find((c) => c.n === Number(nn));
      expect(info?.t).toEqual(d.t);
      expect([info?.x, info?.c, info?.q]).toEqual([d.x.length, d.c.length, d.qz.length]);
    }
  });

  it('every book has a reading path (chapters with cards) and every crisis-adjacent chapter points to 112', () => {
    for (const b of BOOKS) expect(chaptersOf(b.id).length).toBeGreaterThan(0);
    const cards = files.reduce((n, f) => n + read(f).c.length, 0);
    expect(cards).toBeGreaterThan(500);
    for (const f of files) {
      const txt = JSON.stringify(read(f));
      if (/intihar|suicid/i.test(txt)) expect(txt.includes('112'), f + ' mentions suicide without 112').toBe(true);
    }
  });

  it('loads a chapter lazily', async () => {
    const c = await loadChapter('hope', 1);
    expect(c?.n).toBe(1);
    expect(await loadChapter('hope', 999)).toBeNull();
  });

  it('routes /library, /library/<book> and /library/<book>/<n> to the Books module', () => {
    for (const r of ['/library', '/library/neff', '/library/neff/3']) expect(findModule(r).path).toBe('library');
  });
});

describe('Library progress is additive state', () => {
  it('new installs start with empty progress', () => {
    expect(defaultState('tr').books).toEqual({});
  });
  it('upgrading an older state adds books without touching existing data', () => {
    const old: any = defaultState('tr');
    delete old.books;
    old.notes.push({ id: 'n1', ts: 1, updated: 1, title: 'Notum', body: 'metin', folder: 'Genel', tags: [] });
    old.flashcards.push({ id: 'f1', ts: 1, front: 'a', back: 'b', box: 2, due: 5 });
    old.drafts['critic-text'] = 'yarım';
    const m = migrate(JSON.parse(JSON.stringify(old)));
    expect(m.books).toEqual({});
    expect(m.notes[0].id).toBe('n1');
    expect(m.flashcards[0]).toMatchObject({ id: 'f1', box: 2, due: 5 });
    expect(m.drafts['critic-text']).toBe('yarım');
  });
  it('keeps saved progress and repairs malformed entries', () => {
    const s: any = defaultState('en');
    s.books = { hope: { read: [1, 2], quiz: { '1:0': true }, lastN: 2, ts: 9 }, bad: null, half: { read: 'x' } };
    const m = migrate(JSON.parse(JSON.stringify(s)));
    expect(m.books.hope).toEqual({ read: [1, 2], quiz: { '1:0': true }, lastN: 2, ts: 9 });
    expect(m.books.bad).toBeUndefined();
    expect(m.books.half).toEqual({ read: [], quiz: {} });
    expect(migrate({ ...s, books: [] }).books).toEqual({});
  });
});
