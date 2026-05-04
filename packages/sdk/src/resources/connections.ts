import type { ConnectionInviteDto } from '@alumni/types';

import type { AlumniClient } from '../client';

export const connections = (c: AlumniClient) => ({
  list: () => c.request<unknown[]>('connections'),
  pendingIncoming: () => c.request<unknown[]>('connections/pending/incoming'),
  pendingOutgoing: () => c.request<unknown[]>('connections/pending/outgoing'),
  suggestions: () => c.request<unknown[]>('connections/suggestions'),
  invite: (dto: ConnectionInviteDto) =>
    c.request<{ id: string; status: string }>('connections/invites', { method: 'POST', json: dto }),
  accept: (inviteId: string) =>
    c.request<{ ok: true }>(`connections/invites/${inviteId}/accept`, { method: 'POST' }),
  reject: (inviteId: string) =>
    c.request<{ ok: true }>(`connections/invites/${inviteId}/reject`, { method: 'POST' }),
});
