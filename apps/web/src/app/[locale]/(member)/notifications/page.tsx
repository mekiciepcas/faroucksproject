'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';

import { notifications as notificationsResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';

export default function NotificationsPage() {
  const t = useTranslations('notifications');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsResource(api).list({ pageSize: 50 }),
  });

  const markAll = useMutation({
    mutationFn: () => notificationsResource(api).markAllRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl md:text-3xl font-bold text-brand-green">{t('title')}</h1>
        <button onClick={() => markAll.mutate()} className="btn-ghost text-sm">
          {t('markAllRead')}
        </button>
      </header>

      {(data?.items ?? []).length === 0 ? (
        <p className="text-ink-muted">{t('empty')}</p>
      ) : (
        <ul className="card divide-y divide-surface-border">
          {data!.items.map((n) => (
            <li key={n.id} className={`py-3 ${n.readAt ? 'opacity-70' : ''}`}>
              <Link href={n.targetUrl ?? '#'} className="block">
                <div className="font-semibold">{n.title}</div>
                <div className="text-sm text-ink-2">{n.body}</div>
                <div className="text-xs text-ink-muted mt-1">
                  {new Date(n.createdAt).toLocaleString(intlLocale)}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
