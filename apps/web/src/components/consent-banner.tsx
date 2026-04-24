'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const KEY = 'alumni-consent-v1';

export function ConsentBanner() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!localStorage.getItem(KEY)) setShown(true);
  }, []);

  if (!shown) return null;

  return (
    <div
      role="dialog"
      aria-live="polite"
      className="fixed bottom-4 inset-x-4 md:left-auto md:right-4 md:max-w-md z-40 card border-brand-green/40"
    >
      <p className="text-sm text-ink-2">
        Nous utilisons des cookies essentiels pour assurer le fonctionnement de la plateforme et garantir la sécurité de votre session.
        Aucune donnée n&rsquo;est partagée avec des tiers à des fins publicitaires.
        {' '}
        <Link href="/legal/privacy" className="text-brand-green underline">
          En savoir plus
        </Link>
        .
      </p>
      <div className="mt-3 flex gap-2 justify-end">
        <button
          type="button"
          className="btn-primary text-sm"
          onClick={() => {
            localStorage.setItem(KEY, JSON.stringify({ accepted: true, at: new Date().toISOString() }));
            setShown(false);
          }}
        >
          J&rsquo;accepte
        </button>
      </div>
    </div>
  );
}
