'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';

import { opportunities as opportunitiesResource } from '@alumni/sdk';

import { Link } from '@/i18n/routing';
import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';

export default function AdminOpportunitiesPage() {
  const t = useTranslations('admin');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);

  const { data } = useQuery({
    queryKey: ['admin-opportunities'],
    queryFn: () => opportunitiesResource(api).list({ page: 1, pageSize: 100 }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('opportunitiesTitle')}</h1>
      {data && data.items.length > 0 ? (
        <ul className="space-y-3">
          {data.items.map((o) => (
            <li key={o.id} className="card flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold truncate">{o.title}</div>
                <div className="text-sm text-ink-muted">
                  {o.company} · {o.type} · {new Date(o.publishedAt).toLocaleDateString(intlLocale)}
                </div>
              </div>
              <Link
                href={`/admin/opportunities/${o.id}/applications`}
                className="btn-primary text-sm py-2 px-3 shrink-0"
              >
                {t('opportunitiesViewApplications')}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-muted">{t('opportunitiesListEmpty')}</p>
      )}
    </div>
  );
}
