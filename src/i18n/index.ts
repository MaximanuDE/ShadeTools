import { en } from './en';
import { de } from './de';

export const languages = {
  en: { label: 'English', short: 'EN', htmlLang: 'en', ogLocale: 'en_US' },
  de: { label: 'Deutsch', short: 'DE', htmlLang: 'de', ogLocale: 'de_DE' },
} as const;

export type Lang = keyof typeof languages;
export type Dictionary = typeof en;

export const defaultLang: Lang = 'en';
export const langs = Object.keys(languages) as Lang[];

const dictionaries: Record<Lang, Dictionary> = { en, de };

export function t(lang: Lang): Dictionary {
  return dictionaries[lang];
}

export function isLang(value: unknown): value is Lang {
  return typeof value === 'string' && value in languages;
}

/** Prefixes a root-relative path with the locale segment (English has none). */
export function localizePath(lang: Lang, path = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return lang === defaultLang ? clean : `/${lang}${clean}`;
}

/** Strips a leading locale segment, so a path can be re-localized. */
export function unlocalizePath(pathname: string): string {
  for (const lang of langs) {
    if (lang === defaultLang) continue;
    if (pathname === `/${lang}` || pathname === `/${lang}/`) return '/';
    if (pathname.startsWith(`/${lang}/`)) return pathname.slice(lang.length + 1);
  }
  return pathname;
}

/** getStaticPaths helper for `[...lang]` routes: `/` for English, `/de/` for German. */
export function langStaticPaths() {
  return langs.map((lang) => ({
    params: { lang: lang === defaultLang ? undefined : lang },
    props: { lang },
  }));
}
