// The instructor page's PIN gate. Only a slow PBKDF2 fingerprint of the PIN is stored here, never the PIN, so it
// can't be read from the public source, and each guess costs ~300,000 hash rounds.
// To change the PIN: node -e "console.log(require('crypto').pbkdf2Sync('NEWPIN','santa-ctf-instructor',300000,32,'sha256').toString('hex'))"
// and paste the result below.
// This keeps students off the instructor page; it can't hide answers the game itself needs to mark stops.
export const PIN_HASH = '0ef332ea6c1aa522a182e5e3f211c5ecad9ad50a82d522a010403c595bd7b758';
const SALT = 'santa-ctf-instructor', ROUNDS = 300000;

export async function checkPin(pin, hash = PIN_HASH) {
  const p = String(pin ?? '').trim();
  if (!p) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(p), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(SALT), iterations: ROUNDS }, key, 256);
  const hex = [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return hex === hash;
}
