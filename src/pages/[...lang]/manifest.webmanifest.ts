/**
 * Web app manifest per language (/manifest.webmanifest, /de/manifest.webmanifest):
 * makes ShadeTools installable as an app. No service worker, so no offline mode.
 */
import type { APIRoute } from 'astro';
import { languages, langStaticPaths, localizePath, t, type Lang } from '../../i18n';
import { tools, toolPath } from '../../data/tools';
import { appIcons } from '../../data/app-icons';

export const getStaticPaths = langStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const lang = props.lang as Lang;
  const d = t(lang);
  const { icon192, icon512 } = await appIcons();

  const manifest = {
    // Same id in both languages: installing from /de/ or / is the same app.
    id: '/',
    name: d.meta.siteName,
    short_name: d.meta.siteName,
    description: d.meta.homeDescription,
    lang: languages[lang].htmlLang,
    dir: 'ltr',
    start_url: localizePath(lang, '/'),
    scope: '/',
    display: 'standalone',
    background_color: '#0b0b0d',
    theme_color: '#0b0b0d',
    categories: ['utilities', 'productivity'],
    icons: [
      { src: icon192, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: icon512, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: icon512, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    // Long-press / right-click the installed app icon to jump straight to a tool.
    shortcuts: tools.map((tool) => ({
      name: d.tools[tool.id].name,
      description: d.tools[tool.id].short,
      url: localizePath(lang, toolPath(tool.id)),
      icons: [{ src: icon192, sizes: '192x192', type: 'image/png' }],
    })),
  };

  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { 'Content-Type': 'application/manifest+json; charset=utf-8' },
  });
};
