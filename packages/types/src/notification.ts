import { z } from 'zod';

import { PaginationQuerySchema } from './common';

export const NotificationSchema = z.object({
  id: z.string().uuid(),
  type: z.string(),
  title: z.string(),
  body: z.string(),
  targetUrl: z.string().nullable(),
  readAt: z.string().datetime({ offset: true }).nullable(),
  createdAt: z.string().datetime({ offset: true }),
});
export type Notification = z.infer<typeof NotificationSchema>;

export const NotificationQuerySchema = PaginationQuerySchema.extend({
  unreadOnly: z.coerce.boolean().optional(),
});
export type NotificationQuery = z.infer<typeof NotificationQuerySchema>;
