'use client';

import { useQuery } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';

import { events as eventsResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';

export default function AdminEventRegistrationsPage() {
  const t = useTranslations('admin');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);
  const params = useParams<{ id: string }>();
  const eventId = params?.id ?? '';

  const { data, isLoading } = useQuery({
    queryKey: ['admin-event-registrations', eventId],
    queryFn: () => eventsResource(api).adminRegistrations(eventId, { page: 1, pageSize: 200 }),
    enabled: !!eventId,
  });

  const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">{t('eventsRegistrationsTitle')}</h1>
          {data?.event ? (
            <p className="text-sm text-ink-muted mt-1">
              {data.event.title} · {new Date(data.event.startsAt).toLocaleString(intlLocale)} ·{' '}
              {data.total}/{data.event.capacity ?? '∞'}
            </p>
          ) : null}
        </div>
        <a
          className="btn-primary text-sm"
          href={`${apiBase}/admin/events/${eventId}/registrations.csv`}
        >
          {t('csvDownload')}
        </a>
      </div>

      <p className="text-xs text-ink-muted">{t('applicantDataNotice')}</p>

      {isLoading ? (
        <p className="text-sm text-ink-muted">…</p>
      ) : data && data.registrations.length > 0 ? (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-ink-muted">
              <tr>
                <th className="py-2">{t('colName')}</th>
                <th>{t('colEmail')}</th>
                <th>{t('colPhone')}</th>
                <th>{t('colProgram')}</th>
                <th>{t('colGraduationYear')}</th>
                <th>{t('colCountry')}</th>
                <th>{t('colStatus')}</th>
                <th>{t('colRegistered')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {data.registrations.map((r) => (
                <tr key={r.id}>
                  <td className="py-2 font-medium">{r.user.fullName}</td>
                  <td className="break-all">{r.user.email}</td>
                  <td>
                    {r.user.phoneShared && r.user.phone ? (
                      r.user.phone
                    ) : (
                      <span className="inline-flex items-center gap-1 text-ink-muted">
                        <Lock className="h-3.5 w-3.5" />
                        {t('phoneNotShared')}
                      </span>
                    )}
                  </td>
                  <td>{r.user.program ?? '—'}</td>
                  <td>{r.user.graduationYear ?? '—'}</td>
                  <td>{r.user.country ?? '—'}</td>
                  <td>
                    <span className="badge bg-surface text-ink-2">{r.status}</span>
                  </td>
                  <td>{new Date(r.createdAt).toLocaleDateString(intlLocale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-sm text-ink-muted">{t('eventsRegistrationsEmpty')}</p>
      )}
    </div>
  );
}
