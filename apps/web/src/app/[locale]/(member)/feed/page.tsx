'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { feed as feedResource } from '@alumni/sdk';

import { api } from '@/lib/api';

type Post = {
  id: string;
  body: string;
  createdAt: string;
  author: { fullName: string; title: string | null };
};

export default function FeedPage() {
  const qc = useQueryClient();
  const [body, setBody] = useState('');

  const { data: posts } = useQuery({
    queryKey: ['feed'],
    queryFn: () => feedResource(api).list() as Promise<Post[]>,
  });

  const create = useMutation({
    mutationFn: (text: string) => feedResource(api).createPost({ body: text }),
    onSuccess: () => {
      setBody('');
      qc.invalidateQueries({ queryKey: ['feed'] });
    },
  });

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <header>
        <h1 className="text-2xl font-bold text-brand-green">Fil d’actualité</h1>
        <p className="text-sm text-ink-muted">Publications de vous et de vos connexions.</p>
      </header>

      <form
        className="card space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (body.trim().length < 1) return;
          create.mutate(body);
        }}
      >
        <textarea
          className="input min-h-[100px]"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Quoi de neuf ?"
        />
        <button type="submit" className="btn-primary" disabled={create.isPending}>
          Publier
        </button>
      </form>

      <ul className="space-y-4">
        {(posts ?? []).map((p) => (
          <li key={p.id} className="card">
            <div className="font-semibold text-brand-green">{p.author.fullName}</div>
            {p.author.title ? <div className="text-xs text-ink-muted">{p.author.title}</div> : null}
            <p className="text-sm text-ink-2 mt-2 whitespace-pre-wrap">{p.body}</p>
            <div className="text-xs text-ink-muted mt-2">
              {new Date(p.createdAt).toLocaleString()}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
