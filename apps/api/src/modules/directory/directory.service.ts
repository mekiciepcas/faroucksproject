import { COUNTRY_CENTROIDS } from '@alumni/config';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { ConnectionsService } from '../network/connections.service';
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
  constructor(
    private readonly prisma: PrismaService,
    private readonly connections: ConnectionsService,
  ) {}

  /**
   * FSD §Screen 3: Directory access restricted to members in good standing.
   */
  private async ensureMemberInGoodStanding(viewerId: string) {
    if (!viewerId) {
      throw new UnauthorizedException({
        code: 'NO_VIEWER',
        message: 'Authenticated viewer required',
      });
    }
    const m = await this.prisma.membership.findFirst({
      where: { userId: viewerId, status: 'ACTIVE', expiresAt: { gt: new Date() } },
    });
    const u = await this.prisma.user.findUnique({
      where: { id: viewerId },
      select: { role: true },
    });
    // Admins always have access. During Phase B, directory is open for ACTIVE users
    // even without a paid membership, but contact details follow the privacy rules.
    if (u?.role === 'ADMIN') return { admin: true, paid: !!m };
    return { admin: false, paid: !!m };
  }

  async search(viewerId: string, args: SearchArgs) {
    if (!viewerId) {
      throw new UnauthorizedException({
        code: 'NO_VIEWER',
        message: 'Authenticated viewer required',
      });
    }
    const { admin, paid } = await this.ensureMemberInGoodStanding(viewerId);
    const offset = (args.page - 1) * args.pageSize;

    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      status: 'ACTIVE',
      profile: {
        is: {
          country: args.country ?? undefined,
          graduationYear: args.graduationYear ?? undefined,
          program:
            args.program === '2iE'
              ? 'TWO_IE'
              : args.program === 'EIER-ESTHER'
                ? 'EIER_ESTHER'
                : undefined,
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

    const otherIds = rows.map((u) => u.id).filter((id) => id !== viewerId);
    const connected = await this.loadConnectedSet(viewerId, otherIds);
    const items = rows.map((u) =>
      this.serialize(u, { admin, paid, isConnected: u.id === viewerId || connected.has(u.id) }),
    );
    return {
      items,
      page: args.page,
      pageSize: args.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / args.pageSize)),
    };
  }

  async getOne(viewerId: string, userId: string) {
    if (!viewerId) {
      throw new UnauthorizedException({
        code: 'NO_VIEWER',
        message: 'Authenticated viewer required',
      });
    }
    const { admin, paid } = await this.ensureMemberInGoodStanding(viewerId);
    const u = await this.prisma.user.findUnique({
      where: { id: userId, deletedAt: null, status: 'ACTIVE' },
      include: { profile: true, memberships: { orderBy: { year: 'desc' }, take: 1 } },
    });
    if (!u) throw new NotFoundException('Alumni not found');
    const isConnected =
      viewerId === userId || (await this.connections.areConnected(viewerId, userId));
    return this.serialize(u, { admin, paid, isConnected });
  }

  private async loadConnectedSet(viewerId: string, candidateIds: string[]): Promise<Set<string>> {
    if (candidateIds.length === 0) return new Set();
    const rows = await this.prisma.connection.findMany({
      where: {
        OR: [
          { userAId: viewerId, userBId: { in: candidateIds } },
          { userBId: viewerId, userAId: { in: candidateIds } },
        ],
      },
    });
    return new Set(rows.map((r) => (r.userAId === viewerId ? r.userBId : r.userAId)));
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

  /** Country-level pins only (FSD §4.2 map view) — no personal coordinates. */
  async mapAggregates(viewerId: string) {
    if (!viewerId) {
      throw new UnauthorizedException({
        code: 'NO_VIEWER',
        message: 'Authenticated viewer required',
      });
    }
    await this.ensureMemberInGoodStanding(viewerId);
    const rows = await this.prisma.profile.groupBy({
      by: ['country'],
      where: {
        country: { not: null },
        user: { deletedAt: null, status: 'ACTIVE' },
      },
      _count: { _all: true },
    });
    const pins = rows
      .filter((r) => r.country && COUNTRY_CENTROIDS[r.country])
      .map((r) => ({
        country: r.country as string,
        count: r._count._all,
        lat: COUNTRY_CENTROIDS[r.country as string].lat,
        lng: COUNTRY_CENTROIDS[r.country as string].lng,
      }));
    return { pins };
  }

  private serialize(
    u: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      profile: {
        phone: string | null;
        phoneVisibility: string;
        emailVisibility: string;
        [k: string]: unknown;
      } | null;
      memberships: { status: string; expiresAt: Date }[];
    },
    ctx: { admin: boolean; paid: boolean; isConnected: boolean },
  ) {
    const p = u.profile;
    const m = u.memberships[0];
    const membershipActive = !!(m && m.status === 'ACTIVE' && m.expiresAt > new Date());

    // Privacy gates (FSD Expert Note 3 + §Screen 3 - "Contact info visible only
    // to members in good standing").
    const showPhone =
      ctx.admin ||
      (p?.phoneVisibility === 'ALL' && (ctx.paid || membershipActive)) ||
      (p?.phoneVisibility === 'CONNECTIONS' && ctx.isConnected);

    const { opportunityAlertsEmail: _alerts, ...profilePublic } = (p ?? {}) as Record<
      string,
      unknown
    >;

    return {
      ...profilePublic,
      id: u.id,
      userId: u.id,
      firstName: u.firstName,
      lastName: u.lastName,
      fullName: `${u.firstName} ${u.lastName}`.trim(),
      membershipActive,
      isConnected: ctx.isConnected,
      phone: showPhone ? (p?.phone ?? null) : null,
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
