import { getRequestConfig } from 'next-intl/server';

import { en, fr } from '@alumni/i18n';

import { routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = (routing.locales.includes(requested as never) ? requested : routing.defaultLocale) as 'fr' | 'en';
  return {
    locale,
    messages: locale === 'en' ? en : fr,
    timeZone: 'Africa/Abidjan',
  };
});
