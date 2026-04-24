import type { AdminUsersQuery, CollectionReport } from '@alumni/types';

import type { AlumniClient } from '../client';

const qs = (q: Record<string, unknown>) =>
  new URLSearchParams(
    Object.entries(q).reduce<Record<string, string>>((acc, [k, v]) => {
      if (v !== undefined && v !== null && v !== '') acc[k] = String(v);
      return acc;
    }, {}),
  ).toString();

export interface AdminUserRow {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'MEMBER' | 'VERIFIED' | 'ADMIN';
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
  membershipActive: boolean;
}

export const admin = (c: AlumniClient) => ({
  users: (query: Partial<AdminUsersQuery> = {}) =>
    c.request<{ items: AdminUserRow[]; total: number; page: number; pageSize: number; totalPages: number }>(
      `admin/users?${qs(query)}`,
    ),
  approveUser: (id: string) =>
    c.request<{ ok: true }>(`admin/users/${id}/approve`, { method: 'PATCH' }),
  suspendUser: (id: string) =>
    c.request<{ ok: true }>(`admin/users/${id}/suspend`, { method: 'PATCH' }),
  collectionReport: () => c.request<CollectionReport>('admin/reports/collection'),
  exportCsv: (entity: 'members' | 'payments' | 'opportunities' | 'events') =>
    `admin/export/${entity}.csv`,
  auditLog: (params: { page?: number; pageSize?: number } = {}) =>
    c.request<{ items: Array<{ id: string; actorId: string; action: string; entity: string; entityId: string; createdAt: string; meta: unknown }>; total: number; page: number; pageSize: number; totalPages: number }>(
      `admin/audit-log?${qs(params)}`,
    ),
});
