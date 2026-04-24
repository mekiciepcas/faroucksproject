'use client';

import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { admin as adminResource } from '@alumni/sdk';

import { api } from '@/lib/api';

export default function AdminUsersPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'PENDING' | 'ACTIVE' | 'SUSPENDED' | ''>('');

  const { data } = useQuery({
    queryKey: ['admin-users', q, status],
    queryFn: () => adminResource(api).users({ q: q || undefined, status: status || undefined, page: 1, pageSize: 100 }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Membres</h1>
      <div className="flex flex-wrap gap-3">
        <input className="input w-72" placeholder="Rechercher…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-48" value={status} onChange={(e) => setStatus(e.target.value as never)}>
          <option value="">Tous statuts</option>
          <option value="PENDING">En attente</option>
          <option value="ACTIVE">Actif</option>
          <option value="SUSPENDED">Suspendu</option>
        </select>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-ink-muted">
            <tr>
              <th className="py-2">Nom</th>
              <th>E-mail</th>
              <th>Rôle</th>
              <th>Statut</th>
              <th>Cotisation</th>
              <th>Inscrit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {data?.items.map((u) => (
              <tr key={u.id}>
                <td className="py-2 font-medium">{u.firstName} {u.lastName}</td>
                <td>{u.email}</td>
                <td><span className="badge bg-surface text-ink-2">{u.role}</span></td>
                <td><span className={`badge ${u.status === 'ACTIVE' ? 'badge-success' : u.status === 'PENDING' ? 'badge-warning' : 'bg-red-100 text-red-700'}`}>{u.status}</span></td>
                <td>{u.membershipActive ? '✅' : '—'}</td>
                <td>{new Date(u.createdAt).toLocaleDateString('fr-FR')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
