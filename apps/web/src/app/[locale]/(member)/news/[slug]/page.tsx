'use client';

import { useQuery } from '@tanstack/react-query';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';

import { news as newsResource } from '@alumni/sdk';

import { Link } from '@/i18n/routing';
import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';

export default function NewsArticlePage() {
  const t = useTranslations('news');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);
  const params = useParams();
  const slug = (params?.slug as string) ?? '';

  const { data, isError } = useQuery({
    queryKey: ['news-article', slug],
    queryFn: () => newsResource(api).bySlug(slug),
    enabled: !!slug,
  });

  if (isError) {
    return (
      <div className="card text-ink-muted">
        {t('notFound')}{' '}
        <Link href="/news" className="text-brand-green underline">
          {t('back')}
        </Link>
      </div>
    );
  }

  if (!data) return <p className="text-ink-muted">{t('loading')}</p>;

  return (
    <article className="space-y-6 max-w-3xl mx-auto">
      <Link href="/news" className="text-sm text-brand-green hover:underline">
        ← {t('back')}
      </Link>
      {data.coverUrl ? (
        <div className="relative w-full h-56 rounded-2xl overflow-hidden bg-surface-border">
          <Image
            src={data.coverUrl}
            alt=""
            fill
            className="object-cover"
            sizes="(max-width:768px) 100vw, 720px"
          />
        </div>
      ) : null}
      <header>
        <h1 className="text-2xl md:text-3xl font-bold text-brand-green">{data.title}</h1>
        <p className="text-sm text-ink-muted mt-2">
          {new Date(data.publishedAt).toLocaleDateString(intlLocale, { dateStyle: 'long' })} ·{' '}
          {data.authorName}
        </p>
      </header>
      <div className="text-ink-2 whitespace-pre-wrap">{data.body}</div>
    </article>
  );
}
