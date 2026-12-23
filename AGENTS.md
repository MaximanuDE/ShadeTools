## Project notes

- Static Astro 7 site on Cloudflare; English at `/`, German at `/de/`. Every user-facing string lives in `src/i18n/en.ts` and `src/i18n/de.ts` — keep both in sync (`de` is typed as `typeof en`).
- Strict CSP is enabled (`security.csp`): never put `style="…"` attributes or inline event handlers in markup. Set styles from scripts via `element.style` (CSSOM is allowed) or use classes.
- Tool logic belongs in `src/lib/*.ts` (pure, testable); DOM wiring in the component's `<script>`.
- Scroll-driven animations: write `animation-name` / `-timing-function` / `-fill-mode` / `-timeline` as longhands. The CSS minifier merges an `animation` shorthand plus `animation-timeline` into one declaration Chrome rejects.
- Deployed as a Cloudflare Worker with static assets; `worker/index.ts` only handles `/` (language redirect). `og:image` is `src/assets/logo.png`, resized by `getImage()` in `Base.astro` (SVG sources are not rasterized in Astro 7).
- Fix causes, not symptoms: change the shared rule/helper (or use a native HTML/CSS feature) instead of adding per-component overrides, extra parameters or one-off helpers, and delete what becomes unused. Example: `.grid` defaults to `minmax(0, 1fr)` in `global.css`, so content can never make a card wider than the page.
- Formatting: Prettier (`npm run format`); CI fails on `npm run format:check`. Large lookup tables use `// prettier-ignore`. `prettier-plugin-tailwindcss` is pinned to an insiders build because 0.8.x skips `.astro` files with prettier-plugin-astro 1.x (excluded from Dependabot).
- `npm run check` = `astro sync && tsc --noEmit --runExternalCode`: TypeScript 7 checks `.ts` **and** `.astro` files via `@astrojs/ts-content-mapper` (`astro check` does not support TS 7). `npm run build` runs it first, so builds need devDependencies — never set `NODE_ENV=production` on Cloudflare.

## Development

Start the dev server in background mode: `astro dev --background` (manage with `astro dev stop|status|logs`). Test the CSP with `npm run build && npm run preview`.

Docs: https://docs.astro.build
