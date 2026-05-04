'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';

import { events as eventsResource } from '@alumni/sdk';

import { Link } from '@/i18n/routing';
import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';

export default function AdminEventsPage() {
  const t = useTranslations('admin');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);

  const upcoming = useQuery({
    queryKey: ['admin-events', 'UPCOMING'],
    queryFn: () => eventsResource(api).list({ scope: 'UPCOMING', page: 1, pageSize: 100 }),
  });
  const past = useQuery({
    queryKey: ['admin-events', 'PAST'],
    queryFn: () => eventsResource(api).list({ scope: 'PAST', page: 1, pageSize: 100 }),
  });

  const renderRow = (e: NonNullable<typeof upcoming.data>['items'][number]) => (
    <li key={e.id} className="card flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="font-semibold truncate">{e.title}</div>
        <div className="text-sm text-ink-muted">
          {new Date(e.startsAt).toLocaleString(intlLocale)} · {e.type} · {e.registeredCount}/
          {e.capacity ?? '∞'} {t('eventsRegisteredCount')}
        </div>
      </div>
      <Link
        href={`/admin/events/${e.id}/registrations`}
        className="btn-primary text-sm py-2 px-3 shrink-0"
      >
        {t('eventsViewRegistrations')}
      </Link>
    </li>
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t('eventsTitle')}</h1>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t('eventsUpcoming')}</h2>
        {upcoming.data && upcoming.data.items.length > 0 ? (
          <ul className="space-y-3">{upcoming.data.items.map(renderRow)}</ul>
        ) : (
          <p className="text-sm text-ink-muted">{t('eventsListEmpty')}</p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{t('eventsPast')}</h2>
        {past.data && past.data.items.length > 0 ? (
          <ul className="space-y-3">{past.data.items.map(renderRow)}</ul>
        ) : (
          <p className="text-sm text-ink-muted">{t('eventsListEmpty')}</p>
        )}
      </section>
    </div>
  );
}
