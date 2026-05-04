import { Suspense } from 'react';

import { OAuthCallbackClient } from './oauth-callback-client';

function CallbackFallback() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-ivoire-subtle px-6">
      <p className="text-ink-muted text-sm">…</p>
    </main>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense fallback={<CallbackFallback />}>
      <OAuthCallbackClient />
    </Suspense>
  );
}
