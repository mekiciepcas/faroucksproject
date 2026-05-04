'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { Link } from '@/i18n/routing';

const KEY = 'alumni-consent-v1';

export function ConsentBanner() {
  const t = useTranslations('consent');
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
        {t('body')}{' '}
        <Link href="/legal/privacy" className="text-brand-green underline">
          {t('learnMore')}
        </Link>
        .
      </p>
      <div className="mt-3 flex gap-2 justify-end">
        <button
          type="button"
          className="btn-primary text-sm"
          onClick={() => {
            localStorage.setItem(
              KEY,
              JSON.stringify({ accepted: true, at: new Date().toISOString() }),
            );
            setShown(false);
          }}
        >
          {t('accept')}
        </button>
      </div>
    </div>
  );
}
