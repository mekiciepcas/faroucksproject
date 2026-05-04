import type { FeedPostDto } from '@alumni/types';

import type { AlumniClient } from '../client';

export const feed = (c: AlumniClient) => ({
  list: () => c.request<unknown[]>('feed'),
  createPost: (dto: FeedPostDto) =>
    c.request<{ id: string; createdAt: string }>('feed/posts', { method: 'POST', json: dto }),
  deletePost: (id: string) => c.request<{ ok: true }>(`feed/posts/${id}`, { method: 'DELETE' }),
});
