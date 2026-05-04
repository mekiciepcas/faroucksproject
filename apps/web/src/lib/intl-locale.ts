/** BCP 47 tag for `Intl` / `Date` formatting from app UI locale (`fr` | `en` | `tr`). */
export function browserLocaleTag(uiLocale: string): string {
  if (uiLocale === 'tr') return 'tr-TR';
  if (uiLocale === 'en') return 'en-GB';
  return 'fr-FR';
}
