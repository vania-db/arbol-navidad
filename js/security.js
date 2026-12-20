const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 símbolos, sin I/O/0/1
const COMMON = ['PASSWORD', 'NAVIDAD', 'CHRISTMAS', '12345678', 'QWERTYUI', 'ABCDEFGH', 'AAAAAAAA', '2026'];
export const normCode = (s) => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
export function genCode() {
  const a = new Uint8Array(8);
  crypto.getRandomValues(a); // 256 % 32 === 0: sin sesgo
  const c = [...a].map((n) => ALPHA[n % 32]).join('');
  return c.slice(0, 4) + '-' + c.slice(4);
}
export function isWeak(raw) {
  const c = normCode(raw);
  return c.length < 8 || new Set(c).size < 5 || COMMON.some((w) => c.includes(w));
}
export const clean = (s, max) =>
  String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
export async function sha256(text) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
