import type { ReactNode } from 'react';
import { headers } from 'next/headers';

import { routing } from '@/i18n/routing';

import './globals.css';

/**
 * Root shell only. All routes and i18n live under `app/[locale]/`.
 * `lang` follows the locale negotiated by next-intl middleware.
 */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const h = await headers();
  const fromHeader = h.get('X-NEXT-INTL-LOCALE') ?? h.get('x-next-intl-locale');
  const lang =
    fromHeader && routing.locales.includes(fromHeader as (typeof routing.locales)[number])
      ? fromHeader
      : routing.defaultLocale;

  return (
    <html lang={lang} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
