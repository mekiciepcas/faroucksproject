import { Suspense } from 'react';

import { SignInClient } from './sign-in-client';

function SignInFallback() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-ivoire-subtle px-6">
      <p className="text-ink-muted text-sm">…</p>
    </main>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<SignInFallback />}>
      <SignInClient />
    </Suspense>
  );
}
