'use client';

import { useQuery } from '@tanstack/react-query';
import { Briefcase, ExternalLink, Plus, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { opportunities as opportunitiesResource, type Opportunity } from '@alumni/sdk';

import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';

const TABS = [
  { value: undefined, key: 'all' as const },
  { value: 'JOB', key: 'jobs' as const },
  { value: 'PROJECT', key: 'projects' as const },
  { value: 'INTERNSHIP', key: 'internships' as const },
  { value: 'PARTNERSHIP', key: 'partnerships' as const },
] as const;

export default function OpportunitiesPage() {
  const t = useTranslations('opportunities');
  const [tab, setTab] = useState<(typeof TABS)[number]>(TABS[0]);
  const [relevantForMe, setRelevantForMe] = useState(false);
  const user = useAuthStore((s) => s.user);

  const canPost = user?.role === 'VERIFIED' || user?.role === 'ADMIN';

  const { data } = useQuery({
    queryKey: ['opportunities', tab.value, relevantForMe],
    queryFn: () =>
      opportunitiesResource(api).list({
        type: tab.value,
        relevantForMe: relevantForMe || undefined,
        page: 1,
        pageSize: 24,
      }),
  });

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-brand-green">{t('title')}</h1>
        </div>
        {canPost && (
          <Link href="/opportunities/new" className="btn-primary">
            <Plus className="h-4 w-4" /> {t('post')}
          </Link>
        )}
      </header>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((x) => (
          <button
            key={x.key}
            type="button"
            onClick={() => setTab(x)}
            className={`px-4 py-2 rounded-pill text-sm font-medium ${
              tab.key === x.key ? 'bg-brand-green text-white' : 'bg-white text-ink border border-surface-border'
            }`}
          >
            {t(`tabs.${x.key}`)}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setRelevantForMe((v) => !v)}
          className={`ml-auto px-4 py-2 rounded-pill text-sm font-medium inline-flex items-center gap-2 ${
            relevantForMe ? 'bg-brand-orange text-white' : 'bg-white text-ink border border-surface-border'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          {t('relevantForMe')}
        </button>
      </div>

      {data?.items.length === 0 && <p className="text-ink-muted">{t('noResults')}</p>}

      <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data?.items.map((o) => <OpportunityCard key={o.id} o={o} />)}
      </ul>
    </div>
  );
}

function OpportunityCard({ o }: { o: Opportunity }) {
  const typeColors: Record<string, string> = {
    JOB: 'bg-blue-100 text-blue-800',
    PROJECT: 'bg-purple-100 text-purple-800',
    INTERNSHIP: 'bg-green-100 text-green-800',
    PARTNERSHIP: 'bg-orange-100 text-orange-800',
  };
  const flag = countryFlag(o.country);
  return (
    <li className="card hover:shadow-popover transition-shadow">
      <div className="flex items-center gap-2 mb-2">
        <span className={`badge ${typeColors[o.type]}`}>{o.type}</span>
        <span className="text-xs text-ink-muted">{flag} {o.country}</span>
        <span className="text-xs text-ink-muted ml-auto">{new Date(o.publishedAt).toLocaleDateString('fr-FR')}</span>
      </div>
      <h3 className="font-bold text-lg flex items-center gap-2"><Briefcase className="h-4 w-4 text-brand-green" />{o.title}</h3>
      <div className="text-sm text-ink-2 mt-1">{o.company} · {o.location}</div>
      <p className="text-sm text-ink-muted mt-2 line-clamp-3">{o.description}</p>
      <div className="flex flex-wrap gap-2 mt-4">
        {o.applyUrl && (
          <a href={o.applyUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary text-sm py-2 px-3">
            <ExternalLink className="h-4 w-4" /> Postuler
          </a>
        )}
        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`${process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'}/opportunities/${o.id}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-ghost text-sm py-2 px-3"
        >
          LinkedIn
        </a>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${o.title} - ${process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'}/opportunities/${o.id}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-ghost text-sm py-2 px-3"
        >
          WhatsApp
        </a>
      </div>
    </li>
  );
}

function countryFlag(code: string): string {
  if (!code || code.length !== 2) return '🌍';
  const A = 0x1f1e6;
  const aCp = 'A'.charCodeAt(0);
  return String.fromCodePoint(A + code.charCodeAt(0) - aCp, A + code.charCodeAt(1) - aCp);
}
