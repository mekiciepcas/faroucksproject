'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

import { auth } from '@alumni/sdk';
import { RegisterDtoSchema, type RegisterDto } from '@alumni/types';

import { LanguageSwitcher } from '@/components/language-switcher';
import { api, apiBaseUrl } from '@/lib/api';

export default function SignUpPage() {
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, formState, setValue } = useForm<RegisterDto>({
    resolver: zodResolver(RegisterDtoSchema),
    defaultValues: { acceptTerms: true, locale: locale as RegisterDto['locale'] },
  });

  useEffect(() => {
    setValue('locale', locale as RegisterDto['locale']);
  }, [locale, setValue]);

  const onSubmit = handleSubmit(async (data) => {
    setError(null);
    try {
      await auth(api).register(data);
      setDone(true);
    } catch (e) {
      // Do not use `instanceof HTTPError` — Next can bundle multiple `ky` copies and the check fails.
      const res =
        typeof e === 'object' && e !== null && 'response' in e
          ? (e as { response: unknown }).response
          : null;
      if (res instanceof Response) {
        const body = (await res.json().catch(() => null)) as { message?: string } | null;
        setError(body?.message ?? `Registration failed (${res.status})`);
        return;
      }
      const msg = e instanceof Error ? e.message : String(e);
      if (msg === 'Failed to fetch' || msg.includes('NetworkError') || msg.includes('fetch')) {
        setError(
          `Cannot reach the API at ${apiBaseUrl}. Start the API (e.g. pnpm dev) and set NEXT_PUBLIC_API_URL in apps/web/.env.local if it differs.`,
        );
      } else {
        setError(msg || 'Registration failed');
      }
    }
  });

  if (done) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6">
        <div className="card max-w-md text-center">
          <h1 className="text-2xl font-bold text-brand-green mb-3">{t('accountCreatedTitle')}</h1>
          <p>{t('verifyEmail')}</p>
          <p className="text-sm text-ink-muted mt-2">{t('awaitingApproval')}</p>
          <Link href="/auth/sign-in" className="btn-secondary mt-6 inline-flex">
            {t('signIn')}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-ivoire-subtle px-6 py-12 relative">
      <div className="absolute right-4 top-4">
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-lg card">
        <h1 className="text-2xl font-bold text-brand-green mb-6">{t('signUp')}</h1>
        <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="firstName">
              {t('firstName')}
            </label>
            <input id="firstName" className="input" {...register('firstName')} />
          </div>
          <div>
            <label className="label" htmlFor="lastName">
              {t('lastName')}
            </label>
            <input id="lastName" className="input" {...register('lastName')} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="email">
              {t('email')}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="input"
              {...register('email')}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="password">
              {t('password')}
            </label>
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              className="input"
              {...register('password')}
            />
          </div>
          <div>
            <label className="label" htmlFor="program">
              {t('program')}
            </label>
            <select id="program" className="input" {...register('program')}>
              <option value="2iE">2iE</option>
              <option value="EIER-ESTHER">EIER-ESTHER</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="graduationYear">
              {t('graduationYear')}{' '}
              <span className="text-ink-muted text-xs">({t('optional')})</span>
            </label>
            <input
              id="graduationYear"
              type="number"
              min={1970}
              max={new Date().getFullYear() + 10}
              className="input"
              {...register('graduationYear', {
                setValueAs: (v) =>
                  v === '' || v === null || v === undefined ? undefined : Number(v),
              })}
            />
          </div>

          <label className="sm:col-span-2 flex items-start gap-2 text-sm text-ink-2">
            <input type="checkbox" className="mt-1" {...register('acceptTerms')} />
            <span>{t('acceptTerms')}</span>
          </label>
          {formState.errors.acceptTerms && (
            <p role="alert" className="sm:col-span-2 text-sm text-red-600">
              {formState.errors.acceptTerms.message}
            </p>
          )}

          {Object.entries(formState.errors)
            .filter(([key]) => key !== 'acceptTerms')
            .map(([key, err]) => (
              <p key={key} role="alert" className="sm:col-span-2 text-sm text-red-600">
                {key}: {err?.message?.toString() ?? 'Invalid'}
              </p>
            ))}

          {error && (
            <p role="alert" className="sm:col-span-2 text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="btn-primary sm:col-span-2"
            disabled={formState.isSubmitting}
          >
            {formState.isSubmitting ? '…' : t('signUp')}
          </button>
        </form>
        <p className="mt-4 text-sm text-ink-muted">
          {t('alreadyRegistered')}{' '}
          <Link href="/auth/sign-in" className="text-brand-green hover:underline">
            {t('signIn')}
          </Link>
        </p>
      </div>
    </main>
  );
}
