'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';

import { opportunities as opportunitiesResource } from '@alumni/sdk';

import { Link } from '@/i18n/routing';
import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';

export default function MyApplicationsPage() {
  const t = useTranslations('opportunities');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['my-opportunity-applications'],
    queryFn: () => opportunitiesResource(api).myApplications(),
  });

  const withdraw = useMutation({
    mutationFn: (id: string) => opportunitiesResource(api).withdrawApplication(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-opportunity-applications'] }),
  });

  return (
    <div className="space-y-4 max-w-3xl">
      <h1 className="text-2xl font-bold">{t('myApplicationsTitle')}</h1>

      {data && data.length > 0 ? (
        <ul className="space-y-3">
          {data.map((a) => (
            <li key={a.id} className="card flex items-center gap-3 justify-between">
              <div className="min-w-0">
                <Link
                  href={`/opportunities/${a.opportunity.id}`}
                  className="font-semibold hover:underline truncate block"
                >
                  {a.opportunity.title}
                </Link>
                <div className="text-sm text-ink-muted">
                  {a.opportunity.company} · {a.opportunity.type} ·{' '}
                  {new Date(a.createdAt).toLocaleDateString(intlLocale)}
                </div>
                {a.adminNote ? (
                  <div className="text-xs text-ink-muted mt-1">{a.adminNote}</div>
                ) : null}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="badge bg-brand-green/10 text-brand-green">{a.status}</span>
                {a.status === 'NEW' || a.status === 'REVIEWED' ? (
                  <button
                    className="btn-ghost text-sm py-2 px-3"
                    disabled={withdraw.isPending}
                    onClick={() => withdraw.mutate(a.id)}
                  >
                    {t('withdraw')}
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-muted">{t('myApplicationsEmpty')}</p>
      )}
    </div>
  );
}
