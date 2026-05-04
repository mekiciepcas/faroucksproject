'use client';

import { useQuery } from '@tanstack/react-query';
import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';

import { news as newsResource } from '@alumni/sdk';

import { Link } from '@/i18n/routing';
import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';

export default function NewsListPage() {
  const t = useTranslations('news');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);

  const { data, isFetching } = useQuery({
    queryKey: ['news-list'],
    queryFn: () => newsResource(api).list({ page: 1, pageSize: 30 }),
  });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold text-brand-green">{t('title')}</h1>
        <p className="text-ink-muted text-sm mt-1">{t('subtitle')}</p>
      </header>

      {isFetching && <p className="text-ink-muted text-sm">{t('loading')}</p>}

      <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data?.items.map((n) => (
          <li key={n.id} className="card hover:shadow-popover transition-shadow">
            <Link href={`/news/${n.slug}`} className="block space-y-3">
              {n.coverUrl ? (
                <div className="relative w-full h-40 rounded-xl overflow-hidden bg-surface-border">
                  <Image
                    src={n.coverUrl}
                    alt=""
                    fill
                    className="object-cover"
                    sizes="(max-width:768px) 100vw, 50vw"
                  />
                </div>
              ) : null}
              <h2 className="font-bold text-lg text-brand-green">{n.title}</h2>
              <p className="text-sm text-ink-muted">
                {new Date(n.publishedAt).toLocaleDateString(intlLocale, { dateStyle: 'medium' })}
              </p>
            </Link>
          </li>
        ))}
      </ul>

      {data && data.items.length === 0 && <p className="text-ink-muted">{t('empty')}</p>}
    </div>
  );
}
