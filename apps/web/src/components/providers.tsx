'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';

function statusFromError(err: unknown): number | undefined {
  // ky errors expose a `response` property with the underlying Response.
  const r = (err as { response?: { status?: number } } | null | undefined)?.response;
  return typeof r?.status === 'number' ? r.status : undefined;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            gcTime: 5 * 60_000,
            refetchOnWindowFocus: false,
            refetchOnReconnect: false,
            retry: (failureCount, err) => {
              const status = statusFromError(err);
              // Never retry on auth/validation errors; they will not magically succeed.
              if (status && status >= 400 && status < 500) return false;
              // For 5xx or network errors, allow a single retry.
              return failureCount < 1;
            },
          },
          mutations: {
            retry: (failureCount, err) => {
              const status = statusFromError(err);
              if (status && status >= 400 && status < 500) return false;
              return failureCount < 1;
            },
          },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
