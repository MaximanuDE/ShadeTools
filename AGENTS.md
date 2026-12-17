## Project notes

- Static Astro 7 site on Cloudflare; English at `/`, German at `/de/`. Every user-facing string lives in `src/i18n/en.ts` and `src/i18n/de.ts` — keep both in sync (`de` is typed as `typeof en`).
- Strict CSP is enabled (`security.csp`): never put `style="…"` attributes or inline event handlers in markup. Set styles from scripts via `element.style` (CSSOM is allowed) or use classes.
- Tool logic belongs in `src/lib/*.ts` (pure, testable); DOM wiring in the component's `<script>`.
- Scroll-driven animations: write `animation-name` / `-timing-function` / `-fill-mode` / `-timeline` as longhands. The CSS minifier merges an `animation` shorthand plus `animation-timeline` into one declaration Chrome rejects.
- Deployed as a Cloudflare Worker with static assets; `worker/index.ts` only handles `/` (language redirect). `og:image` is `src/assets/logo.png`, resized by `getImage()` in `Base.astro` (SVG sources are not rasterized in Astro 7).
- Formatting: Prettier (`npm run format`); CI fails on `npm run format:check`. Large lookup tables use `// prettier-ignore`.
- `npm run check` type-checks `.ts` files with TypeScript 7; `npm run build` must pass before deploying.

## Development

Start the dev server in background mode: `astro dev --background` (manage with `astro dev stop|status|logs`). Test the CSP with `npm run build && npm run preview`.

Docs: https://docs.astro.build
