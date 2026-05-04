'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import type { OpportunityApplicationStatus } from '@alumni/types';
import { opportunities as opportunitiesResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';

const SELECTABLE_STATUS: OpportunityApplicationStatus[] = [
  'NEW',
  'REVIEWED',
  'ACCEPTED',
  'REJECTED',
];

export default function AdminOpportunityApplicationsPage() {
  const t = useTranslations('admin');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);
  const params = useParams<{ id: string }>();
  const opportunityId = params?.id ?? '';
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-opportunity-applications', opportunityId],
    queryFn: () =>
      opportunitiesResource(api).adminApplications(opportunityId, { page: 1, pageSize: 200 }),
    enabled: !!opportunityId,
  });

  const update = useMutation({
    mutationFn: (vars: { id: string; status: OpportunityApplicationStatus; adminNote?: string }) =>
      opportunitiesResource(api).adminUpdateApplication(vars.id, {
        status: vars.status as Exclude<OpportunityApplicationStatus, 'WITHDRAWN'>,
        adminNote: vars.adminNote,
      }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['admin-opportunity-applications', opportunityId] }),
  });

  const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">{t('opportunitiesApplicationsTitle')}</h1>
          {data?.opportunity ? (
            <p className="text-sm text-ink-muted mt-1">
              {data.opportunity.title} · {data.opportunity.company} · {data.opportunity.type} ·{' '}
              {data.total}
            </p>
          ) : null}
        </div>
        <a
          className="btn-primary text-sm"
          href={`${apiBase}/admin/opportunities/${opportunityId}/applications.csv`}
        >
          {t('csvDownload')}
        </a>
      </div>

      <p className="text-xs text-ink-muted">{t('applicantDataNotice')}</p>

      {isLoading ? (
        <p className="text-sm text-ink-muted">…</p>
      ) : data && data.items.length > 0 ? (
        <ul className="space-y-3">
          {data.items.map((a) => (
            <ApplicationCard
              key={a.id}
              row={a}
              intlLocale={intlLocale}
              t={t}
              onUpdate={(status, adminNote) => update.mutate({ id: a.id, status, adminNote })}
              isPending={update.isPending}
            />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-muted">{t('opportunitiesApplicationsEmpty')}</p>
      )}
    </div>
  );
}

function ApplicationCard({
  row,
  intlLocale,
  t,
  onUpdate,
  isPending,
}: {
  row: NonNullable<
    Awaited<ReturnType<ReturnType<typeof opportunitiesResource>['adminApplications']>>
  >['items'][number];
  intlLocale: string;
  t: ReturnType<typeof useTranslations<'admin'>>;
  onUpdate: (
    status: Exclude<OpportunityApplicationStatus, 'WITHDRAWN'>,
    adminNote?: string,
  ) => void;
  isPending: boolean;
}) {
  const [status, setStatus] = useState<Exclude<OpportunityApplicationStatus, 'WITHDRAWN'>>(
    row.status === 'WITHDRAWN'
      ? 'NEW'
      : (row.status as Exclude<OpportunityApplicationStatus, 'WITHDRAWN'>),
  );
  const [note, setNote] = useState(row.adminNote ?? '');
  const snap = row.snapshot as Record<string, string | number | null | undefined>;

  return (
    <li className="card space-y-3">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <div className="font-semibold">{row.user.fullName}</div>
          <div className="text-sm text-ink-muted break-all">{row.user.email}</div>
          <div className="text-xs text-ink-muted">
            {new Date(row.createdAt).toLocaleString(intlLocale)}
          </div>
        </div>
        <span
          className={`badge ${
            row.status === 'WITHDRAWN'
              ? 'bg-surface text-ink-2'
              : 'bg-brand-green/10 text-brand-green'
          }`}
        >
          {row.status}
        </span>
      </div>

      <dl className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
        <Field label={t('colProgram')} value={String(snap.program ?? '')} />
        <Field label={t('colGraduationYear')} value={String(snap.graduationYear ?? '')} />
        <Field label={t('colCountry')} value={String(snap.country ?? '')} />
        <Field label={t('colPhone')} value={String(snap.phone ?? t('phoneNotShared'))} />
      </dl>

      {row.coverLetter ? (
        <div>
          <div className="text-xs font-semibold text-ink-muted mb-1">
            {t('applicationCoverLetter')}
          </div>
          <p className="text-sm whitespace-pre-wrap">{row.coverLetter}</p>
        </div>
      ) : null}

      {row.cvUrl ? (
        <div>
          <div className="text-xs font-semibold text-ink-muted mb-1">{t('applicationCv')}</div>
          <a
            href={row.cvUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-brand-green hover:underline break-all"
          >
            {row.cvUrl}
          </a>
        </div>
      ) : null}

      {row.status !== 'WITHDRAWN' ? (
        <div className="flex flex-wrap gap-2 items-end">
          <label className="block text-sm">
            <span className="block text-xs text-ink-muted">
              {t('applicationStatusPlaceholder')}
            </span>
            <select
              className="input"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as Exclude<OpportunityApplicationStatus, 'WITHDRAWN'>)
              }
            >
              {SELECTABLE_STATUS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm flex-1 min-w-[240px]">
            <span className="block text-xs text-ink-muted">{t('applicationAdminNote')}</span>
            <input
              className="input w-full"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={2000}
            />
          </label>
          <button
            className="btn-primary text-sm py-2 px-3"
            disabled={isPending}
            onClick={() => onUpdate(status, note || undefined)}
          >
            {t('applicationSaveNote')}
          </button>
        </div>
      ) : null}
    </li>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-ink-muted">{label}</div>
      <div className="font-medium break-words">{value || '—'}</div>
    </div>
  );
}
