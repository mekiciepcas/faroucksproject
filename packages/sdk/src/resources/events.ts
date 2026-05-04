import type {
  AdminEventRegistrationsQuery,
  CreateEventDto,
  EventQuery,
  UpdateEventDto,
  UpdateEventPostEventDto,
} from '@alumni/types';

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
  postEventSummary: string | null;
  postEventPhotoUrls: string[];
}

export interface EventRegistrationRow {
  id: string;
  status: 'REGISTERED' | 'CANCELLED' | 'ATTENDED';
  createdAt: string;
  notes: string | null;
  user: {
    id: string;
    fullName: string;
    email: string;
    photoUrl: string | null;
    program: string | null;
    graduationYear: number | null;
    fieldOfStudy: string | null;
    country: string | null;
    phone: string | null;
    phoneShared: boolean;
  };
}

export const events = (c: AlumniClient) => ({
  list: (query: Partial<EventQuery> = {}) =>
    c.request<{
      items: AlumniEvent[];
      total: number;
      page: number;
      pageSize: number;
      totalPages: number;
    }>(`events?${qs(query)}`),
  get: (id: string) => c.request<AlumniEvent>(`events/${id}`),
  create: (dto: CreateEventDto) => c.request<AlumniEvent>('events', { method: 'POST', json: dto }),
  update: (id: string, dto: UpdateEventDto) =>
    c.request<AlumniEvent>(`events/${id}`, { method: 'PATCH', json: dto }),
  register: (id: string) => c.request<{ ok: true }>(`events/${id}/register`, { method: 'POST' }),
  unregister: (id: string) =>
    c.request<{ ok: true }>(`events/${id}/register`, { method: 'DELETE' }),
  ics: (id: string) => `events/${id}/ics`,
  updatePostEventAdmin: (id: string, dto: UpdateEventPostEventDto) =>
    c.request<{ id: string; postEventSummary: string | null; postEventPhotoUrls: string[] }>(
      `admin/events/${id}/post-event`,
      { method: 'PATCH', json: dto },
    ),
  adminRegistrations: (id: string, query: Partial<AdminEventRegistrationsQuery> = {}) =>
    c.request<{
      event: { id: string; title: string; startsAt: string; capacity: number | null };
      registrations: EventRegistrationRow[];
      total: number;
      page: number;
      pageSize: number;
      totalPages: number;
    }>(`admin/events/${id}/registrations?${qs(query)}`),
  adminRegistrationsCsvUrl: (id: string) => `admin/events/${id}/registrations.csv`,
});
