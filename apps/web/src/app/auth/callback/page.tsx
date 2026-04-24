'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

import { me as meResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';

export default function OAuthCallback() {
  const router = useRouter();
  const params = useSearchParams();
  const setSession = useAuthStore((s) => s.setSession);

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
        setSession({ accessToken: token, user });
        router.replace('/dashboard');
      })
      .catch(() => router.replace('/auth/sign-in'));
  }, [params, router, setSession]);

  return <main className="p-12 text-center text-ink-muted">…</main>;
}
