import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { routing } from '@/i18n/routing';

export default async function TermsPage({ params }: { params: { locale: string } }) {
  const { locale } = params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound();
  }
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'legal' });

  return (
    <main className="mx-auto max-w-3xl px-6 py-12 prose">
      <h1>{t('terms.title')}</h1>
      <p>{t('terms.lead')}</p>
      <p>{t('terms.agenda')}</p>
    </main>
  );
}
