import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { routing } from '@/i18n/routing';

const EXPORT_KEYS = ['members', 'payments', 'opportunities', 'events'] as const;

export default async function ExportsPage({ params }: { params: { locale: string } }) {
  const { locale } = params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound();
  }
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'admin' });
  const base = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

  const labelKey: Record<(typeof EXPORT_KEYS)[number], string> = {
    members: 'exportMembers',
    payments: 'exportPayments',
    opportunities: 'exportOpportunities',
    events: 'exportEvents',
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('exportsTitle')}</h1>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {EXPORT_KEYS.map((key) => (
          <li key={key} className="card flex items-center justify-between">
            <span className="font-medium">{t(labelKey[key])}</span>
            <a href={`${base}/admin/export/${key}.csv`} className="btn-primary text-sm">
              {t('exportDownload')}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
