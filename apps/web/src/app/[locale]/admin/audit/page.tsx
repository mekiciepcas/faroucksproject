'use client';

import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';

import { admin as adminResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { browserLocaleTag } from '@/lib/intl-locale';

export default function AuditPage() {
  const t = useTranslations('admin');
  const locale = useLocale();
  const intlLocale = browserLocaleTag(locale);

  const { data } = useQuery({
    queryKey: ['admin-audit'],
    queryFn: () => adminResource(api).auditLog({ page: 1, pageSize: 100 }),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t('auditTitle')}</h1>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-ink-muted">
            <tr>
              <th className="py-2">{t('auditColDate')}</th>
              <th>{t('auditColAction')}</th>
              <th>{t('auditColEntity')}</th>
              <th>{t('auditColId')}</th>
              <th>{t('auditColActor')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {data?.items.map((row) => (
              <tr key={row.id}>
                <td className="py-2">{new Date(row.createdAt).toLocaleString(intlLocale)}</td>
                <td>
                  <code className="text-xs">{row.action}</code>
                </td>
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
