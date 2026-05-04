'use client';

import {
  BadgeCheck,
  BarChart3,
  Briefcase,
  CalendarRange,
  ClipboardList,
  Download,
  ScrollText,
  Settings as SettingsIcon,
  Users,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';

import { Link, usePathname, useRouter } from '@/i18n/routing';
import { useAuthStore } from '@/lib/auth-store';

const links = [
  { href: '/admin', labelKey: 'navOverview' as const, icon: BarChart3 },
  { href: '/admin/users', labelKey: 'navUsers' as const, icon: Users },
  { href: '/admin/approvals', labelKey: 'navApprovals' as const, icon: BadgeCheck },
  { href: '/admin/events', labelKey: 'navEvents' as const, icon: CalendarRange },
  { href: '/admin/opportunities', labelKey: 'navOpportunities' as const, icon: Briefcase },
  { href: '/admin/collection', labelKey: 'navCollection' as const, icon: BarChart3 },
  { href: '/admin/exports', labelKey: 'navExports' as const, icon: Download },
  { href: '/admin/audit', labelKey: 'navAudit' as const, icon: ScrollText },
  { href: '/admin/settings', labelKey: 'navSettings' as const, icon: SettingsIcon },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const t = useTranslations('admin');
  const tCommon = useTranslations('common');

  useEffect(() => {
    if (user && user.role !== 'ADMIN') router.replace('/home');
  }, [user, router]);

  if (!user) return <main className="p-12 text-ink-muted">{tCommon('ellipsis')}</main>;
  if (user.role !== 'ADMIN') return null;

  return (
    <div className="min-h-screen flex">
      <aside className="hidden md:flex flex-col w-64 bg-brand-green text-white p-4">
        <div className="font-bold text-lg mb-6 flex items-center gap-2">
          <ClipboardList className="h-5 w-5" />
          {t('sidebarBrand')}
        </div>
        <nav className="space-y-1">
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl ${
                  active ? 'bg-white text-brand-green font-semibold' : 'hover:bg-white/10'
                }`}
              >
                <l.icon className="h-4 w-4" />
                {t(l.labelKey)}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto pt-4">
          <Link href="/home" className="text-sm text-white/80 hover:text-white">
            {t('backToApp')}
          </Link>
        </div>
      </aside>
      <main className="flex-1 bg-surface p-6 overflow-y-auto">{children}</main>
    </div>
  );
}
