/**
 * The editable list of gradient color stops shared by both Minecraft tools:
 * native color picker + hex field per stop, add / remove / reverse / shuffle,
 * and one-click presets.
 */
import { normalizeHex, randomHex } from '../lib/color';

export const PRESETS: { name: string; colors: string[] }[] = [
  { name: 'Ember', colors: ['#ff6a3d', '#ffb347'] },
  { name: 'Ocean', colors: ['#00c6ff', '#0062ff'] },
  { name: 'Aurora', colors: ['#00f5a0', '#00d9f5', '#7b2ff7'] },
  { name: 'Candy', colors: ['#ff6ec4', '#7873f5'] },
  { name: 'Sunset', colors: ['#ff5f6d', '#ffc371'] },
  { name: 'Toxic', colors: ['#a8ff78', '#78ffd6'] },
  { name: 'Rainbow', colors: ['#ff4040', '#ffa340', '#fff04a', '#4dff6b', '#40c8ff', '#9b5cff'] },
  { name: 'Mono', colors: ['#ffffff', '#5a5a5a'] },
];

export const DEFAULT_STOPS = ['#ff6a3d', '#c06bff', '#3fa9f5'];
const MIN_STOPS = 2;
const MAX_STOPS = 10;

interface Strings {
  colorN: string;
  removeColor: string;
}

export function createColorStops(root: HTMLElement, strings: Strings, onChange: (colors: string[]) => void) {
  const list = root.querySelector<HTMLOListElement>('[data-stops-list]')!;
  const add = root.querySelector<HTMLButtonElement>('[data-stops-add]')!;
  const presetBar = root.querySelector<HTMLElement>('[data-stops-presets]')!;
  let colors = [...DEFAULT_STOPS];

  const emit = () => onChange([...colors]);

  function row(hex: string, index: number): HTMLLIElement {
    const item = document.createElement('li');
    item.className = 'flex items-center gap-2 rounded-xl border border-line bg-surface-2/60 p-1.5 pr-2';

    const picker = document.createElement('input');
    picker.type = 'color';
    picker.value = hex;
    picker.className = 'swatch';
    picker.setAttribute('aria-label', strings.colorN.replace('{n}', String(index + 1)));

    const field = document.createElement('input');
    field.type = 'text';
    field.value = hex.toUpperCase();
    field.maxLength = 7;
    field.spellcheck = false;
    field.autocomplete = 'off';
    field.className = 'w-full min-w-0 flex-1 bg-transparent font-mono text-sm uppercase outline-none aria-[invalid=true]:text-bad';
    field.setAttribute('aria-label', `${strings.colorN.replace('{n}', String(index + 1))} (hex)`);

    picker.addEventListener('input', () => {
      colors[index] = picker.value;
      field.value = picker.value.toUpperCase();
      field.removeAttribute('aria-invalid');
      emit();
    });
    field.addEventListener('input', () => {
      const hex = normalizeHex(field.value);
      if (!hex) {
        field.setAttribute('aria-invalid', 'true');
        return;
      }
      field.removeAttribute('aria-invalid');
      colors[index] = hex;
      picker.value = hex;
      emit();
    });
    field.addEventListener('blur', () => {
      field.value = colors[index]!.toUpperCase();
      field.removeAttribute('aria-invalid');
    });

    item.append(picker, field);

    if (colors.length > MIN_STOPS) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg text-muted hover:bg-surface-3 hover:text-bad';
      remove.setAttribute('aria-label', strings.removeColor.replace('{n}', String(index + 1)));
      remove.innerHTML =
        '<svg viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
      remove.addEventListener('click', () => {
        colors.splice(index, 1);
        render();
        emit();
        // The clicked button is gone — keep keyboard focus in the list.
        list.children[Math.min(index, colors.length - 1)]?.querySelector<HTMLInputElement>('input[type="text"]')?.focus();
      });
      item.append(remove);
    }
    return item;
  }

  function render() {
    list.replaceChildren(...colors.map(row));
    add.disabled = colors.length >= MAX_STOPS;
  }

  function set(next: string[]) {
    colors = next.slice(0, MAX_STOPS);
    render();
    emit();
  }

  add.addEventListener('click', () => {
    if (colors.length < MAX_STOPS) set([...colors, randomHex()]);
    list.lastElementChild?.querySelector<HTMLInputElement>('input[type="text"]')?.focus();
  });
  root.querySelector('[data-stops-reverse]')?.addEventListener('click', () => set([...colors].reverse()));
  root.querySelector('[data-stops-shuffle]')?.addEventListener('click', () => set(colors.map(() => randomHex())));

  presetBar.replaceChildren(
    ...PRESETS.map((preset) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.title = preset.name;
      button.setAttribute('aria-label', preset.name);
      button.className =
        'h-7 w-11 cursor-pointer rounded-lg border border-line-strong transition-transform hover:-translate-y-0.5 hover:scale-105';
      button.style.backgroundImage = `linear-gradient(90deg, ${preset.colors.join(', ')})`;
      button.addEventListener('click', () => set([...preset.colors]));
      return button;
    }),
  );

  render();
  return { get: () => [...colors] };
}
