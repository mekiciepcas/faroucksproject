import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { routing } from '@/i18n/routing';

export default async function PrivacyPage({ params }: { params: { locale: string } }) {
  const { locale } = params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound();
  }
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'legal' });

  return (
    <main className="mx-auto max-w-3xl px-6 py-12 prose">
      <h1>{t('privacy.title')}</h1>
      <p>{t('privacy.lead')}</p>
      <h2>{t('privacy.collectedTitle')}</h2>
      <ul>
        <li>{t('privacy.collected1')}</li>
        <li>{t('privacy.collected2')}</li>
        <li>{t('privacy.collected3')}</li>
      </ul>
      <h2>{t('privacy.defaultTitle')}</h2>
      <p>
        {t.rich('privacy.defaultBody', {
          bold: (chunks) => <strong>{chunks}</strong>,
        })}
      </p>
      <h2>{t('privacy.rightsTitle')}</h2>
      <p>
        {t.rich('privacy.rightsBody', {
          c1: (chunks) => <code className="text-xs">{chunks}</code>,
          c2: (chunks) => <code className="text-xs">{chunks}</code>,
        })}
      </p>
      <h2>{t('privacy.hostingTitle')}</h2>
      <p>{t('privacy.hostingBody')}</p>
    </main>
  );
}
