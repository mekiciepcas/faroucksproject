'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { admin as adminResource } from '@alumni/sdk';

import { api } from '@/lib/api';

export default function ApprovalsPage() {
  const t = useTranslations('admin');
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['admin-pending'],
    queryFn: () => adminResource(api).users({ status: 'PENDING', page: 1, pageSize: 50 }),
  });

  const approve = useMutation({
    mutationFn: (id: string) => adminResource(api).approveUser(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-pending'] }),
  });
  const suspend = useMutation({
    mutationFn: (id: string) => adminResource(api).suspendUser(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-pending'] }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('approvalsTitle')}</h1>
      {(data?.items ?? []).length === 0 ? (
        <p className="text-ink-muted">{t('approvalsEmpty')}</p>
      ) : (
        <ul className="card divide-y divide-surface-border">
          {data!.items.map((u) => (
            <li key={u.id} className="py-3 flex items-center gap-3">
              <div className="flex-1">
                <div className="font-medium">
                  {u.firstName} {u.lastName}
                </div>
                <div className="text-sm text-ink-muted">{u.email}</div>
              </div>
              <button
                type="button"
                onClick={() => approve.mutate(u.id)}
                className="btn-primary text-sm py-2 px-3"
              >
                {t('approve')}
              </button>
              <button
                type="button"
                onClick={() => suspend.mutate(u.id)}
                className="btn-ghost text-sm py-2 px-3 text-red-600 hover:bg-red-50"
              >
                {t('reject')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
