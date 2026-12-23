/**
 * Fancy text: maps plain text onto Unicode look-alike alphabets
 * (Mathematical Alphanumeric Symbols, enclosed letters, small capitals,
 * super/subscripts, …) plus a few combining-mark effects.
 *
 * Accented letters are decomposed (NFD) so the base letter can be styled
 * and the accent re-attached: "ä" → "𝐚̈".
 */

export type FancyGroup = 'classic' | 'script' | 'framed' | 'small' | 'effects';
export const FANCY_GROUPS: FancyGroup[] = ['classic', 'script', 'framed', 'small', 'effects'];

type CharMap = (ch: string) => string | undefined;

export interface FancyStyle {
  id: string;
  group: FancyGroup;
  convert: (text: string) => string;
}

/* ------------------------------------------------------------ helpers */

const cp = (code: number) => String.fromCodePoint(code);
const isUpper = (ch: string) => ch >= 'A' && ch <= 'Z';
const isLower = (ch: string) => ch >= 'a' && ch <= 'z';
const isDigit = (ch: string) => ch >= '0' && ch <= '9';
const offset = (ch: string, base: string) => ch.charCodeAt(0) - base.charCodeAt(0);

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
/** User-perceived characters, so emoji sequences (👨‍👩‍👧, flags) stay in one piece. */
const graphemes = (text: string) => Array.from(segmenter.segment(text), (part) => part.segment);

/** Uppercase only if it stays a single character ("ß" would become "SS"). */
const upperOne = (ch: string) => {
  const upper = ch.toUpperCase();
  return upper.length === 1 ? upper : ch;
};

/** Splits into [base, ...combining marks] clusters after NFD decomposition. */
function clusters(text: string): string[][] {
  const out: string[][] = [];
  for (const ch of text) {
    const parts = [...ch.normalize('NFD')];
    // Keep precomposed characters whose decomposition we can't use as-is.
    if (parts.length > 1 && /^\p{M}+$/u.test(parts.slice(1).join(''))) out.push(parts);
    else out.push([ch]);
  }
  return out;
}

function mapText(text: string, map: CharMap): string {
  return clusters(text)
    .map(([base, ...marks]) => {
      const mapped = map(base!);
      // Unmapped decomposed characters go back to their original form.
      return mapped === undefined ? [base, ...marks].join('').normalize('NFC') : mapped + marks.join('');
    })
    .join('');
}

const fromTable =
  (table: Record<string, string>, fallbackLower = false): CharMap =>
  (ch) =>
    table[ch] ?? (fallbackLower ? table[ch.toLowerCase()] : undefined);

/**
 * A 52-letter block from Mathematical Alphanumeric Symbols (A–Z then a–z),
 * with optional digits and the letters Unicode placed elsewhere
 * (Letterlike Symbols) before the block existed.
 */
function mathAlphabet(upperA: number, digit0?: number, holes: Record<string, number> = {}): CharMap {
  return (ch) => {
    if (holes[ch] !== undefined) return cp(holes[ch]);
    if (isUpper(ch)) return cp(upperA + offset(ch, 'A'));
    if (isLower(ch)) return cp(upperA + 26 + offset(ch, 'a'));
    if (digit0 !== undefined && isDigit(ch)) return cp(digit0 + offset(ch, '0'));
    return undefined;
  };
}

const combine =
  (mark: string) =>
  (text: string): string =>
    graphemes(text)
      .map((ch) => (ch === '\n' ? ch : ch + mark))
      .join('');

/* ------------------------------------------------------------- tables */

// Lookup tables stay compact (prettier-ignore): rows are easier to scan than one entry per line.
// prettier-ignore
const SMALL_CAPS: Record<string, string> = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
  j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ꞯ', r: 'ʀ',
  s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', y: 'ʏ', z: 'ᴢ',
};

