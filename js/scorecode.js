// Score codes: SANTA-<base64url(JSON)>.<10-hex checksum>
// The checksum only catches casual edits (the salt is in the page source). The real checks are in audit.js: the code
// carries every part's points (r) and whether the saved game was edited (x), and the instructor page checks them.
import { sha256Hex } from './sha256.js';

const SALT = '|sleighbells';
const KEYS = ['t', 'p', 'n', 's', 'f', 'e', 'd', 'h', 'k', 'x', 'r'];
const NUMBERS = KEYS.slice(1, -1);
export const CODE_RE = /SANTA-[A-Za-z0-9_-]+\.[0-9a-f]{10}/g;

const sign = (json) => sha256Hex(json + SALT).slice(0, 10);

function toB64url(str) {
  let bin = '';
  for (const b of new TextEncoder().encode(str)) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(b64) {
  const std = b64.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(std + '='.repeat((4 - (std.length % 4)) % 4));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodeScore(p) {
  const json = JSON.stringify(Object.fromEntries(KEYS.map((k) => [k, p[k]])));
  return `SANTA-${toB64url(json)}.${sign(json)}`;
}

export function decodeScore(code) {
  const m = /^SANTA-([A-Za-z0-9_-]+)\.([0-9a-f]{10})$/.exec(String(code).trim());
  if (!m) return { ok: false, data: null, reason: 'format' };
  let json, data;
  try {
    json = fromB64url(m[1]);
    data = JSON.parse(json);
  } catch {
    return { ok: false, data: null, reason: 'format' };
  }
  const wellFormed =
    data && typeof data === 'object' && typeof data.t === 'string' &&
    NUMBERS.every((k) => Number.isFinite(data[k])) && Array.isArray(data.r);
  if (!wellFormed) return { ok: false, data: null, reason: 'format' };
  if (sign(json) !== m[2]) return { ok: false, data, reason: 'tampered' };
  return { ok: true, data };
}
