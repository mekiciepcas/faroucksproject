import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import type { CreateNewsDto, UpdateNewsDto } from '@alumni/types';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NewsService {
  constructor(private readonly prisma: PrismaService) {}

  private slugify(title: string): string {
    const base = title
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 200);
    return base || 'news-item';
  }

  private async uniqueSlug(base: string): Promise<string> {
    let slug = base;
    for (let i = 0; i < 20; i++) {
      const clash = await this.prisma.news.findUnique({ where: { slug } });
      if (!clash) return slug;
      slug = `${base}-${i + 2}`;
    }
    throw new ConflictException('Could not allocate unique slug');
  }

  async latest(limit: number) {
    const now = new Date();
    const items = await this.prisma.news.findMany({
      where: { publishedAt: { not: null, lte: now } },
      orderBy: { publishedAt: 'desc' },
      take: limit,
      select: {
        id: true,
        title: true,
        slug: true,
        coverUrl: true,
        publishedAt: true,
      },
    });
    return {
      items: items.map((n) => ({
        id: n.id,
        title: n.title,
        slug: n.slug,
        coverUrl: n.coverUrl,
        publishedAt: n.publishedAt!.toISOString(),
      })),
    };
  }

  async listPublished(page: number, pageSize: number) {
    const now = new Date();
    const where = { publishedAt: { not: null, lte: now } as const };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.news.count({ where }),
      this.prisma.news.findMany({
        where,
        orderBy: { publishedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          title: true,
          slug: true,
          coverUrl: true,
          publishedAt: true,
        },
      }),
    ]);
    return {
      items: rows.map((n) => ({
        id: n.id,
        title: n.title,
        slug: n.slug,
        coverUrl: n.coverUrl,
        publishedAt: n.publishedAt!.toISOString(),
      })),
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async getPublishedBySlug(slug: string) {
    const now = new Date();
    const n = await this.prisma.news.findFirst({
      where: { slug, publishedAt: { not: null, lte: now } },
      include: { author: { select: { firstName: true, lastName: true } } },
    });
    if (!n) throw new NotFoundException('Article not found');
    return {
      id: n.id,
      title: n.title,
      slug: n.slug,
      coverUrl: n.coverUrl,
      body: n.body,
      publishedAt: n.publishedAt!.toISOString(),
      authorName: `${n.author.firstName} ${n.author.lastName}`.trim(),
    };
  }

  async create(authorId: string, dto: CreateNewsDto) {
    const baseSlug = dto.slug ?? this.slugify(dto.title);
    const slug = await this.uniqueSlug(baseSlug);
    const publishedAt = dto.publish ? new Date() : null;
    const created = await this.prisma.news.create({
      data: {
        authorId,
        title: dto.title,
        slug,
        coverUrl: dto.coverUrl ?? null,
        body: dto.body,
        publishedAt,
      },
    });
    return this.serializeAdmin(created);
  }

  async update(_actorId: string, id: string, dto: UpdateNewsDto) {
    const existing = await this.prisma.news.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Article not found');

    let nextSlug: string | undefined;
    if (dto.slug !== undefined && dto.slug !== existing.slug) {
      nextSlug = await this.uniqueSlug(dto.slug);
    }

    const updated = await this.prisma.news.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.body !== undefined ? { body: dto.body } : {}),
        ...(dto.coverUrl !== undefined ? { coverUrl: dto.coverUrl } : {}),
        ...(nextSlug !== undefined ? { slug: nextSlug } : {}),
        ...(dto.publish === true ? { publishedAt: new Date() } : {}),
        ...(dto.publish === false ? { publishedAt: null } : {}),
      },
    });
    return this.serializeAdmin(updated);
  }

  async publish(actorId: string, id: string) {
    void actorId;
    const existing = await this.prisma.news.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Article not found');
    const updated = await this.prisma.news.update({
      where: { id },
      data: { publishedAt: new Date() },
    });
    return this.serializeAdmin(updated);
  }

  async unpublish(actorId: string, id: string) {
    void actorId;
    const existing = await this.prisma.news.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Article not found');
    const updated = await this.prisma.news.update({
      where: { id },
      data: { publishedAt: null },
    });
    return this.serializeAdmin(updated);
  }

  private serializeAdmin(n: {
    id: string;
    title: string;
    slug: string;
    coverUrl: string | null;
    body: string;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: n.id,
      title: n.title,
      slug: n.slug,
      coverUrl: n.coverUrl,
      body: n.body,
      publishedAt: n.publishedAt?.toISOString() ?? null,
      createdAt: n.createdAt.toISOString(),
      updatedAt: n.updatedAt.toISOString(),
    };
  }
}