// prettier-ignore
const SUPERSCRIPT: Record<string, string> = {
  a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ', j: 'ʲ',
  k: 'ᵏ', l: 'ˡ', m: 'ᵐ', n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', q: 'ᑫ', r: 'ʳ', s: 'ˢ', t: 'ᵗ',
  u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ',
  A: 'ᴬ', B: 'ᴮ', D: 'ᴰ', E: 'ᴱ', G: 'ᴳ', H: 'ᴴ', I: 'ᴵ', J: 'ᴶ', K: 'ᴷ', L: 'ᴸ',
  M: 'ᴹ', N: 'ᴺ', O: 'ᴼ', P: 'ᴾ', R: 'ᴿ', T: 'ᵀ', U: 'ᵁ', V: 'ⱽ', W: 'ᵂ',
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
};

// prettier-ignore
const SUBSCRIPT: Record<string, string> = {
  a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ',
  p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ',
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
};

// prettier-ignore
const UPSIDE_DOWN: Record<string, string> = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ',
  k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ',
  u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z',
  A: '∀', B: 'ꓭ', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: '⅁', H: 'H', I: 'I', J: 'ſ',
  K: 'ꓘ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Ό', R: 'ꓤ', S: 'S', T: 'ꓕ',
  U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z',
  '0': '0', '1': 'Ɩ', '2': 'ᄅ', '3': 'Ɛ', '4': 'ㄣ', '5': 'ϛ', '6': '9', '7': 'ㄥ', '8': '8', '9': '6',
  '.': '˙', ',': "'", "'": ',', '"': '„', '?': '¿', '!': '¡', '(': ')', ')': '(',
  '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', _: '‾', '&': '⅋', ';': '؛',
};

const circled: CharMap = (ch) => {
  if (isUpper(ch)) return cp(0x24b6 + offset(ch, 'A'));
  if (isLower(ch)) return cp(0x24d0 + offset(ch, 'a'));
  if (ch === '0') return '⓪';
  if (isDigit(ch)) return cp(0x2460 + offset(ch, '1'));
  return undefined;
};

const circledNegative: CharMap = (ch) => {
  const upper = upperOne(ch);
  if (isUpper(upper)) return cp(0x1f150 + offset(upper, 'A'));
  if (ch === '0') return '⓿';
  if (isDigit(ch)) return cp(0x2776 + offset(ch, '1'));
  return undefined;
};

const squared =
  (start: number): CharMap =>
  (ch) => {
    const upper = upperOne(ch);
    return isUpper(upper) ? cp(start + offset(upper, 'A')) : undefined;
  };

const parenthesized: CharMap = (ch) => {
  const lower = ch.toLowerCase();
  if (isLower(lower)) return cp(0x249c + offset(lower, 'a'));
  if (isDigit(ch) && ch !== '0') return cp(0x2474 + offset(ch, '1'));
  return undefined;
};

const fullwidth: CharMap = (ch) => {
  if (ch === ' ') return '　';
  const code = ch.charCodeAt(0);
  return code >= 0x21 && code <= 0x7e ? cp(code + 0xfee0) : undefined;
};

/* ------------------------------------------------------------- styles */

const text = (map: CharMap) => (input: string) => mapText(input, map);

const ZALGO_MARKS = Array.from({ length: 0x36f - 0x300 + 1 }, (_, i) => cp(0x300 + i));

function zalgo(input: string): string {
  return graphemes(input)
    .map((ch) => {
      if (/\s/.test(ch)) return ch;
      const count = 2 + Math.floor(Math.random() * 4);
      let out = ch;
      for (let i = 0; i < count; i++) out += ZALGO_MARKS[Math.floor(Math.random() * ZALGO_MARKS.length)];
      return out;
    })
    .join('');
}

function upsideDown(input: string): string {
  return graphemes(input)
    .map((ch) => {
      const [base, ...marks] = [...ch.normalize('NFD')];
      const flipped = UPSIDE_DOWN[base!];
      return flipped === undefined ? ch : flipped + marks.join('');
    })
    .reverse()
    .join('');
}

