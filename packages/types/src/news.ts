import { z } from 'zod';

import { PaginationQuerySchema } from './common';

export const NewsListQuerySchema = PaginationQuerySchema;
export type NewsListQuery = z.infer<typeof NewsListQuerySchema>;

export const CreateNewsDtoSchema = z.object({
  title: z.string().min(3).max(200),
  slug: z
    .string()
    .min(3)
    .max(220)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  coverUrl: z.string().url().nullable().optional(),
  body: z.string().min(1).max(50_000),
  /** When true, sets publishedAt immediately. */
  publish: z.boolean().optional(),
});
export type CreateNewsDto = z.infer<typeof CreateNewsDtoSchema>;

export const UpdateNewsDtoSchema = z.object({
  title: z.string().min(3).max(200).optional(),
  slug: z
    .string()
    .min(3)
    .max(220)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  coverUrl: z.string().url().nullable().optional(),
  body: z.string().min(1).max(50_000).optional(),
  publish: z.boolean().optional(),
});
export type UpdateNewsDto = z.infer<typeof UpdateNewsDtoSchema>;
