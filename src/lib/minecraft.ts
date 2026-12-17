/**
 * Minecraft text output formats + TAB-plugin animation frames.
 * Animation logic originally ported from birdflop/web's AnimTABUtils.
 */
import { createGradient, sampleGradient, type BlendMode } from './color';

export type OutputFormat = 'minimessage' | 'shorthex' | 'section' | 'amp' | 'ampflat' | 'json' | 'bbcode';
export const OUTPUT_FORMATS: OutputFormat[] = ['minimessage', 'shorthex', 'section', 'amp', 'ampflat', 'json', 'bbcode'];

export interface Formatting {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikethrough: boolean;
  obfuscate: boolean;
}
export type FormattingKey = keyof Formatting;
export const FORMATTING_KEYS: FormattingKey[] = ['bold', 'italic', 'underline', 'strikethrough', 'obfuscate'];

/** Per-character color, or null for characters that carry no visible color. */
type Colors = readonly (string | null)[];

const isBlank = (ch: string) => /^\s+$/.test(ch);
const bare = (hex: string) => hex.replace('#', '').toUpperCase();

/* ------------------------------------------------- per-character formats */

/**
 * Emits colorToken + format codes before every visible character. A color
 * code resets bold/italic/… in legacy text, so the format codes are
 * repeated after each color instead of once at the start.
 */
function colorCodeOutput(chars: string[], colors: Colors, fmt: Formatting, prefix: string, token: (hex: string) => string) {
  const codes = [
    fmt.bold && 'l',
    fmt.italic && 'o',
    fmt.underline && 'n',
    fmt.strikethrough && 'm',
    fmt.obfuscate && 'k',
  ]
    .filter(Boolean)
    .map((c) => prefix + c)
    .join('');

  return chars
    .map((ch, i) => {
      const color = colors[i];
      if (isBlank(ch) || !color) return ch;
      return token(bare(color)) + codes + ch;
    })
    .join('');
}

/** §x§R§R§G§G§B§B / &x&R&R&G&G&B&B — Java Edition 1.16+. */
const legacy = (chars: string[], colors: Colors, fmt: Formatting, prefix: '§' | '&') =>
  colorCodeOutput(chars, colors, fmt, prefix, (hex) => prefix + 'x' + [...hex].map((d) => prefix + d).join(''));

const flatHex = (chars: string[], colors: Colors, fmt: Formatting) =>
  colorCodeOutput(chars, colors, fmt, '&', (hex) => `&#${hex}`);

const shortHexTag = (chars: string[], colors: Colors, fmt: Formatting) =>
  colorCodeOutput(chars, colors, fmt, '&', (hex) => `<#${hex}>`);

function bbcode(chars: string[], colors: Colors, fmt: Formatting): string {
  let out = chars
    .map((ch, i) => {
      const color = colors[i];
      return isBlank(ch) || !color ? ch : `[COLOR=#${bare(color)}]${ch}[/COLOR]`;
    })
    .join('');
  // BBCode has no obfuscated-text equivalent.
  if (fmt.underline) out = `[UNDERLINE]${out}[/UNDERLINE]`;
  if (fmt.strikethrough) out = `[STRIKETHROUGH]${out}[/STRIKETHROUGH]`;
  if (fmt.italic) out = `[ITALIC]${out}[/ITALIC]`;
  if (fmt.bold) out = `[BOLD]${out}[/BOLD]`;
  return out;
}

function jsonComponent(chars: string[], colors: Colors, fmt: Formatting) {
  const extra = chars.map((ch, i) => {
    const part: Record<string, string | boolean> = { text: ch };
    const color = colors[i];
    if (!isBlank(ch) && color) part.color = color;
    if (fmt.bold) part.bold = true;
    if (fmt.italic) part.italic = true;
    if (fmt.underline) part.underlined = true;
    if (fmt.strikethrough) part.strikethrough = true;
    if (fmt.obfuscate) part.obfuscated = true;
    return part;
  });
  return { text: '', extra };
}

/* --------------------------------------------------------- MiniMessage */

const MM_TAGS: [FormattingKey, string][] = [
  ['obfuscate', 'obf'],
  ['strikethrough', 'st'],
  ['underline', 'u'],
  ['italic', 'i'],
  ['bold', 'b'],
];

function wrapMiniMessage(inner: string, fmt: Formatting): string {
  return MM_TAGS.reduce((out, [key, tag]) => (fmt[key] ? `<${tag}>${out}</${tag}>` : out), inner);
}

const gradientTag = (stops: readonly string[], text: string) => `<gradient:${stops.join(':')}>${text}</gradient>`;
const colorTag = (hex: string, text: string) => `<color:${hex}>${text}</color>`;

/* ------------------------------------------------------ static gradient */

export interface GradientInput {
  text: string;
  stops: string[];
  mode: BlendMode;
  formatting: Formatting;
}

/** Per-character preview colors for a static gradient. */
export function gradientColors({ text, stops, mode }: Pick<GradientInput, 'text' | 'stops' | 'mode'>): string[] {
  return sampleGradient(Array.from(text).length, stops, mode);
}

/**
 * MiniMessage is one compact <gradient> tag built from the original stops.
 * Adventure always blends between stops in RGB, so HSL/OKLab is a close
 * approximation in-game; every other format emits exact per-char colors.
 */
