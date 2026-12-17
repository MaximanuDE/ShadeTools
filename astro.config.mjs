// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { rename, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

/**
 * Cloudflare Pages serves the nearest `404.html` up the path, so the German
 * one has to live at `/de/404.html` (Astro emits `/de/404/index.html`).
 * @type {() => import('astro').AstroIntegration}
 */
const localized404 = () => ({
  name: 'localized-404',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const de = new URL('de/', dir);
      await rename(fileURLToPath(new URL('404/index.html', de)), fileURLToPath(new URL('404.html', de)));
      await rm(fileURLToPath(new URL('404/', de)), { recursive: true });
    },
  },
});

// https://astro.build/config
export default defineConfig({
  site: 'https://shadetools.maximanu.de',
  // Fully static output — Cloudflare Pages serves the `dist/` folder as-is,
  // no adapter or Worker needed since every tool runs in the browser.
  output: 'static',
  // 'ignore' so /de/foo and /de/foo/ both reach the real 404 page (Cloudflare Pages
  // adds the slash to directory URLs itself; canonical links still use it).
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
  },

  i18n: {
    locales: ['en', 'de'],
    defaultLocale: 'en',
    routing: {
      // English keeps the old URLs (/password-generator/ …), German lives under /de/.
      prefixDefaultLocale: false,
    },
  },

  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },

  // Self-hosted Google Fonts via Astro's Fonts API: downloaded at build time,
  // served from our own domain, with metric-matched fallbacks (no layout shift,
  // no request to Google from the visitor's browser).
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Bricolage Grotesque',
      cssVariable: '--font-bricolage',
      weights: ['400 800'],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['ui-sans-serif', 'system-ui', 'sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Geist',
      cssVariable: '--font-geist',
      weights: ['300 700'],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['ui-sans-serif', 'system-ui', 'sans-serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Geist Mono',
      cssVariable: '--font-geist-mono',
      weights: ['400 700'],
      styles: ['normal'],
      subsets: ['latin', 'latin-ext'],
      fallbacks: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
    },
  ],

  security: {
    // Astro hashes every script/style it emits into a CSP <meta> tag.
    csp: true,
  },

  markdown: {
    // No Markdown content here; also keeps Shiki's inline styles out of the CSP.
    syntaxHighlight: false,
  },

  integrations: [
    localized404(),
    sitemap({
      i18n: {
        defaultLocale: 'en',
        locales: { en: 'en', de: 'de' },
      },
      filter: (page) => !/\/404\/?$/.test(page),
    }),
  ],

  vite: {
    plugins: [tailwindcss()],
  },
});
