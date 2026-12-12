import { S } from './store';
export type L = { tr: string; en: string };
/** Inline bilingual string: t('Bugün', 'Today'). Re-renders follow the store version. */
export const t = (tr: string, en: string) => (S().settings.lang === 'en' ? en : tr);
export const tx = (l: L | string | undefined) => (l == null ? '' : typeof l === 'string' ? l : S().settings.lang === 'en' ? l.en : l.tr);
export const lang = () => S().settings.lang;
export const fmtDate = (ts: number, withTime = false) =>
  new Date(ts).toLocaleString(lang() === 'tr' ? 'tr-TR' : 'en-GB', withTime ? { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' } : { day: '2-digit', month: 'short', year: 'numeric' });
/** Relative time: "3 gün önce" / "3 days ago". */
export function ago(ts: number, now = Date.now()): string {
  const d = Math.max(0, now - ts), m = Math.round(d / 60000), h = Math.round(d / 3600000), days = Math.floor(d / 86400000);
  const en = lang() === 'en';
  if (m < 1) return en ? 'just now' : 'az önce';
  if (m < 60) return en ? `${m} min ago` : `${m} dk önce`;
  if (h < 24) return en ? `${h} h ago` : `${h} sa önce`;
  if (days === 1) return en ? 'yesterday' : 'dün';
  if (days < 30) return en ? `${days} days ago` : `${days} gün önce`;
  return fmtDate(ts);
}

/** Locale-aware search fold (Turkish İ/I/ı/i and diacritics): "İÇ" and "ic" match. */
export const fold = (x: string) => x.toLocaleLowerCase('tr').replace(/i̇/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
