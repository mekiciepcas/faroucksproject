'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Camera, Lock } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { me as meResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';

const VISIBILITY_OPTIONS = ['ALL', 'CONNECTIONS', 'HIDDEN'] as const;

export default function ProfilePage() {
  const t = useTranslations('profile');
  const tFields = useTranslations('profile.fields');
  const tCommon = useTranslations('common');
  const tLB = useTranslations('lowBandwidth');
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);

  const { data: profile } = useQuery({
    queryKey: ['my-profile'],
    queryFn: () => meResource(api).profile(),
  });

  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState<Record<string, unknown>>({});

  const update = useMutation({
    mutationFn: () => meResource(api).updateProfile(form as never),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-profile'] });
      setEdit(false);
    },
  });

  const updatePrivacy = useMutation({
    mutationFn: (dto: {
      phoneVisibility?: string;
      emailVisibility?: string;
      lowBandwidthMode?: boolean;
      opportunityAlertsEmail?: boolean;
    }) => meResource(api).updatePrivacy(dto as never),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-profile'] }),
  });

  const uploadPhoto = useMutation({
    mutationFn: (file: File) => meResource(api).uploadPhoto(file),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-profile'] }),
  });

  if (!profile) return <p className="text-ink-muted">{tCommon('loading')}</p>;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <header className="flex items-center gap-4">
        <label className="relative h-20 w-20 rounded-full overflow-hidden bg-surface-border cursor-pointer group">
          {profile.photoUrl ? (
            <Image src={profile.photoUrl} alt="" fill sizes="80px" className="object-cover" />
          ) : null}
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white">
            <Camera className="h-5 w-5" />
          </div>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) uploadPhoto.mutate(file);
            }}
          />
        </label>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-brand-green">
            {user?.firstName} {user?.lastName}
          </h1>
          <p className="text-ink-muted">{profile.title ?? '—'}</p>
          {user?.membershipActive ? (
            <span className="badge-success mt-1 inline-flex">{t('membership.active')}</span>
          ) : (
            <span className="badge-warning mt-1 inline-flex">
              {t('membership.renewalRequired')}
            </span>
          )}
        </div>
      </header>

      {/* Privacy block - prominent (FSD Expert Note 3) */}
      <section className="card">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Lock className="h-5 w-5 text-brand-orange" />
          {t('privacy.title')}
        </h2>
        <p className="text-sm text-ink-muted mt-1">{t('privacy.hiddenByDefault')}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="label">{t('privacy.phoneVisibility')}</label>
            <select
              className="input"
              defaultValue={profile.phoneVisibility}
              onChange={(e) => updatePrivacy.mutate({ phoneVisibility: e.target.value })}
            >
              {VISIBILITY_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {t(`privacy.options.${v}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">{t('privacy.emailVisibility')}</label>
            <select
              className="input"
              defaultValue={profile.emailVisibility}
              onChange={(e) => updatePrivacy.mutate({ emailVisibility: e.target.value })}
            >
              {VISIBILITY_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {t(`privacy.options.${v}`)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="mt-6 flex items-start gap-2">
          <input
            type="checkbox"
            className="mt-1"
            defaultChecked={profile.lowBandwidthMode}
            onChange={(e) => updatePrivacy.mutate({ lowBandwidthMode: e.target.checked })}
          />
          <span>
            <strong>{tLB('label')}</strong>
            <span className="block text-sm text-ink-muted">{tLB('help')}</span>
          </span>
        </label>

        <label className="mt-4 flex items-start gap-2">
          <input
            type="checkbox"
            className="mt-1"
            defaultChecked={
              'opportunityAlertsEmail' in profile
                ? (profile as { opportunityAlertsEmail: boolean }).opportunityAlertsEmail
                : false
            }
            onChange={(e) => updatePrivacy.mutate({ opportunityAlertsEmail: e.target.checked })}
          />
          <span className="text-sm text-ink-2">{t('privacy.opportunityAlertsEmail')}</span>
        </label>
      </section>

      <section className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">{t('professional')}</h2>
          {!edit ? (
            <button
              onClick={() => {
                setEdit(true);
                setForm({ ...profile });
              }}
              className="btn-ghost text-sm"
            >
              {t('edit')}
            </button>
          ) : null}
        </div>

        {!edit ? (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <Row k={tFields('title')} v={profile.title} />
            <Row k={tFields('employer')} v={profile.employer} />
            <Row k={tFields('city')} v={profile.city} />
            <Row k={tFields('country')} v={profile.country} />
            <Row k={tFields('program')} v={profile.program} />
            <Row k={tFields('graduationYear')} v={profile.graduationYear} />
            <Row k={tFields('fieldOfStudy')} v={profile.fieldOfStudy} />
            <Row k={tFields('linkedinUrl')} v={profile.linkedinUrl} />
          </dl>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              update.mutate();
            }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          >
            {(
              [
                'title',
                'employer',
                'city',
                'country',
                'fieldOfStudy',
                'linkedinUrl',
                'phone',
              ] as const
            ).map((k) => (
              <div key={k}>
                <label className="label" htmlFor={k}>
                  {tFields(k)}
                </label>
                <input
                  id={k}
                  className="input"
                  defaultValue={(profile[k] as string) ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))}
                />
              </div>
            ))}
            <div className="sm:col-span-2 flex gap-2">
              <button type="submit" className="btn-primary">
                {tCommon('save')}
              </button>
              <button type="button" onClick={() => setEdit(false)} className="btn-ghost">
                {tCommon('cancel')}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* GDPR controls */}
      <section className="card">
        <h2 className="text-lg font-semibold">{t('gdprTitle')}</h2>
        <p className="text-sm text-ink-muted mt-1">{t('gdprIntro')}</p>
        <div className="flex flex-wrap gap-2 mt-3">
          <a
            href={`${process.env.NEXT_PUBLIC_API_URL}/me/export`}
            className="btn-secondary text-sm"
          >
            {t('exportMyData')}
          </a>
          <button
            type="button"
            className="btn-ghost text-sm text-red-600 hover:bg-red-50"
            onClick={async () => {
              if (!confirm(t('deleteConfirm'))) return;
              await meResource(api).deleteAccount();
              window.location.href = '/';
            }}
          >
            {t('deleteMyAccount')}
          </button>
        </div>
      </section>
    </div>
  );
}

function Row({ k, v }: { k: string; v: unknown }) {
  return (
    <div>
      <dt className="text-ink-muted">{k}</dt>
      <dd className="font-medium">{(v as string) ?? '—'}</dd>
    </div>
  );
}
