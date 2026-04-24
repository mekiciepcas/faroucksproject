'use client';

import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { admin as adminResource } from '@alumni/sdk';

import { api } from '@/lib/api';

export default function CollectionPage() {
  const { data } = useQuery({
    queryKey: ['admin-collection'],
    queryFn: () => adminResource(api).collectionReport(),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Collecte</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <div className="text-sm text-ink-muted">Total collecté</div>
          <div className="text-2xl font-bold">{(data?.totalCollectedFcfa ?? 0).toLocaleString('fr-FR')} FCFA</div>
        </div>
        <div className="card">
          <div className="text-sm text-ink-muted">Cotisations payées</div>
          <div className="text-2xl font-bold">{data?.membershipPaidCount ?? 0}</div>
        </div>
        <div className="card">
          <div className="text-sm text-ink-muted">Tickets gala</div>
          <div className="text-2xl font-bold">{data?.galaTicketsCount ?? 0}</div>
        </div>
      </div>

      <div className="card">
        <h2 className="font-semibold mb-3">Collecte par mois</h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.byMonth ?? []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="collectedFcfa" fill="#008751" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
