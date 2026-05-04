import { z } from 'zod';

const VisibilitySchema = z.enum(['ALL', 'CONNECTIONS', 'HIDDEN']);

export const ProfileSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  photoUrl: z.string().url().nullable(),
  title: z.string().max(120).nullable(),
  employer: z.string().max(120).nullable(),
  city: z.string().max(80).nullable(),
  country: z.string().length(2).nullable(),
  graduationYear: z.number().int().nullable(),
  program: z.enum(['2iE', 'EIER-ESTHER']).nullable(),
  fieldOfStudy: z.string().max(120).nullable(),
  bio: z.string().max(2000).nullable(),
  phone: z.string().max(40).nullable(),
  phoneVisibility: VisibilitySchema,
  emailVisibility: VisibilitySchema,
  openToMentoring: z.boolean(),
  linkedinUrl: z.string().url().nullable(),
  websiteUrl: z.string().url().nullable(),
  lowBandwidthMode: z.boolean(),
  opportunityAlertsEmail: z.boolean(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const UpdateProfileDtoSchema = ProfileSchema.partial().pick({
  title: true,
  employer: true,
  city: true,
  country: true,
  graduationYear: true,
  program: true,
  fieldOfStudy: true,
  bio: true,
  phone: true,
  linkedinUrl: true,
  websiteUrl: true,
  openToMentoring: true,
});
export type UpdateProfileDto = z.infer<typeof UpdateProfileDtoSchema>;

/**
 * FSD Expert Note 3: phone + email default to HIDDEN.
 * UI must NEVER expose raw email; use masked-email contact request flow.
 */
export const UpdatePrivacyDtoSchema = z.object({
  phoneVisibility: VisibilitySchema.optional(),
  emailVisibility: VisibilitySchema.optional(),
  openToMentoring: z.boolean().optional(),
  lowBandwidthMode: z.boolean().optional(),
  /** E-mail when a matching opportunity is posted (FSD §4.3). */
  opportunityAlertsEmail: z.boolean().optional(),
});
export type UpdatePrivacyDto = z.infer<typeof UpdatePrivacyDtoSchema>;

export const PublicProfileSchema = ProfileSchema.omit({
  phone: true,
  phoneVisibility: true,
  emailVisibility: true,
  lowBandwidthMode: true,
}).extend({
  firstName: z.string(),
  lastName: z.string(),
  fullName: z.string(),
  membershipActive: z.boolean(),
  /** Only present if visibility allows AND viewer is in good standing. */
  phone: z.string().nullable(),
  /** Always null in API responses; use masked-email contact flow instead. */
  email: z.null(),
  /** True if the viewer is connected to this member (1st degree). */
  isConnected: z.boolean().optional(),
});
export type PublicProfile = z.infer<typeof PublicProfileSchema>;
