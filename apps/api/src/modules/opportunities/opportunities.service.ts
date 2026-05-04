import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { getPublicWebUrl } from '../../config/public-url';
import { MailService } from '../mail/mail.service';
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
    private readonly mail: MailService,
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

  async create(
    authorId: string,
    dto: Parameters<OpportunitiesService['list']>[1] extends never
      ? never
      : Record<string, unknown>,
  ) {
    // Permission: author must be VERIFIED or ADMIN (FSD §4.3).
    const u = await this.prisma.user.findUnique({ where: { id: authorId } });
    if (!u || (u.role !== 'VERIFIED' && u.role !== 'ADMIN')) {
      throw new ForbiddenException({
        code: 'INSUFFICIENT_ROLE',
        message: 'Only verified members can post opportunities',
      });
    }

    const created = await this.prisma.opportunity.create({
      data: {
        ...(dto as Prisma.OpportunityUncheckedCreateInput),
        authorId,
      },
      include: { author: { include: { profile: true } } },
    });

    // Fan-out: notify users whose profile matches sector or country (FSD §4.3 - email alerts).
    void this.fanOut(created.id, created.authorId, created.title, created.country, created.sector);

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
  // Internal application flow

  async apply(
    opportunityId: string,
    userId: string,
    dto: { coverLetter?: string; cvUrl?: string },
  ) {
    const opportunity = await this.prisma.opportunity.findUnique({
      where: { id: opportunityId },
    });
    if (!opportunity) throw new NotFoundException('Opportunity not found');
    if (opportunity.isArchived) {
      throw new BadRequestException({
        code: 'OPPORTUNITY_ARCHIVED',
        message: 'Opportunity is archived',
      });
    }
    if (opportunity.expiresAt && opportunity.expiresAt < new Date()) {
      throw new BadRequestException({
        code: 'OPPORTUNITY_EXPIRED',
        message: 'Opportunity has expired',
      });
    }
    if (opportunity.authorId === userId) {
      throw new BadRequestException({
        code: 'AUTHOR_CANNOT_APPLY',
        message: 'Authors cannot apply to their own opportunity',
      });
    }

    const existing = await this.prisma.opportunityApplication.findUnique({
      where: { opportunityId_userId: { opportunityId, userId } },
    });
    if (existing) {
      throw new ConflictException({
        code: 'ALREADY_APPLIED',
        message: 'You already applied to this opportunity',
      });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) throw new NotFoundException('User not found');

    const phoneShared = user.profile?.phoneVisibility !== 'HIDDEN';
    const snapshot = {
      fullName: `${user.firstName} ${user.lastName}`.trim(),
      email: user.email,
      phone: phoneShared ? (user.profile?.phone ?? null) : null,
      program: user.profile?.program ?? null,
      graduationYear: user.profile?.graduationYear ?? null,
      fieldOfStudy: user.profile?.fieldOfStudy ?? null,
      city: user.profile?.city ?? null,
      country: user.profile?.country ?? null,
      linkedinUrl: user.profile?.linkedinUrl ?? null,
      websiteUrl: user.profile?.websiteUrl ?? null,
      bio: user.profile?.bio ?? null,
      photoUrl: user.profile?.photoUrl ?? null,
    } as const;

    const created = await this.prisma.opportunityApplication.create({
      data: {
        opportunityId,
        userId,
        coverLetter: dto.coverLetter,
        cvUrl: dto.cvUrl,
        snapshot: snapshot as unknown as Prisma.InputJsonValue,
      },
    });

    void this.notifyAdminsNewApplication(opportunity.id, opportunity.title, snapshot.fullName);

    await this.notifications.create(userId, {
      type: 'opportunity_application_submitted',
      title: 'Başvurunuz alındı',
      body: `« ${opportunity.title} » başvurunuz iletildi.`,
      targetUrl: `/opportunities/${opportunityId}`,
    });

    return this.serializeApplication(created);
  }

  async myApplications(userId: string) {
    const items = await this.prisma.opportunityApplication.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { opportunity: true },
    });
    return items.map((a) => ({
      id: a.id,
      status: a.status,
      createdAt: a.createdAt.toISOString(),
      coverLetter: a.coverLetter,
      cvUrl: a.cvUrl,
      adminNote: a.adminNote,
      opportunity: {
        id: a.opportunity.id,
        title: a.opportunity.title,
        company: a.opportunity.company,
        type: a.opportunity.type,
      },
    }));
  }

  async withdrawApplication(applicationId: string, userId: string) {
    const app = await this.prisma.opportunityApplication.findUnique({
      where: { id: applicationId },
    });
    if (!app) throw new NotFoundException('Application not found');
    if (app.userId !== userId) {
      throw new ForbiddenException({ code: 'NOT_OWNER', message: 'Not the applicant' });
    }
    if (app.status === 'WITHDRAWN') return { ok: true as const };
    await this.prisma.opportunityApplication.update({
      where: { id: applicationId },
      data: { status: 'WITHDRAWN' },
    });
    return { ok: true as const };
  }

  async myApplicationFor(opportunityId: string, userId: string) {
    const app = await this.prisma.opportunityApplication.findUnique({
      where: { opportunityId_userId: { opportunityId, userId } },
    });
    return app ? this.serializeApplication(app) : null;
  }

  // -----------------------------------------------------------------------

  private async fanOut(
    opportunityId: string,
    authorId: string,
    title: string,
    country: string,
    sector: string,
  ) {
    const baseUrl = getPublicWebUrl();
    const targetPath = `/opportunities/${opportunityId}`;

    const matches = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        status: 'ACTIVE',
        NOT: { id: authorId },
        profile: {
          is: { OR: [{ country }, { fieldOfStudy: { contains: sector, mode: 'insensitive' } }] },
        },
      },
      select: { id: true, email: true, profile: { select: { opportunityAlertsEmail: true } } },
      take: 500,
    });

    await Promise.all(
      matches.map((m) =>
        this.notifications.create(m.id, {
          type: 'opportunity_new',
          title: 'Nouvelle opportunité pertinente',
          body: 'Une nouvelle opportunité correspond à votre profil.',
          targetUrl: targetPath,
        }),
      ),
    );

    const link = `${baseUrl.replace(/\/$/, '')}${targetPath}`;
    const emailBody = `Une nouvelle opportunité pourrait vous intéresser : « ${title} ».\n\nVoir : ${link}`;
    const emailHtml = `<p>Une nouvelle opportunité pourrait vous intéresser : <strong>${title}</strong>.</p><p><a href="${link}">Ouvrir l’opportunité</a></p>`;

    let emailsSent = 0;
    const maxEmails = 50;
    for (const m of matches) {
      if (!m.profile?.opportunityAlertsEmail || emailsSent >= maxEmails) continue;
      await this.mail.send({
        to: m.email,
        subject: `Nouvelle opportunité — ${title}`,
        text: emailBody,
        html: emailHtml,
      });
      emailsSent += 1;
    }
  }

  private serialize(
    o: Prisma.OpportunityGetPayload<{ include: { author: { include: { profile: true } } } }>,
  ) {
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

  private serializeApplication(a: Prisma.OpportunityApplicationGetPayload<true>) {
    return {
      id: a.id,
      opportunityId: a.opportunityId,
      status: a.status,
      coverLetter: a.coverLetter,
      cvUrl: a.cvUrl,
      adminNote: a.adminNote,
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString(),
    };
  }

  private async notifyAdminsNewApplication(
    opportunityId: string,
    title: string,
    applicantName: string,
  ) {
    const baseUrl = getPublicWebUrl().replace(/\/$/, '');
    const targetPath = `/admin/opportunities/${opportunityId}/applications`;
    const link = `${baseUrl}${targetPath}`;

    const admins = await this.prisma.user.findMany({
      where: { role: 'ADMIN', status: 'ACTIVE', deletedAt: null },
      select: { id: true, email: true },
      take: 25,
    });

    await Promise.all(
      admins.map((a) =>
        this.notifications.create(a.id, {
          type: 'opportunity_application_new',
          title: `Yeni başvuru: ${title}`,
          body: `${applicantName} başvurdu.`,
          targetUrl: targetPath,
        }),
      ),
    );

    for (const a of admins) {
      await this.mail.send({
        to: a.email,
        subject: `Yeni başvuru – ${title}`,
        text: `${applicantName} « ${title} » ilanına başvurdu.\n\nYönetim paneli: ${link}`,
        html: `<p><strong>${applicantName}</strong> « ${title} » ilanına başvurdu.</p><p><a href="${link}">Yönetim panelinde aç</a></p>`,
      });
    }
  }
}
