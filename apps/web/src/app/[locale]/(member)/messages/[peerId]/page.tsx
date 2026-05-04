'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import { messaging as messagingResource } from '@alumni/sdk';

import { Link } from '@/i18n/routing';
import { api } from '@/lib/api';

type Msg = { id: string; senderId: string; body: string; createdAt: string };
type ConvList = { id: string; peer?: { id: string } }[];

export default function MessageThreadPage() {
  const params = useParams();
  const peerId = (params?.peerId as string) ?? '';
  const qc = useQueryClient();
  const [body, setBody] = useState('');

  const { data: convs } = useQuery({
    queryKey: ['messaging-conv'],
    queryFn: () => messagingResource(api).conversations() as Promise<ConvList>,
  });
  const conversationId = convs?.find((c) => c.peer?.id === peerId)?.id;

  const { data: messages } = useQuery({
    queryKey: ['messaging-msgs', conversationId],
    queryFn: () => messagingResource(api).messages(conversationId!) as Promise<Msg[]>,
    enabled: !!conversationId,
  });

  const send = useMutation({
    mutationFn: () => messagingResource(api).send({ toUserId: peerId, body }),
    onSuccess: () => {
      setBody('');
      qc.invalidateQueries({ queryKey: ['messaging-conv'] });
      qc.invalidateQueries({ queryKey: ['messaging-msgs'] });
    },
  });

  if (!peerId) return null;

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <Link href="/messages" className="text-sm text-brand-green hover:underline">
        ← Retour
      </Link>
      <h1 className="text-xl font-bold text-brand-green">Conversation</h1>
      {!conversationId ? (
        <p className="text-sm text-ink-muted">
          Ouvrez une conversation depuis la liste ou envoyez un premier message.
        </p>
      ) : null}
      <ul className="space-y-2 min-h-[200px]">
        {(messages ?? []).map((m) => (
          <li key={m.id} className="text-sm">
            <span className="text-ink-muted text-xs">{new Date(m.createdAt).toLocaleString()}</span>
            <p className="whitespace-pre-wrap">{m.body}</p>
          </li>
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (body.trim().length < 1) return;
          send.mutate();
        }}
      >
        <textarea
          className="input min-h-[80px] flex-1"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Message…"
        />
        <button type="submit" className="btn-primary self-end" disabled={send.isPending}>
          Envoyer
        </button>
      </form>
    </div>
  );
}
