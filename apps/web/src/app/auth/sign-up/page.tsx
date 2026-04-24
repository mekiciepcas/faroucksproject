'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { auth } from '@alumni/sdk';
import { RegisterDtoSchema, type RegisterDto } from '@alumni/types';

import { api } from '@/lib/api';

export default function SignUpPage() {
  const t = useTranslations('auth');
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, formState } = useForm<RegisterDto>({
    resolver: zodResolver(RegisterDtoSchema),
    defaultValues: { acceptTerms: true as never },
  });

  const onSubmit = handleSubmit(async (data) => {
    setError(null);
    try {
      await auth(api).register(data);
      setDone(true);
    } catch (e) {
      const msg = (e as { response?: { json?: () => Promise<{ message?: string }> } }).response;
      try {
        const json = msg ? await msg.json?.() : undefined;
        setError(json?.message ?? 'Registration failed');
      } catch {
        setError('Registration failed');
      }
    }
  });

  if (done) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6">
        <div className="card max-w-md text-center">
          <h1 className="text-2xl font-bold text-brand-green mb-3">Compte créé</h1>
          <p>{t('verifyEmail')}</p>
          <p className="text-sm text-ink-muted mt-2">{t('awaitingApproval')}</p>
          <Link href="/auth/sign-in" className="btn-secondary mt-6 inline-flex">{t('signIn')}</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-ivoire-subtle px-6 py-12">
      <div className="w-full max-w-lg card">
        <h1 className="text-2xl font-bold text-brand-green mb-6">{t('signUp')}</h1>
        <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="firstName">{t('firstName')}</label>
            <input id="firstName" className="input" {...register('firstName')} />
          </div>
          <div>
            <label className="label" htmlFor="lastName">{t('lastName')}</label>
            <input id="lastName" className="input" {...register('lastName')} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="email">{t('email')}</label>
            <input id="email" type="email" autoComplete="email" className="input" {...register('email')} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="password">{t('password')}</label>
            <input id="password" type="password" autoComplete="new-password" className="input" {...register('password')} />
          </div>
          <div>
            <label className="label" htmlFor="program">{t('program')}</label>
            <select id="program" className="input" {...register('program')}>
              <option value="2iE">2iE</option>
              <option value="EIER-ESTHER">EIER-ESTHER</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="graduationYear">{t('graduationYear')}</label>
            <input id="graduationYear" type="number" min={1970} max={new Date().getFullYear()} className="input" {...register('graduationYear', { valueAsNumber: true })} />
          </div>

          <label className="sm:col-span-2 flex items-start gap-2 text-sm text-ink-2">
            <input type="checkbox" className="mt-1" defaultChecked {...register('acceptTerms')} />
            <span>{t('acceptTerms')}</span>
          </label>

          {error && <p role="alert" className="sm:col-span-2 text-sm text-red-600">{error}</p>}

          <button type="submit" className="btn-primary sm:col-span-2" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? '…' : t('signUp')}
          </button>
        </form>
        <p className="mt-4 text-sm text-ink-muted">
          Déjà inscrit ? <Link href="/auth/sign-in" className="text-brand-green hover:underline">{t('signIn')}</Link>
        </p>
      </div>
    </main>
  );
}
