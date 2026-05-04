'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

const slides = ['slide1', 'slide2', 'slide3', 'slide4'] as const;

/**
 * Onboarding carousel (FSD Recommendation 1).
 * 4-slide first-run flow to dramatically improve activation rate.
 */
export default function OnboardingPage() {
  const t = useTranslations('onboarding');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const [index, setIndex] = useState(0);

  const finish = () => {
    if (typeof window !== 'undefined') localStorage.setItem('alumni-onboarded', '1');
    router.push('/home');
  };

  return (
    <main className="min-h-screen flex flex-col bg-ivoire-subtle px-6 py-10">
      <div className="flex-1 flex items-center justify-center">
        <div className="card max-w-lg w-full text-center">
          <div className="flex justify-center gap-2 mb-6">
            {slides.map((_, i) => (
              <span
                key={i}
                className={`h-2 w-2 rounded-full ${i === index ? 'bg-brand-orange' : 'bg-surface-border'}`}
              />
            ))}
          </div>
          <h2 className="text-2xl font-bold text-brand-green mb-3">
            {t(`${slides[index]}.title`)}
          </h2>
          <p className="text-ink-2">{t(`${slides[index]}.body`)}</p>
        </div>
      </div>
      <div className="flex justify-between items-center mt-6 max-w-lg w-full mx-auto">
        <Link href="/home" className="btn-ghost" onClick={finish}>
          {t('skip')}
        </Link>
        {index < slides.length - 1 ? (
          <button className="btn-primary" onClick={() => setIndex((i) => i + 1)}>
            {tCommon('next')}
          </button>
        ) : (
          <button className="btn-primary" onClick={finish}>
            {t('getStarted')}
          </button>
        )}
      </div>
    </main>
  );
}
