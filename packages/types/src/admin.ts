import { z } from 'zod';

import { PaginationQuerySchema } from './common';

export const AdminUsersQuerySchema = PaginationQuerySchema.extend({
  status: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED']).optional(),
  q: z.string().max(120).optional(),
});
export type AdminUsersQuery = z.infer<typeof AdminUsersQuerySchema>;

export const AppSettingUpsertSchema = z.object({
  key: z.string().min(1).max(80),
  value: z.union([z.string(), z.number(), z.boolean(), z.null()]),
});
export type AppSettingUpsert = z.infer<typeof AppSettingUpsertSchema>;

export const CollectionReportSchema = z.object({
  totalCollectedFcfa: z.number().int(),
  membershipPaidCount: z.number().int(),
  galaTicketsCount: z.number().int(),
  pendingPaymentsCount: z.number().int(),
  byMonth: z.array(
    z.object({
      month: z.string(), // YYYY-MM
      collectedFcfa: z.number().int(),
      paymentsCount: z.number().int(),
    }),
  ),
});
export type CollectionReport = z.infer<typeof CollectionReportSchema>;
