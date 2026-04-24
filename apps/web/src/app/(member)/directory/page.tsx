'use client';

import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { directory as directoryResource } from '@alumni/sdk';
import { COMMON_COUNTRIES, SECTORS } from '@alumni/config';

import { ContactDialog } from '@/components/contact-dialog';
import { api } from '@/lib/api';

export default function DirectoryPage() {
  const t = useTranslations('directory');
  const [q, setQ] = useState('');
  const [country, setCountry] = useState('');
  const [sector, setSector] = useState('');
  const [graduationYear, setGraduationYear] = useState('');
  const [contactTarget, setContactTarget] = useState<{ id: string; name: string } | null>(null);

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

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold text-brand-green">{t('title')}</h1>
        <p className="text-ink-muted text-sm">{t('membersOnly')}</p>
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

      {isFetching && <p className="text-ink-muted text-sm">Recherche…</p>}
      {data && data.items.length === 0 && <p className="text-ink-muted">{t('noResults')}</p>}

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
            <button
              type="button"
              className="btn-secondary w-full mt-4"
              onClick={() => setContactTarget({ id: p.userId, name: p.fullName })}
            >
              {t('contact')}
            </button>
          </li>
        ))}
      </ul>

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
