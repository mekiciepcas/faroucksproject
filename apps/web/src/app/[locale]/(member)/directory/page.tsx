'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Map, Search } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { connections as connectionsResource, directory as directoryResource } from '@alumni/sdk';
import { COMMON_COUNTRIES, SECTORS } from '@alumni/config';

import { ContactDialog } from '@/components/contact-dialog';
import { api } from '@/lib/api';

function project(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng + 180) / 360) * 100;
  const y = ((90 - lat) / 180) * 100;
  return { x, y };
}

export default function DirectoryPage() {
  const t = useTranslations('directory');
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [country, setCountry] = useState('');
  const [sector, setSector] = useState('');
  const [graduationYear, setGraduationYear] = useState('');
  const [contactTarget, setContactTarget] = useState<{ id: string; name: string } | null>(null);
  const [view, setView] = useState<'list' | 'map'>('list');

  const { data, isFetching } = useQuery({
    queryKey: ['directory', q, country, sector, graduationYear],
    queryFn: () =>
      directoryResource(api).search({
        q: q || undefined,
        country: country || undefined,
        sector: sector || undefined,
        graduationYear: graduationYear ? Number(graduationYear) : undefined,
        page: 1,
        pageSize: 24,
      }),
  });

  const connect = useMutation({
    mutationFn: (userId: string) => connectionsResource(api).invite({ toUserId: userId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['directory'] }),
  });

  const { data: mapData } = useQuery({
    queryKey: ['directory-map'],
    queryFn: () => directoryResource(api).map(),
    enabled: view === 'map',
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-brand-green">{t('title')}</h1>
          <p className="text-ink-muted text-sm">{t('membersOnly')}</p>
        </div>
        <div className="flex rounded-pill border border-surface-border overflow-hidden text-sm">
          <button
            type="button"
            className={`px-4 py-2 inline-flex items-center gap-2 ${view === 'list' ? 'bg-brand-green text-white' : 'bg-white'}`}
            onClick={() => setView('list')}
          >
            <Search className="h-4 w-4" />
            {t('viewList')}
          </button>
          <button
            type="button"
            className={`px-4 py-2 inline-flex items-center gap-2 ${view === 'map' ? 'bg-brand-green text-white' : 'bg-white'}`}
            onClick={() => setView('map')}
          >
            <Map className="h-4 w-4" />
            {t('viewMap')}
          </button>
        </div>
      </header>

      <div className="card space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-ink-muted" />
          <input
            className="input pl-10"
            placeholder={t('searchPlaceholder')}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select className="input" value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="">{t('filters.country')}</option>
            {COMMON_COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select className="input" value={sector} onChange={(e) => setSector(e.target.value)}>
            <option value="">{t('filters.sector')}</option>
            {SECTORS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={1970}
            max={new Date().getFullYear()}
            className="input"
            placeholder={t('filters.year')}
            value={graduationYear}
            onChange={(e) => setGraduationYear(e.target.value)}
          />
        </div>
      </div>

      {view === 'map' && (
        <div className="card space-y-3">
          <p className="text-sm text-ink-muted">{t('mapHint')}</p>
          {mapData && mapData.pins.length === 0 ? (
            <p className="text-ink-muted">{t('mapEmpty')}</p>
          ) : null}
          <div className="relative w-full h-[min(420px,55vh)] rounded-2xl bg-gradient-to-b from-sky-100 to-sky-50 border border-surface-border overflow-hidden">
            <div className="absolute inset-0 opacity-40 bg-[radial-gradient(circle_at_30%_40%,#fff_0%,transparent_50%)]" />
            {mapData?.pins.map((pin) => {
              const { x, y } = project(pin.lat, pin.lng);
              const r = Math.min(28, 10 + Math.sqrt(pin.count) * 3);
              return (
                <div
                  key={pin.country}
                  className="absolute group z-10"
                  style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}
                >
                  <div
                    className="rounded-full bg-brand-orange text-white font-bold flex items-center justify-center shadow-md border-2 border-white cursor-default"
                    style={{ width: r, height: r, fontSize: r > 22 ? 12 : 10 }}
                    title={`${pin.country}: ${pin.count}`}
                  >
                    {pin.count > 99 ? '99+' : pin.count}
                  </div>
                  <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-full mt-1 whitespace-nowrap rounded bg-ink text-white text-xs px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                    {pin.country} · {pin.count}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === 'list' && isFetching && <p className="text-ink-muted text-sm">{t('searching')}</p>}
      {view === 'list' && data && data.items.length === 0 && (
        <p className="text-ink-muted">{t('noResults')}</p>
      )}

      {view === 'list' && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.items.map((p) => (
            <li key={p.id} className="card">
              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 rounded-full overflow-hidden bg-surface-border flex-shrink-0">
                  {p.photoUrl ? (
                    <Image src={p.photoUrl} alt="" fill sizes="48px" className="object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-brand-green font-bold">
                      {p.firstName.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold truncate">{p.fullName}</div>
                  <div className="text-sm text-ink-muted truncate">{p.title ?? '—'}</div>
                </div>
              </div>
              <div className="text-sm text-ink-2 mt-3">
                <div>{p.employer}</div>
                <div className="text-ink-muted">
                  {p.city}
                  {p.country ? `, ${p.country}` : ''}
                </div>
              </div>
              <div className="flex flex-col gap-2 mt-4">
                {!p.isConnected ? (
                  <button
                    type="button"
                    className="btn-secondary w-full"
                    disabled={connect.isPending}
                    onClick={() => connect.mutate(p.userId)}
                  >
                    Se connecter
                  </button>
                ) : (
                  <span className="text-xs text-ink-muted text-center">Connecté</span>
                )}
                <button
                  type="button"
                  className="btn-secondary w-full"
                  onClick={() => setContactTarget({ id: p.userId, name: p.fullName })}
                >
                  {t('contact')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {contactTarget && (
        <ContactDialog
          toUserId={contactTarget.id}
          toName={contactTarget.name}
          onClose={() => setContactTarget(null)}
        />
      )}
    </div>
  );
}
