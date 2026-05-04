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
import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { directory as directoryResource, news as newsResource } from '@alumni/sdk';

import { Link } from '@/i18n/routing';
import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';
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
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);
  const user = useAuthStore((s) => s.user);
  const router = useRouter();

  useEffect(() => {
    if (user && user.role !== 'ADMIN') {
      router.replace('/home');
    }
  }, [user, router]);

  const { data: stats } = useQuery({
    queryKey: ['stats'],
    queryFn: () => directoryResource(api).stats(),
    enabled: user?.role === 'ADMIN',
  });

  const { data: latestNews } = useQuery({
    queryKey: ['news-latest'],
    queryFn: () => newsResource(api).latest(3),
    enabled: user?.role === 'ADMIN',
  });

  if (!user || user.role !== 'ADMIN') {
    return <div className="text-ink-muted text-sm">{t('loadingAdmin')}</div>;
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-brand-green">
            {t('institutionTitle')}
          </h1>
          <p className="text-ink-muted">{t('institutionSubtitle')}</p>
        </div>
        <Link href="/admin" className="btn-primary text-sm self-start">
          {t('openAdminConsole')}
        </Link>
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={<Users className="h-6 w-6" />}
          value={stats?.memberCount ?? '—'}
          label={t('stats.members')}
        />
        <StatCard
          icon={<Globe2 className="h-6 w-6" />}
          value={stats?.countriesCount ?? '—'}
          label={t('stats.countries')}
        />
        <StatCard
          icon={<Briefcase className="h-6 w-6" />}
          value={stats?.activeOpportunities ?? '—'}
          label={t('stats.opportunities')}
        />
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">{t('quickAccess')}</h2>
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

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">{t('newsTitle')}</h2>
          <Link href="/news" className="text-sm text-brand-green hover:underline">
            {t('newsSeeAll')}
          </Link>
        </div>
        {!latestNews?.items.length ? (
          <div className="card text-ink-muted text-sm">{t('newsEmpty')}</div>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {latestNews.items.map((n) => (
              <li key={n.id} className="card hover:shadow-popover transition-shadow">
                <Link href={`/news/${n.slug}`} className="block space-y-2">
                  {n.coverUrl ? (
                    <div className="relative w-full h-28 rounded-lg overflow-hidden bg-surface-border">
                      <Image
                        src={n.coverUrl}
                        alt=""
                        fill
                        className="object-cover"
                        sizes="(max-width:640px) 100vw, 33vw"
                      />
                    </div>
                  ) : (
                    <div className="h-28 rounded-lg bg-brand-green/10 flex items-center justify-center text-brand-green text-sm font-medium">
                      {t('newsNoImage')}
                    </div>
                  )}
                  <h3 className="font-semibold text-brand-green line-clamp-2">{n.title}</h3>
                  <p className="text-xs text-ink-muted">
                    {new Date(n.publishedAt).toLocaleDateString(intlLocale, {
                      dateStyle: 'medium',
                    })}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatCard({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: number | string;
  label: string;
}) {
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
