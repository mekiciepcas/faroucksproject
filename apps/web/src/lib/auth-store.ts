'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Session } from '@alumni/types';

interface AuthState {
  accessToken: string | null;
  user: Session['user'] | null;
  setSession: (session: { accessToken: string; user: Session['user'] }) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      user: null,
      setSession: ({ accessToken, user }) => {
        if (typeof document !== 'undefined') {
          document.cookie = `access_token=${accessToken}; Path=/; SameSite=Lax`;
        }
        set({ accessToken, user });
      },
      clear: () => {
        if (typeof document !== 'undefined') {
          document.cookie = 'access_token=; Path=/; Max-Age=0; SameSite=Lax';
        }
        set({ accessToken: null, user: null });
      },
    }),
    { name: 'alumni-auth' },
  ),
);