export function buildGradientOutput(format: OutputFormat, input: GradientInput, compactJson = false): string {
  const { text, stops, formatting } = input;
  if (!text) return '';
  if (format === 'minimessage') {
    const tagStops = stops.length === 1 ? [stops[0]!, stops[0]!] : stops;
    return wrapMiniMessage(gradientTag(tagStops, text), formatting);
  }
  return perCharOutput(format, Array.from(text), gradientColors(input), formatting, compactJson);
}

function perCharOutput(format: OutputFormat, chars: string[], colors: Colors, fmt: Formatting, compactJson: boolean): string {
  switch (format) {
    case 'shorthex':
      return shortHexTag(chars, colors, fmt);
    case 'ampflat':
      return flatHex(chars, colors, fmt);
    case 'bbcode':
      return bbcode(chars, colors, fmt);
    case 'json':
      return JSON.stringify(jsonComponent(chars, colors, fmt), null, compactJson ? undefined : 2);
    case 'section':
      return legacy(chars, colors, fmt, '§');
    default:
      return legacy(chars, colors, fmt, '&');
  }
}

/* ----------------------------------------------------------- animation */

export const ANIMATION_STYLES = {
  LEFT_TO_RIGHT: 1,
  RIGHT_TO_LEFT: 2,
  BOUNCING: 3,
  FULL_TEXT_CYCLE: 4,
} as const;
export type AnimationStyle = (typeof ANIMATION_STYLES)[keyof typeof ANIMATION_STYLES];

/**
 * Reflects an ever-growing step back into [0, steps] via a triangle wave,
 * so the scan reverses smoothly at the ends instead of jumping.
 */
export function easedStep(step: number, steps: number): number {
  if (steps < 1) return 0;
  return Math.round(Math.abs(((2 * Math.asin(Math.sin(step * (Math.PI / (2 * steps))))) / Math.PI) * steps));
}

/** Groups characters into bands that share one color per frame. */
function segment(chars: string[], band: number): string[][] {
  if (band <= 1) return chars.map((ch) => [ch]);
  const out: string[][] = [];
  for (let i = 0; i < chars.length; i += band) out.push(chars.slice(i, i + band));
  return out;
}

export interface AnimationInput extends GradientInput {
  band: number;
  style: AnimationStyle;
}

export interface Animation {
  chars: string[];
  /** Per-character colors for every frame. */
  frames: (string | null)[][];
  /** The generation index each output frame came from (needed for MiniMessage stops). */
  steps: number[];
  totalSteps: number;
}

export function buildAnimation({ text, stops, mode, band, style }: AnimationInput): Animation {
  const chars = Array.from(text);
  const segments = segment(chars, band);
  const count = segments.length;
  const at = createGradient(stops, mode);
  const totalSteps = Math.max(count - 1, 1);
  const loops = Math.max(1, style === ANIMATION_STYLES.BOUNCING ? count : count * 2 - 2);

  let frames: (string | null)[][] = [];
  let steps: number[] = [];

  for (let n = 0; n < loops; n++) {
    steps.push(n);
    let segmentColors: (string | null)[];
    if (style === ANIMATION_STYLES.FULL_TEXT_CYCLE) {
      const solid = at(easedStep(n, totalSteps) / totalSteps);
      segmentColors = segments.map(() => solid);
    } else {
      segmentColors = segments.map((seg, i) =>
        isBlank(seg.join('')) ? null : at(easedStep(n + i, totalSteps) / totalSteps),
      );
    }
    frames.push(segments.flatMap((seg, i) => seg.map(() => segmentColors[i] ?? null)));
  }

  if (style === ANIMATION_STYLES.LEFT_TO_RIGHT) {
    frames.reverse();
    steps.reverse();
  } else if (style === ANIMATION_STYLES.BOUNCING) {
    frames = [...frames].reverse().concat(frames);
    steps = [...steps].reverse().concat(steps);
  }

  return { chars, frames, steps, totalSteps };
}

/**
 * One shifted copy of every original stop for frame `n`, so Adventure's
 * own <gradient> tag renders the scan without a color per character.
 */
function shiftedStops(n: number, stops: readonly string[], mode: BlendMode, totalSteps: number): string[] {
  const at = createGradient(stops, mode);
  const out = stops.map((_, i) => {
    const offset = totalSteps <= 0 ? 0 : (n + i * (totalSteps / stops.length)) % totalSteps;
    return at(totalSteps <= 0 ? 0 : easedStep(offset, totalSteps) / totalSteps);
  });
  if (out.length < 2) out.push(out[0]!);
  return out;
}

export function buildFrameLines(format: OutputFormat, input: AnimationInput, animation: Animation): string[] {
  const { text, stops, mode, formatting, style } = input;
  return animation.frames.map((colors, index) => {
    if (format === 'minimessage') {
      const inner =
        style === ANIMATION_STYLES.FULL_TEXT_CYCLE
          ? colorTag(colors.find(Boolean) ?? stops[0]!, text)
          : gradientTag(shiftedStops(animation.steps[index]!, stops, mode, animation.totalSteps), text);
      return wrapMiniMessage(inner, formatting);
    }
    // Compact JSON: a pretty-printed component would break the YAML list.
    return perCharOutput(format, animation.chars, colors, formatting, true);
  });
}

/** TAB plugin animations.yml entry. */
export function tabYaml(name: string, interval: number, lines: string[]): string {
  const texts = lines.map((line) => `  - "${line.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`);
  return `${name || 'gradient'}:\n  change-interval: ${interval}\n  texts:\n${texts.join('\n')}`;
}
