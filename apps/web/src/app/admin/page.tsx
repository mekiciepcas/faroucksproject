'use client';

import { useQuery } from '@tanstack/react-query';

import { admin as adminResource, settings as settingsResource } from '@alumni/sdk';

import { api } from '@/lib/api';

export default function AdminHome() {
  const { data: report } = useQuery({
    queryKey: ['admin-collection'],
    queryFn: () => adminResource(api).collectionReport(),
  });
  const { data: pending } = useQuery({
    queryKey: ['admin-pending'],
    queryFn: () => adminResource(api).users({ status: 'PENDING', page: 1, pageSize: 1 }),
  });
  const { data: settings } = useQuery({
    queryKey: ['settings-public'],
    queryFn: () => settingsResource(api).public(),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Vue d&rsquo;ensemble</h1>

      {settings?.membershipFeeFcfa == null && (
        <div className="card border-brand-orange/40 bg-brand-orange/10">
          <h2 className="font-semibold text-brand-orange-text">Action requise</h2>
          <p className="text-sm text-ink-2 mt-1">
            La cotisation annuelle n&rsquo;est pas encore définie. Validez le montant à l&rsquo;Assemblée Générale puis enregistrez-le dans
            <span className="mx-1 px-1.5 py-0.5 rounded bg-white border border-surface-border font-mono text-xs">membership_fee_fcfa</span>
            depuis la page Paramètres.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card"><div className="text-sm text-ink-muted">Total collecté</div><div className="text-2xl font-bold">{(report?.totalCollectedFcfa ?? 0).toLocaleString('fr-FR')} FCFA</div></div>
        <div className="card"><div className="text-sm text-ink-muted">Cotisations payées</div><div className="text-2xl font-bold">{report?.membershipPaidCount ?? 0}</div></div>
        <div className="card"><div className="text-sm text-ink-muted">Tickets gala</div><div className="text-2xl font-bold">{report?.galaTicketsCount ?? 0}</div></div>
        <div className="card"><div className="text-sm text-ink-muted">Validations en attente</div><div className="text-2xl font-bold">{pending?.total ?? 0}</div></div>
      </div>
    </div>
  );
}
