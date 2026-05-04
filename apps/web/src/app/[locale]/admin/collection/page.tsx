'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import dynamic from 'next/dynamic';

import { admin as adminResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';

// recharts is ~200kb gzipped; load it only when this admin page is opened.
const CollectionChart = dynamic(() => import('./collection-chart'), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-surface rounded-md" />,
});

export default function CollectionPage() {
  const t = useTranslations('admin');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);

  const { data } = useQuery({
    queryKey: ['admin-collection'],
    queryFn: () => adminResource(api).collectionReport(),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('collectionTitle')}</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <div className="text-sm text-ink-muted">{t('totalCollected')}</div>
          <div className="text-2xl font-bold">
            {(data?.totalCollectedFcfa ?? 0).toLocaleString(intlLocale)} FCFA
          </div>
        </div>
        <div className="card">
          <div className="text-sm text-ink-muted">{t('membershipPaidCount')}</div>
          <div className="text-2xl font-bold">{data?.membershipPaidCount ?? 0}</div>
        </div>
        <div className="card">
          <div className="text-sm text-ink-muted">{t('galaTicketsCount')}</div>
          <div className="text-2xl font-bold">{data?.galaTicketsCount ?? 0}</div>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold mb-3">{t('collectionByMonth')}</h2>
        <div className="h-72">
          <CollectionChart data={data?.byMonth ?? []} />
        </div>
      </div>
    </div>
  );
}
