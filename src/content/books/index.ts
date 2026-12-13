/// <reference types="vite/client" />
/**
 * Book library ("Kitaplar"): chapter-by-chapter adaptations of the books the user uploaded for overcoming
 * social fear. Every chapter is paraphrased in our own words (TR/EN) — never verbatim book text — and is
 * NOT a substitute for the book itself. Chapter files are loaded lazily (one chunk per chapter) so the
 * library adds almost nothing to the startup bundle; only the small title index below is bundled.
 */
import CHAPTER_INDEX from './chapters.json';

export type Pair = [string, string];
export type FieldKind = 'text' | 'list' | 'checks';
export interface BookField { k: FieldKind; l: Pair; o?: Pair[] }
export interface BookExercise { t: Pair; steps?: Pair[]; f?: BookField[]; route?: string }
export interface BookChapter {
  n: number; t: Pair; s: Pair; p: Pair[];
  x: BookExercise[];
  /** Flashcards: [question, answer]. */
  c: [Pair, Pair][];
  /** True/false quiz: [statement, isTrue, why]. */
  qz: [Pair, boolean, Pair][];
}
export interface ChapterInfo { n: number; t: Pair; x: number; c: number; q: number }
export interface BookMeta {
  id: string; title: string; authors: string; edition: string; approach: Pair; color: string;
  /** Short note on what the uploaded file contained (honest scope). */
  scope?: Pair;
}

export const BOOKS: BookMeta[] = [
  { id: 'hope', title: 'Managing Social Anxiety — Client Workbook (3rd ed.)', authors: 'Debra A. Hope, Richard G. Heimberg, Cynthia L. Turk', edition: 'Oxford University Press, 2019', color: '#5eead4',
    approach: ['Bilişsel-davranışçı grup/bireysel tedavi programının danışan çalışma kitabı: bilişsel yeniden yapılandırma ve maruz kalma.', 'Client workbook of a CBT treatment programme: cognitive restructuring and exposure.'] },
  { id: 'harris', title: 'The Confidence Gap', authors: 'Russ Harris', edition: '© 2010', color: '#a78bfa',
    approach: ['ACT (Kabul ve Kararlılık Terapisi) ile özgüven: korkuyu bekletmeden değerlere göre eyleme geçmek.', 'Confidence through ACT: acting on values without waiting for fear to go.'] },
  { id: 'neff', title: 'The Mindful Self-Compassion Workbook', authors: 'Kristin Neff, Christopher Germer', edition: 'Guilford Press, 2018', color: '#f9a8d4',
    approach: ['Öz şefkat ve bilinçli farkındalık: kendine bir dosta davrandığın gibi davranmak.', 'Self-compassion and mindfulness: treating yourself as you would a friend.'] },
  { id: 'hendriksen', title: 'How to Be Yourself', authors: 'Ellen Hendriksen', edition: "St. Martin's Press, 2018", color: '#fbbf24',
    approach: ['Sosyal kaygının mitleri, iç eleştirmen, güvenlik davranışları ve gerçek benliğe dönüş.', 'Social anxiety myths, the inner critic, safety behaviours and returning to your true self.'] },
  { id: 'butler', title: 'Overcoming Social Anxiety and Shyness — Self-Help Course, Part One', authors: 'Gillian Butler', edition: 'Robinson, 2007', color: '#60a5fa',
    approach: ['Sosyal kaygı ve utangaçlığı anlamak; Clark ve Wells modeli.', 'Understanding social anxiety and shyness; the Clark and Wells model.'],
    scope: ['Yüklenen dosya üç bölümlük kursun yalnızca Birinci Kısmı.', 'The uploaded file is only Part One of the three-part course.'] },
  { id: 'shannon', title: 'The Shyness and Social Anxiety Workbook for Teens', authors: 'Jennifer Shannon (illustrated by Doug Shannon)', edition: 'New Harbinger, 2012', color: '#34d399',
    approach: ['Gençler için BDT ve ACT: düşünce-duygu-eylem zinciri, değerler pusulası, maruz kalma merdiveni.', 'CBT and ACT for teens: the thought-feeling-action chain, values compass, exposure ladder.'],
    scope: ['Gençler için yazılmış; araçlar her yaşa uyar. Çizgi romanlardaki içerik de metne dahil edildi.', 'Written for teens; the tools fit any age. Comic-panel content is included in the text.'] },
];

export const CHAPTERS = CHAPTER_INDEX as unknown as Record<string, ChapterInfo[]>;

export const bookById = (id: string) => BOOKS.find((b) => b.id === id);
export const chaptersOf = (id: string): ChapterInfo[] => CHAPTERS[id] || [];
export const chapterKey = (book: string, n: number) => `${book}-${String(n).padStart(2, '0')}`;

const LOADERS = import.meta.glob<{ default: BookChapter }>('./data/*.json');

/** Lazy-load one chapter's full content. */
export async function loadChapter(book: string, n: number): Promise<BookChapter | null> {
  const f = LOADERS[`./data/${chapterKey(book, n)}.json`];
  if (!f) return null;
  return (await f()).default;
}

/** Every chapter key that has a data file (for tests). */
export const allChapterKeys = () => Object.keys(LOADERS).map((k) => k.replace('./data/', '').replace('.json', ''));
