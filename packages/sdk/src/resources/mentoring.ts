import type {
  MentoringOverview,
  MentorshipProgressDto,
  RateMentorshipDto,
  RegisterMentorDto,
  RequestMentorshipDto,
} from '@alumni/types';

import type { AlumniClient } from '../client';

export interface MentorshipRequest {
  id: string;
  status: 'REQUESTED' | 'ACCEPTED' | 'DECLINED' | 'COMPLETED';
  mentor: { id: string; fullName: string; photoUrl: string | null };
  mentee: { id: string; fullName: string; photoUrl: string | null };
  objectives: string;
  fieldOfInterest: string;
  durationMonths: number;
  rating: number | null;
  feedback: string | null;
  createdAt: string;
  progressEntries: Array<{
    id: string;
    body: string;
    createdAt: string;
    author: { id: string; fullName: string };
  }>;
}

export const mentoring = (c: AlumniClient) => ({
  overview: () => c.request<MentoringOverview>('mentoring/overview'),
  registerMentor: (dto: RegisterMentorDto) =>
    c.request<{ ok: true }>('mentoring/mentors', { method: 'POST', json: dto }),
  requestMentorship: (dto: RequestMentorshipDto) =>
    c.request<MentorshipRequest>('mentoring/requests', { method: 'POST', json: dto }),
  myRequests: () => c.request<MentorshipRequest[]>('mentoring/requests/me'),
  addProgress: (id: string, dto: MentorshipProgressDto) =>
    c.request<{
      id: string;
      body: string;
      createdAt: string;
      author: { id: string; fullName: string };
    }>(`mentoring/requests/${id}/progress`, { method: 'POST', json: dto }),
  rate: (id: string, dto: RateMentorshipDto) =>
    c.request<MentorshipRequest>(`mentoring/requests/${id}/rate`, { method: 'POST', json: dto }),
});
