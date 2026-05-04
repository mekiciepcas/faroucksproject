'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { CreditCard, FileText, Wallet } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { payments as paymentsResource, settings as settingsResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';
import { useAuthStore } from '@/lib/auth-store';

export default function PaymentsPage() {
  const t = useTranslations('payments');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);
  const user = useAuthStore((s) => s.user);

  const { data: settings } = useQuery({
    queryKey: ['settings-public'],
    queryFn: () => settingsResource(api).public(),
  });

  const { data: history } = useQuery({
    queryKey: ['payments-history'],
    queryFn: () => paymentsResource(api).history(),
  });

  const startMembership = useMutation({
    mutationFn: async (provider: 'STRIPE' | 'CINETPAY') => {
      const res = await paymentsResource(api).init({
        purpose: 'MEMBERSHIP',
        amountFcfa: settings?.membershipFeeFcfa ?? 0,
        provider,
        successUrl: `${window.location.origin}/payments?return=1`,
        cancelUrl: `${window.location.origin}/payments?cancel=1`,
      });
      if (res.redirectUrl) window.location.href = res.redirectUrl;
    },
  });

  const startGala = useMutation({
    mutationFn: async (provider: 'STRIPE' | 'CINETPAY') => {
      const res = await paymentsResource(api).init({
        purpose: 'GALA',
        amountFcfa: settings?.galaTicketFcfa ?? 0,
        provider,
      });
      if (res.redirectUrl) window.location.href = res.redirectUrl;
    },
  });

  const fee = settings?.membershipFeeFcfa;
  const galaFee = settings?.galaTicketFcfa;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl md:text-3xl font-bold text-brand-green">{t('title')}</h1>
        <p className="text-ink-muted text-sm">
          {user?.membershipActive ? (
            <span className="badge-success">{t('membership.active')}</span>
          ) : (
            <span className="badge-warning">{t('membership.expired')}</span>
          )}
        </p>
      </header>

      {/* Membership card */}
      <section className="card">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Wallet className="h-5 w-5 text-brand-orange" />
          {t('membership.title')}
        </h2>

        {fee == null ? (
          <div className="rounded-xl bg-brand-orange/10 text-brand-orange-text p-4 mt-3 text-sm">
            {t('membership.tbd')}
          </div>
        ) : (
          <>
            <p className="text-2xl font-bold mt-2">
              {t('membership.amount', { amount: fee.toLocaleString(intlLocale) })}
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              <button className="btn-primary" onClick={() => startMembership.mutate('STRIPE')}>
                <CreditCard className="h-4 w-4" /> {t('method.card')}
              </button>
              <button className="btn-secondary" onClick={() => startMembership.mutate('CINETPAY')}>
                {t('mobileMoney')}
              </button>
            </div>
          </>
        )}
      </section>

      {/* Gala card */}
      <section className="card">
        <h2 className="text-lg font-semibold">{t('gala.title')}</h2>
        <p className="text-ink-muted text-sm mt-1">{t('gala.subtitle')}</p>

        {galaFee == null ? (
          <div className="rounded-xl bg-brand-orange/10 text-brand-orange-text p-4 mt-3 text-sm">
            {t('membership.tbd')}
          </div>
        ) : (
          <>
            <p className="text-2xl font-bold mt-2">{galaFee.toLocaleString(intlLocale)} FCFA</p>
            <div className="flex flex-wrap gap-2 mt-4">
              <button className="btn-primary" onClick={() => startGala.mutate('STRIPE')}>
                <CreditCard className="h-4 w-4" /> {t('payNow')}
              </button>
              <button className="btn-secondary" onClick={() => startGala.mutate('CINETPAY')}>
                {t('mobileMoney')}
              </button>
            </div>
          </>
        )}
      </section>

      {/* Payment history */}
      <section className="card">
        <h2 className="text-lg font-semibold mb-3">{t('history')}</h2>
        {(history ?? []).length === 0 ? (
          <p className="text-ink-muted text-sm">Aucun paiement à afficher.</p>
        ) : (
          <ul className="divide-y divide-surface-border">
            {(history ?? []).map((p) => (
              <li key={p.id} className="py-3 flex items-center gap-3">
                <span className="badge bg-brand-green/10 text-brand-green">{p.purpose}</span>
                <span className="font-medium">
                  {p.amount.toLocaleString(intlLocale)} {p.currency}
                </span>
                <span className="text-sm text-ink-muted">
                  {new Date(p.createdAt).toLocaleDateString(intlLocale)}
                </span>
                <span className="ml-auto text-xs text-ink-muted">{p.status}</span>
                {p.receiptUrl && (
                  <a href={p.receiptUrl} className="btn-ghost text-sm py-1.5 px-2.5">
                    <FileText className="h-4 w-4" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-ink-muted mt-3">{t('receiptEmailed')}</p>
      </section>
    </div>
  );
}
