import type {
  CreateOpportunityDto,
  OpportunityQuery,
  UpdateOpportunityDto,
} from '@alumni/types';

import type { AlumniClient } from '../client';

const qs = (q: Record<string, unknown>) =>
  new URLSearchParams(
    Object.entries(q).reduce<Record<string, string>>((acc, [k, v]) => {
      if (v !== undefined && v !== null && v !== '') acc[k] = String(v);
      return acc;
    }, {}),
  ).toString();

export interface Opportunity {
  id: string;
  type: 'JOB' | 'PROJECT' | 'INTERNSHIP' | 'PARTNERSHIP';
  title: string;
  company: string;
  location: string;
  country: string;
  sector: string;
  description: string;
  applyUrl: string | null;
  contactEmail: string | null;
  publishedAt: string;
  expiresAt: string | null;
  author: { id: string; fullName: string; photoUrl: string | null };
}

export const opportunities = (c: AlumniClient) => ({
  list: (query: Partial<OpportunityQuery> = {}) =>
    c.request<{ items: Opportunity[]; total: number; page: number; pageSize: number; totalPages: number }>(
      `opportunities?${qs(query)}`,
    ),
  get: (id: string) => c.request<Opportunity>(`opportunities/${id}`),
  create: (dto: CreateOpportunityDto) =>
    c.request<Opportunity>('opportunities', { method: 'POST', json: dto }),
  update: (id: string, dto: UpdateOpportunityDto) =>
    c.request<Opportunity>(`opportunities/${id}`, { method: 'PATCH', json: dto }),
  remove: (id: string) => c.request<void>(`opportunities/${id}`, { method: 'DELETE' }),
});
