/**
 * Hashes (MD5 + SHA family via Web Crypto) and UUIDs (v4, v7).
 * Everything runs locally; nothing is uploaded.
 */

export type HashAlgorithm = 'MD5' | 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512';
export const HASH_ALGORITHMS: HashAlgorithm[] = ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'];

/* ---------------------------------------------------------------- MD5 */
// RFC 1321. Web Crypto has no MD5, but it's still the most common
// checksum for downloads — so a small local implementation.

const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11,
  16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];
const MD5_K = Uint32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);

export function md5(input: Uint8Array): Uint8Array {
  const length = input.length;
  const total = Math.ceil((length + 9) / 64) * 64;
  const padded = new Uint8Array(total);
  padded.set(input);
  padded[length] = 0x80;
  const view = new DataView(padded.buffer);
  // Message length in bits, little-endian 64-bit.
  view.setUint32(total - 8, (length * 8) >>> 0, true);
  view.setUint32(total - 4, Math.floor(length / 0x20000000), true);

  let a0 = 0x67452301,
    b0 = 0xefcdab89,
    c0 = 0x98badcfe,
    d0 = 0x10325476;
  const M = new Uint32Array(16);

  for (let block = 0; block < total; block += 64) {
    for (let j = 0; j < 16; j++) M[j] = view.getUint32(block + j * 4, true);
    let A = a0,
      B = b0,
      C = c0,
      D = d0;
    for (let i = 0; i < 64; i++) {
      let F: number, g: number;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      F = (F + A + MD5_K[i]! + M[g]!) >>> 0;
      A = D;
      D = C;
      C = B;
      B = (B + ((F << MD5_S[i]!) | (F >>> (32 - MD5_S[i]!)))) >>> 0;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  [a0, b0, c0, d0].forEach((word, i) => outView.setUint32(i * 4, word, true));
  return out;
}

/* ------------------------------------------------------------ digests */

export async function digest(algorithm: HashAlgorithm, data: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  if (algorithm === 'MD5') return md5(data);
  return new Uint8Array(await crypto.subtle.digest(algorithm, data));
}

export async function digestAll(data: Uint8Array<ArrayBuffer>): Promise<Record<HashAlgorithm, Uint8Array>> {
  const results = await Promise.all(HASH_ALGORITHMS.map((algorithm) => digest(algorithm, data)));
  return Object.fromEntries(HASH_ALGORITHMS.map((algorithm, i) => [algorithm, results[i]!])) as Record<HashAlgorithm, Uint8Array>;
}

export const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

export function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** Normalizes a pasted hash for comparison (hex is case-insensitive, base64 is not). */
export function normalizeHash(value: string, encoding: 'hex' | 'base64'): string {
  const trimmed = value.trim().replace(/\s+/g, '');
  return encoding === 'hex' ? trimmed.toLowerCase() : trimmed;
}

/* -------------------------------------------------------------- UUIDs */

export type UuidVersion = 'v4' | 'v7';

function formatUuid(bytes: Uint8Array): string {
  const hex = toHex(bytes);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** RFC 9562 UUIDv7: 48-bit Unix milliseconds + 74 random bits — sorts by creation time. */
export function uuidV7(now = Date.now()): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  for (let i = 0; i < 6; i++) bytes[i] = Math.floor(now / 2 ** (8 * (5 - i))) & 0xff;
  bytes[6] = (bytes[6]! & 0x0f) | 0x70;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  return formatUuid(bytes);
}

export function uuidV4(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  return formatUuid(bytes);
}

export interface UuidOptions {
  version: UuidVersion;
  count: number;
  uppercase: boolean;
  hyphens: boolean;
  braces: boolean;
}

export function generateUuids({ version, count, uppercase, hyphens, braces }: UuidOptions): string[] {
  let list = Array.from({ length: count }, () => (version === 'v7' ? uuidV7() : uuidV4()));
  // v7 values from the same millisecond only differ in their random tail;
  // sorting keeps a batch in strictly ascending order.
  if (version === 'v7') list = list.sort();
  return list.map((id) => {
    let out = hyphens ? id : id.replaceAll('-', '');
    if (uppercase) out = out.toUpperCase();
    return braces ? `{${out}}` : out;
  });
}
