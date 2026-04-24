'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, MapPin, Video } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { events as eventsResource } from '@alumni/sdk';

import { api } from '@/lib/api';

export default function EventsPage() {
  const t = useTranslations('events');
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
            scope === 'UPCOMING' ? 'bg-brand-green text-white' : 'bg-white border border-surface-border'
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
          const month = start.toLocaleString('fr-FR', { month: 'short' });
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
                    {start.toLocaleString('fr-FR')}
                  </span>
                </div>
                <div className="text-sm text-ink-muted mt-1 inline-flex items-center gap-1">
                  {e.onlineUrl ? <Video className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                  {e.onlineUrl ? t('online') : e.location}
                </div>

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
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
