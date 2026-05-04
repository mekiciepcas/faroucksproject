import Image from 'next/image';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { LanguageSwitcher } from '@/components/language-switcher';
import { getPublicSettings } from '@/lib/settings';

/**
 * Splash / Welcome screen (FSD §Screen 1).
 * Logo centered, network name in dark green, slogan italic, two CTAs.
 */
export default async function HomePage() {
  const t = await getTranslations('splash');
  const tCommon = await getTranslations('common');
  const settings = await getPublicSettings();

  return (
    <main id="main" className="min-h-screen bg-ivoire-subtle relative">
      <div className="absolute right-4 top-4 z-10">
        <LanguageSwitcher />
      </div>
      <div className="mx-auto max-w-3xl px-6 py-16 flex flex-col items-center text-center">
        <div className="relative h-44 w-44 md:h-56 md:w-56 mb-8">
          <Image
            src="/logo.jpeg"
            alt="Logo Alumni 2iE & EIER-ESTHER"
            fill
            priority
            sizes="224px"
            className="rounded-full object-cover"
          />
        </div>

        <h1 className="font-display font-extrabold text-3xl md:text-4xl text-brand-green leading-tight">
          {settings.networkName}
        </h1>

        <p className="mt-4 italic text-ink-muted text-lg max-w-xl">{tCommon('slogan')}</p>

        <div className="mt-10 flex flex-col sm:flex-row gap-3 w-full max-w-sm">
          <Link href="/auth/sign-up" className="btn-primary flex-1">
            {t('joinCta')}
          </Link>
          <Link href="/auth/sign-in" className="btn-secondary flex-1">
            {t('signInCta')}
          </Link>
        </div>

        <div className="mt-12 text-xs text-ink-muted">
          <span className="inline-block w-3 h-3 rounded-full bg-brand-orange mr-1.5 align-middle" />
          <span className="align-middle">Côte d&rsquo;Ivoire</span>
          <span className="inline-block w-3 h-3 rounded-full bg-brand-green ml-3 mr-1.5 align-middle" />
          <span className="align-middle">2iE & EIER-ESTHER</span>
        </div>
      </div>
    </main>
  );
}
