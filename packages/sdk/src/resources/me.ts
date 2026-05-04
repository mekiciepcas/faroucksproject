import type {
  Profile,
  Session,
  UpdatePrivacyDto,
  UpdateProfileDto,
  WorkExperienceInput,
  WorkExperienceUpdate,
} from '@alumni/types';

import type { AlumniClient } from '../client';

export const me = (c: AlumniClient) => ({
  current: () => c.request<Session['user']>('me'),
  profile: () => c.request<Profile>('me/profile'),
  updateProfile: (dto: UpdateProfileDto) =>
    c.request<Profile>('me/profile', { method: 'PATCH', json: dto }),
  updatePrivacy: (dto: UpdatePrivacyDto) =>
    c.request<Profile>('me/privacy', { method: 'PATCH', json: dto }),
  uploadPhoto: (file: Blob | File) => {
    const fd = new FormData();
    fd.append('file', file);
    return c.request<{ photoUrl: string }>('me/photo', { method: 'POST', body: fd });
  },
  exportData: () =>
    c.request<Blob>('me/export', {
      /* returns JSON download */
    }),
  deleteAccount: () => c.request<{ ok: true }>('me/delete', { method: 'POST' }),
  workExperience: {
    list: () => c.request<unknown[]>('me/work-experience'),
    create: (dto: WorkExperienceInput) =>
      c.request<unknown>('me/work-experience', { method: 'POST', json: dto }),
    update: (id: string, dto: WorkExperienceUpdate) =>
      c.request<unknown>(`me/work-experience/${id}`, { method: 'PATCH', json: dto }),
    remove: (id: string) =>
      c.request<{ ok: true }>(`me/work-experience/${id}`, { method: 'DELETE' }),
  },
});
