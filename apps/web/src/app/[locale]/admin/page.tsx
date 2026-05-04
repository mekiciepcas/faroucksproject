'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';

import { admin as adminResource, settings as settingsResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';

export default function AdminHome() {
  const t = useTranslations('admin');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);

  const { data: report } = useQuery({
    queryKey: ['admin-collection'],
    queryFn: () => adminResource(api).collectionReport(),
  });
  const { data: pending } = useQuery({
    queryKey: ['admin-pending'],
    queryFn: () => adminResource(api).users({ status: 'PENDING', page: 1, pageSize: 1 }),
  });
  const { data: settings } = useQuery({
    queryKey: ['settings-public'],
    queryFn: () => settingsResource(api).public(),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('homeTitle')}</h1>

      {settings?.membershipFeeFcfa == null && (
        <div className="card border-brand-orange/40 bg-brand-orange/10">
          <h2 className="font-semibold text-brand-orange-text">{t('actionRequiredTitle')}</h2>
          <p className="text-sm text-ink-2 mt-1">{t('actionRequiredBody')}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card">
          <div className="text-sm text-ink-muted">{t('totalCollected')}</div>
          <div className="text-2xl font-bold">
            {(report?.totalCollectedFcfa ?? 0).toLocaleString(intlLocale)} FCFA
          </div>
        </div>
        <div className="card">
          <div className="text-sm text-ink-muted">{t('membershipPaidCount')}</div>
          <div className="text-2xl font-bold">{report?.membershipPaidCount ?? 0}</div>
        </div>
        <div className="card">
          <div className="text-sm text-ink-muted">{t('galaTicketsCount')}</div>
          <div className="text-2xl font-bold">{report?.galaTicketsCount ?? 0}</div>
        </div>
        <div className="card">
          <div className="text-sm text-ink-muted">{t('pendingValidationsCard')}</div>
          <div className="text-2xl font-bold">{pending?.total ?? 0}</div>
        </div>
      </div>
    </div>
  );
}
