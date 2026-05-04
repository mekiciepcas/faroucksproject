'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, ExternalLink, MapPin } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import { opportunities as opportunitiesResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';
import { browserLocaleTag } from '@/lib/intl-locale';

export default function OpportunityDetailPage() {
  const t = useTranslations('opportunities');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);
  const params = useParams<{ id: string }>();
  const id = params?.id ?? '';
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();

  const detail = useQuery({
    queryKey: ['opportunity', id],
    queryFn: () => opportunitiesResource(api).get(id),
    enabled: !!id,
  });

  const myApp = useQuery({
    queryKey: ['opportunity-my-application', id],
    queryFn: () => opportunitiesResource(api).myApplicationFor(id),
    enabled: !!id && !!user && user.status === 'ACTIVE',
  });

  const apply = useMutation({
    mutationFn: (vars: { coverLetter?: string; cvUrl?: string }) =>
      opportunitiesResource(api).apply(id, {
        coverLetter: vars.coverLetter,
        cvUrl: vars.cvUrl,
        acknowledgedDataNotice: true,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['opportunity-my-application', id] }),
  });

  const withdraw = useMutation({
    mutationFn: (applicationId: string) =>
      opportunitiesResource(api).withdrawApplication(applicationId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['opportunity-my-application', id] }),
  });

  const [coverLetter, setCoverLetter] = useState('');
  const [cvUrl, setCvUrl] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);

  if (!detail.data) return <main className="p-6 text-ink-muted">…</main>;
  const o = detail.data;

  const isAuthor = user?.id === o.author.id;
  const canApply = !!user && user.status === 'ACTIVE' && !isAuthor;
  const existing = myApp.data;
  const alreadyApplied = !!existing && existing.status !== 'WITHDRAWN';

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="card space-y-3">
        <div className="flex items-center gap-2">
          <span className="badge bg-brand-green/10 text-brand-green">{o.type}</span>
          <span className="text-xs text-ink-muted">{o.country}</span>
          <span className="text-xs text-ink-muted ml-auto">
            {new Date(o.publishedAt).toLocaleDateString(intlLocale)}
          </span>
        </div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-brand-green" />
          {o.title}
        </h1>
        <div className="text-sm text-ink-2">
          {o.company} · <MapPin className="inline h-3.5 w-3.5" /> {o.location}
        </div>
        <p className="whitespace-pre-wrap text-sm">{o.description}</p>

        {o.applyUrl ? (
          <a
            href={o.applyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary inline-flex w-fit text-sm py-2 px-3"
          >
            <ExternalLink className="h-4 w-4" /> {t('externalApply')}
          </a>
        ) : null}
      </div>

      {/* Application section */}
      {canApply ? (
        <div className="card space-y-3">
          <h2 className="text-lg font-semibold">{t('applyTitle')}</h2>

          {alreadyApplied && existing ? (
            <div className="space-y-2">
              <p className="text-sm">
                {t('applyAlready')} —{' '}
                <span className="badge bg-brand-green/10 text-brand-green">{existing.status}</span>
              </p>
              {existing.adminNote ? (
                <p className="text-sm text-ink-muted">{existing.adminNote}</p>
              ) : null}
              {existing.status === 'NEW' || existing.status === 'REVIEWED' ? (
                <button
                  className="btn-ghost text-sm py-2 px-3"
                  disabled={withdraw.isPending}
                  onClick={() => withdraw.mutate(existing.id)}
                >
                  {t('withdraw')}
                </button>
              ) : null}
            </div>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!acknowledged) return;
                apply.mutate({
                  coverLetter: coverLetter || undefined,
                  cvUrl: cvUrl || undefined,
                });
              }}
            >
              <p className="text-xs text-ink-muted">{t('applyDataNotice')}</p>
              <label className="block text-sm">
                <span className="block text-xs text-ink-muted">{t('applyCoverLetterLabel')}</span>
                <textarea
                  className="input w-full"
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  rows={4}
                  maxLength={4000}
                />
              </label>
              <label className="block text-sm">
                <span className="block text-xs text-ink-muted">{t('applyCvUrlLabel')}</span>
                <input
                  className="input w-full"
                  type="url"
                  value={cvUrl}
                  onChange={(e) => setCvUrl(e.target.value)}
                />
              </label>
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                />
                <span>{t('applyDataNoticeConfirm')}</span>
              </label>
              <button
                type="submit"
                disabled={!acknowledged || apply.isPending}
                className="btn-primary text-sm py-2 px-4"
              >
                {apply.isPending ? t('applySubmitting') : t('applySubmit')}
              </button>
              {apply.isError ? (
                <p className="text-sm text-red-700">{(apply.error as Error)?.message ?? 'Error'}</p>
              ) : null}
            </form>
          )}
        </div>
      ) : null}
    </div>
  );
}
