/** Hash router: works under file:// (Electron), Capacitor and web; Android back button maps to history.back(). */
import { useSyncExternalStore } from 'react';
const get = () => (typeof location === 'undefined' ? '/' : decodeURIComponent(location.hash.replace(/^#/, '')) || '/');
const subs = new Set<() => void>();
if (typeof window !== 'undefined') window.addEventListener('hashchange', () => subs.forEach((f) => f()));
export function useRoute() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, get);
}
export function go(path: string) {
  if (get() === path) return;
  location.hash = path;
}
export function back() {
  if (history.length > 1) history.back();
  else go('/');
}
export function parts(route: string) {
  const [path, q] = route.split('?');
  const seg = path.split('/').filter(Boolean);
  const params = new URLSearchParams(q || '');
  return { seg, params };
}
