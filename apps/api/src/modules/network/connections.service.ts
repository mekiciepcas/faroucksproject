import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { orderUserPair } from './order-pair';

@Injectable()
export class ConnectionsService {
  constructor(private readonly prisma: PrismaService) {}

  async areConnected(a: string, b: string): Promise<boolean> {
    if (a === b) return true;
    const [userAId, userBId] = orderUserPair(a, b);
    const row = await this.prisma.connection.findUnique({
      where: { userAId_userBId: { userAId, userBId } },
    });
    return !!row;
  }

  async sendInvite(fromUserId: string, toUserId: string) {
    if (fromUserId === toUserId) throw new BadRequestException('Cannot invite yourself');
    const [a, b] = orderUserPair(fromUserId, toUserId);
    const existingConn = await this.prisma.connection.findUnique({
      where: { userAId_userBId: { userAId: a, userBId: b } },
    });
    if (existingConn)
      throw new ConflictException({ code: 'ALREADY_CONNECTED', message: 'Already connected' });

    const reverse = await this.prisma.connectionInvite.findFirst({
      where: {
        fromUserId: toUserId,
        toUserId: fromUserId,
        status: 'PENDING',
      },
    });
    if (reverse) {
      return this.acceptInvite(reverse.id, fromUserId);
    }

    const dup = await this.prisma.connectionInvite.findFirst({
      where: {
        fromUserId,
        toUserId,
        status: 'PENDING',
      },
    });
    if (dup)
      throw new ConflictException({ code: 'INVITE_PENDING', message: 'Invitation already sent' });

    const inv = await this.prisma.connectionInvite.create({
      data: { fromUserId, toUserId, status: 'PENDING' },
      include: { fromUser: { select: { firstName: true, lastName: true } } },
    });

    await this.prisma.notification.create({
      data: {
        userId: toUserId,
        type: 'connection_invite',
        title: 'Demande de connexion',
        body: `${inv.fromUser.firstName} ${inv.fromUser.lastName} souhaite se connecter avec vous.`,
        targetUrl: `/network`,
      },
    });

    return { id: inv.id, status: inv.status };
  }

  async listIncoming(userId: string) {
    return this.prisma.connectionInvite.findMany({
      where: { toUserId: userId, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
      include: {
        fromUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profile: { select: { photoUrl: true, title: true } },
          },
        },
      },
    });
  }

  async listOutgoing(userId: string) {
    return this.prisma.connectionInvite.findMany({
      where: { fromUserId: userId, status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
      include: {
        toUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            profile: { select: { photoUrl: true, title: true } },
          },
        },
      },
    });
  }

  async acceptInvite(inviteId: string, userId: string) {
    const inv = await this.prisma.connectionInvite.findUnique({ where: { id: inviteId } });
    if (!inv) throw new NotFoundException('Invitation not found');
    if (inv.toUserId !== userId) throw new ForbiddenException('Not the recipient');
    if (inv.status !== 'PENDING') throw new BadRequestException('Invitation is no longer pending');

    const [userAId, userBId] = orderUserPair(inv.fromUserId, inv.toUserId);
    await this.prisma.$transaction([
      this.prisma.connection.create({ data: { userAId, userBId } }),
      this.prisma.connectionInvite.update({
        where: { id: inviteId },
        data: { status: 'ACCEPTED', respondedAt: new Date() },
      }),
    ]);

    return { ok: true as const };
  }

  async rejectInvite(inviteId: string, userId: string) {
    const inv = await this.prisma.connectionInvite.findUnique({ where: { id: inviteId } });
    if (!inv) throw new NotFoundException('Invitation not found');
    if (inv.toUserId !== userId) throw new ForbiddenException('Not the recipient');
    if (inv.status !== 'PENDING') throw new BadRequestException('Invitation is no longer pending');
    await this.prisma.connectionInvite.delete({ where: { id: inviteId } });
    return { ok: true as const };
  }

  async listConnections(userId: string) {
    const rows = await this.prisma.connection.findMany({
      where: { OR: [{ userAId: userId }, { userBId: userId }] },
      orderBy: { createdAt: 'desc' },
    });
    const peerIds = rows.map((r) => (r.userAId === userId ? r.userBId : r.userAId));
    if (peerIds.length === 0) return [];
    const users = await this.prisma.user.findMany({
      where: { id: { in: peerIds } },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        profile: {
          select: { photoUrl: true, title: true, employer: true, city: true, country: true },
        },
      },
    });
    const order = new Map(peerIds.map((id, i) => [id, i]));
    users.sort((x, y) => (order.get(x.id) ?? 0) - (order.get(y.id) ?? 0));
    return users;
  }

  async suggestions(userId: string, limit = 8) {
    const me = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!me?.profile) return [];

    const connected = await this.prisma.connection.findMany({
      where: { OR: [{ userAId: userId }, { userBId: userId }] },
    });
    const peerIds = new Set(connected.map((r) => (r.userAId === userId ? r.userBId : r.userAId)));
    peerIds.add(userId);

    const pending = await this.prisma.connectionInvite.findMany({
      where: {
        OR: [
          { fromUserId: userId, status: 'PENDING' },
          { toUserId: userId, status: 'PENDING' },
        ],
      },
    });
    for (const p of pending) {
      peerIds.add(p.fromUserId);
      peerIds.add(p.toUserId);
    }

    const country = me.profile.country;
    const program = me.profile.program;
    const profileOr: Prisma.ProfileWhereInput[] = [];
    if (country) profileOr.push({ country });
    if (program) profileOr.push({ program });
    if (profileOr.length === 0) return [];

    const candidates = await this.prisma.user.findMany({
      where: {
        id: { notIn: [...peerIds] },
        deletedAt: null,
        status: 'ACTIVE',
        profile: {
          is: { OR: profileOr },
        },
      },
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        profile: { select: { photoUrl: true, title: true, country: true, program: true } },
      },
    });

    return candidates;
  }
}
