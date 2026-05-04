import { getRequestConfig } from 'next-intl/server';

import { en, fr, tr } from '@alumni/i18n';

import { routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = (
    routing.locales.includes(requested as never) ? requested : routing.defaultLocale
  ) as 'fr' | 'en' | 'tr';
  const messages = locale === 'en' ? en : locale === 'tr' ? tr : fr;
  return {
    locale,
    messages,
    timeZone: 'Africa/Abidjan',
  };
});
