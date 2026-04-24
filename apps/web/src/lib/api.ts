'use client';

import { createClient } from '@alumni/sdk';

import { useAuthStore } from './auth-store';

const baseUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export const api = createClient({
  baseUrl,
  getAccessToken: () => useAuthStore.getState().accessToken,
  onUnauthorized: () => {
    useAuthStore.getState().clear();
    if (typeof window !== 'undefined') window.location.href = '/auth/sign-in';
  },
});
