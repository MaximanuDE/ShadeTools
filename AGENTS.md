Structure, commands and deployment: see `README.md`.

- Fix causes, not symptoms: change the shared rule or helper (or use a native HTML/CSS feature) instead of adding overrides, extra parameters or one-off helpers. Delete what becomes unused.
- Every user-facing string goes into both `src/i18n/en.ts` and `src/i18n/de.ts`.
- Strict CSP: no `style="…"` attributes or inline event handlers in markup. Use classes, or `element.style` from scripts.
- Tool logic goes into `src/lib/*.ts` (pure), DOM wiring into the component's `<script>`.
- Before committing: `npm run format` and `npm run build` (includes the type-check).
