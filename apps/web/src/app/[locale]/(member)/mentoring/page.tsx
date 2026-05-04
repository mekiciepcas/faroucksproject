'use client';

import { useQuery } from '@tanstack/react-query';
import { GraduationCap, Search } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { Link } from '@/i18n/routing';

import { mentoring as mentoringResource } from '@alumni/sdk';

import { api } from '@/lib/api';

export default function MentoringPage() {
  const t = useTranslations('mentoring');

  const { data } = useQuery({
    queryKey: ['mentoring-overview'],
    queryFn: () => mentoringResource(api).overview(),
  });

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold text-brand-green">{t('title')}</h1>
      </header>

      {/* Enriched header (FSD Recommendation 3): mentor counter + expertise areas */}
      <section className="card">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-brand-orange" />
            <span className="text-lg font-semibold">
              {t('stats', { count: data?.totalMentors ?? 0 })}
            </span>
          </div>
          <div className="flex flex-wrap gap-2 max-w-full">
            {(data?.expertiseAreas ?? []).slice(0, 6).map((a) => (
              <span key={a.name} className="badge bg-brand-green/10 text-brand-green">
                {a.name} <span className="text-ink-muted">·{a.count}</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Featured mentors (FSD Reco. 3) - cards above the CTAs */}
      {data?.featured && data.featured.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">{t('featuredMentors')}</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {data.featured.map((m) => (
              <li key={m.userId} className="card">
                <div className="flex items-center gap-3 mb-2">
                  <div className="relative h-12 w-12 rounded-full overflow-hidden bg-surface-border">
                    {m.photoUrl ? (
                      <Image src={m.photoUrl} alt="" fill sizes="48px" className="object-cover" />
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{m.fullName}</div>
                    <div className="text-sm text-ink-muted truncate">{m.title ?? '—'}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {m.expertiseAreas.slice(0, 3).map((a) => (
                    <span key={a} className="badge bg-brand-orange/10 text-brand-orange-text">
                      {a}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-center">
        <Link href="/mentoring/requests" className="text-brand-green font-medium hover:underline">
          {t('myRequestsLink')}
        </Link>
      </p>

      {/* Two CTAs (FSD §Screen 6) */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="text-lg font-bold text-brand-green">{t('becomeMentor.title')}</h3>
          <p className="text-ink-2 mt-1">{t('becomeMentor.body')}</p>
          <Link href="/mentoring/register-mentor" className="btn-primary mt-4 inline-flex">
            {t('becomeMentor.cta')}
          </Link>
        </div>
        <div className="card">
          <h3 className="text-lg font-bold text-brand-green">{t('findMentor.title')}</h3>
          <p className="text-ink-2 mt-1">{t('findMentor.body')}</p>
          <Link href="/mentoring/find-mentor" className="btn-secondary mt-4 inline-flex">
            <Search className="h-4 w-4" /> {t('findMentor.cta')}
          </Link>
        </div>
      </section>
    </div>
  );
}
