'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { mentoring as mentoringResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';
import { useAuthStore } from '@/lib/auth-store';

export default function MentoringRequestsPage() {
  const t = useTranslations('mentoring');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();

  const { data } = useQuery({
    queryKey: ['mentoring-requests'],
    queryFn: () => mentoringResource(api).myRequests(),
  });

  const addProgress = useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) =>
      mentoringResource(api).addProgress(id, { body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mentoring-requests'] }),
  });

  const rate = useMutation({
    mutationFn: ({ id, rating, feedback }: { id: string; rating: number; feedback?: string }) =>
      mentoringResource(api).rate(id, { rating, feedback }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mentoring-requests'] }),
  });

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold text-brand-green">{t('requestsTitle')}</h1>
      </header>

      <ul className="space-y-6">
        {(data ?? []).map((r) => (
          <li key={r.id} className="card space-y-4">
            <div className="flex flex-wrap gap-2 text-sm">
              <span className="badge bg-brand-green/10 text-brand-green">{r.status}</span>
              <span className="text-ink-muted">
                {r.mentor ? `${r.mentor.fullName} ↔ ${r.mentee.fullName}` : r.mentee.fullName}
              </span>
            </div>
            <p className="text-sm text-ink-2">
              <strong>{r.fieldOfInterest}</strong> ·{' '}
              {t('durationMonths', { months: r.durationMonths })}
            </p>
            <p className="text-sm whitespace-pre-wrap text-ink-muted">{r.objectives}</p>

            <section>
              <h3 className="text-sm font-semibold mb-2">{t('progressTitle')}</h3>
              <ul className="space-y-2 mb-3">
                {r.progressEntries.map((e) => (
                  <li key={e.id} className="text-sm border-l-2 border-brand-orange pl-3">
                    <span className="text-ink-muted text-xs">
                      {e.author.fullName} · {new Date(e.createdAt).toLocaleString(intlLocale)}
                    </span>
                    <p className="text-ink-2 whitespace-pre-wrap">{e.body}</p>
                  </li>
                ))}
              </ul>
              {r.status !== 'COMPLETED' && r.status !== 'DECLINED' && (
                <ProgressForm
                  onSubmit={(body) => addProgress.mutate({ id: r.id, body })}
                  disabled={addProgress.isPending}
                  placeholder={t('progressPlaceholder')}
                  submitLabel={t('progressSend')}
                />
              )}
            </section>

            {user?.id === r.mentee.id && r.status !== 'COMPLETED' && r.status !== 'DECLINED' && (
              <RateForm
                onSubmit={({ rating, feedback }) => rate.mutate({ id: r.id, rating, feedback })}
                disabled={rate.isPending}
                t={t}
              />
            )}

            {r.rating != null && (
              <p className="text-sm text-ink-muted">
                {t('evaluationSummary', { rating: r.rating })}
                {r.feedback ? (
                  <span className="block mt-1 whitespace-pre-wrap">{r.feedback}</span>
                ) : null}
              </p>
            )}
          </li>
        ))}
      </ul>

      {data?.length === 0 && <p className="text-ink-muted">{t('noRequests')}</p>}
    </div>
  );
}

function ProgressForm({
  onSubmit,
  disabled,
  placeholder,
  submitLabel,
}: {
  onSubmit: (body: string) => void;
  disabled: boolean;
  placeholder: string;
  submitLabel: string;
}) {
  const [body, setBody] = useState('');
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (body.trim().length < 3) return;
        onSubmit(body.trim());
        setBody('');
      }}
    >
      <textarea
        className="input min-h-[88px]"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder}
      />
      <button type="submit" className="btn-secondary self-start text-sm" disabled={disabled}>
        {submitLabel}
      </button>
    </form>
  );
}

function RateForm({
  onSubmit,
  disabled,
  t,
}: {
  onSubmit: (v: { rating: number; feedback?: string }) => void;
  disabled: boolean;
  t: ReturnType<typeof useTranslations<'mentoring'>>;
}) {
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  return (
    <form
      className="border-t border-surface-border pt-4 space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ rating, feedback: feedback.trim() || undefined });
      }}
    >
      <h3 className="text-sm font-semibold">{t('rateTitle')}</h3>
      <label className="label">{t('ratingLabel')}</label>
      <select
        className="input max-w-xs"
        value={rating}
        onChange={(e) => setRating(Number(e.target.value))}
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
      <label className="label">{t('feedbackLabel')}</label>
      <textarea
        className="input min-h-[72px]"
        value={feedback}
        onChange={(e) => setFeedback(e.target.value)}
      />
      <button type="submit" className="btn-primary text-sm" disabled={disabled}>
        {t('rateSubmit')}
      </button>
    </form>
  );
}
