import { z } from 'zod';

import { LocaleSchema } from './common';

export const RegisterDtoSchema = z.object({
  email: z.string().email(),
  password: z.string().min(10).max(128),
  firstName: z.string().min(1).max(80),
  lastName: z.string().min(1).max(80),
  /**
   * Optional. Active students may not have a graduation year yet.
   * When provided, must be between 1970 and (currentYear + 10) so that ongoing
   * students with an expected graduation year can still register.
   */
  graduationYear: z.coerce
    .number()
    .int()
    .min(1970)
    .max(new Date().getFullYear() + 10)
    .optional(),
  program: z.enum(['2iE', 'EIER-ESTHER']),
  locale: LocaleSchema.optional(),
  acceptTerms: z.literal(true),
});
export type RegisterDto = z.infer<typeof RegisterDtoSchema>;

export const LoginDtoSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  twoFactorCode: z.string().length(6).optional(),
});
export type LoginDto = z.infer<typeof LoginDtoSchema>;

export const PasswordResetRequestSchema = z.object({ email: z.string().email() });
export type PasswordResetRequest = z.infer<typeof PasswordResetRequestSchema>;

export const PasswordResetConfirmSchema = z.object({
  token: z.string().min(10),
  newPassword: z.string().min(10).max(128),
});
export type PasswordResetConfirm = z.infer<typeof PasswordResetConfirmSchema>;

export const VerifyEmailSchema = z.object({ token: z.string().min(10) });
export type VerifyEmail = z.infer<typeof VerifyEmailSchema>;

export const TwoFactorSetupSchema = z.object({ code: z.string().length(6) });
export type TwoFactorSetup = z.infer<typeof TwoFactorSetupSchema>;

export const SessionSchema = z.object({
  user: z.object({
    id: z.string().uuid(),
    email: z.string().email(),
    firstName: z.string(),
    lastName: z.string(),
    role: z.enum(['MEMBER', 'VERIFIED', 'ADMIN']),
    status: z.enum(['PENDING', 'ACTIVE', 'SUSPENDED']),
    locale: LocaleSchema,
    photoUrl: z.string().url().nullable(),
    membershipActive: z.boolean(),
  }),
  accessToken: z.string(),
  refreshToken: z.string().optional(),
});
export type Session = z.infer<typeof SessionSchema>;
