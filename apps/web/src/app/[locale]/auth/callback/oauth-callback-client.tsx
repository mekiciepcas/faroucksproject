'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

import { me as meResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';

export function OAuthCallbackClient() {
  const router = useRouter();
  const params = useSearchParams();
  const setSession = useAuthStore((s) => s.setSession);
  const clear = useAuthStore((s) => s.clear);

  useEffect(() => {
    const token = params.get('token');
    if (!token) {
      router.replace('/auth/sign-in');
      return;
    }
    document.cookie = `access_token=${token}; Path=/; SameSite=Lax`;
    useAuthStore.setState({ accessToken: token });
    meResource(api)
      .current()
      .then((user) => {
        if (user.status === 'PENDING' || user.status === 'SUSPENDED') {
          clear();
          const q = user.status === 'PENDING' ? 'pendingSession=1' : 'suspendedSession=1';
          router.replace(`/auth/sign-in?${q}`);
          return;
        }
        setSession({ accessToken: token, user });
        router.replace('/home');
      })
      .catch(() => {
        clear();
        router.replace('/auth/sign-in');
      });
  }, [params, router, setSession, clear]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-ivoire-subtle px-6">
      <p className="text-ink-muted text-sm">…</p>
    </main>
  );
}
