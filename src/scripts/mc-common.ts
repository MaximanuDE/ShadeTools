/** Client helpers shared by the two Minecraft gradient tools. */
import type { BlendMode } from '../lib/color';
import { FORMATTING_KEYS, type Formatting, type OutputFormat } from '../lib/minecraft';
import { prefersReducedMotion } from './dom';

export interface McStrings {
  colorN: string;
  removeColor: string;
  characters: string;
  formatNotes: Record<OutputFormat, string>;
}

export function readControls(root: HTMLElement) {
  const text = root.querySelector<HTMLInputElement>('#mc-text')!.value;
  const mode = root.querySelector<HTMLInputElement>('[name="mc-mode"]:checked')!.value as BlendMode;
  const format = root.querySelector<HTMLSelectElement>('#mc-format')!.value as OutputFormat;
  const formatting = Object.fromEntries(
    FORMATTING_KEYS.map((key) => [key, root.querySelector<HTMLInputElement>(`[name="fmt-${key}"]`)!.checked]),
  ) as unknown as Formatting;
  return { text, mode, format, formatting };
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const randomGlyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]!;

/**
 * Renders colored characters into the dark preview stage. Obfuscated text
 * keeps cycling random glyphs, like in-game (skipped for reduced motion).
 */
export function createStage(stage: HTMLElement) {
  let spans: HTMLSpanElement[] = [];
  let chars: string[] = [];
  let obfuscate = false;
  let timer = 0;

  function scramble() {
    spans.forEach((span, i) => {
      if (!/\s/.test(chars[i]!)) span.textContent = randomGlyph();
    });
  }

  function tick() {
    if (obfuscate && !prefersReducedMotion()) scramble();
  }

  function setFormatting(formatting: Formatting) {
    stage.classList.toggle('fmt-bold', formatting.bold);
    stage.classList.toggle('fmt-italic', formatting.italic);
    stage.classList.toggle('fmt-underline', formatting.underline);
    stage.classList.toggle('fmt-strikethrough', formatting.strikethrough);
    obfuscate = formatting.obfuscate;
    clearInterval(timer);
    if (obfuscate && !prefersReducedMotion()) timer = window.setInterval(tick, 60);
  }

  /** Full re-render: new text and colors. */
  function render(nextChars: string[], colors: readonly (string | null)[]) {
    chars = nextChars;
    stage.toggleAttribute('data-empty', !chars.length);
    spans = chars.map((ch, i) => {
      const span = document.createElement('span');
      span.textContent = ch;
      span.style.color = colors[i] ?? '';
      return span;
    });
    stage.replaceChildren(...spans);
    tick();
  }

  /** Cheap update for animation frames: only recolor existing spans. */
  function recolor(colors: readonly (string | null)[]) {
    spans.forEach((span, i) => (span.style.color = colors[i] ?? ''));
  }

  return { render, recolor, setFormatting };
}