export const FANCY_STYLES: FancyStyle[] = [
  // Classic
  { id: 'bold', group: 'classic', convert: text(mathAlphabet(0x1d400, 0x1d7ce)) },
  { id: 'italic', group: 'classic', convert: text(mathAlphabet(0x1d434, undefined, { h: 0x210e })) },
  { id: 'boldItalic', group: 'classic', convert: text(mathAlphabet(0x1d468)) },
  { id: 'sans', group: 'classic', convert: text(mathAlphabet(0x1d5a0, 0x1d7e2)) },
  { id: 'sansBold', group: 'classic', convert: text(mathAlphabet(0x1d5d4, 0x1d7ec)) },
  { id: 'sansItalic', group: 'classic', convert: text(mathAlphabet(0x1d608)) },
  { id: 'sansBoldItalic', group: 'classic', convert: text(mathAlphabet(0x1d63c)) },
  { id: 'monospace', group: 'classic', convert: text(mathAlphabet(0x1d670, 0x1d7f6)) },
  {
    id: 'doubleStruck',
    group: 'classic',
    convert: text(mathAlphabet(0x1d538, 0x1d7d8, { C: 0x2102, H: 0x210d, N: 0x2115, P: 0x2119, Q: 0x211a, R: 0x211d, Z: 0x2124 })),
  },
  // Script & Fraktur
  {
    id: 'script',
    group: 'script',
    convert: text(
      mathAlphabet(0x1d49c, undefined, {
        B: 0x212c,
        E: 0x2130,
        F: 0x2131,
        H: 0x210b,
        I: 0x2110,
        L: 0x2112,
        M: 0x2133,
        R: 0x211b,
        e: 0x212f,
        g: 0x210a,
        o: 0x2134,
      }),
    ),
  },
  { id: 'boldScript', group: 'script', convert: text(mathAlphabet(0x1d4d0)) },
  {
    id: 'fraktur',
    group: 'script',
    convert: text(mathAlphabet(0x1d504, undefined, { C: 0x212d, H: 0x210c, I: 0x2111, R: 0x211c, Z: 0x2128 })),
  },
  { id: 'boldFraktur', group: 'script', convert: text(mathAlphabet(0x1d56c)) },
  // Framed
  { id: 'circled', group: 'framed', convert: text(circled) },
  { id: 'circledNegative', group: 'framed', convert: text(circledNegative) },
  { id: 'squared', group: 'framed', convert: text(squared(0x1f130)) },
  { id: 'squaredNegative', group: 'framed', convert: text(squared(0x1f170)) },
  { id: 'parenthesized', group: 'framed', convert: text(parenthesized) },
  { id: 'fullwidth', group: 'framed', convert: text(fullwidth) },
  // Small
  { id: 'smallCaps', group: 'small', convert: text(fromTable(SMALL_CAPS, true)) },
  { id: 'superscript', group: 'small', convert: text(fromTable(SUPERSCRIPT, true)) },
  { id: 'subscript', group: 'small', convert: text(fromTable(SUBSCRIPT, true)) },
  // Effects
  { id: 'strikethrough', group: 'effects', convert: combine('̶') },
  { id: 'underline', group: 'effects', convert: combine('̲') },
  { id: 'doubleUnderline', group: 'effects', convert: combine('̳') },
  { id: 'overline', group: 'effects', convert: combine('̅') },
  { id: 'slashed', group: 'effects', convert: combine('̸') },
  { id: 'upsideDown', group: 'effects', convert: upsideDown },
  { id: 'spaced', group: 'effects', convert: (input) => graphemes(input).join(' ') },
  { id: 'zalgo', group: 'effects', convert: zalgo },
];

export type FancyStyleId = (typeof FANCY_STYLES)[number]['id'];
