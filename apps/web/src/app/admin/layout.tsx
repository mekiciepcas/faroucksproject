'use client';

import {
  BadgeCheck,
  BarChart3,
  ClipboardList,
  Download,
  ScrollText,
  Settings as SettingsIcon,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useAuthStore } from '@/lib/auth-store';

const links = [
  { href: '/admin', label: 'Vue d\u2019ensemble', icon: BarChart3 },
  { href: '/admin/users', label: 'Membres', icon: Users },
  { href: '/admin/approvals', label: 'Validations', icon: BadgeCheck },
  { href: '/admin/collection', label: 'Collecte', icon: BarChart3 },
  { href: '/admin/exports', label: 'Exports CSV', icon: Download },
  { href: '/admin/audit', label: 'Audit log', icon: ScrollText },
  { href: '/admin/settings', label: 'Paramètres', icon: SettingsIcon },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (user && user.role !== 'ADMIN') router.replace('/dashboard');
  }, [user, router]);

  if (!user) return <main className="p-12 text-ink-muted">…</main>;
  if (user.role !== 'ADMIN') return null;

  return (
    <div className="min-h-screen flex">
      <aside className="hidden md:flex flex-col w-64 bg-brand-green text-white p-4">
        <div className="font-bold text-lg mb-6 flex items-center gap-2">
          <ClipboardList className="h-5 w-5" />
          Admin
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
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto pt-4">
          <Link href="/dashboard" className="text-sm text-white/80 hover:text-white">← Retour à l&rsquo;app</Link>
        </div>
      </aside>
      <main className="flex-1 bg-surface p-6 overflow-y-auto">{children}</main>
    </div>
  );
}
