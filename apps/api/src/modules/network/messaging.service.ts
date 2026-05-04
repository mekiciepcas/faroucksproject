import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { ConnectionsService } from './connections.service';
import { orderUserPair } from './order-pair';

@Injectable()
export class MessagingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly connections: ConnectionsService,
  ) {}

  async listConversations(userId: string) {
    const convs = await this.prisma.conversation.findMany({
      where: { OR: [{ participantAId: userId }, { participantBId: userId }] },
      orderBy: { updatedAt: 'desc' },
      include: {
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });

    const peerIds = convs.map((c) =>
      c.participantAId === userId ? c.participantBId : c.participantAId,
    );
    const peers = await this.prisma.user.findMany({
      where: { id: { in: peerIds } },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        profile: { select: { photoUrl: true, title: true } },
      },
    });
    const peerMap = new Map(peers.map((p) => [p.id, p]));

    return convs.map((c) => {
      const peerId = c.participantAId === userId ? c.participantBId : c.participantAId;
      const last = c.messages[0];
      return {
        id: c.id,
        peer: peerMap.get(peerId),
        lastMessage: last
          ? {
              body: last.body.slice(0, 200),
              createdAt: last.createdAt.toISOString(),
              readAt: last.readAt?.toISOString() ?? null,
            }
          : null,
        updatedAt: c.updatedAt.toISOString(),
      };
    });
  }

  async listMessages(userId: string, conversationId: string) {
    const c = await this.prisma.conversation.findUnique({ where: { id: conversationId } });
    if (!c) throw new NotFoundException('Conversation not found');
    if (c.participantAId !== userId && c.participantBId !== userId) {
      throw new ForbiddenException('Not a participant');
    }
    const msgs = await this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      take: 200,
    });
    return msgs.map((m) => ({
      id: m.id,
      senderId: m.senderId,
      body: m.body,
      readAt: m.readAt?.toISOString() ?? null,
      createdAt: m.createdAt.toISOString(),
    }));
  }

  async sendMessage(fromUserId: string, toUserId: string, body: string) {
    if (fromUserId === toUserId) throw new BadRequestException('Cannot message yourself');
    const ok = await this.connections.areConnected(fromUserId, toUserId);
    if (!ok)
      throw new ForbiddenException({
        code: 'NOT_CONNECTED',
        message: 'Messaging is limited to your connections',
      });

    const [participantAId, participantBId] = orderUserPair(fromUserId, toUserId);
    let conv = await this.prisma.conversation.findUnique({
      where: { participantAId_participantBId: { participantAId, participantBId } },
    });
    if (!conv) {
      conv = await this.prisma.conversation.create({
        data: { participantAId, participantBId },
      });
    }
    const msg = await this.prisma.message.create({
      data: {
        conversationId: conv.id,
        senderId: fromUserId,
        body: body.slice(0, 8000),
      },
    });

    const recipientId = fromUserId === participantAId ? participantBId : participantAId;
    await this.prisma.notification.create({
      data: {
        userId: recipientId,
        type: 'message',
        title: 'Nouveau message',
        body: body.slice(0, 180),
        targetUrl: `/messages/${fromUserId}`,
      },
    });

    return { id: msg.id, conversationId: conv.id, createdAt: msg.createdAt.toISOString() };
  }

  async markRead(userId: string, conversationId: string) {
    const c = await this.prisma.conversation.findUnique({ where: { id: conversationId } });
    if (!c) throw new NotFoundException('Conversation not found');
    if (c.participantAId !== userId && c.participantBId !== userId) {
      throw new ForbiddenException('Not a participant');
    }
    await this.prisma.message.updateMany({
      where: { conversationId, senderId: { not: userId }, readAt: null },
      data: { readAt: new Date() },
    });
    return { ok: true as const };
  }
}
