# ShadeTools

Small, focused browser tools that run entirely on the client — no accounts, no servers, no data leaving the browser.
Live at **https://shadetools.maximanu.de** (English) and **/de/** (German).

Tools are listed only in the header’s **Tools** menu and on the overview page **`/tools/`**.

| Tool                                                       | Path                                      |
| ---------------------------------------------------------- | ----------------------------------------- |
| Password Generator                                         | `/password-generator/`                    |
| Fancy Text Generator (30 Unicode styles, incl. small caps) | `/fancy-text-generator/`                  |
| Hash & UUID Generator (MD5, SHA-1/256/384/512, UUID v4/v7) | `/hash-uuid-generator/`                   |
| Minecraft Gradient Generator                               | `/minecraft-gradient-generator/`          |
| Minecraft Animated Gradient Generator (TAB)                | `/minecraft-animated-gradient-generator/` |

## Stack

- **Astro 7** (static output) · **Vite 8** · **TypeScript 7** · **Tailwind CSS 4**
- **Google Fonts** via Astro’s Fonts API — Bricolage Grotesque, Geist, Geist Mono — downloaded at build time and self-hosted (no request to Google from visitors).
- Icons from `@lucide/astro`, inlined at build time.
- No UI framework: every tool is a small vanilla-TS module (`<script>` in its component).

Modern platform features in use: native cross-document View Transitions, Popover API + CSS Anchor Positioning (tools menu), `light-dark()` colors, `@starting-style`, `field-sizing`, Astro’s CSP hashing (`security.csp`), prefetch on hover.

## Commands

```sh
npm install
npm run dev       # dev server on http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve dist/ (needed to test the CSP, which is off in dev)
npm run check     # type-check .ts and .astro files (tsc 7 + @astrojs/ts-content-mapper)
npm run deploy    # build + wrangler deploy
```

## Structure

```
src/
├── i18n/           en.ts / de.ts dictionaries + path helpers (English at /, German at /de/)
├── data/           tools.ts (registry: id, category, icon, swatch)
├── lib/            pure logic: password, fancy (Unicode styles), hash (MD5/SHA/UUID), color (RGB/HSL/OKLab), minecraft
├── scripts/        browser glue: theme toggle, copy buttons, language cookie, install button, color-stop editor, preview stage
├── components/     Header, Footer, HomePage, NotFound, ui/*, mc/* (shared Minecraft controls), tools/*
├── layouts/        Base (head, SEO, hreflang, fonts) and ToolLayout (tool page header)
├── pages/[...lang]/ one file per page, rendered for both languages via getStaticPaths
├── assets/logo.png og:image and app icons (192/512/180 px via getImage())
├── pages/[...lang]/manifest.webmanifest.ts  web app manifest per language: icons, shortcuts, launch handler (installable PWA, no service worker / offline by design)
└── styles/global.css  design tokens, component classes, view/scroll-driven animations
worker/index.ts     edge language detection for "/" (Accept-Language → /de/)
```

**Adding a tool:** add its id to `src/data/tools.ts`, its strings to both dictionaries (`tools.<id>` + any tool strings), a component in `src/components/tools/`, and a page in `src/pages/[...lang]/<id>.astro`.

## Theme

Follows the OS (`prefers-color-scheme`) by default. The header button flips light/dark and stores the override in `localStorage`; an override that equals the current system setting is removed again, so the page returns to following the system.

## Deploying to Cloudflare

Deployed as a **Worker with static assets** (`wrangler.jsonc` points at `dist/`). The Worker script (`worker/index.ts`) runs only for `/`: browsers preferring German are sent to `/de/` with a 302, unless the `lang` cookie (set by the language switch) or a same-site referer says otherwise. Every other path is served straight from the assets.
With Workers Builds (Git integration): build command `npm run build` (includes the type-check, so keep devDependencies installed: do not set `NODE_ENV=production`), deploy command `npx wrangler deploy`, no `NODE_VERSION` needed: `.node-version` (`26`) makes Cloudflare use the newest Node 26.x, and `packageManager` in `package.json` sets npm. Dependabot (`.github/dependabot.yml`) opens weekly PRs for newer packages; the CI workflow type-checks and builds each one. The Worker name in the dashboard must match `name` in `wrangler.jsonc` (`shadetools`).
From the CLI: `npm run deploy`.

`not_found_handling: "404-page"` serves the nearest `404.html`, so `/de/…` gets the German one (moved to `/de/404.html` after the build, see `localized404` in `astro.config.mjs`). `public/_redirects` sends the old `/small-caps-generator/` URLs to the fancy text generator (301). `public/_headers` adds security headers and long-lived caching for hashed assets.

## Notes

- **Passwords** use `crypto.getRandomValues` with rejection sampling. The entropy estimate counts only random choices. History lives in memory only and is gone on reload.
- **Minecraft output** is byte-for-byte identical to the previous implementation (verified across all formats, blend modes, styles and band sizes). Color math was originally ported from birdflop/web.
