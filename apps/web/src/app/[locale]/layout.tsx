import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { ConsentBanner } from '@/components/consent-banner';
import { Providers } from '@/components/providers';
import { routing } from '@/i18n/routing';

export const viewport: Viewport = {
  themeColor: '#008751',
  width: 'device-width',
  initialScale: 1,
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: { locale: string };
}): Promise<Metadata> {
  const { locale } = params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    return {};
  }
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return {
    title: {
      default: t('title'),
      template: t('titleTemplate'),
    },
    description: t('description'),
    manifest: '/manifest.webmanifest',
    applicationName: 'Alumni 2iE',
    appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Alumni 2iE' },
    icons: {
      icon: [
        { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
      apple: '/icons/apple-touch-icon.png',
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  const { locale } = params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const tCommon = await getTranslations({ locale, namespace: 'common' });

  return (
    <>
      <a className="skip-link" href="#main">
        {tCommon('skipToContent')}
      </a>
      <NextIntlClientProvider locale={locale} messages={messages} timeZone="Africa/Abidjan">
        <Providers>
          {children}
          <ConsentBanner />
        </Providers>
      </NextIntlClientProvider>
    </>
  );
}
