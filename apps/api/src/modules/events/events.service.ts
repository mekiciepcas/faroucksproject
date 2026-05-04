import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import ical from 'ical-generator';

import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

interface ListArgs {
  page: number;
  pageSize: number;
  scope: 'UPCOMING' | 'PAST';
  type?: 'AG' | 'GALA' | 'WEBINAR' | 'LOCAL_MEETUP';
  q?: string;
}

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly mail: MailService,
  ) {}

  async list(viewerId: string, args: ListArgs) {
    const now = new Date();
    const where: Prisma.EventWhereInput = {
      ...(args.scope === 'UPCOMING' ? { startsAt: { gte: now } } : { startsAt: { lt: now } }),
      ...(args.type ? { type: args.type } : {}),
      ...(args.q && args.q.length >= 2
        ? {
            OR: [
              { title: { contains: args.q, mode: 'insensitive' } },
              { description: { contains: args.q, mode: 'insensitive' } },
              { location: { contains: args.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.event.count({ where }),
      this.prisma.event.findMany({
        where,
        orderBy: { startsAt: args.scope === 'UPCOMING' ? 'asc' : 'desc' },
        skip: (args.page - 1) * args.pageSize,
        take: args.pageSize,
        include: { _count: { select: { registrations: true } } },
      }),
    ]);

    const myRegs = await this.prisma.eventRegistration.findMany({
      where: { userId: viewerId, eventId: { in: items.map((e) => e.id) } },
      select: { eventId: true },
    });
    const registeredSet = new Set(myRegs.map((r) => r.eventId));

    return {
      items: items.map((e) => ({
        id: e.id,
        title: e.title,
        type: e.type,
        startsAt: e.startsAt.toISOString(),
        endsAt: e.endsAt.toISOString(),
        location: e.location,
        onlineUrl: e.onlineUrl,
        coverUrl: e.coverUrl,
        description: e.description,
        ticketPriceFcfa: e.ticketPriceFcfa,
        capacity: e.capacity,
        registeredCount: e._count.registrations,
        isRegistered: registeredSet.has(e.id),
        postEventSummary: e.postEventSummary,
        postEventPhotoUrls: e.postEventPhotoUrls,
      })),
      page: args.page,
      pageSize: args.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / args.pageSize)),
    };
  }

  async create(organizerId: string, role: string, dto: Prisma.EventUncheckedCreateInput) {
    if (role !== 'ADMIN' && role !== 'VERIFIED') {
      throw new ForbiddenException({
        code: 'INSUFFICIENT_ROLE',
        message: 'Only verified members can create events',
      });
    }
    return this.prisma.event.create({ data: { ...dto, organizerId } });
  }

  async update(
    eventId: string,
    userId: string,
    role: string,
    dto: Prisma.EventUncheckedUpdateInput,
  ) {
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundException('Event not found');
    if (role !== 'ADMIN' && event.organizerId !== userId) {
      throw new ForbiddenException({
        code: 'NOT_ORGANIZER',
        message: 'Only the organizer or an admin can update this event',
      });
    }
    return this.prisma.event.update({ where: { id: eventId }, data: dto });
  }

  async getOne(eventId: string, viewerId: string) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      include: { _count: { select: { registrations: true } } },
    });
    if (!event) throw new NotFoundException('Event not found');
    const reg = await this.prisma.eventRegistration.findUnique({
      where: { eventId_userId: { eventId, userId: viewerId } },
    });
    return {
      id: event.id,
      title: event.title,
      type: event.type,
      startsAt: event.startsAt.toISOString(),
      endsAt: event.endsAt.toISOString(),
      location: event.location,
      onlineUrl: event.onlineUrl,
      coverUrl: event.coverUrl,
      description: event.description,
      ticketPriceFcfa: event.ticketPriceFcfa,
      capacity: event.capacity,
      registeredCount: event._count.registrations,
      isRegistered: reg?.status === 'REGISTERED',
      postEventSummary: event.postEventSummary,
      postEventPhotoUrls: event.postEventPhotoUrls,
    };
  }

  async register(eventId: string, userId: string) {
    const event = await this.prisma.event.findUnique({
      where: { id: eventId },
      include: { _count: { select: { registrations: true } } },
    });
    if (!event) throw new NotFoundException('Event not found');
    if (event.startsAt < new Date())
      throw new ForbiddenException({ code: 'EVENT_PAST', message: 'Event has already started' });
    if (event.capacity && event._count.registrations >= event.capacity) {
      throw new ForbiddenException({ code: 'EVENT_FULL', message: 'Event is full' });
    }

    await this.prisma.eventRegistration.upsert({
      where: { eventId_userId: { eventId, userId } },
      update: { status: 'REGISTERED' },
      create: { eventId, userId, status: 'REGISTERED' },
    });

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (user) {
      await this.mail.send({
        to: user.email,
        subject: `Inscription confirmée - ${event.title}`,
        text: `Votre inscription à "${event.title}" est confirmée. Démarre le ${event.startsAt.toISOString()}.`,
        html: `<p>Votre inscription à <strong>${event.title}</strong> est confirmée.</p><p>Date : ${event.startsAt.toLocaleString('fr-FR')}</p>${event.onlineUrl ? `<p>Lien : <a href="${event.onlineUrl}">${event.onlineUrl}</a></p>` : ''}`,
      });
    }

    await this.notifications.create(userId, {
      type: 'event_registered',
      title: `Inscription confirmée: ${event.title}`,
      body: `Démarre le ${event.startsAt.toLocaleString('fr-FR')}`,
      targetUrl: `/events/${eventId}`,
    });

    return { ok: true as const };
  }

  async unregister(eventId: string, userId: string) {
    await this.prisma.eventRegistration.deleteMany({ where: { eventId, userId } });
    return { ok: true as const };
  }

  async ics(eventId: string) {
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundException('Event not found');
    const cal = ical({ name: 'Alumni 2iE & EIER-ESTHER' });
    cal.createEvent({
      start: event.startsAt,
      end: event.endsAt,
      summary: event.title,
      description: event.description,
      location: event.location ?? event.onlineUrl ?? '',
      url: event.onlineUrl ?? undefined,
    });
    return cal.toString();
  }
}
