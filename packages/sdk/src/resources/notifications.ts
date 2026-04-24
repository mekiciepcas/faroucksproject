import type { Notification, NotificationQuery } from '@alumni/types';

import type { AlumniClient } from '../client';

const qs = (q: Record<string, unknown>) =>
  new URLSearchParams(
    Object.entries(q).reduce<Record<string, string>>((acc, [k, v]) => {
      if (v !== undefined && v !== null && v !== '') acc[k] = String(v);
      return acc;
    }, {}),
  ).toString();

export const notifications = (c: AlumniClient) => ({
  list: (query: Partial<NotificationQuery> = {}) =>
    c.request<{ items: Notification[]; unreadCount: number; total: number; page: number; pageSize: number; totalPages: number }>(
      `notifications?${qs(query)}`,
    ),
  markRead: (id: string) => c.request<{ ok: true }>(`notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => c.request<{ ok: true }>('notifications/read-all', { method: 'PATCH' }),
  unreadCount: () => c.request<{ count: number }>('notifications/unread-count'),
});
