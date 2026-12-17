/**
 * Edge language detection for the homepage.
 *
 * Only "/" runs through this Worker (`run_worker_first` in wrangler.jsonc);
 * every other request is served straight from the static assets. A visitor
 * whose browser prefers German is redirected to /de/ unless they picked a
 * language before (`lang` cookie, set by the language switch) or arrived
 * from another page of this site (a deliberate click on "EN").
 */

export type Lang = 'en' | 'de';

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

const SUPPORTED: readonly Lang[] = ['en', 'de'];

/** Picks the supported language with the highest q-value from an Accept-Language header. */
export function pickLanguage(header: string | null): Lang {
  if (!header) return 'en';
  const ranked = header
    .split(',')
    .map((part, index) => {
      const [tag = '', ...params] = part.trim().toLowerCase().split(';');
      const q = Number(
        params
          .find((p) => p.trim().startsWith('q='))
          ?.trim()
          .slice(2) ?? 1,
      );
      return { lang: tag.split('-')[0] as Lang, q: Number.isFinite(q) ? q : 0, index };
    })
    .filter((entry) => entry.q > 0 && SUPPORTED.includes(entry.lang))
    .sort((a, b) => b.q - a.q || a.index - b.index);
  return ranked[0]?.lang ?? 'en';
}

export function preferredLanguage(request: Request): Lang {
  const cookie = /(?:^|;\s*)lang=(en|de)(?:;|$)/.exec(request.headers.get('Cookie') ?? '')?.[1] as Lang | undefined;
  if (cookie) return cookie;

  const referer = request.headers.get('Referer');
  if (referer && URL.canParse(referer) && new URL(referer).origin === new URL(request.url).origin) return 'en';

  return pickLanguage(request.headers.get('Accept-Language'));
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (preferredLanguage(request) === 'de') {
        return new Response(null, {
          status: 302,
          headers: {
            Location: `/de/${url.search}`,
            Vary: 'Accept-Language, Cookie, Referer',
            'Cache-Control': 'private, no-store',
          },
        });
      }
      const asset = await env.ASSETS.fetch(request);
      const response = new Response(asset.body, asset);
      // The same URL answers differently per visitor: keep shared caches honest.
      response.headers.set('Vary', 'Accept-Language, Cookie, Referer');
      return response;
    }

    return env.ASSETS.fetch(request);
  },
};
