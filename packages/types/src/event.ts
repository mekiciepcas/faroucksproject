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

export const UpdateEventDtoSchema = z
  .object({
    title: z.string().min(3).max(200).optional(),
    type: EventTypeSchema.optional(),
    startsAt: z.string().datetime({ offset: true }).optional(),
    endsAt: z.string().datetime({ offset: true }).optional(),
    location: z.string().max(200).nullable().optional(),
    onlineUrl: z.string().url().nullable().optional(),
    coverUrl: z.string().url().nullable().optional(),
    description: z.string().max(10_000).optional(),
    ticketPriceFcfa: z.number().int().min(0).nullable().optional(),
    capacity: z.number().int().min(0).nullable().optional(),
    cancelledAt: z.string().datetime({ offset: true }).nullable().optional(),
  })
  .refine(
    (d) =>
      !d.startsAt || !d.endsAt || new Date(d.endsAt).getTime() > new Date(d.startsAt).getTime(),
    { message: 'endsAt must be after startsAt', path: ['endsAt'] },
  );
export type UpdateEventDto = z.infer<typeof UpdateEventDtoSchema>;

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

/** Admin-only: post-event report and gallery URLs (FSD §4.4). */
export const UpdateEventPostEventDtoSchema = z.object({
  postEventSummary: z.string().max(20_000).nullable().optional(),
  postEventPhotoUrls: z.array(z.string().url()).max(20).optional(),
});
export type UpdateEventPostEventDto = z.infer<typeof UpdateEventPostEventDtoSchema>;

/** Admin-only: list event registrations with member info. */
export const AdminEventRegistrationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
  status: z.enum(['REGISTERED', 'CANCELLED', 'ATTENDED']).optional(),
});
export type AdminEventRegistrationsQuery = z.infer<typeof AdminEventRegistrationsQuerySchema>;
