'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { auth } from '@alumni/sdk';
import { LoginDtoSchema, type LoginDto } from '@alumni/types';

import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';

export default function SignInPage() {
  const t = useTranslations('auth');
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [needs2FA, setNeeds2FA] = useState(false);
  const setSession = useAuthStore((s) => s.setSession);

  const { register, handleSubmit, formState } = useForm<LoginDto>({
    resolver: zodResolver(LoginDtoSchema),
  });

  const onSubmit = handleSubmit(async (data) => {
    setError(null);
    try {
      const res = (await auth(api).login(data)) as unknown as { accessToken: string; user: never };
      setSession({ accessToken: res.accessToken, user: res.user });
      const next = new URLSearchParams(window.location.search).get('next') ?? '/dashboard';
      router.push(next);
    } catch (e) {
      const msg = (e as { response?: { json?: () => Promise<{ code?: string; message?: string }> } }).response;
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
        setError(json?.message ?? 'Sign-in failed');
      } catch {
        setError('Sign-in failed');
      }
    }
  });

  const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

  return (
    <main className="min-h-screen flex items-center justify-center bg-ivoire-subtle px-6">
      <div className="w-full max-w-md card">
        <h1 className="text-2xl font-bold text-brand-green mb-1">{t('signIn')}</h1>
        <p className="text-sm text-ink-muted mb-6">Bienvenue dans le réseau Alumni 2iE & EIER-ESTHER.</p>

        <a href={`${apiBase}/auth/oauth/google`} className="btn-secondary w-full mb-2">{t('withGoogle')}</a>
        <a href={`${apiBase}/auth/oauth/linkedin`} className="btn-secondary w-full mb-6">{t('withLinkedIn')}</a>

        <div className="relative mb-6"><div className="border-t border-surface-border" /><span className="absolute inset-x-0 -top-2 mx-auto w-fit bg-white px-2 text-xs text-ink-muted">— ou —</span></div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="email">{t('email')}</label>
            <input id="email" type="email" autoComplete="email" className="input" {...register('email')} />
          </div>
          <div>
            <label className="label" htmlFor="password">{t('password')}</label>
            <input id="password" type="password" autoComplete="current-password" className="input" {...register('password')} />
          </div>

          {needs2FA && (
            <div>
              <label className="label" htmlFor="2fa">{t('twoFactor')}</label>
              <input id="2fa" inputMode="numeric" maxLength={6} className="input tracking-widest" {...register('twoFactorCode')} />
            </div>
          )}

          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

          <button className="btn-primary w-full" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? '…' : t('signIn')}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-sm">
          <Link href="/auth/reset" className="text-brand-green hover:underline">{t('forgotPassword')}</Link>
          <Link href="/auth/sign-up" className="text-brand-green hover:underline">{t('signUp')}</Link>
        </div>
      </div>
    </main>
  );
}
