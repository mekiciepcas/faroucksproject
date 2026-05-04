import type { ContactRequestDto, DirectoryQuery, PublicProfile } from '@alumni/types';

import type { AlumniClient } from '../client';

interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

const qs = (q: Record<string, unknown>) =>
  new URLSearchParams(
    Object.entries(q).reduce<Record<string, string>>((acc, [k, v]) => {
      if (v !== undefined && v !== null && v !== '') acc[k] = String(v);
      return acc;
    }, {}),
  ).toString();

export const directory = (c: AlumniClient) => ({
  search: (query: Partial<DirectoryQuery> = {}) =>
    c.request<Paginated<PublicProfile>>(`directory?${qs(query)}`),
  getOne: (userId: string) => c.request<PublicProfile>(`directory/${userId}`),
  contact: (dto: ContactRequestDto) =>
    c.request<{ id: string }>('contact-requests', { method: 'POST', json: dto }),
  stats: () =>
    c.request<{ memberCount: number; countriesCount: number; activeOpportunities: number }>(
      'directory/stats',
    ),
  map: () =>
    c.request<{ pins: Array<{ country: string; count: number; lat: number; lng: number }> }>(
      'directory/map',
    ),
});
