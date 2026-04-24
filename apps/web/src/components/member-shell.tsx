'use client';

import {
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  Home,
  LogOut,
  Menu,
  Search,
  User,
  Wallet,
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { auth, notifications as notificationsResource } from '@alumni/sdk';

import { api } from '@/lib/api';
import { useAuthStore } from '@/lib/auth-store';

const tabs = [
  { href: '/dashboard', icon: Home, key: 'home' as const },
  { href: '/directory', icon: Search, key: 'directory' as const },
  { href: '/opportunities', icon: Briefcase, key: 'opportunities' as const },
  { href: '/events', icon: Calendar, key: 'events' as const },
  { href: '/profile', icon: User, key: 'profile' as const },
];

const drawerLinks = [
  { href: '/mentoring', icon: BookOpen, label: 'mentoring' },
  { href: '/payments', icon: Wallet, label: 'payments' },
  { href: '/notifications', icon: Bell, label: 'notifications' },
];

export function MemberShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const t = useTranslations('dashboard.tabs');
  const tDash = useTranslations('dashboard');
  const tNotif = useTranslations('notifications');
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    const tick = async () => {
      try {
        const { count } = await notificationsResource(api).unreadCount();
        setUnread(count);
      } catch {
        /* not authenticated yet */
      }
    };
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);

  const logout = async () => {
    await auth(api)
      .logout()
      .catch(() => undefined);
    clear();
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-surface pb-20">
      <header className="sticky top-0 z-40 bg-white border-b border-surface-border">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center gap-3">
          <button
            type="button"
            aria-label="Menu"
            className="p-2 rounded-xl hover:bg-surface-border/50"
            onClick={() => setDrawerOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/dashboard" className="flex items-center gap-2 font-display font-bold text-brand-green">
            <span className="relative h-8 w-8 overflow-hidden rounded-full">
              <Image src="/logo.jpeg" alt="" fill sizes="32px" className="object-cover" />
            </span>
            <span className="hidden sm:inline">Alumni 2iE</span>
          </Link>
          <div className="flex-1" />
          <span className="hidden sm:inline text-sm text-ink-2">
            {user ? tDash('hello', { name: user.firstName }) : ''}
          </span>
          <Link
            href="/notifications"
            aria-label={tNotif('title')}
            className="relative p-2 rounded-xl hover:bg-surface-border/50"
          >
            <Bell className="h-5 w-5" />
            {unread > 0 && (
              <span className="absolute -top-0.5 -right-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-orange text-[10px] font-bold text-white px-1">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </Link>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 py-6">
        {children}
      </main>

      {/* Bottom tab bar (mobile) */}
      <nav
        className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-surface-border md:hidden"
        aria-label="Primary"
      >
        <div className="mx-auto max-w-6xl flex items-stretch justify-around px-2 py-1">
          {tabs.map((tab) => {
            const active =
              pathname === tab.href || (tab.href !== '/dashboard' && pathname.startsWith(tab.href));
            const Icon = tab.icon;
            return (
              <Link key={tab.href} href={tab.href} className={`nav-tab text-xs ${active ? 'active' : ''}`}>
                <Icon className="h-5 w-5" />
                <span>{t(tab.key)}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Side drawer */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/40 flex"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="bg-white w-72 max-w-full h-full p-4 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <span className="font-bold text-brand-green">Alumni 2iE</span>
              <button onClick={() => setDrawerOpen(false)} aria-label="Fermer" className="p-2 rounded-xl hover:bg-surface-border/50">
                <X className="h-5 w-5" />
              </button>
            </div>
            {[...tabs, ...drawerLinks].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-surface-border/50"
                onClick={() => setDrawerOpen(false)}
              >
                <l.icon className="h-5 w-5 text-brand-green" />
                <span className="capitalize">{l.href.replace('/', '')}</span>
              </Link>
            ))}
            {user?.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="flex items-center gap-3 px-3 py-2 mt-2 rounded-xl bg-brand-green/10 text-brand-green font-medium"
                onClick={() => setDrawerOpen(false)}
              >
                Administration
              </Link>
            )}
            <button
              type="button"
              onClick={logout}
              className="mt-6 flex items-center gap-3 px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 w-full"
            >
              <LogOut className="h-5 w-5" />
              <span>Se déconnecter</span>
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
