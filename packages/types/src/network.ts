import { z } from 'zod';

export const ConnectionInviteDtoSchema = z.object({
  toUserId: z.string().uuid(),
});
export type ConnectionInviteDto = z.infer<typeof ConnectionInviteDtoSchema>;

export const SendMessageDtoSchema = z.object({
  toUserId: z.string().uuid(),
  body: z.string().min(1).max(8000),
});
export type SendMessageDto = z.infer<typeof SendMessageDtoSchema>;

export const FeedPostDtoSchema = z.object({
  body: z.string().min(1).max(8000),
});
export type FeedPostDto = z.infer<typeof FeedPostDtoSchema>;

export const WorkExperienceInputSchema = z.object({
  title: z.string().min(1).max(120),
  company: z.string().min(1).max(120),
  location: z.string().max(120).optional(),
  startYear: z.number().int().min(1970).max(2100).optional(),
  endYear: z.number().int().min(1970).max(2100).optional(),
  description: z.string().max(2000).optional(),
  sortOrder: z.number().int().optional(),
});
export type WorkExperienceInput = z.infer<typeof WorkExperienceInputSchema>;

export const WorkExperienceUpdateSchema = WorkExperienceInputSchema.partial();
export type WorkExperienceUpdate = z.infer<typeof WorkExperienceUpdateSchema>;
