'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import { useState } from 'react';

import { connections as connectionsResource } from '@alumni/sdk';

import { api } from '@/lib/api';

type InviteIn = {
  id: string;
  fromUser: {
    id: string;
    firstName: string;
    lastName: string;
    profile: { photoUrl: string | null; title: string | null } | null;
  };
};

type Peer = {
  id: string;
  firstName: string;
  lastName: string;
  profile: { photoUrl: string | null; title: string | null } | null;
};

export default function NetworkPage() {
  const qc = useQueryClient();
  const [toUserId, setToUserId] = useState('');

  const { data: incoming } = useQuery({
    queryKey: ['conn-incoming'],
    queryFn: () => connectionsResource(api).pendingIncoming() as Promise<InviteIn[]>,
  });
  const { data: peers } = useQuery({
    queryKey: ['conn-list'],
    queryFn: () => connectionsResource(api).list() as Promise<Peer[]>,
  });
  const { data: suggestions } = useQuery({
    queryKey: ['conn-suggestions'],
    queryFn: () => connectionsResource(api).suggestions() as Promise<Peer[]>,
  });

  const accept = useMutation({
    mutationFn: (id: string) => connectionsResource(api).accept(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['conn-incoming'] });
      qc.invalidateQueries({ queryKey: ['conn-list'] });
    },
  });
  const reject = useMutation({
    mutationFn: (id: string) => connectionsResource(api).reject(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['conn-incoming'] }),
  });
  const invite = useMutation({
    mutationFn: (id: string) => connectionsResource(api).invite({ toUserId: id }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['conn-suggestions'] });
      setToUserId('');
    },
  });

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      <header>
        <h1 className="text-2xl font-bold text-brand-green">Réseau / Network</h1>
        <p className="text-sm text-ink-muted mt-1">Invitations et connexions (style LinkedIn).</p>
      </header>

      <section className="card space-y-3">
        <h2 className="font-semibold">Invitations reçues</h2>
        {!incoming?.length ? (
          <p className="text-sm text-ink-muted">Aucune invitation en attente.</p>
        ) : (
          <ul className="space-y-2">
            {incoming.map((inv) => (
              <li
                key={inv.id}
                className="flex items-center justify-between gap-2 border-b border-surface-border pb-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="relative h-10 w-10 rounded-full overflow-hidden bg-surface-border flex-shrink-0">
                    {inv.fromUser.profile?.photoUrl ? (
                      <Image
                        src={inv.fromUser.profile.photoUrl}
                        alt=""
                        fill
                        className="object-cover"
                        sizes="40px"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-brand-green text-sm font-bold">
                        {inv.fromUser.firstName.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium truncate">
                      {inv.fromUser.firstName} {inv.fromUser.lastName}
                    </div>
                    <div className="text-xs text-ink-muted truncate">
                      {inv.fromUser.profile?.title}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button
                    type="button"
                    className="btn-primary text-sm py-1.5 px-3"
                    onClick={() => accept.mutate(inv.id)}
                  >
                    Accepter
                  </button>
                  <button
                    type="button"
                    className="btn-ghost text-sm py-1.5 px-3"
                    onClick={() => reject.mutate(inv.id)}
                  >
                    Refuser
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Connexions</h2>
        {!peers?.length ? (
          <p className="text-sm text-ink-muted">Pas encore de connexions.</p>
        ) : (
          <ul className="space-y-2">
            {peers.map((p) => (
              <li key={p.id} className="flex items-center gap-2">
                <span className="font-medium">
                  {p.firstName} {p.lastName}
                </span>
                <span className="text-sm text-ink-muted">{p.profile?.title}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="font-semibold">Suggestions</h2>
        <p className="text-xs text-ink-muted">Même pays ou programme.</p>
        <ul className="space-y-2">
          {(suggestions ?? []).map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-2">
              <span>
                {s.firstName} {s.lastName}
              </span>
              <button
                type="button"
                className="btn-secondary text-sm py-1 px-2"
                onClick={() => invite.mutate(s.id)}
              >
                Inviter
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-2">
        <h2 className="font-semibold">Inviter par ID utilisateur</h2>
        <p className="text-xs text-ink-muted">Collez un UUID depuis l’annuaire (mode dev).</p>
        <div className="flex gap-2 flex-wrap">
          <input
            className="input flex-1 min-w-[200px]"
            placeholder="UUID"
            value={toUserId}
            onChange={(e) => setToUserId(e.target.value)}
          />
          <button
            type="button"
            className="btn-primary"
            disabled={!toUserId || invite.isPending}
            onClick={() => invite.mutate(toUserId)}
          >
            Envoyer
          </button>
        </div>
      </section>
    </div>
  );
}
