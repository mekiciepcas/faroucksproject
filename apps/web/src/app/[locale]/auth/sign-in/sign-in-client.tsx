'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

import { auth } from '@alumni/sdk';
import { LoginDtoSchema, type LoginDto } from '@alumni/types';

import { LanguageSwitcher } from '@/components/language-switcher';
import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';

export function SignInClient() {
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [needs2FA, setNeeds2FA] = useState(false);
  const setSession = useAuthStore((s) => s.setSession);

  useEffect(() => {
    if (searchParams.get('pendingOAuth') === '1') setNotice(t('oauthPendingHint'));
    else if (searchParams.get('suspendedOAuth') === '1') setNotice(t('oauthSuspendedHint'));
    else if (searchParams.get('pendingSession') === '1') setNotice(t('awaitingApproval'));
    else if (searchParams.get('suspendedSession') === '1') setNotice(t('oauthSuspendedHint'));
  }, [searchParams, t]);

  const { register, handleSubmit, formState } = useForm<LoginDto>({
    resolver: zodResolver(LoginDtoSchema),
  });

  const onSubmit = handleSubmit(async (data) => {
    setError(null);
    try {
      const res = (await auth(api).login(data)) as unknown as { accessToken: string; user: never };
      setSession({ accessToken: res.accessToken, user: res.user });
      const next = new URLSearchParams(window.location.search).get('next') ?? '/home';
      router.push(next);
    } catch (e) {
      const msg = (
        e as { response?: { json?: () => Promise<{ code?: string; message?: string }> } }
      ).response;
      try {
        const json = msg ? await msg.json?.() : undefined;
        if (json?.code === 'TWO_FACTOR_REQUIRED') {
          setNeeds2FA(true);
          return;
        }
        if (json?.code === 'AWAITING_APPROVAL') {
          setError(t('awaitingApproval'));
          return;
        }
        setError(json?.message ?? t('signInFailed'));
      } catch {
        setError(t('signInFailed'));
      }
    }
  });

  const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

  return (
    <main className="min-h-screen flex items-center justify-center bg-ivoire-subtle px-6 relative">
      <div className="absolute right-4 top-4">
        <LanguageSwitcher />
      </div>
      <div className="w-full max-w-md card">
        <h1 className="text-2xl font-bold text-brand-green mb-1">{t('signIn')}</h1>
        <p className="text-sm text-ink-muted mb-6">{t('welcomeSubtitle')}</p>

        {notice ? (
          <p
            className="text-sm text-ink-2 border border-brand-orange/30 bg-brand-orange/10 rounded-xl p-3 mb-4"
            role="status"
          >
            {notice}
          </p>
        ) : null}

        <a href={`${apiBase}/auth/oauth/google`} className="btn-secondary w-full mb-2">
          {t('withGoogle')}
        </a>
        <a href={`${apiBase}/auth/oauth/linkedin`} className="btn-secondary w-full mb-6">
          {t('withLinkedIn')}
        </a>

        <div className="relative mb-6">
          <div className="border-t border-surface-border" />
          <span className="absolute inset-x-0 -top-2 mx-auto w-fit bg-white px-2 text-xs text-ink-muted">
            — ou —
          </span>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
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
          <div>
            <label className="label" htmlFor="password">
              {t('password')}
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className="input"
              {...register('password')}
            />
          </div>

          {needs2FA && (
            <div>
              <label className="label" htmlFor="2fa">
                {t('twoFactor')}
              </label>
              <input
                id="2fa"
                inputMode="numeric"
                maxLength={6}
                className="input tracking-widest"
                {...register('twoFactorCode')}
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button className="btn-primary w-full" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? tCommon('ellipsis') : t('signIn')}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-sm">
          <Link href="/auth/reset" className="text-brand-green hover:underline">
            {t('forgotPassword')}
          </Link>
          <Link href="/auth/sign-up" className="text-brand-green hover:underline">
            {t('signUp')}
          </Link>
        </div>
      </div>
    </main>
  );
}
