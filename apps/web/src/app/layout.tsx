import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';

import { ConsentBanner } from '@/components/consent-banner';
import { Providers } from '@/components/providers';

import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Réseau des Alumni 2iE & EIER-ESTHER',
    template: '%s — Alumni 2iE & EIER-ESTHER',
  },
  description: 'Plateforme officielle du réseau des Alumni 2iE & EIER-ESTHER (Chapitre Côte d\u2019Ivoire).',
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

export const viewport: Viewport = {
  themeColor: '#008751',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <NextIntlClientProvider locale={locale} messages={messages} timeZone="Africa/Abidjan">
          <Providers>
            {children}
            <ConsentBanner />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
