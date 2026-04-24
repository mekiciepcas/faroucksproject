'use client';

import { useQuery } from '@tanstack/react-query';
import {
  Briefcase,
  Calendar,
  Globe2,
  GraduationCap,
  Search,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { directory as directoryResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';

const actions = [
  { href: '/profile', icon: User, key: 'profile' as const },
  { href: '/directory', icon: Search, key: 'directory' as const },
  { href: '/opportunities', icon: Briefcase, key: 'opportunities' as const },
  { href: '/events', icon: Calendar, key: 'events' as const },
  { href: '/mentoring', icon: GraduationCap, key: 'mentoring' as const },
  { href: '/payments', icon: Wallet, key: 'payments' as const },
];

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const user = useAuthStore((s) => s.user);

  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: () => directoryResource(api).stats(),
  });

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold text-brand-green">
          {user ? t('hello', { name: user.firstName }) : t('hello', { name: '…' })}
        </h1>
        <p className="text-ink-muted">Bienvenue dans votre espace.</p>
      </header>

      {/* Stats - 3 cards (FSD §Screen 2) */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard icon={<Users className="h-6 w-6" />} value={stats?.memberCount ?? '—'} label={t('stats.members')} />
        <StatCard icon={<Globe2 className="h-6 w-6" />} value={stats?.countriesCount ?? '—'} label={t('stats.countries')} />
        <StatCard icon={<Briefcase className="h-6 w-6" />} value={stats?.activeOpportunities ?? '—'} label={t('stats.opportunities')} />
      </section>

      {/* Quick actions - 6 icons */}
      <section>
        <h2 className="text-lg font-semibold mb-3">Accès rapide</h2>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {actions.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className="card hover:shadow-popover transition-shadow text-center flex flex-col items-center gap-2"
            >
              <a.icon className="h-6 w-6 text-brand-orange" />
              <span className="text-sm font-medium">{t(`actions.${a.key}`)}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* News feed (placeholder) */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">{t('newsTitle')}</h2>
          <Link href="/news" className="text-sm text-brand-green hover:underline">
            Voir tout
          </Link>
        </div>
        <div className="card text-ink-muted text-sm">
          Aucune actualité publiée pour le moment.
        </div>
      </section>
    </div>
  );
}

function StatCard({ icon, value, label }: { icon: React.ReactNode; value: number | string; label: string }) {
  return (
    <div className="card flex items-center gap-4">
      <div className="rounded-xl bg-brand-green/10 text-brand-green p-3">{icon}</div>
      <div>
        <div className="text-2xl font-bold">{value}</div>
        <div className="text-sm text-ink-muted">{label}</div>
      </div>
    </div>
  );
}
