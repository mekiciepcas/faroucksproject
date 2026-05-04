'use client';

import { useQuery } from '@tanstack/react-query';

import { messaging as messagingResource } from '@alumni/sdk';

import { Link as I18nLink } from '@/i18n/routing';
import { api } from '@/lib/api';

type Conv = {
  id: string;
  peer?: { id: string; firstName: string; lastName: string };
  lastMessage: { body: string; createdAt: string } | null;
  updatedAt: string;
};

export default function MessagesPage() {
  const { data } = useQuery({
    queryKey: ['messaging-conv'],
    queryFn: () => messagingResource(api).conversations() as Promise<Conv[]>,
  });

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <header>
        <h1 className="text-2xl font-bold text-brand-green">Messages</h1>
        <p className="text-sm text-ink-muted">Avec vos connexions uniquement.</p>
      </header>
      <ul className="card divide-y divide-surface-border">
        {(data ?? [])
          .filter((c) => c.peer?.id)
          .map((c) => (
            <li key={c.id}>
              <I18nLink
                href={`/messages/${c.peer!.id}`}
                className="block py-3 hover:bg-surface-border/30 px-2 -mx-2 rounded-xl"
              >
                <div className="font-medium">
                  {c.peer ? `${c.peer.firstName} ${c.peer.lastName}` : '—'}
                </div>
                {c.lastMessage ? (
                  <div className="text-sm text-ink-muted line-clamp-2">{c.lastMessage.body}</div>
                ) : null}
              </I18nLink>
            </li>
          ))}
      </ul>
      {(data ?? []).filter((c) => c.peer?.id).length === 0 ? (
        <p className="text-ink-muted text-sm">Aucune conversation.</p>
      ) : null}
    </div>
  );
}
