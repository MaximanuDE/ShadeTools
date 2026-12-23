/**
 * Color math for multi-stop gradients in RGB, HSL and OKLab.
 * Originally ported from birdflop/web's @birdflop/rgbirdflop package,
 * reduced to plain functions.
 */

export type Vec3 = [number, number, number];
export type BlendMode = 'rgb' | 'hsl' | 'oklab';

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function normalizeHex(input: string): string | null {
  let hex = input.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(hex)) hex = [...hex].map((c) => c + c).join('');
  return /^[0-9a-f]{6}$/i.test(hex) ? `#${hex.toLowerCase()}` : null;
}

export function hexToRgb(hex: string): Vec3 {
  const clean = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16)) as Vec3;
}

export function rgbToHex([r, g, b]: Vec3): string {
  return `#${[r, g, b]
    .map((n) =>
      Math.round(clamp(n, 0, 255))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/* ---------------------------------------------------------------- HSL */
function rgbToHsl([r8, g8, b8]: Vec3): Vec3 {
  const r = r8 / 255,
    g = g8 / 255,
    b = b8 / 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b),
    delta = max - min;
  let h = 0,
    s = 0;
  const l = (max + min) / 2;
  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    if (max === r) h = ((g - b) / delta + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / delta + 2) / 6;
    else h = ((r - g) / delta + 4) / 6;
  }
  return [h * 360, s * 100, l * 100];
}

function hslToRgb([h360, s100, l100]: Vec3): Vec3 {
  const h = h360 / 360,
    s = s100 / 100,
    l = l100 / 100;
  if (s === 0) return [l * 255, l * 255, l * 255];
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hue2rgb(p, q, h + 1 / 3) * 255, hue2rgb(p, q, h) * 255, hue2rgb(p, q, h - 1 / 3) * 255];
}

/** Hue takes the shorter way around the color wheel, so blends stay vivid. */
function interpolateHsl(a: Vec3, b: Vec3, t: number): Vec3 {
  // Greys have no hue of their own (it's stored as 0 = red) — borrow the other color's.
  const from = a[1] === 0 ? b[0] : a[0];
  const to = b[1] === 0 ? from : b[0];
  let diff = to - from;
  if (diff > 180) diff -= 360;
  else if (diff < -180) diff += 360;
  const h = (from + diff * t + 360) % 360;
  return [h, lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

/* -------------------------------------------------------------- OKLab */
// Björn Ottosson, https://bottosson.github.io/posts/oklab/
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

function rgbToOklab([r8, g8, b8]: Vec3): Vec3 {
  const r = toLinear(r8 / 255),
    g = toLinear(g8 / 255),
    b = toLinear(b8 / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToRgb([L, A, B]: Vec3): Vec3 {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  return [r, g, b].map((c) => clamp(toGamma(c) * 255, 0, 255)) as Vec3;
}

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

interface Space {
  to: (rgb: Vec3) => Vec3;
  from: (c: Vec3) => Vec3;
  mix: (a: Vec3, b: Vec3, t: number) => Vec3;
}

const SPACES: Record<BlendMode, Space> = {
  rgb: { to: (c) => c, from: (c) => c, mix: lerp3 },
  hsl: { to: rgbToHsl, from: hslToRgb, mix: interpolateHsl },
  oklab: { to: rgbToOklab, from: oklabToRgb, mix: lerp3 },
};

/** A gradient sampler with stops pre-converted into the chosen color space. */
export function createGradient(hexStops: readonly string[], mode: BlendMode) {
  const space = SPACES[mode] ?? SPACES.rgb;
  const stops = hexStops.map((hex) => space.to(hexToRgb(hex)));

  /** Color at normalized position t ∈ [0, 1]. */
  return function at(t: number): string {
    const segments = stops.length - 1;
    if (segments <= 0) return rgbToHex(space.from(stops[0]!));
    const pos = clamp(t, 0, 1) * segments;
    const index = Math.min(Math.floor(pos), segments - 1);
    return rgbToHex(space.from(space.mix(stops[index]!, stops[index + 1]!, pos - index)));
  };
}

/** `length` evenly spaced samples along the gradient. */
export function sampleGradient(length: number, hexStops: readonly string[], mode: BlendMode): string[] {
  if (hexStops.length === 1) return Array.from({ length }, () => hexStops[0]!);
  const at = createGradient(hexStops, mode);
  return Array.from({ length }, (_, i) => at(length === 1 ? 0 : i / (length - 1)));
}

/** Random, reasonably saturated color. Cosmetic only — Math.random is fine here. */
export function randomHex(): string {
  return rgbToHex(hslToRgb([Math.random() * 360, 65 + Math.random() * 30, 45 + Math.random() * 20]));
}
