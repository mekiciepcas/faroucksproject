import { z } from 'zod';

import { PaginationQuerySchema } from './common';

const EventTypeSchema = z.enum(['AG', 'GALA', 'WEBINAR', 'LOCAL_MEETUP']);

export const CreateEventDtoSchema = z
  .object({
    title: z.string().min(3).max(200),
    type: EventTypeSchema,
    startsAt: z.string().datetime({ offset: true }),
    endsAt: z.string().datetime({ offset: true }),
    location: z.string().max(200).optional(),
    onlineUrl: z.string().url().optional(),
    coverUrl: z.string().url().optional(),
    description: z.string().max(10_000),
    ticketPriceFcfa: z.number().int().min(0).optional(),
    capacity: z.number().int().min(0).optional(),
  })
  .refine((d) => new Date(d.endsAt).getTime() > new Date(d.startsAt).getTime(), {
    message: 'endsAt must be after startsAt',
    path: ['endsAt'],
  });
export type CreateEventDto = z.infer<typeof CreateEventDtoSchema>;

export const EventQuerySchema = PaginationQuerySchema.extend({
  scope: z.enum(['UPCOMING', 'PAST']).default('UPCOMING'),
  type: EventTypeSchema.optional(),
  q: z.string().max(120).optional(),
});
export type EventQuery = z.infer<typeof EventQuerySchema>;

export const EventRegistrationDtoSchema = z.object({
  eventId: z.string().uuid(),
  notes: z.string().max(500).optional(),
});
export type EventRegistrationDto = z.infer<typeof EventRegistrationDtoSchema>;
