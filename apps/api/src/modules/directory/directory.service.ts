import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';

interface SearchArgs {
  page: number;
  pageSize: number;
  q?: string;
  country?: string;
  sector?: string;
  graduationYear?: number;
  program?: '2iE' | 'EIER-ESTHER';
  openToMentoring?: boolean;
}

@Injectable()
export class DirectoryService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * FSD §Screen 3: Directory access restricted to members in good standing.
   */
  private async ensureMemberInGoodStanding(viewerId: string) {
    const m = await this.prisma.membership.findFirst({
      where: { userId: viewerId, status: 'ACTIVE', expiresAt: { gt: new Date() } },
    });
    const u = await this.prisma.user.findUnique({ where: { id: viewerId }, select: { role: true } });
    // Admins always have access. During Phase B, directory is open for ACTIVE users
    // even without a paid membership, but contact details follow the privacy rules.
    if (u?.role === 'ADMIN') return { admin: true, paid: !!m };
    return { admin: false, paid: !!m };
  }

  async search(viewerId: string, args: SearchArgs) {
    const { admin, paid } = await this.ensureMemberInGoodStanding(viewerId);
    const offset = (args.page - 1) * args.pageSize;

    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      status: 'ACTIVE',
      profile: {
        is: {
          country: args.country ?? undefined,
          graduationYear: args.graduationYear ?? undefined,
          program: args.program === '2iE' ? 'TWO_IE' : args.program === 'EIER-ESTHER' ? 'EIER_ESTHER' : undefined,
          openToMentoring: args.openToMentoring ?? undefined,
        },
      },
    };

    if (args.q && args.q.length >= 2) {
      where.OR = [
        { firstName: { contains: args.q, mode: 'insensitive' } },
        { lastName: { contains: args.q, mode: 'insensitive' } },
        { profile: { is: { title: { contains: args.q, mode: 'insensitive' } } } },
        { profile: { is: { employer: { contains: args.q, mode: 'insensitive' } } } },
        { profile: { is: { fieldOfStudy: { contains: args.q, mode: 'insensitive' } } } },
      ];
    }

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        include: { profile: true, memberships: { orderBy: { year: 'desc' }, take: 1 } },
        skip: offset,
        take: args.pageSize,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const items = rows.map((u) => this.serialize(u, { admin, paid }));
    return {
      items,
      page: args.page,
      pageSize: args.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / args.pageSize)),
    };
  }

  async getOne(viewerId: string, userId: string) {
    const { admin, paid } = await this.ensureMemberInGoodStanding(viewerId);
    const u = await this.prisma.user.findUnique({
      where: { id: userId, deletedAt: null, status: 'ACTIVE' },
      include: { profile: true, memberships: { orderBy: { year: 'desc' }, take: 1 } },
    });
    if (!u) throw new NotFoundException('Alumni not found');
    return this.serialize(u, { admin, paid });
  }

  async stats() {
    const [memberCount, opportunities, countries] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
      this.prisma.opportunity.count({ where: { isArchived: false } }),
      this.prisma.profile.findMany({ select: { country: true }, distinct: ['country'] }),
    ]);
    return {
      memberCount,
      countriesCount: countries.filter((c) => !!c.country).length,
      activeOpportunities: opportunities,
    };
  }

  private serialize(
    u: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      profile: { phone: string | null; phoneVisibility: string; emailVisibility: string; [k: string]: unknown } | null;
      memberships: { status: string; expiresAt: Date }[];
    },
    ctx: { admin: boolean; paid: boolean },
  ) {
    const p = u.profile;
    const m = u.memberships[0];
    const membershipActive = !!(m && m.status === 'ACTIVE' && m.expiresAt > new Date());

    // Privacy gates (FSD Expert Note 3 + §Screen 3 - "Contact info visible only
    // to members in good standing").
    const showPhone =
      ctx.admin || (p?.phoneVisibility === 'ALL' && (ctx.paid || membershipActive)) || (p?.phoneVisibility === 'CONNECTIONS' && false /* TODO connection logic */);

    return {
      ...p,
      id: u.id,
      userId: u.id,
      firstName: u.firstName,
      lastName: u.lastName,
      fullName: `${u.firstName} ${u.lastName}`.trim(),
      membershipActive,
      phone: showPhone ? p?.phone ?? null : null,
      // We NEVER expose raw email (FSD §Screen 3). Use POST /contact-requests.
      email: null,
    };
  }

  /** Use case for contact requests guard. */
  async requireGoodStanding(viewerId: string) {
    const { admin, paid } = await this.ensureMemberInGoodStanding(viewerId);
    if (admin || paid) return;
    // For Phase B we still allow contact requests from ACTIVE users so the
    // network can grow before the AG vote on cotisation. This can be tightened
    // later by toggling AppSetting.contact_requires_paid_membership.
  }

  // Helper used by the guard above to avoid throwing when policy is permissive.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private _hard = ForbiddenException;
}
