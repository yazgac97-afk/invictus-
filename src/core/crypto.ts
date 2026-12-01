/** AES-GCM encryption of the whole local database with a key derived from the user's PIN (PBKDF2-SHA256). */
const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (u: Uint8Array) => { let s = ''; u.forEach((b) => (s += String.fromCharCode(b))); return btoa(s); };
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export interface Sealed { v: 1; salt: string; iv: string; data: string; iter: number }

export async function deriveKey(pin: string, salt: Uint8Array, iter = 210000): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function seal(plain: string, pin: string, iter = 210000): Promise<Sealed> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(pin, salt, iter);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plain)));
  return { v: 1, salt: b64(salt), iv: b64(iv), data: b64(ct), iter };
}

/** Throws if the PIN is wrong (GCM authentication fails). */
export async function unseal(s: Sealed, pin: string): Promise<string> {
  const key = await deriveKey(pin, unb64(s.salt), s.iter);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(s.iv) }, key, unb64(s.data));
  return dec.decode(pt);
}

/** Session re-encryption with an already-derived key (avoids PBKDF2 on every save). */
export async function sealWithKey(plain: string, key: CryptoKey, salt: string, iter: number): Promise<Sealed> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plain)));
  return { v: 1, salt, iv: b64(iv), data: b64(ct), iter };
}
export const saltOf = (s: Sealed) => unb64(s.salt);
