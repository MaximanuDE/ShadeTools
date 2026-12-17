## Project notes

- Static Astro 7 site for Cloudflare Pages; English at `/`, German at `/de/`. Every user-facing string lives in `src/i18n/en.ts` and `src/i18n/de.ts` — keep both in sync (`de` is typed as `typeof en`).
- Strict CSP is enabled (`security.csp`): never put `style="…"` attributes or inline event handlers in markup. Set styles from scripts via `element.style` (CSSOM is allowed) or use classes.
- Tool logic belongs in `src/lib/*.ts` (pure, testable); DOM wiring in the component's `<script>`.
- `npm run check` type-checks `.ts` files with TypeScript 7; `npm run build` must pass before deploying.

## Development

Start the dev server in background mode: `astro dev --background` (manage with `astro dev stop|status|logs`). Test the CSP with `npm run build && npm run preview`.

Docs: https://docs.astro.build
