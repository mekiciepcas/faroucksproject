'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, FileText, MapPin, Video } from 'lucide-react';
import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { events as eventsResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';

export default function EventsPage() {
  const t = useTranslations('events');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);
  const [scope, setScope] = useState<'UPCOMING' | 'PAST'>('UPCOMING');
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['events', scope],
    queryFn: () => eventsResource(api).list({ scope, page: 1, pageSize: 50 }),
  });

  const register = useMutation({
    mutationFn: (id: string) => eventsResource(api).register(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['events'] }),
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold text-brand-green">{t('title')}</h1>
      </header>

      <div className="flex gap-2">
        <button
          onClick={() => setScope('UPCOMING')}
          className={`px-4 py-2 rounded-pill text-sm font-medium ${
            scope === 'UPCOMING'
              ? 'bg-brand-green text-white'
              : 'bg-white border border-surface-border'
          }`}
        >
          {t('tabs.upcoming')}
        </button>
        <button
          onClick={() => setScope('PAST')}
          className={`px-4 py-2 rounded-pill text-sm font-medium ${
            scope === 'PAST' ? 'bg-brand-green text-white' : 'bg-white border border-surface-border'
          }`}
        >
          {t('tabs.past')}
        </button>
      </div>

      <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data?.items.map((e) => {
          const start = new Date(e.startsAt);
          const day = start.getUTCDate();
          const month = start.toLocaleString(intlLocale, { month: 'short' });
          return (
            <li key={e.id} className="card flex gap-4">
              <div className="flex flex-col items-center justify-center bg-brand-green text-white rounded-2xl px-4 py-2 min-w-[72px]">
                <span className="text-2xl font-bold leading-none">{day}</span>
                <span className="uppercase text-xs">{month}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="badge bg-brand-green/10 text-brand-green text-xs">{e.type}</span>
                </div>
                <h3 className="font-bold">{e.title}</h3>
                <div className="text-sm text-ink-muted mt-1 flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {start.toLocaleString(intlLocale)}
                  </span>
                </div>
                <div className="text-sm text-ink-muted mt-1 inline-flex items-center gap-1">
                  {e.onlineUrl ? <Video className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                  {e.onlineUrl ? t('online') : e.location}
                </div>

                {e.onlineUrl && scope === 'UPCOMING' ? (
                  <a
                    href={e.onlineUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-brand-green hover:underline mt-2 inline-block"
                  >
                    {t('joinOnline')}
                  </a>
                ) : null}

                <div className="flex gap-2 mt-3">
                  {e.isRegistered ? (
                    <span className="badge bg-brand-green text-white">{t('registered')}</span>
                  ) : (
                    <button
                      onClick={() => register.mutate(e.id)}
                      disabled={register.isPending}
                      className="btn-primary text-sm py-2 px-3"
                    >
                      {t('register')}
                    </button>
                  )}
                  <a
                    href={`${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'}/events/${e.id}/ics`}
                    className="btn-ghost text-sm py-2 px-3"
                  >
                    {t('addToCalendar')}
                  </a>
                </div>

                {scope === 'PAST' &&
                (e.postEventSummary || (e.postEventPhotoUrls?.length ?? 0) > 0) ? (
                  <div className="mt-4 pt-4 border-t border-surface-border space-y-2">
                    <div className="text-xs font-semibold text-brand-green flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5" />
                      {t('postEventTitle')}
                    </div>
                    {e.postEventSummary ? (
                      <p className="text-sm text-ink-2 whitespace-pre-wrap">{e.postEventSummary}</p>
                    ) : null}
                    {e.postEventPhotoUrls && e.postEventPhotoUrls.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {e.postEventPhotoUrls.map((url: string) => (
                          <a
                            key={url}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="relative h-20 w-28 rounded-lg overflow-hidden bg-surface-border"
                          >
                            <Image src={url} alt="" fill className="object-cover" sizes="112px" />
                          </a>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
