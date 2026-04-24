import { z } from 'zod';

import { PaginationQuerySchema } from './common';

export const DirectoryQuerySchema = PaginationQuerySchema.extend({
  q: z.string().max(120).optional(),
  country: z.string().length(2).optional(),
  sector: z.string().max(40).optional(),
  graduationYear: z.coerce.number().int().min(1970).max(2100).optional(),
  program: z.enum(['2iE', 'EIER-ESTHER']).optional(),
  openToMentoring: z.coerce.boolean().optional(),
});
export type DirectoryQuery = z.infer<typeof DirectoryQuerySchema>;

export const ContactRequestDtoSchema = z.object({
  toUserId: z.string().uuid(),
  message: z.string().min(20).max(2000),
});
export type ContactRequestDto = z.infer<typeof ContactRequestDtoSchema>;
