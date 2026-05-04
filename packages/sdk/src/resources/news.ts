import type { CreateNewsDto, NewsListQuery, UpdateNewsDto } from '@alumni/types';

import type { AlumniClient } from '../client';

const qs = (q: Record<string, unknown>) =>
  new URLSearchParams(
    Object.entries(q).reduce<Record<string, string>>((acc, [k, v]) => {
      if (v !== undefined && v !== null && v !== '') acc[k] = String(v);
      return acc;
    }, {}),
  ).toString();

export interface NewsCard {
  id: string;
  title: string;
  slug: string;
  coverUrl: string | null;
  publishedAt: string;
}

export interface NewsArticle extends NewsCard {
  body: string;
  authorName: string;
}

export const news = (c: AlumniClient) => ({
  latest: (limit = 3) => c.request<{ items: NewsCard[] }>(`news/latest?${qs({ limit })}`),
  list: (query: Partial<NewsListQuery> = {}) =>
    c.request<{
      items: NewsCard[];
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
    }>(`news?${qs(query)}`),
  bySlug: (slug: string) => c.request<NewsArticle>(`news/by-slug/${encodeURIComponent(slug)}`),
  /** Admin */
  create: (dto: CreateNewsDto) => c.request<unknown>('admin/news', { method: 'POST', json: dto }),
  update: (id: string, dto: UpdateNewsDto) =>
    c.request<unknown>(`admin/news/${id}`, { method: 'PATCH', json: dto }),
  publish: (id: string) => c.request<unknown>(`admin/news/${id}/publish`, { method: 'POST' }),
  unpublish: (id: string) => c.request<unknown>(`admin/news/${id}/unpublish`, { method: 'POST' }),
});
