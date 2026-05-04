import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FeedService {
  constructor(private readonly prisma: PrismaService) {}

  async listFeed(viewerId: string, take = 40) {
    const conns = await this.prisma.connection.findMany({
      where: { OR: [{ userAId: viewerId }, { userBId: viewerId }] },
    });
    const peerIds = conns.map((r) => (r.userAId === viewerId ? r.userBId : r.userAId));
    const authorIds = [viewerId, ...peerIds];

    const posts = await this.prisma.feedPost.findMany({
      where: { authorId: { in: authorIds } },
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        author: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profile: { select: { photoUrl: true, title: true } },
          },
        },
      },
    });

    return posts.map((p) => ({
      id: p.id,
      body: p.body,
      createdAt: p.createdAt.toISOString(),
      author: {
        id: p.author.id,
        fullName: `${p.author.firstName} ${p.author.lastName}`.trim(),
        photoUrl: p.author.profile?.photoUrl ?? null,
        title: p.author.profile?.title ?? null,
      },
    }));
  }

  async createPost(authorId: string, body: string) {
    const u = await this.prisma.user.findFirst({
      where: { id: authorId, deletedAt: null, status: 'ACTIVE' },
    });
    if (!u) throw new NotFoundException('User not found');
    const p = await this.prisma.feedPost.create({
      data: { authorId, body: body.slice(0, 8000) },
    });
    return { id: p.id, createdAt: p.createdAt.toISOString() };
  }

  async deletePost(postId: string, userId: string, role: string) {
    const p = await this.prisma.feedPost.findUnique({ where: { id: postId } });
    if (!p) throw new NotFoundException('Post not found');
    if (p.authorId !== userId && role !== 'ADMIN') throw new ForbiddenException('Not allowed');
    await this.prisma.feedPost.delete({ where: { id: postId } });
    return { ok: true as const };
  }
}
