import type { SendMessageDto } from '@alumni/types';

import type { AlumniClient } from '../client';

export const messaging = (c: AlumniClient) => ({
  conversations: () => c.request<unknown[]>('messaging/conversations'),
  messages: (conversationId: string) =>
    c.request<unknown[]>(`messaging/conversations/${conversationId}/messages`),
  send: (dto: SendMessageDto) =>
    c.request<{ id: string; conversationId: string; createdAt: string }>('messaging/send', {
      method: 'POST',
      json: dto,
    }),
  markRead: (conversationId: string) =>
    c.request<{ ok: true }>(`messaging/conversations/${conversationId}/read`, { method: 'POST' }),
});
