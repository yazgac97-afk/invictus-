import { Star, Languages } from 'lucide-react';
import { S, update } from '../core/store';
import { t } from '../core/i18n';
import { cx } from './kit';

export const isPinned = (path: string) => S().settings.pinned.includes(path);
export function togglePin(path: string) {
  update((s) => { const p = s.settings.pinned; s.settings.pinned = p.includes(path) ? p.filter((x) => x !== path) : [...p, path]; });
}
export function setLang(l: 'tr' | 'en') { update((s) => { s.settings.lang = l; }); }
export function toggleLang() { setLang(S().settings.lang === 'tr' ? 'en' : 'tr'); }

/** Always-visible TR | EN segmented switch. */
export function LangToggle({ big }: { big?: boolean }) {
  const l = S().settings.lang;
  return (
    <div className={cx('seg', big && 'big')} role="group" aria-label={t('Dil', 'Language')} title={t('Dil / Language (Ctrl+Shift+L)', 'Language / Dil (Ctrl+Shift+L)')}>
      {!big && <Languages size={15} className="dim" aria-hidden />}
      <button className={l === 'tr' ? 'on' : ''} aria-pressed={l === 'tr'} onClick={() => setLang('tr')}>{big ? 'Türkçe' : 'TR'}</button>
      <button className={l === 'en' ? 'on' : ''} aria-pressed={l === 'en'} onClick={() => setLang('en')}>{big ? 'English' : 'EN'}</button>
    </div>
  );
}

export function PinButton({ path, size = 16 }: { path: string; size?: number }) {
  const on = isPinned(path);
  return (
    <button className={cx('iconbtn pin', on && 'on')} aria-pressed={on} title={on ? t('Sabitlemeyi kaldır', 'Unpin') : t('Kenar çubuğuna sabitle', 'Pin to sidebar')}
      onClick={(e) => { e.stopPropagation(); togglePin(path); }}>
      <Star size={size} fill={on ? 'currentColor' : 'none'} />
    </button>
  );
}
