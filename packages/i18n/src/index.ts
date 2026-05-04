import en from './en.json';
import fr from './fr.json';
import tr from './tr.json';

export const translations = { fr, en, tr } as const;
export type Translations = typeof fr;
export type TranslationKey = keyof Translations;

export const SUPPORTED_LOCALES = ['fr', 'en', 'tr'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'fr';

export function detectLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const tag = acceptLanguage.toLowerCase();
  if (tag.startsWith('tr')) return 'tr';
  if (tag.startsWith('en')) return 'en';
  return 'fr';
}

export { fr, en, tr };
