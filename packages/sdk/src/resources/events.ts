import type { CreateEventDto, EventQuery } from '@alumni/types';

import type { AlumniClient } from '../client';

const qs = (q: Record<string, unknown>) =>
  new URLSearchParams(
    Object.entries(q).reduce<Record<string, string>>((acc, [k, v]) => {
      if (v !== undefined && v !== null && v !== '') acc[k] = String(v);
      return acc;
    }, {}),
  ).toString();

export interface AlumniEvent {
  id: string;
  title: string;
  type: 'AG' | 'GALA' | 'WEBINAR' | 'LOCAL_MEETUP';
  startsAt: string;
  endsAt: string;
  location: string | null;
  onlineUrl: string | null;
  coverUrl: string | null;
  description: string;
  ticketPriceFcfa: number | null;
  capacity: number | null;
  registeredCount: number;
  isRegistered: boolean;
}

export const events = (c: AlumniClient) => ({
  list: (query: Partial<EventQuery> = {}) =>
    c.request<{ items: AlumniEvent[]; total: number; page: number; pageSize: number; totalPages: number }>(
      `events?${qs(query)}`,
    ),
  get: (id: string) => c.request<AlumniEvent>(`events/${id}`),
  create: (dto: CreateEventDto) => c.request<AlumniEvent>('events', { method: 'POST', json: dto }),
  register: (id: string) => c.request<{ ok: true }>(`events/${id}/register`, { method: 'POST' }),
  unregister: (id: string) => c.request<{ ok: true }>(`events/${id}/register`, { method: 'DELETE' }),
  ics: (id: string) => `events/${id}/ics`,
});
