import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

interface ListArgs {
  page: number;
  pageSize: number;
  type?: 'JOB' | 'PROJECT' | 'INTERNSHIP' | 'PARTNERSHIP';
  country?: string;
  sector?: string;
  q?: string;
  relevantForMe?: boolean;
}

@Injectable()
export class OpportunitiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async list(viewerId: string, args: ListArgs) {
    const where: Prisma.OpportunityWhereInput = {
      isArchived: false,
      ...(args.type ? { type: args.type } : {}),
      ...(args.country ? { country: args.country } : {}),
      ...(args.sector ? { sector: args.sector } : {}),
      ...(args.q && args.q.length >= 2
        ? {
            OR: [
              { title: { contains: args.q, mode: 'insensitive' } },
              { company: { contains: args.q, mode: 'insensitive' } },
              { location: { contains: args.q, mode: 'insensitive' } },
              { description: { contains: args.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    if (args.relevantForMe) {
      const me = await this.prisma.profile.findUnique({ where: { userId: viewerId } });
      if (me) {
        const ors: Prisma.OpportunityWhereInput[] = [];
        if (me.country) ors.push({ country: me.country });
        // Naive sector match by exact value; can be replaced by tag matching later.
        ors.push({ sector: { contains: me.fieldOfStudy ?? '', mode: 'insensitive' } });
        if (ors.length) where.AND = [{ OR: ors }];
      }
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.opportunity.count({ where }),
      this.prisma.opportunity.findMany({
        where,
        include: { author: { include: { profile: true } } },
        orderBy: { publishedAt: 'desc' },
        skip: (args.page - 1) * args.pageSize,
        take: args.pageSize,
      }),
    ]);

    return {
      items: items.map((o) => this.serialize(o)),
      page: args.page,
      pageSize: args.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / args.pageSize)),
    };
  }

  async getOne(id: string) {
    const o = await this.prisma.opportunity.findUnique({
      where: { id },
      include: { author: { include: { profile: true } } },
    });
    if (!o) throw new NotFoundException('Opportunity not found');
    return this.serialize(o);
  }

  async create(authorId: string, dto: Parameters<OpportunitiesService['list']>[1] extends never ? never : Record<string, unknown>) {
    // Permission: author must be VERIFIED or ADMIN (FSD §4.3).
    const u = await this.prisma.user.findUnique({ where: { id: authorId } });
    if (!u || (u.role !== 'VERIFIED' && u.role !== 'ADMIN')) {
      throw new ForbiddenException({ code: 'INSUFFICIENT_ROLE', message: 'Only verified members can post opportunities' });
    }

    const created = await this.prisma.opportunity.create({
      data: {
        ...(dto as Prisma.OpportunityUncheckedCreateInput),
        authorId,
      },
      include: { author: { include: { profile: true } } },
    });

    // Fan-out: notify users whose profile matches sector or country (FSD §4.3 - email alerts).
    void this.fanOut(created.id, created.country, created.sector);

    return this.serialize(created);
  }

  async update(id: string, authorId: string, role: string, dto: Record<string, unknown>) {
    const o = await this.prisma.opportunity.findUnique({ where: { id } });
    if (!o) throw new NotFoundException('Opportunity not found');
    if (o.authorId !== authorId && role !== 'ADMIN') {
      throw new ForbiddenException({ code: 'NOT_OWNER', message: 'Not the author' });
    }
    const updated = await this.prisma.opportunity.update({
      where: { id },
      data: dto as Prisma.OpportunityUncheckedUpdateInput,
      include: { author: { include: { profile: true } } },
    });
    return this.serialize(updated);
  }

  async remove(id: string, authorId: string, role: string) {
    const o = await this.prisma.opportunity.findUnique({ where: { id } });
    if (!o) throw new NotFoundException('Opportunity not found');
    if (o.authorId !== authorId && role !== 'ADMIN') {
      throw new ForbiddenException({ code: 'NOT_OWNER', message: 'Not the author' });
    }
    await this.prisma.opportunity.update({ where: { id }, data: { isArchived: true } });
    return { ok: true as const };
  }

  // -----------------------------------------------------------------------

  private async fanOut(opportunityId: string, country: string, sector: string) {
    const matches = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        status: 'ACTIVE',
        profile: {
          is: { OR: [{ country }, { fieldOfStudy: { contains: sector, mode: 'insensitive' } }] },
        },
      },
      select: { id: true },
      take: 500,
    });
    await Promise.all(
      matches.map((m) =>
        this.notifications.create(m.id, {
          type: 'opportunity_new',
          title: 'Nouvelle opportunité pertinente',
          body: 'Une nouvelle opportunité correspond à votre profil.',
          targetUrl: `/opportunities/${opportunityId}`,
        }),
      ),
    );
  }

  private serialize(o: Prisma.OpportunityGetPayload<{ include: { author: { include: { profile: true } } } }>) {
    return {
      id: o.id,
      type: o.type,
      title: o.title,
      company: o.company,
      location: o.location,
      country: o.country,
      sector: o.sector,
      description: o.description,
      applyUrl: o.applyUrl,
      contactEmail: o.contactEmail,
      publishedAt: o.publishedAt.toISOString(),
      expiresAt: o.expiresAt?.toISOString() ?? null,
      author: {
        id: o.author.id,
        fullName: `${o.author.firstName} ${o.author.lastName}`.trim(),
        photoUrl: o.author.profile?.photoUrl ?? null,
      },
    };
  }
}
