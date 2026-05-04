'use client';

import { createClient } from '@alumni/sdk';

import { useAuthStore } from './auth-store';

export const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export const api = createClient({
  baseUrl: apiBaseUrl,
  getAccessToken: () => useAuthStore.getState().accessToken,
  onUnauthorized: () => {
    useAuthStore.getState().clear();
    if (typeof window !== 'undefined') window.location.href = '/auth/sign-in';
  },
});
