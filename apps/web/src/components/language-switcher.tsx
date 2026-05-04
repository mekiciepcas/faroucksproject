'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { routing, usePathname, useRouter } from '@/i18n/routing';

const LABELS: Record<(typeof routing.locales)[number], string> = {
  fr: 'Français',
  en: 'English',
  tr: 'Türkçe',
};

export function LanguageSwitcher({ className }: { className?: string }) {
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <label className={className}>
      <span className="sr-only">{tCommon('languageSelect')}</span>
      <select
        className="text-sm border border-surface-border rounded-lg px-2 py-1.5 bg-white text-ink min-w-[7.5rem]"
        value={locale}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value as (typeof routing.locales)[number];
          startTransition(() => {
            router.replace(pathname, { locale: next });
          });
        }}
      >
        {routing.locales.map((l) => (
          <option key={l} value={l}>
            {LABELS[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
