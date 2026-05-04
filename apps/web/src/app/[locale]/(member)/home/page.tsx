'use client';

import { useQuery } from '@tanstack/react-query';
import { Briefcase, Calendar, GraduationCap, Search, User, Wallet } from 'lucide-react';
import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';

import { news as newsResource } from '@alumni/sdk';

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

export default function HomePage() {
  const t = useTranslations('dashboard');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);
  const user = useAuthStore((s) => s.user);

  const { data: latestNews } = useQuery({
    queryKey: ['news-latest'],
    queryFn: () => newsResource(api).latest(3),
  });

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold text-brand-green">
          {user ? t('hello', { name: user.firstName }) : t('hello', { name: '…' })}
        </h1>
        <p className="text-ink-muted">{t('welcomeSubtitle')}</p>
      </header>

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
