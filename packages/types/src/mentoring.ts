import { z } from 'zod';

export const RegisterMentorDtoSchema = z.object({
  expertiseAreas: z.array(z.string().max(80)).min(1).max(10),
  availabilityPerMonth: z.number().int().min(1).max(40),
  languages: z.array(z.string().max(8)).min(1).max(8),
  shortBio: z.string().min(20).max(1000),
});
export type RegisterMentorDto = z.infer<typeof RegisterMentorDtoSchema>;

export const RequestMentorshipDtoSchema = z.object({
  mentorId: z.string().uuid().optional(),
  /** When mentorId is omitted, the matching engine will suggest based on profile + objectives. */
  objectives: z.string().min(50).max(2000),
  fieldOfInterest: z.string().max(120),
  durationMonths: z.number().int().min(1).max(24),
});
export type RequestMentorshipDto = z.infer<typeof RequestMentorshipDtoSchema>;

export const RateMentorshipDtoSchema = z.object({
  rating: z.number().int().min(1).max(5),
  feedback: z.string().max(2000).optional(),
});
export type RateMentorshipDto = z.infer<typeof RateMentorshipDtoSchema>;

export const MentorshipProgressDtoSchema = z.object({
  body: z.string().min(3).max(2000),
});
export type MentorshipProgressDto = z.infer<typeof MentorshipProgressDtoSchema>;

/** Used by the enriched Mentoring screen (FSD Reco. 3). */
export const MentoringOverviewSchema = z.object({
  totalMentors: z.number().int(),
  expertiseAreas: z.array(z.object({ name: z.string(), count: z.number().int() })),
  featured: z.array(
    z.object({
      userId: z.string().uuid(),
      fullName: z.string(),
      title: z.string().nullable(),
      photoUrl: z.string().url().nullable(),
      expertiseAreas: z.array(z.string()),
      country: z.string().length(2).nullable(),
    }),
  ),
});
export type MentoringOverview = z.infer<typeof MentoringOverviewSchema>;
