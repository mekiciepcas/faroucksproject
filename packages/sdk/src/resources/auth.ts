import type {
  LoginDto,
  PasswordResetConfirm,
  PasswordResetRequest,
  RegisterDto,
  Session,
  VerifyEmail,
} from '@alumni/types';

import type { AlumniClient } from '../client';

export const auth = (c: AlumniClient) => ({
  register: (dto: RegisterDto) => c.request<{ id: string }>('auth/register', { method: 'POST', json: dto }),
  login: (dto: LoginDto) => c.request<Session>('auth/login', { method: 'POST', json: dto }),
  logout: () => c.request<void>('auth/logout', { method: 'POST' }),
  refresh: (refreshToken: string) =>
    c.request<Session>('auth/refresh', { method: 'POST', json: { refreshToken } }),
  verifyEmail: (dto: VerifyEmail) => c.request<{ ok: true }>('auth/verify-email', { method: 'POST', json: dto }),
  requestPasswordReset: (dto: PasswordResetRequest) =>
    c.request<{ ok: true }>('auth/password-reset/request', { method: 'POST', json: dto }),
  confirmPasswordReset: (dto: PasswordResetConfirm) =>
    c.request<{ ok: true }>('auth/password-reset/confirm', { method: 'POST', json: dto }),
  oauthAuthorize: (provider: 'google' | 'linkedin') => `${provider}` /* handled by browser redirect */,
});
