'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { admin as adminResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';

export default function AdminUsersPage() {
  const t = useTranslations('admin');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'PENDING' | 'ACTIVE' | 'SUSPENDED' | ''>('');

  const { data } = useQuery({
    queryKey: ['admin-users', q, status],
    queryFn: () =>
      adminResource(api).users({
        q: q || undefined,
        status: status || undefined,
        page: 1,
        pageSize: 100,
      }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('usersTitle')}</h1>
      <div className="flex flex-wrap gap-3">
        <input
          className="input w-72"
          placeholder={t('searchUsersPlaceholder')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          className="input w-48"
          value={status}
          onChange={(e) => setStatus(e.target.value as never)}
        >
          <option value="">{t('statusAll')}</option>
          <option value="PENDING">{t('statusPending')}</option>
          <option value="ACTIVE">{t('statusActive')}</option>
          <option value="SUSPENDED">{t('statusSuspended')}</option>
        </select>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-ink-muted">
            <tr>
              <th className="py-2">{t('colName')}</th>
              <th>{t('colEmail')}</th>
              <th>{t('colRole')}</th>
              <th>{t('colStatus')}</th>
              <th>{t('colMembership')}</th>
              <th>{t('colRegistered')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {data?.items.map((u) => (
              <tr key={u.id}>
                <td className="py-2 font-medium">
                  {u.firstName} {u.lastName}
                </td>
                <td>{u.email}</td>
                <td>
                  <span className="badge bg-surface text-ink-2">{u.role}</span>
                </td>
                <td>
                  <span
                    className={`badge ${u.status === 'ACTIVE' ? 'badge-success' : u.status === 'PENDING' ? 'badge-warning' : 'bg-red-100 text-red-700'}`}
                  >
                    {u.status}
                  </span>
                </td>
                <td>{u.membershipActive ? '✅' : '—'}</td>
                <td>{new Date(u.createdAt).toLocaleDateString(intlLocale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
