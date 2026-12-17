import { tools, type ToolId } from './tools';
import type { Lang } from '../i18n';

/** Pages that get their own Open Graph image: home, the tools overview and every tool. */
export type OgPage = 'home' | 'tools' | ToolId;

export const ogPages: OgPage[] = ['home', 'tools', ...tools.map((tool) => tool.id)];

/** Maps a language-neutral page path ("/", "/tools/", "/password-generator/") to its OG page. */
export function ogPageFor(path: string): OgPage {
  const slug = path.replace(/^\/|\/$/g, '');
  if (!slug) return 'home';
  return (ogPages as string[]).includes(slug) ? (slug as OgPage) : 'home';
}

export const ogImagePath = (lang: Lang, path: string) => `/og/${lang}/${ogPageFor(path)}.jpg`;

export const OG_SIZE = { width: 1200, height: 630 } as const;
