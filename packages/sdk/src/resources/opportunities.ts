import type {
  AdminOpportunityApplicationsQuery,
  ApplyOpportunityDto,
  CreateOpportunityDto,
  OpportunityApplicationStatus,
  OpportunityQuery,
  UpdateOpportunityApplicationDto,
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

export interface OpportunityApplicationRow {
  id: string;
  opportunityId: string;
  status: OpportunityApplicationStatus;
  coverLetter: string | null;
  cvUrl: string | null;
  adminNote: string | null;
  createdAt: string;
}

export interface OpportunityApplicationMine extends OpportunityApplicationRow {
  opportunity: { id: string; title: string; company: string; type: Opportunity['type'] };
}

export interface OpportunityApplicationAdminRow {
  id: string;
  status: OpportunityApplicationStatus;
  createdAt: string;
  coverLetter: string | null;
  cvUrl: string | null;
  adminNote: string | null;
  reviewedAt: string | null;
  snapshot: Record<string, unknown>;
  user: { id: string; fullName: string; email: string; photoUrl: string | null };
}

export const opportunities = (c: AlumniClient) => ({
  list: (query: Partial<OpportunityQuery> = {}) =>
    c.request<{
      items: Opportunity[];
      total: number;
      page: number;
      pageSize: number;
      totalPages: number;
    }>(`opportunities?${qs(query)}`),
  get: (id: string) => c.request<Opportunity>(`opportunities/${id}`),
  create: (dto: CreateOpportunityDto) =>
    c.request<Opportunity>('opportunities', { method: 'POST', json: dto }),
  update: (id: string, dto: UpdateOpportunityDto) =>
    c.request<Opportunity>(`opportunities/${id}`, { method: 'PATCH', json: dto }),
  remove: (id: string) => c.request<void>(`opportunities/${id}`, { method: 'DELETE' }),

  apply: (id: string, dto: ApplyOpportunityDto) =>
    c.request<OpportunityApplicationRow>(`opportunities/${id}/apply`, {
      method: 'POST',
      json: dto,
    }),
  myApplicationFor: (id: string) =>
    c.request<OpportunityApplicationRow | null>(`opportunities/${id}/applications/me`),
  myApplications: () => c.request<OpportunityApplicationMine[]>(`opportunities/applications/me`),
  withdrawApplication: (applicationId: string) =>
    c.request<{ ok: true }>(`opportunities/applications/${applicationId}`, { method: 'DELETE' }),

  adminApplications: (id: string, query: Partial<AdminOpportunityApplicationsQuery> = {}) =>
    c.request<{
      opportunity: { id: string; title: string; company: string; type: Opportunity['type'] };
      items: OpportunityApplicationAdminRow[];
      total: number;
      page: number;
      pageSize: number;
      totalPages: number;
    }>(`admin/opportunities/${id}/applications?${qs(query)}`),
  adminApplicationsCsvUrl: (id: string) => `admin/opportunities/${id}/applications.csv`,
  adminUpdateApplication: (applicationId: string, dto: UpdateOpportunityApplicationDto) =>
    c.request<{
      id: string;
      status: OpportunityApplicationStatus;
      adminNote: string | null;
      reviewedAt: string | null;
    }>(`admin/opportunity-applications/${applicationId}`, { method: 'PATCH', json: dto }),
});
