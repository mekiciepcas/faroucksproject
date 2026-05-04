import { Injectable, NotFoundException } from '@nestjs/common';
import { stringify as csvStringify } from 'csv-stringify/sync';

import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';

@Injectable()
export class AdminService {
  /**
   * In-memory de-dup window for noisy "view list" audit entries.
   * Key: `${action}:${actorId}:${entityId}` -> last write epoch ms.
   * The window is small enough that a process restart simply re-enables logging.
   */
  private readonly recentViewLogs = new Map<string, number>();
  private readonly VIEW_LOG_WINDOW_MS = 60_000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly mail: MailService,
    private readonly settings: SettingsService,
  ) {}

  async users(args: {
    page: number;
    pageSize: number;
    status?: 'PENDING' | 'ACTIVE' | 'SUSPENDED';
    q?: string;
  }) {
    const where = {
      deletedAt: null,
      ...(args.status ? { status: args.status } : {}),
      ...(args.q && args.q.length >= 2
        ? {
            OR: [
              { email: { contains: args.q, mode: 'insensitive' as const } },
              { firstName: { contains: args.q, mode: 'insensitive' as const } },
              { lastName: { contains: args.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [total, items] = await this.prisma.$transaction([
      this.prisma.user.count({ where }),
      this.prisma.user.findMany({
        where,
        skip: (args.page - 1) * args.pageSize,
        take: args.pageSize,
        orderBy: { createdAt: 'desc' },
        include: { memberships: { orderBy: { year: 'desc' }, take: 1 } },
      }),
    ]);
    return {
      items: items.map((u) => ({
        id: u.id,
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        status: u.status,
        createdAt: u.createdAt.toISOString(),
        membershipActive: !!(
          u.memberships[0] &&
          u.memberships[0].status === 'ACTIVE' &&
          u.memberships[0].expiresAt > new Date()
        ),
      })),
      page: args.page,
      pageSize: args.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / args.pageSize)),
    };
  }

  async approve(actorId: string, userId: string) {
    const u = await this.prisma.user.update({
      where: { id: userId },
      data: { status: 'ACTIVE' },
    });
    await this.audit(actorId, 'USER_APPROVE', 'user', userId);
    await this.notifications.create(userId, {
      type: 'account_approved',
      title: 'Compte validé',
      body: 'Votre compte a été validé. Bienvenue dans le réseau !',
      targetUrl: '/home',
    });
    await this.mail.send({
      to: u.email,
      subject: 'Bienvenue dans le réseau Alumni 2iE',
      text: 'Votre compte a été validé. Bienvenue !',
      html: `<p>Bonjour ${u.firstName},</p><p>Votre compte a été validé. Vous pouvez désormais accéder à l\'annuaire, aux opportunités et aux événements.</p>`,
    });
    return { ok: true as const };
  }

  async suspend(actorId: string, userId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { status: 'SUSPENDED' } });
    await this.audit(actorId, 'USER_SUSPEND', 'user', userId);
    return { ok: true as const };
  }

  async collectionReport() {
    const payments = await this.prisma.payment.findMany({
      where: { status: 'SUCCEEDED' },
      orderBy: { createdAt: 'asc' },
    });
    const totalCollectedFcfa = payments.reduce((sum, p) => sum + p.amount, 0);
    const membershipPaidCount = payments.filter((p) => p.purpose === 'MEMBERSHIP').length;
    const galaTicketsCount = payments.filter((p) => p.purpose === 'GALA').length;
    const pendingPaymentsCount = await this.prisma.payment.count({ where: { status: 'PENDING' } });

    const byMonthMap = new Map<string, { collectedFcfa: number; paymentsCount: number }>();
    for (const p of payments) {
      const key = `${p.createdAt.getUTCFullYear()}-${String(p.createdAt.getUTCMonth() + 1).padStart(2, '0')}`;
      const cur = byMonthMap.get(key) ?? { collectedFcfa: 0, paymentsCount: 0 };
      cur.collectedFcfa += p.amount;
      cur.paymentsCount += 1;
      byMonthMap.set(key, cur);
    }

    return {
      totalCollectedFcfa,
      membershipPaidCount,
      galaTicketsCount,
      pendingPaymentsCount,
      byMonth: Array.from(byMonthMap.entries()).map(([month, v]) => ({ month, ...v })),
    };
  }

  async eventRegistrations(
    actorId: string,
    eventId: string,
    args: { page: number; pageSize: number; status?: 'REGISTERED' | 'CANCELLED' | 'ATTENDED' },
  ) {
    const event = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundException('Event not found');

    const where = {
      eventId,
      ...(args.status ? { status: args.status } : {}),
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.eventRegistration.count({ where }),
      this.prisma.eventRegistration.findMany({
        where,
        skip: (args.page - 1) * args.pageSize,
        take: args.pageSize,
        orderBy: { createdAt: 'desc' },
        include: { user: { include: { profile: true } } },
      }),
    ]);

    await this.audit(actorId, 'EVENT_REGISTRATIONS_VIEW', 'event', eventId, { count: total });

    return {
      event: {
        id: event.id,
        title: event.title,
        startsAt: event.startsAt.toISOString(),
        capacity: event.capacity,
      },
      registrations: items.map((r) => {
        const profile = r.user.profile;
        const phoneShared = profile?.phoneVisibility !== 'HIDDEN';
        return {
          id: r.id,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
          notes: r.notes ?? null,
          user: {
            id: r.user.id,
            fullName: `${r.user.firstName} ${r.user.lastName}`.trim(),
            email: r.user.email,
            photoUrl: profile?.photoUrl ?? null,
            program: profile?.program ?? null,
            graduationYear: profile?.graduationYear ?? null,
            fieldOfStudy: profile?.fieldOfStudy ?? null,
            country: profile?.country ?? null,
            phone: phoneShared ? (profile?.phone ?? null) : null,
            phoneShared,
          },
        };
      }),
      page: args.page,
      pageSize: args.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / args.pageSize)),
    };
  }

  async exportEventRegistrationsCsv(actorId: string, eventId?: string): Promise<string> {
    const where = eventId ? { eventId } : {};
    const rows = await this.prisma.eventRegistration.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { event: true, user: { include: { profile: true } } },
    });
    await this.audit(actorId, 'EVENT_REGISTRATIONS_EXPORT', 'event', eventId ?? 'all', {
      count: rows.length,
    });
    return csvStringify(
      rows.map((r) => {
        const phoneShared = r.user.profile?.phoneVisibility !== 'HIDDEN';
        return {
          eventId: r.eventId,
          eventTitle: r.event.title,
          eventStartsAt: r.event.startsAt.toISOString(),
          registrationId: r.id,
          registrationStatus: r.status,
          registeredAt: r.createdAt.toISOString(),
          userId: r.userId,
          fullName: `${r.user.firstName} ${r.user.lastName}`.trim(),
          email: r.user.email,
          phone: phoneShared ? (r.user.profile?.phone ?? '') : '',
          program: r.user.profile?.program ?? '',
          graduationYear: r.user.profile?.graduationYear ?? '',
          fieldOfStudy: r.user.profile?.fieldOfStudy ?? '',
          country: r.user.profile?.country ?? '',
        };
      }),
      { header: true },
    );
  }

  async opportunityApplications(
    actorId: string,
    opportunityId: string,
    args: {
      page: number;
      pageSize: number;
      status?: 'NEW' | 'REVIEWED' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN';
    },
  ) {
    const opportunity = await this.prisma.opportunity.findUnique({ where: { id: opportunityId } });
    if (!opportunity) throw new NotFoundException('Opportunity not found');

    const where = {
      opportunityId,
      ...(args.status ? { status: args.status } : {}),
    };

    const [total, items] = await this.prisma.$transaction([
      this.prisma.opportunityApplication.count({ where }),
      this.prisma.opportunityApplication.findMany({
        where,
        skip: (args.page - 1) * args.pageSize,
        take: args.pageSize,
        orderBy: { createdAt: 'desc' },
        include: { user: { include: { profile: true } } },
      }),
    ]);

    await this.audit(actorId, 'OPP_APP_VIEW_LIST', 'opportunity', opportunityId, { count: total });

    return {
      opportunity: {
        id: opportunity.id,
        title: opportunity.title,
        company: opportunity.company,
        type: opportunity.type,
      },
      items: items.map((a) => ({
        id: a.id,
        status: a.status,
        createdAt: a.createdAt.toISOString(),
        coverLetter: a.coverLetter,
        cvUrl: a.cvUrl,
        adminNote: a.adminNote,
        reviewedAt: a.reviewedAt?.toISOString() ?? null,
        snapshot: a.snapshot,
        user: {
          id: a.user.id,
          fullName: `${a.user.firstName} ${a.user.lastName}`.trim(),
          email: a.user.email,
          photoUrl: a.user.profile?.photoUrl ?? null,
        },
      })),
      page: args.page,
      pageSize: args.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / args.pageSize)),
    };
  }

  async updateOpportunityApplicationStatus(
    actorId: string,
    applicationId: string,
    next: 'NEW' | 'REVIEWED' | 'ACCEPTED' | 'REJECTED',
    adminNote?: string,
  ) {
    const application = await this.prisma.opportunityApplication.findUnique({
      where: { id: applicationId },
      include: { user: true, opportunity: true },
    });
    if (!application) throw new NotFoundException('Application not found');
    const previous = application.status;
    const updated = await this.prisma.opportunityApplication.update({
      where: { id: applicationId },
      data: {
        status: next,
        adminNote: adminNote !== undefined ? adminNote : undefined,
        reviewedById: actorId,
        reviewedAt: new Date(),
      },
    });
    await this.audit(actorId, 'OPP_APP_STATUS_UPDATE', 'opportunity_application', applicationId, {
      previous,
      next,
    });
    if (previous !== next) {
      await this.notifications.create(application.userId, {
        type: 'opportunity_application_update',
        title: `Başvuru durumunuz güncellendi: ${next}`,
        body: `« ${application.opportunity.title} » başvurunuz ${next} olarak işaretlendi.`,
        targetUrl: `/opportunities/${application.opportunityId}`,
      });
      await this.mail.send({
        to: application.user.email,
        subject: `Başvurunuz güncellendi – ${application.opportunity.title}`,
        text: `Başvurunuzun yeni durumu: ${next}.${adminNote ? `\n\nNot: ${adminNote}` : ''}`,
        html: `<p>Başvurunuzun yeni durumu: <strong>${next}</strong>.</p>${adminNote ? `<p>Not: ${adminNote}</p>` : ''}`,
      });
    }
    return {
      id: updated.id,
      status: updated.status,
      adminNote: updated.adminNote,
      reviewedAt: updated.reviewedAt?.toISOString() ?? null,
    };
  }

  async exportOpportunityApplicationsCsv(actorId: string, opportunityId?: string): Promise<string> {
    const where = opportunityId ? { opportunityId } : {};
    const rows = await this.prisma.opportunityApplication.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { opportunity: true, user: { include: { profile: true } } },
    });
    await this.audit(actorId, 'OPP_APP_EXPORT', 'opportunity', opportunityId ?? 'all', {
      count: rows.length,
    });
    return csvStringify(
      rows.map((r) => {
        const phoneShared = r.user.profile?.phoneVisibility !== 'HIDDEN';
        return {
          opportunityId: r.opportunityId,
          opportunityTitle: r.opportunity.title,
          applicationId: r.id,
          status: r.status,
          createdAt: r.createdAt.toISOString(),
          userId: r.userId,
          fullName: `${r.user.firstName} ${r.user.lastName}`.trim(),
          email: r.user.email,
          phone: phoneShared ? (r.user.profile?.phone ?? '') : '',
          program: r.user.profile?.program ?? '',
          graduationYear: r.user.profile?.graduationYear ?? '',
          fieldOfStudy: r.user.profile?.fieldOfStudy ?? '',
          country: r.user.profile?.country ?? '',
          coverLetter: r.coverLetter ?? '',
          cvUrl: r.cvUrl ?? '',
          adminNote: r.adminNote ?? '',
        };
      }),
      { header: true },
    );
  }

  async exportCsv(entity: 'members' | 'payments' | 'opportunities' | 'events'): Promise<string> {
    if (entity === 'members') {
      const rows = await this.prisma.user.findMany({
        where: { deletedAt: null },
        include: { profile: true, memberships: { orderBy: { year: 'desc' }, take: 1 } },
      });
      return csvStringify(
        rows.map((u) => ({
          id: u.id,
          email: u.email,
          firstName: u.firstName,
          lastName: u.lastName,
          role: u.role,
          status: u.status,
          program: u.profile?.program ?? '',
          graduationYear: u.profile?.graduationYear ?? '',
          country: u.profile?.country ?? '',
          membership: u.memberships[0]?.status ?? 'NONE',
          createdAt: u.createdAt.toISOString(),
        })),
        { header: true },
      );
    }
    if (entity === 'payments') {
      const rows = await this.prisma.payment.findMany({ orderBy: { createdAt: 'desc' } });
      return csvStringify(rows, { header: true });
    }
    if (entity === 'opportunities') {
      const rows = await this.prisma.opportunity.findMany({ orderBy: { createdAt: 'desc' } });
      return csvStringify(rows, { header: true });
    }
    const rows = await this.prisma.event.findMany({ orderBy: { startsAt: 'desc' } });
    return csvStringify(rows, { header: true });
  }

  async auditLog(args: { page: number; pageSize: number }) {
    const [total, items] = await this.prisma.$transaction([
      this.prisma.auditLog.count(),
      this.prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (args.page - 1) * args.pageSize,
        take: args.pageSize,
      }),
    ]);
    return {
      items,
      total,
      page: args.page,
      pageSize: args.pageSize,
      totalPages: Math.max(1, Math.ceil(total / args.pageSize)),
    };
  }

  /** Update a single AppSetting value (FSD §10 - editable from admin without redeploy). */
  async upsertSetting(actorId: string, key: string, value: unknown) {
    await this.settings.set(key, value, actorId);
    await this.audit(actorId, 'SETTING_UPDATE', 'app_setting', key, { value });
    return { ok: true as const };
  }

  async updateEventPostEvent(
    actorId: string,
    eventId: string,
    dto: { postEventSummary?: string | null; postEventPhotoUrls?: string[] },
  ) {
    const ev = await this.prisma.event.findUnique({ where: { id: eventId } });
    if (!ev) throw new NotFoundException('Event not found');
    const updated = await this.prisma.event.update({
      where: { id: eventId },
      data: {
        postEventSummary: dto.postEventSummary !== undefined ? dto.postEventSummary : undefined,
        postEventPhotoUrls:
          dto.postEventPhotoUrls !== undefined ? dto.postEventPhotoUrls : undefined,
      },
    });
    await this.audit(actorId, 'EVENT_POST_EVENT_UPDATE', 'event', eventId, {
      hasSummary: !!dto.postEventSummary,
      photoCount: dto.postEventPhotoUrls?.length,
    });
    return {
      id: updated.id,
      postEventSummary: updated.postEventSummary,
      postEventPhotoUrls: updated.postEventPhotoUrls,
    };
  }

  private async audit(
    actorId: string,
    action: string,
    entity: string,
    entityId: string,
    meta?: unknown,
  ) {
    // Cheap de-dup for the few high-frequency "view list" actions: most admin
    // dashboards re-poll the same screen many times per minute and a row per
    // poll is pure noise. Sensitive mutations (status updates, exports, etc.)
    // are not throttled.
    if (action.endsWith('_VIEW_LIST') || action.endsWith('_VIEW')) {
      const key = `${action}:${actorId}:${entityId}`;
      const last = this.recentViewLogs.get(key) ?? 0;
      const now = Date.now();
      if (now - last < this.VIEW_LOG_WINDOW_MS) return;
      this.recentViewLogs.set(key, now);
      // Cap the map to avoid unbounded growth in long-running processes.
      if (this.recentViewLogs.size > 5_000) {
        for (const [k, ts] of this.recentViewLogs) {
          if (now - ts > this.VIEW_LOG_WINDOW_MS) this.recentViewLogs.delete(k);
        }
      }
    }
    await this.prisma.auditLog.create({
      data: { actorId, action, entity, entityId, meta: (meta as never) ?? undefined },
    });
  }
}
