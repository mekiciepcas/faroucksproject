import { z } from 'zod';

import { PaginationQuerySchema } from './common';

const OpportunityTypeSchema = z.enum(['JOB', 'PROJECT', 'INTERNSHIP', 'PARTNERSHIP']);

export const CreateOpportunityDtoSchema = z.object({
  type: OpportunityTypeSchema,
  title: z.string().min(3).max(200),
  company: z.string().min(1).max(200),
  location: z.string().min(1).max(200),
  country: z.string().length(2),
  sector: z.string().max(40),
  description: z.string().min(20).max(10_000),
  applyUrl: z.string().url().optional(),
  contactEmail: z.string().email().optional(),
  expiresAt: z.string().datetime({ offset: true }).optional(),
});
export type CreateOpportunityDto = z.infer<typeof CreateOpportunityDtoSchema>;

export const UpdateOpportunityDtoSchema = CreateOpportunityDtoSchema.partial();
export type UpdateOpportunityDto = z.infer<typeof UpdateOpportunityDtoSchema>;

export const OpportunityQuerySchema = PaginationQuerySchema.extend({
  type: OpportunityTypeSchema.optional(),
  country: z.string().length(2).optional(),
  sector: z.string().max(40).optional(),
  q: z.string().max(120).optional(),
  /** Filter by relevance to the requester's profile (FSD Expert Note Screen 4). */
  relevantForMe: z.coerce.boolean().optional(),
});
export type OpportunityQuery = z.infer<typeof OpportunityQuerySchema>;

// ---------------------------------------------------------------------------
// Opportunity applications (internal application flow)
// ---------------------------------------------------------------------------

export const OpportunityApplicationStatusSchema = z.enum([
  'NEW',
  'REVIEWED',
  'ACCEPTED',
  'REJECTED',
  'WITHDRAWN',
]);
export type OpportunityApplicationStatus = z.infer<typeof OpportunityApplicationStatusSchema>;

export const ApplyOpportunityDtoSchema = z.object({
  coverLetter: z.string().max(4000).optional(),
  cvUrl: z.string().url().optional(),
  /** Required: KVKK acknowledgement that admins will see profile fields. */
  acknowledgedDataNotice: z.literal(true),
});
export type ApplyOpportunityDto = z.infer<typeof ApplyOpportunityDtoSchema>;

export const UpdateOpportunityApplicationDtoSchema = z.object({
  status: z.enum(['NEW', 'REVIEWED', 'ACCEPTED', 'REJECTED']),
  adminNote: z.string().max(2000).optional(),
});
export type UpdateOpportunityApplicationDto = z.infer<typeof UpdateOpportunityApplicationDtoSchema>;

export const AdminOpportunityApplicationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
  status: OpportunityApplicationStatusSchema.optional(),
});
export type AdminOpportunityApplicationsQuery = z.infer<
  typeof AdminOpportunityApplicationsQuerySchema
>;
