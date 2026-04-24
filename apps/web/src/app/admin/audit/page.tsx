'use client';

import { useQuery } from '@tanstack/react-query';

import { admin as adminResource } from '@alumni/sdk';

import { api } from '@/lib/api';

export default function AuditPage() {
  const { data } = useQuery({
    queryKey: ['admin-audit'],
    queryFn: () => adminResource(api).auditLog({ page: 1, pageSize: 100 }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Journal d&rsquo;audit</h1>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-ink-muted">
            <tr>
              <th className="py-2">Date</th>
              <th>Action</th>
              <th>Entité</th>
              <th>ID</th>
              <th>Acteur</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {data?.items.map((row) => (
              <tr key={row.id}>
                <td className="py-2">{new Date(row.createdAt).toLocaleString('fr-FR')}</td>
                <td><code className="text-xs">{row.action}</code></td>
                <td>{row.entity}</td>
                <td className="font-mono text-xs">{row.entityId}</td>
                <td className="font-mono text-xs">{row.actorId}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
